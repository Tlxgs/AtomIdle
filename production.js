window.Production = (function() {
    const C = window.CONFIG;
    const State = window.State;

    function antiBonus(amt) {
        if(amt<=0) return 0;
        return 0.01 * (Math.pow(1+amt, 0.4)-1);
    }
    function quarkGenBonus(q) {
        if(q<=0) return 0;
        return Math.pow(1+0.1*q, 0.5)-1;
    }
    function quarkFissionBonus(q) {
        if(q<=0) return 1;
        return 1 + (Math.pow(1+0.1*q, 0.5)-1);
    }
    function baseFissionRate(z) {
        let rate = 0.012 / Math.pow(1.2, z-1);
        return Math.min(rate, 0.1);
    }

    function getActualFissionRate(elem) {
        if(!elem.fission) return 0;
        let s = State.getState();
        let q = s.quarkAlloc.fission[elem.id] || 0;
        let mul = quarkFissionBonus(q);
        let base = baseFissionRate(elem.z);
        return Math.min(base * mul, 0.1);
    }

    function getUpgradeMul(elem) {
        let s = State.getState();
        let lv = s.upgradeLevels[elem.id] || 0;
        if(lv===0) return 1;
        return Math.pow(elem.upgrade.mul, lv);
    }

    function getGenBonus(elem) {
        let s = State.getState();
        let anti = antiBonus(s.antimatter[elem.anti] || 0);
        let upgrade = getUpgradeMul(elem);
        let quarkBonus = quarkGenBonus(s.quarkAlloc.gen[elem.gen.id] || 0);
        return upgrade * (1+anti) * (1+quarkBonus);
    }

    function getRates() {
        let s = State.getState();
        let rates = {};
        C.elements.forEach(e => rates[e.id]=0);
        for(let gid in s.generators) {
            let cnt = s.generators[gid];
            if(cnt===0) continue;
            let elem = C.elements.find(e => e.gen.id === gid);
            if(elem) {
                let base = elem.gen.rate;
                let bonus = getGenBonus(elem);
                rates[elem.id] += cnt * base * bonus;
            }
        }
        for(let k in rates) rates[k] = Math.floor(rates[k]*100)/100;
        return rates;
    }

    function autoProduce() {
        let s = State.getState();
        let rates = getRates();
        let frac = {...s.frac};
        for(let id in rates) {
            if(s.resources[id] !== undefined) {
                if(!frac[id]) frac[id]=0;
                frac[id] += rates[id];
                let inc = Math.floor(frac[id]);
                if(inc>0) {
                    s.resources[id] += inc;
                    frac[id] -= inc;
                }
                s.resources[id] = Math.floor(s.resources[id]);
            }
        }
        State.setFrac(frac);
    }

    function autoFission() {
        let s = State.getState();
        C.elements.forEach(elem => {
            if(!elem.fission) return;
            let amt = s.resources[elem.id];
            if(amt<=0) return;
            let rate = getActualFissionRate(elem);
            let fAmt = Math.floor(amt * rate);
            if(fAmt===0) return;
            let lv = s.fissionLevels[elem.id] || 0;
            let mult = elem.fission.baseConv + elem.fission.levelMult * lv;
            let prod = fAmt * mult;
            s.resources[elem.id] -= fAmt;
            s.resources[elem.fission.target] += prod;
            s.resources[elem.id] = Math.max(0, Math.floor(s.resources[elem.id]));
            s.resources[elem.fission.target] = Math.floor(s.resources[elem.fission.target]);
        });
    }

    return { getRates, getActualFissionRate, getGenBonus, autoProduce, autoFission,antiBonus };
})();