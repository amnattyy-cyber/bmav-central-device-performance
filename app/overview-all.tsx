"use client";

import { useEffect, useMemo, useState } from "react";
import shopJson from "./overview-shop.json";
import indyJson from "./overview-indy.json";
import { loadShopData, OVERVIEW_PRODUCTS as PRODUCTS, type OverviewProduct, type ShopData, type Unit } from "./overview-data";

type Person = { name: string; shop: string; position: string; v: Record<OverviewProduct, number[]> };
const fallback = shopJson as unknown as ShopData;
const indy = indyJson as unknown as Record<string, { asOf: string; people: Person[] }>;

const LABEL: Record<OverviewProduct, string> = { POST: "Postpay", TOL: "TOL", DEVICE: "Device", GIA: "GIA", PRE: "Prepay", TVS: "TVS" };
const COLOR: Record<OverviewProduct, string> = { POST: "#f59e0b", TOL: "#00a8e8", DEVICE: "#2563eb", GIA: "#8e44ad", PRE: "#e11d48", TVS: "#0f9d7a" };
type Mode = "std" | Unit;
const unitOf = (mode: Mode, p: OverviewProduct): Unit => mode === "std" ? (p === "TOL" ? "qty" : "amt") : mode;

const fmt = (n: number) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
const pct = (n: number | null) => n === null ? "—" : `${(n * 100).toFixed(1)}%`;
const signed = (n: number | null) => n === null ? "—" : `${n >= 0 ? "+" : ""}${(n * 100).toFixed(1)}%`;
const tone = (n: number | null) => n === null ? "na" : n >= 1 ? "good" : n >= 0.85 ? "watch" : "risk";
const short = (s: string) => s.replace(/^True Shop (Station |at )?/, "");
const dateText = (iso: string) => new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

type Total = { target: number; mtd: number; rr: number; prev: number };
const empty = (): Total => ({ target: 0, mtd: 0, rr: 0, prev: 0 });
const ach = (t?: Total) => t && t.target > 0 ? t.rr / t.target : null;

type SortKey = OverviewProduct | "name" | "pass";
type Line = { key: string; name: string; sub: string; cells: Record<OverviewProduct, Total>; pass: number };
const passCount = (cells: Record<OverviewProduct, Total>) => PRODUCTS.filter((p) => (ach(cells[p]) ?? 0) >= 1).length;

function Matrix({ lines, head }: { lines: Line[]; head: string }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "pass", dir: -1 });
  const value = (l: Line, k: SortKey) => k === "pass" ? l.pass : k === "name" ? 0 : ach(l.cells[k]) ?? -1;
  const sorted = [...lines].sort((a, b) => sort.dir * (sort.key === "name" ? a.name.localeCompare(b.name, "th") : value(a, sort.key) - value(b, sort.key))
    || a.name.localeCompare(b.name, "th"));
  const th = (key: SortKey, label: string) => <th key={key} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
    <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === "name" ? 1 : -1 }))}>
      {label}{sort.key === key ? (sort.dir === 1 ? " ▲" : " ▼") : ""}</button></th>;
  return <div className="ov-table-wrap"><table className="ov-table">
    <thead><tr><th>#</th>{th("name", head)}{PRODUCTS.map((p) => th(p, LABEL[p]))}{th("pass", "ผ่านเป้า")}</tr></thead>
    <tbody>{sorted.map((l, i) => <tr key={l.key}>
      <td>{i + 1}</td>
      <th scope="row">{l.name}{l.sub && <small>{l.sub}</small>}</th>
      {PRODUCTS.map((p) => {
        const c = l.cells[p];
        const a = ach(c);
        return <td key={p} className={`ov-${tone(a)}`} title={`${LABEL[p]} • Target ${fmt(c.target)} • MTD ${fmt(c.mtd)} • RR ${fmt(c.rr)}`}>
          <strong>{pct(a)}</strong><small>{a === null ? (c.mtd > 0 ? `${fmt(c.mtd)} (ไม่มีเป้า)` : "ไม่มีเป้า") : `${fmt(c.mtd)} / ${fmt(c.target)}`}</small></td>;
      })}
      <td><strong>{l.pass}</strong>/{PRODUCTS.filter((p) => l.cells[p].target > 0).length}</td>
    </tr>)}</tbody>
  </table>{!sorted.length && <p className="ov-empty">ไม่พบข้อมูลตามตัวกรอง</p>}</div>;
}

