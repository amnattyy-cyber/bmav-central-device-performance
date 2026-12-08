// ===== Device Entry Model board: calcs =====
dash.calc('en_people', {
  inputs: ['entry_people', 'entry_models'],
  title: 'Entry Model รายคน',
  description: 'ยอด Entry 9 รุ่น และ POP (TECNO POP 20C) ต่อคน เทียบ KPI 9 และ 3 เครื่องต่อคน · สถานะ: ทำได้แล้ว / ตาม pace (RR ถึง KPI) / ยังต่ำ / ยังไม่ขาย',
  fn: (entry_people, entry_models) => {
    const KPI_ENTRY = 9, KPI_FOCUS = 3;
    const ent = entry_models.filter((m) => m.group === 'Entry').map((m) => m.code);
    const foc = entry_models.filter((m) => m.group === 'Focus').map((m) => m.code);
    const st = (q, r, k) => q >= k ? 'done' : r >= k ? 'pace' : q > 0 ? 'low' : 'zero';
    return entry_people.map((r) => {
      const n = (c, s) => Number(r[c + s]) || 0;
      const eq = ent.reduce((a, c) => a + n(c, '_q'), 0), er = ent.reduce((a, c) => a + n(c, '_r'), 0);
      const fq = foc.reduce((a, c) => a + n(c, '_q'), 0), fr = foc.reduce((a, c) => a + n(c, '_r'), 0);
      const o = {key: r.key, name: r.name, area: r.area, shop: r.shop, shop_type: r.shop_type, position: r.position};
      for (const c of [...ent, ...foc]) o[c] = n(c, '_q');
      return {...o, entry_qty: eq, entry_rr: Math.round(er * 10) / 10, focus_qty: fq, focus_rr: Math.round(fr * 10) / 10,
        cover: ent.filter((c) => n(c, '_q') > 0).length, entry_status: st(eq, er, KPI_ENTRY), focus_status: st(fq, fr, KPI_FOCUS),
        entry_gap: Math.max(0, KPI_ENTRY - eq), focus_gap: Math.max(0, KPI_FOCUS - fq), zero: eq + fq === 0 ? 1 : 0};
    });
  },
});

dash.calc('en_area', {
  inputs: ['en_people'],
  title: 'Entry Model ราย Area',
  description: 'รวมต่อ Area (และรวม 15 Area) × Type Indy: ยอด MTD, RR, KPI (คน × 9 / คน × 3), %ACH และจำนวนคนตามสถานะ',
  fn: (en_people) => {
    const KPI_ENTRY = 9, KPI_FOCUS = 3;
    const acc = new Map();
    for (const r of en_people) for (const a of ['All', r.area]) for (const p of ['All', r.position]) {
      const k = a + '|' + p;
      let o = acc.get(k);
      if (!o) { o = {key: k, area: a, position: p, people: 0, entry_qty: 0, entry_rr: 0, focus_qty: 0, focus_rr: 0, entry_done: 0, entry_pace: 0, focus_done: 0, focus_pace: 0, both_done: 0, zero: 0, cover_sum: 0}; acc.set(k, o); }
      o.people += 1; o.entry_qty += r.entry_qty; o.entry_rr += r.entry_rr; o.focus_qty += r.focus_qty; o.focus_rr += r.focus_rr;
      if (r.entry_status === 'done') o.entry_done += 1;
      if (r.entry_status === 'done' || r.entry_status === 'pace') o.entry_pace += 1;
      if (r.focus_status === 'done') o.focus_done += 1;
      if (r.focus_status === 'done' || r.focus_status === 'pace') o.focus_pace += 1;
      if (r.entry_status === 'done' && r.focus_status === 'done') o.both_done += 1;
      o.zero += r.zero; o.cover_sum += r.cover;
    }
    return [...acc.values()].map((o) => ({...o, entry_rr: Math.round(o.entry_rr), focus_rr: Math.round(o.focus_rr),
      kpi_entry: o.people * KPI_ENTRY, kpi_focus: o.people * KPI_FOCUS,
      ach_entry: o.entry_rr / (o.people * KPI_ENTRY), ach_focus: o.focus_rr / (o.people * KPI_FOCUS),
      pace_entry_pct: o.entry_pace / o.people, pace_focus_pct: o.focus_pace / o.people, zero_pct: o.zero / o.people, cover_avg: o.cover_sum / o.people}));
  },
});

dash.calc('en_shop', {
  inputs: ['en_people', 'entry_models'],
  title: 'Entry Model รายร้าน',
  description: 'รวมต่อร้าน × Type Indy: ยอด MTD, RR, KPI, %ACH, จำนวนคนตามสถานะ และจำนวนรุ่น Entry ที่ร้านขายได้',
  fn: (en_people, entry_models) => {
    const KPI_ENTRY = 9, KPI_FOCUS = 3;
    const ent = entry_models.filter((m) => m.group === 'Entry').map((m) => m.code);
    const acc = new Map();
    for (const r of en_people) for (const p of ['All', r.position]) {
      const k = r.shop + '|' + p;
      let o = acc.get(k);
      if (!o) { o = {key: k, shop: r.shop, area: r.area, shop_type: r.shop_type, position: p, people: 0, entry_qty: 0, entry_rr: 0, focus_qty: 0, focus_rr: 0, entry_pace: 0, focus_pace: 0, zero: 0, models: {}}; acc.set(k, o); }
      o.people += 1; o.entry_qty += r.entry_qty; o.entry_rr += r.entry_rr; o.focus_qty += r.focus_qty; o.focus_rr += r.focus_rr;
      if (r.entry_status === 'done' || r.entry_status === 'pace') o.entry_pace += 1;
      if (r.focus_status === 'done' || r.focus_status === 'pace') o.focus_pace += 1;
      o.zero += r.zero;
      for (const c of ent) if (r[c] > 0) o.models[c] = 1;
    }
    return [...acc.values()].map(({models, ...o}) => ({...o, entry_rr: Math.round(o.entry_rr), focus_rr: Math.round(o.focus_rr),
      kpi_entry: o.people * KPI_ENTRY, kpi_focus: o.people * KPI_FOCUS,
      ach_entry: o.entry_rr / (o.people * KPI_ENTRY), ach_focus: o.focus_rr / (o.people * KPI_FOCUS),
      entry_need: Math.max(0, o.people * KPI_ENTRY - o.entry_qty), focus_need: Math.max(0, o.people * KPI_FOCUS - o.focus_qty),
      models_sold: Object.keys(models).length}));
  },
});

