// สรุปผู้บริหารแบบคำนวณจากตัวเลขตามตัวกรอง (กติกาคงที่ ไม่ได้เขียนข้อความไว้ล่วงหน้าตามเดือน)
export type Figures = { target: number; mtd: number; rr: number; prev: number; week: number; base: number; weekMissing: boolean; achActual?: boolean };
export type Item = { name: string; unit: string; t: Figures };
export type Insight = { summary: string[]; risks: string[]; fixes: string[]; actions: string[] };
export type Period = { daysLeft: number; asOfDay: number };

const fmt = (n: number) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
const average = (n: number) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: n < 10 ? 1 : 0 }).format(n);
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const signed = (n: number) => `${n >= 0 ? "+" : ""}${pct(n)}`;
// Indy (achActual): %Achieve = Actual ÷ Target; Area / Shop: Run Rate ÷ Target
const ach = (t: Figures) => t.target > 0 ? (t.achActual ? t.mtd : t.rr) / t.target : null;
const mom = (t: Figures) => t.prev > 0 ? t.rr / t.prev - 1 : null;
const wow = (t: Figures) => !t.weekMissing && t.base > 0 ? t.week / t.base - 1 : null;
const list = (parts: string[], max = 4) => parts.slice(0, max).join(", ") + (parts.length > max ? ` และอีก ${parts.length - max}` : "");

const PLAYBOOK: Record<string, string> = {
  Postpay: "ตั้งเป้าปิดรายวันต่อคน เสนอ MNP/ย้ายค่ายและเติมเงินเป็นรายเดือนกับลูกค้าที่เข้าร้านทุกราย",
  TOL: "ทำรายชื่อลูกค้าที่สนใจและติดตามนัดติดตั้งทุกวัน เสนอแพ็กพ่วงมือถือ และออกบูธรอบร้าน",
  Device: "เสนอผ่อน/เทิร์นเครื่องและแพ็กพ่วงรายเดือน เช็กสต็อกรุ่นขายดีก่อนช่วงพีก",
  GIA: "เสนออุปกรณ์เสริมคู่กับการขายเครื่องทุกบิล จัดเซ็ตราคาและโชว์สินค้าหน้าเคาน์เตอร์",
  Prepay: "เสนอซิมใหม่และแพ็กเติมเงินที่จุดรับชำระ เน้นลูกค้า walk-in และนักท่องเที่ยว",
  TVS: "ตรวจนิยามยอดและเป้า TVS ก่อน แล้วเสนอ TVS NOW พ่วงกับ TOL และรายเดือน",
};

const horizon = (p: Period) => p.daysLeft ? `เหลือ ${p.daysLeft} วัน` : "ปิดเดือนแล้ว";
const early = (p: Period) => p.daysLeft && p.asOfDay <= 10 ? [`Run Rate คำนวณจากข้อมูลเพียง ${p.asOfDay} วัน ตัวเลขอาจแกว่งมาก`] : [];

function gapText(item: Item, p: Period) {
  const gap = Math.max(0, item.t.target - item.t.mtd);
  if (!p.daysLeft) return `ต่ำกว่าเป้า ${fmt(gap)} ${item.unit}`;
  return `ขาด ${fmt(gap)} ${item.unit} ต้องทำวันละ ${fmt(Math.ceil(gap / p.daysLeft))} (ปัจจุบันเฉลี่ย ${average(item.t.mtd / Math.max(1, p.asOfDay))})`;
}

