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

// No Sales รายคนต่อร้าน (คนที่มีเป้า) จาก PDT By Indy ณ 14 ธ.ค. 2026: [ยังไม่มียอด, คนที่มีเป้า]
const NO_SALES: Record<Kind, Record<string, [number, number]>> = {
  POST: {
    "Kiosk Lotus's Ramindra": [0, 2], "True Shop Central Festival East Ville": [0, 16], "True Shop Central Rama 3": [0, 14], "True Shop Central Rama 9": [1, 7], "True Shop Central Rama 9 4Fl.": [0, 17], "True Shop Central World 4Fl.": [1, 22], "True Shop Emquartier": [0, 14], "True Shop Fortune Town 1Fl.": [0, 4], "True Shop Mahboon Krong 4Fl.": [0, 5], "True Shop Makro Sri Ayutthaya": [1, 3], "True Shop Silom Complex": [0, 7], "True Shop Station Lotus's Rama 4": [0, 2], "True Shop Supreme Complex (D)": [0, 3], "True Shop Terminal 21": [1, 7], "True Shop at Chamchuri Square 1": [1, 5],
  },
  TOL: {
    "Kiosk Lotus's Ramindra": [2, 2], "True Shop Central Festival East Ville": [1, 14], "True Shop Central Rama 3": [1, 12], "True Shop Central Rama 9": [1, 7], "True Shop Central Rama 9 4Fl.": [2, 15], "True Shop Central World 4Fl.": [7, 20], "True Shop Emquartier": [0, 13], "True Shop Fortune Town 1Fl.": [3, 4], "True Shop Mahboon Krong 4Fl.": [0, 5], "True Shop Makro Sri Ayutthaya": [2, 3], "True Shop Silom Complex": [2, 7], "True Shop Station Lotus's Rama 4": [0, 2], "True Shop Supreme Complex (D)": [0, 3], "True Shop Terminal 21": [1, 7], "True Shop at Chamchuri Square 1": [3, 5],
  },
};

// เบอร์มงคล (Lucky Number FLAG = Y) รายคน BMA V จาก Lucky_Number_Monthly_Jun-Dec_2026_to_13_Dec.xlsx · ยอด 1–13 ธ.ค. 2026
// KPI: Matching / Non Matching 8 Sub ต่อคน, COCO / Hall 5 Sub ต่อคน · [สาขา, คน, เป้า, ยอดจริง, No Sales]
const MONGKOL = {
  asOf: "1–13 ธ.ค. 2026",
  area: { n: 130, tg: 941, act: 321, zero: 25 },
  all15: { n: 1497, tg: 10383, act: 3841, zero: 216 },
  rank: "อันดับ 8 จาก 15 Area (Sub/คน) · สัดส่วน No Sales สูงเป็นอันดับ 3",
  daily: [29, 33, 21, 16, 19, 35, 21, 17, 28, 26, 28, 28, 20],
  shops: [["Central Festival East Ville", 16, 128, 20, 4], ["Central Rama 9", 7, 56, 5, 3], ["Central World 4Fl.", 22, 176, 57, 3], ["Fortune Town 1Fl.", 4, 20, 3, 2], ["Makro Sri Ayutthaya", 3, 15, 1, 2], ["Silom Complex", 7, 35, 10, 2], ["Supreme Complex (D)", 3, 15, 1, 2], ["Terminal 21", 7, 56, 40, 2], ["U Chu Liang Building", 2, 10, 0, 2], ["Central Rama 9 4Fl.", 17, 136, 65, 1], ["Mahboon Krong 4Fl.", 5, 25, 11, 1], ["Chamchuri Square 1", 5, 25, 7, 1], ["Central Rama 3", 14, 112, 33, 0], ["Emquartier", 14, 112, 63, 0], ["Lotus's Ramindra", 2, 10, 2, 0], ["Lotus's Rama 4", 2, 10, 3, 0]] as [string, number, number, number, number][],
  types: [["RR_Multi", 63, 432, 96, 20], ["Ret_chpn_1", 37, 281, 89, 4], ["RR_ITF", 21, 156, 90, 1], ["RR_ITF_Apple", 9, 72, 46, 0]] as [string, number, number, number, number][],
};

