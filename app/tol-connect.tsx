"use client";

import { useRef, useState } from "react";
import { toBlob } from "html-to-image";
import dataJson from "./tol-data.json";
import { Brief, GROUPS, inGroup } from "./overview-all";

type Row = { name: string; shop?: string; position?: string; tc: number; tr?: number; po: number; pn: number; co: number[]; cp: number[]; ro: number[]; rp: number[] };
type Month = { asOf: string; days: number; connectDay: number; registerDay: number; shops: Row[]; people: Row[] };
const data = dataJson as unknown as Record<string, Month>;

type T = { tc: number; tr: number; c: number; r: number; cPrev: number; rPrev: number; pend: number };
const sum = (a: number[], to = a.length) => a.slice(0, to).reduce((x, y) => x + y, 0);
const totalOf = (m: Month, rows: Row[]): T => rows.reduce((t, x) => ({
  tc: t.tc + x.tc, tr: t.tr + (x.tr ?? 0), c: t.c + sum(x.co, m.connectDay), r: t.r + sum(x.ro, m.registerDay),
  cPrev: t.cPrev + sum(x.cp), rPrev: t.rPrev + sum(x.rp), pend: t.pend + x.po + x.pn,
}), { tc: 0, tr: 0, c: 0, r: 0, cPrev: 0, rPrev: 0, pend: 0 });

const fmt = (n: number) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
const pct = (n: number | null) => n === null ? "—" : `${(n * 100).toFixed(0)}%`;
const signed = (n: number | null) => n === null ? "—" : `${n >= 0 ? "+" : ""}${(n * 100).toFixed(0)}%`;
const tone = (n: number | null) => n === null ? "na" : n >= 1 ? "good" : n >= 0.85 ? "watch" : "risk";
const changeClass = (n: number | null) => n === null ? "" : n >= 0 ? "ov-up" : "ov-down";
const short = (s: string) => s.replace(/^True Shop (Station |at )?/, "");

const metrics = (m: Month, t: T) => {
  const cRR = t.c / m.connectDay * m.days, rRR = t.r / m.registerDay * m.days;
  return { cRR, rRR, cAch: t.tc ? cRR / t.tc : null, rAch: t.tr ? rRR / t.tr : null,
    cMom: t.cPrev ? cRR / t.cPrev - 1 : null, rMom: t.rPrev ? rRR / t.rPrev - 1 : null };
};

type Line = { key: string; name: string; sub: string; t: T };
type Col = { label: string; value: (t: T) => number | null; text: (t: T) => string; cls?: (t: T) => string };

function Table({ head, lines, cols, total, totalLabel }: { head: string; lines: Line[]; cols: Col[]; total: T; totalLabel: string }) {
  const [sort, setSort] = useState({ col: 0, dir: -1 });
  const col = cols[sort.col] ?? cols[0];
  const sorted = [...lines].sort((a, b) => sort.dir * ((col.value(a.t) ?? -1e9) - (col.value(b.t) ?? -1e9)) || a.name.localeCompare(b.name, "th"));
  const cells = (t: T) => cols.map((c) => <td key={c.label} className={c.cls?.(t)}>{c.text(t)}</td>);
  return <div className="ov-table-wrap"><table className="ov-table">
    <thead><tr><th>#</th><th>{head}</th>{cols.map((c, i) => <th key={c.label} aria-sort={sort.col === i ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => setSort((s) => ({ col: i, dir: s.col === i ? -s.dir : -1 }))}>{c.label}{sort.col === i ? (sort.dir === 1 ? " ▲" : " ▼") : ""}</button></th>)}</tr></thead>
    <tbody>{sorted.map((l, i) => <tr key={l.key}><td>{i + 1}</td><th scope="row">{l.name}{l.sub && <small>{l.sub}</small>}</th>{cells(l.t)}</tr>)}</tbody>
    <tfoot><tr><td /><th scope="row">{totalLabel}</th>{cells(total)}</tr></tfoot>
  </table>{!sorted.length && <p className="ov-empty">ไม่พบข้อมูลตามตัวกรอง</p>}</div>;
}

const names = (lines: Line[]) => `${lines.slice(0, 5).map((l) => l.name).join(", ")}${lines.length > 5 ? " ฯลฯ" : ""}`;

