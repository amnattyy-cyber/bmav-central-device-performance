"use client";

import { DeviceBrandLink } from "./side-nav";
import { useEffect, useMemo, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import shopJson from "./overview-shop.json";
import indyJson from "./overview-indy.json";
import { addDays, formatWowRange, getWowWindow, WOW_WEEKS } from "./wow";
import { matrixInsight, productInsight, shopInsight, type Insight } from "./overview-insight";
import { loadShopData, OVERVIEW_PRODUCTS as PRODUCTS, type OverviewProduct, type ShopData, type Unit } from "./overview-data";

type Person = { name: string; shop: string; position: string; v: Record<OverviewProduct, number[]> };
const fallback = shopJson as unknown as ShopData;
const indy = indyJson as unknown as Record<string, { asOf: string; asOfByProduct?: Partial<Record<OverviewProduct, string>>; people: Person[] }>;

const LABEL: Record<OverviewProduct, string> = { POST: "Postpay", TOL: "TOL", DEVICE: "Device", GIA: "GIA", PRE: "Prepay", TVS: "TVS" };
const COLOR: Record<OverviewProduct, string> = { POST: "#f59e0b", TOL: "#00a8e8", DEVICE: "#2563eb", GIA: "#8e44ad", PRE: "#e11d48", TVS: "#0f9d7a" };
type Mode = "std" | Unit;
const unitOf = (mode: Mode, p: OverviewProduct): Unit => mode === "std" ? (p === "TOL" ? "qty" : "amt") : mode;

const fmt = (n: number) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
// จอแคบแสดงเลขย่อ (K/M) เพื่อให้ตารางพอดีหน้า
const Num = ({ n }: { n: number }) => <><span className="ov-full">{fmt(n)}</span><span className="ov-short">{compact(n)}</span></>;
const pct = (n: number | null) => n === null ? "—" : `${(n * 100).toFixed(1)}%`;
const signed = (n: number | null) => n === null ? "—" : `${n >= 0 ? "+" : ""}${(n * 100).toFixed(1)}%`;
const tone = (n: number | null) => n === null ? "na" : n >= 1 ? "good" : n >= 0.85 ? "watch" : "risk";
const short = (s: string) => s.replace(/^True Shop (Station |at )?/, "");
const dateText = (iso: string) => new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

type Total = { target: number; mtd: number; rr: number; prev: number; week: number; base: number; weekMissing: boolean; achActual?: boolean };
const empty = (): Total => ({ target: 0, mtd: 0, rr: 0, prev: 0, week: 0, base: 0, weekMissing: false });
const mom = (t: Total) => t.prev > 0 ? t.rr / t.prev - 1 : null;
const wow = (t: Total) => !t.weekMissing && t.base > 0 ? t.week / t.base - 1 : null;

type Metric = "ach" | "actual" | "rr" | "mom" | "wow";
const METRICS: [Metric, string][] = [["ach", "%Achieve"], ["actual", "Actual"], ["rr", "Run Rate"], ["mom", "MoM"], ["wow", "WoW"]];
const metricValue = (m: Metric, t: Total) => m === "ach" ? ach(t) : m === "actual" ? t.mtd : m === "rr" ? t.rr : m === "mom" ? mom(t) : wow(t);
const metricText = (m: Metric, t: Total) => m === "ach" ? pct(ach(t)) : m === "actual" ? fmt(t.mtd) : m === "rr" ? fmt(t.rr) : signed(metricValue(m, t));
const metricTone = (m: Metric, t: Total) => {
  if (m !== "mom" && m !== "wow") return tone(ach(t));
  const v = metricValue(m, t);
  return v === null ? "na" : v >= 0 ? "good" : "risk";
};
function metricNote(m: Metric, t: Total) {
  if (m === "mom") return t.prev > 0 ? `RR ${fmt(t.rr)} / ก่อน ${fmt(t.prev)}` : "ไม่มีฐาน";
  if (m === "wow") return wow(t) === null && (t.weekMissing || !t.base) ? "ไม่มีฐาน" : `${fmt(t.week)} / ก่อน ${fmt(t.base)}`;
  if (!t.target) return "ไม่มีเป้า";
  return m === "ach" ? `${fmt(t.mtd)} / ${fmt(t.target)}` : `${pct(ach(t))} ของ ${fmt(t.target)}`;
}
// Indy (achActual): %Achieve = Actual ÷ Target; Area / Shop: Run Rate ÷ Target
const ach = (t?: Total) => t && t.target > 0 ? (t.achActual ? t.mtd : t.rr) / t.target : null;

export const GROUPS: Record<string, { label: string; shops: string[] }> = {
  pornthep: { label: "FRM พรเทพ", shops: [
    "True Shop Station Lotus's Rama 4", "Kiosk Lotus's Ramindra", "True Shop Fortune Town 1Fl.",
    "True Shop Supreme Complex (D)", "True Shop Makro Sri Ayutthaya",
  ] },
};
export const inGroup = (group: string, shop: string) => !GROUPS[group] || GROUPS[group].shops.includes(shop);

type SortKey = OverviewProduct | "name" | "pass";
type Line = { key: string; name: string; sub: string; cells: Record<OverviewProduct, Total>; pass: number };
const passCount = (cells: Record<OverviewProduct, Total>) => PRODUCTS.filter((p) => (ach(cells[p]) ?? 0) >= 1).length;

function Matrix({ lines, head, metric, total, totalLabel }: { lines: Line[]; head: string; metric: Metric; total?: Record<OverviewProduct, Total>; totalLabel?: string }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "pass", dir: -1 });
  const value = (l: Line, k: SortKey) => k === "pass" ? l.pass : k === "name" ? 0 : metricValue(metric, l.cells[k]) ?? -Number.MAX_VALUE;
  const sorted = [...lines].sort((a, b) => sort.dir * (sort.key === "name" ? a.name.localeCompare(b.name, "th") : value(a, sort.key) - value(b, sort.key))
    || a.name.localeCompare(b.name, "th"));
  const th = (key: SortKey, label: string) => <th key={key} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
    <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === "name" ? 1 : -1 }))}>
      {label}{sort.key === key ? (sort.dir === 1 ? " ▲" : " ▼") : ""}</button></th>;
  const productCells = (cells: Record<OverviewProduct, Total>) => PRODUCTS.map((p) => {
    const c = cells[p];
    return <td key={p} className={`ov-${metricTone(metric, c)}`} title={`${LABEL[p]} • Target ${fmt(c.target)} • Actual ${fmt(c.mtd)} • RR ${fmt(c.rr)}`}>
      <strong>{metric === "actual" || metric === "rr" ? <Num n={metric === "actual" ? c.mtd : c.rr} /> : metricText(metric, c)}</strong><small>{metricNote(metric, c)}</small></td>;
  });
  return <div className="ov-table-wrap"><table className="ov-table">
    <thead><tr><th>#</th>{th("name", head)}{PRODUCTS.map((p) => th(p, LABEL[p]))}{th("pass", "ผ่านเป้า")}</tr></thead>
    <tbody>{sorted.map((l, i) => <tr key={l.key}>
      <td>{i + 1}</td>
      <th scope="row">{l.name}{l.sub && <small>{l.sub}</small>}</th>
      {productCells(l.cells)}
      <td><strong>{l.pass}</strong>/{PRODUCTS.filter((p) => l.cells[p].target > 0).length}</td>
    </tr>)}</tbody>
    {total && <tfoot><tr><td /><th scope="row">{totalLabel}</th>{productCells(total)}
      <td><strong>{passCount(total)}</strong>/{PRODUCTS.filter((p) => total[p].target > 0).length}</td></tr></tfoot>}
  </table>{!sorted.length && <p className="ov-empty">ไม่พบข้อมูลตามตัวกรอง</p>}</div>;
}

