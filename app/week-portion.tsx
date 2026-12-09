"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import portionJson from "./week-portion.json";
import shopJson from "./overview-shop.json";
import { loadShopData, OVERVIEW_PRODUCTS as PRODUCTS, type OverviewProduct, type ShopData } from "./overview-data";
import { Brief, GROUPS, inGroup } from "./overview-all";
import type { Insight } from "./overview-insight";

type Sheet = { key: string; label: string; group: string; metric: string; months: string[]; weeks: number[][]; share: number[] };
const portion = portionJson as unknown as { source: string; days: Record<string, number[]>; sheets: Sheet[] };
const fallback = shopJson as unknown as ShopData;

const LABEL: Record<OverviewProduct, string> = { POST: "Postpay", TOL: "TOL", DEVICE: "Device", GIA: "GIA", PRE: "Prepay", TVS: "TVS" };
const SHEET: Partial<Record<OverviewProduct, string>> = { POST: "POST", TOL: "TOL", DEVICE: "Device", GIA: "GIA", PRE: "PREPAID" };
const unitOf = (p: OverviewProduct) => p === "TOL" ? "qty" : "amt";
const fmt = (n: number) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
const pct = (n: number | null) => n === null ? "—" : `${(n * 100).toFixed(1)}%`;
const share1 = (n: number) => `${(n * 100).toFixed(0)}%`;
const tone = (n: number | null) => n === null ? "na" : n >= 1 ? "good" : n >= 0.85 ? "watch" : "risk";
const short = (s: string) => s.replace(/^True Shop (Station |at )?/, "");
const dateText = (iso: string) => new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

type Week = { no: number; from: number; to: number; days: number };
const weeksOf = (days: number): Week[] => {
  const len = portion.days[String(days)] ?? [8, 7, 7, days - 22];
  let from = 1;
  return len.map((n, i) => { const w = { no: i + 1, from, to: from + n - 1, days: n }; from += n; return w; });
};

type Cell = { share: number; target: number; actual: number; plan: number; elapsed: number; prev: number | null; state: "done" | "now" | "next" };
type Line = { product: OverviewProduct; fallbackShare: boolean; target: number; mtd: number; plan: number; prevMtd: number | null; weeks: Cell[] };
const change = (cur: number, prev: number | null) => prev && prev > 0 ? cur / prev - 1 : null;
const signed = (n: number | null) => n === null ? "—" : `${n >= 0 ? "+" : ""}${(n * 100).toFixed(1)}%`;

