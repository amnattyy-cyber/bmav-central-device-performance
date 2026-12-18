"use client";

import { useMemo, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import raw from "./gameplan-data.json";

type Row = { key: string; name: string; shop: string; qty: number };
type Day = { brands: Record<string, Row[]>; lastBill: string; updated: string };
type Data = {
  meta: { area: string; from: string; to: string; min: number; amt: number; title: string; updated: string };
  shops: Record<string, string>;
  brands: Record<string, string>;
  days: Record<string, Day>;
};
type Person = { key: string; name: string; shop: string; byDay: Record<string, number>; total: number; hits: number; voucher: number };
const data = raw as unknown as Data;
const TH_MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const dLabel = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${TH_MON[m - 1]}`; };
const num = (v: number) => new Intl.NumberFormat("th-TH").format(v);

function rangeDays(from: string, to: string) {
  const out: string[] = [];
  const cur = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cur <= end) { out.push(cur.toISOString().slice(0, 10)); cur.setUTCDate(cur.getUTCDate() + 1); }
  return out;
}

function buildPeople(brand: string, cols: string[], preview: boolean, shop: string): Person[] {
  const { meta, days } = data;
  const map = new Map<string, { key: string; name: string; shop: string; byDay: Record<string, number> }>();
  for (const d of cols) {
    for (const r of days[d]?.brands[brand] ?? []) {
      const p = map.get(r.key) ?? { key: r.key, name: r.name, shop: r.shop, byDay: {} };
      p.byDay[d] = (p.byDay[d] ?? 0) + r.qty;
      map.set(r.key, p);
    }
  }
  return [...map.values()].map((p) => {
    const total = Object.values(p.byDay).reduce((a, b) => a + b, 0);
    // ทุก ๆ 2 เครื่องในวันเดียว = 1 ใบ (เช่น 4 เครื่อง = 2 ใบ = 200 บาท)
    const hits = cols.reduce((a, d) => a + Math.floor((p.byDay[d] ?? 0) / meta.min), 0);
    return { ...p, total, hits, voucher: preview ? 0 : hits * meta.amt };
  }).filter((p) => shop === "all" || p.shop === shop)
    .sort((a, b) => b.hits - a.hits || b.total - a.total || a.name.localeCompare(b.name, "th"));
}

function BrandBlock({ brand, cols, preview, people }: { brand: string; cols: string[]; preview: boolean; people: Person[] }) {
  const { meta, shops, brands, days } = data;
  const units = people.reduce((a, p) => a + p.total, 0);
  const winners = people.filter((p) => p.hits > 0).length;
  const vouchers = people.reduce((a, p) => a + p.hits, 0);
  return <section className="gp-brand">
    <h2 className={`gp-brand-title gp-${brand.toLowerCase()}`}>{brands[brand]}</h2>
    <div className="gp-cards">
      <div><span>ยอดขาย</span><b>{num(units)}</b><small>เครื่อง</small></div>
      <div><span>พนักงานที่ขายได้</span><b>{num(people.length)}</b><small>คน</small></div>
      <div><span>{preview ? "ถึงเกณฑ์ (ตัวอย่าง)" : "ได้ Voucher"}</span><b>{num(winners)}</b><small>คน · {num(vouchers)} ใบ</small></div>
      <div><span>มูลค่า Voucher</span><b>{preview ? "–" : num(vouchers * meta.amt)}</b><small>บาท</small></div>
    </div>
    <table className="gp-table">
      <thead><tr>
        <th>#</th><th>พนักงาน</th><th>สาขา</th>
        {cols.map((d) => <th key={d} className="num">{dLabel(d)}</th>)}
        <th className="num">รวม</th><th className="num">🎟 ใบ</th><th className="num">Voucher (บาท)</th>
      </tr></thead>
      <tbody>
        {people.map((p, i) => <tr key={p.key} className={p.hits ? "gp-win" : ""}>
          <td>{i + 1}</td><td>{p.name}</td><td>{shops[p.shop] ?? p.shop}</td>
          {cols.map((d) => { const q = p.byDay[d] ?? 0; return <td key={d} className={`num${q >= meta.min ? " gp-hit" : ""}`}>{days[d] ? (q ? <>{q}{q >= meta.min && ` 🎟${Math.floor(q / meta.min) > 1 ? `×${Math.floor(q / meta.min)}` : ""}`}</> : "·") : ""}</td>; })}
          <td className="num"><b>{p.total}</b></td><td className="num">{p.hits || "·"}</td><td className="num"><b>{preview ? "–" : p.voucher ? num(p.voucher) : "·"}</b></td>
        </tr>)}
        {!people.length && <tr><td colSpan={cols.length + 6} className="gp-empty">ยังไม่มียอดขาย {brands[brand]}</td></tr>}
      </tbody>
    </table>
  </section>;
}

function TodayBlock({ day, shop, preview }: { day: string; shop: string; preview: boolean }) {
  const { meta, shops, brands, days } = data;
  const brandKeys = Object.keys(brands);
  const map = new Map<string, { key: string; name: string; shop: string; q: Record<string, number> }>();
  for (const b of brandKeys) {
    for (const r of days[day]?.brands[b] ?? []) {
      if (shop !== "all" && r.shop !== shop) continue;
      const p = map.get(r.key) ?? { key: r.key, name: r.name, shop: r.shop, q: {} };
      p.q[b] = (p.q[b] ?? 0) + r.qty;
      map.set(r.key, p);
    }
  }
  const rows = [...map.values()].map((p) => {
    const v = brandKeys.reduce((a, b) => a + Math.floor((p.q[b] ?? 0) / meta.min), 0);
    const t = brandKeys.reduce((a, b) => a + (p.q[b] ?? 0), 0);
    return { ...p, v, t };
  }).sort((a, b) => b.v - a.v || b.t - a.t || a.name.localeCompare(b.name, "th"));
  const sum = (b: string) => rows.reduce((a, r) => a + (r.q[b] ?? 0), 0);
  const vt = rows.reduce((a, r) => a + r.v, 0);
  return <section className="gp-brand">
    <h2 className="gp-brand-title gp-today">วันนี้ · {dLabel(day)} <small>ข้อมูลถึง {days[day].lastBill.slice(11, 16)} น.</small></h2>
    <table className="gp-table">
      <thead><tr><th>#</th><th>พนักงาน</th><th>สาขา</th>
        {brandKeys.map((b) => <th key={b} className="num">{brands[b]}</th>)}
        <th className="num">รวม</th><th className="num">🎟 ใบ</th><th className="num">Voucher (บาท)</th></tr></thead>
      <tbody>
        {rows.map((r, i) => <tr key={r.key} className={r.v ? "gp-win" : ""}>
          <td>{i + 1}</td><td>{r.name}</td><td>{shops[r.shop] ?? r.shop}</td>
          {brandKeys.map((b) => { const q = r.q[b] ?? 0; return <td key={b} className={`num${q >= meta.min ? " gp-hit" : ""}`}>{q || "·"}</td>; })}
          <td className="num"><b>{r.t}</b></td><td className="num">{r.v || "·"}</td><td className="num"><b>{preview ? "–" : r.v ? num(r.v * meta.amt) : "·"}</b></td>
        </tr>)}
        {!rows.length && <tr><td colSpan={brandKeys.length + 6} className="gp-empty">วันนี้ยังไม่มียอดขาย</td></tr>}
        {rows.length > 0 && <tr className="gp-total"><td colSpan={3}>รวมวันนี้ · {rows.length} คน</td>
          {brandKeys.map((b) => <td key={b} className="num">{sum(b)}</td>)}
          <td className="num">{rows.reduce((a, r) => a + r.t, 0)}</td><td className="num">{vt}</td><td className="num">{preview ? "–" : num(vt * meta.amt)}</td></tr>}
      </tbody>
    </table>
  </section>;
}

function SummaryBlock({ cols, shop, preview }: { cols: string[]; shop: string; preview: boolean }) {
  const { meta, brands, days } = data;
  const brandKeys = Object.keys(brands);
  const lines: { d: string; b: string; units: number; sold: number; win: number; v: number }[] = [];
  for (const d of cols) for (const b of brandKeys) {
    const rows = (days[d]?.brands[b] ?? []).filter((r) => shop === "all" || r.shop === shop);
    lines.push({ d, b, units: rows.reduce((a, r) => a + r.qty, 0), sold: rows.length,
      win: rows.filter((r) => r.qty >= meta.min).length, v: rows.reduce((a, r) => a + Math.floor(r.qty / meta.min), 0) });
  }
  const tot = (b?: string) => lines.filter((l) => !b || l.b === b).reduce((a, l) => ({ units: a.units + l.units, v: a.v + l.v }), { units: 0, v: 0 });
  return <section className="gp-brand">
    <h2 className="gp-brand-title gp-sum">สรุป Gameplan {dLabel(meta.from)}–{dLabel(meta.to)}</h2>
    <table className="gp-table">
      <thead><tr><th>วันที่</th><th>รุ่น</th><th className="num">ยอดขาย (เครื่อง)</th><th className="num">พนักงานที่ขายได้</th><th className="num">ถึงเกณฑ์ (คน)</th><th className="num">🎟 ใบ</th><th className="num">Voucher (บาท)</th></tr></thead>
      <tbody>
        {lines.map((l, i) => <tr key={`${l.d}${l.b}`} className={l.v ? "gp-win" : ""}>
          <td>{i % brandKeys.length === 0 ? dLabel(l.d) : ""}</td><td>{brands[l.b]}</td>
          <td className="num">{l.units}</td><td className="num">{l.sold}</td><td className="num">{l.win || "·"}</td><td className="num">{l.v || "·"}</td><td className="num"><b>{preview ? "–" : l.v ? num(l.v * meta.amt) : "·"}</b></td>
        </tr>)}
        {brandKeys.map((b) => { const t = tot(b); return <tr key={b} className="gp-total"><td>รวม</td><td>{brands[b]}</td><td className="num">{t.units}</td><td></td><td></td><td className="num">{t.v}</td><td className="num">{preview ? "–" : num(t.v * meta.amt)}</td></tr>; })}
        <tr className="gp-total gp-grand"><td colSpan={2}>รวมทั้งหมด</td><td className="num">{tot().units}</td><td></td><td></td><td className="num">{tot().v}</td><td className="num">{preview ? "–" : num(tot().v * meta.amt)}</td></tr>
      </tbody>
    </table>
  </section>;
}

export default function Gameplan() {
  const { meta, shops, brands, days } = data;
  const brandKeys = Object.keys(brands);
  const [shop, setShop] = useState("all");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const panel = useRef<HTMLElement>(null);

  const planDays = rangeDays(meta.from, meta.to);
  const loaded = Object.keys(days).sort();
  const hasPlanData = planDays.some((d) => days[d]);
  // ยังไม่มีข้อมูลในช่วง gameplan: แสดงวันล่าสุดเป็นตัวอย่าง (ไม่นับ voucher)
  const preview = !hasPlanData && loaded.length ? loaded[loaded.length - 1] : null;
  // แสดงเฉพาะวันที่มีข้อมูลแล้ว (ซ่อนวันที่ยังไม่ถึง)
  const cols = preview ? [preview] : planDays.filter((d) => days[d]);

  const byBrand = useMemo(() => Object.fromEntries(brandKeys.map((b) => [b, buildPeople(b, cols, !!preview, shop)])) as Record<string, Person[]>, [cols.join(), preview, shop]);
  const allPeople = useMemo(() => brandKeys.flatMap((b) => buildPeople(b, cols, !!preview, "all")), [cols.join(), preview]);
  const shopList = Object.entries(shops).filter(([code]) => allPeople.some((p) => p.shop === code));

  const [smsDay, setSmsDay] = useState("latest");
  const smsDays = smsDay === "all" ? cols : [smsDay === "latest" || !cols.includes(smsDay) ? cols[cols.length - 1] : smsDay].filter(Boolean);
  const sms = useMemo(() => {
    const one = smsDays.length === 1;
    const lines = [`🎟 ${meta.area} · ${meta.title.split(" · ")[0]}${one ? ` · สรุปวันที่ ${dLabel(smsDays[0])}` : ""}`,
      `ขายทุก ${meta.min} เครื่อง/วัน รับ Voucher ${meta.amt} บาท (แยกแต่ละรุ่น)`];
    if (one && days[smsDays[0]]) lines.push(`ข้อมูลถึง ${days[smsDays[0]].lastBill.slice(11, 16)} น.${preview ? " (ตัวอย่าง ก่อนเริ่ม)" : ""}`);
    let grand = 0;
    for (const b of brandKeys) {
      let v = 0;
      lines.push("", `📱 ${brands[b]}`);
      for (const d of smsDays) {
        const rows = (days[d]?.brands[b] ?? []).filter((r) => shop === "all" || r.shop === shop);
        const list = rows.filter((r) => r.qty >= meta.min);
        const units = rows.reduce((a, r) => a + r.qty, 0);
        lines.push(`${one ? "" : `📅 ${dLabel(d)} · `}ขาย ${units} เครื่อง · ${rows.length} คน · ได้ Voucher ${list.length} คน`);
        list.forEach((r, i) => lines.push(`${i + 1}. ${r.name} (${shops[r.shop] ?? r.shop}) ${r.qty} เครื่อง = ${Math.floor(r.qty / meta.min)} ใบ`));
        v += list.reduce((a, r) => a + Math.floor(r.qty / meta.min), 0);
      }
      grand += v;
      if (!preview) lines.push(`รวม ${v} ใบ = ${num(v * meta.amt)} บาท`);
    }
    if (!preview) lines.push("", `รวม${one ? `วันที่ ${dLabel(smsDays[0])}` : "ทั้งรอบ"} ${grand} ใบ = ${num(grand * meta.amt)} บาท`);
    return lines.join("\n");
  }, [smsDays.join(), preview, shop]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(sms); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };
  const capture = async () => {
    const node = panel.current;
    if (!node) return;
    setSaving(true);
    try {
      await document.fonts.ready;
      const height = node.scrollHeight;
      const blob = await toBlob(node, {
        width: 1200, height, pixelRatio: Math.max(1.5, Math.min(3, 16000 / height)), backgroundColor: "#ffffff",
        style: { margin: "0" }, filter: (el) => !(el instanceof HTMLElement && el.dataset.noCapture !== undefined),
      });
      if (blob) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `Gameplan Device BMA V ${cols[cols.length - 1] ?? ""}.png`;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } finally { setSaving(false); }
  };

  const last = loaded[loaded.length - 1];
  return <main className="gp-page">
    <section ref={panel} className="gp-panel">
      <header className="gp-head">
        <div>
          <p className="gp-kicker">{meta.area} · {meta.title.split(" · ")[0]}</p>
          <h1>{brandKeys.map((b) => brands[b]).join(" · ")}</h1>
          <p className="gp-sub">{dLabel(meta.from)}–{dLabel(meta.to)} · ขายทุก {meta.min} เครื่องในวันเดียว รับ Voucher {meta.amt} บาท (เช่น 4 เครื่อง = 200 บาท · นับแยกแต่ละรุ่น แต่ละวัน) · ข้อมูลถึง {last ? `${dLabel(last)} ${days[last].lastBill.slice(11, 16)} น.` : "-"}</p>
        </div>
        <div className="gp-actions" data-no-capture>
          <label><span>สาขา</span><select value={shop} onChange={(e) => setShop(e.target.value)}>
            <option value="all">ทุกสาขา BMA V</option>
            {shopList.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select></label>
          <button type="button" onClick={capture} disabled={saving}>{saving ? "กำลังบันทึก…" : "📸 บันทึกภาพ"}</button>
        </div>
      </header>

      {preview && <p className="gp-note">ยังไม่มีข้อมูลวันที่ {dLabel(meta.from)}–{dLabel(meta.to)} · แสดงข้อมูล {dLabel(preview)} เป็นตัวอย่าง (ก่อนเริ่ม gameplan ไม่นับ voucher)</p>}

      {cols.length > 0 && <TodayBlock day={cols[cols.length - 1]} shop={shop} preview={!!preview} />}
      {cols.length > 0 && <SummaryBlock cols={cols} shop={shop} preview={!!preview} />}
      <h2 className="gp-section">รายละเอียดสะสมรายพนักงาน แยกรุ่น</h2>
      {brandKeys.map((b) => <BrandBlock key={b} brand={b} cols={cols} preview={!!preview} people={byBrand[b]} />)}
    </section>

    <section className="gp-sms" data-no-capture>
      <div className="gp-sms-head"><h2>ข้อความแจ้งน้อง ๆ</h2><label className="gp-sms-day"><span>สรุปของ</span><select value={smsDay} onChange={(e) => setSmsDay(e.target.value)}>
        <option value="latest">วันล่าสุด ({cols.length ? dLabel(cols[cols.length - 1]) : "-"})</option>
        {cols.slice(0, -1).reverse().map((d) => <option key={d} value={d}>{dLabel(d)}</option>)}
        {cols.length > 1 && <option value="all">ทั้งรอบ {dLabel(meta.from)}–{dLabel(meta.to)}</option>}
      </select></label><button type="button" onClick={copy}>{copied ? "คัดลอกแล้ว ✓" : "📋 คัดลอกข้อความ"}</button></div>
      <pre>{sms}</pre>
    </section>
  </main>;
}
