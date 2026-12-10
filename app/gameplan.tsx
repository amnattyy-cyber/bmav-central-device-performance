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

  const sms = useMemo(() => {
    const lines = [`🎟 ${meta.area} · Device Gameplan`, `ขายทุก ${meta.min} เครื่อง/วัน รับ Voucher ${meta.amt} บาท (แยกแต่ละรุ่น)`];
    let grand = 0;
    for (const b of brandKeys) {
      lines.push("", `📱 ${brands[b]}`);
      for (const d of cols) {
        const list = (days[d]?.brands[b] ?? []).filter((r) => r.qty >= meta.min && (shop === "all" || r.shop === shop));
        lines.push(`📅 ${dLabel(d)}${preview ? " (ตัวอย่าง ก่อนเริ่ม)" : ""} · ${list.length} คน`);
        list.forEach((r, i) => lines.push(`${i + 1}. ${r.name} (${shops[r.shop] ?? r.shop}) ${r.qty} เครื่อง = ${Math.floor(r.qty / meta.min)} ใบ`));
        if (!list.length) lines.push("- ยังไม่มีผู้ได้รับ voucher");
      }
      const v = byBrand[b].reduce((a, p) => a + p.hits, 0);
      grand += v;
      if (!preview) lines.push(`รวม ${brands[b]} ${v} ใบ = ${num(v * meta.amt)} บาท`);
    }
    if (!preview) lines.push("", `รวมทั้งหมด ${grand} ใบ = ${num(grand * meta.amt)} บาท`);
    return lines.join("\n");
  }, [byBrand, cols.join(), preview, shop]);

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
          <p className="gp-kicker">{meta.area} · Gameplan รายพนักงาน</p>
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

      {brandKeys.map((b) => <BrandBlock key={b} brand={b} cols={cols} preview={!!preview} people={byBrand[b]} />)}
    </section>

    <section className="gp-sms" data-no-capture>
      <div className="gp-sms-head"><h2>ข้อความแจ้งน้อง ๆ</h2><button type="button" onClick={copy}>{copied ? "คัดลอกแล้ว ✓" : "📋 คัดลอกข้อความ"}</button></div>
      <pre>{sms}</pre>
    </section>
  </main>;
}