export default function WeekPortion() {
  const [data, setData] = useState(fallback);
  const [live, setLive] = useState(false);
  const [tab, setTab] = useState<"perf" | "portion">("perf");
  const [picked, setPicked] = useState("");
  const [group, setGroup] = useState("");
  const [shop, setShop] = useState("__all__");
  const [saving, setSaving] = useState(false);
  const [sheetGroup, setSheetGroup] = useState("");
  const page = useRef<HTMLElement>(null);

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

  const months = Object.keys(data).filter((m) => m >= "2026-11").sort();
  const monthKey = months.includes(picked) ? picked : months[months.length - 1];
  const month = data[monthKey];
  const asOfDay = Number(month.asOf.slice(-2));
  const weeks = weeksOf(month.days);
  const previousKey = (() => { const [y, m] = monthKey.split("-").map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`; })();
  const previous = data[previousKey];
  const sheets = Object.fromEntries(portion.sheets.map((s) => [s.key, s]));

  const shopNames = useMemo(() => [...new Set(month.rows.map((r) => r[0]))].filter((n) => inGroup(group, n)).sort((a, b) => short(a).localeCompare(short(b), "th")), [month, group]);
  const shopValue = shop === "__all__" || shopNames.includes(shop) ? shop : "__all__";
  const scope = shopValue === "__all__" ? (GROUPS[group]?.label ?? "BMA V") : short(shopValue);

  const lines = useMemo<Line[]>(() => PRODUCTS.map((p) => {
    const rows = month.rows.filter((r) => r[1] === p && r[2] === unitOf(p) && inGroup(group, r[0]) && (shopValue === "__all__" || r[0] === shopValue));
    const target = rows.reduce((s, r) => s + r[3], 0);
    const daily = Array.from({ length: month.days }, (_, d) => rows.reduce((s, r) => s + (r[7][d] || 0), 0));
    const prevRows = previous?.rows.filter((r) => r[1] === p && r[2] === unitOf(p) && inGroup(group, r[0]) && (shopValue === "__all__" || r[0] === shopValue)) ?? [];
    const prevDaily = previous ? Array.from({ length: previous.days }, (_, d) => prevRows.reduce((s, r) => s + (r[7][d] || 0), 0)) : null;
    const prevSum = (from: number, to: number) => prevDaily && prevRows.length ? prevDaily.slice(from - 1, to).reduce((s, v) => s + v, 0) : null;
    const sheet = SHEET[p] ? sheets[SHEET[p]!] : undefined;
    const cells: Cell[] = weeks.map((w, i) => {
      const share = sheet ? sheet.share[i] : w.days / month.days;
      const elapsed = Math.max(0, Math.min(w.days, asOfDay - w.from + 1));
      const actual = daily.slice(w.from - 1, Math.min(w.to, asOfDay)).reduce((s, v) => s + v, 0);
      const t = target * share;
      return { share, target: t, actual, elapsed, prev: elapsed > 0 ? prevSum(w.from, w.from + elapsed - 1) : prevSum(w.from, w.to), plan: t * elapsed / w.days, state: asOfDay >= w.to ? "done" : asOfDay >= w.from ? "now" : "next" };
    });
    return { product: p, fallbackShare: !sheet, target, mtd: cells.reduce((s, c) => s + c.actual, 0), plan: cells.reduce((s, c) => s + c.plan, 0), prevMtd: prevSum(1, asOfDay), weeks: cells };
  }), [month, previous, group, shopValue, asOfDay, sheets, weeks]);

  const active = lines.filter((l) => l.target > 0);
  const current = weeks.find((w) => asOfDay >= w.from && asOfDay <= w.to) ?? weeks[weeks.length - 1];
  const next = weeks[current.no] ?? null;
  const left = month.days - asOfDay;
  const prevName = new Date(`${previousKey}-01T00:00:00+07:00`).toLocaleDateString("th-TH", { month: "short" });
  const monthName = new Date(`${monthKey}-01T00:00:00+07:00`).toLocaleDateString("th-TH", { month: "short" });
  const rangeText = (w: Week) => `${w.from}–${w.to} ${monthName}`;
  const unit = (p: OverviewProduct) => p === "TOL" ? "Link" : "บาท";

  const insight: Insight = (() => {
    const gaps = active.map((l) => ({ l, a: l.plan > 0 ? l.mtd / l.plan : null })).filter((x) => x.a !== null) as { l: Line; a: number }[];
    const behind = gaps.filter((x) => x.a < 0.85).sort((a, b) => a.a - b.a);
    const ahead = gaps.filter((x) => x.a >= 1);
    return {
      summary: [
        `${scope} • สะสมถึง ${asOfDay} ${monthName} เทียบ Target ตาม Portion (Week 8-7-7-${weeks[3].days})`,
        ...gaps.map((x) => `${LABEL[x.l.product]}: ${pct(x.a)} ของ Target (${fmt(x.l.mtd)} / ${fmt(x.l.plan)} ${unit(x.l.product)})`),
      ],
      risks: [
        ...behind.map((x) => `${LABEL[x.l.product]} ต่ำกว่า Target ${pct(x.a)} ขาดอีก ${fmt(x.l.plan - x.l.mtd)} ${unit(x.l.product)}`),
        ...(asOfDay <= 8 ? ["Week 1 ยังไม่ครบ Run Rate และ %Ach ของ Targetแกว่งได้ง่าย"] : []),
      ],
      fixes: left > 0 ? active.filter((l) => l.mtd < l.target).slice(0, 4).map((l) => `${LABEL[l.product]}: ต้องทำเฉลี่ย ${fmt((l.target - l.mtd) / left)} ${unit(l.product)}/วัน ใน ${left} วันที่เหลือ (ตอนนี้ ${fmt(l.mtd / Math.max(asOfDay, 1))}/วัน)`) : [],
      actions: [
        ...(next ? active.slice(0, 5).map((l) => `Week ${next.no} (${rangeText(next)}): ${LABEL[l.product]} เป้า ${fmt(l.weeks[next.no - 1].target)} ${unit(l.product)} (${fmt(l.weeks[next.no - 1].target / next.days)}/วัน)`) : []),
        ...(ahead.length ? [`ถอดวิธีจาก ${ahead.map((x) => LABEL[x.l.product]).join(", ")} ที่เกิน Target ไปใช้กับ Product ที่ตามหลัง`] : []),
      ],
    };
  })();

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
      link.download = `BMAV-Week-Portion-${tab}-${month.asOf}.png`;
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

  const sheetGroups = [...new Set(portion.sheets.map((s) => s.group))];
  const shownSheets = portion.sheets.filter((s) => !sheetGroup || s.group === sheetGroup);

  return <main className="ov-page wp-page" ref={page}>
    <header className="ov-hero">
      <div><span>BMAV-CENTRAL • WEEK PORTION</span><h1>Performance เทียบ Week {weeks.map((w) => w.days).join("-")} ตาม Portion</h1>
        <p>เป้ารายสัปดาห์ = เป้าเดือน × Portion ของ Week นั้น (จากไฟล์ {portion.source})</p></div>
      <div className="ov-actions" data-no-capture>
        <button type="button" onClick={capture} disabled={saving}>{saving ? "กำลังบันทึก…" : "📷 บันทึกภาพ"}</button>
        <a href="#/overview">ภาพรวม All Product</a><a href="#/">กลับ Dashboard</a>
      </div>
    </header>

    <section className="ov-bar">
      <div className="ov-tabs" role="tablist">{([["perf", "Performance"], ["portion", "Portion"]] as const).map(([k, label]) =>
        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>)}</div>
      {tab === "perf" && <>
        <label>เดือน<select value={monthKey} onChange={(e) => { setPicked(e.target.value); setShop("__all__"); }}>
          {months.map((m) => <option key={m} value={m}>{new Date(`${m}-01T00:00:00+07:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</option>)}</select></label>
        <label>กลุ่มสาขา<select value={group} onChange={(e) => { setGroup(e.target.value); setShop("__all__"); }}>
          <option value="">ทั้ง Area (ทุกสาขา)</option>
          {Object.entries(GROUPS).map(([k, g]) => <option key={k} value={k}>{g.label} ({g.shops.length} สาขา)</option>)}</select></label>
        <label className="ov-shop-pick">สาขา<select value={shopValue} onChange={(e) => setShop(e.target.value)}>
          <option value="__all__">รวมทุกสาขา{GROUPS[group] ? ` ของ ${GROUPS[group].label}` : ""}</option>
          {shopNames.map((n) => <option key={n} value={n}>{short(n)}</option>)}</select></label>
        <small className="ov-asof">ข้อมูลถึง {dateText(month.asOf)} • {live ? "Google Sheet Live" : "ข้อมูลสำรอง"}</small>
      </>}
      {tab === "portion" && <label>กลุ่ม Product<select value={sheetGroup} onChange={(e) => setSheetGroup(e.target.value)}>
        <option value="">ทั้งหมด</option>{sheetGroups.map((g) => <option key={g} value={g}>{g}</option>)}</select></label>}
    </section>

    {tab === "perf" && <>
      <h2 className="ov-title">{scope} • สัปดาห์ {weeks.map((w) => `W${w.no} ${rangeText(w)} (${w.days} วัน)`).join(" | ")}</h2>
      <div className="ov-table-wrap"><table className="ov-table wp-table">
        <thead><tr><th>#</th><th>Product</th>{weeks.map((w) => <th key={w.no}>W{w.no}<small>{rangeText(w)}</small></th>)}<th>รวมถึงวันนี้<small>Actual / Target</small></th><th>เป้าเดือน</th></tr></thead>
        <tbody>{lines.map((l, i) => {
          const a = l.plan > 0 ? l.mtd / l.plan : null;
          return <tr key={l.product}><td>{i + 1}</td><th scope="row">{LABEL[l.product]}{l.fallbackShare ? "*" : ""}<small>{unit(l.product)}</small></th>
            {l.weeks.map((c, k) => {
              const ratio = c.plan > 0 ? c.actual / c.plan : null;
              return <td key={k} className={c.state === "next" || !l.target ? "ov-na" : `ov-${tone(ratio)}`}>
                {c.state === "next" || !l.target ? <strong>{l.target ? fmt(c.target) : "—"}</strong> : <strong>{pct(ratio)}</strong>}
                <small>{c.state === "next" ? "เป้า Week" : `${fmt(c.actual)} / ${fmt(c.target)}`}</small>
                {c.prev !== null && <small className={c.state === "next" ? "" : (change(c.actual, c.prev) ?? 0) >= 0 ? "ov-up" : "ov-down"}>{prevName} {fmt(c.prev)}{c.state === "next" ? "" : ` (${signed(change(c.actual, c.prev))})`}</small>}</td>;
            })}
            <td className={`ov-${tone(a)}`}><strong>{pct(a)}</strong><small>{fmt(l.mtd)} / {fmt(l.plan)}</small>{l.prevMtd !== null && <small className={(change(l.mtd, l.prevMtd) ?? 0) >= 0 ? "ov-up" : "ov-down"}>{prevName} 1–{asOfDay}: {fmt(l.prevMtd)} ({signed(change(l.mtd, l.prevMtd))})</small>}</td>
            <td><strong>{l.target ? fmt(l.target) : "—"}</strong></td></tr>;
        })}</tbody>
      </table></div>
      <p className="fb-src" style={{ marginTop: 8 }}>เทียบ{prevName} = ยอดของวันที่เดียวกันในเดือนก่อน (ถึงวันที่ผ่านมาแล้ว; Week ที่ยังไม่ถึงแสดงยอดเต็ม Week ของเดือนก่อนเป็นข้อมูลอ้างอิง) • Target ถึงวันนี้ = เป้าของ Week ที่ครบ + เป้า Week ปัจจุบัน × จำนวนวันที่ผ่านมา ÷ จำนวนวันของ Week • %Ach = Actual ÷ Target ถึงวันนี้ (เขียว ≥100%, เหลือง 85–99.9%, แดง &lt;85%) • หน่วยมาตรฐาน: TOL = Link, อื่นๆ = บาท (Portion ของ TOL ในไฟล์เป็น Net Amount) {lines.some((l) => l.fallbackShare) ? "• * ไม่มี Portion ในไฟล์ ใช้สัดส่วนตามจำนวนวันของ Week" : ""}</p>
      <Brief title={`สรุป • ${scope}`} data={insight} />
    </>}

    {tab === "portion" && <>
      <h2 className="ov-title">Portion ราย Week (8-7-7-X) <small>ยอดรวมของ Week ÷ ยอดรวมทุก Week ({portion.sheets[0]?.months.join(", ")})</small></h2>
      <div className="ov-table-wrap"><table className="ov-table wp-table">
        <thead><tr><th>#</th><th>Product</th>{[1, 2, 3, 4].map((w) => <th key={w}>W{w}<small>{portion.days["31"][w - 1]}{w === 4 ? "/8/6" : ""} วัน</small></th>)}<th>ยอดเฉลี่ย/เดือน<small>{portion.sheets[0]?.months.length} เดือน</small></th></tr></thead>
        <tbody>{shownSheets.map((s, i) => {
          const avg = s.weeks.reduce((t, w) => t + w.reduce((a, b) => a + b, 0), 0) / s.months.length;
          const top = Math.max(...s.share);
          return <tr key={s.key}><td>{i + 1}</td><th scope="row">{s.label}<small>{s.group} • {s.metric}</small></th>
            {s.share.map((v, k) => <td key={k} className={v === top ? "ov-watch" : ""}><strong>{pct(v)}</strong></td>)}
            <td>{fmt(avg)}</td></tr>;
        })}</tbody>
      </table></div>
      <p className="fb-src" style={{ marginTop: 8 }}>Week 4 มี 9 วันในเดือน 31 วัน, 8 วันในเดือน 30 วัน และ 6 วันในเดือน 28 วัน (Condition Setting ในไฟล์) • ช่องสีเหลือง = Week ที่ Portion สูงสุดของ Product นั้น • Portion ใช้ค่าเดียวกันทุกเดือน</p>
    </>}
  </main>;
}
