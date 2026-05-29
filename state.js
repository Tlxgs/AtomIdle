window.State = (function() {
    const C = window.CONFIG;
    let resources = {};
    let generators = {};
    let fissionLevels = {};
    let antimatter = {};
    let upgradeLevels = {};
    let quark = 0;
    let quarkAlloc = {gen:{}, fission:{}};
    let frac = {};
    let lastRes = {};
    let net = {};

    function init() {
        C.elements.forEach(e => {
            resources[e.id] = 0;
            if(e.fission) fissionLevels[e.id] = 0;
            generators[e.gen.id] = 0;
            if(e.anti) antimatter[e.anti] = 0;
            upgradeLevels[e.id] = 0;
            quarkAlloc.gen[e.gen.id] = 0;
            if(e.fission) quarkAlloc.fission[e.id] = 0;
        });
        resources.H = 0;
        quark = 0;
        frac = {};
        snap();
    }

    function snap() {
        for(let id in resources) lastRes[id] = resources[id];
    }
    function updateNet() {
        for(let id in resources) {
            let old = lastRes[id]||0, cur = resources[id];
            net[id] = cur - old;
        }
        snap();
    }

    function getState() { return {resources,generators,fissionLevels,antimatter,upgradeLevels,quark,quarkAlloc,net,frac}; }
    function setResources(r) { resources = r; }
    function setGenerators(g) { generators = g; }
    function setFissionLevels(f) { fissionLevels = f; }
    function setAntimatter(a) { antimatter = a; }
    function setUpgradeLevels(u) { upgradeLevels = u; }
    function setQuark(q) { quark = q; }
    function setQuarkAlloc(ga,fa) { quarkAlloc.gen = ga; quarkAlloc.fission = fa; }
    function setFrac(f) { frac = f; }

    return {
        init, snap, updateNet, getState,
        setResources, setGenerators, setFissionLevels, setAntimatter,
        setUpgradeLevels, setQuark, setQuarkAlloc, setFrac
    };
})();