function insight(m: Month, lines: Line[], total: T, unit: "สาขา" | "คน") {
  const x = metrics(m, total);
  const left = m.days - m.connectDay;
  const targeted = lines.filter((l) => l.t.tc > 0);
  const noC = targeted.filter((l) => !l.t.c), noR = targeted.filter((l) => !l.t.r);
  const hit = targeted.filter((l) => (metrics(m, l.t).cAch ?? 0) >= 1);
  const pending = [...lines].filter((l) => l.t.pend).sort((a, b) => b.t.pend - a.t.pend);
  const gap = Math.max(0, Math.ceil(total.tc - total.c));
  return {
    summary: [
      `Connect ${fmt(total.c)} / ${fmt(total.tc)} • Run Rate ${pct(x.cAch)} • MoM ${signed(x.cMom)}`,
      `Register ${fmt(total.r)}${total.tr ? ` / ${fmt(total.tr)} • Run Rate ${pct(x.rAch)}` : ""} • MoM ${signed(x.rMom)}`,
      `ถึงเป้า Connect ${hit.length}/${targeted.length} ${unit}`,
    ],
    risks: [
      ...(noC.length ? [`ยังไม่มี Connect ${noC.length} ${unit}: ${names(noC)}`] : []),
      ...(noR.length ? [`ยังไม่มี Register ${noR.length} ${unit}: ${names(noR)}`] : []),
      ...(m.connectDay <= 7 ? [`Run Rate คำนวณจากข้อมูลเพียง ${m.connectDay} วัน ตัวเลขอาจแกว่งมาก`] : []),
    ],
    fixes: [
      ...(left && gap ? [`ต้อง Connect อีก ${fmt(gap)} ใน ${left} วัน (เฉลี่ย ${(gap / left).toFixed(1)} ต่อวัน)`] : []),
      ...(total.pend ? [`มี Pending รอติดตั้ง ${fmt(total.pend)} รายการ`] : []),
    ],
    actions: [
      ...(pending.length ? [`ตามนัดติดตั้ง Pending ก่อน: ${pending.slice(0, 3).map((l) => `${l.name} (${l.t.pend})`).join(", ")}`] : []),
      ...(noR.length ? [`ให้กลุ่มที่ยังไม่มี Register ทำรายชื่อลูกค้าและเปิดยอดแรกภายใน 3 วัน`] : []),
    ],
  };
}