// แผนเพิ่มยอด Postpaid ราย Plan × SKU × สาขา — คิดแบบ Revenue ที่ทำได้จริง (ยกยอดรายวันให้ถึงค่าเฉลี่ย 5 วันที่ดีที่สุดของ ธ.ค.) · ค่าที่เสนอ ปรับได้
const POST_PLAN = {
  days: 18, avg: 51501, top5: 62652, fullNeed: 94823, best: 69514, ticket: 595, att: 0.05, iphPace: 44.4, price: { p599: 599, p499: 499, plat: 1699, lucky: 595 },
  skus: [{"sku": "Galaxy A08", "sold": 198, "units": 26, "kind": "Entry"}, {"sku": "TECNO POP 20C", "sold": 74, "units": 9, "kind": "Entry"}, {"sku": "OPPO A6C", "sold": 21, "units": 3, "kind": "Entry"}, {"sku": "VIVO Y05", "sold": 16, "units": 0, "kind": "Entry"}, {"sku": "iPhone 18 Pro Max 256GB", "sold": 246, "units": 21, "kind": "iPhone"}, {"sku": "iPhone 18 Pro Max 512GB", "sold": 96, "units": 8, "kind": "iPhone"}, {"sku": "iPhone 18 Pro 256GB", "sold": 56, "units": 4, "kind": "iPhone"}, {"sku": "iPhone 17 Pro Max 256GB", "sold": 54, "units": 1, "kind": "iPhone"}] as { sku: string; sold: number; units: number; kind: string }[],
  shops: [{"shop": "Central Rama 9", "gap": 117329, "add": 30200, "lucky": 11, "p599": 19, "p499": 11, "bundle": 8, "plat": 2, "sub": 51, "rev": 31605, "sku": [5, 2, 1, 0, 1, 1, 0, 0]}, {"shop": "Central Rama 3", "gap": 116490, "add": 29984, "lucky": 8, "p599": 16, "p499": 9, "bundle": 6, "plat": 4, "sub": 43, "rev": 29225, "sku": [4, 2, 0, 0, 2, 1, 1, 0]}, {"shop": "Central World 4Fl.", "gap": 93653, "add": 24106, "lucky": 9, "p599": 0, "p499": 0, "bundle": 0, "plat": 11, "sub": 20, "rev": 24044, "sku": [0, 0, 0, 0, 6, 2, 2, 1]}, {"shop": "Central Festival East Ville", "gap": 91975, "add": 23674, "lucky": 20, "p599": 2, "p499": 2, "bundle": 1, "plat": 5, "sub": 30, "rev": 23190, "sku": [1, 0, 0, 0, 3, 1, 1, 0]}, {"shop": "Mahboon Krong 4Fl.", "gap": 82877, "add": 21332, "lucky": 0, "p599": 14, "p499": 8, "bundle": 5, "plat": 3, "sub": 30, "rev": 20470, "sku": [3, 1, 1, 0, 2, 1, 0, 0]}, {"shop": "Emquartier", "gap": 73986, "add": 19044, "lucky": 0, "p599": 11, "p499": 6, "bundle": 4, "plat": 3, "sub": 24, "rev": 17076, "sku": [3, 1, 0, 0, 2, 1, 0, 0]}, {"shop": "Silom Complex", "gap": 70341, "add": 18105, "lucky": 2, "p599": 15, "p499": 9, "bundle": 6, "plat": 1, "sub": 33, "rev": 19959, "sku": [4, 2, 0, 0, 1, 0, 0, 0]}, {"shop": "Chamchuri Square 1", "gap": 52516, "add": 13518, "lucky": 0, "p599": 11, "p499": 7, "bundle": 5, "plat": 1, "sub": 24, "rev": 14776, "sku": [3, 1, 1, 0, 1, 0, 0, 0]}, {"shop": "Terminal 21", "gap": 24729, "add": 6365, "lucky": 0, "p599": 4, "p499": 2, "bundle": 1, "plat": 1, "sub": 8, "rev": 5692, "sku": [1, 0, 0, 0, 1, 0, 0, 0]}, {"shop": "Supreme Complex (D)", "gap": 17763, "add": 4572, "lucky": 3, "p599": 2, "p499": 2, "bundle": 1, "plat": 0, "sub": 8, "rev": 4580, "sku": [1, 0, 0, 0, 0, 0, 0, 0]}, {"shop": "Central Rama 9 4Fl.", "gap": 15370, "add": 3956, "lucky": 0, "p599": 1, "p499": 1, "bundle": 0, "plat": 2, "sub": 4, "rev": 4496, "sku": [0, 0, 0, 0, 1, 1, 0, 0]}, {"shop": "Lotus's Ramindra", "gap": 7978, "add": 2054, "lucky": 0, "p599": 2, "p499": 1, "bundle": 1, "plat": 0, "sub": 4, "rev": 2296, "sku": [1, 0, 0, 0, 0, 0, 0, 0]}, {"shop": "Fortune Town 1Fl.", "gap": 7758, "add": 1997, "lucky": 1, "p599": 0, "p499": 0, "bundle": 0, "plat": 1, "sub": 2, "rev": 2294, "sku": [0, 0, 0, 0, 1, 0, 0, 0]}, {"shop": "Makro Sri Ayutthaya", "gap": 4794, "add": 1234, "lucky": 3, "p599": 0, "p499": 0, "bundle": 0, "plat": 0, "sub": 3, "rev": 1785, "sku": [0, 0, 0, 0, 0, 0, 0, 0]}, {"shop": "Lotus's Rama 4", "gap": 2236, "add": 576, "lucky": 0, "p599": 1, "p499": 0, "bundle": 0, "plat": 0, "sub": 1, "rev": 599, "sku": [0, 0, 0, 0, 0, 0, 0, 0]}] as { shop: string; gap: number; add: number; lucky: number; p599: number; p499: number; bundle: number; plat: number; sub: number; rev: number; sku: number[] }[],
};

