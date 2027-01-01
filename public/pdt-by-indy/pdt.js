dash.calc('summary', {
  inputs: ['indy_all'],
  title: 'สรุปตาม Area / Shop Type / Type Indy',
  fn: (indy_all) => {
    const P = ['POST','PRE','DEVICE','GIA','TOL','TVS'], M = ['qty','amt'];
    const F = ['target','actual','actual_rr','rr_wt','act_wt','with_target','no_sales','lt50','b50','b80','ge100'];
    const num = (v) => Number(v) || 0;
    const acc = new Map();
    for (const r of indy_all) {
      const keys = [];
      for (const pp of ['All', r.position]) {
        for (const a of ['All', r.area]) for (const s of ['All', r.shop_type]) keys.push(a + '|' + s + '|All|' + pp);
        keys.push('All|All|' + r.shop + '|' + pp);
        for (const s of ['All', r.shop_type]) keys.push('R:' + (String(r.area).startsWith('BMA') ? 'BMA' : 'UPC') + '|' + s + '|All|' + pp);
      }
      for (const pr of P) for (const k of keys) {
        const id = r.month + '|' + k + '#' + pr;
        let o = acc.get(id);
        if (!o) { o = {month: r.month, scope: k, product: pr, people: 0}; for (const m of M) for (const f of F) o[f + '_' + m] = 0; acc.set(id, o); }
        o.people += 1;
        for (const m of M) {
          const tg = num(r[pr + '_target_' + m]), act = num(r[pr + '_actual_' + m]), rr = num(r[pr + '_actual_rr_' + m]);
          o['target_' + m] += tg; o['actual_' + m] += act; o['actual_rr_' + m] += rr;
          if (tg > 0) {
            o['with_target_' + m] += 1; o['rr_wt_' + m] += rr; o['act_wt_' + m] += act;
            const a = rr / tg;
            const b = act <= 0 ? 'no_sales' : a >= 1 ? 'ge100' : a >= 0.8 ? 'b80' : a >= 0.5 ? 'b50' : 'lt50';
            o[b + '_' + m] += 1;
          }
        }
      }
    }
    return [...acc.values()].map((o) => {
      for (const m of M) {
        o['ach_' + m] = o['target_' + m] > 0 ? o['actual_rr_' + m] / o['target_' + m] : null;
        o['pdt_' + m] = o['with_target_' + m] > 0 ? o['rr_wt_' + m] / o['with_target_' + m] : null;
        o['actual_rr_' + m] = Math.round(o['actual_rr_' + m] * 100) / 100;
        o['pdt_act_' + m] = o['with_target_' + m] > 0 ? o['act_wt_' + m] / o['with_target_' + m] : null;
        delete o['rr_wt_' + m]; delete o['act_wt_' + m];
      }
      return o;
    });
  },
});

dash.calc('shop_wide', {
  inputs: ['indy_all'],
  title: '%ACH รายร้าน',
  fn: (indy_all) => {
    const P = ['POST','PRE','DEVICE','GIA','TOL','TVS'], M = ['qty','amt'];
    const num = (v) => Number(v) || 0;
    const acc = new Map();
    for (const r of indy_all) for (const pp of ['All', r.position]) {
      const k = r.month + '|' + r.shop + '|' + pp;
      let o = acc.get(k);
      if (!o) {
        o = {key: k, month: r.month, shop: r.shop, area: r.area, shop_type: r.shop_type, shop_size: r.shop_size, position: pp, people: 0};
        for (const m of M) { o['no_sales_total_' + m] = 0; for (const pr of P) { o[pr + '_tg_' + m] = 0; o[pr + '_rr_' + m] = 0; o[pr + '_nos_' + m] = 0; } }
        acc.set(k, o);
      }
      o.people += 1;
      for (const m of M) for (const pr of P) {
        const tg = num(r[pr + '_target_' + m]);
        o[pr + '_tg_' + m] += tg; o[pr + '_rr_' + m] += num(r[pr + '_actual_rr_' + m]);
        if (tg > 0 && num(r[pr + '_actual_' + m]) <= 0) { o[pr + '_nos_' + m] += 1; o['no_sales_total_' + m] += 1; }
      }
    }
    return [...acc.values()].map((o) => {
      for (const m of M) for (const pr of P) {
        o[pr + '_ach_' + m] = o[pr + '_tg_' + m] > 0 ? o[pr + '_rr_' + m] / o[pr + '_tg_' + m] : null;
      }
      return o;
    });
  },
});

dash.calc('indy_wide', {
  inputs: ['indy_all'],
  title: 'PDT รายคน',
  fn: (indy_all) => {
    const P = ['POST','PRE','DEVICE','GIA','TOL','TVS'], M = ['qty','amt'];
    const num = (v) => Number(v) || 0;
    return indy_all.map((r) => {
      const o = {key: r.key, month: r.month, name: r.name, area: r.area, shop: r.shop, shop_type: r.shop_type, position: r.position, no_sales_count_qty: 0, no_sales_count_amt: 0};
      for (const pr of P) for (const m of M) {
        const tg = num(r[pr + '_target_' + m]), act = num(r[pr + '_actual_' + m]), rr = num(r[pr + '_actual_rr_' + m]);
        o[pr + '_target_' + m] = tg; o[pr + '_actual_' + m] = act; o[pr + '_actual_rr_' + m] = rr;
        o[pr + '_ach_' + m] = tg > 0 ? rr / tg : null;
        o[pr + '_gap_' + m] = tg > 0 ? rr - tg : null;
        const a = tg > 0 ? rr / tg : null;
        o[pr + '_bucket_' + m] = tg <= 0 ? '' : act <= 0 ? 'nos' : a >= 1 ? 'ge100' : a >= 0.8 ? 'b80' : a >= 0.5 ? 'b50' : 'lt50';
        if (tg > 0 && act <= 0) o['no_sales_count_' + m] += 1;
      }
      o.POST_arpu = o.POST_actual_qty > 0 ? o.POST_actual_amt / o.POST_actual_qty : null;
      return o;
    });
  },
});

dash.calc('rev_pdt', {
  inputs: ['indy_all'],
  title: 'PDT Revenue ต่อคน',
  fn: (indy_all) => {
    const P = ['POST','DEVICE','GIA','PRE','TOL'];
    const num = (v) => Number(v) || 0;
    const acc = new Map();
    for (const r of indy_all) {
      const reg = 'R:' + (String(r.area).startsWith('BMA') ? 'BMA' : 'UPC');
      const keys = [];
      for (const pp of ['All', r.position]) for (const a of ['All', r.area, reg]) for (const s of ['All', r.shop_type]) keys.push(a + '|' + s + '|' + pp);
      const vals = {TOTAL: [0, 0, 0]};
      for (const p of P) { vals[p] = [num(r[p + '_actual_rr_amt']), num(r[p + '_actual_amt']), num(r[p + '_target_amt'])]; for (let i = 0; i < 3; i++) vals.TOTAL[i] += vals[p][i]; }
      for (const k of keys) for (const p of [...P, 'TOTAL']) {
        const id = r.month + '|' + k + '#' + p;
        let o = acc.get(id);
        if (!o) { o = {month: r.month, scope: k, product: p, people: 0, rr_amt: 0, act_amt: 0, target_amt: 0}; acc.set(id, o); }
        o.people += 1; o.rr_amt += vals[p][0]; o.act_amt += vals[p][1]; o.target_amt += vals[p][2];
      }
    }
    return [...acc.values()].map((o) => ({...o, pdt_rr: o.rr_amt / o.people, pdt_act: o.act_amt / o.people, ach_rev: o.target_amt > 0 ? o.rr_amt / o.target_amt : null}));
  },
});

