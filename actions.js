window.Actions = (function() {
    const C = window.CONFIG;
    const State = window.State;
    const Prod = window.Production;

    function genPrice(gen, cnt) {
        return Math.floor(gen.basePrice * Math.pow(gen.scale, cnt));
    }
    function fissionPrice(fis, lv) {
        return Math.floor(fis.priceBase * Math.pow(fis.scale, lv));
    }

    function buyGenerator(genId) {
        let elem = C.elements.find(e => e.gen.id === genId);
        if(!elem) return false;
        let s = State.getState();
        let cnt = s.generators[genId]||0;
        let price = genPrice(elem.gen, cnt);
        if(s.resources.H >= price) {
            s.resources.H -= price;
            s.generators[genId]++;
            s.resources.H = Math.floor(s.resources.H);
            return true;
        }
        return false;
    }

    function upgradeFission(elemId) {
        let elem = C.elements.find(e => e.id === elemId);
        if(!elem || !elem.fission) return false;
        let s = State.getState();
        let lv = s.fissionLevels[elemId] || 0;
        let price = fissionPrice(elem.fission, lv);
        let costRes = elem.fission.cost;
        if(s.resources[costRes] >= price) {
            s.resources[costRes] -= price;
            s.fissionLevels[elemId] = lv + 1;
            s.resources[costRes] = Math.floor(s.resources[costRes]);
            return true;
        }
        return false;
    }

    function upgradeGenerator(elemId) {
        let elem = C.elements.find(e => e.id === elemId);
        if(!elem || !elem.upgrade) return false;
        let s = State.getState();
        let lv = s.upgradeLevels[elem.id] || 0;
        let cost = Math.floor(elem.upgrade.baseCost * Math.pow(elem.upgrade.scale, lv));
        let need = elem.upgrade.need;
        if(s.resources[need] >= cost) {
            s.resources[need] -= cost;
            s.upgradeLevels[elem.id] = lv + 1;
            s.resources[need] = Math.floor(s.resources[need]);
            return true;
        }
        return false;
    }

    function clickH() {
        let s = State.getState();
        s.resources.H += 1;
        s.resources.H = Math.floor(s.resources.H);
    }

    function setQuarkAlloc(type, id, rawVal) {
        let val = parseInt(rawVal,10);
        if(isNaN(val)) val=0;
        if(val<0) val=0;
        let s = State.getState();
        let current = (type==='gen') ? (s.quarkAlloc.gen[id]||0) : (s.quarkAlloc.fission[id]||0);
        let total = 0;
        for(let g in s.quarkAlloc.gen) total += s.quarkAlloc.gen[g];
        for(let f in s.quarkAlloc.fission) total += s.quarkAlloc.fission[f];
        total = total - current;
        let max = s.quark - total;
        if(max<0) max=0;
        let actual = Math.min(val, max);
        if(type==='gen') s.quarkAlloc.gen[id] = actual;
        else s.quarkAlloc.fission[id] = actual;
        return actual;
    }

    function restartUniverse() {
        if (!confirm("重启宇宙？将获得反物质和夸克")) return false;
        let s = State.getState();
        let gains = {};
        let protons = 0;

        // 计算夸克和反物质收益
        C.elements.forEach(e => {
            let amt = s.resources[e.id] || 0;
            let gain = Math.floor(Math.sqrt(amt));
            if (gain > 0 && e.anti) {
                gains[e.anti] = (gains[e.anti] || 0) + gain;
                protons += gain * e.z;
            }
        });

        // 重置所有资源、生成器、裂变等级、升级等级
        C.elements.forEach(e => {
            s.resources[e.id] = 0;
            if (e.fission) s.fissionLevels[e.id] = 0;
            s.generators[e.gen.id] = 0;
            s.upgradeLevels[e.id] = 0;
        });

        // 增加反物质
        for (let a in gains) {
            s.antimatter[a] = (s.antimatter[a] || 0) + gains[a];
        }

        // 修复：使用 State.setQuark 更新内部夸克
        let oldQuark = State.getState().quark;
        State.setQuark(oldQuark + protons);

        // 重置夸克分配
        for (let g in s.quarkAlloc.gen) s.quarkAlloc.gen[g] = 0;
        for (let f in s.quarkAlloc.fission) s.quarkAlloc.fission[f] = 0;
        State.setFrac({});

        return true;
    }

    function hardReset() {
        if(!confirm("硬重置将清空一切！")) return false;
        State.init();
        return true;
    }

    function exportSave() {
        let s = State.getState();
        return JSON.stringify({
            resources:s.resources, generators:s.generators, fissionLevels:s.fissionLevels,
            antimatter:s.antimatter, upgradeLevels:s.upgradeLevels, quark:s.quark,
            quarkAlloc:s.quarkAlloc, frac:s.frac, version:7
        });
    }

    function importSave(json) {
        try {
            let d = JSON.parse(json);
            if(d.version!==7) throw new Error("版本不兼容");
            State.setResources(d.resources);
            State.setGenerators(d.generators);
            State.setFissionLevels(d.fissionLevels);
            State.setAntimatter(d.antimatter);
            State.setUpgradeLevels(d.upgradeLevels);
            State.setQuark(d.quark);
            State.setQuarkAlloc(d.quarkAlloc.gen, d.quarkAlloc.fission);
            State.setFrac(d.frac);
            return true;
        } catch(e) { alert("导入失败"); return false; }
    }

    return {
        buyGenerator, upgradeFission, upgradeGenerator, clickH,
        setQuarkAlloc, restartUniverse, hardReset, exportSave, importSave
    };
})();