const changeClass = (v: number | null) => v === null ? "" : v >= 0 ? "ov-up" : "ov-down";
type DetailRow = { key: string; label: React.ReactNode; total: Total };

function Detail({ head, rows, footer, footerLabel }: { head: string; rows: DetailRow[]; footer?: Total; footerLabel?: string }) {
  const cells = (t: Total) => <>
    <td>{t.target ? <Num n={t.target} /> : "—"}</td><td><Num n={t.mtd} /></td><td><Num n={t.rr} /></td>
    <td className={`ov-${tone(ach(t))}`}><strong>{pct(ach(t))}</strong></td>
    <td>{t.target ? <Num n={Math.max(0, t.target - t.mtd)} /> : "—"}</td>
    <td className={changeClass(mom(t))}>{signed(mom(t))}</td>
    <td className={changeClass(wow(t))}>{signed(wow(t))}</td>
  </>;
  return <div className="ov-table-wrap"><table className="ov-table ov-detail">
    <thead><tr><th>#</th><th>{head}</th><th>Target</th><th>Actual</th><th>Run Rate</th><th>%Achieve</th><th>Gap ถึงเป้า</th><th>MoM</th><th>WoW</th></tr></thead>
    <tbody>{rows.map((r, i) => <tr key={r.key}><td>{i + 1}</td><th scope="row">{r.label}</th>{cells(r.total)}</tr>)}</tbody>
    {footer && <tfoot><tr><td /><th scope="row">{footerLabel}</th>{cells(footer)}</tr></tfoot>}
  </table></div>;
}