window.PI = {
  P: ['POST','PRE','DEVICE','GIA','TOL','TVS'],
  HOME: null,
  LABEL: {POST: 'Postpaid', PRE: 'Prepaid', DEVICE: 'Device', GIA: 'GIA', TOL: 'TOL', TVS: 'TVS'},
  metric: () => dash.params().metric === 'amt' ? 'amt' : 'qty',
  prod: () => dash.params().prod || 'POST',
  SEP: '¦',
  sel: (name) => { const v = dash.params()[name]; return Array.isArray(v) ? v.filter((x) => x != null && x !== '') : (v == null || v === '' ? [] : [v]); },
  selSet: (name) => new Set(PI.sel(name)),
  tok: (v) => { const a = Array.isArray(v) ? v.filter((x) => x != null && x !== '') : (v == null || v === '' ? [] : [v]); return a.length ? a.join(PI.SEP) : 'All'; },
  pick: (name, v) => { const s = PI.sel(name); dash.setParams({[name]: s.length === 1 && s[0] === v ? null : [v], shop: null}); },
  scope: () => {
    const p = dash.params(), pos = PI.tok(p.pos), H = PI.sel('shop');
    return H.length ? 'All|All|' + PI.tok(H) + '|' + pos : PI.tok(p.area) + '|' + PI.tok(p.stype) + '|All|' + pos;
  },
  areaScope: (a, pos) => a + '|' + PI.tok(dash.params().stype) + '|All|' + (pos ?? PI.tok(dash.params().pos)),
  // index over calc rows: exact scopes come straight from the data; a multi-select scope sums the most detailed rows
  makeIndex: (rows, kind) => {
    const exact = new Map(rows.map((r) => [r.scope + '#' + r.product, r]));
    const cache = new Map(), gran = new Map();
    const shopPart = kind === 'summary' ? 2 : -1, posPart = kind === 'summary' ? 3 : 2;
    for (const r of rows) {
      const parts = r.scope.split('|');
      const isShop = shopPart >= 0 && parts[shopPart] !== 'All';
      const ok = isShop ? parts[0] === 'All' && parts[1] === 'All' && parts[posPart] !== 'All'
        : parts[0] !== 'All' && !parts[0].startsWith('R:') && parts[1] !== 'All' && parts[posPart] !== 'All';
      if (!ok) continue;
      const k = r.product + (isShop ? '#shop' : '#area');
      if (!gran.has(k)) gran.set(k, []);
      gran.get(k).push({parts, r});
    }
    const M = ['qty', 'amt'];
    const sumF = kind === 'summary' ? ['target', 'actual', 'actual_rr', 'with_target', 'no_sales', 'lt50', 'b50', 'b80', 'ge100'] : [];
    const match = (tok, v) => tok === 'All' || (tok === 'R:BMA' ? v.startsWith('BMA') : tok === 'R:UPC' ? !v.startsWith('BMA') : tok.split(PI.SEP).includes(v));
    const agg = (key) => {
      const [scope, product] = key.split('#'), parts = scope.split('|');
      const isShop = shopPart >= 0 && parts[shopPart] !== 'All';
      const src = gran.get(product + (isShop ? '#shop' : '#area')) || [];
      const hit = src.filter(({parts: q}) => isShop ? match(parts[shopPart], q[shopPart]) && match(parts[posPart], q[posPart])
        : match(parts[0], q[0]) && match(parts[1], q[1]) && match(parts[posPart], q[posPart]));
      if (!hit.length) return undefined;
      const o = {scope: null, product, month: hit[0].r.month, people: 0};
      if (kind === 'summary') {
        for (const m of M) { for (const f of sumF) o[f + '_' + m] = 0; o['rr_wt_' + m] = 0; o['act_wt_' + m] = 0; }
        for (const {r} of hit) {
          o.people += r.people;
          for (const m of M) {
            for (const f of sumF) o[f + '_' + m] += r[f + '_' + m] || 0;
            o['rr_wt_' + m] += (r['pdt_' + m] || 0) * (r['with_target_' + m] || 0);
            o['act_wt_' + m] += (r['pdt_act_' + m] || 0) * (r['with_target_' + m] || 0);
          }
        }
        for (const m of M) {
          o['ach_' + m] = o['target_' + m] > 0 ? o['actual_rr_' + m] / o['target_' + m] : null;
          o['pdt_' + m] = o['with_target_' + m] > 0 ? o['rr_wt_' + m] / o['with_target_' + m] : null;
          o['pdt_act_' + m] = o['with_target_' + m] > 0 ? o['act_wt_' + m] / o['with_target_' + m] : null;
        }
      } else {
        o.rr_amt = 0; o.act_amt = 0; o.target_amt = 0;
        for (const {r} of hit) { o.people += r.people; o.rr_amt += r.rr_amt; o.act_amt += r.act_amt; o.target_amt += r.target_amt; }
        o.pdt_rr = o.rr_amt / o.people; o.pdt_act = o.act_amt / o.people; o.ach_rev = o.target_amt > 0 ? o.rr_amt / o.target_amt : null;
      }
      return o;
    };
    return {get: (key) => { if (exact.has(key)) return exact.get(key); if (!cache.has(key)) cache.set(key, agg(key)); return cache.get(key); }};
  },
  monthIndex: (mon) => {
    const g = dash.data('summary');
    if (g.status !== 'ok') return null;
    if (PI._msrc !== g.data) { PI._msrc = g.data; PI._mcache = new Map(); }
    if (!PI._mcache.has(mon)) PI._mcache.set(mon, PI.makeIndex(g.data.filter((r) => r.month === mon), 'summary'));
    return PI._mcache.get(mon);
  },
  mk: (el, src, obj, field) => el,
  shopRows: () => {
    const g = dash.data('shop_wide');
    if (g.status !== 'ok') return null;
    const mon = PI.month(), A = PI.selSet('area'), S = PI.selSet('stype'), Z = PI.selSet('pos');
    const base = g.data.filter((r) => r.month === mon && (!A.size || A.has(r.area)) && (!S.size || S.has(r.shop_type)));
    if (Z.size <= 1) { const pos = Z.size ? [...Z][0] : 'All'; return base.filter((r) => r.position === pos); }
    const by = new Map();
    for (const r of base) {
      if (!Z.has(r.position)) continue;
      let o = by.get(r.shop);
      if (!o) { o = {key: null, month: mon, shop: r.shop, area: r.area, shop_type: r.shop_type, shop_size: r.shop_size, position: [...Z].join(', '), people: 0}; by.set(r.shop, o); }
      o.people += r.people;
      for (const k of Object.keys(r)) if (/_(tg|rr|nos)_(qty|amt)$/.test(k) || /^no_sales_total_/.test(k)) o[k] = (o[k] || 0) + r[k];
    }
    return [...by.values()].map((o) => { for (const pr of PI.P) for (const m of ['qty', 'amt']) o[pr + '_ach_' + m] = o[pr + '_tg_' + m] > 0 ? o[pr + '_rr_' + m] / o[pr + '_tg_' + m] : null; return o; });
  },
  pct: (v) => v == null || !isFinite(v) ? '–' : d3.format('.1%')(v),
  band: (v) => v == null ? 'na' : v >= 1 ? 'ok' : v >= 0.8 ? 'warn' : 'bad',
  n: (v) => v == null ? '–' : d3.format(',.0f')(v),
  pdt: (v) => v == null ? '–' : Math.abs(v) >= 10000 ? new Intl.NumberFormat('en', {notation: 'compact', maximumFractionDigits: 1}).format(v) : d3.format(',.1f')(v),
  month: () => dash.params().month || PI.DEFAULT_MONTH,
  DEFAULT_MONTH: '2026-12',
  MONTH_LABEL: {'2026-11': 'พ.ย. 2026', '2026-12': 'ธ.ค. 2026', '2027-01': 'ม.ค. 2027'},
  where: () => null,
  el: (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; },
  fail: (el) => { el.replaceChildren(); const d = PI.el('div','pi-err'); d.append(PI.el('i'), PI.el('span', null, 'Failed to load')); el.append(d); },
  sumIndex: () => {
    const g = dash.data('summary');
    if (g.status !== 'ok') return null;
    const mon = PI.month();
    if (PI._src !== g.data) { PI._src = g.data; PI._mon = null; }
    if (PI._mon !== mon) { PI._mon = mon; PI._idx = PI.makeIndex(g.data.filter((r) => r.month === mon), 'summary'); }
    return PI._idx;
  },
  areas: () => {
    const g = dash.data('indy_all');
    return g.status === 'ok' ? [...new Set(g.data.filter((r) => r.month === PI.month()).map((r) => r.area))].sort() : [];
  },
  positions: () => {
    const g = dash.data('indy_all');
    return g.status === 'ok' ? [...new Set(g.data.filter((r) => r.month === PI.month()).map((r) => r.position))].sort() : [];
  },
  sort: {shop: {col: null, dir: -1}, indy: {col: null, dir: -1}},
  PAGE: 25, indyPage: 0,
};

