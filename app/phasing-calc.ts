// คำนวณ Target รายวันตามจังหวะเดือน 8-7-7-9 (Period Portion จากไฟล์ + น้ำหนักเสาร์-อาทิตย์จากประวัติ BMA V)
export type Phasing = { days: number; periodLens: number[]; periodShare: number[]; weights: number[]; weekend: boolean[]; dow: number[]; fraction: number[] };

export const dowOf = (month: string, day: number) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, day)).getUTCDay();

/** น้ำหนักวันหยุดเทียบวันทำงาน จากประวัติรายวัน (ค่าเฉลี่ยเสาร์-อาทิตย์ ÷ ค่าเฉลี่ยวันธรรมดา) */
export function weekendRatio(history: { month: string; daily: number[] }[]) {
  let we = 0, weN = 0, wd = 0, wdN = 0;
  for (const { month, daily } of history) daily.forEach((v, i) => {
    const d = dowOf(month, i + 1);
    if (d === 0 || d === 6) { we += v; weN += 1; } else { wd += v; wdN += 1; }
  });
  if (!weN || !wdN || wd <= 0) return 1;
  return Math.min(3, Math.max(0.5, we / weN / (wd / wdN)));
}

export function phase(month: string, days: number, periodLens: number[], periodShare: number[], ratio: number): Phasing {
  const dow = Array.from({ length: days }, (_, i) => dowOf(month, i + 1));
  const weekend = dow.map((d) => d === 0 || d === 6);
  const weights = weekend.map((w) => (w ? ratio : 1));
  const fraction = new Array<number>(days).fill(0);
  let start = 0;
  periodLens.forEach((len, p) => {
    const slice = weights.slice(start, start + len);
    const sum = slice.reduce((a, b) => a + b, 0) || 1;
    slice.forEach((w, i) => { fraction[start + i] = periodShare[p] * w / sum; });
    start += len;
  });
  return { days, periodLens, periodShare, weights, weekend, dow, fraction };
}

export const periodOfDay = (lens: number[], day: number) => { let s = 0; for (let i = 0; i < lens.length; i += 1) { s += lens[i]; if (day <= s) return i; } return lens.length - 1; };