export default function OverviewAll() {
  const [data, setData] = useState(fallback);
  const [live, setLive] = useState(false);
  const [picked, setPicked] = useState("");
  const [mode, setMode] = useState<Mode>("std");
  const [view, setView] = useState<"area" | "shop" | "indy">("area");
  const [shop, setShop] = useState("");
  const [position, setPosition] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const latest = (d: ShopData) => Object.values(d).map((m) => m.asOf).sort().at(-1) ?? "";
    const sync = () => loadShopData(controller.signal)
      .then((next) => { if (latest(next) >= latest(fallback)) { setData(next); setLive(true); } })
      .catch(() => { if (!controller.signal.aborted) setLive(false); });
    void sync();
    const timer = window.setInterval(sync, 5 * 60 * 1000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, []);

  const months = Object.keys(data).sort();
  const monthKey = months.includes(picked) ? picked : months[months.length - 1];
  const month = data[monthKey];
  const asOfDay = Number(month.asOf.slice(-2));
  const daysLeft = Math.max(0, month.days - asOfDay);
  const people = indy[monthKey];

  const { area, shopLines } = useMemo(() => {
    const blank = () => Object.fromEntries(PRODUCTS.map((p) => [p, empty()])) as Record<OverviewProduct, Total>;
    const areaTotal = blank();
    const shops = new Map<string, Record<OverviewProduct, Total>>();
    for (const [name, p, unit, target, mtd, rr, prev] of month.rows) {
      if (unit !== unitOf(mode, p)) continue;
      if (!shops.has(name)) shops.set(name, blank());
      for (const t of [areaTotal[p], shops.get(name)![p]]) { t.target += target; t.mtd += mtd; t.rr += rr; t.prev += prev; }
    }
    return { area: areaTotal, shopLines: [...shops].map(([name, cells]) => ({ key: name, name: short(name), sub: "", cells, pass: passCount(cells) })) };
  }, [month, mode]);

  const indyLines = useMemo(() => (people?.people ?? []).map((person, i) => {
    const cells = Object.fromEntries(PRODUCTS.map((p) => {
      const o = unitOf(mode, p) === "qty" ? 0 : 3;
      return [p, { target: person.v[p][o], mtd: person.v[p][o + 1], rr: person.v[p][o + 2], prev: 0 }];
    })) as Record<OverviewProduct, Total>;
    return { key: `${i}`, name: person.name, sub: `${short(person.shop)} • ${person.position}`, cells, pass: passCount(cells), shop: person.shop, position: person.position };
  }), [people, mode]);

  const shops = [...new Set(indyLines.map((l) => l.shop))].sort();
  const positions = [...new Set(indyLines.map((l) => l.position))].sort();
  const filtered = indyLines.filter((l) => (!shop || l.shop === shop) && (!position || l.position === position)
    && l.name.toLowerCase().includes(search.trim().toLowerCase()));
  const unitText = (p: OverviewProduct) => unitOf(mode, p) === "qty" ? "Qty" : "บาท";
  const ranked = PRODUCTS.filter((p) => ach(area[p]) !== null).sort((a, b) => ach(area[b])! - ach(area[a])!);

  return <main className="ov-page">
    <header className="ov-hero">
      <div><span>BMAV-CENTRAL • ALL PRODUCT</span><h1>สรุปภาพรวม Performance</h1>
        <p>Postpay • TOL • Device • GIA • Prepay • TVS — มุม Area / Shop / Indy</p></div>
      <a href="#/">กลับ Dashboard</a>
    </header>

    <section className="ov-bar">
      <div className="ov-tabs" role="tablist">{([["area", "Area"], ["shop", "Shop"], ["indy", "Indy"]] as const).map(([key, label]) =>
        <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => setView(key)}>{label}</button>)}</div>
      <label>เดือน<select value={monthKey} onChange={(e) => { setPicked(e.target.value); setShop(""); setPosition(""); }}>
        {months.map((m) => <option key={m} value={m}>{new Date(`${m}-01T00:00:00+07:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</option>)}</select></label>
      <label>หน่วย<select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
        <option value="std">มาตรฐาน (TOL = Qty, อื่นๆ = บาท)</option><option value="amt">Net Amount ทั้งหมด</option><option value="qty">Qty ทั้งหมด</option></select></label>
      <small className="ov-asof">{view === "indy"
        ? (people ? `ข้อมูลรายคนถึง ${dateText(people.asOf)} • PDT By Indy` : "")
        : `ข้อมูลถึง ${dateText(month.asOf)} • ${live ? "Google Sheet Live" : "ข้อมูลสำรอง"}`}</small>
    </section>

    {view === "area" && <>
      <section className="ov-cards">{PRODUCTS.map((p) => {
        const t = area[p];
        const a = ach(t);
        const mom = t.prev > 0 ? t.rr / t.prev - 1 : null;
        return <article key={p} className="ov-card" style={{ borderTopColor: COLOR[p] }}>
          <header><h2>{LABEL[p]}</h2><span className={`ov-pill ov-${tone(a)}`}>{pct(a)}</span></header>
          <div className="ov-meter"><i style={{ width: `${Math.min((a ?? 0) * 100, 100)}%`, background: COLOR[p] }} /></div>
          <dl>
            <div><dt>Target ({unitText(p)})</dt><dd>{fmt(t.target)}</dd></div>
            <div><dt>Actual MTD</dt><dd>{fmt(t.mtd)}</dd></div>
            <div><dt>Run Rate</dt><dd>{fmt(t.rr)}</dd></div>
            <div><dt>MoM</dt><dd className={mom === null ? "" : mom >= 0 ? "ov-up" : "ov-down"}>{signed(mom)}</dd></div>
            <div><dt>Gap ถึงเป้า</dt><dd>{fmt(Math.max(0, t.target - t.mtd))}</dd></div>
            <div><dt>{daysLeft ? "ต้องทำ/วัน" : "วันคงเหลือ"}</dt><dd>{daysLeft ? fmt(Math.max(0, t.target - t.mtd) / daysLeft) : "0"}</dd></div>
          </dl>
        </article>;
      })}</section>
      {!!ranked.length && <p className="ov-insight">เรียงตาม %RR เทียบเป้า: {ranked.map((p) => `${LABEL[p]} ${pct(ach(area[p]))}`).join(" › ")}</p>}
    </>}

    {view === "shop" && <Matrix lines={shopLines} head="สาขา" />}

    {view === "indy" && <>
      <section className="ov-bar">
        <label>สาขา<select value={shop} onChange={(e) => setShop(e.target.value)}><option value="">ทุกสาขา</option>{shops.map((s) => <option key={s} value={s}>{short(s)}</option>)}</select></label>
        <label>ตำแหน่ง<select value={position} onChange={(e) => setPosition(e.target.value)}><option value="">ทุกตำแหน่ง</option>{positions.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>ค้นหาชื่อ<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="พิมพ์ชื่อ" /></label>
        <small className="ov-asof">{filtered.length} คน</small>
      </section>
      <section className="ov-nosale">{PRODUCTS.map((p) => {
        const withTarget = filtered.filter((l) => l.cells[p].target > 0);
        return <div key={p} style={{ borderTopColor: COLOR[p] }}><b>{LABEL[p]}</b>
          <span>ผ่านเป้า {withTarget.filter((l) => ach(l.cells[p])! >= 1).length}/{withTarget.length}</span>
          <span className="ov-down">No Sales {withTarget.filter((l) => l.cells[p].mtd === 0).length}</span></div>;
      })}</section>
      <Matrix lines={filtered} head="พนักงาน" />
    </>}

    <footer className="ov-note">
      <p>% = Run Rate ÷ Target (เขียว ≥100%, เหลือง 85–99.9%, แดง &lt;85%) • ตัวเลขเล็กในตาราง = Actual MTD / Target</p>
      <p>Area/Shop ใช้เป้าร้านจาก Google Sheet ส่วน Indy ใช้เป้ารายคน (Individual Target) ผลรวมจึงไม่เท่ากัน • TVS นับยอดขายเฉพาะ TVS NOW ในข้อมูลรายคน เทียบเป้า TVS</p>
    </footer>
  </main>;
}