// static controls
const setDefaults = () => dash.setParams({month: PI.DEFAULT_MONTH, revp: 'TOTAL', metric: 'qty', prod: 'POST', area: null, stype: null, pos: null, shop: null, bucket: null, view: 'one', cellv: 'ach'});
document.querySelectorAll('.pi-metric').forEach((b) => b.addEventListener('click', () => dash.setParams({metric: b.dataset.metric})));
document.querySelectorAll('.pi-month').forEach((b) => b.addEventListener('click', () => dash.setParams({month: b.dataset.month, shop: null, bucket: null})));
document.querySelectorAll('.pi-prod').forEach((b) => b.addEventListener('click', () => dash.setParams({prod: b.dataset.prod})));
document.querySelectorAll('.pi-view').forEach((b) => b.addEventListener('click', () => dash.setParams({view: b.dataset.view})));
document.querySelectorAll('.pi-revp').forEach((b) => b.addEventListener('click', () => dash.setParams({revp: b.dataset.revp})));
document.querySelectorAll('.pi-cellv').forEach((b) => b.addEventListener('click', () => dash.setParams({cellv: b.dataset.cellv})));
document.querySelectorAll('.pi-bk').forEach((b) => b.addEventListener('click', () => dash.setParams({bucket: dash.params().bucket === b.dataset.bucket ? null : b.dataset.bucket})));
document.querySelectorAll('.pi-reset').forEach((b) => b.addEventListener('click', () => { setDefaults(); }));
document.querySelectorAll('.pi-shopchip').forEach((b) => b.addEventListener('click', () => dash.setParams({shop: null})));
document.querySelectorAll('#pi-q').forEach((q) => q.addEventListener('input', () => { dash.draw('indytbl'); dash.draw('indycount'); dash.draw('indypage'); }));
// capture mode: full-width tables without inner scroll, for sharp screenshots
const setCapture = (on) => {
  const root = document.querySelector('.pi');
  root.classList.toggle('cap', on);
  document.querySelectorAll('.pi-capbtn').forEach((b) => { b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '✕ ออกจากโหมด Capture (Esc)' : '📷 โหมด Capture'; });
  document.querySelectorAll('.pi-ms[open]').forEach((d) => d.removeAttribute('open'));
  requestAnimationFrame(() => { dash.draw('rank'); dash.draw('distchart'); });
};
document.querySelectorAll('.pi-capbtn').forEach((b) => b.addEventListener('click', () => setCapture(b.getAttribute('aria-pressed') !== 'true')));
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && document.querySelector('.pi.cap')) setCapture(false); });
// close a filter dropdown when clicking elsewhere
document.addEventListener('click', (ev) => { document.querySelectorAll('.pi-ms[open]').forEach((d) => { if (!d.contains(ev.target)) d.removeAttribute('open'); }); });
dash.onData(() => {
  const p = dash.params();
  const press = (sel, key, val) => document.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[key] === val)));
  press('.pi-metric', 'metric', p.metric || 'qty');
  press('.pi-month', 'month', p.month || PI.DEFAULT_MONTH);
  press('.pi-prod', 'prod', p.prod || 'POST');
  press('.pi-view', 'view', p.view || 'one');
  press('.pi-cellv', 'cellv', p.cellv || 'ach');
  press('.pi-revp', 'revp', p.revp || 'TOTAL');
  press('.pi-bk', 'bucket', p.bucket || '');
  document.querySelectorAll('.pi-shopchip').forEach((b) => { b.hidden = true; });
});
const msOptions = (name) => {
  if (name === 'area') return PI.areas();
  if (name === 'pos') return PI.positions();
  const g = dash.data('indy_all');
  if (name === 'shop') {
    if (g.status !== 'ok') return [];
    const A = PI.selSet('area'), S = PI.selSet('stype');
    return [...new Set(g.data.filter((r) => r.month === PI.month() && (!A.size || A.has(r.area)) && (!S.size || S.has(r.shop_type))).map((r) => r.shop))].sort();
  }
  return g.status === 'ok' ? [...new Set(g.data.filter((r) => r.month === PI.month()).map((r) => r.shop_type))].sort() : [];
};
const MS_ALL = {area: 'ทุก Area', stype: 'ทุก Shop Type', pos: 'ทุก Type Indy', shop: 'ทุก Shop'};
dash.draw('msl', (el) => {
  const name = el.dataset.name, opts = msOptions(name), sel = PI.sel(name).filter((v) => opts.includes(v));
  el.textContent = !sel.length ? MS_ALL[name] + ' (' + opts.length + ')' : sel.length === 1 ? sel[0] : 'เลือก ' + sel.length + ' จาก ' + opts.length;
});
dash.draw('ms', (el) => {
  const name = el.dataset.name, opts = msOptions(name);
  const cur = new Set(PI.sel(name).filter((v) => opts.includes(v)));
  const set = (vals) => { const v = !vals.length || vals.length === opts.length ? null : vals; dash.setParams(name === 'shop' ? {shop: v} : {[name]: v, shop: null}); };
  const bar = PI.el('div', 'pi-ms-bar');
  const all = PI.el('button', null, 'เลือกทั้งหมด'); all.type = 'button'; all.onclick = () => set([]);
  bar.append(all);
  const list = PI.el('div', 'pi-ms-list');
  opts.forEach((v, i) => {
    const lab = PI.el('label', 'pi-ms-opt'), cb = document.createElement('input');
    cb.type = 'checkbox'; cb.id = 'ms-' + name + '-' + i; cb.checked = !cur.size || cur.has(v);
    cb.onchange = () => {
      const now = [...list.querySelectorAll('input')].filter((x) => x.checked).map((x) => opts[Number(x.id.split('-').pop())]);
      set(now);
    };
    const only = PI.el('button', 'pi-ms-only', 'เฉพาะอันนี้'); only.type = 'button';
    only.onclick = (ev) => { ev.preventDefault(); set([v]); };
    lab.append(cb, PI.el('span', null, v), only);
    list.append(lab);
  });
  el.replaceChildren(bar, list);
});
dash.draw('shopchip', (el) => { const s = dash.params().shop; el.textContent = s ? 'ร้าน: ' + s + ' ×' : '—'; });

// takeaway, as-of, product cards, buckets, totals
dash.draw('take', (el) => {
  const idx = PI.sumIndex();
  if (!idx) { el.textContent = '—'; return; }
  const m = PI.metric(), pr = PI.prod();
  const rows = PI.areas().map((a) => { const r = idx.get(PI.areaScope(a) + '#' + pr); if (r) r._area = a; return r; }).filter((r) => r && r['ach_' + m] != null).sort((a,b) => b['ach_' + m] - a['ach_' + m]);
  if (!rows.length) { el.textContent = '—'; return; }
  const mk = (r, f, txt) => PI.el('b', null, txt);
  const area = (r) => r._area;
  const parts = [PI.LABEL[pr] + (m === 'qty' ? ' มุม Qty: ' : ' มุม Net Amount: ') + 'สูงสุด ' + area(rows[0]) + ' ', mk(rows[0], 'ach_' + m, PI.pct(rows[0]['ach_' + m])),
    ' · ต่ำสุด ' + area(rows[rows.length - 1]) + ' ', mk(rows[rows.length - 1], 'ach_' + m, PI.pct(rows[rows.length - 1]['ach_' + m]))];
  const hit = rows.filter((r) => r['ach_' + m] >= 1).length;
  parts.push(' · ถึงเป้าแล้ว ' + hit + '/' + rows.length + ' Area');
  el.replaceChildren(...parts);
});

dash.draw('asof', (el) => {
  const g = dash.data('product_asof');
  const r = g.status === 'ok' ? g.data.find((x) => x.product === el.dataset.product && x.month === PI.month()) : null;
  el.textContent = r ? 'Data as of ' + d3.utcFormat('%-d %b %Y')(new Date(r.data_asof)) : '—';
});

dash.draw('pcard', (el) => {
  const g = dash.data('summary');
  if (g.status === 'error') { PI.fail(el); return; }
  const idx = PI.sumIndex();
  if (!idx) { el.replaceChildren(); el.classList.add('dash-skeleton'); return; }
  el.classList.remove('dash-skeleton');
  const m = PI.metric(), sc = PI.scope(), pr = el.dataset.product;
  const r = idx.get(sc + '#' + pr);
  el.replaceChildren();
  if (!r) { el.textContent = '—'; return; }
  const mark = (tag, cls, f, txt) => PI.el(tag, cls, txt);
  const ach = r['ach_' + m];
  const box = PI.el('div'); box.style.display = 'flex'; box.style.flexDirection = 'column'; box.style.gap = 'var(--cds-gap-sm)';
  const prog = PI.el('div', 'pi-prog'); const bar = PI.el('i', PI.band(ach)); bar.style.width = (Math.min(ach || 0, 1.25) / 1.25 * 100) + '%';
  const tick = PI.el('s'); tick.style.left = '80%'; prog.append(bar, tick);
  const kv = PI.el('dl', 'pi-kv');
  const add = (label, f, fmt) => { kv.append(PI.el('dt', null, label), mark('dd', null, f, fmt(r[f]))); };
  add('Target', 'target_' + m, PI.n);
  add('Actual (MTD)', 'actual_' + m, PI.n);
  add('Actual-RR', 'actual_rr_' + m, PI.n);
  add('PDT / คน', 'pdt_' + m, PI.pdt);
  const nos = PI.el('div', 'pi-nos');
  const nv = PI.el('span'); nv.append(mark('b', null, 'no_sales_' + m, d3.format(',')(r['no_sales_' + m])), ' / ', mark('span', null, 'with_target_' + m, d3.format(',')(r['with_target_' + m])), ' คน');
  nos.append(PI.el('span', null, 'No Sales'), nv);
  box.append(PI.el('div', 'pi-asof', '%ACH (' + (m === 'qty' ? 'Qty' : 'Net Amount') + ') · ' + PI.MONTH_LABEL[PI.month()]), mark('div', 'pi-big ' + PI.band(ach), 'ach_' + m, PI.pct(ach)), prog, kv, nos);
  const prevMon = PI.month() === '2026-12' ? '2026-11' : PI.month() === '2027-01' ? '2026-12' : null;
  const pv = prevMon && PI.monthIndex(prevMon) ? PI.monthIndex(prevMon).get(sc + '#' + pr) : null;
  if (pv) {
    const line = PI.el('div', 'pi-mom');
    const b = PI.el('b', null, PI.pct(pv['ach_' + m]));
    const diff = (ach ?? 0) - (pv['ach_' + m] ?? 0);
    line.append('พ.ย. ทั้งเดือน ', b, PI.el('span', diff >= 0 ? 'up' : 'down', (diff >= 0 ? ' ▲ ' : ' ▼ ') + d3.format('.1f')(Math.abs(diff) * 100) + ' จุด'));
    box.append(line);
  }
  el.append(box);
});