/** หลาย Product ของพื้นที่/สาขาเดียว */
export function productInsight(scope: string, items: Item[], period: Period): Insight {
  const rated = items.filter((i) => ach(i.t) !== null).sort((a, b) => ach(b.t)! - ach(a.t)!);
  if (!rated.length) return { summary: [`${scope}: ไม่มีเป้าตามตัวกรองนี้`], risks: [], fixes: [], actions: [] };
  const passed = rated.filter((i) => ach(i.t)! >= 1);
  const risk = rated.filter((i) => ach(i.t)! < 0.85).reverse();
  const behind = rated.filter((i) => ach(i.t)! < 1).reverse();
  const downMom = rated.filter((i) => (mom(i.t) ?? 0) <= -0.1);
  const downWow = rated.filter((i) => (wow(i.t) ?? 0) <= -0.1);
  const up = rated.filter((i) => (mom(i.t) ?? 0) > 0);
  const best = rated[0], worst = rated[rated.length - 1];
  return {
    summary: [
      `${scope}: ถึงเป้าตาม Run Rate ${passed.length}/${rated.length} Product (${horizon(period)})`,
      `ดีสุด ${best.name} ${pct(ach(best.t)!)} • ต่ำสุด ${worst.name} ${pct(ach(worst.t)!)}`,
      ...(up.length ? [`เติบโตจากเดือนก่อน: ${list(up.map((i) => `${i.name} ${signed(mom(i.t)!)}`))}`] : []),
    ],
    risks: [
      ...(risk.length ? [`ต่ำกว่า 85%: ${list(risk.map((i) => `${i.name} ${pct(ach(i.t)!)}`), 6)}`] : []),
      ...(downMom.length ? [`ลดลงจากเดือนก่อน: ${list(downMom.map((i) => `${i.name} ${signed(mom(i.t)!)}`))}`] : []),
      ...(downWow.length ? [`ลดลงจากสัปดาห์ก่อน: ${list(downWow.map((i) => `${i.name} ${signed(wow(i.t)!)}`))}`] : []),
      ...early(period),
    ],
    fixes: behind.slice(0, 3).map((i) => `${i.name}: ${gapText(i, period)}`),
    actions: behind.slice(0, 3).map((i) => `${i.name}: ${PLAYBOOK[i.name] ?? "กำหนดเป้ารายวันและติดตามผลทุกวัน"}`),
  };
}

/** หลายสาขาของ Product เดียว */
export function shopInsight(product: string, unit: string, shops: Item[], total: Figures, period: Period): Insight {
  const rated = shops.filter((s) => ach(s.t) !== null).sort((a, b) => ach(b.t)! - ach(a.t)!);
  if (!rated.length) return { summary: [`${product}: ไม่มีเป้าตามตัวกรองนี้`], risks: [], fixes: [], actions: [] };
  const passed = rated.filter((s) => ach(s.t)! >= 1);
  const risk = rated.filter((s) => ach(s.t)! < 0.85);
  const short = rated.map((s) => ({ ...s, miss: Math.max(0, s.t.target - s.t.rr) })).filter((s) => s.miss > 0).sort((a, b) => b.miss - a.miss);
  const allMiss = short.reduce((sum, s) => sum + s.miss, 0);
  const top = short.slice(0, 3);
  const zero = rated.filter((s) => s.t.mtd === 0);
  const falling = rated.filter((s) => (mom(s.t) ?? 0) <= -0.2).sort((a, b) => mom(a.t)! - mom(b.t)!);
  return {
    summary: [
      `${product} รวม ${ach(total) === null ? "—" : pct(ach(total)!)} ของเป้า${mom(total) === null ? "" : ` • MoM ${signed(mom(total)!)}`}${wow(total) === null ? "" : ` • WoW ${signed(wow(total)!)}`}`,
      `ถึงเป้า ${passed.length}/${rated.length} สาขา (${horizon(period)})`,
      `นำ: ${list(rated.slice(0, 2).map((s) => `${s.name} ${pct(ach(s.t)!)}`))}`,
    ],
    risks: [
      ...(risk.length ? [`ต่ำกว่า 85% จำนวน ${risk.length} สาขา ต่ำสุด ${list([...risk].reverse().map((s) => `${s.name} ${pct(ach(s.t)!)}`), 3)}`] : []),
      ...(zero.length ? [`ยังไม่มียอด: ${list(zero.map((s) => s.name))}`] : []),
      ...(falling.length ? [`ลดลงจากเดือนก่อนเกิน 20%: ${list(falling.map((s) => `${s.name} ${signed(mom(s.t)!)}`), 3)}`] : []),
      ...early(period),
    ],
    fixes: top.map((s) => `${s.name}: ${gapText({ name: s.name, unit, t: s.t }, period)} คิดเป็น ${pct(s.miss / allMiss)} ของส่วนที่ขาดตาม Run Rate`),
    actions: top.length ? [
      `เร่ง ${top.map((s) => s.name).join(", ")} ก่อน เพราะมีผลต่อยอดรวมมากที่สุด`,
      PLAYBOOK[product],
      ...(passed.length ? [`ถอดวิธีขายจาก ${passed[0].name} ไปใช้กับสาขาที่ต่ำกว่าแผน`] : []),
    ] : ["ทุกสาขาถึงเป้าตาม Run Rate ให้รักษาจังหวะการปิดรายวัน"],
  };
}