type PdtRow = { type: string; people: number; target: number; pdt: number; ach: number; noSales: number; low: number };
type Content = {
  title: string; unit: string; unitLong: string; rank: { area: string; areaAvg: string; second: string; third: string; kpi: string; overall: string };
  pdtNote: string; pdt: PdtRow[]; pdtRank: string; push: string[]; extra?: { title: string; text: string };
  causes: { title: string; points: string[] }[]; evidence: string;
  plan: [string, string, string, string][]; follow: [string, string, string, string, string][];
};

// PDT By Indy ณ 14 ธ.ค. 2026 (เป้ารายคน Individual Target ธ.ค.)
const CONTENT: Record<Kind, Content> = {
  POST: {
    title: "Postpaid (เบอร์รายเดือน)", unit: "บาท", unitLong: "Revenue (Net Amount, บาท)",
    rank: { area: "67.0%", areaAvg: "78.0%", second: "UPC – Upper North 68.1%", third: "UPC – Upper Northeast 68.6%", kpi: "%RR Achieve", overall: "อันดับรวม 14 / 15 (Postpaid · Device · GIA · TOL)" },
    pdtNote: "PDT = Revenue Run Rate ต่อคน (บาท/คน/เดือน) · %ACH = Run Rate ÷ เป้ารายคน",
    pdt: [
      { type: "RR_Multi", people: 61, target: 22377, pdt: 8375, ach: 0.374, noSales: 4, low: 51 },
      { type: "RR_ITF", people: 21, target: 38667, pdt: 19777, ach: 0.511, noSales: 0, low: 12 },
      { type: "RR_ITF_Apple", people: 9, target: 45000, pdt: 23513, ach: 0.522, noSales: 0, low: 5 },
      { type: "Ret_chpn_1", people: 37, target: 15595, pdt: 11387, ach: 0.73, noSales: 1, low: 14 },
      { type: "BMA V รวม", people: 128, target: 24680, pdt: 12181, ach: 0.493, noSales: 5, low: 82 },
      { type: "เฉลี่ย 15 Area", people: 1596, target: 20770, pdt: 15032, ach: 0.724, noSales: 158, low: 593 },
    ],
    pdtRank: "PDT Revenue 12,181 บาท/คน อันดับ 13 จาก 15 Area · กลุ่ม RR_Multi ฉุดหลัก",
    push: ["RR_Multi 61 คน PDT 8,375 → 13,000 บาท/คน ภายใน 22 ธ.ค.", "No Sales 5 คน (จาก 9) → 0 คน ภายใน 22 ธ.ค.", "ต่ำกว่า 50% ของเป้า 82 คน (จาก 65) → ไม่เกิน 40 คน ภายใน 22 ธ.ค."],
    causes: [
      { title: "1 · ลูกค้าและหน้าร้านไม่เอื้อต่อการขาย", points: [
        "ย่านออฟฟิศ ลูกค้าหยุดเสาร์–อาทิตย์ ยอดวันหยุด (5–6, 12–13 ธ.ค.) เฉลี่ย 46,996 บาท/วัน เทียบ 53,504 บาท/วันในวันทำงาน",
        "กลุ่มผู้สูงอายุและผู้ใช้ซิมรายปีมาก"] },
    ],
    evidence: "RR_Multi ทำได้ 37.4% ของเป้ารายคน และ 51 จาก 61 คนต่ำกว่า 50% ของเป้า (BMA V รวม 49.4% เฉลี่ย 15 Area 72.4%)",
    plan: [
      ["9 ธ.ค. → ทุกวัน", "Telesales ฐานลูกค้าเดิม: โปร 499–599, เบอร์มงคล, แพ็กหนีน้ำ", "RM / ทีมขายหน้าร้าน", "สายโทร/คน/วัน · Revenue ที่ปิดได้"],
      ["9 ธ.ค. → ทุกสิ้นวัน", "ติดตาม CFR Indy รายคนทุกสิ้นวัน", "RM", "No Sales 9 (7 ธ.ค.) → 5 (14 ธ.ค.) → 0 คน ภายใน 22 ธ.ค."],
      ["9–13 ธ.ค.", "เบอร์มงคล: เสนอเบอร์มงคลกับลูกค้า Postpaid ทุกราย · เร่งสาขาที่ยังไม่มียอด (U Chu Liang 0 ยอด จาก 2 คน), Central Festival East Ville (No Sales 4 จาก 16) และ RR_Multi 20 คนที่ยังไม่มียอดให้ได้ยอดแรก", "RM / ทีมขายหน้าร้าน", "No Sales เบอร์มงคล 63 (6 ธ.ค.) → 25 (13 ธ.ค.) · เป้า ≤45 (15 ธ.ค.) และ ≤30 (22 ธ.ค.)"],
      ["9–22 ธ.ค.", "หัวหน้างานประกบกลุ่ม Bottom และ Multi-skill", "RM", "PDT RR_Multi 8,836 (7 ธ.ค.) → 8,375 (14 ธ.ค.) → 13,000 บาท/คน"],
      ["10 ธ.ค. → ทุกวัน", "ลูกค้า Dtac รายเดือนเดิมที่เปลี่ยนโปรยาก: เสนอ Device Bundle รุ่นเริ่มต้น ร่วมกับ PC ในร้าน (เช่น Samsung)", "RM / ทีมขายหน้าร้าน", "ยอด Device Bundle ต่อวัน"],
    ],
    follow: [["%RR Revenue", "69.9%", "", "80%", "90%"], ["No Sales (คน)", "9", "5", "0", "0"], ["PDT RR_Multi (บาท/คน)", "8,836", "8,375", "11,000", "13,000"], ["เบอร์มงคล No Sales (คน)", "63 (1–6 ธ.ค.)", "25", "≤45", "≤30"]],
  },
  TOL: {
    title: "TrueOnline (TOL)", unit: "Link", unitLong: "Qty (Link)",
    rank: { area: "75.4%", areaAvg: "90.5%", second: "UPC – Upper North 78.7%", third: "BMA II – South West 81.7%", kpi: "%Ach QTY", overall: "อันดับรวม 14 / 15 (Postpaid · Device · GIA · TOL)" },
    pdtNote: "PDT = Run Rate ต่อคน (Link/คน/เดือน) · %ACH = Run Rate ÷ เป้ารายคน",
    pdt: [
      { type: "RR_Multi", people: 61, target: 6.9, pdt: 2.6, ach: 0.38, noSales: 22, low: 45 },
      { type: "RR_ITF", people: 21, target: 9.0, pdt: 5.7, ach: 0.633, noSales: 0, low: 12 },
      { type: "Ret_chpn_1", people: 37, target: 6.8, pdt: 4.7, ach: 0.683, noSales: 3, low: 15 },
      { type: "BMA V รวม", people: 119, target: 7.2, pdt: 3.8, ach: 0.524, noSales: 25, low: 72 },
      { type: "เฉลี่ย 15 Area", people: 1554, target: 6.5, pdt: 4.9, ach: 0.754, noSales: 306, low: 686 },
    ],
    pdtRank: "No Sales 25 จาก 119 คน (21%) · PDT 3.8 Link/คน อันดับ 13 จาก 15 Area",
    push: ["No Sales 60 (7 ธ.ค.) → 25 คน (14 ธ.ค.) ผ่านเป้า ≤40 / ≤25 แล้ว · รักษาและลดต่อ", "PDT 3.8 → 4.9 Link/คน (เท่าค่าเฉลี่ยประเทศ) ภายใน 22 ธ.ค.", "RR_Multi 22 คนที่ยังไม่มียอด ต้องได้ยอดแรกก่อน"],
    causes: [
      { title: "1 · โครงข่ายพื้นที่: ติดตั้งไม่ได้ ลูกค้าย้ายไปคู่แข่ง", points: [
        "คู่สายเต็ม (Port Full) ในบางโซน เช่น สุขุมวิท, พระราม 4",
        "อาคารระบบสายเคเบิล (91) เสียซ้ำทุก 3–5 วัน และอาคารที่ปิดระบบรอนำสายลงดิน / รอ On-service Fiber ทำให้ลูกค้าเดิมและใหม่ใช้งานไม่ได้ ย้ายไปคู่แข่งทันที",
        "ฐานลูกค้าเดิมส่วนใหญ่โปรไฟล์เต็มเพดาน ทำ Upsell ต่อได้ยาก"] },
      { title: "2 · ข้อมูลหน้าร้านและทักษะพนักงาน", points: [
        "หน้าร้านไม่มี Dashboard แจ้งสถานะอาคารที่ปิดปรับปรุงล่วงหน้า รับเคสที่ติดตั้งไม่ได้แล้วต้องเสียเวลายกเลิก และข้อมูลใน Power BI ไม่อัปเดต",
        "ยังหาและตรวจสอบคู่สายหน้าร้านไม่แม่น"] },
    ],
    evidence: "No Sales 25 จาก 119 คน · RR_Multi 38.0% ของเป้ารายคน · 72 คนต่ำกว่า 50% · ยอดวันหยุดเหลือ 11 จาก 18 Link/วัน (BMA V รวม 52.4% เฉลี่ย 15 Area 75.4%)",
    plan: [
      ["9 ธ.ค. → ทุกวัน", "Telesales ฐานลูกค้าเดิม เสนอโปรใหม่ 579 (เน็ต+กล่องทีวี) และส่งลิงก์ TOL ทุกวัน", "RM / ทีมขายหน้าร้าน", "ลิงก์ TOL/คน/วัน · ยอดปิด"],
      ["9 ธ.ค. → ทุกสิ้นวัน", "ติดตาม CFR Indy รายคน เริ่มจาก RR_Multi 22 คนที่ยังไม่มียอด · ซอยเป้าเป็นรายวันและโค้ชรายคนเพื่อไม่ให้ถอดใจ", "RM", "No Sales 60 (7 ธ.ค.) → 25 (14 ธ.ค.) · เป้า ≤40 (15 ธ.ค.) → ≤25 (22 ธ.ค.)"],
      ["9–13 ธ.ค.", "ประกบสาขาที่ยังเป็นศูนย์ (Lotus’s Ramindra ยอด 0 ณ 13 ธ.ค.) ให้ได้ยอดแรก", "RM", "ทุกสาขามียอด ≥1 (เหลือ Lotus’s Ramindra)"],
      ["10–11 ธ.ค.", "อบรมพนักงานหน้าสาขาเรื่องตรวจสอบและหาคู่สาย TOL ให้แม่นยำ", "RM", "พนักงานผ่านอบรมครบ"],
      ["12 ธ.ค.", "จัดทำ Area Watchlist: รายชื่ออาคารคู่สายเต็มและอาคารที่ปิดระบบเคเบิลรอนำสายลงดิน แจ้งหน้าร้านให้เช็กสถานะ Fiber ก่อนรับสมัครทุกครั้ง", "FC / ทีม Network / Data Support", "เคสยกเลิกเพราะติดตั้งไม่ได้ลดลง"],
    ],
    follow: [["%RR (Link)", "67.2%", "", "80%", "90%"], ["No Sales (คน)", "60", "25", "≤40", "≤25"], ["PDT (Link/คน)", "3.3", "3.8", "4.0", "5.0"]],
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
        <thead><tr><th className="l">สาขา</th><th>เป้า ({c.unit})</th><th>ยอด 1–13 ธ.ค.</th><th>Run Rate</th><th>%RR</th>{isTol && <><th>Register 1–{rDay}</th><th>Connect 1–{cDay}</th><th>Pending</th></>}<th>No Sales รายคน (ณ 14 ธ.ค.)</th></tr></thead>
        <tbody>{shops.map((s) => {
          const ns = NO_SALES[kind][s.name];
          return <tr key={s.name}><td className="l">{short(s.name)}</td><td>{fmt(s.target)}</td><td>{fmt(s.actual)}</td><td>{fmt(s.rr)}</td>
            <td className={s.ach < 0.5 ? "fb-r" : s.ach >= 0.9 ? "fb-g" : ""}>{pct(s.ach)}</td>
            {isTol && (() => { const x = tolShop.get(s.name); return <><td>{x ? fmt(x.r) : "—"}</td><td>{x ? fmt(x.c) : "—"}</td><td className={x && x.pend >= 5 ? "fb-r" : ""}>{x ? fmt(x.pend) : "—"}</td></>; })()}
            <td className={ns && ns[0] / ns[1] >= 0.5 ? "fb-r" : ""}>{ns ? `${ns[0]} จาก ${ns[1]}` : "—"}</td></tr>;
        })}</tbody>
        <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(tot.target)}</td><td>{fmt(tot.actual)}</td><td>{fmt(tot.rr)}</td><td>{pct(ach)}</td>{isTol && <><td>{fmt(tolTot.r)}</td><td>{fmt(tolTot.c)}</td><td>{fmt(tolTot.pend)}</td></>}<td>{CONTENT[kind].pdt.find((p) => p.type === "BMA V รวม")?.noSales} คน</td></tr></tfoot>
      </table></div>
      <p className="fb-src">ที่มา: Google Sheet Dashboard_Data (เป้าร้าน) ยอดวันที่ 1–13 ธ.ค. 2026 · Run Rate = ยอด 13 วัน ÷ 13 × 31 · อันดับ 15 Area จากไฟล์ data-2026-12-14 (Sale Performance ธ.ค. 2026 ข้อมูลถึง 13 ธ.ค., ตัวเลขอาจต่างจากยอดร้านเล็กน้อยจากการอัปเดตย้อนหลัง) · No Sales จาก PDT By Indy ณ 14 ธ.ค.{isTol ? ` · Register / Connect / Pending จากหน้า TOL Connect ข้อมูลถึง ${pendDate} (อาจคนละช่วงกับยอดร้าน 1–13)` : ""} · สีแดง = ต่ำกว่า 50%</p>
    </section>

    <section className="fb-sec">
      <h2><b>2</b> PDT และ No Sales รายคน <small>(ข้อมูล ณ 14 ธ.ค.)</small></h2>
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
      <p className="fb-src">{c.pdtNote} · ที่มา: PDT By Indy (เป้ารายคน Individual Target ธ.ค. V.3) ข้อมูล ณ 14 ธ.ค. 2026 · เป้าที่ “ต้องขยับขึ้น” เป็นค่าที่เสนอ</p>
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
      <p className="fb-src">ที่มา: Lucky_Number_Monthly_Jun-Dec_2026_to_13_Dec.xlsx ชีท Dec 2026_1-13 (Lucky Number FLAG = Y, จับคู่ Sales_ID = emp_id8, รายชื่อ 1,497 คน) · ยอด {MONGKOL.asOf} · สีแดง = No Sales ตั้งแต่ 70%</p>
    </section>}

    <section className="fb-sec">
      <h2><b>3</b> สาเหตุหลัก</h2>
      <div className="fb-causes">{c.causes.map((x) => <div key={x.title} className="fb-card"><b>{x.title}</b><ul>{x.points.map((p) => <li key={p}>{p}</li>)}</ul></div>)}</div>
      <p className="fb-evidence">ผลที่เห็นในตัวเลข (PDT ณ 14 ธ.ค.): <b>{c.evidence}</b></p>
    </section>

    <section className="fb-sec">
      <h2><b>4</b> Action Plan พร้อมวันที่</h2>
      <div className="fb-tbox"><table className="fb-table fb-plan">
        <thead><tr><th className="l">วันที่</th><th className="l">Action</th><th className="l">ผู้รับผิดชอบ</th><th className="l">ตัวชี้วัด</th></tr></thead>
        <tbody>{c.plan.map(([d, a, o, k]) => <tr key={a}><td className="l fb-date">{d}</td><td className="l">{a}</td><td className="l">{o}</td><td className="l">{k}</td></tr>)}</tbody>
      </table></div>
      <h3>จุดตรวจผล</h3>
      <div className="fb-tbox"><table className="fb-table">
        <thead><tr><th className="l">ตัวชี้วัด</th><th>1–7 ธ.ค.</th><th>ล่าสุด (13–14 ธ.ค.)</th><th>15 ธ.ค.</th><th>22 ธ.ค.</th></tr></thead>
        <tbody>{c.follow.map(([k, a, now, b, d], i) => <tr key={k}><td className="l">{k}</td><td className="fb-r">{a}</td><td className={i === 0 ? "fb-r" : ""}>{i === 0 ? pct(ach) : now}</td><td>{b}</td><td>{d}</td></tr>)}</tbody>
      </table></div>
      <p className="fb-src">Action จากการสรุปกับทีมพื้นที่ BMA V และสรุป Feedback &amp; Action Plan พื้นที่ BMA5 (8 ธ.ค. 2026) · รอบ 1–13 ธ.ค. BMA V ยังเป็น Bottom จึงยังใช้แผนเดิมต่อ ตัวเลขในแผนอัปเดตเป็นข้อมูลล่าสุด (13–14 ธ.ค.) · วันที่และเป้าที่ 15 / 22 ธ.ค. เป็นค่าที่เสนอ</p>
    </section>

    {kind === "POST" && (() => {
      const P = POST_PLAN, z = { gap: 0, add: 0, lucky: 0, p599: 0, p499: 0, bundle: 0, plat: 0, sub: 0, rev: 0 };
      const tt = P.shops.reduce((o, x) => ({ gap: o.gap + x.gap, add: o.add + x.add, lucky: o.lucky + x.lucky, p599: o.p599 + x.p599, p499: o.p499 + x.p499, bundle: o.bundle + x.bundle, plat: o.plat + x.plat, sub: o.sub + x.sub, rev: o.rev + x.rev }), z);
      const lever: [string, string, number, number][] = [
        ["เบอร์มงคล (Postpaid)", `≈ ${fmt(P.price.lucky)}`, tt.lucky, tt.lucky * P.price.lucky], ["โปร 599 (Telesales / หน้าร้าน)", "599", tt.p599, tt.p599 * P.price.p599],
        ["โปร 499 (Telesales / แพ็กหนีน้ำ)", "499", tt.p499, tt.p499 * P.price.p499], ["Dtac Device Bundle รุ่นเริ่มต้น (Android)", "599", tt.bundle, tt.bundle * P.price.p599],
        ["iPhone + เบอร์ Platinum 1699", "1,699", tt.plat, tt.plat * P.price.plat]];
      const entry = P.skus.filter((k) => k.kind === "Entry"), iph = P.skus.filter((k) => k.kind === "iPhone");
      const projected = tot.actual + P.top5 * P.days;
      return <section className="fb-sec">
        <h2><b>4.1</b> แผนเพิ่มยอด Postpaid: แผนไหน · SKU ไหน · สาขาไหน <small>(14–31 ธ.ค. · คิดเป็น Revenue)</small></h2>
        <p className="fb-lead">ยอดรายวันตอนนี้เฉลี่ย {fmt(P.avg)} บาท/วัน แต่ถ้าจะถึงเป้าเดือนต้องทำ {fmt(P.fullNeed)} บาท/วัน ซึ่งสูงกว่าวันที่ดีที่สุดของเดือน ({fmt(P.best)}) จึงตั้งเป้าที่ทำได้จริง: ยกยอดรายวันให้ถึงค่าเฉลี่ย 5 วันที่ดีที่สุดของ ธ.ค. = <b>{fmt(P.top5)} บาท/วัน</b> (+{fmt(P.top5 - P.avg)} บาท/วัน, +{((P.top5 / P.avg - 1) * 100).toFixed(0)}%) → เพิ่ม ≈ <b>{fmt(tt.add)} บาท</b> ใน {P.days} วัน คิดเป็น Run Rate สิ้นเดือนราว <b>{pct(projected / tot.target)}</b> ของเป้า (ตอนนี้ {pct(ach)})</p>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">แผน</th><th>ราคา/Sub (บาท)</th><th>Sub ที่ต้องเพิ่ม</th><th>Sub/วัน</th><th>Revenue เพิ่ม (บาท)</th><th>บาท/วัน</th></tr></thead>
          <tbody>{lever.map(([n, pr, sub, rev]) => <tr key={n}><td className="l">{n}</td><td>{pr}</td><td><b>{fmt(sub)}</b></td><td>{fmt1(sub / P.days)}</td><td>{fmt(rev)}</td><td>{fmt(rev / P.days)}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">รวม</th><td></td><td>{fmt(tt.sub)}</td><td>{fmt1(tt.sub / P.days)}</td><td>{fmt(tt.rev)}</td><td>{fmt(tt.rev / P.days)}</td></tr></tfoot>
        </table></div>
        <h3>รายสาขา (เรียงตาม Gap มาก → น้อย)</h3>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">สาขา</th><th>Gap เต็ม (บาท)</th><th>Revenue ที่ต้องเพิ่ม (บาท)</th><th>Sub รวม</th><th>เบอร์มงคล</th><th>โปร 599</th><th>โปร 499</th><th>Bundle Android</th><th>iPhone + Platinum 1699</th><th>Revenue ตามแผน (บาท)</th></tr></thead>
          <tbody>{P.shops.map((x) => <tr key={x.shop}><td className="l">{x.shop}</td><td>{fmt(x.gap)}</td><td>{fmt(x.add)}</td><td><b>{x.sub}</b></td><td>{x.lucky}</td><td>{x.p599}</td><td>{x.p499}</td><td>{x.bundle}</td><td>{x.plat}</td><td>{fmt(x.rev)}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(tt.gap)}</td><td>{fmt(tt.add)}</td><td>{tt.sub}</td><td>{tt.lucky}</td><td>{tt.p599}</td><td>{tt.p499}</td><td>{tt.bundle}</td><td>{tt.plat}</td><td>{fmt(tt.rev)}</td></tr></tfoot>
        </table></div>
        <h3>SKU Device ที่ต้องดัน (ต่อ Bundle / iPhone + Platinum)</h3>
        <div className="fb-split">
          <div className="fb-tbox"><table className="fb-table">
            <thead><tr><th className="l">SKU</th><th>ขายแล้ว ธ.ค.</th><th>เป้าเพิ่ม (เครื่อง)</th><th>เครื่อง/วัน</th></tr></thead>
            <tbody>{[...entry, ...iph].map((k) => <tr key={k.sku} className={k.kind === "iPhone" ? "fb-me" : ""}><td className="l">{k.sku}{k.kind === "iPhone" ? " + Platinum 1699" : " (Bundle)"}</td><td>{fmt(k.sold)}</td><td><b>{k.units}</b></td><td>{fmt1(k.units / P.days)}</td></tr>)}</tbody>
          </table></div>
        </div>
        <h3>จำนวนเครื่องรายสาขา แยก SKU</h3>
        <div>
          <div className="fb-tbox"><table className="fb-table">
            <thead><tr><th className="l">สาขา</th>{entry.map((k) => <th key={k.sku}>{k.sku}</th>)}{iph.map((k) => <th key={k.sku}>{k.sku.replace("iPhone ", "iPH ").replace(" Pro Max", " PM")}</th>)}</tr></thead>
            <tbody>{P.shops.filter((x) => x.sku.some((v) => v > 0)).map((x) => <tr key={x.shop}><td className="l">{x.shop}</td>{x.sku.map((v, i) => <td key={i}>{v || "–"}</td>)}</tr>)}</tbody>
          </table></div>
        </div>
        <p className="fb-src">วิธีคำนวณ: เป้าที่ทำได้จริง = ยกยอดรายวันจากเฉลี่ย {fmt(P.avg)} เป็น {fmt(P.top5)} บาท/วัน (ค่าเฉลี่ย 5 วันที่ดีที่สุดของ ธ.ค.) กระจายให้สาขาตามสัดส่วน Gap · iPhone + Platinum 1699 = {pct(P.att)} ของยอดขาย iPhone ที่คาดไว้ในช่วงที่เหลือ (ขายอยู่ราว {fmt1(P.iphPace)} เครื่อง/วัน) ที่เหลือแปลงเป็น Sub ด้วยรายได้เฉลี่ย/Sub ของสาขา แล้วแบ่ง เบอร์มงคล (ตาม Gap จริงของสาขา) · ส่วนที่เหลือ โปร 599 : โปร 499 : Bundle Android = 50 : 30 : 20 (ค่าที่เสนอ ปรับได้) · SKU แบ่งตามสัดส่วนยอดขายจริง ธ.ค. · Revenue ตามแผน = Sub × ราคาแผน ± ปัดเศษ · ที่มา: Sales Summary / Device Model ณ 14 ธ.ค., Google Sheet ยอดร้าน 1–13 ธ.ค., Lucky Number 1–13 ธ.ค.</p>
      </section>;
    })()}
  </main>;
}