dash.calc('en_area_model', {
  inputs: ['en_people', 'entry_models'],
  title: 'Entry Model Area × รุ่น',
  description: 'ยอด MTD ต่อ Area (และรวม 15 Area) ต่อรุ่น และต่อ 10 คน',
  fn: (en_people, entry_models) => {
    const codes = entry_models.map((m) => m.code);
    const acc = new Map();
    for (const r of en_people) for (const a of ['All', r.area]) {
      let o = acc.get(a);
      if (!o) { o = {area: a, people: 0}; for (const c of codes) o[c] = 0; acc.set(a, o); }
      o.people += 1;
      for (const c of codes) o[c] += r[c] || 0;
    }
    const out = [];
    for (const o of acc.values()) for (const c of codes) out.push({key: o.area + '|' + c, area: o.area, code: c, qty: o[c], per10: o[c] / o.people * 10, people: o.people});
    return out;
  },
});

dash.calc('en_model', {
  inputs: ['entry_models'],
  title: 'Entry Model รายรุ่น',
  description: 'เป้ารายรุ่น ยอด MTD และ RR ของทุกร้าน %ACH = RR ÷ เป้า และยอดที่ต้องขายต่อวันในวันที่เหลือ',
  fn: (entry_models) => entry_models.map((m) => {
    const d = new Date(m.data_asof + 'T00:00:00Z'), dim = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(), left = dim - d.getUTCDate();
    return {...m, ach: m.target > 0 ? m.rr_all / m.target : null, gap: Math.max(0, m.target - m.qty_all), days_left: left, need_per_day: left > 0 ? Math.max(0, m.target - m.qty_all) / left : null};
  }),
});

dash.calc('en_brand', {
  inputs: ['entry_models'],
  title: 'Entry Model รายแบรนด์',
  description: 'รวมเป้า ยอด MTD และ RR ของรุ่นในแคมเปญต่อแบรนด์',
  fn: (entry_models) => {
    const acc = new Map();
    for (const m of entry_models) {
      let o = acc.get(m.brand);
      if (!o) { o = {brand: m.brand, models: 0, target: 0, qty_all: 0, rr_all: 0}; acc.set(m.brand, o); }
      o.models += 1; o.target += m.target; o.qty_all += m.qty_all; o.rr_all += m.rr_all;
    }
    return [...acc.values()].map((o) => ({...o, rr_all: Math.round(o.rr_all), ach: o.target > 0 ? o.rr_all / o.target : null, gap: Math.max(0, o.target - o.qty_all)}));
  },
});

dash.calc('en_total', {
  inputs: ['entry_models'],
  title: 'Entry Model ภาพรวม',
  description: 'รวม Entry 9 รุ่น, POP และทั้งแคมเปญ: เป้า ยอด MTD, RR, %ACH และยอดที่ต้องขายต่อวันในวันที่เหลือ',
  fn: (entry_models) => {
    const out = [];
    for (const g of ['Entry', 'Focus', 'All']) {
      const ms = entry_models.filter((m) => g === 'All' || m.group === g);
      const target = ms.reduce((a, m) => a + m.target, 0), qty = ms.reduce((a, m) => a + m.qty_all, 0), rr = ms.reduce((a, m) => a + m.rr_all, 0);
      const asof = ms[0].data_asof, d = new Date(asof + 'T00:00:00Z'), dim = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(), left = dim - d.getUTCDate();
      out.push({group: g, models: ms.length, target, qty_all: qty, rr_all: Math.round(rr), ach: rr / target, gap: Math.max(0, target - qty), days_left: left, need_per_day: left > 0 ? Math.max(0, target - qty) / left : null, data_asof: asof});
    }
    return out;
  },
});