export function Brief({ title, data }: { title: string; data: Insight }) {
  const blocks = [["สรุปผู้บริหาร", data.summary, "sum"], ["ความเสี่ยง", data.risks, "risk"], ["จุดที่ต้องปรับ", data.fixes, "fix"], ["ข้อเสนอแนะ", data.actions, "act"]] as const;
  return <section className="ov-brief" aria-label={title}>
    <h3>{title}</h3>
    <div>{blocks.map(([label, lines, key]) => <article key={key} className={`ov-brief-${key}`}>
      <h4>{label}</h4>
      <ul>{(lines.length ? lines : ["ไม่มีประเด็นตามตัวกรองนี้"]).map((line) => <li key={line}>{line}</li>)}</ul>
    </article>)}</div>
  </section>;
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
  const [metric, setMetric] = useState<Metric>("ach");
  const [weekId, setWeekId] = useState("");
  const [focus, setFocus] = useState<OverviewProduct>("POST");
  const [shopPick, setShopPick] = useState("");
  const page = useRef<HTMLElement>(null);
  const [saving, setSaving] = useState(false);
  const [group, setGroup] = useState("");
  const groupName = GROUPS[group]?.label ?? "Area";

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

  const capture = async () => {
    const node = page.current;
    if (!node) return;
    setSaving(true);
    // จัดหน้าเป็นความกว้างจอคอมก่อนถ่าย ภาพจึงคมและอ่านง่ายแม้กดจากมือถือ
    node.classList.add("ov-capturing");
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 150));
      await document.fonts.ready;
      const height = node.scrollHeight;
      const blob = await toBlob(node, {
        width: 1280, height, pixelRatio: Math.min(2, 14000 / height), backgroundColor: "#f3f6fb",
        style: { margin: "0" }, filter: (el) => !(el instanceof HTMLElement && el.dataset.noCapture !== undefined),
      });
      if (!blob) throw new Error("empty image");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `BMAV-All-Product-${group ? `${group}-` : ""}${view}-${view === "indy" ? people?.asOf : month.asOf}.png`;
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

  const months = Object.keys(data).filter((m) => m >= "2026-11").sort();
  const monthKey = months.includes(picked) ? picked : months[months.length - 1];
  const month = data[monthKey];
  const asOfDay = Number(month.asOf.slice(-2));
  const daysLeft = Math.max(0, month.days - asOfDay);
  const people = indy[monthKey];
  const indyDates = Object.entries(people?.asOfByProduct ?? {});
  const indyDatesByDay = new Map<string, string[]>();
  for (const [product, asOf] of indyDates) {
    if (asOf) indyDatesByDay.set(asOf, [...(indyDatesByDay.get(asOf) ?? []), LABEL[product as OverviewProduct]]);
  }
  const indyCutoff = indyDatesByDay.size > 1
    ? [...indyDatesByDay].sort(([left], [right]) => left.localeCompare(right))
      .map(([asOf, labels]) => `${labels.join(", ")} ถึง ${dateText(asOf)}`).join(" · ")
    : people ? `ข้อมูลรายคนถึง ${dateText(people.asOf)}` : "";
  const weeks = WOW_WEEKS.filter((w) => w.end >= `${monthKey}-01` && w.start <= month.asOf);
  // ค่าเริ่มต้น = สัปดาห์ล่าสุดที่ข้อมูลครบ 7 วัน
  const week = weeks.find((w) => w.id === weekId) ?? [...weeks].reverse().find((w) => w.end <= month.asOf) ?? weeks[weeks.length - 1];

  const { area, shopLines } = useMemo(() => {
    const blank = () => Object.fromEntries(PRODUCTS.map((p) => [p, empty()])) as Record<OverviewProduct, Total>;
    const areaTotal = blank();
    const shops = new Map<string, Record<OverviewProduct, Total>>();
    const history = new Map<string, number>();
    for (const [key, m] of Object.entries(data))
      for (const [name, p, unit, , , , , daily] of m.rows)
        daily.forEach((value, d) => { const date = `${key}-${String(d + 1).padStart(2, "0")}`; if (date <= m.asOf) history.set(`${name}|${p}|${unit}|${date}`, value); });
    const window = week ? getWowWindow(week, month.asOf) : null;
    const period = (id: string, start: string) => {
      let total = 0, missing = !window?.usedDays;
      for (let d = 0; d < (window?.usedDays ?? 0); d += 1) {
        const value = history.get(`${id}|${addDays(start, d)}`);
        if (value === undefined) missing = true; else total += value;
      }
      return { total, missing };
    };
    for (const [name, p, unit, target, mtd, rr, prev] of month.rows) {
      if (unit !== unitOf(mode, p) || !inGroup(group, name)) continue;
      if (!shops.has(name)) shops.set(name, blank());
      const current = period(`${name}|${p}|${unit}`, window?.currentStart ?? "");
      const base = period(`${name}|${p}|${unit}`, window?.baseStart ?? "");
      for (const t of [areaTotal[p], shops.get(name)![p]]) {
        t.target += target; t.mtd += mtd; t.rr += rr; t.prev += prev;
        t.week += current.total; t.base += base.total; t.weekMissing ||= current.missing || base.missing;
      }
    }
    return { area: areaTotal, shopLines: [...shops].map(([name, cells]) => ({ key: name, name: short(name), sub: "", cells, pass: passCount(cells) })) };
  }, [data, month, mode, week, group]);

  const previousKey = new Date(Date.UTC(Number(monthKey?.slice(0, 4)), Number(monthKey?.slice(5)) - 2, 1)).toISOString().slice(0, 7);
  const indyLines = useMemo(() => (people?.people ?? []).filter((person) => inGroup(group, person.shop)).map((person, i) => {
    const before = indy[previousKey]?.people.find((x) => x.name === person.name);
    const cells = Object.fromEntries(PRODUCTS.map((p) => {
      const o = unitOf(mode, p) === "qty" ? 0 : 3;
      return [p, { ...empty(), target: person.v[p][o], mtd: person.v[p][o + 1], rr: person.v[p][o + 2], prev: before?.v[p][o + 1] ?? 0, weekMissing: true, achActual: true }];
    })) as Record<OverviewProduct, Total>;
    return { key: `${i}`, name: person.name, sub: `${short(person.shop)} • ${person.position}`, cells, pass: passCount(cells), shop: person.shop, position: person.position };
  }), [people, previousKey, mode, group]);

  const shops = [...new Set(indyLines.map((l) => l.shop))].sort();
  const positions = [...new Set(indyLines.map((l) => l.position))].sort();
  const filtered = indyLines.filter((l) => (!shop || l.shop === shop) && (!position || l.position === position)
    && l.name.toLowerCase().includes(search.trim().toLowerCase()));
  const ALL_SHOPS = "__all__";
  const shopValue = shopPick === ALL_SHOPS || shopLines.some((l) => l.key === shopPick)
    ? shopPick : [...shopLines].sort((a, b) => a.name.localeCompare(b.name, "th"))[0]?.key ?? ALL_SHOPS;
  const shopLine = shopLines.find((l) => l.key === shopValue);
  const unitText = (p: OverviewProduct) => unitOf(mode, p) === "qty" ? "Qty" : "บาท";
  const period = { daysLeft, asOfDay };
  const items = (cells: Record<OverviewProduct, Total>) => PRODUCTS.map((p) => ({ name: LABEL[p], unit: unitText(p), t: cells[p] }));
  const matrixProducts = PRODUCTS.map((p) => ({ key: p as string, name: LABEL[p] }));
  const ranked = PRODUCTS.filter((p) => ach(area[p]) !== null).sort((a, b) => ach(area[b])! - ach(area[a])!);

  return <main className="ov-page" ref={page}>
    <header className="ov-hero">
      <div><span>BMAV-CENTRAL • ALL PRODUCT</span><h1>สรุปภาพรวม Performance{GROUPS[group] ? ` • ${GROUPS[group].label}` : ""}</h1>
        <p>Postpay • TOL • Device • GIA • Prepay • TVS — มุม Area / Shop / Indy</p></div>
      <div className="ov-actions" data-no-capture>
        {focus === "DEVICE" && <DeviceBrandLink />}
        <button type="button" onClick={capture} disabled={saving}>{saving ? "กำลังบันทึก…" : "📷 บันทึกภาพ"}</button>
        <a href="#/">กลับ Dashboard</a>
      </div>
    </header>

    <section className="ov-bar">
      <div className="ov-tabs" role="tablist">{([["area", "Area"], ["shop", "Shop"], ["indy", "Indy"]] as const).map(([key, label]) =>
        <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => setView(key)}>{label}</button>)}</div>
      <label>กลุ่มสาขา<select className="ov-group" value={group} onChange={(e) => { setGroup(e.target.value); setShop(""); setPosition(""); setShopPick(""); }}>
        <option value="">ทั้ง Area (ทุกสาขา)</option>
        {Object.entries(GROUPS).map(([key, g]) => <option key={key} value={key}>{g.label} ({g.shops.length} สาขา)</option>)}</select></label>
      <label>เดือน<select value={monthKey} onChange={(e) => { setPicked(e.target.value); setShop(""); setPosition(""); }}>
        {months.map((m) => <option key={m} value={m}>{new Date(`${m}-01T00:00:00+07:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</option>)}</select></label>
      <label>หน่วย<select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
        <option value="std">มาตรฐาน (TOL = Qty, อื่นๆ = บาท)</option><option value="amt">Net Amount ทั้งหมด</option><option value="qty">Qty ทั้งหมด</option></select></label>
      <label>มุมมอง<select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
        {METRICS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      {view !== "indy" && week && <label>Week<select value={week.id} onChange={(e) => setWeekId(e.target.value)}>
        {weeks.map((w) => <option key={w.id} value={w.id}>{w.label} • {formatWowRange(w.start, w.end)}{w.end > month.asOf ? " (ยังไม่ครบ)" : ""}</option>)}</select></label>}
      <small className="ov-asof">{view === "indy"
        ? (people ? `${indyCutoff} • PDT By Indy` : "")
        : `ข้อมูลถึง ${dateText(month.asOf)} • ${live ? "Google Sheet Live" : "ข้อมูลสำรอง"}`}</small>
    </section>

    {view === "area" && <>
      <section className="ov-cards">{PRODUCTS.map((p) => {
        const t = area[p];
        const a = ach(t);
        const change = mom(t), weekly = wow(t);
        return <article key={p} className={`ov-card${focus === p ? " ov-selected" : ""}`} style={{ borderTopColor: COLOR[p] }}
          role="button" tabIndex={0} aria-pressed={focus === p} onClick={() => setFocus(p)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFocus(p); } }}>
          <header><h2>{LABEL[p]}</h2><span className={`ov-pill ov-${metricTone(metric, t)}`}>{metricText(metric, t)}</span></header>
          <div className="ov-meter"><i style={{ width: `${Math.min((a ?? 0) * 100, 100)}%`, background: COLOR[p] }} /></div>
          <dl>
            <div><dt>Target ({unitText(p)})</dt><dd>{fmt(t.target)}</dd></div>
            <div><dt>Actual MTD</dt><dd>{fmt(t.mtd)}</dd></div>
            <div><dt>Run Rate</dt><dd>{fmt(t.rr)}</dd></div>
            <div><dt>%Achieve</dt><dd>{pct(a)}</dd></div>
            <div><dt>MoM</dt><dd className={change === null ? "" : change >= 0 ? "ov-up" : "ov-down"}>{signed(change)}</dd></div>
            <div><dt>WoW {week?.id}</dt><dd className={weekly === null ? "" : weekly >= 0 ? "ov-up" : "ov-down"}>{signed(weekly)}</dd></div>
            <div><dt>Gap ถึงเป้า</dt><dd>{fmt(Math.max(0, t.target - t.mtd))}</dd></div>
            <div><dt>{daysLeft ? "ต้องทำ/วัน" : "วันคงเหลือ"}</dt><dd>{daysLeft ? fmt(Math.max(0, t.target - t.mtd) / daysLeft) : "0"}</dd></div>
          </dl>
        </article>;
      })}</section>
      {!!ranked.length && <p className="ov-insight">เรียงตาม %RR เทียบเป้า: {ranked.map((p) => `${LABEL[p]} ${pct(ach(area[p]))}`).join(" › ")}</p>}
      <Brief title={`ภาพรวมทุก Product • ${groupName}`} data={productInsight(groupName, items(area), period)} />
      <h2 className="ov-title" style={{ borderLeftColor: COLOR[focus] }}>{LABEL[focus]} รายสาขา <small>หน่วย {unitText(focus)} • เรียงตาม {METRICS.find(([key]) => key === metric)![1]} • กดชื่อสาขาเพื่อดูทุก Product</small></h2>
      <Detail head="สาขา" footer={area[focus]} footerLabel={`รวม ${groupName}`} rows={[...shopLines]
        .sort((a, b) => (metricValue(metric, b.cells[focus]) ?? -Number.MAX_VALUE) - (metricValue(metric, a.cells[focus]) ?? -Number.MAX_VALUE) || a.name.localeCompare(b.name, "th"))
        .map((line) => ({ key: line.key, total: line.cells[focus], label: <button type="button" className="ov-link" onClick={() => { setShopPick(line.key); setView("shop"); }}>{line.name}</button> }))} />
      <Brief title={`${LABEL[focus]} รายสาขา • ${groupName}`} data={shopInsight(LABEL[focus], unitText(focus), shopLines.map((l) => ({ name: l.name, unit: unitText(focus), t: l.cells[focus] })), area[focus], period)} />
    </>}

    {view === "shop" && <>
      <section className="ov-bar">
        <label className="ov-shop-pick">เลือกสาขา<select value={shopValue} onChange={(e) => setShopPick(e.target.value)}>
          {[...shopLines].sort((a, b) => a.name.localeCompare(b.name, "th")).map((line) => <option key={line.key} value={line.key}>{line.name}</option>)}
          <option value={ALL_SHOPS}>เปรียบเทียบทุกสาขา{GROUPS[group] ? `ของ ${GROUPS[group].label}` : ""}</option></select></label>
        {shopLine && <small className="ov-asof">ผ่านเป้า {shopLine.pass}/{PRODUCTS.filter((p) => shopLine.cells[p].target > 0).length} Product</small>}
      </section>
      {shopLine
        ? <><h2 className="ov-title">{shopLine.name} <small>Performance ราย Product</small></h2>
          <Detail head="Product" rows={PRODUCTS.map((p) => ({ key: p, total: shopLine.cells[p],
            label: <><i className="ov-dot" style={{ background: COLOR[p] }} />{LABEL[p]}<small>หน่วย {unitText(p)}</small></> }))} />
          <Brief title={`สรุปสาขา ${shopLine.name}`} data={productInsight(shopLine.name, items(shopLine.cells), period)} /></>
        : <><Matrix lines={shopLines} head="สาขา" metric={metric} total={area} totalLabel={`รวม ${groupName}`} />
          <Brief title={`เปรียบเทียบสาขา • ${groupName}`} data={matrixInsight("สาขา", shopLines, matrixProducts, period)} /></>}
    </>}

    {view === "indy" && <>
      <section className="ov-bar">
        <label>สาขา<select value={shop} onChange={(e) => setShop(e.target.value)}><option value="">ทุกสาขา</option>{shops.map((s) => <option key={s} value={s}>{short(s)}</option>)}</select></label>
        <label>ตำแหน่ง<select value={position} onChange={(e) => setPosition(e.target.value)}><option value="">ทุกตำแหน่ง</option>{positions.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>ค้นหาชื่อ<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="พิมพ์ชื่อ" /></label>
        <small className="ov-asof">{filtered.length} คน • %Achieve = Actual ÷ Target</small>
      </section>
      <section className="ov-nosale">{PRODUCTS.map((p) => {
        const withTarget = filtered.filter((l) => l.cells[p].target > 0);
        return <div key={p} style={{ borderTopColor: COLOR[p] }}><b>{LABEL[p]}</b>
          <span>ผ่านเป้า {withTarget.filter((l) => ach(l.cells[p])! >= 1).length}/{withTarget.length}</span>
          <span className="ov-down">No Sales {withTarget.filter((l) => l.cells[p].mtd === 0).length}</span></div>;
      })}</section>
      {metric === "wow" && <p className="ov-insight">มุม Indy ยังดู WoW ไม่ได้ เพราะข้อมูลรายคนเป็นยอดรวมรายเดือน ไม่มียอดรายวัน</p>}
      <Matrix lines={filtered} head="พนักงาน" metric={metric} />
      <Brief title={`รายคน • ${shop ? short(shop) : groupName}${position ? ` • ${position}` : ""}`} data={matrixInsight("คน", filtered, matrixProducts,
        { daysLeft: Math.max(0, month.days - Number((people?.asOf ?? month.asOf).slice(-2))), asOfDay: Number((people?.asOf ?? month.asOf).slice(-2)) })} />
    </>}

    <footer className="ov-note">
      <p>% = Run Rate ÷ Target (มุม Indy: %Achieve = Actual ÷ Target ไม่ใช้ Run Rate) (เขียว ≥100%, เหลือง 85–99.9%, แดง &lt;85%) • MoM = Run Rate เทียบ Actual เดือนก่อน • WoW = สัปดาห์ที่เลือกเทียบสัปดาห์ก่อน จำนวนวันเท่ากัน{week ? ` (${week.label} • ${formatWowRange(week.start, week.end)})` : ""}</p>
      <p>กล่องสรุปผู้บริหารคำนวณอัตโนมัติจากตัวเลขตามตัวกรอง ข้อเสนอแนะเป็นแนวทางตั้งต้น ควรปรับตามหน้างาน</p>
      <p>Area/Shop ใช้เป้าร้านจาก Google Sheet ส่วน Indy ใช้เป้ารายคน (Individual Target) ผลรวมจึงไม่เท่ากัน • TVS นับยอดขายเฉพาะ TVS NOW ในข้อมูลรายคน เทียบเป้า TVS</p>
    </footer>
  </main>;
}
