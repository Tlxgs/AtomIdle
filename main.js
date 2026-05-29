window.Main = (function() {
    const State = window.State;
    const Prod = window.Production;
    const UI = window.UI;
    let interval = null;

    function tick() {
        Prod.autoProduce();
        Prod.autoFission();
        State.updateNet();
        UI.refreshAll();
    }

    function start() {
        if(interval) clearInterval(interval);
        interval = setInterval(tick, 1000);
    }

    function init() {
        State.init();
        UI.build();
        UI.refreshAll();
        start();
        // 自动保存
        setInterval(() => {
            let data = window.Actions.exportSave();
            localStorage.setItem('AtomSave', data);
        }, 5000);
        // 尝试加载
        let raw = localStorage.getItem('AtomSave');
        if(raw) window.Actions.importSave(raw);
        UI.refreshAll();
    }

    init();
})();