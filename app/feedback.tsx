"use client";

// หน้า Feedback Postpaid / Feedback TOL สำหรับนำเสนอผู้บริหาร: ยอดร้าน 1–20 ธ.ค. 2026 (ภาพนิ่ง ไม่เปลี่ยนตามข้อมูลรายวัน)
import shopJson from "./overview-shop.json";
import type { ShopData } from "./overview-data";
import tolJson from "./tol-data.json";
import mongkolJson from "./mongkol-data.json";

type TolRow = { name: string; tc: number; tr?: number; po: number; pn: number; co: number[]; ro: number[] };
const tolData = tolJson as unknown as Record<string, { asOf: string; days: number; connectDay: number; registerDay: number; shops: TolRow[] }>;

type Kind = "POST" | "TOL";
const shopData = shopJson as unknown as ShopData;
const DAYS = 20; // ยอดวันที่ 1–20 ธ.ค.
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

// Migrate (ACTIVITY_GROUP = MIGRATE) รายวัน 1–19 ธ.ค. 2026 รายสาขา จากไฟล์ Post ในโฟลเดอร์ Drive (DATA_ASOF 19 ธ.ค.) [shop, qty[19], net[19]]
const MIGRATE: [string, number[], number[]][] = [
  ["Central Festival East Ville", [1, 5, 1, 0, 2, 4, 2, 4, 2, 2, 0, 3, 2, 4, 4, 3, 1, 2, 4], [599, 3145, 1199, 0, 419, 2496, 698, 1596, 1298, 2598, 0, 1297, 1298, 2796, 1676, 1518, 699, 1098, 2196]],
  ["Central Rama 9 4Fl.", [4, 6, 5, 1, 4, 3, 3, 1, 3, 3, 0, 4, 3, 2, 5, 6, 0, 2, 2], [1656, 3144, 3385, 199, 1596, 1397, 2697, 479, 2197, 1198, 0, 1436, 1347, 998, 1802, 5165, 0, 748, 983]],
  ["Central Rama 3", [2, 6, 2, 3, 3, 3, 4, 0, 2, 1, 1, 0, 0, 4, 1, 1, 1, 1, 3], [1623, 3894, 998, 1598, 1598, 1247, 1598, 0, 799, 524, 599, 0, 0, 2317, 599, 349, 499, 499, 1197]],
  ["Central Rama 9", [0, 1, 2, 1, 0, 3, 0, 2, 0, 0, 2, 0, 0, 1, 1, 1, 1, 0, 1], [0, 399, 503, 599, 0, 1577, 0, 1048, 0, 0, 1298, 0, 0, 399, 599, 699, 599, 0, 599]],
  ["Emquartier", [1, 0, 4, 1, 4, 1, 3, 1, 0, 3, 0, 1, 1, 1, 1, 0, 2, 2, 1], [550, 0, 2896, 599, 1697, 1199, 1498, 599, 0, 1548, 0, 499, 1499, 499, 499, 0, 1698, 1249, 1199]],
  ["Central World 4Fl.", [1, 1, 2, 1, 0, 3, 1, 1, 2, 1, 3, 0, 0, 2, 1, 1, 0, 0, 1], [1299, 699, 998, 399, 0, 1597, 399, 499, 1143, 1299, 1397, 0, 0, 898, 399, 599, 0, 0, 499]],
  ["Silom Complex", [1, 2, 2, 1, 0, 2, 0, 0, 0, 2, 1, 3, 0, 2, 0, 1, 1, 0, 1], [499, 758, 1096, 399, 0, 758, 0, 0, 0, 729, 599, 1297, 0, 1298, 0, 399, 599, 0, 329]],
  ["Terminal 21", [1, 1, 1, 1, 2, 1, 3, 0, 0, 0, 2, 1, 1, 0, 0, 1, 0, 0, 2], [499, 1199, 1199, 499, 919, 499, 1897, 0, 0, 0, 899, 1199, 399, 0, 0, 599, 0, 0, 1098]],
  ["Mahboon Krong 4Fl.", [1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 3, 0, 0, 1, 0, 1], [599, 599, 0, 0, 0, 399, 0, 599, 0, 0, 599, 0, 0, 1337, 0, 0, 599, 0, 399]],
  ["Supreme Complex (D)", [2, 1, 0, 1, 1, 1, 0, 1, 1, 2, 0, 1, 0, 2, 0, 0, 2, 0, 0], [998, 339, 0, 339, 399, 339, 0, 399, 399, 738, 0, 599, 0, 1048, 0, 0, 938, 0, 0]],
  ["Chamchuri Square 1", [0, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 1, 0, 0, 0], [0, 0, 449, 600, 0, 0, 0, 0, 0, 0, 0, 0, 339, 0, 998, 339, 0, 0, 0]],
  ["Station Lotus's Rama 4", [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 1, 0, 0, 0, 0, 1, 2], [0, 0, 0, 0, 0, 0, 0, 0, 300, 650, 0, 0, 300, 0, 0, 0, 0, 399, 1098]],
  ["Fortune Town 1Fl.", [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 339, 0, 0, 479, 0, 0, 0, 0, 559, 0, 0]],
  ["Makro Sri Ayutthaya", [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 339, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Kiosk Lotus's Ramindra", [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]];

// Migrate พ.ย. 2026 (ทั้งเดือน 30 วัน) รายสาขา จากไฟล์ Post ใน Drive: [shop, qty, net] ใช้เป็น Baseline
const MIGRATE_NOV: [string, number, number][] = [
  ["Central Festival East Ville", 48, 23978],
  ["Central Rama 9 4Fl.", 77, 40570],
  ["Central Rama 3", 42, 21802],
  ["Central Rama 9", 23, 10398],
  ["Emquartier", 53, 30854],
  ["Central World 4Fl.", 46, 22874],
  ["Silom Complex", 16, 8832],
  ["Terminal 21", 49, 32654],
  ["Mahboon Krong 4Fl.", 22, 11225],
  ["Supreme Complex (D)", 15, 6276],
  ["Chamchuri Square 1", 14, 5373],
  ["Station Lotus's Rama 4", 10, 4444],
  ["Fortune Town 1Fl.", 9, 4211],
  ["Makro Sri Ayutthaya", 2, 958],
  ["Kiosk Lotus's Ramindra", 3, 877]];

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

// กราฟแท่งรายวัน Connect vs Register (BMA V) + เส้นยอดที่ต้องทำต่อวัน
function TolBars({ conn, reg, needC, needR, days }: { conn: number[]; reg: number[]; needC: number; needR: number; days: number }) {
  const W = 1000, H = 300, L = 40, R = 14, T = 18, B = 30, N = days, D = Math.max(conn.length, reg.length);
  const mx = Math.max(needC, needR, ...conn, ...reg, 1) * 1.15;
  const gw = (W - L - R) / N, bw = (gw - 8) / 2, x = (d: number) => L + (d - 1) * gw, y = (v: number) => T + (1 - v / mx) * (H - T - B);
  const wk = (d: number) => { const w = new Date(2026, 11, d).getDay(); return w === 0 || w === 6; };
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img" aria-label="Connect และ Register รายวัน">
    {Array.from({ length: N }, (_, i) => i + 1).filter(wk).map((d) => <rect key={d} x={x(d)} y={T} width={gw} height={H - T - B} fill="#f1f3f6" />)}
    {[0, 0.5, 1].map((g) => <g key={g}><line x1={L} x2={W - R} y1={y(mx / 1.15 * g)} y2={y(mx / 1.15 * g)} stroke="#e3e8ee" /><text x={L - 6} y={y(mx / 1.15 * g) + 4} fontSize="11" textAnchor="end" fill="#6b7785">{Math.round(mx / 1.15 * g)}</text></g>)}
    {conn.map((v, i) => <g key={"c" + i}><rect x={x(i + 1) + 4} y={y(v)} width={bw} height={H - B - y(v)} rx="2" fill="#1d6fb8" /><text x={x(i + 1) + 4 + bw / 2} y={y(v) - 3} fontSize="9" textAnchor="middle" fill="#1d4f80">{v || ""}</text></g>)}
    {reg.map((v, i) => <g key={"r" + i}><rect x={x(i + 1) + 4 + bw} y={y(v)} width={bw} height={H - B - y(v)} rx="2" fill="#8cc4f0" /><text x={x(i + 1) + 4 + bw * 1.5} y={y(v) - 3} fontSize="9" textAnchor="middle" fill="#3b6f9c">{v || ""}</text></g>)}
    <line x1={x(D + 1)} x2={W - R} y1={y(needC)} y2={y(needC)} stroke="#e5302f" strokeWidth="3" /><text x={W - R - 4} y={y(needC) + (needC <= needR ? 16 : -6)} fontSize="12" fontWeight="700" textAnchor="end" fill="#e5302f">ต้อง Connect {Math.ceil(needC)}/วัน</text>
    {Math.abs(needR - needC) > 1 && <><line x1={x(D + 1)} x2={W - R} y1={y(needR)} y2={y(needR)} stroke="#e8803f" strokeWidth="3" /><text x={W - R - 4} y={y(needR) + (needR < needC ? 16 : -6)} fontSize="12" fontWeight="700" textAnchor="end" fill="#c2410c">ต้อง Regis {Math.ceil(needR)}/วัน</text></>}
    {Array.from({ length: N }, (_, i) => <text key={i} x={x(i + 1) + gw / 2} y={H - 10} fontSize="10" textAnchor="middle" fill={i + 1 > D ? "#b0b8c4" : "#6b7785"}>{i + 1}</text>)}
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
      <div><span>BMAV-CENTRAL • FEEDBACK • ยอด 1–20 ธ.ค. 2026</span><h1>Feedback {c.title}</h1>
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
      <p className="fb-src">ที่มา: Google Sheet Dashboard_Data (เป้าร้าน) ยอดวันที่ 1–20 ธ.ค. 2026 · Run Rate = ยอด 13 วัน ÷ 13 × 31 · อันดับ 15 Area จากไฟล์ data-2026-12-14 (Sale Performance ธ.ค. 2026 ข้อมูลถึง 13 ธ.ค., ตัวเลขอาจต่างจากยอดร้านเล็กน้อยจากการอัปเดตย้อนหลัง) · No Sales จาก PDT By Indy ณ 14 ธ.ค.{isTol ? ` · Register / Connect / Pending จากหน้า TOL Connect ข้อมูลถึง ${pendDate} (อาจคนละช่วงกับยอดร้าน 1–13)` : ""} · สีแดง = ต่ำกว่า 50%</p>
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

    {kind === "POST" && (() => {
      const dl = month.days - DAYS;
      const qRows = new Map(month.rows.filter((r) => r[1] === "POST" && r[2] === "qty").map((r) => [r[0], r]));
      const rows = month.rows.filter((r) => r[1] === "POST" && r[2] === "amt").map((r) => {
        const q = qRows.get(r[0]);
        const act = r[7].slice(0, DAYS).reduce((a, b) => a + (b || 0), 0), rr = act / DAYS * month.days;
        const qa = q ? q[7].slice(0, DAYS).reduce((a, b) => a + (b || 0), 0) : 0, qt = q ? q[3] : 0;
        return { name: r[0], tg: r[3], act, ach: r[3] > 0 ? act / r[3] : 0, rr, rrAch: r[3] > 0 ? rr / r[3] : 0, gap: Math.max(0, r[3] - act), need: Math.max(0, r[3] - act) / dl, qt, qa, qNeed: Math.max(0, qt - qa) / dl, qd: q ? q[7].slice(0, DAYS) : [] as number[] };
      }).sort((a, b) => a.rrAch - b.rrAch);
      const T = rows.reduce((o, x) => ({ tg: o.tg + x.tg, act: o.act + x.act, rr: o.rr + x.rr, gap: o.gap + x.gap, qt: o.qt + x.qt, qa: o.qa + x.qa }), { tg: 0, act: 0, rr: 0, gap: 0, qt: 0, qa: 0 });
      const qDaily = Array.from({ length: DAYS }, (_, d) => rows.reduce((a, x) => a + (x.qd[d] || 0), 0));
      const qNeedT = Math.max(0, T.qt - T.qa) / dl;
      const mk = mongkolJson as unknown as { meta: { asOf: string; actualLabel?: string }; areas: { branch: string; target: number; actual: number; rrEndMonth: number; noSaleCount: number; indyCount: number; daily: (number | null)[] }[] };
      const mdays = mk.areas[0]?.daily.filter((v) => v !== null).length ?? 20, mleft = month.days - mdays, price = 699;
      const ml = mk.areas.map((a) => ({ n: a.branch.replace(/^True Shop (\(dtac\) )?/, "").replace(/^Kiosk /, "").replace(/^at /, "").replace("Fl.4", "4Fl."), tg: a.target, act: a.actual, ach: a.target > 0 ? a.actual / a.target : 0, rr: a.rrEndMonth, gap: Math.max(0, a.target - a.actual), ns: a.noSaleCount, ind: a.indyCount })).sort((a, b) => a.ach - b.ach);
      const MT = ml.reduce((o, x) => ({ tg: o.tg + x.tg, act: o.act + x.act, gap: o.gap + x.gap, ns: o.ns + x.ns, ind: o.ind + x.ind, rr: o.rr + x.rr }), { tg: 0, act: 0, gap: 0, ns: 0, ind: 0, rr: 0 });
      return <section className="fb-sec">
        <h2><b>4</b> Action เพิ่มยอด Postpaid <small>(ยอดถึง {DAYS} ธ.ค. · เหลือ {dl} วัน · เป้า 100%)</small></h2>
        <h3>ภาพรวมพื้นที่ และรายสาขา</h3>
        <p className="fb-lead">BMA V ยอด Net <b>{fmt(T.act)} บาท</b> ({pct(T.act / T.tg)} ของเป้า {fmt(T.tg)}) · Run Rate {fmt(T.rr)} บาท (<b>{pct(T.rr / T.tg)}</b>) · Qty {fmt(T.qa)} จากเป้า {fmt(T.qt)} · เพื่อปิดเป้า 100% ต้องได้ <b>{fmt(T.gap / dl)} บาท/วัน</b> ({fmt(qNeedT)} Sub/วัน) ตั้งแต่ {DAYS + 1} ธ.ค.</p>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">สาขา</th><th>TG Net (บาท)</th><th>Net (บาท)</th><th>%Achieve</th><th>RR (บาท)</th><th>%RR</th><th>Gap (บาท)</th><th>ต้องได้/วัน (บาท)</th><th>TG Qty</th><th>Qty</th><th>ต้องได้/วัน (Sub)</th></tr></thead>
          <tbody>{rows.map((x) => <tr key={x.name}><td className="l">{short(x.name)}</td><td>{fmt(x.tg)}</td><td>{fmt(x.act)}</td><td>{pct(x.ach)}</td><td>{fmt(x.rr)}</td><td className={x.rrAch < 0.7 ? "fb-r" : x.rrAch >= 1 ? "fb-g" : ""}>{pct(x.rrAch)}</td><td>{fmt(x.gap)}</td><td><b>{fmt(x.need)}</b></td><td>{fmt(x.qt)}</td><td>{fmt(x.qa)}</td><td>{fmt(Math.ceil(x.qNeed - 1e-9))}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(T.tg)}</td><td>{fmt(T.act)}</td><td>{pct(T.act / T.tg)}</td><td>{fmt(T.rr)}</td><td>{pct(T.rr / T.tg)}</td><td>{fmt(T.gap)}</td><td><b>{fmt(T.gap / dl)}</b></td><td>{fmt(T.qt)}</td><td>{fmt(T.qa)}</td><td><b>{fmt(Math.ceil(qNeedT - 1e-9))}</b></td></tr></tfoot>
        </table></div>
        <h3>ยอด Qty รายวัน (Sub) และยอดที่ต้องได้ต่อวัน</h3>
        <div className="fb-tbox" style={{ padding: 8 }}>
          <DailyBars daily={qDaily} avg={T.qa / DAYS} togo={qNeedT} days={month.days} unit="Sub" compact={false} bar="#e8803f" />
        </div>
        <p className="fb-src">ที่มา: Google Sheet Dashboard_Data ยอด 1–{DAYS} ธ.ค. · Run Rate = ยอด ÷ {DAYS} × {month.days} · ต้องได้/วัน = (เป้า − ยอดจริง) ÷ {dl} วัน · กราฟ Net รายวันอยู่ในหัวข้อ 1</p>

        <h3>Action 1 · เบอร์มงคล (ยอดถึง {mdays} ธ.ค.)</h3>
        <p className="fb-lead">เป้า {fmt(MT.tg)} Sub ทำได้ <b>{fmt(MT.act)} Sub ({pct(MT.act / MT.tg)})</b> · Run Rate ปิดเดือน ≈ {fmt(Math.round(MT.rr))} Sub · ยังขาด <b>{fmt(MT.gap)} Sub</b> ต้องได้ <b>{fmt(Math.ceil(MT.gap / mleft))} Sub/วัน</b> ({mleft} วัน) ≈ {fmt(Math.round(MT.gap * price))} บาท ที่ {price} บาท/Sub · No Sales {MT.ns} จาก {MT.ind} คน</p>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">สาขา</th><th>Indy</th><th>เป้า (Sub)</th><th>ยอดจริง</th><th>%Achieve</th><th>RR ปิดเดือน</th><th>Gap (Sub)</th><th>ต้องได้/วัน</th><th>≈ บาท ({price})</th><th>No Sales (คน)</th></tr></thead>
          <tbody>{ml.map((x) => <tr key={x.n}><td className="l">{x.n}</td><td>{x.ind}</td><td>{fmt(x.tg)}</td><td>{fmt(x.act)}</td><td className={x.ach < 0.4 ? "fb-r" : x.ach >= 1 ? "fb-g" : ""}>{pct(x.ach)}</td><td>{fmt1(x.rr)}</td><td>{fmt(x.gap)}</td><td><b>{fmt(Math.ceil(x.gap / mleft - 1e-9))}</b></td><td>{fmt(Math.round(x.gap * price))}</td><td className={x.ns > 0 && x.ns / x.ind >= 0.5 ? "fb-r" : ""}>{x.ns}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">BMA V รวม</th><td>{MT.ind}</td><td>{fmt(MT.tg)}</td><td>{fmt(MT.act)}</td><td>{pct(MT.act / MT.tg)}</td><td>{fmt(Math.round(MT.rr))}</td><td>{fmt(MT.gap)}</td><td><b>{fmt(Math.ceil(MT.gap / mleft - 1e-9))}</b></td><td>{fmt(Math.round(MT.gap * price))}</td><td>{MT.ns}</td></tr></tfoot>
        </table></div>
        <p className="fb-src">ที่มา: Lucky Number by Employee (FLAG = Y) ณ {mdays} ธ.ค. · ต้องได้/วัน = Gap ÷ {mleft} วัน · เบอร์มงคลเฉลี่ย {price} บาท/Sub · CFR สิ้นวันรายคน เน้นคน No Sales และ RR_Multi</p>

        <h3>Action 2 · เพิ่ม Migrate</h3>
        {(() => {
          const MD = MIGRATE[0][1].length, ML = 31 - MD, GOAL = 20, ND = 30; // Dec ถึง 19 ธ.ค. · เหลือ 12 วัน · Baseline = พ.ย. 30 วัน
          const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
          const novPost: Record<string, number> = {}, decPost: Record<string, number> = {};
          (shopData["2026-11"]?.rows ?? []).forEach((r: any) => { if (r[1] === "POST" && r[2] === "qty") novPost[String(r[0]).replace("True Shop ", "").replace(/^at /, "")] = (r[7] as number[]).slice(0, ND).reduce((a, b) => a + b, 0); });
          month.rows.forEach((r: any) => { if (r[1] === "POST" && r[2] === "qty") decPost[String(r[0]).replace("True Shop ", "").replace(/^at /, "")] = (r[7] as number[]).slice(0, MD).reduce((a, b) => a + b, 0); });
          const R = MIGRATE.map(([n, q, net], i) => { const nq = MIGRATE_NOV[i][1], np = novPost[n] ?? 0, tq = sum(q); return { n, q, tq, net: sum(net), nq, nn: MIGRATE_NOV[i][2], np, nmix: np ? nq / np : 0, nbase: nq / ND, dbase: tq / MD, last7: sum(q.slice(MD - 7)) / 7, dp: decPost[n] ?? 0 }; });
          const NQ = sum(R.map((x) => x.nq)), NN = sum(R.map((x) => x.nn)), NP = sum(R.map((x) => x.np)), TQ = sum(R.map((x) => x.tq)), TN = sum(R.map((x) => x.net));
          const nAvg = NQ / ND, dAvg = TQ / MD, mixN = NQ / NP, growth = GOAL - nAvg;
          // Growth รวม BMA V = เป้า 20/วัน − Baseline พ.ย. · แบ่งให้สาขาที่ Mix (พ.ย.) ต่ำกว่าเฉลี่ย ตามช่องโต; สาขาที่ Mix สูงกว่าเฉลี่ยแล้ว คงฐาน พ.ย.
          const gap = R.map((x) => Math.max(0, mixN * x.np / ND - x.nbase)), gs = sum(gap);
          const grow = gap.map((g) => gs ? g / gs * growth : 0);
          // ปัดเป็นจำนวนเต็มด้วยวิธีเศษมากสุด ให้ผลรวมรายสาขาเท่ากับยอดรวม BMA V
          const intAlloc = (v: number[], total: number) => { const f = v.map(Math.floor); let r = total - sum(f); v.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]).slice(0, Math.max(0, r)).forEach(([, i]) => { f[i]++; }); return f; };
          const tot = intAlloc(R.map((x, i) => (x.nbase + grow[i]) * ML), GOAL * ML);
          const wh = (v: number) => v >= 0.5 ? String(Math.round(v)) : v > 0.05 ? "<1" : "0";
          const projTot = TQ + GOAL * ML;
          const sg = (v: number) => (v > 0 ? "+" : "") + (v * 100).toFixed(1) + "%";
          return <>
            <h3>ภาพรวม BMA V · Baseline พ.ย. → Growth</h3>
            <p className="fb-lead">Baseline พ.ย. Migrate <b>{fmt(NQ)} หมายเลข / {fmt(NN)} บาท</b> = เฉลี่ย <b>{nAvg.toFixed(1)}/วัน</b> · ธ.ค. ถึง {MD} ธ.ค. เฉลี่ย <b>{dAvg.toFixed(1)}/วัน</b> ({sg(dAvg / nAvg - 1)} จาก พ.ย.) · เป้า {GOAL}/วัน คือ Growth <b>+{Math.round(growth)}/วัน ({sg(GOAL / nAvg - 1)} จาก Baseline พ.ย.)</b></p>
            <div className="fb-tbox"><table className="fb-table">
              <thead><tr><th className="l">ช่วง</th><th>วัน</th><th>Migrate (หมายเลข)</th><th>NET (บาท)</th><th>เฉลี่ย/วัน</th><th>Growth เทียบ Baseline พ.ย.</th></tr></thead>
              <tbody>
                <tr><td className="l"><b>Baseline พ.ย.</b></td><td>{ND}</td><td>{fmt(NQ)}</td><td>{fmt(NN)}</td><td><b>{nAvg.toFixed(1)}</b></td><td>—</td></tr>
                <tr><td className="l">ธ.ค. ทำได้ 1–{MD}</td><td>{MD}</td><td>{fmt(TQ)}</td><td>{fmt(TN)}</td><td><b>{dAvg.toFixed(1)}</b></td><td className={dAvg >= nAvg ? "fb-g" : "fb-r"}>{sg(dAvg / nAvg - 1)}</td></tr>
                <tr><td className="l">ธ.ค. เป้า {MD + 1}–31</td><td>{ML}</td><td>{fmt(GOAL * ML)}</td><td>{fmt(Math.round(GOAL * ML * TN / TQ))}</td><td><b>{GOAL.toFixed(1)}</b></td><td className="fb-r">{sg(GOAL / nAvg - 1)}</td></tr>
              </tbody>
              <tfoot><tr><th className="l">ธ.ค. รวมทั้งเดือน (ถ้าทำตามเป้า)</th><td>31</td><td>{fmt(projTot)}</td><td>{fmt(Math.round(projTot * TN / TQ))}</td><td>{(projTot / 31).toFixed(1)}</td><td>{sg(projTot / 31 / nAvg - 1)}</td></tr></tfoot>
            </table></div>
            <p className="fb-src">NET เป้า/รวมเดือน ประมาณจากค่าเฉลี่ย {fmt(Math.round(TN / TQ))} บาท/หมายเลขของ ธ.ค. · Baseline = Migrate รวมทั้งเดือน พ.ย. ÷ {ND} วัน</p>
            <h3>กระจายเป้า Migrate รายสาขา ({MD + 1}–31 ธ.ค.)</h3>
            <p className="fb-lead">Growth รวม +{Math.round(growth)}/วัน แบ่งให้สาขาที่ยังมีช่องโต ส่วนสาขาที่ทำได้ดีอยู่แล้วคงฐาน พ.ย. ไม่เพิ่มเป้า (ปัดเป็นจำนวนเต็ม · สาขาที่ยอดน้อยกว่า 1 หมายเลข/วัน ดูเป้ารวม {MD + 1}–31 เป็นหลัก ผลรวมเท่ากับ {GOAL * ML})</p>
            <div className="fb-tbox"><table className="fb-table">
              <thead><tr><th className="l">สาขา</th><th>Migrate พ.ย.</th><th>Postpaid พ.ย.</th><th>Baseline พ.ย./วัน</th><th>ธ.ค. 1–{MD}/วัน</th><th>เป้า/วัน</th><th>Growth/วัน</th><th>Growth % จาก พ.ย.</th><th>เป้ารวม {MD + 1}–31</th></tr></thead>
              <tbody>{R.map((x, i) => <tr key={x.n}><td className="l">{x.n}</td><td><b>{fmt(x.nq)}</b></td><td>{fmt(x.np)}</td><td>{wh(x.nbase)}</td><td>{wh(x.dbase)}</td><td><b>{wh(tot[i] / ML)}</b></td><td className={tot[i] / ML - x.nbase > 0.05 ? "fb-r" : ""}>{tot[i] / ML - x.nbase > 0.05 ? "+" + wh(tot[i] / ML - x.nbase) : "0"}</td><td>{x.nbase > 0 ? sg((tot[i] / ML) / x.nbase - 1) : "—"}</td><td><b>{fmt(tot[i])}</b></td></tr>)}</tbody>
              <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(NQ)}</td><td>{fmt(NP)}</td><td>{Math.round(nAvg)}</td><td>{Math.round(dAvg)}</td><td>{GOAL}</td><td>+{Math.round(growth)}</td><td>{sg(GOAL / nAvg - 1)}</td><td>{fmt(sum(tot))}</td></tr></tfoot>
            </table></div>
            <p className="fb-src">วิธีคิด: Baseline = Migrate เฉลี่ยต่อวันของ พ.ย. ทั้งเดือน · Growth รวม BMA V = เป้า {GOAL}/วัน − Baseline · แบ่งตามช่องโต (Postpaid สาขา × Mix พ.ย. เฉลี่ย {pct(mixN)} − Baseline) สาขาที่ Mix สูงกว่าเฉลี่ยแล้วคงฐาน · เป้ารวม = เป้า/วัน × {ML} วัน</p>
            <h3>Migrate รายวัน รายสาขา ธ.ค. (หมายเลข · 1–{MD} ธ.ค.)</h3>
            <div className="fb-tbox"><table className="fb-table">
              <thead><tr><th className="l">สาขา</th>{Array.from({ length: MD }, (_, i) => <th key={i}>{i + 1}</th>)}<th>รวม</th></tr></thead>
              <tbody>{R.map((x) => <tr key={x.n}><td className="l">{x.n}</td>{x.q.map((v, i) => <td key={i} style={{ background: v ? `rgba(29,111,184,${Math.min(0.1 + v * 0.1, 0.6)})` : undefined, textAlign: "center" }}>{v || "·"}</td>)}<td><b>{x.tq}</b></td></tr>)}</tbody>
              <tfoot><tr><th className="l">BMA V รวม</th>{Array.from({ length: MD }, (_, i) => <td key={i} style={{ textAlign: "center" }}>{sum(R.map((x) => x.q[i]))}</td>)}<td>{TQ}</td></tr></tfoot>
            </table></div>
            <p className="fb-src">ที่มา: ไฟล์ Post (Drive) ACTIVITY_GROUP = MIGRATE · ธ.ค. ถึง {MD} ธ.ค. · พ.ย. ครบ 30 วัน · Postpaid จากข้อมูลยอดขายรายสาขา</p>
          </>;
        })()}
      </section>;
    })()}
    {kind === "TOL" && (() => {
      const tmm = tolData["2026-12"];
      if (!tmm) return null;
      const cD = tmm.connectDay, rD = tmm.registerDay, dim = tmm.days, dc = dim - cD, dr = dim - rD;
      const sm = (a: number[], n: number) => a.slice(0, n).reduce((x, y) => x + (y || 0), 0);
      const rows = tmm.shops.map((sh) => {
        const conn = sm(sh.co, cD), reg = sm(sh.ro, rD), tr = sh.tr ?? 0, rr = conn / cD * dim;
        return { name: sh.name, tg: sh.tc, conn, ach: sh.tc > 0 ? conn / sh.tc : 0, pend: sh.po, pendJan: sh.pn, rr, rrAch: sh.tc > 0 ? rr / sh.tc : 0, gap: Math.max(0, sh.tc - conn), needC: Math.max(0, sh.tc - conn) / dc, reg, tr, needR: Math.max(0, tr - reg) / dr, stuck: Math.max(0, reg - conn), ns: (NO_SALES.TOL[sh.name] ?? [0, 0])[0] };
      }).sort((a, b) => a.rrAch - b.rrAch);
      const T = rows.reduce((o, x) => ({ tg: o.tg + x.tg, conn: o.conn + x.conn, pend: o.pend + x.pend, pendJan: o.pendJan + x.pendJan, rr: o.rr + x.rr, gap: o.gap + x.gap, reg: o.reg + x.reg, tr: o.tr + x.tr, stuck: o.stuck + x.stuck, ns: o.ns + x.ns }), { tg: 0, conn: 0, pend: 0, pendJan: 0, rr: 0, gap: 0, reg: 0, tr: 0, stuck: 0, ns: 0 });
      const needC = T.gap / dc, needR = Math.max(0, T.tr - T.reg) / dr;
      const cDaily = Array.from({ length: cD }, (_, d) => tmm.shops.reduce((a, sh) => a + (sh.co[d] || 0), 0));
      const rDaily = Array.from({ length: rD }, (_, d) => tmm.shops.reduce((a, sh) => a + (sh.ro[d] || 0), 0));
      const grp = new Map<string, { n: number; tg: number; conn: number; reg: number; ns: number }>();
      (tmm as unknown as { people?: { position: string; tc: number; co: number[]; ro: number[] }[] }).people?.forEach((p) => {
        const g = grp.get(p.position) ?? { n: 0, tg: 0, conn: 0, reg: 0, ns: 0 }, cn = sm(p.co, cD);
        g.n++; g.tg += p.tc; g.conn += cn; g.reg += sm(p.ro, rD); if (cn === 0) g.ns++; grp.set(p.position, g);
      });
      const asOfTxt = new Date(`${tmm.asOf}T00:00:00+07:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short" });
      const nm = (x: string) => short(x);
      const focus = (x: typeof rows[number]) => [x.pend >= 5 ? "ตาม Pending → Connect" : "", x.stuck >= 5 ? "Telesales Gap Install" : "", x.ns > 0 ? "ยอดแรก (ประกบ No Sales)" : ""].filter(Boolean).join(" · ") || "Upsell เคาน์เตอร์ (Retention / Multi)";
      return <section className="fb-sec">
        <h2><b>4</b> Action เพิ่มยอด TOL <small>(ยอด Connect ถึง {cD} ธ.ค. · Register ถึง {rD} ธ.ค. · เหลือ {dc} วัน · เป้า 100%)</small></h2>
        <h3>ภาพรวมพื้นที่ และรายสาขา</h3>
        <p className="fb-lead">BMA V Connect <b>{fmt(T.conn)} Link ({pct(T.conn / T.tg)})</b> จากเป้า {fmt(T.tg)} · Pending Install {fmt(T.pend)} · Run Rate {fmt(T.rr)} (<b>{pct(T.rr / T.tg)}</b>) · เพื่อปิดเป้า 100% ต้อง <b>Connect {fmt(Math.ceil(needC))} Link/วัน</b> (ตอนนี้ {fmt1(T.conn / cD)}) และ <b>Regis {fmt(Math.ceil(needR))}/วัน</b> (ตอนนี้ {fmt1(T.reg / rD)}) ตั้งแต่ {cD + 1} ธ.ค.</p>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">สาขา</th><th>TG</th><th>Connect</th><th>%Achieve</th><th>Pending (Dec)</th><th>RR</th><th>%RR</th><th>Gap</th><th>ต้อง Connect/วัน</th><th>Regis</th><th>ต้อง Regis/วัน</th></tr></thead>
          <tbody>{rows.map((x) => <tr key={x.name}><td className="l">{nm(x.name)}</td><td>{fmt1(x.tg)}</td><td>{fmt(x.conn)}</td><td>{pct(x.ach)}</td><td className={x.pend >= 5 ? "fb-r" : ""}>{fmt(x.pend)}</td><td>{fmt(x.rr)}</td><td className={x.rrAch < 0.7 ? "fb-r" : x.rrAch >= 1 ? "fb-g" : ""}>{pct(x.rrAch)}</td><td>{fmt1(x.gap)}</td><td><b>{fmt(Math.ceil(x.needC - 1e-9))}</b></td><td>{fmt(x.reg)}</td><td><b>{fmt(Math.ceil(x.needR - 1e-9))}</b></td></tr>)}</tbody>
          <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(T.tg)}</td><td>{fmt(T.conn)}</td><td>{pct(T.conn / T.tg)}</td><td>{fmt(T.pend)}</td><td>{fmt(T.rr)}</td><td>{pct(T.rr / T.tg)}</td><td>{fmt(T.gap)}</td><td><b>{fmt(Math.ceil(needC))}</b></td><td>{fmt(T.reg)}</td><td><b>{fmt(Math.ceil(needR))}</b></td></tr></tfoot>
        </table></div>
        <h3>ยอด Connect / Register รายวัน</h3>
        <div className="fb-tbox" style={{ padding: 8 }}>
          <div style={{ display: "flex", gap: 16, fontSize: 12, flexWrap: "wrap", marginBottom: 4 }}><span style={{ color: "#1d6fb8" }}>■ Connect</span><span style={{ color: "#4a90d9" }}>■ Register</span><span style={{ color: "#e5302f" }}>━ ยอดที่ต้องทำต่อวัน</span><span style={{ color: "#6b7785" }}>▮ เสาร์–อาทิตย์</span></div>
          <TolBars conn={cDaily} reg={rDaily} needC={needC} needR={needR} days={dim} />
        </div>
        <h3>Action เพื่อให้รายวันมียอด Register ตามเป้า</h3>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th>#</th><th className="l">Action</th><th className="l">ทำอย่างไร</th><th className="l">เช็กผล</th></tr></thead>
          <tbody>
            <tr><td>1</td><td className="l"><b>Telesales จาก Gap Install / ลูกค้าเดิม</b></td><td className="l">โทรลูกค้าที่ Register แล้วแต่ยังไม่ Connect (Gap Install {fmt(T.stuck)} Link) และลูกค้าเดิมที่ยังไม่มี TOL (Postpaid / ซิมรายปี) ใช้ช่วงร้านว่าง</td><td className="l">จำนวนที่โทร / นัดติดตั้งได้ ต่อวัน</td></tr>
            <tr><td>2</td><td className="l"><b>Upsell หน้าเคาน์เตอร์ (Retention / Multi)</b></td><td className="l">ลูกค้าที่มาใช้บริการ (ชำระบิล เปลี่ยนซิม/โปร ย้ายค่าย) เสนอ TOL ทุกราย โดยเฉพาะกลุ่ม Retention และ Multi</td><td className="l">Regis จากเคาน์เตอร์ ต่อวัน</td></tr>
            <tr><td>3</td><td className="l"><b>CFR ทุกวัน รายกรุ๊ป Indy</b></td><td className="l">หัวหน้าเช็ก CFR สิ้นวัน แยกตามกรุ๊ป Indy (ตารางด้านล่าง) ติดตามคนที่ยังไม่มี Connect {fmt(T.ns)} คนก่อน</td><td className="l">Connect / Regis รายกรุ๊ป เทียบเป้า</td></tr>
            <tr><td>4</td><td className="l"><b>ติดตาม Pending และ Gap Install ให้กลับมาเป็น Connect</b></td><td className="l">Pending Install Dec {fmt(T.pend)} (ยกยอด Jan {fmt(T.pendJan)}) ตามนัดช่างทุกวัน เคลียร์เคสค้าง แล้วนับเป็น Connect ภายในเดือน</td><td className="l">Pending ลดลง / Connect เพิ่ม ต่อวัน</td></tr>
          </tbody>
        </table></div>
        {grp.size > 0 && <><h3>CFR รายกรุ๊ป Indy (Connect ถึง {cD} ธ.ค.)</h3>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">กรุ๊ป Indy</th><th>คน</th><th>เป้า (Link)</th><th>Connect</th><th>%Achieve</th><th>Regis</th><th>ยังไม่มี Connect (คน)</th></tr></thead>
          <tbody>{[...grp.entries()].sort((a, b) => a[1].conn / (a[1].tg || 1) - b[1].conn / (b[1].tg || 1)).map(([k, g]) => <tr key={k}><td className="l">{k}</td><td>{g.n}</td><td>{fmt1(g.tg)}</td><td>{fmt(g.conn)}</td><td className={g.conn / (g.tg || 1) < 0.3 ? "fb-r" : ""}>{pct(g.conn / (g.tg || 1))}</td><td>{fmt(g.reg)}</td><td className={g.ns / g.n >= 0.5 ? "fb-r" : ""}>{g.ns} จาก {g.n}</td></tr>)}</tbody>
        </table></div></>}
        <h3>ติดตาม Pending / Gap Install รายสาขา</h3>
        <div className="fb-tbox"><table className="fb-table">
          <thead><tr><th className="l">สาขา</th><th>Pending Dec</th><th>Pending Jan</th><th>Gap Install (Regis − Connect · ต้องติดตาม)</th><th>No Sales (คน)</th><th className="l">โฟกัส</th></tr></thead>
          <tbody>{rows.map((x) => <tr key={x.name}><td className="l">{nm(x.name)}</td><td className={x.pend >= 5 ? "fb-r" : ""}>{fmt(x.pend)}</td><td>{fmt(x.pendJan)}</td><td className={x.stuck >= 5 ? "fb-r" : ""}>{fmt(x.stuck)}</td><td>{x.ns}</td><td className="l">{focus(x)}</td></tr>)}</tbody>
          <tfoot><tr><th className="l">BMA V รวม</th><td>{fmt(T.pend)}</td><td>{fmt(T.pendJan)}</td><td>{fmt(T.stuck)}</td><td>{T.ns}</td><td></td></tr></tfoot>
        </table></div>
        <p className="fb-src">ที่มา: Performance-TrueOnline (kittiphanaum.github.io) Connect ถึง {cD} ธ.ค. · Register ถึง {rD} ธ.ค. · Pending ณ {asOfTxt} · RR = Connect ÷ {cD} × {dim} · ต้องทำ/วัน = (เป้า − ยอดจริง) ÷ {dc} วัน (Regis ใช้เป้า Register ÷ {dr} วัน) · No Sales (ยอดแรก) ณ 14 ธ.ค. จาก PDT By Indy · โฟกัสสาขา: Pending ≥ 5 / Gap Install ≥ 5 / มี No Sales</p>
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
