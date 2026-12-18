"use client";

// หน้า Feedback Postpaid / Feedback TOL สำหรับนำเสนอผู้บริหาร: ยอดร้าน 1–17 ธ.ค. 2026 (ภาพนิ่ง ไม่เปลี่ยนตามข้อมูลรายวัน)
import shopJson from "./overview-shop.json";
import type { ShopData } from "./overview-data";
import tolJson from "./tol-data.json";

type TolRow = { name: string; tc: number; tr?: number; po: number; pn: number; co: number[]; ro: number[] };
const tolData = tolJson as unknown as Record<string, { asOf: string; days: number; connectDay: number; registerDay: number; shops: TolRow[] }>;

type Kind = "POST" | "TOL";
const shopData = shopJson as unknown as ShopData;
const DAYS = 17; // ยอดวันที่ 1–17 ธ.ค.
const fmt = (n: number) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
const fmt1 = (n: number) => new Intl.NumberFormat("th-TH", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const short = (s: string) => s.replace(/^True Shop (Station |at )?/, "").replace(/^Kiosk /, "");

// No Sales รายคนต่อร้าน (คนที่มีเป้า) จาก PDT By Indy ณ 14 ธ.ค. 2026: [ยังไม่มียอด, คนที่มีเป้า]
const NO_SALES: Record<Kind, Record<string, [number, number]>> = {
  POST: {
    "Kiosk Lotus's Ramindra": [0, 2], "True Shop Central Festival East Ville": [0, 16], "True Shop Central Rama 3": [0, 14], "True Shop Central Rama 9": [0, 6], "True Shop Central Rama 9 4Fl.": [0, 17], "True Shop Central World 4Fl.": [0, 21], "True Shop Emquartier": [0, 14], "True Shop Fortune Town 1Fl.": [0, 4], "True Shop Mahboon Krong 4Fl.": [0, 5], "True Shop Makro Sri Ayutthaya": [0, 2], "True Shop Silom Complex": [0, 7], "True Shop Station Lotus's Rama 4": [0, 2], "True Shop Supreme Complex (D)": [0, 3], "True Shop Terminal 21": [0, 6], "True Shop at Chamchuri Square 1": [1, 5],
  },
  TOL: {
    "Kiosk Lotus's Ramindra": [2, 2], "True Shop Central Festival East Ville": [1, 14], "True Shop Central Rama 3": [1, 12], "True Shop Central Rama 9": [0, 6], "True Shop Central Rama 9 4Fl.": [2, 15], "True Shop Central World 4Fl.": [6, 19], "True Shop Emquartier": [0, 13], "True Shop Fortune Town 1Fl.": [3, 4], "True Shop Mahboon Krong 4Fl.": [0, 5], "True Shop Makro Sri Ayutthaya": [1, 2], "True Shop Silom Complex": [2, 7], "True Shop Station Lotus's Rama 4": [0, 2], "True Shop Supreme Complex (D)": [0, 3], "True Shop Terminal 21": [0, 6], "True Shop at Chamchuri Square 1": [3, 5],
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

// Action เพิ่มยอด Postpaid ราย Plan × SKU × สาขา — ตั้งเป้าปิด Run Rate ≥ 80% · โปร 699 ขึ้นไป (ตัด 499) · ค่าที่เสนอ ปรับได้
const POST_PLAN = {
  days: 18, avg: 51501, newPace: 68419, best: 69514, target: 2376330, actual: 669515, att: 0.05, iphPace: 44.4, price: { p699: 699, plat: 1699, lucky: 699 },
  skus: [{"sku": "Galaxy A08", "sold": 198, "units": 37, "kind": "Entry"}, {"sku": "TECNO POP 20C", "sold": 74, "units": 14, "kind": "Entry"}, {"sku": "OPPO A6C", "sold": 21, "units": 4, "kind": "Entry"}, {"sku": "VIVO Y05", "sold": 16, "units": 0, "kind": "Entry"}, {"sku": "iPhone 18 Pro Max 256GB", "sold": 246, "units": 22, "kind": "iPhone"}, {"sku": "iPhone 18 Pro Max 512GB", "sold": 96, "units": 8, "kind": "iPhone"}, {"sku": "iPhone 18 Pro 256GB", "sold": 56, "units": 4, "kind": "iPhone"}, {"sku": "iPhone 17 Pro Max 256GB", "sold": 54, "units": 1, "kind": "iPhone"}] as { sku: string; sold: number; units: number; kind: string }[],
  shops: [{"shop": "Central Rama 9", "gap": 117329, "rr": 65648, "add": 45820, "lucky": 17, "p699": 38, "bundle": 9, "plat": 2, "sub": 66, "rev": 48134, "sku": [6, 2, 1, 0, 1, 1, 0, 0], "close": 113782, "target": 182977}, {"shop": "Central Rama 3", "gap": 116490, "rr": 154412, "add": 45492, "lucky": 13, "p699": 36, "bundle": 9, "plat": 4, "sub": 62, "rev": 47338, "sku": [6, 2, 1, 0, 2, 1, 1, 0], "close": 201750, "target": 270902}, {"shop": "Central World 4Fl.", "gap": 93653, "rr": 263272, "add": 36574, "lucky": 15, "p699": 10, "bundle": 3, "plat": 11, "sub": 39, "rev": 38261, "sku": [2, 1, 0, 0, 6, 2, 2, 1], "close": 301533, "target": 356925}, {"shop": "Central Festival East Ville", "gap": 91975, "rr": 179878, "add": 35918, "lucky": 31, "p699": 10, "bundle": 3, "plat": 5, "sub": 49, "rev": 39251, "sku": [2, 1, 0, 0, 3, 1, 1, 0], "close": 219129, "target": 271852}, {"shop": "Mahboon Krong 4Fl.", "gap": 82877, "rr": 77525, "add": 32365, "lucky": 0, "p699": 32, "bundle": 8, "plat": 3, "sub": 43, "rev": 33057, "sku": [5, 2, 1, 0, 2, 1, 0, 0], "close": 110582, "target": 160402}, {"shop": "Emquartier", "gap": 73986, "rr": 211887, "add": 28893, "lucky": 0, "p699": 28, "bundle": 7, "plat": 3, "sub": 38, "rev": 29562, "sku": [5, 2, 0, 0, 2, 1, 0, 0], "close": 241449, "target": 285873}, {"shop": "Silom Complex", "gap": 70341, "rr": 70101, "add": 27470, "lucky": 4, "p699": 27, "bundle": 7, "plat": 1, "sub": 39, "rev": 28261, "sku": [5, 2, 0, 0, 1, 0, 0, 0], "close": 98362, "target": 140441}, {"shop": "Chamchuri Square 1", "gap": 52516, "rr": 38497, "add": 20509, "lucky": 0, "p699": 22, "bundle": 5, "plat": 1, "sub": 28, "rev": 20572, "sku": [3, 1, 1, 0, 1, 0, 0, 0], "close": 59069, "target": 91013}, {"shop": "Terminal 21", "gap": 24729, "rr": 170130, "add": 9657, "lucky": 0, "p699": 10, "bundle": 2, "plat": 1, "sub": 13, "rev": 10087, "sku": [1, 1, 0, 0, 1, 0, 0, 0], "close": 180217, "target": 194859}, {"shop": "Supreme Complex (D)", "gap": 17763, "rr": 13130, "add": 6937, "lucky": 4, "p699": 6, "bundle": 1, "plat": 0, "sub": 11, "rev": 7689, "sku": [1, 0, 0, 0, 0, 0, 0, 0], "close": 20819, "target": 30892}, {"shop": "Central Rama 9 4Fl.", "gap": 15370, "rr": 307811, "add": 6002, "lucky": 0, "p699": 2, "bundle": 0, "plat": 3, "sub": 5, "rev": 6495, "sku": [0, 0, 0, 0, 2, 1, 0, 0], "close": 314306, "target": 323181}, {"shop": "Lotus's Ramindra", "gap": 7978, "rr": 3904, "add": 3116, "lucky": 2, "p699": 2, "bundle": 1, "plat": 0, "sub": 5, "rev": 3495, "sku": [1, 0, 0, 0, 0, 0, 0, 0], "close": 7399, "target": 11882}, {"shop": "Fortune Town 1Fl.", "gap": 7758, "rr": 26224, "add": 3030, "lucky": 3, "p699": 0, "bundle": 0, "plat": 1, "sub": 4, "rev": 3796, "sku": [0, 0, 0, 0, 1, 0, 0, 0], "close": 30020, "target": 33982}, {"shop": "Makro Sri Ayutthaya", "gap": 4794, "rr": 4474, "add": 1872, "lucky": 4, "p699": 0, "bundle": 0, "plat": 0, "sub": 4, "rev": 2796, "sku": [0, 0, 0, 0, 0, 0, 0, 0], "close": 7270, "target": 9268}, {"shop": "Lotus's Rama 4", "gap": 2236, "rr": 9646, "add": 873, "lucky": 0, "p699": 2, "bundle": 0, "plat": 0, "sub": 2, "rev": 1398, "sku": [0, 0, 0, 0, 0, 0, 0, 0], "close": 11044, "target": 11882}] as unknown as { shop: string; target: number; rr: number; add: number; lucky: number; p699: number; bundle: number; plat: number; sub: number; rev: number; close: number; sku: number[] }[],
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
      { type: "RR_Multi", people: 58, target: 22397, pdt: 8808, ach: 0.393, noSales: 1, low: 48 },
      { type: "RR_ITF", people: 21, target: 38667, pdt: 19777, ach: 0.511, noSales: 0, low: 12 },
      { type: "RR_ITF_Apple", people: 9, target: 45000, pdt: 23513, ach: 0.522, noSales: 0, low: 5 },
      { type: "Ret_chpn_1", people: 36, target: 16000, pdt: 11703, ach: 0.731, noSales: 0, low: 13 },
      { type: "BMA V รวม", people: 124, target: 24935, pdt: 12573, ach: 0.504, noSales: 1, low: 78 },
      { type: "เฉลี่ย 15 Area", people: 1592, target: 20780, pdt: 15070, ach: 0.725, noSales: 154, low: 589 },
    ],
    pdtRank: "PDT Revenue 12,573 บาท/คน อันดับ 13 จาก 15 Area · กลุ่ม RR_Multi ฉุดหลัก",
    push: ["RR_Multi 58 คน PDT 8,808 → 13,000 บาท/คน ภายใน 20 ธ.ค.", "No Sales 1 คน (ไม่นับลาคลอด/ลาป่วย/ลาออก/พนักงานใหม่ 4 คน) → 0 คน ภายใน 20 ธ.ค.", "ต่ำกว่า 50% ของเป้า 78 คน (จาก 65) → ไม่เกิน 40 คน ภายใน 20 ธ.ค."],
    causes: [
      { title: "1 · ลูกค้าและหน้าร้านไม่เอื้อต่อการขาย", points: [
        "ย่านออฟฟิศ ลูกค้าหยุดเสาร์–อาทิตย์ ยอดวันหยุด (5–6, 12–13 ธ.ค.) เฉลี่ย 46,996 บาท/วัน เทียบ 53,504 บาท/วันในวันทำงาน",
        "กลุ่มผู้สูงอายุและผู้ใช้ซิมรายปีมาก"] },
    ],
    evidence: "RR_Multi ทำได้ 39.3% ของเป้ารายคน และ 48 จาก 58 คนต่ำกว่า 50% ของเป้า (BMA V รวม 50.4% เฉลี่ย 15 Area 72.5% · ไม่นับพนักงานลา/ลาออก/ใหม่ 4 คน)",
    plan: [
      ["14–20 ธ.ค. → ทุกวัน", "Telesales ฐานลูกค้าเดิม: โปร 699 ขึ้นไป (รวมโปรหนีน้ำ), เบอร์มงคล, iPhone + Platinum 1699", "RM / ทีมขายหน้าร้าน", "สายโทร/คน/วัน · Revenue ที่ปิดได้"],
      ["14–20 ธ.ค. → ทุกสิ้นวัน", "ติดตาม CFR Indy รายคนทุกสิ้นวัน", "RM", "No Sales 1 (14 ธ.ค.) → 0 คน ภายใน 20 ธ.ค."],
      ["14–20 ธ.ค.", "เบอร์มงคล: เสนอเบอร์มงคลกับลูกค้า Postpaid ทุกราย · เร่ง Central Festival East Ville (No Sales 4 จาก 16) และ RR_Multi 20 คนที่ยังไม่มียอดให้ได้ยอดแรก", "RM / ทีมขายหน้าร้าน", "No Sales เบอร์มงคล 25 (13 ธ.ค.) → ≤20 (20 ธ.ค.)"],
      ["14–20 ธ.ค.", "หัวหน้างานประกบกลุ่ม Bottom และ Multi-skill", "RM", "PDT RR_Multi 8,808 (14 ธ.ค.) → 13,000 บาท/คน (20 ธ.ค.)"],
      ["14–20 ธ.ค. → ทุกวัน", "เสนอ Device Bundle + โปร 699 พร้อมตั้งเป้ากับ PC ในร้าน (A08, POP 20)", "RM / ทีมขายหน้าร้าน", "ยอด Device Bundle ต่อวัน"],
    ],
    follow: [["%RR Revenue", "69.9%", "", "80%", "90%"], ["No Sales (คน)", "9", "1", "0", "0"], ["PDT RR_Multi (บาท/คน)", "8,836", "8,808", "11,000", "13,000"], ["เบอร์มงคล No Sales (คน)", "63 (1–6 ธ.ค.)", "25", "≤22", "≤20"]],
  },
  TOL: {
    title: "TrueOnline (TOL)", unit: "Link", unitLong: "Qty (Link)",
    rank: { area: "75.4%", areaAvg: "90.5%", second: "UPC – Upper North 78.7%", third: "BMA II – South West 81.7%", kpi: "%Ach QTY", overall: "อันดับรวม 14 / 15 (Postpaid · Device · GIA · TOL)" },
    pdtNote: "PDT = Run Rate ต่อคน (Link/คน/เดือน) · %ACH = Run Rate ÷ เป้ารายคน",
    pdt: [
      { type: "RR_Multi", people: 58, target: 6.9, pdt: 2.8, ach: 0.4, noSales: 19, low: 42 },
      { type: "RR_ITF", people: 21, target: 9.0, pdt: 5.7, ach: 0.633, noSales: 0, low: 12 },
      { type: "Ret_chpn_1", people: 36, target: 7.0, pdt: 4.8, ach: 0.685, noSales: 2, low: 14 },
      { type: "BMA V รวม", people: 115, target: 7.3, pdt: 3.9, ach: 0.538, noSales: 21, low: 68 },
      { type: "เฉลี่ย 15 Area", people: 1550, target: 6.6, pdt: 5.0, ach: 0.756, noSales: 302, low: 682 },
    ],
    pdtRank: "No Sales 21 จาก 115 คน (18%) · PDT 3.9 Link/คน อันดับ 12 จาก 15 Area",
    push: ["No Sales 60 (7 ธ.ค.) → 21 คน (14 ธ.ค.) ผ่านเป้า ≤40 / ≤25 แล้ว · รักษาและลดต่อ", "PDT 3.9 → 5.0 Link/คน (เท่าค่าเฉลี่ยประเทศ) ภายใน 20 ธ.ค.", "RR_Multi 19 คนที่ยังไม่มียอด ต้องได้ยอดแรกก่อน"],
    causes: [
      { title: "1 · โครงข่ายพื้นที่: ติดตั้งไม่ได้ ลูกค้าย้ายไปคู่แข่ง", points: [
        "คู่สายเต็ม (Port Full) ในบางโซน เช่น สุขุมวิท, พระราม 4",
        "อาคารระบบสายเคเบิล (91) เสียซ้ำทุก 3–5 วัน และอาคารที่ปิดระบบรอนำสายลงดิน / รอ On-service Fiber ทำให้ลูกค้าเดิมและใหม่ใช้งานไม่ได้ ย้ายไปคู่แข่งทันที",
        "ฐานลูกค้าเดิมส่วนใหญ่โปรไฟล์เต็มเพดาน ทำ Upsell ต่อได้ยาก"] },
      { title: "2 · ข้อมูลหน้าร้านและทักษะพนักงาน", points: [
        "หน้าร้านไม่มี Dashboard แจ้งสถานะอาคารที่ปิดปรับปรุงล่วงหน้า รับเคสที่ติดตั้งไม่ได้แล้วต้องเสียเวลายกเลิก และข้อมูลใน Power BI ไม่อัปเดต",
        "ยังหาและตรวจสอบคู่สายหน้าร้านไม่แม่น"] },
    ],
    evidence: "No Sales 21 จาก 115 คน · RR_Multi 40.0% ของเป้ารายคน · 68 คนต่ำกว่า 50% · ยอดวันหยุดเหลือ 11 จาก 18 Link/วัน (BMA V รวม 53.8% เฉลี่ย 15 Area 75.6% · ไม่นับพนักงานลา/ลาออก/ใหม่ 4 คน)",
    plan: [
      ["14–20 ธ.ค. → ทุกวัน", "Upsell TOL กับลูกค้า Counter Service ทุกราย เสนอโปรใหม่ 579 (เน็ต+กล่องทีวี) และส่งลิงก์ TOL ทุกวัน · Telesales ฐานลูกค้าเดิมเฉพาะช่วงว่าง", "RM / ทีมขายหน้าร้าน", "ลูกค้า Service ที่เสนอ TOL · Link ที่ปิด/วัน"],
      ["14–20 ธ.ค. → ทุกสิ้นวัน", "ติดตาม CFR Indy รายคน เริ่มจาก RR_Multi 19 คนที่ยังไม่มียอด · ซอยเป้าเป็นรายวันและโค้ชรายคนเพื่อไม่ให้ถอดใจ", "RM", "No Sales 21 (14 ธ.ค.) → เป้า ≤15 (20 ธ.ค.)"],
      ["14–20 ธ.ค.", "ประกบสาขาที่ยังเป็นศูนย์ (Lotus’s Ramindra ยอด 0 ณ 13 ธ.ค.) ให้ได้ยอดแรก", "RM", "ทุกสาขามียอด ≥1 (เหลือ Lotus’s Ramindra)"],
      ["14–20 ธ.ค.", "อบรมพนักงานหน้าสาขาเรื่องตรวจสอบและหาคู่สาย TOL ให้แม่นยำ", "RM", "พนักงานผ่านอบรมครบ"],
      ["14–20 ธ.ค.", "จัดทำ Area Watchlist: รายชื่ออาคารคู่สายเต็มและอาคารที่ปิดระบบเคเบิลรอนำสายลงดิน แจ้งหน้าร้านให้เช็กสถานะ Fiber ก่อนรับสมัครทุกครั้ง", "FC / ทีม Network / Data Support", "เคสยกเลิกเพราะติดตั้งไม่ได้ลดลง"],
    ],
    follow: [["%RR (Link)", "67.2%", "", "80%", "90%"], ["No Sales (คน)", "60", "21", "≤18", "≤15"], ["PDT (Link/คน)", "3.3", "3.9", "4.0", "5.0"]],
  },
};

const needDay90 = (t: { target: number; actual: number }, g: number, dl: number) => (g * t.target - t.actual) / dl;

// Performance-TrueOnline (kittiphanaum.github.io/Performance-TrueOnline) ณ 14 ธ.ค. 2026: [สาขา, Type, เป้า, Connect, %ACH, GAP, Pending Install Dec, Pending Jan, RR Achieve, %ACH RR, Gap RR, MOM, เฉลี่ย Connect/วัน, Connect/วัน ถึงเป้า 100%]
const TOL_PERF: [string, string, number, number, number, number, number, number, number, number, number, number, number, number][] = [
  ["True Shop Terminal 21", "Matching", 62, 23, 0.373, -39, 5, 0, 51, 0.827, -11, 0.34, 2, 2.3],
  ["True Shop Central Rama 9 4Fl.", "Matching", 99, 45, 0.452, -54, 7, 0, 100, 1.002, 0, 0.246, 3, 3.2],
  ["True Shop Central Rama 9", "Matching", 36, 16, 0.445, -20, 1, 0, 35, 0.986, -1, 0.074, 1, 1.2],
  ["True Shop Fortune Town 1Fl.", "Non Matching", 14, 1, 0.07, -13, 1, 0, 2, 0.154, -12, -0.754, 0, 0.8],
  ["True Shop Station Lotus's Rama 4", "Non Matching", 3, 2, 0.61, -1, 0, 0, 4, 1.35, 1, 0.107, 0, 0.1],
  ["True Shop Central World 4Fl.", "Matching", 78, 21, 0.269, -57, 6, 0, 47, 0.596, -32, -0.17, 2, 3.4],
  ["True Shop Central Rama 3", "Matching", 74, 19, 0.258, -55, 9, 0, 42, 0.571, -32, 0.169, 1, 3.2],
  ["True Shop Central Festival East Ville", "Matching", 77, 29, 0.377, -48, 10, 0, 64, 0.836, -13, -0.056, 2, 2.8],
  ["True Shop Emquartier", "Matching", 93, 35, 0.377, -58, 14, 0, 78, 0.834, -15, 0.192, 3, 3.4],
  ["True Shop Mahboon Krong 4Fl.", "Non Matching", 24, 10, 0.416, -14, 0, 0, 22, 0.921, -2, 0.23, 1, 0.8],
  ["True Shop Silom Complex", "Non Matching", 30, 8, 0.27, -22, 1, 0, 18, 0.597, -12, -0.291, 1, 1.3],
  ["True Shop at Chamchuri Square 1", "Non Matching", 16, 2, 0.128, -14, 2, 1, 4, 0.282, -11, -0.631, 0, 0.8],
  ["Kiosk Lotus's Ramindra", "Non Matching", 3, 0, 0, -3, 1, 0, 0, 0, -3, -1, 0, 0.2],
  ["True Shop Makro Sri Ayutthaya", "Non Matching", 5, 1, 0.212, -4, 0, 0, 2, 0.47, -2, -0.446, 0, 0.2],
  ["True Shop Supreme Complex (D)", "COCO", 7, 3, 0.461, -4, 0, 0, 7, 1.02, 0, 0.661, 0, 0.2],
];

// ยอดตั้งแต่เริ่มแผน: [สาขา, Connect 14 ธ.ค., Connect 15 ธ.ค., Register 14 ธ.ค., Register 15 ธ.ค.] — 14 ธ.ค. จากไฟล์ Data_TOL_1-14_Dec.xlsx (FLAG_KPI = KPI · Register ไม่นับสถานะ Un-Complete) · 15 ธ.ค. จากหน้า Performance-TrueOnline
const TOL_PLAN: [string, number, number, number, number][] = [
  ["True Shop Terminal 21", 2, 1, 3, 3],
  ["True Shop Central Rama 9 4Fl.", 3, 3, 1, 6],
  ["True Shop Central Rama 9", 2, 1, 1, 0],
  ["True Shop Fortune Town 1Fl.", 0, 1, 1, 0],
  ["True Shop Station Lotus's Rama 4", 0, 0, 0, 1],
  ["True Shop Central World 4Fl.", 1, 3, 2, 3],
  ["True Shop Central Rama 3", 1, 0, 1, 2],
  ["True Shop Central Festival East Ville", 3, 1, 4, 1],
  ["True Shop Emquartier", 5, 6, 5, 3],
  ["True Shop Mahboon Krong 4Fl.", 2, 0, 0, 1],
  ["True Shop Silom Complex", 0, 0, 0, 4],
  ["True Shop at Chamchuri Square 1", 0, 0, 0, 1],
  ["Kiosk Lotus's Ramindra", 0, 0, 0, 0],
  ["True Shop Makro Sri Ayutthaya", 0, 0, 0, 0],
  ["True Shop Supreme Complex (D)", 0, 0, 0, 0],
];

// ยอดรายวัน BMA V ธ.ค. 1–15: Connect (นับ KPI) / Register (KPI ไม่นับ Un-Complete) — 1–14 ธ.ค. จากไฟล์ Data_TOL_1-14_Dec.xlsx · 15 ธ.ค. จากหน้า Performance-TrueOnline
const TOL_DAILY = {
  connect: [20, 16, 11, 17, 9, 6, 12, 28, 27, 10, 17, 18, 5, 19, 16],
  register: [14, 19, 21, 18, 17, 17, 19, 22, 20, 20, 15, 20, 7, 18, 25],
  weekend: [5, 6, 12, 13],
};

function DailyChart({ nov }: { nov: number[] }) {
  const W = 1000, H = 300, L = 36, R = 16, T = 16, B = 30, N = 15;
  const mx = Math.max(30, ...TOL_DAILY.connect, ...TOL_DAILY.register, ...nov);
  const x = (d: number) => L + (d - 1) * (W - L - R) / (N - 1), y = (v: number) => T + (1 - v / mx) * (H - T - B);
  const line = (a: number[]) => a.map((v, i) => `${i ? "L" : "M"}${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const bw = (W - L - R) / (N - 1);
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img" aria-label="ยอดรายวัน Connect vs Register">
    {TOL_DAILY.weekend.filter((d) => d <= N).map((d) => <rect key={d} x={x(d) - bw / 2} y={T} width={bw} height={H - T - B} fill="#eef0f3" />)}
    {[0, 10, 20, 30].filter((g) => g <= mx).map((g) => <g key={g}><line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="#e3e8ee" /><text x={L - 6} y={y(g) + 4} fontSize="11" textAnchor="end" fill="#6b7785">{g}</text></g>)}
    <line x1={x(14)} x2={x(14)} y1={T} y2={H - B} stroke="#7a5af8" strokeDasharray="4 3" /><text x={x(14) - 4} y={T + 10} fontSize="11" textAnchor="end" fill="#7a5af8">เริ่มแผน 14 ธ.ค.</text>
    <path d={line(nov.slice(0, N))} fill="none" stroke="#9aa8b8" strokeWidth="2" strokeDasharray="5 4" />
    <path d={line(TOL_DAILY.register)} fill="none" stroke="#10a7e6" strokeWidth="2.5" />
    <path d={line(TOL_DAILY.connect)} fill="none" stroke="#e5302f" strokeWidth="2.5" />
    {TOL_DAILY.register.map((v, i) => <g key={"r" + i}><circle cx={x(i + 1)} cy={y(v)} r="3.5" fill="#10a7e6" /><text x={x(i + 1)} y={y(v) - 8} fontSize="11" textAnchor="middle" fill="#10a7e6">{v}</text></g>)}
    {TOL_DAILY.connect.map((v, i) => <g key={"c" + i}><circle cx={x(i + 1)} cy={y(v)} r="3.5" fill="#e5302f" /><text x={x(i + 1)} y={y(v) + 16} fontSize="11" textAnchor="middle" fill="#e5302f">{v}</text></g>)}
    {Array.from({ length: N }, (_, i) => <text key={i} x={x(i + 1)} y={H - 10} fontSize="11" textAnchor="middle" fill="#6b7785">{i + 1}/12</text>)}
  </svg>;
}

// Migrate รายวัน 1–16 ธ.ค. 2026 รายสาขา (จากตาราง Pivot ที่ผู้ใช้ส่ง) [shop, qty[16], net[16]]
const MIGRATE: [string, number[], number[]][] = [
  ["Central Festival East Ville", [1, 5, 1, 0, 2, 4, 2, 4, 2, 2, 1, 3, 2, 4, 4, 3], [599, 3145, 1199, 0, 419, 2497, 698, 1596, 1298, 2598, 1199, 1297, 1298, 2796, 1676, 1718]],
  ["Central Rama 9 4Fl.", [4, 6, 5, 1, 4, 3, 3, 1, 3, 3, 0, 4, 3, 1, 5, 2], [1656, 3144, 3385, 199, 1596, 1397, 2697, 479, 2197, 1198, 0, 1436, 1347, 399, 1802, 1598]],
  ["Central Rama 3", [2, 6, 2, 3, 3, 3, 3, 0, 2, 1, 1, 0, 0, 4, 1, 1], [1623, 3894, 998, 1598, 1598, 1247, 1197, 0, 799, 524, 599, 0, 0, 2317, 599, 349]],
  ["Central Rama 9", [0, 1, 1, 1, 0, 3, 0, 2, 0, 0, 2, 0, 0, 1, 1, 1], [0, 399, 299, 599, 0, 1577, 0, 1048, 0, 0, 1298, 0, 0, 399, 599, 699]],
  ["Emquartier", [1, 0, 4, 1, 4, 1, 3, 1, 0, 3, 0, 1, 1, 1, 1, 0], [550, 0, 2896, 599, 1697, 1199, 1498, 599, 0, 1548, 0, 499, 1499, 499, 499, 0]],
  ["Central World 4Fl.", [1, 2, 2, 1, 0, 3, 1, 1, 2, 1, 3, 0, 0, 2, 1, 1], [1299, 1398, 998, 399, 0, 1597, 399, 499, 1143, 1299, 1397, 0, 0, 898, 399, 599]],
  ["Silom Complex", [1, 2, 1, 1, 0, 2, 0, 0, 0, 2, 1, 3, 0, 2, 0, 1], [499, 758, 399, 399, 0, 758, 0, 0, 0, 729, 599, 1297, 0, 1298, 0, 399]],
  ["Terminal 21", [1, 1, 1, 1, 2, 1, 3, 0, 0, 0, 2, 1, 1, 0, 0, 1], [499, 1199, 1199, 499, 919, 499, 1897, 0, 0, 0, 899, 1199, 399, 0, 0, 599]],
  ["Mahboon Krong 4Fl.", [1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 3, 0, 0], [599, 599, 0, 0, 0, 399, 0, 599, 0, 0, 599, 0, 0, 1337, 0, 0]],
  ["Supreme Complex (D)", [2, 1, 0, 1, 1, 1, 0, 1, 1, 2, 0, 1, 0, 2, 0, 0], [998, 339, 0, 339, 399, 339, 0, 399, 399, 738, 0, 599, 0, 1048, 0, 0]],
  ["Chamchuri Square 1", [0, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 1], [0, 0, 449, 600, 0, 0, 0, 0, 0, 0, 0, 0, 339, 0, 998, 339]],
  ["Station Lotus's Rama 4", [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 1, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 300, 650, 0, 0, 300, 0, 0, 0]],
  ["Fortune Town 1Fl.", [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 339, 0, 0, 479, 0, 0, 0, 0]],
  ["Makro Sri Ayutthaya", [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 339, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Kiosk Lotus's Ramindra", [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]];
// ยอดขายโปรหนีน้ำ (แคมเปญโค้ด + CUSTOM_SUBMODEL) BMA V ณ 15 ธ.ค. 2026 จากตารางที่ผู้ใช้ส่ง: [สาขา, เป้า 1–31, QTY 1–15, NET บาท, QTY วันนี้ 15/12, NET วันนี้]
const WATER: [string, number, number, number, number, number][] = [
  ["Mahboon Krong 4Fl.", 6, 3, 3397, 0, 0], ["Central World 4Fl.", 20, 3, 4297, 1, 1299], ["Central Rama 3", 20, 3, 6297, 0, 0],
  ["Central Festival East Ville", 25, 3, 3997, 0, 0], ["Terminal 21", 9, 1, 799, 0, 0], ["Central Rama 9 4Fl.", 23, 2, 2598, 1, 1299],
  ["Silom Complex", 12, 1, 1299, 0, 0], ["Central Rama 9", 10, 0, 0, 0, 0], ["Emquartier", 14, 0, 0, 0, 0],
  ["at Chamchuri Square 1", 6, 0, 0, 0, 0], ["Supreme Complex (D)", 3, 0, 0, 0, 0], ["Fortune Town 1Fl.", 4, 0, 0, 0, 0],
  ["Station Lotus's Rama 4", 3, 0, 0, 0, 0], ["Kiosk Lotus's Ramindra", 2, 0, 0, 0, 0], ["Makro Sri Ayutthaya", 3, 0, 0, 0, 0],
];

function DailyBars({ daily, avg, togo, days, unit, compact, bar }: { daily: number[]; avg: number; togo: number; days: number; unit: string; compact: boolean; bar: string }) {
  const W = 1000, H = 300, L = 48, R = 14, T = 18, B = 30, N = days, D = daily.length;
  const mx = Math.max(togo, ...daily) * 1.15 || 1;
  const bw = (W - L - R) / N, x = (d: number) => L + (d - 1) * bw, y = (v: number) => T + (1 - v / mx) * (H - T - B);
  const f = (v: number) => (compact ? (v / 1000).toFixed(0) + "k" : String(Math.round(v)));
  const wk = (d: number) => { const w = new Date(2026, 11, d).getDay(); return w === 0 || w === 6; };
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img" aria-label="ยอดขายรายวันและ To go">
    {Array.from({ length: N }, (_, i) => i + 1).filter(wk).map((d) => <rect key={d} x={x(d)} y={T} width={bw} height={H - T - B} fill="#f1f3f6" />)}
    {[0, 0.5, 1].map((g) => <g key={g}><line x1={L} x2={W - R} y1={y(mx / 1.15 * g)} y2={y(mx / 1.15 * g)} stroke="#e3e8ee" /><text x={L - 6} y={y(mx / 1.15 * g) + 4} fontSize="11" textAnchor="end" fill="#6b7785">{f(mx / 1.15 * g)}</text></g>)}
    {daily.map((v, i) => <g key={i}><rect x={x(i + 1) + 3} y={y(v)} width={bw - 6} height={H - B - y(v)} rx="2" fill={v >= togo ? "#2f9e6b" : bar} /><text x={x(i + 1) + bw / 2} y={y(v) - 4} fontSize="10" textAnchor="middle" fill="#445">{f(v)}</text></g>)}
    <line x1={L} x2={x(D + 1)} y1={y(avg)} y2={y(avg)} stroke="#8a94a6" strokeDasharray="5 4" /><text x={x(D + 1) + 6} y={y(avg) + 4} fontSize="11" fill="#6b7785">เฉลี่ยตอนนี้ {f(avg)}/วัน</text>
    <line x1={x(D + 1)} x2={W - R} y1={y(togo)} y2={y(togo)} stroke="#e5302f" strokeWidth="3" /><line x1={L} x2={W - R} y1={y(togo)} y2={y(togo)} stroke="#e5302f" strokeWidth="1" strokeDasharray="2 4" />
    <text x={W - R - 4} y={y(togo) - 6} fontSize="12" fontWeight="700" textAnchor="end" fill="#e5302f">To go ต้องทำ {f(togo)}/วัน ({unit}) ตั้งแต่ {D + 1} ธ.ค.</text>
    {Array.from({ length: N }, (_, i) => <text key={i} x={x(i + 1) + bw / 2} y={H - 10} fontSize="10" textAnchor="middle" fill={i + 1 > D ? "#b0b8c4" : "#6b7785"}>{i + 1}</text>)}
  </svg>;
}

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

  return <main className={`ov-page fb-page ${isTol ? "fb-tol" : "fb-post"}`}>
    <header className="ov-hero">
      <div><span>BMAV-CENTRAL • FEEDBACK • ยอด 1–17 ธ.ค. 2026</span><h1>Feedback {c.title}</h1>
        <p>ผลงานเทียบเป้า → สาเหตุหลัก → Action พร้อมวันที่ • มุม {c.unitLong}</p></div>
      <div className="ov-actions">
        <a href={other === "POST" ? "#/feedback-post" : "#/feedback-tol"}>Feedback {other === "POST" ? "Postpaid" : "TOL"} →</a>
        <a href="#/">กลับ Dashboard</a>
      </div>
    </header>

    <section className="fb-sec">
      <h2><b>1</b> ผลงานเทียบเป้า</h2>
      <div className="fb-rank">
        <div><small>อันดับใน 15 Area ({c.rank.kpi} · ณ 1–13 ธ.ค.)</small><strong>15 / 15</strong><span>BMA V {c.rank.area} · 15 Area {c.rank.areaAvg} · {c.rank.overall}</span></div>
        <p>Bottom 3: <b>BMA V – Central {c.rank.area}</b> › {c.rank.second} › {c.rank.third}</p>
      </div>
      <div className="fb-kpis">
        <div><small>เป้าเดือน ({c.unit})</small><strong>{fmt(tot.target)}</strong></div>
        <div><small>ยอดจริง 1–{DAYS} ธ.ค.</small><strong>{fmt(tot.actual)}</strong><span>{pct(tot.actual / tot.target)} ของเป้า</span></div>
        <div className="fb-bad"><small>Run Rate สิ้นเดือน</small><strong>{pct(ach)}</strong><span>{fmt(tot.rr)} {c.unit}</span></div>
        <div className="fb-bad"><small>Gap ถึงเป้า (RR)</small><strong>{fmt(gap)}</strong><span>{c.unit}</span></div>
        <div><small>ต้องทำต่อวัน ({DAYS + 1}–31 ธ.ค.)</small><strong>{fmt(needDay)}</strong><span>ตอนนี้ {fmt(perDay)}/วัน (+{((needDay / perDay - 1) * 100).toFixed(0)}%)</span></div>
        <div className={mom !== null && mom < 0 ? "fb-bad" : ""}><small>MoM (RR เทียบยอดจริง พ.ย.)</small><strong>{mom === null ? "—" : `${mom >= 0 ? "+" : "−"}${Math.abs(mom * 100).toFixed(1)}%`}</strong><span>ยอดรายวัน: {daily.map((v) => fmt(v)).join(" · ")}</span></div>
      </div>
      <h3>ยอดขายรายวัน และ To go ตั้งแต่ {DAYS + 1} ธ.ค.</h3>
      <div className="fb-tbox" style={{ padding: 8 }}>
        <div style={{ display: "flex", gap: 16, fontSize: 12, flexWrap: "wrap", marginBottom: 4 }}><span style={{ color: "#2f9e6b" }}>■ วันที่ทำได้ ≥ To go</span><span style={{ color: isTol ? "#4a90d9" : "#e8803f" }}>■ วันที่ต่ำกว่า To go</span><span style={{ color: "#e5302f" }}>━ To go ต่อวัน ({fmt(needDay)} {c.unit})</span><span style={{ color: "#7a8794" }}>▮ เสาร์–อาทิตย์</span></div>
        <DailyBars daily={daily} avg={perDay} togo={needDay} days={month.days} unit={c.unit} compact={!isTol} bar={isTol ? "#4a90d9" : "#e8803f"} />
        <p className="fb-src" style={{ margin: "4px 0 0" }}>To go = (เป้าเดือน − ยอดจริง 1–{DAYS}) ÷ {daysLeft} วันที่เหลือ ({DAYS + 1}–31 ธ.ค.) · ตอนนี้ทำได้เฉลี่ย {fmt(perDay)} {c.unit}/วัน ต้องเพิ่มอีก {((needDay / perDay - 1) * 100).toFixed(0)}% เพื่อถึงเป้า 100%</p>
      </div>
      {isTol && <><h3>TOL Connect · Register · Pending</h3>
      <div className="fb-kpis">
        <div><small>Register 1–{rDay} ธ.ค. (เป้า {fmt(tolTot.tr)})</small><strong>{fmt(tolTot.r)} Link</strong><span>Run Rate {pct(tolRR(tolTot.r, tolTot.tr, rDay))} ของเป้า Register</span></div>
        <div className={tolRR(tolTot.c, tolTot.tc, cDay) < 0.85 ? "fb-bad" : ""}><small>Connect 1–{cDay} ธ.ค. (เป้า {fmt(tolTot.tc)})</small><strong>{fmt(tolTot.c)} Link</strong><span>Run Rate {pct(tolRR(tolTot.c, tolTot.tc, cDay))} ของเป้า Connect</span></div>
        <div className="fb-bad"><small>Pending รอติดตั้ง (ณ {pendDate})</small><strong>{fmt(tolTot.pend)} Link</strong><span>ต้องตามนัดติดตั้งให้จบเพื่อเปลี่ยนเป็น Connect</span></div>
      </div></>}
      <h3>รายสาขา · {below50} สาขาต่ำกว่า 50%</h3>
      <div className="fb-tbox"><table className="fb-table">
        <thead><tr><th className="l">สาขา</th><th>เป้า ({c.unit})</th><th>ยอด 1–{DAYS} ธ.ค.</th><th>Run Rate</th><th>%RR</th><th>To go/วัน ({DAYS + 1}–31)</th>{isTol && <><th>Register 1–{rDay}</th><th>Connect 1–{cDay}</th><th>Pending</th></>}<th>No Sales รายคน (ณ 14 ธ.ค.)</th></tr></thead>
        <tbody>{shops.map((s) => {
          const ns = NO_SALES[kind][s.name];
          return <tr key={s.name}><td className="l">{short(s.name)}</td><td>{fmt(s.target)}</td><td>{fmt(s.actual)}</td><td>{fmt(s.rr)}</td>
            <td className={s.ach < 0.5 ? "fb-r" : s.ach >= 0.9 ? "fb-g" : ""}>{pct(s.ach)}</td><td><b>{fmt(Math.ceil(Math.max(0, s.target - s.actual) / daysLeft - 1e-9))}</b></td>
            {isTol && (() => { const x = tolShop.get(s.name); return <><td>{x ? fmt(x.r) : "—"}</td><td>{x ? fmt(x.c) : "—"}</td><td className={x && x.pend >= 5 ? "fb-r" : ""}>{x ? fmt(x.pend) : "—"}</td></>; })()}
            <td className={ns && ns[0] / ns[1] >= 0.5 ? "fb-r" : ""}>{ns ? `${ns[0]} จาก ${ns[1]}` : "—"}</td></tr>;
        })}</tbody>
        <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(tot.target)}</td><td>{fmt(tot.actual)}</td><td>{fmt(tot.rr)}</td><td>{pct(ach)}</td><td><b>{fmt(Math.ceil(needDay - 1e-9))}</b></td>{isTol && <><td>{fmt(tolTot.r)}</td><td>{fmt(tolTot.c)}</td><td>{fmt(tolTot.pend)}</td></>}<td>{CONTENT[kind].pdt.find((p) => p.type === "BMA V รวม")?.noSales} คน</td></tr></tfoot>
      </table></div>
      <p className="fb-src">ที่มา: Google Sheet Dashboard_Data (เป้าร้าน) ยอดวันที่ 1–17 ธ.ค. 2026 · Run Rate = ยอด 13 วัน ÷ 13 × 31 · อันดับ 15 Area จากไฟล์ data-2026-12-14 (Sale Performance ธ.ค. 2026 ข้อมูลถึง 13 ธ.ค., ตัวเลขอาจต่างจากยอดร้านเล็กน้อยจากการอัปเดตย้อนหลัง) · No Sales จาก PDT By Indy ณ 14 ธ.ค.{isTol ? ` · Register / Connect / Pending จากหน้า TOL Connect ข้อมูลถึง ${pendDate} (อาจคนละช่วงกับยอดร้าน 1–13)` : ""} · สีแดง = ต่ำกว่า 50%</p>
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
        <thead><tr><th className="l">ตัวชี้วัด</th><th>1–7 ธ.ค.</th><th>ล่าสุด (13–14 ธ.ค.)</th><th>17 ธ.ค.</th><th>20 ธ.ค.</th></tr></thead>
        <tbody>{c.follow.map(([k, a, now, b, d], i) => <tr key={k}><td className="l">{k}</td><td className="fb-r">{a}</td><td className={i === 0 ? "fb-r" : ""}>{i === 0 ? pct(ach) : now}</td><td>{b}</td><td>{d}</td></tr>)}</tbody>
      </table></div>
      <p className="fb-src">Action จากการสรุปกับทีมพื้นที่ BMA V และสรุป Feedback &amp; Action Plan พื้นที่ BMA5 (8 ธ.ค. 2026) · รอบ 1–13 ธ.ค. BMA V ยังเป็น Bottom จึงยังใช้แผนเดิมต่อ ตัวเลขในแผนอัปเดตเป็นข้อมูลล่าสุด (13–14 ธ.ค.) · วันที่และเป้าที่ 17 / 20 ธ.ค. เป็นค่าที่เสนอ</p>
    </section>

    {kind === "POST" && (() => {
      const P = POST_PLAN;
      const tt = P.shops.reduce((o, x) => ({ lucky: o.lucky + x.lucky, p699: o.p699 + x.p699, bundle: o.bundle + x.bundle, plat: o.plat + x.plat, sub: o.sub + x.sub, rev: o.rev + x.rev, close: o.close + x.close, target: o.target + x.target }), { lucky: 0, p699: 0, bundle: 0, plat: 0, sub: 0, rev: 0, close: 0, target: 0 });
      const closeAll = P.actual + P.avg * P.days + tt.rev;
      const actions: [string, string, number, number][] = [
        ["เบอร์มงคล (Postpaid)", fmt(P.price.lucky), tt.lucky, tt.lucky * P.price.lucky],
        ["โปร 699 ขึ้นไป (Telesales / หน้าร้าน · รวมโปรหนีน้ำ)", "699+", tt.p699, tt.p699 * P.price.p699],
        ["Device Bundle รุ่นเริ่มต้น + โปร 699", "699", tt.bundle, tt.bundle * P.price.p699],
        ["iPhone + เบอร์ Platinum 1699", "1,699", tt.plat, tt.plat * P.price.plat]];
      const dSub = actions.reduce((o, x) => o + Math.ceil(x[2] / P.days), 0), dRev = actions.reduce((o, x) => o + Math.ceil(x[3] / P.days), 0);
      const entry = P.skus.filter((k) => k.kind === "Entry"), iph = P.skus.filter((k) => k.kind === "iPhone");
      return <section className="fb-sec">
        <h2><b>4.1</b> Action เพิ่มยอด Postpaid <small>(14–31 ธ.ค. · เป้าปิด Run Rate ≥ 80%)</small></h2>
        <p className="fb-lead">เพิ่มวันละ <b>{fmt(dRev)} บาท</b> รวม <b>{fmt(tt.rev)} บาท</b> ใน {P.days} วัน → ยอดรายวันจาก {fmt(P.avg)} เป็น ≈ {fmt(P.avg + dRev)} บาท/วัน → Run Rate ปิดเดือน ≈ <b>{fmt(closeAll)} บาท = {pct(closeAll / P.target)}</b> ของเป้า (ตอนนี้ {pct(ach)})</p>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">Action</th><th>ราคา/Sub (บาท)</th><th>เพิ่ม Sub/วัน</th><th>เพิ่ม บาท/วัน</th><th>รวม Sub</th><th>รวม บาท</th></tr></thead>
          <tbody>{actions.map(([n, pr, sub, rev]) => <tr key={n}><td className="l">{n}</td><td>{pr}</td><td>{fmt(Math.ceil(sub / P.days))}</td><td>{fmt(Math.ceil(rev / P.days))}</td><td><b>{fmt(sub)}</b></td><td>{fmt(rev)}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">รวม</th><td></td><td>{fmt(dSub)}</td><td>{fmt(dRev)}</td><td>{fmt(tt.sub)}</td><td>{fmt(tt.rev)}</td></tr></tfoot>
        </table></div>
        {(() => {
          const WD = 15, WL = 31 - WD; // ยอดถึง 15 ธ.ค. · เหลือ 16 วัน
          const rows = WATER.map(([n, tg, q, net, tq, tn]) => ({ n, tg, q, net, tq, tn, ach: q / tg, rr: q / WD * 31, left: Math.max(0, tg - q) })).sort((x, y) => y.ach - x.ach || y.q - x.q);
          const T = rows.reduce((o, x) => ({ tg: o.tg + x.tg, q: o.q + x.q, net: o.net + x.net, tq: o.tq + x.tq, tn: o.tn + x.tn, left: o.left + x.left }), { tg: 0, q: 0, net: 0, tq: 0, tn: 0, left: 0 });
          const rrT = T.q / WD * 31;
          return <>
            <h3>ยอดขายโปรหนีน้ำ ปัจจุบัน 1–15 ธ.ค.</h3>
            <p className="fb-lead">ขายได้ <b>{fmt(T.q)} เครื่อง / {fmt(T.net)} บาท</b> จากเป้า {fmt(T.tg)} เครื่อง (%ACH {pct(T.q / T.tg)}) · Run Rate คาดปิด ≈ {fmt(rrT)} เครื่อง ({pct(rrT / T.tg)}) · ต้องขายเพิ่มวันละ <b>{fmt(Math.ceil(T.left / WL))} เครื่อง</b> (16–31 ธ.ค.) ถึงเป้า 100%</p>
            <div className="fb-tbox"><table className="fb-table">
              <thead><tr><th className="l">สาขา</th><th>เป้า 1–31 (เครื่อง)</th><th>ขายแล้ว 1–15 (เครื่อง)</th><th>NET (บาท)</th><th>วันนี้ 15/12 (เครื่อง)</th><th>%ACH</th><th>Run Rate คาดปิด</th><th>%RR</th><th>ต้องขาย/วัน ถึงเป้า</th></tr></thead>
              <tbody>{rows.map((x) => <tr key={x.n}><td className="l">{x.n}</td><td>{fmt(x.tg)}</td><td><b>{fmt(x.q)}</b></td><td>{x.net ? fmt(x.net) : "—"}</td><td>{x.tq ? fmt(x.tq) : "—"}</td><td className={x.ach >= 1 ? "fb-g" : x.ach < 0.1 ? "fb-r" : ""}>{pct(x.ach)}</td><td>{fmt(x.rr)}</td><td className={x.rr / x.tg >= 1 ? "fb-g" : x.rr / x.tg < 0.25 ? "fb-r" : ""}>{pct(x.rr / x.tg)}</td><td><b>{fmt(Math.ceil(x.left / WL - 1e-9))}</b></td></tr>)}</tbody>
              <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(T.tg)}</td><td>{fmt(T.q)}</td><td>{fmt(T.net)}</td><td>{fmt(T.tq)}</td><td>{pct(T.q / T.tg)}</td><td>{fmt(rrT)}</td><td>{pct(rrT / T.tg)}</td><td><b>{fmt(Math.ceil(T.left / WL))}</b></td></tr></tfoot>
            </table></div>
            <p className="fb-src">ที่มา: ตารางโปรหนีน้ำ (แคมเปญโค้ด + CUSTOM_SUBMODEL) ณ 15 ธ.ค. · Run Rate = ขายแล้ว ÷ 15 × 31 · ต้องขาย/วัน = เป้าที่เหลือ ÷ {WL} วัน ปัดเศษขึ้นรายสาขา แถวรวมคำนวณจากเป้าที่เหลือรวม</p>
          </>;
        })()}
        {(() => {
          const MD = 16, ML = 31 - MD, GOAL = 20; // ยอดถึง 16 ธ.ค. · เหลือ 15 วัน
          const post: Record<string, number> = {};
          month.rows.forEach((r: any) => { if (r[1] === "POST" && r[2] === "qty") post[String(r[0]).replace("True Shop ", "").replace(/^at /, "")] = (r[7] as number[]).slice(0, MD).reduce((a, b) => a + b, 0); });
          const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
          const R = MIGRATE.map(([n, q, net]) => { const tq = sum(q), pq = post[n] ?? 0; return { n, q, tq, net: sum(net), pq, mix: pq ? tq / pq : 0, base: tq / MD, last7: sum(q.slice(9)) / 7, act: q.filter((v) => v > 0).length / MD }; });
          const TQ = sum(R.map((x) => x.tq)), TP = sum(R.map((x) => x.pq)), TN = sum(R.map((x) => x.net)), mixA = TQ / TP;
          const now = TQ / MD, per = TN / TQ, need = GOAL - now;
          // ช่องโต = ยอดที่ควรได้ถ้า Mix Migrate เท่าค่าเฉลี่ย BMA V − baseline เดิม (สาขาที่ Mix สูงกว่าเฉลี่ยแล้ว = 0)
          const gap = R.map((x) => Math.max(0, mixA * x.pq / MD - x.base)), gs = sum(gap);
          const grow = gap.map((g) => gs ? g / gs * need : 0);
          const tot = R.map((x, i) => Math.round((x.base + grow[i]) * ML));
          return <>
            <h3>Baseline Migrate รายสาขา และ Growth ที่ควรเพิ่ม (17–31 ธ.ค.)</h3>
            <p className="fb-lead">ยอดถึง 16 ธ.ค. Migrate <b>{fmt(TQ)} หมายเลข / {fmt(TN)} บาท</b> = เฉลี่ย <b>{now.toFixed(1)}/วัน</b> (Mix {pct(mixA)} ของ Postpaid) → เป้า <b>{GOAL}/วัน</b> ต้องเพิ่ม ≈ <b>{need.toFixed(1)}/วัน</b> (รวม ≈ {fmt(Math.round(need * ML))} หมายเลข ≈ {fmt(Math.round(need * ML * per))} บาท ที่ {fmt(Math.round(per))} บาท/หมายเลข)</p>
            <div className="fb-tbox"><table className="fb-table">
              <thead><tr><th className="l">สาขา</th><th>Migrate 1–16</th><th>Postpaid 1–16</th><th>Mix %</th><th>Baseline/วัน (เฉลี่ย 1–16)</th><th>7 วันล่าสุด/วัน</th><th>วันที่ขายได้</th><th>สถานะ</th><th>เป้า/วัน</th><th>Growth/วัน</th><th>เป้ารวม 17–31</th></tr></thead>
              <tbody>{R.map((x, i) => { const ok = gap[i] === 0; return <tr key={x.n}><td className="l">{x.n}</td><td><b>{fmt(x.tq)}</b></td><td>{fmt(x.pq)}</td><td className={ok ? "fb-g" : "fb-r"}>{pct(x.mix)}</td><td>{x.base.toFixed(1)}</td><td>{x.last7.toFixed(1)}</td><td>{pct(x.act)}</td><td className={ok ? "fb-g" : "fb-r"}>{ok ? "ทำได้ดีแล้ว · คงฐาน" : "มีช่องโต · เร่ง"}</td><td><b>{(x.base + grow[i]).toFixed(1)}</b></td><td className={grow[i] > 0 ? "fb-r" : ""}>{grow[i] > 0 ? "+" + grow[i].toFixed(1) : "0"}</td><td><b>{fmt(tot[i])}</b></td></tr>; })}</tbody>
              <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(TQ)}</td><td>{fmt(TP)}</td><td>{pct(mixA)}</td><td>{now.toFixed(1)}</td><td>{(sum(R.map((x) => x.last7))).toFixed(1)}</td><td></td><td></td><td>{GOAL}</td><td>+{need.toFixed(1)}</td><td>{fmt(sum(tot))}</td></tr></tfoot>
            </table></div>
            <p className="fb-src">วิธีคิด: Baseline = Migrate เฉลี่ยต่อวัน 1–16 ธ.ค. · Mix = Migrate ÷ Postpaid (หมายเลข) · สาขาที่ Mix ≥ ค่าเฉลี่ย BMA V ({pct(mixA)}) ถือว่าทำได้ดีแล้ว ให้คงฐานเดิม ไม่เพิ่มเป้า · Growth {need.toFixed(1)}/วัน แบ่งให้เฉพาะสาขาที่ Mix ต่ำกว่าเฉลี่ย ตามช่องโต (Postpaid ของสาขา × Mix เฉลี่ย − Baseline) · เป้ารวม = (Baseline + Growth) × {ML} วัน</p>
            <h3>Migrate รายวัน รายสาขา (หมายเลข · 1–16 ธ.ค.)</h3>
            <div className="fb-tbox"><table className="fb-table">
              <thead><tr><th className="l">สาขา</th>{Array.from({ length: MD }, (_, i) => <th key={i}>{i + 1}</th>)}<th>รวม</th></tr></thead>
              <tbody>{R.map((x) => <tr key={x.n}><td className="l">{x.n}</td>{x.q.map((v, i) => <td key={i} style={{ background: v ? `rgba(29,111,184,${Math.min(0.1 + v * 0.1, 0.6)})` : undefined, textAlign: "center" }}>{v || "·"}</td>)}<td><b>{x.tq}</b></td></tr>)}</tbody>
              <tfoot><tr><th className="l">BMA V รวม</th>{Array.from({ length: MD }, (_, i) => <td key={i} style={{ textAlign: "center" }}>{sum(R.map((x) => x.q[i]))}</td>)}<td>{TQ}</td></tr></tfoot>
            </table></div>
            <p className="fb-src">ที่มา: ตาราง Pivot Migrate รายวัน ณ 16 ธ.ค. (ผลรวมรายวันและยอดรวมตรงกับตารางต้นทาง) · Postpaid จากข้อมูลยอดขายรายสาขา</p>
          </>;
        })()}
        <h3>รายสาขา</h3>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">สาขา</th><th>เพิ่ม บาท/วัน</th><th>รวมเพิ่ม (บาท)</th><th>Run Rate ปิด (บาท)</th><th>%RR ปิด</th></tr></thead>
          <tbody>{P.shops.map((x) => <tr key={x.shop}><td className="l">{x.shop}</td><td>{fmt(Math.ceil(x.rev / P.days))}</td><td>{fmt(x.rev)}</td><td>{fmt(x.close)}</td><td className={x.target > 0 && x.close / x.target >= 0.8 ? "fb-g" : "fb-r"}>{x.target > 0 ? pct(x.close / x.target) : "—"}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(P.shops.reduce((o, x) => o + Math.ceil(x.rev / P.days), 0))}</td><td>{fmt(tt.rev)}</td><td>{fmt(closeAll)}</td><td>{pct(closeAll / P.target)}</td></tr></tfoot>
        </table></div>
        <p className="fb-src">เป้า: ปิด Run Rate ≥ 80% ต้องทำ ≈ {fmt(P.newPace)} บาท/วัน ตั้งแต่ 14 ธ.ค. (ใกล้วันที่ดีที่สุดของเดือน {fmt(P.best)}) · เพิ่มจากยอดรายวันปัจจุบัน {fmt(P.avg)} บาท/วัน กระจายให้สาขาตามสัดส่วน Gap · iPhone + Platinum 1699 = {pct(P.att)} ของยอดขาย iPhone ที่คาดไว้ (ขายอยู่ราว {fmt1(P.iphPace)} เครื่อง/วัน) · เบอร์มงคลตาม Gap จริงของสาขา · ที่เหลือเป็นโปร 699 ขึ้นไป : Bundle + โปร 699 = 80 : 20 (ค่าที่เสนอ ปรับได้) · ที่มา: Sales Summary / Device Model ณ 14 ธ.ค., Google Sheet ยอดร้าน 1–13 ธ.ค., Lucky Number 1–13 ธ.ค.</p>
      </section>;
    })()}
    {kind === "TOL" && (() => {
      const dl = 17; // เหลือ 17 วัน (15–31 ธ.ค.)
      const rows = TOL_PERF.map(([name, type, tg, conn, ach, gap, pDec, pJan, rr, rrAch, gapRR, mom, avg, need]) => ({ name, type, tg, conn, ach, gap, pDec, pJan, rr, rrAch, gapRR, mom, avg, need, ns: (NO_SALES.TOL["True Shop " + name] ?? NO_SALES.TOL[name] ?? [0, 0])[0] })).sort((a, b) => a.ach - b.ach);
      const T = { tg: 620, conn: 215, ach: 0.347, gap: -405, pDec: 57, pJan: 1, rr: 476, rrAch: 0.768, gapRR: -144, mom: 0.049, avg: 15, need: 24 };
      const ns = rows.reduce((a, x) => a + x.ns, 0);
      const extra = rows.reduce((a, x) => a + Math.max(0, x.need - x.conn / 14), 0), first = rows.reduce((a, x) => a + Math.min(x.ns / dl, Math.max(0, x.need - x.conn / 14)), 0);
      const extraDay = Math.ceil(extra - 1e-9), firstDay = Math.min(extraDay, Math.ceil(first - 1e-9)), restDay = extraDay - firstDay;
      const counterDay = Math.ceil(restDay * 0.6 - 1e-9), teleDay = restDay - counterDay;
      const planRows = new Map(TOL_PLAN.map(([nm, c14, c15, r14, r15]) => [nm, { c14, c15, r14, r15 }]));
      const planT = [...planRows.values()].reduce((o, x) => ({ c14: o.c14 + x.c14, c15: o.c15 + x.c15, r14: o.r14 + x.r14, r15: o.r15 + x.r15 }), { c14: 0, c15: 0, r14: 0, r15: 0 });
      const planTxt = (a: number, b: number) => `${fmt(a + b)} (${fmt(a)}+${fmt(b)})`;
      const sg = (v: number) => (v > 0 ? "+" : "") + fmt(v);
      const sp = (v: number) => (v > 0 ? "+" : "") + (v * 100).toFixed(1) + "%";
      return <section className="fb-sec">
        <h2><b>4.1</b> Action เพิ่มยอด TOL <small>(ยอด Connect ถึง 14 ธ.ค. · เหลือ {dl} วัน · เป้า 100%)</small></h2>
        <h3>ยอดรายวัน Connect vs Register</h3>
        <div className="fb-tbox" style={{ padding: 8 }}>
          <div style={{ display: "flex", gap: 16, fontSize: 12, flexWrap: "wrap", marginBottom: 4 }}><span style={{ color: "#e5302f" }}>● Connect ธ.ค.</span><span style={{ color: "#10a7e6" }}>● Register ธ.ค.</span><span style={{ color: "#7b8a9a" }}>┄ Connect พ.ย. (วันเดียวกัน)</span><span style={{ color: "#7a8794" }}>▮ เสาร์–อาทิตย์</span></div>
          <DailyChart nov={(tolData["2026-11"]?.shops ?? []).reduce((o: number[], sh) => sh.co.slice(0, 15).map((v, i) => (o[i] || 0) + v), [] as number[])} />
        </div>
        <p className="fb-lead">เพื่อให้ถึงเป้า 100% ต้องทำ <b>{fmt(T.need)} Link/วัน</b> ตั้งแต่ 15 ธ.ค. (เฉลี่ยตอนนี้ {fmt1(T.conn / 14)} Link/วัน) · เป้าเดือน {fmt(T.tg)} Link Connect {fmt(T.conn)} Link (%ACH {pct(T.ach)}) · Run Rate {fmt(T.rr)} Link ({pct(T.rrAch)}) · ต้องเพิ่มจากเฉลี่ยปัจจุบันอีก ≈ <b>{fmt(extraDay)} Link/วัน</b></p>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">สาขา</th><th>Type</th><th>เป้า</th><th>Connect</th><th>%ACH</th><th>GAP</th><th>Pending Install Dec</th><th>Pending Jan (ยกยอด)</th><th>RR Achieve</th><th>%ACH RR</th><th>Gap RR</th><th>MOM</th><th>เฉลี่ย Connect/วัน</th><th>ต้องทำ/วัน ถึงเป้า 100%</th><th>Connect 14–15 ธ.ค. (14+15)</th><th>Register 14–15 ธ.ค. (14+15)</th></tr></thead>
          <tbody>{rows.map((x) => <tr key={x.name}><td className="l">{x.name.replace("True Shop ", "")}</td><td>{x.type}</td><td>{fmt(x.tg)}</td><td>{fmt(x.conn)}</td><td className={x.ach < 0.3 ? "fb-r" : ""}>{pct(x.ach)}</td><td className={x.gap < 0 ? "fb-r" : "fb-g"}>{sg(x.gap)}</td><td>{fmt(x.pDec)}</td><td>{fmt(x.pJan)}</td><td>{fmt(x.rr)}</td><td className={x.rrAch < 0.5 ? "fb-r" : x.rrAch >= 0.9 ? "fb-g" : ""}>{pct(x.rrAch)}</td><td className={x.gapRR < 0 ? "fb-r" : "fb-g"}>{sg(x.gapRR)}</td><td className={x.mom < 0 ? "fb-r" : "fb-g"}>{sp(x.mom)}</td><td>{fmt(x.avg)}</td><td><b>{fmt(Math.ceil(x.need - 1e-9))}</b></td><td>{(() => { const q = planRows.get(x.name); return q ? planTxt(q.c14, q.c15) : "—"; })()}</td><td>{(() => { const q = planRows.get(x.name); return q ? planTxt(q.r14, q.r15) : "—"; })()}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">BMA V รวม</th><td></td><td>{fmt(T.tg)}</td><td>{fmt(T.conn)}</td><td>{pct(T.ach)}</td><td>{sg(T.gap)}</td><td>{fmt(T.pDec)}</td><td>{fmt(T.pJan)}</td><td>{fmt(T.rr)}</td><td>{pct(T.rrAch)}</td><td>{sg(T.gapRR)}</td><td>{sp(T.mom)}</td><td>{fmt(T.avg)}</td><td><b>{fmt(T.need)}</b></td><td>{planTxt(planT.c14, planT.c15)}</td><td>{planTxt(planT.r14, planT.r15)}</td></tr></tfoot>
        </table></div>
        <h3>Approach เก็บยอด</h3>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">ช่องทาง</th><th>เพิ่มจากเฉลี่ยปัจจุบัน (Link/วัน)</th><th>วิธีเก็บยอด</th><th>เช็กทุกสิ้นวัน (CFR Indy)</th></tr></thead>
          <tbody>
            <tr><td className="l">Upsell หน้าเคาน์เตอร์ (Counter Service)</td><td>{fmt(counterDay)}</td><td className="l">ลูกค้าที่เข้ามาใช้บริการ (ชำระบิล เปลี่ยนซิม/โปร ย้ายค่าย เคสบริการอื่น) เสนอ TOL ทุกราย: เช็กที่อยู่และสถานะอาคาร Fiber ระหว่างรอคิว เสนอโปรใหม่ 579 (เน็ต+กล่องทีวี) แล้วเปิดสมัครต่อหน้าเคาน์เตอร์ทันที</td><td className="l">จำนวนลูกค้า Service ที่เสนอ TOL · Link ที่ปิด</td></tr>
            <tr><td className="l">ยอดแรก No Sales ({ns} คน)</td><td>{fmt(firstDay)}</td><td className="l">หัวหน้าประกบ ให้ได้ Link แรกภายใน 20 ธ.ค. โดยวางตัวที่เคาน์เตอร์ Service ช่วงลูกค้าหนาแน่น และฝึกปิดการขายตามบทสนทนาเดียวกับคนที่ทำยอดได้</td><td className="l">ได้ยอดแรกครบทุกคนภายใน 20 ธ.ค.</td></tr>
            <tr><td className="l">Telesales ฐานลูกค้าเดิม</td><td>{fmt(teleDay)}</td><td className="l">ใช้ช่วงว่างจากหน้าร้าน โทรลูกค้า Postpaid / ซิมรายปีเดิมที่ยังไม่มี TOL เฉพาะรายที่มีโอกาสสูง แล้วส่งลิงก์ TOL ทันที</td><td className="l">Link ที่ปิดจากการโทร</td></tr>
          </tbody>
        </table></div>
        <p className="fb-src">ที่มา: Performance-TrueOnline (kittiphanaum.github.io) ณ 14 ธ.ค. · คอลัมน์เริ่มแผน = Connect / Register 14–15 ธ.ค. (14 ธ.ค. จากไฟล์ Data TOL 1–14 ธ.ค. · 15 ธ.ค. จากหน้า Performance-TrueOnline) · ต้องทำ/วัน = GAP ÷ {dl} วันที่เหลือ (15–31 ธ.ค.) ปัดเศษขึ้นรายสาขา · เรียงจาก %ACH ต่ำสุด · การแบ่งช่องทาง Upsell 60% : Telesales 40% ของยอดส่วนที่เหลือหลังยอดแรก No Sales เป็นค่าที่เสนอ (ไม่นับพนักงานลา/ลาออก/ใหม่)</p>
      </section>;
    })()}
    {(() => {
      const W1 = [0, 7], W2 = [7, 14]; // 1–7 ธ.ค. เทียบ 8–14 ธ.ค.
      const sum = (a: number[], [f, t]: number[]) => a.slice(f, t).reduce((x, y) => x + (y || 0), 0);
      const rows = month.rows.filter((r) => r[1] === kind && r[2] === unit).map((r) => {
        const w1 = sum(r[7], W1), w2 = sum(r[7], W2), tg = r[3];
        const r1 = tg > 0 ? w1 / 7 * month.days / tg : 0, r2 = tg > 0 ? w2 / 7 * month.days / tg : 0;
        return { name: r[0], tg, w1, w2, d: w2 - w1, r1, r2 };
      }).sort((a, b) => a.r2 - b.r2);
      const T = rows.reduce((o, x) => ({ tg: o.tg + x.tg, w1: o.w1 + x.w1, w2: o.w2 + x.w2 }), { tg: 0, w1: 0, w2: 0 });
      const t1 = T.w1 / 7 * month.days / T.tg, t2 = T.w2 / 7 * month.days / T.tg;
      const up = rows.filter((x) => x.d > 0).length, down = rows.filter((x) => x.d < 0).length;
      const top = [...rows].sort((a, b) => b.d - a.d).slice(0, 3).filter((x) => x.d > 0);
      const sg = (v: number) => (v > 0 ? "+" : "") + fmt(v);
      const nm = (x: string) => x.replace("True Shop ", "");
      const dc = (v: number) => v > 0 ? "fb-g" : v < 0 ? "fb-r" : "";
      return <section className="fb-sec">
        <h2><b>5</b> เทียบ Week-on-Week <small>(8–14 ธ.ค. เทียบ 1–7 ธ.ค. · เรียงจากสาขา %RR ต่ำสุด)</small></h2>
        <p className="fb-lead">BMA V รวม ยอดสัปดาห์ล่าสุด <b>{fmt(T.w2)} {c.unit}</b> {T.w2 >= T.w1 ? "เพิ่มขึ้น" : "ลดลง"} <b>{sg(T.w2 - T.w1)} {c.unit}</b> ({T.w1 > 0 ? sg(Math.round((T.w2 / T.w1 - 1) * 1000) / 10) + "%" : "—"}) · %RR {pct(t1)} → <b>{pct(t2)}</b> · สาขาที่ยอดเพิ่ม {up} สาขา ลดลง {down} สาขา{top.length ? " · เพิ่มมากสุด " + top.map((x) => `${nm(x.name)} ${sg(x.d)}`).join(", ") : ""}</p>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">สาขา</th><th>เป้า ({c.unit})</th><th>1–7 ธ.ค.</th><th>8–14 ธ.ค.</th><th>เพิ่ม/ลด</th><th>%</th><th>%RR 1–7</th><th>%RR 8–14</th><th>เปลี่ยน (จุด)</th></tr></thead>
          <tbody>{rows.map((x) => <tr key={x.name}><td className="l">{nm(x.name)}</td><td>{n(x.tg)}</td><td>{fmt(x.w1)}</td><td>{fmt(x.w2)}</td><td className={dc(x.d)}><b>{sg(x.d)}</b></td><td className={dc(x.d)}>{x.w1 > 0 ? sg(Math.round((x.w2 / x.w1 - 1) * 1000) / 10) + "%" : "—"}</td><td>{pct(x.r1)}</td><td className={x.r2 < 0.5 ? "fb-r" : x.r2 >= 0.9 ? "fb-g" : ""}>{pct(x.r2)}</td><td className={dc(x.r2 - x.r1)}>{sg(Math.round((x.r2 - x.r1) * 1000) / 10)}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">BMA V รวม</th><td>{n(T.tg)}</td><td>{fmt(T.w1)}</td><td>{fmt(T.w2)}</td><td>{sg(T.w2 - T.w1)}</td><td>{T.w1 > 0 ? sg(Math.round((T.w2 / T.w1 - 1) * 1000) / 10) + "%" : "—"}</td><td>{pct(t1)}</td><td>{pct(t2)}</td><td>{sg(Math.round((t2 - t1) * 1000) / 10)}</td></tr></tfoot>
        </table></div>
        <p className="fb-src">ที่มา: Google Sheet Dashboard_Data · ยอดรายวัน 1–7 และ 8–14 ธ.ค. 2026 · %RR สัปดาห์ = ยอดสัปดาห์ ÷ 7 × {month.days} ÷ เป้าเดือน (จังหวะเดียวกันทั้งสองสัปดาห์ เทียบกันตรง ๆ ได้)</p>
      </section>;
    })()}
  </main>;
}
