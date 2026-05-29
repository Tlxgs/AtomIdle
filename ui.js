window.UI = (function() {
    const C = window.CONFIG;
    const State = window.State;
    const Prod = window.Production;
    const Actions = window.Actions;

    let root, dom = {};

    function build() {
        root = document.getElementById('root');
        root.innerHTML = '';
        root.innerHTML = `<h1>原子放置</h1><hr><div class="flex"><div class="left" id="left"></div><div class="right" id="right"></div></div><div id="help"></div>`;

        const left = document.getElementById('left');
        const right = document.getElementById('right');
        // 左侧面板
        left.innerHTML = `<div class="section"><div class="title">原子库存</div><div id="resList"></div></div>
                          <div class="section"><div class="title">反物质</div><div id="antiList"></div></div>
                          <div class="section"><div class="title">夸克: <span id="quarkVal">0</span></div>
                          <div class="section"><div class="title">控制</div>
                          <button id="clickBtn">+氢</button> <button id="restartBtn">重启宇宙</button> <button id="hardBtn">硬重置</button><br>
                          <button id="exportBtn">导出</button> <button id="importBtn">导入</button></div>`;
        dom.resList = document.getElementById('resList');
        dom.antiList = document.getElementById('antiList');
        dom.quarkVal = document.getElementById('quarkVal');
        // 右侧工厂容器
        right.innerHTML = `<div class="section"><div class="title">原子工厂</div><div id="factory"></div></div>`;
        dom.factory = document.getElementById('factory');
        // 为每个元素创建工厂模块（首次隐藏）
        dom.modules = {};
        C.elements.forEach(elem => {
            let block = createModule(elem);
            block.style.display = 'none';
            dom.factory.appendChild(block);
            dom.modules[elem.id] = block;
        });
        attachEvents();
    }

    function createModule(elem) {
        let div = document.createElement('div');
        div.style.marginBottom = '16px';
        div.style.borderBottom = '1px dashed #222';
        div.id = `mod_${elem.id}`;
        div.innerHTML = `<strong>${elem.name}</strong>
            <div>生成器: <span id="gc_${elem.gen.id}">0</span>台 | 产出:<span id="gr_${elem.gen.id}">0</span> ${elem.sym}/s | 价格:<span id="gp_${elem.gen.id}">0</span> H
            <button id="buy_${elem.gen.id}">购买</button></div>
            <div class="quark-control" id="qc_${elem.gen.id}" style="display:none">夸克分配:<input class="quark-input" id="qi_${elem.gen.id}" value="0"></div>`;
        if(elem.fission) {
            div.innerHTML += `<div>裂变机 Lv.<span id="fl_${elem.id}">0</span> | 1→<span id="fm_${elem.id}">1</span>${elem.fission.target} | 升级:<span id="fp_${elem.id}">0</span> ${elem.fission.cost}
            <button id="upF_${elem.id}">升级</button></div>
            <div class="quark-control" id="qcf_${elem.id}" style="display:none">夸克分配:<input class="quark-input" id="qif_${elem.id}" value="0"></div>`;
        }
        if(elem.upgrade) {
            let need = C.elements.find(e=>e.id===elem.upgrade.need);
            div.innerHTML += `<div>改良升级 Lv.<span id="ul_${elem.id}">0</span> | 消耗:<span id="uc_${elem.id}">0</span> ${need.sym}
            <button id="upG_${elem.id}">升级</button></div>`;
        }
        return div;
    }

    function attachEvents() {
        document.getElementById('clickBtn').onclick = () => { Actions.clickH(); refreshAll(); };
        document.getElementById('restartBtn').onclick = () => { if(Actions.restartUniverse()) refreshAll(); };
        document.getElementById('hardBtn').onclick = () => { if(Actions.hardReset()) refreshAll(); };
        document.getElementById('exportBtn').onclick = () => {
            let data = Actions.exportSave();
            let a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([data],{type:'application/json'}));
            a.download = 'atom_save.json';
            a.click();
        };
        document.getElementById('importBtn').onclick = () => {
            let inp = document.createElement('input');
            inp.type = 'file';
            inp.onchange = e => {
                let file = e.target.files[0];
                if(!file) return;
                let reader = new FileReader();
                reader.onload = ev => { if(Actions.importSave(ev.target.result)) refreshAll(); };
                reader.readAsText(file);
            };
            inp.click();
        };
    }

    function refreshAll() {
        let s = State.getState();
        // 更新资源列表
        let resHtml = '';
        C.elements.forEach(e => {
            let isUnlocked = (e.id==='H') || (s.generators['H_gen']>=1 && e.id==='He') ||
                (s.generators['He_gen']>=1 && e.id==='Li') ||
                (s.generators['Li_gen']>=1 && e.id==='Be') ||
                (s.generators['Be_gen']>=1 && e.id==='B') ||
                (s.generators['B_gen']>=1 && e.id==='C');
            if(isUnlocked) {
                let rate = e.fission ? (Prod.getActualFissionRate(e)*100).toFixed(2) : '';
                resHtml += `<div>${e.name}(${e.sym}): <span class="value">${Math.floor(s.resources[e.id])}</span> (${s.net[e.id]>=0?'+'+s.net[e.id]:s.net[e.id]}/s) ${rate?'裂变'+rate+'%/s':''}</div>`;
            }
        });
        dom.resList.innerHTML = resHtml;
        // 反物质列表
        let antiHtml = '';
        for(let aid in s.antimatter) {
            let cnt = s.antimatter[aid];
            if(cnt>0) {
                let elem = C.elements.find(e=>e.anti===aid);
                if(elem) {
                    let bonus = Production.antiBonus(cnt);
                    antiHtml += `<div>反${elem.name}: ${cnt} (+${(bonus*100).toFixed(2)}%)</div>`;
                }
            }
        }
        dom.antiList.innerHTML = antiHtml;
        dom.quarkVal.innerText = s.quark;
        let showQC = s.quark > 0;

        // 更新工厂模块
        C.elements.forEach(elem => {
            let isUnlocked = (elem.id==='H') || (s.generators['H_gen']>=1 && elem.id==='He') ||
                (s.generators['He_gen']>=1 && elem.id==='Li') ||
                (s.generators['Li_gen']>=1 && elem.id==='Be') ||
                (s.generators['Be_gen']>=1 && elem.id==='B')||
                (s.generators['B_gen']>=1 && elem.id==='C');
            let mod = dom.modules[elem.id];
            if(mod) mod.style.display = isUnlocked ? 'block' : 'none';
            if(!isUnlocked) return;
            // 更新数值
            let anti = Production.antiBonus(s.antimatter[elem.anti]||0);
            let upgrade = Math.pow(elem.upgrade?.mul||1, s.upgradeLevels[elem.id]||0);
            let g = elem.gen;
            let cnt = s.generators[g.id]||0;
            let price = Math.floor(g.basePrice * Math.pow(g.scale, cnt));
            let quarkBonus = (s.quarkAlloc.gen[g.id]||0)>0 ? (Math.pow(1+(s.quarkAlloc.gen[g.id]||0),0.3)-1) : 0;
            let totalRate = g.rate * upgrade * (1+anti) * (1+quarkBonus);
            document.getElementById(`gc_${g.id}`).innerText = cnt;
            document.getElementById(`gr_${g.id}`).innerText = totalRate.toFixed(2);
            document.getElementById(`gp_${g.id}`).innerText = price;
            document.getElementById(`buy_${g.id}`).onclick = () => { Actions.buyGenerator(g.id); refreshAll(); };
            let qc = document.getElementById(`qc_${g.id}`);
            if(qc) {
                qc.style.display = showQC ? 'inline-block' : 'none';
                let inp = document.getElementById(`qi_${g.id}`);
                if(inp && document.activeElement !== inp) {   // 仅在未聚焦时更新值
                    let newVal = s.quarkAlloc.gen[g.id] || 0;
                    if(inp.value != newVal) inp.value = newVal;
                }
                inp.onchange = () => { Actions.setQuarkAlloc('gen', g.id, inp.value); refreshAll(); };
            }
            if(elem.fission) {
                let lv = s.fissionLevels[elem.id]||0;
                let mult = elem.fission.baseConv + elem.fission.levelMult*lv;
                let priceF = Math.floor(elem.fission.priceBase * Math.pow(elem.fission.scale, lv));
                document.getElementById(`fl_${elem.id}`).innerText = lv;
                document.getElementById(`fm_${elem.id}`).innerText = mult;
                document.getElementById(`fp_${elem.id}`).innerText = priceF;
                document.getElementById(`upF_${elem.id}`).onclick = () => { Actions.upgradeFission(elem.id); refreshAll(); };
                let qcf = document.getElementById(`qcf_${elem.id}`);
                if(qcf) {
                    qcf.style.display = showQC ? 'inline-block' : 'none';
                    let inpf = document.getElementById(`qif_${elem.id}`);
                    if(inpf && document.activeElement !== inpf) {
                        let newVal = s.quarkAlloc.fission[elem.id] || 0;
                        if(inpf.value != newVal) inpf.value = newVal;
                    }
                    inpf.onchange = () => { Actions.setQuarkAlloc('fission', elem.id, inpf.value); refreshAll(); };
                }
            }
            if(elem.upgrade) {
                let lv = s.upgradeLevels[elem.id]||0;
                let cost = Math.floor(elem.upgrade.baseCost * Math.pow(elem.upgrade.scale, lv));
                document.getElementById(`ul_${elem.id}`).innerText = lv;
                document.getElementById(`uc_${elem.id}`).innerText = cost;
                document.getElementById(`upG_${elem.id}`).onclick = () => { Actions.upgradeGenerator(elem.id); refreshAll(); };
            }
        });
    }

    return { build, refreshAll };
})();