window.EN = {
  KPI_ENTRY: 9, KPI_FOCUS: 3,
  HOME: 'BMA V - Central',
  area: () => dash.params().eArea || 'BMA V - Central',
  pos: () => dash.params().ePos || 'All',
  n: (v) => v == null ? '–' : d3.format(',.0f')(v),
  n1: (v) => v == null ? '–' : d3.format(',.1f')(v),
  pct: (v) => v == null || !isFinite(v) ? '–' : d3.format('.1%')(v),
  band: (v) => v == null ? 'na' : v >= 1 ? 'ok' : v >= 0.8 ? 'warn' : 'bad',
  where: (o) => Object.entries(o).map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&'),
  mk: (el, src, o, field) => { el.dataset.source = src; el.dataset.where = EN.where(o); el.dataset.field = field; return el; },
  el: (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; },
  rows: (id) => { const g = dash.data(id); return g.status === 'ok' ? g.data : null; },
  STATUS: {done: 'ทำได้แล้ว', pace: 'ตาม pace', low: 'ยังต่ำ', zero: 'ยังไม่ขาย'},
  bar: (v) => {
    const b = EN.el('div', 'en-bar'), i = EN.el('i', EN.band(v)), s = EN.el('s');
    i.style.width = Math.min(100, (v || 0) / 1.25 * 100) + '%'; s.style.left = (100 / 1.25) + '%';
    b.append(i, s, EN.el('span', null, EN.pct(v))); return b;
  },
  arr: (name) => { const v = dash.params()[name]; return Array.isArray(v) ? v.filter((x) => x != null && x !== '') : (v == null || v === '' ? [] : [v]); },
  mkIf: (ok, el, src, o, f) => ok ? EN.mk(el, src, o, f) : el,
  // aggregate people rows the same way as the en_area / en_shop calcs (used when a Function or Shop filter is on)
  agg: (rows, keyOf, extra) => {
    const acc = new Map();
    for (const r of rows) {
      const k = keyOf(r);
      let o = acc.get(k);
      if (!o) { o = {key: null, people: 0, entry_qty: 0, entry_rr: 0, focus_qty: 0, focus_rr: 0, entry_done: 0, entry_pace: 0, focus_done: 0, focus_pace: 0, zero: 0, cover_sum: 0, models: {}, ...extra(r, k)}; acc.set(k, o); }
      o.people += 1; o.entry_qty += r.entry_qty; o.entry_rr += r.entry_rr; o.focus_qty += r.focus_qty; o.focus_rr += r.focus_rr;
      if (r.entry_status === 'done') o.entry_done += 1;
      if (r.entry_status === 'done' || r.entry_status === 'pace') o.entry_pace += 1;
      if (r.focus_status === 'done') o.focus_done += 1;
      if (r.focus_status === 'done' || r.focus_status === 'pace') o.focus_pace += 1;
      o.zero += r.zero; o.cover_sum += r.cover;
      for (const c of EN.entryCodes()) if (r[c] > 0) o.models[c] = 1;
    }
    return [...acc.values()].map(({models, ...o}) => ({...o, entry_rr: Math.round(o.entry_rr), focus_rr: Math.round(o.focus_rr),
      kpi_entry: o.people * EN.KPI_ENTRY, kpi_focus: o.people * EN.KPI_FOCUS,
      ach_entry: o.entry_rr / (o.people * EN.KPI_ENTRY), ach_focus: o.focus_rr / (o.people * EN.KPI_FOCUS),
      pace_entry_pct: o.entry_pace / o.people, pace_focus_pct: o.focus_pace / o.people, zero_pct: o.zero / o.people, cover_avg: o.cover_sum / o.people,
      entry_need: Math.max(0, o.people * EN.KPI_ENTRY - o.entry_qty), focus_need: Math.max(0, o.people * EN.KPI_FOCUS - o.focus_qty), models_sold: Object.keys(models).length}));
  },
  entryCodes: () => (EN.rows('entry_models') || []).filter((m) => m.group === 'Entry').map((m) => m.code),
  // people filtered by Function (all areas) and, for the drill-down, by area and Shop
  peopleByPos: () => { const pp = EN.rows('en_people'); if (!pp) return null; const P = new Set(EN.arr('ePos')); return P.size ? pp.filter((r) => P.has(r.position)) : pp; },
  peopleDrill: () => { const pp = EN.peopleByPos(); if (!pp) return null; const a = EN.area(), S = new Set(EN.arr('eShops')); return pp.filter((r) => r.area === a && (!S.size || S.has(r.shop))); },
  // area rows (+ All): from the calc when no Function filter, else aggregated
  areaRows: () => {
    const calc = EN.rows('en_area');
    if (!calc) return null;
    if (!EN.arr('ePos').length) return {exact: true, rows: calc.filter((r) => r.position === 'All')};
    const pp = EN.peopleByPos() || [];
    const rows = [...EN.agg(pp, (r) => r.area, (r, k) => ({area: k, position: 'filter'})), ...EN.agg(pp, () => 'All', () => ({area: 'All', position: 'filter'}))];
    return {exact: false, rows};
  },
  shopRows: () => {
    const calc = EN.rows('en_shop');
    if (!calc) return null;
    const a = EN.area(), S = new Set(EN.arr('eShops'));
    if (!EN.arr('ePos').length) return {exact: true, rows: calc.filter((r) => r.area === a && r.position === 'All' && (!S.size || S.has(r.shop)))};
    return {exact: false, rows: EN.agg(EN.peopleDrill() || [], (r) => r.shop, (r) => ({shop: r.shop, area: r.area, shop_type: r.shop_type, position: 'filter'}))};
  },
  drillRow: () => {
    const pp = EN.peopleDrill();
    if (!pp) return null;
    if (!EN.arr('ePos').length && !EN.arr('eShops').length) { const r = (EN.rows('en_area') || []).find((x) => x.key === EN.area() + '|All'); return r ? {exact: true, row: r} : null; }
    const r = EN.agg(pp, () => EN.area(), (x, k) => ({area: k}))[0];
    return r ? {exact: false, row: r} : null;
  },
  mixRows: () => {
    const calc = EN.rows('en_area_model'), ms = EN.rows('entry_models');
    if (!calc || !ms) return null;
    if (!EN.arr('ePos').length) return {exact: true, rows: calc};
    const pp = EN.peopleByPos() || [], out = [];
    const by = new Map();
    for (const r of pp) for (const a of ['All', r.area]) { let o = by.get(a); if (!o) { o = {people: 0}; by.set(a, o); } o.people += 1; for (const m of ms) o[m.code] = (o[m.code] || 0) + (r[m.code] || 0); }
    for (const [a, o] of by) for (const m of ms) out.push({key: null, area: a, code: m.code, qty: o[m.code] || 0, per10: (o[m.code] || 0) / o.people * 10, people: o.people});
    return {exact: false, rows: out};
  },
  sorts: {area: {col: 'ach_entry', dir: -1}, shop: {col: 'ach_entry', dir: -1}, indy: {col: 'entry_qty', dir: -1}},
  sortRows: (rows, st) => rows.slice().sort((a, b) => {
    const x = a[st.col], y = b[st.col];
    if (typeof x === 'string' || typeof y === 'string') return st.dir * String(x ?? '').localeCompare(String(y ?? ''));
    return st.dir * ((x ?? -Infinity) - (y ?? -Infinity)) || 0;
  }),
  head: (tbl, cols, st, redraw) => {
    const thead = EN.el('thead'), hr = EN.el('tr');
    for (const c of cols) {
      const th = EN.el('th', c.cls || '', c.t + (st && st.col === c.f ? (st.dir > 0 ? ' ↑' : ' ↓') : ''));
      if (c.f && !c.nofield) th.dataset.field = c.f;
      if (st && c.f) {
        th.setAttribute('aria-sort', st.col === c.f ? (st.dir > 0 ? 'ascending' : 'descending') : 'none');
        th.addEventListener('click', () => { if (st.col === c.f) st.dir = -st.dir; else { st.col = c.f; st.dir = c.cls ? 1 : -1; } dash.draw(redraw); });
      }
      hr.append(th);
    }
    thead.append(hr); return thead;
  },
};
// ===== tabs and controls =====
document.querySelectorAll('.pi-tabbtn').forEach((b) => b.addEventListener('click', () => { dash.setParams({tab: b.dataset.tab}); dash.setLink(b.dataset.tab); }));
if (location.hash === '#entry' && dash.params().tab !== 'entry') dash.setParams({tab: 'entry'});
document.querySelectorAll('.en-search').forEach((q) => q.addEventListener('input', () => { dash.draw('en-indy-tbl'); dash.draw('en-indy-note'); }));
dash.onData(() => {
  const tab = dash.params().tab === 'entry' ? 'entry' : 'pdt';
  document.querySelectorAll('.pi-tab').forEach((t) => { t.hidden = t.dataset.tab !== tab; });
  document.querySelectorAll('.pi-tabbtn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
});
dash.draw('en-area-sel', (sel) => {
  const rows = EN.rows('entry_people') || [];
  const areas = [...new Set(rows.map((r) => r.area))].sort();
  sel.replaceChildren(...areas.map((a) => new Option(a, a)));
  sel.value = EN.area();
  sel.onchange = () => dash.setParams({eArea: sel.value, eShops: null});
});
const EN_MS = {eShops: {all: 'ทุกร้านใน Area', opts: () => [...new Set((EN.rows('entry_people') || []).filter((r) => r.area === EN.area()).map((r) => r.shop))].sort()},
  ePos: {all: 'ทุก Function', opts: () => [...new Set((EN.rows('entry_people') || []).map((r) => r.position))].sort()}};
dash.draw('en-msl', (el) => {
  const c = EN_MS[el.dataset.name], opts = c.opts(), sel = EN.arr(el.dataset.name).filter((v) => opts.includes(v));
  el.textContent = !sel.length ? c.all + ' (' + opts.length + ')' : sel.length === 1 ? sel[0] : 'เลือก ' + sel.length + ' จาก ' + opts.length;
});
dash.draw('en-ms', (el) => {
  const name = el.dataset.name, opts = EN_MS[name].opts(), cur = new Set(EN.arr(name).filter((v) => opts.includes(v)));
  const set = (vals) => dash.setParams({[name]: !vals.length || vals.length === opts.length ? null : vals});
  const bar = EN.el('div', 'pi-ms-bar'), all = EN.el('button', null, 'เลือกทั้งหมด'); all.type = 'button'; all.onclick = () => set([]); bar.append(all);
  const list = EN.el('div', 'pi-ms-list');
  opts.forEach((v, i) => {
    const lab = EN.el('label', 'pi-ms-opt'), cb = document.createElement('input');
    cb.type = 'checkbox'; cb.id = 'en-ms-' + name + '-' + i; cb.checked = !cur.size || cur.has(v);
    cb.onchange = () => set([...list.querySelectorAll('input')].filter((x) => x.checked).map((x) => opts[Number(x.id.split('-').pop())]));
    const only = EN.el('button', 'pi-ms-only', 'เฉพาะอันนี้'); only.type = 'button'; only.onclick = (ev) => { ev.preventDefault(); set([v]); };
    lab.append(cb, EN.el('span', null, v), only); list.append(lab);
  });
  el.replaceChildren(bar, list);
});
dash.draw('en-sub', (el) => {
  const ms = EN.rows('entry_models');
  if (!ms || !ms.length) { el.textContent = '—'; return; }
  const m = ms[0];
  el.replaceChildren('เดือน ' + d3.utcFormat('%b %Y')(new Date(m.month + '-01')) + ' · ข้อมูล ณ ',
    EN.mk(EN.el('b', null, d3.utcFormat('%-d %b %Y')(new Date(m.data_asof))), 'entry_models', {code: m.code}, 'data_asof'),
    ' · KPI ใช้กับพนักงานทุกคนที่มีเป้า Device · %ACH ใช้ RR (คาดการณ์สิ้นเดือน)');
});
dash.draw('en-kpi', (el) => {
  const ms = EN.rows('entry_models');
  el.replaceChildren();
  if (!ms) return;
  const ent = ms.filter((m) => m.group === 'Entry'), foc = ms.filter((m) => m.group === 'Focus');
  const tE = ent.reduce((a, m) => a + m.target, 0), tF = foc.reduce((a, m) => a + m.target, 0);
  const li = (...p) => { const l = EN.el('li'); l.append(...p); el.append(l); };
  li('POP (' + foc.map((m) => m.sub_model.replace(/\s+\d+\/\d+GB$/, '')).join(', ') + ') ', EN.el('b', null, EN.KPI_FOCUS), ' เครื่อง/คน');
  li('Entry ' + ent.length + ' รุ่น (รุ่นไหนก็ได้) ', EN.el('b', null, EN.KPI_ENTRY), ' เครื่อง/คน');
  li('แนะนำครอบคลุม รุ่นละ ', EN.el('b', null, '1'), ' เครื่อง/คน (รุ่นที่สาขามีสต็อก)');
  li('เป้ารวม ', EN.el('b', null, EN.n(tE + tF)), ' เครื่อง · Entry ' + EN.n(tE) + ' · POP ' + EN.n(tF));
});
// ===== overview, model, brand =====
dash.draw('en-cards', (el) => {
  const t = EN.rows('en_total');
  el.replaceChildren();
  if (!t) { el.classList.add('dash-skeleton'); return; }
  el.classList.remove('dash-skeleton');
  const lab = {Entry: 'Entry Model', Focus: 'POP · TECNO POP 20C', All: 'รวมทั้งแคมเปญ'};
  for (const r of t) {
    const w = {group: r.group}, card = EN.el('article', 'pi-card');
    const h = EN.el('div', 'pi-card-h'); h.append(EN.el('h3', null, lab[r.group]), EN.el('span', 'pi-asof', r.models + ' รุ่น'));
    const big = EN.mk(EN.el('div', 'pi-big ' + EN.band(r.ach), EN.pct(r.ach)), 'en_total', w, 'ach');
    const prog = EN.bar(r.ach);
    const kv = EN.el('dl', 'pi-kv');
    const add = (l, f, fmt) => kv.append(EN.el('dt', null, l), EN.mk(EN.el('dd', null, fmt(r[f])), 'en_total', w, f));
    add('เป้า (เครื่อง)', 'target', EN.n); add('ขายแล้ว MTD', 'qty_all', EN.n); add('RR สิ้นเดือน', 'rr_all', EN.n); add('ต้องขาย/วัน (' + r.days_left + ' วันที่เหลือ)', 'need_per_day', EN.n1);
    card.append(h, EN.el('div', 'pi-asof', '%ACH (RR ÷ เป้า)'), big, prog, kv);
    el.append(card);
  }
});
dash.draw('en-people-cards', (el) => {
  const ar = EN.areaRows();
  el.replaceChildren();
  if (!ar) return;
  const r = ar.rows.find((x) => x.area === 'All');
  if (!r) return;
  const w = {key: r.key};
  const card = (title, f, sub, color) => {
    const c = EN.el('div', 'en-pc'); c.style.setProperty('--pc', color);
    c.append(EN.el('span', 't', title), EN.mkIf(ar.exact, EN.el('span', 'n', EN.n(r[f])), 'en_area', w, f), EN.el('span', 's', sub(r[f])));
    el.append(c);
  };
  const of = (v) => d3.format('.1%')(v / r.people) + ' ของ ' + EN.n(r.people) + ' คน' + (ar.exact ? 'ที่มีเป้า Device' : ' (ตาม Function ที่เลือก)');
  card('Entry ≥ ' + EN.KPI_ENTRY + ' · ทำได้แล้ว', 'entry_done', of, 'var(--color-ok)');
  card('Entry · ตาม pace (RR ≥ ' + EN.KPI_ENTRY + ')', 'entry_pace', of, 'color-mix(in srgb,var(--color-ok) 55%,var(--color-warn))');
  card('POP ≥ ' + EN.KPI_FOCUS + ' · ทำได้แล้ว', 'focus_done', of, 'var(--color-ok)');
  card('POP · ตาม pace (RR ≥ ' + EN.KPI_FOCUS + ')', 'focus_pace', of, 'color-mix(in srgb,var(--color-ok) 55%,var(--color-warn))');
  card('ยังไม่ขายเลย (Entry + POP = 0)', 'zero', of, 'var(--color-bad)');
});
dash.draw('en-model-tbl', (tbl) => {
  const rows = EN.rows('en_model');
  if (!rows) { tbl.replaceChildren(); return; }
  const cols = [{f: 'no', t: '#'}, {f: 'brand', t: 'Brand', cls: 'l'}, {f: 'sub_model', t: 'รุ่น', cls: 'l'}, {f: 'group', t: 'กลุ่ม', cls: 'l'}, {f: 'target', t: 'เป้า'}, {f: 'qty_all', t: 'MTD'}, {f: 'rr_all', t: 'RR'}, {f: 'ach', t: '%ACH (RR)'}, {f: 'need_per_day', t: 'ต้องขาย/วัน'}];
  const tb = EN.el('tbody');
  for (const r of rows.slice().sort((a, b) => a.no - b.no)) {
    const tr = EN.el('tr'); tr.dataset.key = r.code;
    tr.append(EN.el('td', null, r.no), EN.el('td', 'l', r.brand), EN.el('td', 'l', r.sub_model), EN.el('td', 'l', r.group), EN.el('td', null, EN.n(r.target)), EN.el('td', null, EN.n(r.qty_all)), EN.el('td', null, EN.n(r.rr_all)));
    const tdb = EN.el('td', 'bar'); tdb.append(EN.bar(r.ach)); tr.append(tdb, EN.el('td', null, EN.n1(r.need_per_day)));
    tb.append(tr);
  }
  tbl.replaceChildren(EN.head(tbl, cols, null), tb);
});
dash.draw('en-brand-tbl', (tbl) => {
  const rows = EN.rows('en_brand');
  if (!rows) { tbl.replaceChildren(); return; }
  const cols = [{f: 'brand', t: 'Brand', cls: 'l'}, {f: 'target', t: 'เป้า'}, {f: 'qty_all', t: 'MTD'}, {f: 'rr_all', t: 'RR'}, {f: 'ach', t: '%ACH (RR)'}];
  const tb = EN.el('tbody');
  for (const r of rows.slice().sort((a, b) => b.target - a.target)) {
    const tr = EN.el('tr'); tr.dataset.key = r.brand;
    tr.append(EN.el('td', 'l', r.brand), EN.el('td', null, EN.n(r.target)), EN.el('td', null, EN.n(r.qty_all)), EN.el('td', null, EN.n(r.rr_all)));
    const tdb = EN.el('td', 'bar'); tdb.append(EN.bar(r.ach)); tr.append(tdb);
    tb.append(tr);
  }
  tbl.replaceChildren(EN.head(tbl, cols, null), tb);
});
// ===== by area, area x model =====
dash.draw('en-area-tbl', (tbl) => {
  const ar = EN.areaRows();
  if (!ar) { tbl.replaceChildren(); return; }
  const sel = EN.area(), st = EN.sorts.area;
  const rows = EN.sortRows(ar.rows.filter((r) => r.area !== 'All'), st);
  const tot = ar.rows.find((r) => r.area === 'All');
  const cols = [{f: 'area', t: 'Area', cls: 'l'}, {f: 'people', t: 'คน'}, {f: 'entry_qty', t: 'Entry MTD'}, {f: 'entry_rr', t: 'Entry RR'}, {f: 'kpi_entry', t: 'KPI Entry'}, {f: 'ach_entry', t: '%ACH Entry'},
    {f: 'focus_qty', t: 'POP MTD'}, {f: 'focus_rr', t: 'POP RR'}, {f: 'kpi_focus', t: 'KPI POP'}, {f: 'ach_focus', t: '%ACH POP'},
    {f: 'pace_entry_pct', t: '% คน Entry ตาม pace'}, {f: 'pace_focus_pct', t: '% คน POP ตาม pace'}, {f: 'zero_pct', t: '% ยังไม่ขาย'}, {f: 'cover_avg', t: 'รุ่นเฉลี่ย/คน'}];
  const line = (r, cls) => {
    const tr = EN.el('tr', cls); if (ar.exact) tr.dataset.key = r.key;
    const tdn = EN.el('td', 'l click', r.area === 'All' ? 'รวม 15 Area' : r.area);
    if (r.area !== 'All') tdn.addEventListener('click', () => { dash.setParams({eArea: r.area}); document.getElementById('en-drill')?.scrollIntoView({behavior: 'smooth'}); });
    tr.append(tdn, EN.el('td', null, EN.n(r.people)), EN.el('td', null, EN.n(r.entry_qty)), EN.el('td', null, EN.n(r.entry_rr)), EN.el('td', null, EN.n(r.kpi_entry)), EN.el('td', 'h-' + EN.band(r.ach_entry), EN.pct(r.ach_entry)),
      EN.el('td', null, EN.n(r.focus_qty)), EN.el('td', null, EN.n(r.focus_rr)), EN.el('td', null, EN.n(r.kpi_focus)), EN.el('td', 'h-' + EN.band(r.ach_focus), EN.pct(r.ach_focus)),
      EN.el('td', null, EN.pct(r.pace_entry_pct)), EN.el('td', null, EN.pct(r.pace_focus_pct)), EN.el('td', r.zero_pct > 0.3 ? 'neg' : '', EN.pct(r.zero_pct)), EN.el('td', null, EN.n1(r.cover_avg)));
    return tr;
  };
  const tb = EN.el('tbody');
  for (const r of rows) tb.append(line(r, (r.area === EN.HOME ? 'home' : '') + (r.area === sel ? ' sel' : '')));
  if (tot) tb.append(line(tot, 'tot'));
  tbl.replaceChildren(EN.head(tbl, cols, st, 'en-area-tbl'), tb);
});
dash.draw('en-mix-tbl', (tbl) => {
  const mx = EN.mixRows(), ms = EN.rows('entry_models');
  if (!mx || !ms) { tbl.replaceChildren(); return; }
  const mix = mx.rows;
  const codes = ms.slice().sort((a, b) => a.no - b.no);
  const areas = [...new Set(mix.map((r) => r.area))].filter((a) => a !== 'All').sort();
  const get = (a, c) => mix.find((r) => r.area === a && r.code === c);
  const max = {};
  for (const m of codes) max[m.code] = d3.max(areas, (a) => get(a, m.code)?.per10) || 0;
  const thead = EN.el('thead'), hr = EN.el('tr');
  hr.append(EN.el('th', 'l', 'Area'), ...codes.map((m) => EN.el('th', null, m.sub_model.replace(/\s+\d+\/\d+GB$/, '') + (/(4\/128GB)/.test(m.sub_model) && m.brand === 'INFINIX' ? ' 128' : m.brand === 'INFINIX' ? ' 64' : ''))));
  thead.append(hr);
  const tb = EN.el('tbody');
  for (const a of [...areas, 'All']) {
    const tr = EN.el('tr', (a === EN.HOME ? 'home' : '') + (a === 'All' ? ' tot' : ''));
    tr.append(EN.el('td', 'l', a === 'All' ? 'รวม 15 Area' : a));
    for (const m of codes) {
      const r = get(a, m.code), td = EN.el('td', 'cx');
      if (!r) { td.textContent = '—'; tr.append(td); continue; }
      const v = EN.mkIf(mx.exact, EN.el('span', null, EN.n(r.qty)), 'en_area_model', {key: r.key}, 'qty');
      td.append(v, EN.el('small', null, EN.n1(r.per10)));
      if (a !== 'All' && max[m.code] > 0) {
        const t = r.per10 / max[m.code];
        td.style.background = 'color-mix(in srgb, ' + dash.colors[0] + ' ' + Math.round(4 + t * 50) + '%, transparent)';
      }
      if (r.qty === 0) td.classList.add('h-na');
      tr.append(td);
    }
    tb.append(tr);
  }
  tbl.replaceChildren(thead, tb);
});
// ===== drill-down: shops and people =====
dash.draw('en-drill-title', (el) => { const s = EN.arr('eShops'), p = EN.arr('ePos'); el.textContent = 'เจาะลึก · ' + EN.area() + (s.length ? ' · ' + s.length + ' ร้าน' : '') + (p.length ? ' · ' + p.join(', ') : ''); });
dash.draw('en-shop-tbl', (tbl) => {
  const sr = EN.shopRows();
  if (!sr) { tbl.replaceChildren(); return; }
  const st = EN.sorts.shop;
  const rows = EN.sortRows(sr.rows, st);
  const cols = [{f: 'shop', t: 'Shop', cls: 'l w'}, {f: 'shop_type', t: 'Type', cls: 'l'}, {f: 'people', t: 'คน'}, {f: 'entry_qty', t: 'Entry MTD'}, {f: 'entry_rr', t: 'Entry RR'}, {f: 'kpi_entry', t: 'KPI Entry'}, {f: 'ach_entry', t: '%ACH Entry'}, {f: 'entry_need', t: 'Entry ขาด'},
    {f: 'focus_qty', t: 'POP MTD'}, {f: 'focus_rr', t: 'POP RR'}, {f: 'kpi_focus', t: 'KPI POP'}, {f: 'ach_focus', t: '%ACH POP'}, {f: 'focus_need', t: 'POP ขาด'},
    {f: 'entry_pace', t: 'คน Entry ตาม pace'}, {f: 'focus_pace', t: 'คน POP ตาม pace'}, {f: 'zero', t: 'คนยังไม่ขาย'}, {f: 'models_sold', t: 'รุ่น Entry ที่ขายได้'}];
  const tb = EN.el('tbody');
  for (const r of rows) {
    const tr = EN.el('tr'); if (sr.exact) tr.dataset.key = r.key;
    tr.append(EN.el('td', 'l w', r.shop), EN.el('td', 'l', r.shop_type), EN.el('td', null, EN.n(r.people)), EN.el('td', null, EN.n(r.entry_qty)), EN.el('td', null, EN.n(r.entry_rr)), EN.el('td', null, EN.n(r.kpi_entry)),
      EN.el('td', 'h-' + EN.band(r.ach_entry), EN.pct(r.ach_entry)), EN.el('td', r.entry_need ? 'neg' : 'pos', EN.n(r.entry_need)),
      EN.el('td', null, EN.n(r.focus_qty)), EN.el('td', null, EN.n(r.focus_rr)), EN.el('td', null, EN.n(r.kpi_focus)), EN.el('td', 'h-' + EN.band(r.ach_focus), EN.pct(r.ach_focus)), EN.el('td', r.focus_need ? 'neg' : 'pos', EN.n(r.focus_need)),
      EN.el('td', null, EN.n(r.entry_pace)), EN.el('td', null, EN.n(r.focus_pace)), EN.el('td', r.zero ? 'neg' : '', EN.n(r.zero)), EN.el('td', null, EN.n(r.models_sold)));
    tb.append(tr);
  }
  tbl.replaceChildren(EN.head(tbl, cols, st, 'en-shop-tbl'), tb);
});
EN.indyRows = () => {
  const all = EN.peopleDrill();
  if (!all) return null;
  const qEl = document.querySelector('.en-search'), q = (qEl ? qEl.value : '').trim().toLowerCase();
  return all.filter((r) => !q || (r.name + ' ' + r.shop).toLowerCase().includes(q));
};
dash.draw('en-indy-note', (el) => {
  const rows = EN.indyRows();
  el.textContent = rows ? 'แสดง ' + EN.n(rows.length) + ' คน · ช่องสีเขียว = ขายรุ่นนั้นได้แล้ว · สถานะ: ทำได้แล้ว (MTD ถึง KPI) / ตาม pace (RR ถึง KPI) / ยังต่ำ / ยังไม่ขาย' : '—';
});
dash.draw('en-indy-tbl', (tbl) => {
  const ms = EN.rows('entry_models'), rows0 = EN.indyRows();
  if (!ms || !rows0) { tbl.replaceChildren(); return; }
  const st = EN.sorts.indy, codes = ms.slice().sort((a, b) => a.no - b.no);
  const short = (m) => m.sub_model.replace(/^(GALAXY|OPPO|VIVO|REDMI|INFINIX SMART|HONOR|TECNO)\s+/, '').replace(/\s+4G|\s+\d+\/\d+GB$/g, '').trim() + (m.brand === 'INFINIX' ? (/128GB/.test(m.sub_model) ? ' 128' : ' 64') : '');
  const cols = [{f: 'shop', t: 'Shop', cls: 'l w'}, {f: 'name', t: 'ชื่อ-สกุล', cls: 'l'}, {f: 'position', t: 'Type Indy', cls: 'l'},
    ...codes.map((m) => ({f: m.code, t: short(m)})), {f: 'entry_qty', t: 'Entry / ' + EN.KPI_ENTRY}, {f: 'entry_status', t: 'สถานะ Entry', cls: 'l'}, {f: 'focus_qty', t: 'POP / ' + EN.KPI_FOCUS}, {f: 'focus_status', t: 'สถานะ POP', cls: 'l'},
    {f: 'cover', t: 'รุ่น Entry ที่ขาย'}, {f: 'entry_gap', t: 'Entry ขาด'}, {f: 'focus_gap', t: 'POP ขาด'}];
  const rows = EN.sortRows(rows0, st);
  const tb = EN.el('tbody');
  for (const r of rows) {
    const tr = EN.el('tr'); tr.dataset.key = r.key;
    tr.append(EN.el('td', 'l w', r.shop), EN.el('td', 'l', r.name), EN.el('td', 'l', r.position));
    for (const m of codes) tr.append(EN.el('td', 'm ' + (r[m.code] > 0 ? 'm1' : 'm0'), r[m.code] > 0 ? EN.n(r[m.code]) : '·'));
    const chip = (s) => { const td = EN.el('td', 'l'); td.append(EN.el('span', 'en-chip ' + s, EN.STATUS[s])); return td; };
    tr.append(EN.el('td', null, EN.n(r.entry_qty)), chip(r.entry_status), EN.el('td', null, EN.n(r.focus_qty)), chip(r.focus_status), EN.el('td', null, EN.n(r.cover)),
      EN.el('td', r.entry_gap ? 'neg' : 'pos', EN.n(r.entry_gap)), EN.el('td', r.focus_gap ? 'neg' : 'pos', EN.n(r.focus_gap)));
    tb.append(tr);
  }
  tbl.replaceChildren(EN.head(tbl, cols, st, 'en-indy-tbl'), tb);
});
// ===== insights and targets =====
const enB = (txt, src, o, f) => { const b = EN.el('b', null, txt); if (src) EN.mk(b, src, o, f); return b; };
const enLi = (el, ...p) => { const l = EN.el('li'); l.append(...p); el.append(l); };
dash.draw('en-ins-nat', (el) => {
  const t = EN.rows('en_total'), md = EN.rows('en_model'), br = EN.rows('en_brand'), ar = EN.rows('en_area');
  el.replaceChildren();
  if (!t || !md || !br || !ar) { el.textContent = '—'; return; }
  const all = t.find((r) => r.group === 'All'), ent = t.find((r) => r.group === 'Entry'), foc = t.find((r) => r.group === 'Focus');
  enLi(el, 'ทั้งแคมเปญคาดว่าจะปิดที่ ', enB(EN.pct(all.ach), 'en_total', {group: 'All'}, 'ach'), ' ของเป้า ' + EN.n(all.target) + ' เครื่อง (RR ' + EN.n(all.rr_all) + ') · Entry ', enB(EN.pct(ent.ach), 'en_total', {group: 'Entry'}, 'ach'), ' · POP ', enB(EN.pct(foc.ach), 'en_total', {group: 'Focus'}, 'ach'));
  enLi(el, 'เหลือ ' + all.days_left + ' วัน ต้องขายเฉลี่ยวันละ ', enB(EN.n(all.need_per_day), 'en_total', {group: 'All'}, 'need_per_day'), ' เครื่องทั้งประเทศจึงจะถึงเป้า (POP วันละ ' + EN.n(foc.need_per_day) + ')');
  const sold = md.filter((m) => m.qty_all > 0);
  if (sold.length) {
    const hi = sold.reduce((a, b) => b.ach > a.ach ? b : a), lo = sold.reduce((a, b) => b.ach < a.ach ? b : a);
    enLi(el, 'รุ่นที่วิ่งดีที่สุดเทียบเป้า: ', enB(hi.sub_model), ' ', enB(EN.pct(hi.ach), 'en_model', {code: hi.code}, 'ach'), ' · ต่ำสุด: ', enB(lo.sub_model), ' ', enB(EN.pct(lo.ach), 'en_model', {code: lo.code}, 'ach'));
  }
  for (const m of md.filter((x) => x.qty_all === 0)) enLi(el, enB(m.sub_model), ' (เป้า ' + EN.n(m.target) + ') ยังไม่มียอดขายเลยทั้งประเทศ อาจยังไม่เปิดขายหรือยังไม่มีสต็อก');
  const gapB = br.filter((b) => b.ach != null).reduce((a, b) => (b.target - b.rr_all) > (a.target - a.rr_all) ? b : a);
  enLi(el, 'แบรนด์ที่ห่างเป้ามากที่สุด (RR): ', enB(gapB.brand), ' ขาดอีก ', enB(EN.n(gapB.target - gapB.rr_all)), ' เครื่อง (%ACH ', enB(EN.pct(gapB.ach), 'en_brand', {brand: gapB.brand}, 'ach'), ')');
  const tot = ar.find((r) => r.key === 'All|All');
  if (tot) enLi(el, 'พนักงานตาม pace Entry ', enB(EN.pct(tot.pace_entry_pct), 'en_area', {key: tot.key}, 'pace_entry_pct'), ' · POP ', enB(EN.pct(tot.pace_focus_pct), 'en_area', {key: tot.key}, 'pace_focus_pct'), ' · ยังไม่ขายเลย ', enB(EN.n(tot.zero), 'en_area', {key: tot.key}, 'zero'), ' คน');
});
dash.draw('en-ins-area-h', (el) => { el.textContent = 'เจาะ ' + EN.area(); });
dash.draw('en-ins-area', (el) => {
  const AR = EN.areaRows(), SR = EN.shopRows(), DR = EN.drillRow(), MX = EN.mixRows();
  el.replaceChildren();
  if (!AR || !SR || !DR || !MX) { el.textContent = '—'; return; }
  const mix = MX.rows, a = EN.area(), me = DR.row, nat = AR.rows.find((r) => r.area === 'All');
  if (!me || !nat) return;
  const areas = AR.rows.filter((r) => r.area !== 'All');
  const sh = SR.rows, ex = DR.exact;
  const myA = areas.find((r) => r.area === a) || me;
  const rankE = areas.slice().sort((x, y) => y.ach_entry - x.ach_entry).findIndex((r) => r.area === a) + 1;
  const rankF = areas.slice().sort((x, y) => y.ach_focus - x.ach_focus).findIndex((r) => r.area === a) + 1;
  const w = {key: me.key};
  const B = (txt, f) => ex ? enB(txt, 'en_area', w, f) : enB(txt);
  enLi(el, a + ' อันดับ ', enB(rankE + '/' + areas.length), ' ด้าน Entry (', enB(EN.pct(myA.ach_entry), AR.exact ? 'en_area' : null, {key: myA.key}, 'ach_entry'), ') และอันดับ ', enB(rankF + '/' + areas.length), ' ด้าน POP (', enB(EN.pct(myA.ach_focus), AR.exact ? 'en_area' : null, {key: myA.key}, 'ach_focus'), ')');
  if (!ex) enLi(el, 'ตัวเลขด้านล่างคิดเฉพาะ Shop / Function ที่เลือก (' + EN.n(me.people) + ' คน)');
  enLi(el, 'คนตาม pace Entry ', B(EN.pct(me.pace_entry_pct), 'pace_entry_pct'), ' เทียบทั้งประเทศ ' + EN.pct(nat.pace_entry_pct) + ' · POP ', B(EN.pct(me.pace_focus_pct), 'pace_focus_pct'), ' เทียบ ' + EN.pct(nat.pace_focus_pct));
  enLi(el, 'ยังไม่ขายเลย ', B(EN.n(me.zero), 'zero'), ' จาก ' + EN.n(me.people) + ' คน (' + EN.pct(me.zero_pct) + ' เทียบทั้งประเทศ ' + EN.pct(nat.zero_pct) + ') · ขายเฉลี่ย ' + EN.n1(me.cover_avg) + ' รุ่นต่อคน');
  const shops = sh;
  if (shops.length) {
    const best = shops.reduce((x, y) => (y.ach_entry + y.ach_focus) > (x.ach_entry + x.ach_focus) ? y : x);
    enLi(el, 'ร้านที่ทำได้ดีที่สุด: ', enB(best.shop), ' Entry ', enB(EN.pct(best.ach_entry), SR.exact ? 'en_shop' : null, {key: best.key}, 'ach_entry'), ' · POP ', enB(EN.pct(best.ach_focus), SR.exact ? 'en_shop' : null, {key: best.key}, 'ach_focus'));
    const noPOP = shops.filter((s) => s.focus_qty === 0);
    if (noPOP.length) enLi(el, 'ร้านที่ยังไม่มียอด POP เลย ', enB(noPOP.length + ' ร้าน'), ': ' + noPOP.slice(0, 6).map((s) => s.shop).join(', ') + (noPOP.length > 6 ? ' …' : ''));
  }
  const ms = EN.rows('entry_models') || [];
  const missing = ms.filter((m) => { const r = mix.find((x) => x.area === a && x.code === m.code); return r && r.qty === 0; });
  if (missing.length) enLi(el, 'รุ่นที่ ' + a + ' ยังไม่มียอดเลย: ', enB(missing.map((m) => m.sub_model).join(', ')));
});
dash.draw('en-ins-act', (el) => {
  const SR = EN.shopRows(), DR = EN.drillRow(), people = EN.peopleDrill(), md = EN.rows('en_model');
  el.replaceChildren();
  if (!SR || !DR || !people || !md) { el.textContent = '—'; return; }
  const a = EN.area(), me = DR.row, sh = SR.rows;
  const mixP = {};
  for (const r of people) for (const m of md) mixP[m.code] = (mixP[m.code] || 0) + (r[m.code] || 0);
  const zero = people.filter((r) => r.zero);
  const byShop = (list) => { const m = new Map(); for (const r of list) m.set(r.shop, (m.get(r.shop) || 0) + 1); return [...m.entries()].sort((x, y) => y[1] - x[1]); };
  if (zero.length) enLi(el, 'ปลดล็อกคนที่ยังไม่ขายเลย ', enB(EN.n(zero.length) + ' คน'), ' เริ่มที่ร้าน ' + byShop(zero).slice(0, 4).map(([s, n]) => s + ' (' + n + ')').join(', '));
  const needE = Math.max(0, me.kpi_entry - me.entry_qty), needF = Math.max(0, me.kpi_focus - me.focus_qty);
  enLi(el, a + ' ต้องขายเพิ่ม Entry ', enB(EN.n(needE)), ' และ POP ', enB(EN.n(needF)), ' เครื่อง ภายในสิ้นเดือนเพื่อให้ทุกคนถึง KPI (' + EN.KPI_ENTRY + ' + ' + EN.KPI_FOCUS + ' ต่อคน)');
  const near = people.filter((r) => r.entry_qty > 0 && r.entry_status === 'low' && r.entry_gap <= 3);
  if (near.length) enLi(el, 'ดันกลุ่มใกล้ถึง Entry (ขาดไม่เกิน 3 เครื่อง) ', enB(EN.n(near.length) + ' คน'), ': ' + near.slice().sort((x, y) => x.entry_gap - y.entry_gap).slice(0, 5).map((r) => r.name + ' (' + r.shop + ')').join(', ') + (near.length > 5 ? ' …' : ''));
  const shops = sh.slice().sort((x, y) => (y.entry_need + y.focus_need) - (x.entry_need + x.focus_need));
  if (shops.length) enLi(el, 'ร้านที่ต้องลงไปช่วยก่อน (ขาดรวมมากที่สุด): ' + shops.slice(0, 3).map((s) => s.shop + ' ขาด ' + EN.n(s.entry_need + s.focus_need)).join(' · '));
  const pop = md.find((m) => m.group === 'Focus');
  if (pop && people.length) enLi(el, 'POP (' + pop.sub_model + '): ขายได้ ', enB(EN.n(mixP[pop.code] || 0)), ' เครื่อง (' + EN.n1((mixP[pop.code] || 0) / people.length * 10) + ' ต่อ 10 คน) ตั้งเป้ารายวันต่อร้านและเช็กสต็อกให้พอ');
  const top = people.filter((r) => r.entry_qty + r.focus_qty > 0).sort((x, y) => (y.entry_qty + y.focus_qty) - (x.entry_qty + x.focus_qty)).slice(0, 3);
  if (top.length) enLi(el, 'ชื่นชมและแชร์วิธีขายของคนที่นำ: ' + top.map((r) => r.name + ' (' + r.shop + ', ' + EN.n(r.entry_qty) + '+' + EN.n(r.focus_qty) + ')').join(' · '));
  const missing = md.filter((m) => people.length && !(mixP[m.code] > 0));
  if (missing.length) enLi(el, 'เช็กสต็อก/การวางขายรุ่นที่ยังไม่มียอดใน ' + a + (EN.arr('eShops').length ? ' (ร้านที่เลือก)' : '') + ': ' + missing.map((m) => m.sub_model).join(', '));
});
