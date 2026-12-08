// Minimal stand-in for the Claude dashboard runtime, so the same page code runs as a plain web page.
(function () {
  const DATASETS = ['indy_all', 'product_asof', 'entry_people', 'entry_models'];
  const DEFAULTS = {month: '2026-12', prod: 'POST', metric: 'qty', revp: 'TOTAL', view: 'one', cellv: 'ach',
    area: null, stype: null, pos: null, shop: null, bucket: null, tab: 'pdt', eArea: 'BMA V - Central', ePos: null, eShops: null};
  const data = {}, calcs = {}, calcOrder = [], draws = {}, onData = [];
  let params = {...DEFAULTS};
  try { const s = JSON.parse(localStorage.getItem('pdt-by-indy-params') || 'null'); if (s) params = {...params, ...s}; } catch (e) {}
  const save = () => { try { localStorage.setItem('pdt-by-indy-params', JSON.stringify(params)); } catch (e) {} };
  const status = (name) => data[name] ? {status: 'ok', data: data[name]} : {status: 'loading', data: []};
  const runDraw = (name) => {
    const fn = draws[name];
    if (!fn) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => {
      try { fn(el); } catch (e) { console.error('draw ' + name, e); }
    });
  };
  const drawAll = () => { onData.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); Object.keys(draws).forEach(runDraw); };
  let pending = false;
  const schedule = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; drawAll(); }); };
  const computeCalcs = () => {
    let progress = true;
    while (progress) {
      progress = false;
      for (const id of calcOrder) {
        if (data[id]) continue;
        const c = calcs[id];
        if (c.inputs.every((i) => data[i])) {
          try { data[id] = c.fn(...c.inputs.map((i) => data[i])); } catch (e) { console.error('calc ' + id, e); data[id] = []; }
          progress = true;
        }
      }
    }
  };
  window.dash = {
    colors: ['#2f6fd6', '#d9822b', '#3a9c6b', '#9b59b6', '#c0392b', '#16a085'],
    calc: (id, o) => { calcs[id] = o; calcOrder.push(id); },
    data: status,
    params: () => params,
    setParams: (o) => { params = {...params, ...o}; save(); schedule(); },
    resetParams: () => { params = {...DEFAULTS}; save(); schedule(); },
    onData: (f) => onData.push(f),
    draw: (name, fn) => { if (fn) draws[name] = fn; else runDraw(name); },
    setLink: (h) => { try { history.replaceState(null, '', '#' + h); } catch (e) {} },
    start: async () => {
      const upd = document.getElementById('pi-updated');
      drawAll();
      try {
        const res = await Promise.all(DATASETS.map((n) => fetch('data/' + n + '.json', {cache: 'no-cache'}).then((r) => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); })));
        DATASETS.forEach((n, i) => { data[n] = res[i]; });
        computeCalcs();
        drawAll();
        const asof = (data.product_asof || []).map((r) => r.data_asof).sort().pop();
        const em = (data.entry_models || [])[0];
        if (upd) upd.textContent = 'ข้อมูล PDT ล่าสุด ณ ' + (asof ? d3.utcFormat('%-d %b %Y')(new Date(asof)) : '–') +
          (em && em.data_asof ? ' · Device Entry Model ณ ' + d3.utcFormat('%-d %b %Y')(new Date(em.data_asof)) : '');
      } catch (e) {
        console.error(e);
        if (upd) upd.textContent = 'โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้า';
      }
    },
  };
  window.addEventListener('resize', () => { if (Object.keys(data).length) { runDraw('rank'); runDraw('distchart'); } });
})();
