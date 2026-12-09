"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import portionJson from "./week-portion.json";
import decJson from "./phasing-dec.json";
import shopJson from "./overview-shop.json";
import { loadShopData, OVERVIEW_PRODUCTS as PRODUCTS, type OverviewProduct, type ShopData, type ShopRow } from "./overview-data";
import { GROUPS, inGroup } from "./overview-all";
import { DeviceBrandLink } from "./side-nav";
import { periodOfDay, phase, weekendRatio } from "./phasing-calc";

type Sheet = { key: string; share: number[] };
const portion = portionJson as unknown as { days: Record<string, number[]>; sheets: Sheet[] };
const fallback = shopJson as unknown as ShopData;
const LABEL: Record<OverviewProduct, string> = { POST: "Postpaid", TOL: "True Online", DEVICE: "Device", GIA: "GIA", PRE: "Prepaid", TVS: "TrueVisions" };
const SHEET: Partial<Record<OverviewProduct, string>> = { POST: "POST", TOL: "TOL", DEVICE: "Device", GIA: "GIA", PRE: "PREPAID" };
const decFile = decJson as unknown as { month: string; periods: number[]; fraction: Record<string, number[]> };
const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const GREEN = "#7f93d8", RED = "#d98a82", GREY = "#d5dbe8", NAVY = "#56628f";
type Metric = "std" | "qty" | "amt";
const unitOf = (m: Metric, p: OverviewProduct) => m === "std" ? (p === "TOL" ? "qty" : "amt") : m;
const nf = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });
const fmt = (n: number) => nf.format(n);
const compact = (n: number) => Math.abs(n) >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : `${Math.round(n)}`;
const pct = (n: number | null, d = 1) => n === null || !isFinite(n) ? "—" : `${(n * 100).toFixed(d)}%`;
const tone = (n: number | null) => n === null ? "#64748b" : n >= 1 ? "#15803d" : n >= 0.85 ? "#b45309" : RED;
const short = (s: string) => s.replace(/^True Shop (Station |at )?/, "").replace(/^Kiosk /, "");
const niceMax = (v: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))); return ([1, 1.5, 2, 2.5, 3, 5, 10].find((x) => x * p >= v * 1.04) ?? 10) * p; };
const dateText = (iso: string) => new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

function downloadCsv(name: string, head: string[], rows: (string | number)[][]) {
  const body = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["﻿" + body], { type: "text/csv;charset=utf-8" }));
  link.download = name; link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

type Calc = {
  product: OverviewProduct; target: number; daily: number[]; dayTarget: number[]; cumTarget: number[]; cumActual: number[];
  tToDate: number; actual: number; ach: number | null; evenAch: number | null; evenToDate: number; fallbackShare: boolean;
  periodTarget: number[]; periodToDate: number[]; periodActual: number[]; wd: [number, number]; we: [number, number];
  factor: number; adjusted: number[];
};

