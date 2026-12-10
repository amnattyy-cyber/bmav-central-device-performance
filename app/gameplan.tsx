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

export default function Gameplan() {
  const { meta, shops, brands, days } = data;
  const brandKeys = Object.keys(brands);
  const [brand, setBrand] = useState(brandKeys[0]);
  const [shop, setShop] = useState("all");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const panel = useRef<HTMLElement>(null);

  const planDays = rangeDays(meta.from, meta.to);
  const hasPlanData = planDays.some((d) => days[d]);
  const loaded = Object.keys(days).sort();
  // ยังไม่มีข้อมูลในช่วง gameplan: แสดงวันล่าสุดเป็นตัวอย่าง (ไม่นับ voucher)
  const preview = !hasPlanData && loaded.length ? loaded[loaded.length - 1] : null;
  // แสดงเฉพาะวันที่มีข้อมูลแล้ว (ซ่อนวันที่ยังไม่ถึง)
  const cols = preview ? [preview] : planDays.filter((d) => days[d]);

  const people = useMemo(() => {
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
      const hits = cols.filter((d) => (p.byDay[d] ?? 0) >= meta.min).length;
      return { ...p, total, hits, voucher: preview ? 0 : hits * meta.amt };
    }).sort((a, b) => b.hits - a.hits || b.total - a.total || a.name.localeCompare(b.name, "th"));
  }, [brand, cols.join(), preview]);

  const shown = shop === "all" ? people : people.filter((p) => p.shop === shop);
  const units = shown.reduce((a, p) => a + p.total, 0);
  const winners = shown.filter((p) => p.hits > 0);
  const vouchers = shown.reduce((a, p) => a + p.hits, 0);

  const sms = useMemo(() => {
    const lines = [`🎟 ${meta.area} · ${brands[brand]} Gameplan`, `ขาย ≥${meta.min} เครื่อง/วัน รับ Voucher ${meta.amt} บาท`];
    for (const d of cols) {
      if (!days[d]) continue;
      const list = (days[d].brands[brand] ?? []).filter((r) => r.qty >= meta.min && (shop === "all" || r.shop === shop));
      lines.push("", `📅 ${dLabel(d)}${preview ? " (ตัวอย่าง ก่อนเริ่ม)" : ""} · ${list.length} คน`);
      list.forEach((r, i) => lines.push(`${i + 1}. ${r.name} (${shops[r.shop] ?? r.shop}) ${r.qty} เครื่อง`));
      if (!list.length) lines.push("- ยังไม่มีผู้ได้รับ voucher");
    }
    if (!preview) lines.push("", `รวม ${vouchers} ใบ = ${num(vouchers * meta.amt)} บาท`);
    return lines.join("\n");
  }, [brand, shop, cols.join(), preview, vouchers]);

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
        a.download = `Gameplan ${brand} BMA V ${cols[cols.length - 1]}.png`;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } finally { setSaving(false); }
  };

  const shopList = Object.entries(shops).filter(([code]) => people.some((p) => p.shop === code));

  return <main className="gp-page">
    <section ref={panel} className="gp-panel">
      <header className="gp-head">
        <div>
          <p className="gp-kicker">{meta.area} · Gameplan รายพนักงาน</p>
          <h1>{brands[brand]} · {dLabel(meta.from)}–{dLabel(meta.to)}</h1>
          <p className="gp-sub">ขายได้ ≥{meta.min} เครื่องในวันเดียว รับ Voucher {meta.amt} บาท (นับแยกแต่ละวัน) · ข้อมูลถึง {loaded.length ? `${dLabel(loaded[loaded.length - 1])} ${days[loaded[loaded.length - 1]].lastBill.slice(11, 16)} น.` : "-"}</p>
        </div>
        <div className="gp-actions" data-no-capture>
          <button type="button" onClick={capture} disabled={saving}>{saving ? "กำลังบันทึก…" : "📸 บันทึกภาพ"}</button>
        </div>
      </header>

      <div className="gp-tabs" data-no-capture>
        {brandKeys.map((b) => <button key={b} type="button" aria-pressed={b === brand} onClick={() => setBrand(b)}>{brands[b]}</button>)}
        <label><span>สาขา</span><select value={shop} onChange={(e) => setShop(e.target.value)}>
          <option value="all">ทุกสาขา BMA V</option>
          {shopList.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select></label>
      </div>

      {preview && <p className="gp-note">ยังไม่มีข้อมูลวันที่ {dLabel(meta.from)}–{dLabel(meta.to)} · แสดงข้อมูล {dLabel(preview)} เป็นตัวอย่าง (ก่อนเริ่ม gameplan ไม่นับ voucher)</p>}

      <div className="gp-cards">
        <div><span>ยอดขาย {brands[brand]}</span><b>{num(units)}</b><small>เครื่อง</small></div>
        <div><span>พนักงานที่ขายได้</span><b>{num(shown.length)}</b><small>คน</small></div>
        <div><span>{preview ? "ถึงเกณฑ์ (ตัวอย่าง)" : "ได้ Voucher"}</span><b>{num(winners.length)}</b><small>คน · {num(vouchers)} ใบ</small></div>
        <div><span>มูลค่า Voucher</span><b>{preview ? "–" : num(vouchers * meta.amt)}</b><small>บาท</small></div>
      </div>

      <table className="gp-table">
        <thead><tr>
          <th>#</th><th>พนักงาน</th><th>สาขา</th>
          {cols.map((d) => <th key={d} className="num">{dLabel(d)}{!days[d] && <small>รอข้อมูล</small>}</th>)}
          <th className="num">รวม</th><th className="num">🎟 วัน</th><th className="num">Voucher (บาท)</th>
        </tr></thead>
        <tbody>
          {shown.map((p, i) => <tr key={p.key} className={p.hits ? "gp-win" : ""}>
            <td>{i + 1}</td><td>{p.name}</td><td>{shops[p.shop] ?? p.shop}</td>
            {cols.map((d) => { const q = p.byDay[d] ?? 0; return <td key={d} className={`num${q >= meta.min ? " gp-hit" : ""}`}>{days[d] ? (q ? <>{q}{q >= meta.min && " 🎟"}</> : "·") : ""}</td>; })}
            <td className="num"><b>{p.total}</b></td><td className="num">{p.hits || "·"}</td><td className="num"><b>{preview ? "–" : p.voucher ? num(p.voucher) : "·"}</b></td>
          </tr>)}
          {!shown.length && <tr><td colSpan={cols.length + 6} className="gp-empty">ยังไม่มียอดขาย {brands[brand]}</td></tr>}
        </tbody>
      </table>
    </section>

    <section className="gp-sms" data-no-capture>
      <div className="gp-sms-head"><h2>ข้อความแจ้งน้อง ๆ</h2><button type="button" onClick={copy}>{copied ? "คัดลอกแล้ว ✓" : "📋 คัดลอกข้อความ"}</button></div>
      <pre>{sms}</pre>
    </section>
  </main>;
}
