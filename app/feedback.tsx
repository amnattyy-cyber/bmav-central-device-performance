"use client";

// หน้า Feedback Postpaid / Feedback TOL สำหรับนำเสนอผู้บริหาร: ยอดร้าน 1–13 ธ.ค. 2026 (ภาพนิ่ง ไม่เปลี่ยนตามข้อมูลรายวัน)
import shopJson from "./overview-shop.json";
import type { ShopData } from "./overview-data";
import tolJson from "./tol-data.json";

type TolRow = { name: string; tc: number; tr?: number; po: number; pn: number; co: number[]; ro: number[] };
const tolData = tolJson as unknown as Record<string, { asOf: string; days: number; connectDay: number; registerDay: number; shops: TolRow[] }>;

type Kind = "POST" | "TOL";
const shopData = shopJson as unknown as ShopData;
const DAYS = 13; // ยอดวันที่ 1–13 ธ.ค.
const fmt = (n: number) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
const fmt1 = (n: number) => new Intl.NumberFormat("th-TH", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const short = (s: string) => s.replace(/^True Shop (Station |at )?/, "").replace(/^Kiosk /, "");

// No Sales รายคนต่อร้าน (คนที่มีเป้า) จาก PDT By Indy ณ 7 ธ.ค. 2026: [ยังไม่มียอด, คนที่มีเป้า]
const NO_SALES: Record<Kind, Record<string, [number, number]>> = {
  POST: {
    "True Shop Supreme Complex (D)": [0, 3], "True Shop Central Festival East Ville": [1, 16], "True Shop Central Rama 3": [0, 14],
    "True Shop Central Rama 9": [1, 7], "True Shop Central Rama 9 4Fl.": [2, 17], "True Shop Central World 4Fl.": [1, 22],
    "True Shop Emquartier": [0, 14], "True Shop Fortune Town 1Fl.": [0, 4], "Kiosk Lotus's Ramindra": [1, 2],
    "True Shop Mahboon Krong 4Fl.": [0, 5], "True Shop Makro Sri Ayutthaya": [1, 3], "True Shop Silom Complex": [0, 7],
    "True Shop Station Lotus's Rama 4": [0, 2], "True Shop Terminal 21": [1, 7], "True Shop at Chamchuri Square 1": [1, 5],
  },
  TOL: {
    "True Shop Supreme Complex (D)": [3, 3], "True Shop Central Festival East Ville": [4, 14], "True Shop Central Rama 3": [6, 12],
    "True Shop Central Rama 9": [3, 7], "True Shop Central Rama 9 4Fl.": [6, 15], "True Shop Central World 4Fl.": [13, 20],
    "True Shop Emquartier": [3, 13], "True Shop Fortune Town 1Fl.": [3, 4], "Kiosk Lotus's Ramindra": [2, 2],
    "True Shop Mahboon Krong 4Fl.": [2, 5], "True Shop Makro Sri Ayutthaya": [3, 3], "True Shop Silom Complex": [4, 7],
    "True Shop Station Lotus's Rama 4": [2, 2], "True Shop Terminal 21": [2, 7], "True Shop at Chamchuri Square 1": [4, 5],
  },
};

// เบอร์มงคล (Lucky Number FLAG = Y) รายคน BMA V จาก Lucky_Number_by_Employee_1-6_Dec_2026.xlsx · ยอด 1–6 ธ.ค. 2026
// KPI: Matching / Non Matching 8 Sub ต่อคน, COCO / Hall 5 Sub ต่อคน · [สาขา, คน, เป้า, ยอดจริง, No Sales]
const MONGKOL = {
  asOf: "1–6 ธ.ค. 2026",
  area: { n: 131, tg: 946, act: 153, zero: 63 },
  all15: { n: 1539, tg: 10662, act: 1979, zero: 575 },
  rank: "อันดับ 10 จาก 15 Area (Sub/คน) · สัดส่วน No Sales สูงเป็นอันดับ 3",
  daily: [29, 33, 21, 16, 19, 35],
  shops: [
    ["Central Festival East Ville", 17, 136, 8, 11], ["Central World 4Fl.", 22, 176, 30, 9], ["Central Rama 3", 15, 120, 17, 5],
    ["Central Rama 9 4Fl.", 15, 120, 25, 5], ["Central Rama 9", 7, 56, 3, 5], ["Silom Complex", 8, 40, 5, 4], ["Emquartier", 14, 112, 38, 3],
    ["Chamchuri Square 1", 5, 25, 2, 3], ["Fortune Town 1Fl.", 4, 20, 1, 3], ["Makro Sri Ayutthaya", 3, 15, 0, 3], ["Supreme Complex (D)", 3, 15, 0, 3],
    ["Terminal 21", 7, 56, 19, 2], ["Mahboon Krong 4Fl.", 5, 25, 4, 2], ["Lotus's Rama 4", 2, 10, 0, 2], ["U Chu Liang Building", 2, 10, 0, 2],
    ["Lotus's Ramindra", 2, 10, 1, 1],
  ] as [string, number, number, number, number][],
  types: [["RR_Multi", 64, 437, 42, 40], ["Ret_chpn_1", 37, 281, 40, 17], ["RR_ITF", 21, 156, 48, 5], ["RR_ITF_Apple", 9, 72, 23, 1]] as [string, number, number, number, number][],
};

type PdtRow = { type: string; people: number; target: number; pdt: number; ach: number; noSales: number; low: number };
type Content = {
  title: string; unit: string; unitLong: string; rank: { area: string; areaAvg: string; second: string; third: string; kpi: string; overall: string };
  pdtNote: string; pdt: PdtRow[]; pdtRank: string; push: string[]; extra?: { title: string; text: string };
  causes: { title: string; points: string[] }[]; evidence: string;
  plan: [string, string, string, string][]; follow: [string, string, string, string][];
};

// PDT By Indy ณ 7 ธ.ค. 2026 (เป้ารายคน Individual Target ธ.ค.)
const CONTENT: Record<Kind, Content> = {
  POST: {
    title: "Postpaid (เบอร์รายเดือน)", unit: "บาท", unitLong: "Revenue (Net Amount, บาท)",
    rank: { area: "67.0%", areaAvg: "78.0%", second: "UPC – Upper North 68.1%", third: "UPC – Upper Northeast 68.6%", kpi: "%RR Achieve", overall: "อันดับรวม 14 / 15 (Postpaid · Device · GIA · TOL)" },
    pdtNote: "PDT = Revenue Run Rate ต่อคน (บาท/คน/เดือน) · %ACH = Run Rate ÷ เป้ารายคน",
    pdt: [
      { type: "RR_Multi", people: 61, target: 22377, pdt: 8836, ach: 0.395, noSales: 7, low: 36 },
      { type: "RR_ITF", people: 21, target: 38667, pdt: 21367, ach: 0.553, noSales: 0, low: 9 },
      { type: "RR_ITF_Apple", people: 9, target: 45000, pdt: 27036, ach: 0.601, noSales: 0, low: 3 },
      { type: "Ret_chpn_1", people: 37, target: 15596, pdt: 11759, ach: 0.754, noSales: 2, low: 17 },
      { type: "BMA V รวม", people: 128, target: 24680, pdt: 13017, ach: 0.527, noSales: 9, low: 65 },
      { type: "เฉลี่ย 15 Area", people: 1596, target: 20770, pdt: 16101, ach: 0.775, noSales: 203, low: 410 },
    ],
    pdtRank: "PDT Revenue 13,017 บาท/คน อันดับ 12 จาก 15 Area · กลุ่ม RR_Multi ฉุดหลัก",
    push: ["RR_Multi 61 คน PDT 8,836 → 13,000 บาท/คน ภายใน 22 ธ.ค.", "No Sales 9 คน → 0 คน ภายใน 12 ธ.ค.", "ต่ำกว่า 50% ของเป้า 65 คน → ไม่เกิน 40 คน ภายใน 22 ธ.ค."],
    causes: [
      { title: "1 · ลูกค้าและหน้าร้านไม่เอื้อต่อการขาย", points: [
        "ย่านออฟฟิศ ลูกค้าหยุดเสาร์–อาทิตย์ ยอดวันหยุด (5–6 ธ.ค.) เฉลี่ย 50,492 บาท/วัน เทียบ 54,774 บาท/วันในวันทำงาน",
        "กลุ่มผู้สูงอายุและผู้ใช้ซิมรายปีมาก"] },
    ],
    evidence: "RR_Multi ทำได้ 39.5% ของเป้ารายคน และ 7 สาขาต่ำกว่า 50% ส่วนใหญ่เป็นสาขาย่านออฟฟิศ",
    plan: [
      ["9 ธ.ค. → ทุกวัน", "Telesales ฐานลูกค้าเดิม: โปร 499–599, เบอร์มงคล, แพ็กหนีน้ำ", "RM / ทีมขายหน้าร้าน", "สายโทร/คน/วัน · Revenue ที่ปิดได้"],
      ["9 ธ.ค. → ทุกสิ้นวัน", "ติดตาม CFR Indy รายคนทุกสิ้นวัน", "RM", "No Sales 9 → 0 คน ภายใน 12 ธ.ค."],
      ["9–13 ธ.ค.", "เบอร์มงคล: เสนอเบอร์มงคลกับลูกค้า Postpaid ทุกราย · เร่ง 4 สาขาที่ยังไม่มียอด (Makro Sri Ayutthaya, Supreme Complex, Lotus’s Rama 4, U Chu Liang), Central Festival East Ville (No Sales 11 จาก 17) และ RR_Multi 40 คนให้ได้ยอดแรก", "RM / ทีมขายหน้าร้าน", "No Sales เบอร์มงคล 63 → ≤45 (15 ธ.ค.) → ≤30 (22 ธ.ค.)"],
      ["9–22 ธ.ค.", "หัวหน้างานประกบกลุ่ม Bottom และ Multi-skill", "RM", "PDT RR_Multi 8,836 → 13,000 บาท/คน"],
      ["10 ธ.ค. → ทุกวัน", "ลูกค้า Dtac รายเดือนเดิมที่เปลี่ยนโปรยาก: เสนอ Device Bundle รุ่นเริ่มต้น ร่วมกับ PC ในร้าน (เช่น Samsung)", "RM / ทีมขายหน้าร้าน", "ยอด Device Bundle ต่อวัน"],
    ],
    follow: [["%RR Revenue", "69.9%", "80%", "90%"], ["No Sales (คน)", "9", "0", "0"], ["PDT RR_Multi (บาท/คน)", "8,836", "11,000", "13,000"], ["เบอร์มงคล No Sales (คน)", "63 (1–6 ธ.ค.)", "≤45", "≤30"]],
  },
  TOL: {
    title: "TrueOnline (TOL)", unit: "Link", unitLong: "Qty (Link)",
    rank: { area: "75.4%", areaAvg: "90.5%", second: "UPC – Upper North 78.7%", third: "BMA II – South West 81.7%", kpi: "%Ach QTY", overall: "อันดับรวม 14 / 15 (Postpaid · Device · GIA · TOL)" },
    pdtNote: "PDT = Run Rate ต่อคน (Link/คน/เดือน) · %ACH = Run Rate ÷ เป้ารายคน",
    pdt: [
      { type: "RR_Multi", people: 61, target: 6.9, pdt: 2.4, ach: 0.348, noSales: 37, low: 0 },
      { type: "RR_ITF", people: 21, target: 9.0, pdt: 4.2, ach: 0.469, noSales: 9, low: 6 },
      { type: "Ret_chpn_1", people: 37, target: 6.8, pdt: 4.3, ach: 0.630, noSales: 14, low: 0 },
      { type: "BMA V รวม", people: 119, target: 7.2, pdt: 3.3, ach: 0.457, noSales: 60, low: 6 },
      { type: "เฉลี่ย 15 Area", people: 1554, target: 6.5, pdt: 5.1, ach: 0.778, noSales: 603, low: 50 },
    ],
    pdtRank: "ครึ่งหนึ่งของทีมยังไม่มียอด TOL · PDT 3.3 Link/คน อันดับ 15 จาก 15 Area",
    push: ["No Sales 60 คน → ไม่เกิน 40 คน ภายใน 15 ธ.ค. และไม่เกิน 25 คน ภายใน 22 ธ.ค.", "PDT 3.3 → 5.1 Link/คน (เท่าค่าเฉลี่ยประเทศ) ภายใน 22 ธ.ค.", "RR_Multi 37 คนที่ยังไม่มียอด ต้องได้ยอดแรกก่อน"],
    causes: [
      { title: "1 · โครงข่ายพื้นที่: ติดตั้งไม่ได้ ลูกค้าย้ายไปคู่แข่ง", points: [
        "คู่สายเต็ม (Port Full) ในบางโซน เช่น สุขุมวิท, พระราม 4",
        "อาคารระบบสายเคเบิล (91) เสียซ้ำทุก 3–5 วัน และอาคารที่ปิดระบบรอนำสายลงดิน / รอ On-service Fiber ทำให้ลูกค้าเดิมและใหม่ใช้งานไม่ได้ ย้ายไปคู่แข่งทันที",
        "ฐานลูกค้าเดิมส่วนใหญ่โปรไฟล์เต็มเพดาน ทำ Upsell ต่อได้ยาก"] },
      { title: "2 · ข้อมูลหน้าร้านและทักษะพนักงาน", points: [
        "หน้าร้านไม่มี Dashboard แจ้งสถานะอาคารที่ปิดปรับปรุงล่วงหน้า รับเคสที่ติดตั้งไม่ได้แล้วต้องเสียเวลายกเลิก และข้อมูลใน Power BI ไม่อัปเดต",
        "ยังหาและตรวจสอบคู่สายหน้าร้านไม่แม่น"] },
    ],
    evidence: "No Sales 60 จาก 119 คน · ยอดวันหยุดเหลือครึ่งเดียว (8 จาก 16 Link/วัน)",
    plan: [
      ["9 ธ.ค. → ทุกวัน", "Telesales ฐานลูกค้าเดิม เสนอโปรใหม่ 579 (เน็ต+กล่องทีวี) และส่งลิงก์ TOL ทุกวัน", "RM / ทีมขายหน้าร้าน", "ลิงก์ TOL/คน/วัน · ยอดปิด"],
      ["9 ธ.ค. → ทุกสิ้นวัน", "ติดตาม CFR Indy รายคน เริ่มจาก RR_Multi 37 คนที่ยังไม่มียอด · ซอยเป้าเป็นรายวันและโค้ชรายคนเพื่อไม่ให้ถอดใจ", "RM", "No Sales 60 → ≤40 (15 ธ.ค.) → ≤25 (22 ธ.ค.)"],
      ["9–13 ธ.ค.", "ประกบ 4 สาขาที่ยังเป็นศูนย์ (Makro Sri Ayutthaya, Lotus’s Rama 4, Lotus’s Ramindra, Supreme Complex) ให้ได้ยอดแรก", "RM", "ทุกสาขามียอด ≥1 ภายใน 13 ธ.ค."],
      ["10–11 ธ.ค.", "อบรมพนักงานหน้าสาขาเรื่องตรวจสอบและหาคู่สาย TOL ให้แม่นยำ", "RM", "พนักงานผ่านอบรมครบ"],
      ["12 ธ.ค.", "จัดทำ Area Watchlist: รายชื่ออาคารคู่สายเต็มและอาคารที่ปิดระบบเคเบิลรอนำสายลงดิน แจ้งหน้าร้านให้เช็กสถานะ Fiber ก่อนรับสมัครทุกครั้ง", "FC / ทีม Network / Data Support", "เคสยกเลิกเพราะติดตั้งไม่ได้ลดลง"],
    ],
    follow: [["%RR (Link)", "67.2%", "80%", "90%"], ["No Sales (คน)", "60", "≤40", "≤25"], ["PDT (Link/คน)", "3.3", "4.0", "5.0"]],
  },
};

export default function Feedback({ kind }: { kind: Kind }) {
  const c = CONTENT[kind];
  const month = shopData["2026-12"];
  const unit = kind === "TOL" ? "qty" : "amt";
  const shops = month.rows.filter((r) => r[1] === kind && r[2] === unit).map((r) => {
    const actual = r[7].slice(0, DAYS).reduce((s, v) => s + (v || 0), 0);
    const rr = actual / DAYS * month.days;
    return { name: r[0], target: r[3], actual, rr, ach: r[3] > 0 ? rr / r[3] : 0, prev: r[6], daily: r[7].slice(0, DAYS) };
  }).sort((a, b) => a.ach - b.ach);
  const tot = shops.reduce((o, s) => ({ target: o.target + s.target, actual: o.actual + s.actual, rr: o.rr + s.rr, prev: o.prev + s.prev }), { target: 0, actual: 0, rr: 0, prev: 0 });
  const ach = tot.rr / tot.target, gap = Math.max(0, tot.target - tot.rr);
  const daysLeft = month.days - DAYS, perDay = tot.actual / DAYS, needDay = (tot.target - tot.actual) / daysLeft;
  const mom = tot.prev > 0 ? tot.rr / tot.prev - 1 : null;
  const daily = Array.from({ length: DAYS }, (_, d) => shops.reduce((s, x) => s + (x.daily[d] || 0), 0));
  const below50 = shops.filter((s) => s.ach < 0.5).length;
  const n = (v: number) => kind === "TOL" ? fmt1(v) : fmt(v);
  const other: Kind = kind === "POST" ? "TOL" : "POST";
  // TOL Connect / Register / Pending จากหน้า TOL Connect (ใช้ข้อมูลล่าสุดจากต้นทาง อัปเดตตามรอบดึงข้อมูล ส่วนอื่นของหน้านี้เป็นยอด 1–7)
  const tm = tolData["2026-12"];
  const cDay = tm?.connectDay ?? DAYS, rDay = tm?.registerDay ?? DAYS;
  const tolShop = new Map((tm?.shops ?? []).map((s) => [s.name, { c: s.co.slice(0, cDay).reduce((x, y) => x + y, 0), r: s.ro.slice(0, rDay).reduce((x, y) => x + y, 0), pend: s.po + s.pn, tc: s.tc, tr: s.tr ?? 0 }]));
  const tolTot = [...tolShop.values()].reduce((o, s) => ({ c: o.c + s.c, r: o.r + s.r, pend: o.pend + s.pend, tc: o.tc + s.tc, tr: o.tr + s.tr }), { c: 0, r: 0, pend: 0, tc: 0, tr: 0 });
  const tolRR = (v: number, tg: number, d: number) => tg > 0 ? v / d * (tm?.days ?? 31) / tg : 0;
  const isTol = kind === "TOL" && !!tm;
  const pendDate = tm ? new Date(`${tm.asOf}T00:00:00+07:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short" }) : "";

  return <main className="ov-page fb-page">
    <header className="ov-hero">
      <div><span>BMAV-CENTRAL • FEEDBACK • ยอด 1–13 ธ.ค. 2026</span><h1>Feedback {c.title}</h1>
        <p>ผลงานเทียบเป้า → สาเหตุหลัก → Action พร้อมวันที่ • มุม {c.unitLong}</p></div>
      <div className="ov-actions">
        <a href={other === "POST" ? "#/feedback-post" : "#/feedback-tol"}>Feedback {other === "POST" ? "Postpaid" : "TOL"} →</a>
        <a href="#/">กลับ Dashboard</a>
      </div>
    </header>

    <section className="fb-sec">
      <h2><b>1</b> ผลงานเทียบเป้า</h2>
      <div className="fb-rank">
        <div><small>อันดับใน 15 Area ({c.rank.kpi})</small><strong>15 / 15</strong><span>BMA V {c.rank.area} · 15 Area {c.rank.areaAvg} · {c.rank.overall}</span></div>
        <p>Bottom 3: <b>BMA V – Central {c.rank.area}</b> › {c.rank.second} › {c.rank.third}</p>
      </div>
      <div className="fb-kpis">
        <div><small>เป้าเดือน ({c.unit})</small><strong>{fmt(tot.target)}</strong></div>
        <div><small>ยอดจริง 1–13 ธ.ค.</small><strong>{fmt(tot.actual)}</strong><span>{pct(tot.actual / tot.target)} ของเป้า</span></div>
        <div className="fb-bad"><small>Run Rate สิ้นเดือน</small><strong>{pct(ach)}</strong><span>{fmt(tot.rr)} {c.unit}</span></div>
        <div className="fb-bad"><small>Gap ถึงเป้า (RR)</small><strong>{fmt(gap)}</strong><span>{c.unit}</span></div>
        <div><small>ต้องทำต่อวัน (14–31 ธ.ค.)</small><strong>{fmt(needDay)}</strong><span>ตอนนี้ {fmt(perDay)}/วัน (+{((needDay / perDay - 1) * 100).toFixed(0)}%)</span></div>
        <div className={mom !== null && mom < 0 ? "fb-bad" : ""}><small>MoM (RR เทียบยอดจริง พ.ย.)</small><strong>{mom === null ? "—" : `${mom >= 0 ? "+" : "−"}${Math.abs(mom * 100).toFixed(1)}%`}</strong><span>ยอดรายวัน: {daily.map((v) => fmt(v)).join(" · ")}</span></div>
      </div>
      {isTol && <><h3>TOL Connect · Register · Pending</h3>
      <div className="fb-kpis">
        <div><small>Register 1–{rDay} ธ.ค. (เป้า {fmt(tolTot.tr)})</small><strong>{fmt(tolTot.r)} Link</strong><span>Run Rate {pct(tolRR(tolTot.r, tolTot.tr, rDay))} ของเป้า Register</span></div>
        <div className={tolRR(tolTot.c, tolTot.tc, cDay) < 0.85 ? "fb-bad" : ""}><small>Connect 1–{cDay} ธ.ค. (เป้า {fmt(tolTot.tc)})</small><strong>{fmt(tolTot.c)} Link</strong><span>Run Rate {pct(tolRR(tolTot.c, tolTot.tc, cDay))} ของเป้า Connect</span></div>
        <div className="fb-bad"><small>Pending รอติดตั้ง (ณ {pendDate})</small><strong>{fmt(tolTot.pend)} Link</strong><span>ต้องตามนัดติดตั้งให้จบเพื่อเปลี่ยนเป็น Connect</span></div>
      </div></>}
      <h3>รายสาขา · {below50} สาขาต่ำกว่า 50%</h3>
      <div className="fb-tbox"><table className="fb-table">
        <thead><tr><th className="l">สาขา</th><th>เป้า ({c.unit})</th><th>ยอด 1–13 ธ.ค.</th><th>Run Rate</th><th>%RR</th>{isTol && <><th>Register 1–{rDay}</th><th>Connect 1–{cDay}</th><th>Pending</th></>}<th>No Sales รายคน (ณ 7 ธ.ค.)</th></tr></thead>
        <tbody>{shops.map((s) => {
          const ns = NO_SALES[kind][s.name];
          return <tr key={s.name}><td className="l">{short(s.name)}</td><td>{fmt(s.target)}</td><td>{fmt(s.actual)}</td><td>{fmt(s.rr)}</td>
            <td className={s.ach < 0.5 ? "fb-r" : s.ach >= 0.9 ? "fb-g" : ""}>{pct(s.ach)}</td>
            {isTol && (() => { const x = tolShop.get(s.name); return <><td>{x ? fmt(x.r) : "—"}</td><td>{x ? fmt(x.c) : "—"}</td><td className={x && x.pend >= 5 ? "fb-r" : ""}>{x ? fmt(x.pend) : "—"}</td></>; })()}
            <td className={ns && ns[0] / ns[1] >= 0.5 ? "fb-r" : ""}>{ns ? `${ns[0]} จาก ${ns[1]}` : "—"}</td></tr>;
        })}</tbody>
        <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(tot.target)}</td><td>{fmt(tot.actual)}</td><td>{fmt(tot.rr)}</td><td>{pct(ach)}</td>{isTol && <><td>{fmt(tolTot.r)}</td><td>{fmt(tolTot.c)}</td><td>{fmt(tolTot.pend)}</td></>}<td>{CONTENT[kind].pdt.find((p) => p.type === "BMA V รวม")?.noSales} คน</td></tr></tfoot>
      </table></div>
      <p className="fb-src">ที่มา: Google Sheet Dashboard_Data (เป้าร้าน) ยอดวันที่ 1–13 ธ.ค. 2026 · Run Rate = ยอด 13 วัน ÷ 13 × 31 · อันดับ 15 Area จากไฟล์ data-2026-12-14 (Sale Performance ธ.ค. 2026 ข้อมูลถึง 13 ธ.ค., ตัวเลขอาจต่างจากยอดร้านเล็กน้อยจากการอัปเดตย้อนหลัง) · No Sales จาก PDT By Indy ณ 7 ธ.ค. (ยังไม่อัปเดต){isTol ? ` · Register / Connect / Pending จากหน้า TOL Connect ข้อมูลถึง ${pendDate} (อาจคนละช่วงกับยอดร้าน 1–13)` : ""} · สีแดง = ต่ำกว่า 50%</p>
    </section>

    <section className="fb-sec">
      <h2><b>2</b> PDT และ No Sales รายคน <small>(ข้อมูล ณ 7 ธ.ค. — รอข้อมูลล่าสุด)</small></h2>
      <p className="fb-lead">{c.pdtRank}</p>
      <div className="fb-split">
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">Type Indy</th><th>คน</th><th>เป้า/คน</th><th>PDT</th><th>%ACH</th><th>No Sales</th><th>&lt;50%</th></tr></thead>
          <tbody>{c.pdt.map((r) => <tr key={r.type} className={r.type === "BMA V รวม" ? "fb-me" : r.type.startsWith("เฉลี่ย") ? "fb-avg" : ""}>
            <td className="l">{r.type}</td><td>{fmt(r.people)}</td><td>{n(r.target)}</td><td className={r.ach < 0.5 ? "fb-r" : ""}>{n(r.pdt)}</td>
            <td className={r.ach < 0.5 ? "fb-r" : ""}>{pct(r.ach)}</td><td>{fmt(r.noSales)}{kind === "TOL" ? ` (${Math.round(r.noSales / r.people * 100)}%)` : ""}</td><td>{fmt(r.low)}</td></tr>)}</tbody>
        </table></div>
        <div className="fb-side">
          <div className="fb-card"><b>ต้องขยับขึ้น</b><ul>{c.push.map((t) => <li key={t}>{t}</li>)}</ul></div>
          {c.extra && <div className="fb-card fb-blue"><b>{c.extra.title}</b><p>{c.extra.text}</p></div>}
        </div>
      </div>
      <p className="fb-src">{c.pdtNote} · ที่มา: PDT By Indy (เป้ารายคน Individual Target ธ.ค. V.2) ข้อมูล ณ 7 ธ.ค. 2026 · เป้าที่ “ต้องขยับขึ้น” เป็นค่าที่เสนอ</p>
    </section>

    {kind === "POST" && <section className="fb-sec">
      <h2><b>2.1</b> เบอร์มงคล (Postpaid Subs) รายคน</h2>
      <p className="fb-lead">No Sales {MONGKOL.area.zero} จาก {MONGKOL.area.n} คน ({pct(MONGKOL.area.zero / MONGKOL.area.n)}) · RR_Multi ยังไม่มียอด {MONGKOL.types[0][4]} จาก {MONGKOL.types[0][1]} คน · {MONGKOL.rank}</p>
      <div className="fb-kpis">
        <div><small>เป้า BMA V (Sub)</small><strong>{fmt(MONGKOL.area.tg)}</strong><span>8 Sub/คน (COCO 5 Sub/คน)</span></div>
        <div className="fb-bad"><small>ยอดจริง {MONGKOL.asOf}</small><strong>{fmt(MONGKOL.area.act)}</strong><span>{pct(MONGKOL.area.act / MONGKOL.area.tg)} ของเป้า · {(MONGKOL.area.act / MONGKOL.area.n).toFixed(2)} Sub/คน (15 Area {(MONGKOL.all15.act / MONGKOL.all15.n).toFixed(2)}) · รายวัน {MONGKOL.daily.join(" · ")}</span></div>
        <div className="fb-bad"><small>No Sales</small><strong>{MONGKOL.area.zero} คน</strong><span>เฉลี่ย 15 Area {pct(MONGKOL.all15.zero / MONGKOL.all15.n)} ({fmt(MONGKOL.all15.zero)} จาก {fmt(MONGKOL.all15.n)} คน)</span></div>
      </div>
      <div className="fb-split">
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">สาขา</th><th>คน</th><th>เป้า</th><th>ยอดจริง</th><th>No Sales</th></tr></thead>
          <tbody>{MONGKOL.shops.map(([s, n, tg, a, z]) => <tr key={s}><td className="l">{s}</td><td>{n}</td><td>{tg}</td><td>{a}</td><td className={z / n >= 0.7 ? "fb-r" : ""}>{z} จาก {n}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">BMA V รวม</th><td>{MONGKOL.area.n}</td><td>{fmt(MONGKOL.area.tg)}</td><td>{MONGKOL.area.act}</td><td>{MONGKOL.area.zero} จาก {MONGKOL.area.n}</td></tr></tfoot>
        </table></div>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">Type Indy</th><th>คน</th><th>ยอดจริง</th><th>Sub/คน</th><th>No Sales</th></tr></thead>
          <tbody>{MONGKOL.types.map(([s, n, , a, z]) => <tr key={s}><td className="l">{s}</td><td>{n}</td><td>{a}</td><td>{(a / n).toFixed(2)}</td><td className={z / n >= 0.7 ? "fb-r" : ""}>{z} ({Math.round(z / n * 100)}%)</td></tr>)}</tbody>
        </table></div>
      </div>
      <p className="fb-src">ที่มา: Lucky_Number_by_Employee_1-6_Dec_2026.xlsx (Lucky Number FLAG = Y, จับคู่ Sales_ID = emp_id8, รายชื่อ 1,539 คน) · ยอด {MONGKOL.asOf} · สีแดง = No Sales ตั้งแต่ 70%</p>
    </section>}

    <section className="fb-sec">
      <h2><b>3</b> สาเหตุหลัก</h2>
      <div className="fb-causes">{c.causes.map((x) => <div key={x.title} className="fb-card"><b>{x.title}</b><ul>{x.points.map((p) => <li key={p}>{p}</li>)}</ul></div>)}</div>
      <p className="fb-evidence">ผลที่เห็นในตัวเลข (PDT ณ 7 ธ.ค.): <b>{c.evidence}</b></p>
    </section>

    <section className="fb-sec">
      <h2><b>4</b> Action Plan พร้อมวันที่</h2>
      <div className="fb-tbox"><table className="fb-table fb-plan">
        <thead><tr><th className="l">วันที่</th><th className="l">Action</th><th className="l">ผู้รับผิดชอบ</th><th className="l">ตัวชี้วัด</th></tr></thead>
        <tbody>{c.plan.map(([d, a, o, k]) => <tr key={a}><td className="l fb-date">{d}</td><td className="l">{a}</td><td className="l">{o}</td><td className="l">{k}</td></tr>)}</tbody>
      </table></div>
      <h3>จุดตรวจผล</h3>
      <div className="fb-tbox"><table className="fb-table">
        <thead><tr><th className="l">ตัวชี้วัด</th><th>1–7 ธ.ค.</th><th>1–13 ธ.ค.</th><th>15 ธ.ค.</th><th>22 ธ.ค.</th></tr></thead>
        <tbody>{c.follow.map(([k, a, b, d], i) => <tr key={k}><td className="l">{k}</td><td className="fb-r">{a}</td><td className={i === 0 ? "fb-r" : ""}>{i === 0 ? pct(ach) : "รอข้อมูล"}</td><td>{b}</td><td>{d}</td></tr>)}</tbody>
      </table></div>
      <p className="fb-src">Action จากการสรุปกับทีมพื้นที่ BMA V และสรุป Feedback &amp; Action Plan พื้นที่ BMA5 (8 ธ.ค. 2026) · รอบ 1–13 ธ.ค. BMA V ยังเป็น Bottom จึงยังใช้แผนเดิมต่อ รอสรุปผล Action รอบ 9–13 ธ.ค. · วันที่และเป้าที่ 15 / 22 ธ.ค. เป็นค่าที่เสนอ</p>
    </section>
  </main>;
}