dash.draw('bk', (el) => {
  const idx = PI.sumIndex();
  if (!idx) { el.replaceChildren(); el.textContent = '—'; return; }
  const m = PI.metric(), sc = PI.scope(), pr = PI.prod();
  const r = idx.get(sc + '#' + pr);
  el.replaceChildren();
  if (!r) { el.textContent = '—'; return; }
  const f = el.dataset.bucket + '_' + m;
  const n = PI.el('span', 'n', d3.format(',')(r[f]));
  const tot = r['with_target_' + m];
  el.append(n, PI.el('span', 'p', (tot ? d3.format('.1%')(r[f] / tot) : '–') + ' ของ ' + d3.format(',')(tot) + ' คน'));
});

dash.draw('tot', (el) => {
  const idx = PI.sumIndex();
  if (!idx) { el.textContent = '—'; return; }
  const m = PI.metric(), sc = PI.scope(), pr = PI.prod();
  const r = idx.get(sc + '#' + pr);
  el.replaceChildren();
  if (!r) { el.textContent = '—'; return; }
  const item = (label, f, fmt) => { const s = PI.el('span', null, label + ': '); s.append(PI.el('b', null, fmt(r[f]))); el.append(s); };
  el.append(PI.el('span', null, PI.LABEL[pr]));
  item('Total TARGET', 'target_' + m, PI.n);
  item('Total ACTUAL', 'actual_' + m, PI.n);
  item('Total ACTUAL-RR', 'actual_rr_' + m, PI.n);
  item('%ACH', 'ach_' + m, PI.pct);
  item('PDT (ACTUAL-RR / คน)', 'pdt_' + m, PI.pdt);
});