export type Row = { name: string; cells: Record<string, Figures> };

/** ตารางหลายสาขา × หลาย Product หรือ รายคน × หลาย Product */
export function matrixInsight(kind: "สาขา" | "คน", rows: Row[], products: { key: string; name: string }[], period: Period): Insight {
  if (!rows.length) return { summary: ["ไม่พบข้อมูลตามตัวกรอง"], risks: [], fixes: [], actions: [] };
  const targeted = (r: Row) => products.filter((p) => r.cells[p.key].target > 0);
  const passCount = (r: Row) => targeted(r).filter((p) => ach(r.cells[p.key])! >= 1).length;
  const ranked = rows.filter((r) => targeted(r).length).sort((a, b) => passCount(b) - passCount(a));
  const none = ranked.filter((r) => passCount(r) === 0);
  const stats = products.map((p) => {
    const have = rows.filter((r) => r.cells[p.key].target > 0);
    return { name: p.name, have: have.length, pass: have.filter((r) => ach(r.cells[p.key])! >= 1).length, zero: have.filter((r) => r.cells[p.key].mtd === 0) };
  }).filter((s) => s.have);
  const weak = [...stats].sort((a, b) => a.pass / a.have - b.pass / b.have);
  const zeros = [...stats].filter((s) => s.zero.length).sort((a, b) => b.zero.length / b.have - a.zero.length / a.have);
  const leaders = ranked.filter((r) => passCount(r) > 0).slice(0, 3);
  return {
    summary: [
      `${rows.length} ${kind} • ถึงเป้าอย่างน้อย 1 Product ${ranked.length - none.length} ${kind} (${horizon(period)})`,
      ...(leaders.length ? [`ผ่านมากสุด: ${list(leaders.map((r) => `${r.name} ${passCount(r)}/${targeted(r).length}`))}`] : []),
    ],
    risks: [
      ...(none.length ? [`ยังไม่ถึงเป้าสัก Product: ${none.length} ${kind}${kind === "สาขา" ? ` (${list(none.map((r) => r.name))})` : ""}`] : []),
      ...(zeros.length ? [`ยังไม่มียอด: ${list(zeros.map((s) => `${s.name} ${s.zero.length}/${s.have}`))}`] : []),
      ...early(period),
    ],
    fixes: weak.slice(0, 3).map((s) => `${s.name}: ถึงเป้า ${s.pass}/${s.have} ${kind}${s.zero.length ? ` ยังไม่มียอด ${s.zero.length} ${kind}` : ""}`),
    actions: [
      ...(zeros[0] ? [kind === "คน"
        ? `ติดตามรายคนที่ยังไม่มียอด ${zeros[0].name} (${zeros[0].zero.length} คน) กำหนดเป้าเปิดยอดแรกภายใน 3 วัน`
        : `ให้สาขาที่ยังไม่มียอด ${zeros[0].name} เปิดยอดแรกภายใน 3 วัน: ${list(zeros[0].zero.map((r) => r.name))}`] : []),
      ...weak.slice(0, 2).map((s) => `${s.name}: ${PLAYBOOK[s.name]}`),
      ...(leaders[0] ? [`ให้ ${leaders[0].name} แชร์วิธีขายใน Morning Brief`] : []),
    ],
  };
}