export default function TolConnect() {
  const months = Object.keys(data).sort();
  const [picked, setPicked] = useState("");
  const [view, setView] = useState<"shop" | "indy">("shop");
  const [group, setGroup] = useState("");
  const [shop, setShop] = useState("");
  const [search, setSearch] = useState("");
  const [funcs, setFuncs] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const page = useRef<HTMLElement>(null);
  const key = months.includes(picked) ? picked : months[months.length - 1];
  const m = data[key];
  const groupName = GROUPS[group]?.label ?? "BMA V";

  const shopRows = m.shops.filter((s) => inGroup(group, s.name));
  const allPeople = m.people.filter((p) => inGroup(group, p.shop!));
  const functions = [...new Set(allPeople.map((p) => p.position!))].sort();
  const picks = funcs.filter((f) => functions.includes(f));
  const people = allPeople.filter((p) => (!shop || p.shop === shop) && (!picks.length || picks.includes(p.position!)) && p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const rows = view === "shop" ? shopRows : people;
  const lines: Line[] = rows.map((r, i) => ({ key: `${i}-${r.name}`, name: view === "shop" ? short(r.name) : r.name,
    sub: view === "shop" ? "" : `${short(r.shop!)} • ${r.position}`, t: totalOf(m, [r]) }));
  const total = totalOf(m, rows);
  const area = totalOf(m, shopRows);
  const areaX = metrics(m, area);

  const x = (t: T) => metrics(m, t);
  const connect: Col[] = [
    { label: "Connect", value: (t) => t.c, text: (t) => fmt(t.c) },
    { label: "เป้า", value: (t) => t.tc, text: (t) => t.tc ? fmt(t.tc) : "—" },
    { label: "%RR", value: (t) => x(t).cAch, text: (t) => pct(x(t).cAch), cls: (t) => `ov-${tone(x(t).cAch)}` },
    { label: "MoM", value: (t) => x(t).cMom, text: (t) => signed(x(t).cMom), cls: (t) => changeClass(x(t).cMom) },
  ];
  const register: Col[] = [
    { label: "Regis", value: (t) => t.r, text: (t) => fmt(t.r) },
    ...(view === "shop" ? [
      { label: "เป้า Regis", value: (t: T) => t.tr, text: (t: T) => t.tr ? fmt(t.tr) : "—" },
      { label: "%RR Regis", value: (t: T) => x(t).rAch, text: (t: T) => pct(x(t).rAch), cls: (t: T) => `ov-${tone(x(t).rAch)}` },
    ] : []),
    { label: "MoM Regis", value: (t) => x(t).rMom, text: (t) => signed(x(t).rMom), cls: (t) => changeClass(x(t).rMom) },
    { label: "Pending", value: (t) => t.pend, text: (t) => fmt(t.pend) },
  ];

  const capture = async () => {
    const node = page.current;
    if (!node) return;
    setSaving(true);
    node.classList.add("ov-capturing");
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 150));
      await document.fonts.ready;
      const height = node.scrollHeight;
      const blob = await toBlob(node, { width: 1280, height, pixelRatio: Math.min(2, 14000 / height), backgroundColor: "#f3f6fb",
        style: { margin: "0" }, filter: (el) => !(el instanceof HTMLElement && el.dataset.noCapture !== undefined) });
      if (!blob) throw new Error("empty image");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `BMAV-TOL-${group ? `${group}-` : ""}${view}-${m.asOf}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch (error) {
      console.error(error);
      window.alert("บันทึกภาพไม่สำเร็จ ลองกรองข้อมูลให้สั้นลงแล้วกดใหม่");
    } finally {
      node.classList.remove("ov-capturing");
      setSaving(false);
    }
  };

  const card = (label: string, actual: number, target: number, rr: number, rate: number | null, change: number | null) =>
    <article className="ov-card" style={{ borderTopColor: "#00a8e8", cursor: "default" }}>
      <header><h2>{label}</h2><span className={`ov-pill ov-${tone(rate)}`}>{pct(rate)}</span></header>
      <dl><div><dt>Actual / เป้า</dt><dd>{fmt(actual)} / {fmt(target)}</dd></div><div><dt>Run Rate</dt><dd>{fmt(rr)}</dd></div>
        <div><dt>MoM</dt><dd className={changeClass(change)}>{signed(change)}</dd></div></dl>
    </article>;

  return <main className="ov-page" ref={page}>
    <header className="ov-hero">
      <div><span>BMAV-CENTRAL • TRUEONLINE</span><h1>TOL Connect / Register{GROUPS[group] ? ` • ${GROUPS[group].label}` : ""}</h1><p>มุม Shop / Indy</p></div>
      <div className="ov-actions" data-no-capture>
        <button type="button" onClick={capture} disabled={saving}>{saving ? "กำลังบันทึก…" : "📷 บันทึกภาพ"}</button>
        <a href="#/">กลับ Dashboard</a>
      </div>
    </header>
    <section className="ov-bar">
      <div className="ov-tabs" role="tablist">{([["shop", "Shop"], ["indy", "Indy"]] as const).map(([k, label]) =>
        <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)}>{label}</button>)}</div>
      <label>กลุ่มสาขา<select value={group} onChange={(e) => { setGroup(e.target.value); setShop(""); }}>
        <option value="">ทั้ง Area (ทุกสาขา)</option>
        {Object.entries(GROUPS).map(([k, g]) => <option key={k} value={k}>{g.label} ({g.shops.length} สาขา)</option>)}</select></label>
      <label>เดือน<select value={key} onChange={(e) => { setPicked(e.target.value); setShop(""); }}>
        {months.map((k) => <option key={k} value={k}>{new Date(`${k}-01T00:00:00+07:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</option>)}</select></label>
      {view === "indy" && <>
        <label>สาขา<select value={shop} onChange={(e) => setShop(e.target.value)}><option value="">ทุกสาขา</option>
          {shopRows.map((s) => <option key={s.name} value={s.name}>{short(s.name)}</option>)}</select></label>
        <label data-no-capture>ค้นหาชื่อ<input value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      </>}
      <small className="ov-asof">ข้อมูลถึง {new Date(`${m.asOf}T00:00:00+07:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} • อัปเดตทุกวันประมาณ 10:00 น.</small>
    </section>
    {view === "indy" && <section className="ov-chips" role="group" aria-label="กรองตาม Function">
      <span>Function</span>
      <button type="button" aria-pressed={!picks.length} onClick={() => setFuncs([])}>ทั้งหมด ({allPeople.length})</button>
      {functions.map((f) => <button key={f} type="button" aria-pressed={picks.includes(f)}
        onClick={() => setFuncs(picks.includes(f) ? picks.filter((x) => x !== f) : [...picks, f])}>{f} ({allPeople.filter((p) => p.position === f).length})</button>)}
    </section>}
    <section className="ov-cards" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(min(320px,100%),1fr))", marginBottom: 12 }}>
      {card(`Connect • ${groupName}`, area.c, area.tc, areaX.cRR, areaX.cAch, areaX.cMom)}
      {card(`Register • ${groupName}`, area.r, area.tr, areaX.rRR, areaX.rAch, areaX.rMom)}
    </section>
    <Table key={view} head={view === "shop" ? "สาขา" : "พนักงาน"} lines={lines} cols={[...connect, ...register]} total={total}
      totalLabel={view === "shop" ? `รวม ${groupName}` : `รวม ${lines.length} คน`} />
    <Brief title={`${view === "shop" ? "รายสาขา" : "รายคน"} • ${shop && view === "indy" ? short(shop) : groupName}${view === "indy" && picks.length ? ` • ${picks.join(", ")}` : ""}`} data={insight(m, lines, total, view === "shop" ? "สาขา" : "คน")} />
    <footer className="ov-note">ที่มา: dashboard Performance TrueOnline (kittiphanaum.github.io) เฉพาะ BMA V - Central • %RR = Run Rate ÷ Target (เขียว ≥100%, เหลือง 85–99%, แดง &lt;85%) • MoM = Run Rate เทียบเดือนก่อนเต็มเดือน • Pending = รอติดตั้ง ณ วันที่ข้อมูลล่าสุด • เป้ารายคนรวมกันไม่เท่าเป้ารายร้าน และรายคนไม่มีเป้า Register</footer>
  </main>;
}