export default function Phasing() {
  const [data, setData] = useState(fallback);
  const [live, setLive] = useState(false);
  const [picked, setPicked] = useState("");
  const [product, setProduct] = useState<OverviewProduct>("DEVICE");
  const [metric, setMetric] = useState<Metric>("std");
  const [group, setGroup] = useState("");
  const [shop, setShop] = useState("__all__");
  const [period, setPeriod] = useState(0);
  const [saving, setSaving] = useState(false);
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
  const days = month.days;
  const asOfDay = Math.min(days, Number(month.asOf.slice(-2)));
  const lens = portion.days[String(days)] ?? [8, 7, 7, days - 22];
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0) + 1);
  const curP = periodOfDay(lens, asOfDay);
  const sheets = Object.fromEntries(portion.sheets.map((s) => [s.key, s]));
  const monthName = new Date(`${monthKey}-01T00:00:00+07:00`).toLocaleDateString("en-GB", { month: "short" });

  const shopNames = useMemo(() => [...new Set(month.rows.map((r) => r[0]))].filter((n) => inGroup(group, n)).sort((a, b) => short(a).localeCompare(short(b), "th")), [month, group]);
  const shopValue = shop === "__all__" || shopNames.includes(shop) ? shop : "__all__";
  const scope = shopValue === "__all__" ? (GROUPS[group]?.label ?? "BMA V - Central") : short(shopValue);

  const sel = (rows: ShopRow[], p: OverviewProduct, one?: string) => rows.filter((r) => r[1] === p && r[2] === unitOf(metric, p) && inGroup(group, r[0]) && (one ? r[0] === one : shopValue === "__all__" || r[0] === shopValue));
  const sumDaily = (rows: ShopRow[]) => Array.from({ length: days }, (_, d) => rows.reduce((s, r) => s + (r[7][d] || 0), 0));

  const ratioOf = (p: OverviewProduct) => weekendRatio(Object.entries(data).filter(([k, m]) => k < monthKey && m.asOf >= `${k}-${String(m.days).padStart(2, "0")}`)
    .map(([k, m]) => ({ month: k, daily: Array.from({ length: m.days }, (_, d) => m.rows.filter((r) => r[1] === p && r[2] === unitOf(metric, p)).reduce((s, r) => s + (r[7][d] || 0), 0)) })));

  const fileKey = (p: OverviewProduct) => (p === "DEVICE" ? "DEVICE" : p) in decFile.fraction ? (p === "DEVICE" ? "DEVICE" : p) : "";
  const phaseOf = (p: OverviewProduct, share: number[]) => {
    const k = fileKey(p);
    if (monthKey === decFile.month && k && decFile.fraction[k].length === days) {
      const base = phase(monthKey, days, lens, share, 1), fraction = decFile.fraction[k];
      return { ...base, fraction, periodShare: lens.map((len, i) => fraction.slice(starts[i] - 1, starts[i] - 1 + len).reduce((a, b) => a + b, 0)) };
    }
    return phase(monthKey, days, lens, share, ratioOf(p));
  };
  const calcFor = (p: OverviewProduct, rows: ShopRow[]): Calc => {
    const sheet = SHEET[p] ? sheets[SHEET[p]!] : undefined;
    const share = sheet ? sheet.share : lens.map((n) => n / days);
    const ph = phaseOf(p, share);
    const target = rows.reduce((s, r) => s + r[3], 0);
    const daily = sumDaily(rows);
    const dayTarget = ph.fraction.map((f) => f * target);
    const cum = (a: number[]) => a.reduce<number[]>((o, v) => [...o, (o.at(-1) ?? 0) + v], []);
    const cumTarget = cum(dayTarget), cumActual = cum(daily.map((v, i) => (i < asOfDay ? v : 0)));
    const tToDate = cumTarget[asOfDay - 1] ?? 0, actual = cumActual[asOfDay - 1] ?? 0;
    const evenToDate = target * asOfDay / days;
    const per = (f: (i: number) => number) => lens.map((len, k) => { let s = 0; for (let i = starts[k] - 1; i < starts[k] - 1 + len; i += 1) s += f(i); return s; });
    const wdwe = (weekend: boolean): [number, number] => { let a = 0, t = 0; for (let i = 0; i < asOfDay; i += 1) if (ph.weekend[i] === weekend) { a += daily[i]; t += dayTarget[i]; } return [a, t]; };
    const remainTarget = target - tToDate;
    const factor = remainTarget > 0 ? Math.max(0, target - actual) / remainTarget : 1;
    const adjusted = dayTarget.map((t, i) => (i < asOfDay ? daily[i] : t * factor));
    return { product: p, target, daily, dayTarget, cumTarget, cumActual, tToDate, actual, ach: tToDate > 0 ? actual / tToDate : null, evenAch: evenToDate > 0 ? actual / evenToDate : null,
      evenToDate, fallbackShare: !sheet, periodTarget: per((i) => dayTarget[i]), periodToDate: per((i) => (i < asOfDay ? dayTarget[i] : 0)), periodActual: per((i) => (i < asOfDay ? daily[i] : 0)),
      wd: wdwe(false), we: wdwe(true), factor, adjusted };
  };

  const all = useMemo(() => Object.fromEntries(PRODUCTS.map((p) => [p, calcFor(p, sel(month.rows, p))])) as Record<OverviewProduct, Calc>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [month, data, metric, group, shopValue]);
  const c = all[product];
  const ph = phaseOf(product, (SHEET[product] ? sheets[SHEET[product]!] : undefined)?.share ?? lens.map((n) => n / days));
  const fromFile = monthKey === decFile.month && !!fileKey(product);
  const unitName = unitOf(metric, product) === "qty" ? "QTY" : "Net Amount";

  const shopCalcs = useMemo(() => [...new Set(sel(month.rows, product).map((r) => r[0]))].map((n) => ({ name: n, c: calcFor(product, sel(month.rows, product, n)) })).filter((x) => x.c.target > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [month, data, metric, group, product]);

  const left = days - asOfDay;
  const tomorrow = c.adjusted[asOfDay] ?? 0;
  const forecast = c.target * (c.ach ?? 0);
  const needPerDay = left > 0 ? Math.max(0, c.target - c.actual) / left : 0;
  const evenPerDay = c.target / days;
  const bands = [["< 70%", (a: number) => a < 0.7, "#c97a76"], ["70–90%", (a: number) => a >= 0.7 && a < 0.9, "#e8a39b"], ["90–100%", (a: number) => a >= 0.9 && a < 1, "#f2cf8b"], ["100–120%", (a: number) => a >= 1 && a < 1.2, "#a9d8b9"], ["≥ 120%", (a: number) => a >= 1.2, "#7fbf9a"]] as const;
  const shopAch = shopCalcs.map((x) => ({ ...x, a: x.c.ach ?? 0 })).sort((a, b) => b.a - a.a);
  const bandOf = (a: number) => bands.find((b) => b[1](a))?.[2] ?? "#64748b";

  const wdA = c.wd[1] > 0 ? c.wd[0] / c.wd[1] : null, weA = c.we[1] > 0 ? c.we[0] / c.we[1] : null;
  const ranked = PRODUCTS.filter((p) => all[p].ach !== null && all[p].target > 0).sort((a, b) => (all[b].ach ?? 0) - (all[a].ach ?? 0));
  const insights: string[] = [
    `${LABEL[product]} ทำได้ ${pct(c.ach)} ของ Target 8-7-7-9 ถึงวันที่ ${asOfDay} (เทียบเฉลี่ยรายวัน ${pct(c.evenAch)}) • Gap ${fmt(c.actual - c.tToDate)}`,
    `Weekday ทำได้ ${pct(wdA, 0)} • Weekend ${pct(weA, 0)}${wdA !== null && weA !== null ? ` — ${weA < wdA ? "วันหยุดทำได้ต่ำกว่าวันทำงาน ควรเพิ่มกำลังคน/โปรฯ ช่วงเสาร์-อาทิตย์" : "วันหยุดทำได้ดี ควรรักษาแรงขายต่อเนื่อง"}` : ""}`,
    left > 0 ? `ถ้าจะปิดเดือน 100% ช่วงที่เหลือต้องทำวันละ ${fmt(needPerDay)} (เป้าเฉลี่ยเดิม ${fmt(evenPerDay)}, ${needPerDay >= evenPerDay ? "+" : ""}${pct(evenPerDay ? needPerDay / evenPerDay - 1 : null, 0)})` : "ครบเดือนแล้ว",
    `P${curP + 1} (${starts[curP]}–${starts[curP] + lens[curP] - 1}) เหลืออีก ${starts[curP] + lens[curP] - 1 - asOfDay} วัน • Target ช่วงนี้ ${fmt(c.periodTarget[curP])} ทำไปแล้ว ${fmt(c.periodActual[curP])}`,
    `สาขาถึงเป้า 8-7-7-9: ${shopAch.filter((x) => x.a >= 1).length} จาก ${shopAch.length} สาขา • ต่ำกว่า 70%: ${shopAch.filter((x) => x.a < 0.7).length} สาขา`,
    ranked.length ? `ทุก Product: ดีที่สุด ${LABEL[ranked[0]]} ${pct(all[ranked[0]].ach)} • ต่ำสุด ${LABEL[ranked.at(-1)!]} ${pct(all[ranked.at(-1)!].ach)}` : "",
    shopAch.length ? `สาขาที่ดีที่สุด ${short(shopAch[0].name)} ${pct(shopAch[0].a)} • ต่ำสุด ${short(shopAch.at(-1)!.name)} ${pct(shopAch.at(-1)!.a)}` : "",
  ].filter(Boolean);

  const capture = async () => {
    const node = page.current;
    if (!node) return;
    setSaving(true);
    node.classList.add("ov-capturing");
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 200));
      await document.fonts.ready;
      const height = node.scrollHeight;
      const blob = await toBlob(node, { width: 1280, height, pixelRatio: Math.min(2, 14000 / height), backgroundColor: "#f3f6fb", style: { margin: "0" },
        filter: (el) => !(el instanceof HTMLElement && el.dataset.noCapture !== undefined) });
      if (!blob) throw new Error("empty image");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `BMAV-8779-${product}-${month.asOf}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch (error) { console.error(error); window.alert("บันทึกภาพไม่สำเร็จ ลองกดใหม่อีกครั้ง"); }
    finally { node.classList.remove("ov-capturing"); setSaving(false); }
  };

  /* ---------- charts ---------- */
  const W = 640, H = 270, L = 48, R = 12, T = 12, B = 44;
  const Axis = ({ max, n, label = (i: number) => String(i + 1), ticks = 5 }: { max: number; n: number; label?: (i: number) => string; ticks?: number }) => <>
    {Array.from({ length: ticks + 1 }, (_, i) => max * i / ticks).map((v) => <g key={v}><line x1={L} x2={W - R} y1={T + (1 - v / max) * (H - T - B)} y2={T + (1 - v / max) * (H - T - B)} stroke="#e5eaf0" />
      <text x={L - 5} y={T + (1 - v / max) * (H - T - B) + 4} textAnchor="end" fontSize="10" fill="#64748b">{compact(v)}</text></g>)}
    {Array.from({ length: n }, (_, i) => i).map((i) => (n <= 31 && (n <= 16 || i % 2 === 0 || i === n - 1)) && <text key={i} x={L + (i + 0.5) / n * (W - L - R)} y={H - B + 14} fontSize="9" fill="#64748b" textAnchor="middle">{label(i)}</text>)}
  </>;
  const xs = (i: number, n: number) => L + (i + 0.5) / n * (W - L - R);
  const dayLabel = (i: number) => `${i + 1} ${DOW[ph.dow[i]]}`;

  const dailyMax = niceMax(Math.max(...c.daily.slice(0, asOfDay), ...c.dayTarget, 1));
  const yD = (v: number) => T + (1 - v / dailyMax) * (H - T - B);
  const slot = (W - L - R) / days;
  const stepPath = c.dayTarget.map((t, i) => `${i ? "L" : "M"}${(L + i * slot).toFixed(1)},${yD(t).toFixed(1)}L${(L + (i + 1) * slot).toFixed(1)},${yD(t).toFixed(1)}`).join("");
  const cumMax = niceMax(Math.max(c.cumTarget.at(-1) ?? 1, c.target, c.actual));
  const yC = (v: number) => T + (1 - v / cumMax) * (H - T - B);
  const line = (a: number[], n: number, y: (v: number) => number) => a.map((v, i) => `${i ? "L" : "M"}${xs(i, n).toFixed(1)},${y(v).toFixed(1)}`).join("");

  const Card = ({ title, note, children, wide }: { title: string; note?: string; children: React.ReactNode; wide?: boolean }) =>
    <section className={`ph-card${wide ? " ph-wide" : ""}`}><header><h3>{title}</h3>{note && <small>{note}</small>}</header>{children}</section>;
  const Legend = ({ items }: { items: [string, string, boolean?][] }) => <p className="ph-legend">{items.map(([color, label, dash]) => <span key={label}><i style={dash ? { background: "none", borderTop: `2px dashed ${color}`, height: 0 } : { background: color }} />{label}</span>)}</p>;

  const pAch = PRODUCTS.filter((p) => all[p].target > 0);
  const wdweMax = 1.3;

  return <main className="ov-page ph-page" ref={page}>
    <header className="ph-hero">
      <div className="ph-title">
        <span>DAILY TARGET PHASING • 8-7-7-9 • BMA V - CENTRAL</span>
        <h1>🗓️ 8-7-7-9</h1>
        <p>{fromFile ? `เป้ารายวัน = % Phasing จากไฟล์ December Phasing Weekday/Weekend 8-7-7-9 (Portion รายช่วง × สัดส่วนวันธรรมดา/วันหยุดจากยอด Oct) • P1 ${lens[0]} วัน · P2 ${lens[1]} · P3 ${lens[2]} · P4 ${lens[3]}` : `เป้าแต่ละช่วง = เป้าเดือน × Portion จากไฟล์ Summary 877X • กระจายรายวันโดยให้เสาร์-อาทิตย์หนักกว่าวันทำงานตามประวัติ BMA V`} • ข้อมูลจริงถึง {dateText(month.asOf)} • {live ? "Google Sheet Live" : "ข้อมูลสำรอง"}</p>
      </div>
      <div className="ph-actions" data-no-capture>{product === "DEVICE" && <DeviceBrandLink />}<button type="button" onClick={capture} disabled={saving}>{saving ? "กำลังบันทึก…" : "📷 บันทึกภาพ"}</button></div>
      <div className="ph-periods">{lens.map((len, k) => <button key={k} type="button" aria-pressed={period === k} onClick={() => setPeriod(k)}>
        <b>P{k + 1} · {starts[k]}–{starts[k] + len - 1} {monthName}</b><small>{len} วัน · {pct(c.target ? c.periodTarget[k] / c.target : null)} ของเป้า</small></button>)}</div>
    </header>

    <section className="ph-filters">
      <label>Product<select value={product} onChange={(e) => setProduct(e.target.value as OverviewProduct)}>{PRODUCTS.map((p) => <option key={p} value={p}>{LABEL[p]}</option>)}</select></label>
      <label>Metric<select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}><option value="std">มาตรฐาน (TOL = QTY)</option><option value="qty">QTY</option><option value="amt">Net Amount</option></select></label>
      <label>เดือน<select value={monthKey} onChange={(e) => { setPicked(e.target.value); setShop("__all__"); }}>{months.map((m) => <option key={m} value={m}>{new Date(`${m}-01T00:00:00+07:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</option>)}</select></label>
      <label>กลุ่มสาขา<select value={group} onChange={(e) => { setGroup(e.target.value); setShop("__all__"); }}><option value="">ทั้ง Area</option>{Object.entries(GROUPS).map(([k, g]) => <option key={k} value={k}>{g.label}</option>)}</select></label>
      <label>Shop<select value={shopValue} onChange={(e) => setShop(e.target.value)}><option value="__all__">ทุกสาขา</option>{shopNames.map((n) => <option key={n} value={n}>{short(n)}</option>)}</select></label>
      <small className="ph-scope">มุมมอง: <b>{LABEL[product]}</b> • {unitName} • {scope}{c.fallbackShare ? " • ไม่มี Portion ในไฟล์ ใช้สัดส่วนตามจำนวนวัน" : ""}</small>
    </section>

    <section className="ph-kpis">
      <div><small>TARGET ทั้งเดือน</small><strong>{fmt(c.target)}</strong><span>{LABEL[product]} • {unitName}</span></div>
      <div><small>TARGET 8-7-7-9 ถึงวันที่ {asOfDay}</small><strong>{fmt(c.tToDate)}</strong><span>= {pct(c.target ? c.tToDate / c.target : null)} ของเดือน • แบบเฉลี่ย {fmt(c.evenToDate)}</span></div>
      <div className="ph-bad"><small>ACTUAL MTD (1–{asOfDay})</small><strong>{fmt(c.actual)}</strong><span>Gap vs 8-7-7-9: <b style={{ color: c.actual >= c.tToDate ? "#15803d" : RED }}>{c.actual - c.tToDate >= 0 ? "+" : ""}{fmt(c.actual - c.tToDate)}</b></span></div>
      <div style={{ borderTopColor: tone(c.ach) }}><small>%ACH VS 8-7-7-9</small><strong style={{ color: tone(c.ach) }}>{pct(c.ach)}</strong><span>vs เป้าเฉลี่ยรายวัน {pct(c.evenAch)}</span></div>
      <div><small>TARGET วันที่ {Math.min(days, asOfDay + 1)} ({DOW[ph.dow[Math.min(days, asOfDay + 1) - 1]]})</small><strong>{fmt(c.dayTarget[asOfDay] ?? 0)}</strong><span>ปรับตาม Gap: {fmt(tomorrow)}</span></div>
      <div><small>คาดการณ์สิ้นเดือน</small><strong>{fmt(forecast)}</strong><span>ถ้ารักษา %Ach เดิม = {pct(c.ach)} ของเป้า</span></div>
    </section>

    <section className="ph-pcards">{lens.map((len, k) => {
      const state = asOfDay >= starts[k] + len - 1 ? "done" : asOfDay >= starts[k] ? "now" : "next";
      const a = c.periodToDate[k] > 0 ? c.periodActual[k] / c.periodToDate[k] : null;
      const adj = c.adjusted.slice(starts[k] - 1, starts[k] - 1 + len).reduce((s, v) => s + v, 0);
      return <button key={k} type="button" className={`ph-pcard ${period === k ? "sel" : ""}`} onClick={() => setPeriod(k)}>
        <header><b>P{k + 1} · {starts[k]}–{starts[k] + len - 1}</b><small>{state === "next" ? "ยังไม่เริ่ม" : state === "now" ? `วันที่ ${asOfDay - starts[k] + 1} จาก ${len}` : "ครบช่วง"}</small></header>
        <strong style={{ color: state === "next" ? "#94a3b8" : tone(a) }}>{state === "next" ? fmt(c.periodTarget[k]) : pct(a)}</strong>
        <dl><div><dt>Target ทั้งช่วง</dt><dd>{fmt(c.periodTarget[k])}</dd></div>
          {state !== "next" ? <><div><dt>Target ถึงวันที่ {asOfDay}</dt><dd>{fmt(c.periodToDate[k])}</dd></div><div><dt>Actual</dt><dd>{fmt(c.periodActual[k])}</dd></div></>
            : <><div><dt>เฉลี่ยต่อวัน</dt><dd>{fmt(c.periodTarget[k] / len)}</dd></div><div><dt>ปรับตาม Gap</dt><dd>{fmt(adj)}</dd></div></>}</dl>
        <i style={{ width: `${Math.min(100, (a ?? 0) * 100)}%`, background: tone(a) }} />
      </button>;
    })}</section>

    <section className="ph-insight"><h3>📝 วิเคราะห์อัตโนมัติ <small>คำนวณตาม Product / Metric / Filter ที่เลือก</small></h3><ul>{insights.map((t) => <li key={t}>{t}</li>)}</ul></section>

    <div className="ph-grid ph-grid2">
      <Card title="📊 รายวัน: Actual vs Target 8-7-7-9" note="แท่งเข้ม = วันหยุด (Sat/Sun) • เส้นประ = เป้าเฉลี่ยเท่ากันทุกวัน">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Actual vs Target รายวัน"><Axis max={dailyMax} n={days} label={dayLabel} />
          {c.daily.slice(0, asOfDay).map((v, i) => <rect key={i} x={L + i * slot + slot * 0.12} width={slot * 0.76} y={yD(v)} height={yD(0) - yD(v)} fill={v >= c.dayTarget[i] ? "#8fc7a8" : "#e8a9a0"} opacity={ph.weekend[i] ? 1 : 0.78}><title>{`${dayLabel(i)}: Actual ${fmt(v)} • Target ${fmt(c.dayTarget[i])}`}</title></rect>)}
          <path d={stepPath} fill="none" stroke={NAVY} strokeWidth="2" /><line x1={L} x2={W - R} y1={yD(evenPerDay)} y2={yD(evenPerDay)} stroke="#94a3b8" strokeDasharray="5 4" /></svg>
        <Legend items={[[NAVY, "Target 8-7-7-9"], ["#94a3b8", "Target เฉลี่ยรายวัน", true], ["#e8a9a0", "Actual ต่ำกว่าเป้า"], ["#8fc7a8", "Actual ถึงเป้า"]]} />
      </Card>
      <Card title="📈 สะสม: Actual vs เป้าสะสม 8-7-7-9" note="เส้นประ = เป้าแบบเฉลี่ยรายวัน (Linear)">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="ยอดสะสม"><Axis max={cumMax} n={days} />
          <path d={line(Array.from({ length: days }, (_, i) => c.target * (i + 1) / days), days, yC)} fill="none" stroke="#94a3b8" strokeDasharray="5 4" />
          <path d={line(c.cumTarget, days, yC)} fill="none" stroke={NAVY} strokeWidth="2.4" />
          <path d={line(c.cumActual.slice(0, asOfDay), days, yC)} fill="none" stroke={GREEN} strokeWidth="3" />
          {c.cumActual.slice(0, asOfDay).map((v, i) => <circle key={i} cx={xs(i, days)} cy={yC(v)} r="3.2" fill={GREEN}><title>{`วันที่ ${i + 1}: Actual สะสม ${fmt(v)} • เป้าสะสม ${fmt(c.cumTarget[i])}`}</title></circle>)}</svg>
        <Legend items={[[NAVY, "เป้าสะสม 8-7-7-9"], ["#94a3b8", "เป้าสะสมแบบเฉลี่ย", true], [GREEN, "Actual สะสม"]]} />
      </Card>
    </div>

    <div className="ph-grid ph-grid3">
      <Card title="🏁 %Ach ทุก Product" note="8-7-7-9 vs เฉลี่ยรายวัน">
        <svg viewBox="0 0 320 250" role="img" aria-label="%Ach ทุก Product">{pAch.map((p, i) => { const a = all[p].ach ?? 0, e = all[p].evenAch ?? 0, y = 12 + i * 38, mx = 1.25;
          return <g key={p}><text x="84" y={y + 14} textAnchor="end" fontSize="11" fill="#334155">{LABEL[p]}</text>
            <rect x="90" y={y} width={Math.min(a, mx) / mx * 190} height="14" fill={RED} rx="2" /><text x={94 + Math.min(a, mx) / mx * 190} y={y + 11} fontSize="10" fontWeight="700" fill="#334155">{pct(a)}</text>
            <rect x="90" y={y + 16} width={Math.min(e, mx) / mx * 190} height="10" fill={GREY} rx="2" /></g>; })}
          <line x1={90 + 190 / 1.25} x2={90 + 190 / 1.25} y1="4" y2="240" stroke="#c0392b" strokeDasharray="3 3" /></svg>
        <Legend items={[[RED, "%Ach vs 8-7-7-9"], [GREY, "%Ach เฉลี่ยรายวัน"]]} />
      </Card>
      <Card title="🌗 Weekday vs Weekend" note="%Ach ของวันธรรมดา vs เสาร์-อาทิตย์">
        <svg viewBox="0 0 320 250" role="img" aria-label="Weekday vs Weekend">{pAch.map((p, i) => { const x = 20 + i * (290 / pAch.length), w = all[p].wd[1] > 0 ? all[p].wd[0] / all[p].wd[1] : 0, e = all[p].we[1] > 0 ? all[p].we[0] / all[p].we[1] : 0, bw = 290 / pAch.length / 2.6, sc = 190 / wdweMax;
          return <g key={p}><rect x={x} y={205 - Math.min(w, wdweMax) * sc} width={bw} height={Math.min(w, wdweMax) * sc} fill="#c5d0f3" /><rect x={x + bw + 2} y={205 - Math.min(e, wdweMax) * sc} width={bw} height={Math.min(e, wdweMax) * sc} fill="#7f93d8" />
            <text x={x + bw} y="222" textAnchor="middle" fontSize="9" fill="#334155">{LABEL[p].replace("True", "").replace("Visions", "Vis.")}</text></g>; })}
          <line x1="14" x2="310" y1={205 - 190 / wdweMax} y2={205 - 190 / wdweMax} stroke="#c0392b" strokeDasharray="3 3" /><text x="16" y={200 - 190 / wdweMax} fontSize="9" fill="#c0392b">100%</text></svg>
        <Legend items={[["#c5d0f3", "Weekday"], ["#7f93d8", "Weekend"]]} />
      </Card>
      <Card title="🎯 แผนไล่ตามเป้า (Catch-up)" note="เฉลี่ยต่อวันของแต่ละช่วง: เดิม vs ปรับตาม Gap">
        <svg viewBox="0 0 320 250" role="img" aria-label="Catch-up">{lens.map((len, k) => { const orig = c.periodTarget[k] / len, adj = c.adjusted.slice(starts[k] - 1, starts[k] - 1 + len).reduce((s, v) => s + v, 0) / len;
          const mx = Math.max(...lens.map((l, j) => Math.max(c.periodTarget[j] / l, c.adjusted.slice(starts[j] - 1, starts[j] - 1 + l).reduce((s, v) => s + v, 0) / l)), 1) * 1.1, x = 20 + k * 74, sc = 175 / mx;
          return <g key={k}><rect x={x} y={205 - orig * sc} width="30" height={orig * sc} fill={GREY} /><rect x={x + 32} y={205 - adj * sc} width="30" height={adj * sc} fill={RED} />
            <text x={x + 47} y={200 - adj * sc} textAnchor="middle" fontSize="9" fontWeight="700" fill="#334155">{orig ? `${adj >= orig ? "+" : ""}${((adj / orig - 1) * 100).toFixed(0)}%` : ""}</text>
            <text x={x + 31} y="222" textAnchor="middle" fontSize="10" fill="#334155">P{k + 1}{asOfDay >= starts[k] && asOfDay < starts[k] + len - 1 ? ` (เหลือ ${starts[k] + len - 1 - asOfDay} วัน)` : ""}</text></g>; })}</svg>
        <Legend items={[[GREY, "เป้าเดิม/วัน"], [RED, "ต้องทำ/วัน (ปรับ Gap)"]]} />
      </Card>
    </div>

    <div className="ph-grid ph-grid3">
      <Card title="🏬 %Ach รายสาขา" note="เส้นแดง = 100%">
        <svg viewBox={`0 0 320 ${Math.max(200, 22 + shopAch.length * 17)}`} role="img" aria-label="%Ach รายสาขา">{shopAch.map((x, i) => <g key={x.name}>
          <text x="104" y={20 + i * 17} textAnchor="end" fontSize="9" fill="#334155">{short(x.name).slice(0, 22)}</text>
          <rect x="108" y={11 + i * 17} width={Math.min(x.a, 1.5) / 1.5 * 170} height="11" fill={bandOf(x.a)} rx="2"><title>{`${short(x.name)}: ${pct(x.a)} (${fmt(x.c.actual)} / ${fmt(x.c.tToDate)})`}</title></rect>
          <text x={112 + Math.min(x.a, 1.5) / 1.5 * 170} y={20 + i * 17} fontSize="9" fontWeight="700" fill="#334155">{pct(x.a)}</text></g>)}
          <line x1={108 + 170 / 1.5} x2={108 + 170 / 1.5} y1="4" y2={Math.max(200, 22 + shopAch.length * 17) - 4} stroke="#c0392b" strokeDasharray="3 3" /></svg>
      </Card>
      <Card title="🍩 สาขาตามช่วง %Ach" note="เทียบเป้า 8-7-7-9 ถึงวันที่มีข้อมูล">
        <svg viewBox="0 0 320 250" role="img" aria-label="สัดส่วนสาขาตามช่วง %Ach">{(() => { const counts = bands.map((b) => shopAch.filter((x) => b[1](x.a)).length), total = Math.max(1, counts.reduce((a, b) => a + b, 0)), r = 62, C = 2 * Math.PI * r; let off = 0;
          return <g transform="translate(160,105) rotate(-90)">{counts.map((n, i) => { const len = n / total * C, el = <circle key={i} r={r} fill="none" stroke={bands[i][2]} strokeWidth="30" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off}><title>{`${bands[i][0]}: ${n} สาขา`}</title></circle>; off += len; return el; })}
            <text transform="rotate(90)" textAnchor="middle" y="6" fontSize="22" fontWeight="800" fill="#334155">{shopAch.length}</text></g>; })()}
          {bands.map((b, i) => <g key={b[0]} transform={`translate(${20 + i * 58},222)`}><rect width="9" height="9" fill={b[2]} /><text x="12" y="9" fontSize="9" fill="#334155">{b[0]} ({shopAch.filter((x) => b[1](x.a)).length})</text></g>)}</svg>
      </Card>
      <Card title="🔹 สาขา: เป้าถึงวันนี้ vs ยอดจริง" note="เหนือเส้น = เกินเป้า • ขนาด = เป้าทั้งเดือน">
        <svg viewBox="0 0 320 250" role="img" aria-label="Scatter">{(() => { const mx = niceMax(Math.max(...shopAch.map((x) => Math.max(x.c.tToDate, x.c.actual)), 1)), px = (v: number) => 34 + v / mx * 270, py = (v: number) => 212 - v / mx * 190, maxT = Math.max(...shopAch.map((x) => x.c.target), 1);
          return <g><line x1="34" y1="212" x2="304" y2="212" stroke="#94a3b8" /><line x1="34" y1="22" x2="34" y2="212" stroke="#94a3b8" /><line x1={px(0)} y1={py(0)} x2={px(mx)} y2={py(mx)} stroke="#64748b" strokeDasharray="4 3" />
            {[0, 0.5, 1].map((f) => <g key={f}><text x="30" y={py(mx * f) + 3} textAnchor="end" fontSize="8" fill="#64748b">{compact(mx * f)}</text><text x={px(mx * f)} y="224" textAnchor="middle" fontSize="8" fill="#64748b">{compact(mx * f)}</text></g>)}
            {shopAch.map((x) => <circle key={x.name} cx={px(x.c.tToDate)} cy={py(x.c.actual)} r={4 + 8 * Math.sqrt(x.c.target / maxT)} fill={bandOf(x.a)} opacity=".75" stroke="#fff"><title>{`${short(x.name)}: เป้าถึงวันนี้ ${fmt(x.c.tToDate)} • Actual ${fmt(x.c.actual)} (${pct(x.a)})`}</title></circle>)}
            <text x="170" y="242" textAnchor="middle" fontSize="9" fill="#64748b">Target 8-7-7-9 ถึงวันนี้</text></g>; })()}</svg>
      </Card>
    </div>

    <Card title="🧮 ทุก Product × Period" note="Target ตาม Phasing • Actual • %Ach • คลิกชื่อ Product เพื่อเลือก" wide>
      <div className="ph-tbox"><table className="ph-table">
        <thead><tr><th>Product</th><th>Target เดือน</th>{lens.map((l, k) => <th key={k}>P{k + 1} {starts[k]}–{starts[k] + l - 1}</th>)}<th>MTD Actual</th><th>%Ach vs 8-7-7-9</th><th>%Ach เฉลี่ยรายวัน</th><th>ข้อมูลถึง</th></tr></thead>
        <tbody>{PRODUCTS.map((p) => { const x = all[p];
          return <tr key={p} className={p === product ? "sel" : ""}><th><button type="button" onClick={() => setProduct(p)}>{LABEL[p]}{x.fallbackShare ? " *" : ""}</button></th><td>{fmt(x.target)}</td>
            {lens.map((l, k) => { const state = asOfDay >= starts[k] ? "now" : "next", a = x.periodToDate[k] > 0 ? x.periodActual[k] / x.periodToDate[k] : null;
              return <td key={k} style={{ color: state === "next" ? "#94a3b8" : tone(a), fontWeight: 700 }}>{state === "next" ? fmt(x.periodTarget[k]) : pct(a)}<small>{state === "next" ? "เป้า" : `${fmt(x.periodActual[k])} / ${fmt(x.periodTarget[k])}`}</small></td>; })}
            <td>{fmt(x.actual)}</td><td style={{ color: tone(x.ach), fontWeight: 800 }}>{pct(x.ach)}</td><td style={{ color: tone(x.evenAch) }}>{pct(x.evenAch)}</td><td>{asOfDay} {monthName}</td></tr>; })}</tbody>
      </table></div>
    </Card>

    <div className="ph-grid ph-grid2">
      <Card title="📋 ตารางรายวัน" note={`${LABEL[product]} • ${scope}`}>
        <div className="ph-tbox ph-scroll"><table className="ph-table">
          <thead><tr><th>วันที่</th><th>วัน</th><th>Period</th><th>% Phasing</th><th>Target</th><th>Actual</th><th>%Ach</th><th>Target สะสม</th><th>Actual สะสม</th><th>%Ach สะสม</th></tr></thead>
          <tbody>{c.dayTarget.map((t, i) => { const done = i < asOfDay, a = done && t > 0 ? c.daily[i] / t : null, ca = done && c.cumTarget[i] > 0 ? c.cumActual[i] / c.cumTarget[i] : null;
            return <tr key={i} className={`${ph.weekend[i] ? "we" : ""}${done ? "" : " future"}`}><td>{i + 1} {monthName}</td><td>{DOW[ph.dow[i]]}{ph.weekend[i] ? " · WE" : " · WD"}</td><td>P{periodOfDay(lens, i + 1) + 1}</td><td>{pct(ph.fraction[i], 2)}</td><td>{fmt(t)}</td>
              <td>{done ? fmt(c.daily[i]) : "—"}</td><td style={{ color: tone(a), fontWeight: 700 }}>{pct(a)}</td><td>{fmt(c.cumTarget[i])}</td><td>{done ? fmt(c.cumActual[i]) : "—"}</td><td style={{ color: tone(ca), fontWeight: 700 }}>{pct(ca)}</td></tr>; })}</tbody>
        </table></div>
        <button type="button" className="ph-csv" data-no-capture onClick={() => downloadCsv(`8779-daily-${product}-${month.asOf}.csv`, ["วันที่", "วัน", "Period", "%Phasing", "Target", "Actual", "Target สะสม", "Actual สะสม"],
          c.dayTarget.map((t, i) => [`${monthKey}-${String(i + 1).padStart(2, "0")}`, DOW[ph.dow[i]], `P${periodOfDay(lens, i + 1) + 1}`, (ph.fraction[i] * 100).toFixed(2), Math.round(t), i < asOfDay ? c.daily[i] : "", Math.round(c.cumTarget[i]), i < asOfDay ? c.cumActual[i] : ""]))}>Export CSV</button>
      </Card>
      <Card title={`🏪 รายสาขา — เทียบเป้า 8-7-7-9 ถึงวันที่ ${asOfDay}`} note={`${LABEL[product]} • ${shopAch.length} สาขา`}>
        <div className="ph-tbox ph-scroll"><table className="ph-table">
          <thead><tr><th>สาขา</th><th>Target เดือน</th><th>Target ถึง {asOfDay}</th><th>Actual</th><th>%Ach 8-7-7-9</th><th>%Ach เฉลี่ย</th><th>Gap</th><th>เป้าวันถัดไป (ปรับ)</th></tr></thead>
          <tbody>{shopAch.map((x) => <tr key={x.name}><th>{short(x.name)}</th><td>{fmt(x.c.target)}</td><td>{fmt(x.c.tToDate)}</td><td>{fmt(x.c.actual)}</td><td style={{ color: tone(x.a), fontWeight: 800 }}>{pct(x.a)}</td><td style={{ color: tone(x.c.evenAch) }}>{pct(x.c.evenAch)}</td>
            <td style={{ color: x.c.actual >= x.c.tToDate ? "#15803d" : RED }}>{fmt(x.c.actual - x.c.tToDate)}</td><td>{fmt(x.c.adjusted[asOfDay] ?? 0)}</td></tr>)}</tbody>
          <tfoot><tr><th>รวม {shopAch.length} สาขา</th><td>{fmt(c.target)}</td><td>{fmt(c.tToDate)}</td><td>{fmt(c.actual)}</td><td>{pct(c.ach)}</td><td>{pct(c.evenAch)}</td><td>{fmt(c.actual - c.tToDate)}</td><td>{fmt(c.adjusted[asOfDay] ?? 0)}</td></tr></tfoot>
        </table></div>
        <button type="button" className="ph-csv" data-no-capture onClick={() => downloadCsv(`8779-shop-${product}-${month.asOf}.csv`, ["สาขา", "Target เดือน", `Target ถึงวันที่ ${asOfDay}`, "Actual", "%Ach 8-7-7-9", "%Ach เฉลี่ย", "Gap"],
          shopAch.map((x) => [short(x.name), Math.round(x.c.target), Math.round(x.c.tToDate), x.c.actual, (x.a * 100).toFixed(1), x.c.evenAch === null ? "" : (x.c.evenAch * 100).toFixed(1), Math.round(x.c.actual - x.c.tToDate)]))}>Export CSV</button>
      </Card>
    </div>
    <footer className="ov-note">เป้าช่วง P1–P4 = เป้าเดือน × Portion (ไฟล์ Summary 877X, ค่าเฉลี่ย Aug–Oct) • กระจายรายวันโดยวันเสาร์-อาทิตย์หนักกว่าวันธรรมดาตามประวัติยอดขาย BMA V เดือนก่อน • %Ach = Actual ÷ Target สะสม (เขียว ≥100%, เหลือง 85–99%, แดง &lt;85%) • "ปรับตาม Gap" = กระจายเป้าที่ขาดไปให้วันที่เหลือตามสัดส่วน Phasing • ธ.ค. ใช้ % Phasing รายวันจากไฟล์ December Phasing (WD/WE) • Portion ของ TOL เป็น Net Amount ใช้กับ QTY • * = ไม่มี Portion ในไฟล์ ใช้สัดส่วนตามจำนวนวัน</footer>
  </main>;
}