// area ranking chart
dash.draw('rank', (el) => {
  const idx = PI.sumIndex();
  if (!idx) { el.replaceChildren(); el.classList.add('dash-skeleton'); return; }
  el.classList.remove('dash-skeleton');
  const m = PI.metric(), pr = PI.prod(), sel = PI.selSet('area');
  const rows = PI.areas().map((a) => ({a, r: idx.get(PI.areaScope(a) + '#' + pr)})).filter((d) => d.r).sort((x,y) => (y.r['ach_' + m] ?? -1) - (x.r['ach_' + m] ?? -1));
  el.replaceChildren();
  if (el.offsetParent === null) return;
  const W = Math.max(280, el.clientWidth), rowH = 26, top = 8, H = top + rows.length * rowH + 22;
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`);
  const probe = svg.append('text').attr('font-size', 12).style('font-family', 'var(--font-anthropic-sans)');
  const labW = d3.max(rows, (d) => { probe.text(d.a); return probe.node().getComputedTextLength(); }) || 80;
  probe.remove();
  const L = labW + 12, R = 52;
  const xmax = Math.max(1.1, d3.max(rows, (d) => d.r['ach_' + m] || 0) * 1.05);
  const x = d3.scaleLinear([0, xmax], [L, W - R]);
  const tickVals = [0, 0.25, 0.5, 0.75, 1].concat(xmax >= 1.3 ? [1.25] : []).filter((v) => v <= xmax);
  svg.append('g').selectAll('line').data(tickVals).join('line').attr('x1', x).attr('x2', x).attr('y1', top).attr('y2', H - 20).attr('stroke', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(tickVals).join('text').attr('x', x).attr('y', H - 6).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text(d3.format('.0%'));
  const tip = d3.select(el).append('div').attr('class', 'pi-tip').property('hidden', true);
  const gRow = svg.append('g').selectAll('g').data(rows).join('g').attr('transform', (d, i) => `translate(0,${top + i * rowH})`).style('cursor', 'pointer')
    .on('click', (ev, d) => PI.pick('area', d.a));
  gRow.append('text').attr('x', L - 8).attr('y', rowH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('font-size', 12)
    .attr('font-weight', (d) => sel.has(d.a) ? 600 : 400).attr('fill', 'var(--color-fg)').text((d) => d.a);
  gRow.append('rect').attr('x', L).attr('y', 4).attr('height', rowH - 8).attr('rx', 3)
    .attr('width', (d) => Math.max(0, x(Math.min(d.r['ach_' + m] || 0, xmax)) - L))
    .attr('fill', (d) => !sel.size || sel.has(d.a) ? dash.colors[0] : 'var(--cds-chart-muted)');
  gRow.append('text').attr('x', (d) => x(Math.min(d.r['ach_' + m] || 0, xmax)) + 4).attr('y', rowH / 2).attr('dy', '0.35em').attr('font-size', 11).attr('fill', 'var(--color-fg)')
    .text((d) => PI.pct(d.r['ach_' + m]));
  gRow.on('pointermove', (ev, d) => {
    const [px, py] = d3.pointer(ev, el);
    tip.property('hidden', false).html('');
    tip.append('div').attr('class', 't1').text(d.a + ' · ' + PI.LABEL[pr]);
    tip.append('div').text('%ACH ' + PI.pct(d.r['ach_' + m]) + ' · PDT ' + PI.pdt(d.r['pdt_' + m]) + ' / คน');
    tip.append('div').text('No Sales ' + d.r['no_sales_' + m] + ' / ' + d.r['with_target_' + m] + ' คน');
    const tw = tip.node().offsetWidth;
    tip.style('left', Math.min(px + 12, el.clientWidth - tw) + 'px').style('top', (py + 14) + 'px');
  }).on('pointerleave', () => tip.property('hidden', true));
  svg.append('line').attr('x1', x(1)).attr('x2', x(1)).attr('y1', top - 4).attr('y2', H - 20).attr('stroke', 'var(--cds-chart-reference)').attr('stroke-dasharray', '4 3');
});

// area × type indy, area × product heatmaps
const cellVal = (r, pr, field, txt) => PI.el('span', null, txt);
const heat = (td, v, mode, maxv) => {
  if (v == null) { td.className = 'h-na'; return; }
  if (mode === 'ach') { td.className = 'h-' + PI.band(v); return; }
  const t = maxv > 0 ? Math.min(1, v / maxv) : 0;
  td.style.background = 'color-mix(in srgb, ' + (mode === 'nos' ? 'var(--color-bad)' : dash.colors[0]) + ' ' + Math.round(6 + t * 40) + '%, transparent)';
};
dash.draw('areatype', (tbl) => {
  const idx = PI.sumIndex();
  if (!idx) { tbl.replaceChildren(); return; }
  const m = PI.metric(), pr = PI.prod(), mode = dash.params().cellv || 'ach', sel = PI.selSet('area');
  const pos = PI.positions(), cols = ['All', ...pos];
  const val = (r) => !r ? null : mode === 'ach' ? r['ach_' + m] : mode === 'pdt' ? r['pdt_' + m] : (r['with_target_' + m] ? r['no_sales_' + m] / r['with_target_' + m] : null);
  const fmt = (v) => v == null ? '–' : mode === 'pdt' ? PI.pdt(v) : PI.pct(v);
  const areas = [...PI.areas(), 'All'];
  const maxBy = {};
  for (const c of cols) maxBy[c] = d3.max(areas, (a) => val(idx.get(PI.areaScope(a, c) + '#' + pr))) || 0;
  const thead = PI.el('thead'), hr = PI.el('tr');
  hr.append(PI.el('th', 'l', 'Area'));
  for (const c of cols) hr.append(PI.el('th', null, c === 'All' ? 'ทุก Type' : c));
  thead.append(hr);
  const tb = PI.el('tbody');
  for (const a of areas) {
    const tr = PI.el('tr', 'click' + (sel.has(a) ? ' sel' : '') + (a === 'All' ? ' tot' : ''));
    tr.addEventListener('click', () => a === 'All' ? dash.setParams({area: null, shop: null}) : PI.pick('area', a));
    tr.append(PI.el('td', 'l', a === 'All' ? 'รวม 15 Area' : a));
    for (const c of cols) {
      const r = idx.get(PI.areaScope(a, c) + '#' + pr), v = val(r);
      const td = PI.el('td'); td.append(cellVal(r, pr, null, fmt(v)));
      heat(td, v, mode, maxBy[c]);
      if (r) td.append(PI.el('small', null, r['with_target_' + m] + ' คน'));
      tr.append(td);
    }
    tb.append(tr);
  }
  tbl.replaceChildren(thead, tb);
});
dash.draw('areaprod', (tbl) => {
  const idx = PI.sumIndex();
  if (!idx) { tbl.replaceChildren(); return; }
  const m = PI.metric(), sel = PI.selSet('area');
  const areas = [...PI.areas(), 'All'];
  const thead = PI.el('thead'), hr = PI.el('tr');
  hr.append(PI.el('th', 'l', 'Area'));
  for (const pr of PI.P) hr.append(PI.el('th', null, PI.LABEL[pr]));
  thead.append(hr);
  const tb = PI.el('tbody');
  for (const a of areas) {
    const tr = PI.el('tr', 'click' + (sel.has(a) ? ' sel' : '') + (a === 'All' ? ' tot' : ''));
    tr.addEventListener('click', () => a === 'All' ? dash.setParams({area: null, shop: null}) : PI.pick('area', a));
    tr.append(PI.el('td', 'l', a === 'All' ? 'รวม 15 Area' : a));
    for (const pr of PI.P) {
      const r = idx.get(PI.areaScope(a) + '#' + pr), v = r ? r['ach_' + m] : null;
      const td = PI.el('td'); td.append(cellVal(r, pr, null, PI.pct(v)));
      heat(td, v, 'ach');
      if (r) td.append(PI.el('small', null, 'No Sales ' + r['no_sales_' + m]));
      tr.append(td);
    }
    tb.append(tr);
  }
  tbl.replaceChildren(thead, tb);
});

// shop table
dash.draw('shoptbl', (tbl) => {
  const base = PI.shopRows();
  if (!base) { tbl.replaceChildren(); return; }
  const m = PI.metric(), p = dash.params(), pr = PI.prod();
  let rows = base;
  const st = PI.sort.shop;
  if (!st.col) { st.col = pr + '_ach_' + m; st.dir = -1; }
  if (st.col.endsWith('_qty') || st.col.endsWith('_amt')) st.col = st.col.replace(/_(qty|amt)$/, '_' + m);
  rows = rows.slice().sort((a,b) => {
    const x = a[st.col], y = b[st.col];
    if (typeof x === 'string' || typeof y === 'string') return st.dir * String(x ?? '').localeCompare(String(y ?? ''));
    return st.dir * ((x ?? -Infinity) - (y ?? -Infinity)) || 0;
  });
  const cols = [
    {f: 'shop', t: 'Shop', cls: 'l w'}, {f: 'area', t: 'Area', cls: 'l'}, {f: 'shop_type', t: 'Type', cls: 'l'}, {f: 'people', t: 'คน'},
    ...PI.P.map((x) => ({f: x + '_ach_' + m, t: PI.LABEL[x], ach: x})),
    {f: 'no_sales_total_' + m, t: 'No Sales รวม'},
  ];
  const thead = PI.el('thead'), hr = PI.el('tr');
  for (const c of cols) {
    const th = PI.el('th', c.cls || '', c.t + (st.col === c.f ? (st.dir > 0 ? ' ↑' : ' ↓') : ''));
    th.setAttribute('aria-sort', st.col === c.f ? (st.dir > 0 ? 'ascending' : 'descending') : 'none');
    th.addEventListener('click', () => { if (st.col === c.f) st.dir = -st.dir; else { st.col = c.f; st.dir = c.cls ? 1 : -1; } dash.draw('shoptbl'); });
    hr.append(th);
  }
  thead.append(hr);
  const tb = PI.el('tbody');
  for (const r of rows) {
    const H = PI.selSet('shop');
    const tr = PI.el('tr', 'click' + (H.has(r.shop) ? ' sel' : ''));
    tr.addEventListener('click', () => dash.setParams({shop: H.size === 1 && H.has(r.shop) ? null : [r.shop]}));
    for (const c of cols) {
      let td;
      if (c.ach) {
        const v = r[c.f], nos = r[c.ach + '_nos_' + m];
        td = PI.el('td', 'h-' + PI.band(v), PI.pct(v) + (nos ? ' (' + nos + ')' : ''));
      } else td = PI.el('td', c.cls || '', typeof r[c.f] === 'number' ? d3.format(',')(r[c.f]) : r[c.f]);
      tr.append(td);
    }
    tb.append(tr);
  }
  tbl.replaceChildren(thead, tb);
});

// indy table
window.PI.indyRows = () => {
  const g = dash.data('indy_wide');
  if (g.status !== 'ok') return null;
  const m = PI.metric(), p = dash.params(), pr = PI.prod();
  const qEl = document.getElementById('pi-q');
  const q = (qEl ? qEl.value : '').trim().toLowerCase();
  const A = PI.selSet('area'), S = PI.selSet('stype'), Z = PI.selSet('pos');
  return g.data.filter((r) => r.month === PI.month() && (!A.size || A.has(r.area)) && (!S.size || S.has(r.shop_type)) && (!Z.size || Z.has(r.position))
    && (!p.bucket || r[pr + '_bucket_' + m] === p.bucket) && (!PI.sel('shop').length || PI.selSet('shop').has(r.shop)) && (!q || (r.name + ' ' + r.shop).toLowerCase().includes(q)));
};
dash.draw('indycount', (el) => {
  const rows = PI.indyRows();
  const p = dash.params();
  const bk = {nos: 'No Sales', lt50: 'Needs Improvement', b50: 'Getting There', b80: 'Almost Target', ge100: 'Target Achieved'};
  el.textContent = rows ? 'แสดง ' + d3.format(',')(rows.length) + ' คน' + (p.bucket ? ' · ระดับ: ' + bk[p.bucket] + ' (' + PI.LABEL[PI.prod()] + ')' : '') + ' · คลิกหัวคอลัมน์เพื่อเรียง · “–” = ไม่มีเป้า · Gap = ACTUAL-RR − TARGET' + (PI.prod() === 'POST' ? ' · ARPU = Net Amount Actual ÷ Qty Actual (บาทต่อเลขที่เปิด Postpaid)' : '') : '—';
});
dash.draw('indytbl', (tbl) => {
  let rows = PI.indyRows();
  if (!rows) { tbl.replaceChildren(); return; }
  const m = PI.metric(), view = dash.params().view || 'one', pr = PI.prod();
  const base = [{f: 'area', t: 'Area', cls: 'l'}, {f: 'shop', t: 'Shop', cls: 'l w'}, {f: 'name', t: 'ชื่อ-สกุล', cls: 'l'}, {f: 'position', t: 'Type Indy', cls: 'l'}];
  const cols = view === 'all'
    ? [...base, ...PI.P.map((x) => ({f: x + '_ach_' + m, t: PI.LABEL[x], kind: 'ach', pr: x})), {f: 'no_sales_count_' + m, t: 'No Sales (Product)', kind: 'nos'}]
    : [...base,
       {f: pr + '_target_' + m, t: 'Target', kind: 'n'},
       {f: pr + '_actual_' + m, t: 'Actual', kind: 'n'},
       {f: pr + '_actual_rr_' + m, t: 'Actual-RR', kind: 'n'},
       {f: pr + '_ach_' + m, t: '%ACH', kind: 'ach', pr},
       {f: pr + '_gap_' + m, t: 'Gap', kind: 'gap'},
       ...(pr === 'POST' ? [{f: 'POST_arpu', t: 'ARPU', kind: 'arpu'}] : [])];
  const st = PI.sort.indy;
  if (!st.col || !cols.some((c) => c.f === st.col)) { st.col = view === 'all' ? 'area' : pr + '_ach_' + m; st.dir = view === 'all' ? 1 : -1; }
  rows = rows.slice().sort((a,b) => {
    const x = a[st.col], y = b[st.col];
    if (typeof x === 'string' || typeof y === 'string') return st.dir * (String(x ?? '').localeCompare(String(y ?? '')) || String(a.shop).localeCompare(String(b.shop)));
    return st.dir * ((x ?? -Infinity) - (y ?? -Infinity)) || 0;
  });
  const thead = PI.el('thead'), hr = PI.el('tr');
  for (const c of cols) {
    const th = PI.el('th', c.cls || '', c.t + (st.col === c.f ? (st.dir > 0 ? ' ↑' : ' ↓') : ''));
    th.setAttribute('aria-sort', st.col === c.f ? (st.dir > 0 ? 'ascending' : 'descending') : 'none');
    th.addEventListener('click', () => { if (st.col === c.f) st.dir = -st.dir; else { st.col = c.f; st.dir = c.cls ? 1 : -1; } dash.draw('indytbl'); });
    hr.append(th);
  }
  thead.append(hr);
  const sig = JSON.stringify([dash.params(), st, (document.getElementById('pi-q') || {}).value]);
  if (PI.indySig !== sig) { PI.indySig = sig; PI.indyPage = 0; }
  const pages = Math.max(1, Math.ceil(rows.length / PI.PAGE));
  PI.indyPage = Math.min(PI.indyPage || 0, pages - 1);
  rows = rows.slice(PI.indyPage * PI.PAGE, (PI.indyPage + 1) * PI.PAGE);
  const tb = PI.el('tbody');
  for (const r of rows) {
    const tr = PI.el('tr', r.area === PI.HOME ? 'home' : '');
    for (const c of cols) {
      const v = r[c.f]; let td;
      if (c.kind === 'ach') {
        const noSale = v != null && (r[c.pr + '_actual_' + m] || 0) <= 0;
        td = PI.el('td', noSale ? 'h-nos' : 'h-' + PI.band(v), PI.pct(v));
      } else if (c.kind === 'gap') td = PI.el('td', v == null ? 'h-na' : v < 0 ? 'neg' : 'pos', v == null ? '–' : (v > 0 ? '+' : '') + d3.format(',.0f')(v));
      else if (c.kind === 'nos') td = PI.el('td', v ? 'neg' : '', d3.format(',')(v));
      else if (c.kind === 'n') td = PI.el('td', (r[pr + '_target_' + m] || 0) <= 0 ? 'h-na' : '', d3.format(',.0f')(v || 0));
      else if (c.kind === 'arpu') td = PI.el('td', v == null ? 'h-na' : '', v == null ? '–' : d3.format(',.0f')(v));
      else td = PI.el('td', c.cls || '', v);
      tr.append(td);
    }
    tb.append(tr);
  }
  tbl.replaceChildren(thead, tb);
});

// executive insights
const insB = (txt) => PI.el('b', null, txt);
const li = (...parts) => { const l = PI.el('li'); l.append(...parts); return l; };
const pc = (a, b) => b ? d3.format('.1%')(a / b) : '–';
const insCtx = () => {
  const idx = PI.sumIndex();
  if (!idx) return null;
  const m = PI.metric(), pr = PI.prod(), sc = PI.scope(), p = dash.params();
  const r = idx.get(sc + '#' + pr);
  return r ? {idx, m, pr, sc, p, r} : null;
};
dash.draw('ins-dist', (el) => {
  const c = insCtx();
  el.replaceChildren();
  if (!c) { el.textContent = '—'; return; }
  const {m, pr, r} = c, tot = r['with_target_' + m];
  const lab = PI.LABEL[pr] + (m === 'qty' ? ' Qty' : ' Net Amount');
  el.append(
    li('พนักงาน ', insB(pc(r['ge100_' + m], tot)), ' จาก ' + d3.format(',')(tot) + ' คน (', insB(d3.format(',')(r['ge100_' + m])), ' คน) ทำ ' + lab + ' ถึงหรือเกิน 100% ของเป้า Run-Rate'),
    li('พนักงาน ', insB(pc(r['no_sales_' + m], tot)), ' (', insB(d3.format(',')(r['no_sales_' + m])), ' คน) ยังไม่มียอด ' + lab + ' เลย'),
    li('พนักงาน ', insB(pc(r['no_sales_' + m] + r['lt50_' + m], tot)), ' ไม่มียอดหรือได้ต่ำกว่า 50% ของเป้า คือกลุ่มที่ต้องติดตามใกล้ชิด'),
    li('พนักงาน ', insB(pc(r['b80_' + m], tot)), ' (', insB(d3.format(',')(r['b80_' + m])), ' คน) อยู่กลุ่มใกล้ถึงเป้า (80–99%) ผลักอีกนิดก็ถึงเป้า'),
  );
});
const insShops = (c) => {
  const {m, pr, p} = c;
  const H = PI.selSet('shop');
  return (PI.shopRows() || []).filter((s) => (!H.size || H.has(s.shop)) && s[pr + '_ach_' + m] != null);
};
const insAreas = (c) => PI.areas().map((a) => { const r = c.idx.get(PI.areaScope(a) + '#' + c.pr); if (r) r._area = a; return r; }).filter((r) => r && r['ach_' + c.m] != null);
const insPos = (c) => {
  const {idx, m, pr, p} = c, base = PI.sel('shop').length ? 'All|All|' + PI.tok(PI.sel('shop')) : PI.tok(p.area) + '|' + PI.tok(p.stype) + '|All', Z = PI.selSet('pos');
  return PI.positions().filter((x) => !Z.size || Z.has(x)).map((x) => { const r = idx.get(base + '|' + x + '#' + pr); if (r) r._pos = x; return r; }).filter((r) => r && r['with_target_' + m] >= 3);
};
dash.draw('ins-points', (el) => {
  const c = insCtx();
  el.replaceChildren();
  if (!c) { el.textContent = '—'; return; }
  const {m, pr} = c, f = pr + '_ach_' + m, nf = pr + '_nos_' + m;
  const shops = insShops(c).filter((s) => s.people >= 2);
  if (shops.length) {
    const best = shops.reduce((a, b) => b[f] > a[f] ? b : a);
    el.append(li('ร้านที่ %ACH สูงสุด: ', insB(best.shop), ' (' + best.area + ') ', insB(PI.pct(best[f]))));
    const worst = shops.reduce((a, b) => (b[nf] > a[nf] || (b[nf] === a[nf] && b[f] < a[f])) ? b : a);
    if (worst[nf] > 0) el.append(li('ร้านที่มีคน No Sales มากที่สุด: ', insB(worst.shop), ' (' + worst.area + ') ', insB(d3.format(',')(worst[nf])), ' จาก ' + worst.people + ' คน'));
  }
  if (!PI.sel('area').length && !PI.sel('shop').length) {
    const ar = insAreas(c);
    if (ar.length) {
      const hi = ar.reduce((a, b) => b['ach_' + m] > a['ach_' + m] ? b : a), lo = ar.reduce((a, b) => b['ach_' + m] < a['ach_' + m] ? b : a);
      el.append(li('Area ที่แข็งแรงที่สุด: ', insB(hi._area), ' %ACH ', insB(PI.pct(hi['ach_' + m]))));
      el.append(li('Area ที่อ่อนแอที่สุด: ', insB(lo._area), ' %ACH ', insB(PI.pct(lo['ach_' + m]))));
    }
  }
  const ps = insPos(c);
  if (ps.length) {
    const rate = (r, k) => r[k + '_' + m] / r['with_target_' + m];
    const a = ps.reduce((x, y) => rate(y, 'ge100') > rate(x, 'ge100') ? y : x), n = ps.reduce((x, y) => rate(y, 'no_sales') > rate(x, 'no_sales') ? y : x);
    el.append(li('Type Indy ', insB(a._pos), ' มีสัดส่วนคนถึงเป้าสูงสุด (', insB(d3.format('.0%')(rate(a, 'ge100'))), ')'));
    el.append(li('Type Indy ', insB(n._pos), ' มีสัดส่วนคน No Sales สูงสุด (', insB(d3.format('.0%')(rate(n, 'no_sales'))), ')'));
  }
});
dash.draw('ins-act', (el) => {
  const c = insCtx();
  el.replaceChildren();
  if (!c) { el.textContent = '—'; return; }
  const {m, pr, r} = c, f = pr + '_ach_' + m, nf = pr + '_nos_' + m;
  el.append(li('โค้ชและติดตามรายวันกับพนักงาน ', insB(d3.format(',')(r['no_sales_' + m])), ' คนที่ยังไม่มียอด ' + PI.LABEL[pr] + ' โดยเริ่มจากร้านที่มีคน No Sales หลายคน'));
  el.append(li('ให้ความสำคัญกับกลุ่มใกล้ถึงเป้า ', insB(d3.format(',')(r['b80_' + m])), ' คน (80–99%) เป็นวิธีที่เร็วที่สุดในการเพิ่มสัดส่วนคนถึงเป้า'));
  const shops = insShops(c).filter((s) => s.people >= 2);
  if (shops.length) {
    const worst = shops.reduce((a, b) => (b[nf] > a[nf] || (b[nf] === a[nf] && b[f] < a[f])) ? b : a);
    const best = shops.reduce((a, b) => b[f] > a[f] ? b : a);
    if (worst[nf] > 0) el.append(li('ลงเยี่ยมร้าน / อบรมหน้างานที่ ', insB(worst.shop)));
    el.append(li('นำแนวทางของร้านต้นแบบ เช่น ', insB(best.shop), ' ไปใช้กับร้านที่ผลงานต่ำในพื้นที่เดียวกัน'));
  }
  if (!PI.sel('area').length && !PI.sel('shop').length) {
    const ar = insAreas(c).sort((a, b) => b['ach_' + m] - a['ach_' + m]);
    if (ar.length > 1) {
      const top = ar[0], bot = ar[ar.length - 1], hit = ar.filter((x) => x['ach_' + m] >= 1).length;
      el.append(li('ช่องว่างระหว่าง Area อันดับ 1 (' + top._area + ') กับอันดับสุดท้าย (' + bot._area + ') อยู่ที่ ', insB(d3.format('.1f')((top['ach_' + m] - bot['ach_' + m]) * 100) + ' จุด'), ' · ถึงเป้าแล้ว ' + hit + '/' + ar.length + ' Area ควรแลกเปลี่ยนแนวทางจาก Area ที่ทำได้ดีไปยัง Area ท้ายตาราง'));
    }
  }
});

// AVG productivity grids
const avgGrid = (tbl, rowsDef, onRow) => {
  const idx = PI.sumIndex();
  if (!idx) { tbl.replaceChildren(); return; }
  const m = PI.metric(), pr = PI.prod(), pos = PI.tok(dash.params().pos), stSel = PI.selSet('stype');
  const g = dash.data('indy_all');
  const types = g.status === 'ok' ? [...new Set(g.data.map((r) => r.shop_type))].sort() : [];
  const get = (rk, s) => idx.get(rk + '|' + s + '|All|' + pos + '#' + pr);
  let rows = rowsDef.map((d) => ({...d, avg: get(d.k, 'All')})).filter((d) => d.avg);
  rows.sort((a, b) => (b.avg['pdt_' + m] ?? -1) - (a.avg['pdt_' + m] ?? -1));
  const vals = rows.flatMap((d) => types.map((s) => get(d.k, s)?.['pdt_' + m])).filter((v) => v != null);
  const lo = d3.min(vals) ?? 0, hi = d3.max(vals) ?? 1;
  const cell = (r, cls) => {
    const td = PI.el('td', cls || '');
    if (!r || r['pdt_' + m] == null) { td.textContent = '—'; td.className = (cls || '') + ' h-na'; return td; }
    td.append(PI.el('span', 'v', PI.pdt(r['pdt_' + m])), PI.el('small', null, 'ACT ' + PI.pdt(r['pdt_act_' + m]) + ' · n=' + r['with_target_' + m]));
    return td;
  };
  const thead = PI.el('thead'), hr = PI.el('tr');
  hr.append(PI.el('th', 'l', rowsDef.label));
  for (const s of types) {
    const th = PI.el('th', 'click', s + (stSel.has(s) ? ' ●' : ''));
    th.addEventListener('click', () => PI.pick('stype', s));
    hr.append(th);
  }
  hr.append(PI.el('th', null, 'AVG (แถว)'));
  thead.append(hr);
  const tb = PI.el('tbody');
  for (const d of rows) {
    const tr = PI.el('tr', d.name === PI.HOME ? 'home' : '');
    const tdn = PI.el('td', 'l' + (onRow ? ' click' : ''), d.name);
    if (onRow) tdn.addEventListener('click', () => onRow(d));
    tr.append(tdn);
    for (const s of types) {
      const r = get(d.k, s), td = cell(r);
      const v = r?.['pdt_' + m];
      if (v != null) {
        const t = hi > lo ? (v - lo) / (hi - lo) : 0.5;
        td.style.background = 'color-mix(in srgb, ' + dash.colors[0] + ' ' + Math.round(8 + t * 82) + '%, transparent)';
        if (t > 0.55) td.classList.add('dark');
      }
      tr.append(td);
    }
    tr.append(cell(d.avg, 'rowavg'));
    tb.append(tr);
  }
  const tr = PI.el('tr', 'tot');
  tr.append(PI.el('td', 'l', 'เฉลี่ยตาม Shop Type'));
  for (const s of types) tr.append(cell(get('All', s), 'rowavg'));
  tr.append(cell(get('All', 'All'), 'rowavg'));
  tb.append(tr);
  tbl.replaceChildren(thead, tb);
};
dash.draw('avg-region', (tbl) => {
  const def = [{k: 'R:BMA', name: 'BMA (I–V)'}, {k: 'R:UPC', name: 'UPC'}];
  def.label = 'Region \\ Shop Type';
  avgGrid(tbl, def, null);
});
dash.draw('avg-area', (tbl) => {
  const def = PI.areas().map((a) => ({k: a, name: a}));
  def.label = 'Area \\ Shop Type';
  avgGrid(tbl, def, (d) => PI.pick('area', d.k));
});

// PDT revenue grids
const revIdx = () => {
  const g = dash.data('rev_pdt');
  if (g.status !== 'ok') return null;
  const mon = PI.month();
  if (PI._rsrc !== g.data || PI._rmon !== mon) { PI._rsrc = g.data; PI._rmon = mon; PI._ridx = PI.makeIndex(g.data.filter((r) => r.month === mon), 'rev'); }
  return PI._ridx;
};
const baht = (v) => v == null ? '–' : d3.format(',.0f')(v);
const revCell = (r, cls, lo, hi, sub) => {
  const td = PI.el('td', cls || '');
  if (!r) { td.textContent = '—'; td.classList.add('h-na'); return td; }
  td.append(PI.el('span', 'v', baht(r.pdt_rr)), PI.el('small', null, sub === 'ach' ? '%ACH ' + PI.pct(r.ach_rev) : 'ACT ' + baht(r.pdt_act) + ' · n=' + r.people));
  if (lo != null) {
    const t = hi > lo ? (r.pdt_rr - lo) / (hi - lo) : 0.5;
    td.style.background = 'color-mix(in srgb, ' + dash.colors[0] + ' ' + Math.round(8 + Math.max(0, t) * 82) + '%, transparent)';
    if (t > 0.55) td.classList.add('dark');
  }
  return td;
};
const revRows = (idx, key) => PI.areas().map((a) => ({a, avg: idx.get(a + '|All|' + key)})).filter((d) => d.avg);
dash.draw('rev-stype', (tbl) => {
  const idx = revIdx();
  if (!idx) { tbl.replaceChildren(); return; }
  const p = dash.params(), pos = PI.tok(p.pos), pr = p.revp || 'TOTAL', sel = PI.selSet('area');
  const g = dash.data('indy_all');
  const types = g.status === 'ok' ? [...new Set(g.data.map((r) => r.shop_type))].sort() : [];
  const get = (a, s) => idx.get(a + '|' + s + '|' + pos + '#' + pr);
  const rows = revRows(idx, pos + '#' + pr).sort((x, y) => y.avg.pdt_rr - x.avg.pdt_rr);
  const vals = rows.flatMap((d) => types.map((s) => get(d.a, s)?.pdt_rr)).filter((v) => v != null);
  const lo = d3.min(vals) ?? 0, hi = d3.max(vals) ?? 1;
  const thead = PI.el('thead'), hr = PI.el('tr');
  hr.append(PI.el('th', 'l', 'Area \\ Shop Type'), ...types.map((s) => PI.el('th', null, s)), PI.el('th', null, 'AVG (แถว)'));
  thead.append(hr);
  const tb = PI.el('tbody');
  for (const d of rows) {
    const tr = PI.el('tr', sel.has(d.a) ? 'sel' : '');
    const tdn = PI.el('td', 'l click', d.a);
    tdn.addEventListener('click', () => PI.pick('area', d.a));
    tr.append(tdn, ...types.map((s) => revCell(get(d.a, s), null, lo, hi)), revCell(get(d.a, 'All'), 'rowavg'));
    tb.append(tr);
  }
  for (const [k, name] of [['R:BMA', 'เฉลี่ย BMA (I–V)'], ['R:UPC', 'เฉลี่ย UPC'], ['All', 'เฉลี่ยทั้งประเทศ (15 Area)']]) {
    const tr = PI.el('tr', 'tot');
    tr.append(PI.el('td', 'l', name), ...types.map((s) => revCell(get(k, s), 'rowavg')), revCell(get(k, 'All'), 'rowavg'));
    tb.append(tr);
  }
  tbl.replaceChildren(thead, tb);
});
dash.draw('rev-prod', (tbl) => {
  const idx = revIdx();
  if (!idx) { tbl.replaceChildren(); return; }
  const p = dash.params(), pos = PI.tok(p.pos), sel = PI.selSet('area');
  const prods = [['POST', 'Postpaid'], ['DEVICE', 'Device'], ['GIA', 'GIA (ACC)'], ['PRE', 'Prepaid'], ['TOL', 'TOL'], ['TOTAL', 'รวม 5 Product']];
  const get = (a, pr) => idx.get(a + '|All|' + pos + '#' + pr);
  const rows = revRows(idx, pos + '#TOTAL').sort((x, y) => y.avg.pdt_rr - x.avg.pdt_rr);
  const range = {};
  for (const [pr] of prods) { const v = rows.map((d) => get(d.a, pr)?.pdt_rr).filter((x) => x != null); range[pr] = [d3.min(v) ?? 0, d3.max(v) ?? 1]; }
  const thead = PI.el('thead'), hr = PI.el('tr');
  hr.append(PI.el('th', 'l', 'Area'), ...prods.map(([, l]) => PI.el('th', null, l)));
  thead.append(hr);
  const tb = PI.el('tbody');
  for (const d of rows) {
    const tr = PI.el('tr', sel.has(d.a) ? 'sel' : '');
    const tdn = PI.el('td', 'l click', d.a);
    tdn.addEventListener('click', () => PI.pick('area', d.a));
    tr.append(tdn, ...prods.map(([pr]) => revCell(get(d.a, pr), pr === 'TOTAL' ? 'rowavg' : null, pr === 'TOTAL' ? null : range[pr][0], range[pr][1], 'ach')));
    tb.append(tr);
  }
  for (const [k, name] of [['R:BMA', 'เฉลี่ย BMA (I–V)'], ['R:UPC', 'เฉลี่ย UPC'], ['All', 'เฉลี่ยทั้งประเทศ (15 Area)']]) {
    const tr = PI.el('tr', 'tot');
    tr.append(PI.el('td', 'l', name), ...prods.map(([pr]) => revCell(get(k, pr), 'rowavg', null, null, 'ach')));
    tb.append(tr);
  }
  tbl.replaceChildren(thead, tb);
});

// pager, no-sales analysis, performance distribution
document.querySelectorAll('.pi-prev').forEach((b) => b.addEventListener('click', () => { PI.indyPage = Math.max(0, (PI.indyPage || 0) - 1); dash.draw('indytbl'); dash.draw('indypage'); }));
document.querySelectorAll('.pi-next').forEach((b) => b.addEventListener('click', () => { PI.indyPage = (PI.indyPage || 0) + 1; dash.draw('indytbl'); dash.draw('indypage'); }));
dash.draw('indypage', (el) => {
  const rows = PI.indyRows();
  if (!rows) { el.textContent = '—'; return; }
  const pages = Math.max(1, Math.ceil(rows.length / PI.PAGE)), pg = Math.min(PI.indyPage || 0, pages - 1);
  el.textContent = rows.length ? 'แถว ' + d3.format(',')(pg * PI.PAGE + 1) + '–' + d3.format(',')(Math.min(rows.length, (pg + 1) * PI.PAGE)) + ' จาก ' + d3.format(',')(rows.length) + ' คน · หน้า ' + (pg + 1) + '/' + pages : 'ไม่พบข้อมูล';
  document.querySelectorAll('.pi-prev').forEach((b) => { b.disabled = pg <= 0; });
  document.querySelectorAll('.pi-next').forEach((b) => { b.disabled = pg >= pages - 1; });
});

const nosScope = (a, s) => a + '|' + s + '|All|' + PI.tok(dash.params().pos);
dash.draw('nos-lead', (el) => {
  const idx = PI.sumIndex();
  el.replaceChildren();
  if (!idx) { el.textContent = '—'; return; }
  const m = PI.metric(), pr = PI.prod(), r = idx.get(nosScope('All', 'All') + '#' + pr);
  if (!r) { el.textContent = '—'; return; }
  const b = PI.el('b', 'bad', d3.format(',')(r['no_sales_' + m]));
  const t = PI.el('b', null, d3.format(',')(r['with_target_' + m]));
  el.append('จากพนักงานที่มีเป้า ', t, ' คนทั้ง 15 Area มี ', b, ' คน (', PI.el('b', 'bad', d3.format('.1%')(r['no_sales_' + m] / (r['with_target_' + m] || 1))), ') ที่ยังไม่มียอด ' + PI.LABEL[pr] + ' ตารางด้านล่างแยกตาม Area (แถว) และ Shop Type (คอลัมน์)');
});
dash.draw('nos-grid', (tbl) => {
  const idx = PI.sumIndex();
  if (!idx) { tbl.replaceChildren(); return; }
  const m = PI.metric(), pr = PI.prod();
  const g = dash.data('indy_all');
  const types = g.status === 'ok' ? [...new Set(g.data.map((r) => r.shop_type))].sort() : [];
  const get = (a, s) => idx.get(nosScope(a, s) + '#' + pr);
  const rows = PI.areas().map((a) => ({a, r: get(a, 'All')})).filter((d) => d.r).sort((x, y) => y.r['no_sales_' + m] - x.r['no_sales_' + m]);
  const cell = (r, a, s, total) => {
    const td = PI.el('td', total ? 'rowavg' : '');
    if (!r || !r['with_target_' + m]) { td.textContent = '—'; td.classList.add('h-na'); return td; }
    const n = r['no_sales_' + m], share = n / r['with_target_' + m];
    td.append(PI.el('span', 'v', d3.format(',')(n)), PI.el('small', null, d3.format('.0%')(share) + ' ของ ' + r['with_target_' + m]));
    if (!total) {
      td.style.background = 'color-mix(in srgb, var(--color-bad) ' + Math.round(6 + share * 55) + '%, transparent)';
      td.classList.add('nz');
      td.addEventListener('click', () => dash.setParams({area: a === 'All' ? null : [a], stype: s === 'All' ? null : [s], shop: null}));
    }
    return td;
  };
  const thead = PI.el('thead'), hr = PI.el('tr');
  hr.append(PI.el('th', 'l', 'Area \\ Shop Type'), ...types.map((s) => PI.el('th', null, s)), PI.el('th', null, 'รวม (Area)'));
  thead.append(hr);
  const tb = PI.el('tbody');
  for (const d of rows) {
    const tr = PI.el('tr', PI.selSet('area').has(d.a) ? 'sel' : '');
    const tdn = PI.el('td', 'l click', d.a);
    tdn.addEventListener('click', () => PI.pick('area', d.a));
    tr.append(tdn, ...types.map((s) => cell(get(d.a, s), d.a, s)), cell(d.r, d.a, 'All', true));
    tb.append(tr);
  }
  const tr = PI.el('tr', 'tot');
  tr.append(PI.el('td', 'l', 'รวม 15 Area'), ...types.map((s) => cell(get('All', s), 'All', s, true)), cell(get('All', 'All'), 'All', 'All', true));
  tb.append(tr);
  tbl.replaceChildren(thead, tb);
});
dash.draw('nos-top', (el) => {
  const idx = PI.sumIndex();
  el.replaceChildren();
  if (!idx) return;
  const m = PI.metric(), pr = PI.prod(), sel = PI.selSet('area');
  const rows = PI.areas().map((a) => ({a, r: idx.get(nosScope(a, PI.tok(dash.params().stype)) + '#' + pr)})).filter((d) => d.r && d.r['with_target_' + m])
    .sort((x, y) => y.r['no_sales_' + m] - x.r['no_sales_' + m]);
  const max = d3.max(rows, (d) => d.r['no_sales_' + m]) || 1;
  for (const d of rows) {
    const n = d.r['no_sales_' + m];
    const b = PI.el('button', 'pi-hb' + (sel.has(d.a) ? ' sel' : ''));
    b.type = 'button';
    b.addEventListener('click', () => PI.pick('area', d.a));
    const tr = PI.el('span', 'tr'), i = PI.el('i'); i.style.width = (n / max * 100) + '%'; tr.append(i);
    const v = PI.el('span', 'vl');
    v.append(PI.el('span', null, d3.format(',')(n)), ' (' + d3.format('.0%')(n / d.r['with_target_' + m]) + ')');
    b.append(PI.el('span', 'nm', d.a), tr, v);
    el.append(b);
  }
});
dash.draw('distchart', (el) => {
  const idx = PI.sumIndex();
  if (!idx) { el.replaceChildren(); el.classList.add('dash-skeleton'); return; }
  el.classList.remove('dash-skeleton');
  const m = PI.metric(), pr = PI.prod(), sc = PI.scope(), r = idx.get(sc + '#' + pr), sel = dash.params().bucket;
  el.replaceChildren();
  if (!r || el.offsetParent === null) return;
  const B = [['nos', 'no_sales', 'No Sales', '--b-nos'], ['lt50', 'lt50', 'Needs Improvement', '--b-lt50'], ['b50', 'b50', 'Getting There', '--b-b50'], ['b80', 'b80', 'Almost Target', '--b-b80'], ['ge100', 'ge100', 'Target Achieved', '--b-ge100']];
  const tot = r['with_target_' + m] || 1;
  const W = Math.max(300, el.clientWidth), H = 320, top = 28, bot = 52, left = 44;
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`);
  const ymax = d3.max(B, (b) => r[b[1] + '_' + m]) || 1;
  const y = d3.scaleLinear([0, ymax * 1.12], [H - bot, top]).nice();
  const x = d3.scaleBand(B.map((b) => b[0]), [left, W - 8]).padding(0.38);
  const ticks = y.ticks(5);
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', left).attr('x2', W - 8).attr('y1', y).attr('y2', y).attr('stroke', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', left - 8).attr('y', y).attr('dy', '0.35em').attr('text-anchor', 'end').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text(d3.format(','));
  const g = svg.append('g').selectAll('g').data(B).join('g').style('cursor', 'pointer')
    .on('click', (ev, b) => dash.setParams({bucket: sel === b[0] ? null : b[0]}));
  g.append('rect').attr('x', (b) => x(b[0])).attr('width', x.bandwidth()).attr('y', (b) => y(r[b[1] + '_' + m])).attr('height', (b) => y(0) - y(r[b[1] + '_' + m])).attr('rx', 4)
    .style('fill', (b) => `var(${b[3]})`).attr('opacity', (b) => !sel || sel === b[0] ? 1 : 0.35);
  g.append('text').attr('x', (b) => x(b[0]) + x.bandwidth() / 2).attr('y', (b) => y(r[b[1] + '_' + m]) - 7).attr('text-anchor', 'middle').attr('font-size', 13).attr('font-weight', 700).attr('fill', 'var(--color-fg)').text((b) => d3.format(',')(r[b[1] + '_' + m]));
  g.append('text').attr('x', (b) => x(b[0]) + x.bandwidth() / 2).attr('y', H - bot + 18).attr('text-anchor', 'middle').attr('font-size', 12).attr('font-weight', 600).attr('fill', 'var(--color-fg)').text((b) => b[2]);
  g.append('text').attr('x', (b) => x(b[0]) + x.bandwidth() / 2).attr('y', H - bot + 34).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text((b) => d3.format('.1%')(r[b[1] + '_' + m] / tot));
  svg.append('line').attr('x1', left).attr('x2', W - 8).attr('y1', y(0)).attr('y2', y(0)).attr('stroke', 'var(--cds-chart-axis)');
});
