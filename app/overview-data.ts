// ข้อมูลระดับร้านของหน้า All Product (6 product) จากแท็บ Dashboard_Data
import { GOOGLE_SHEET_CSV_URL } from "./google-sheet-data";

export const OVERVIEW_PRODUCTS = ["POST", "TOL", "DEVICE", "GIA", "PRE", "TVS"] as const;
export type OverviewProduct = (typeof OVERVIEW_PRODUCTS)[number];
export type Unit = "amt" | "qty";

const PRODUCT_KEY: Record<string, OverviewProduct> = {
  Postpay: "POST", TrueOnline: "TOL", Device: "DEVICE", GIA: "GIA", Prepay: "PRE", PRE: "PRE", TVS: "TVS",
};

/** [shop, product, unit, target, mtd, runrate, previousActual, daily] */
export type ShopRow = [string, OverviewProduct, Unit, number, number, number, number, number[]];
export type ShopMonth = { asOf: string; days: number; rows: ShopRow[] };
export type ShopData = Record<string, ShopMonth>;

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [], value = "", quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '"' && quoted && text[i + 1] === '"') { value += '"'; i += 1; }
    else if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) { row.push(value); value = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i += 1;
      row.push(value); rows.push(row); row = []; value = "";
    } else value += c;
  }
  if (value || row.length) { row.push(value); rows.push(row); }
  return rows;
}

const num = (value = "") => Number(value.replace(/,/g, "").trim()) || 0;
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

export function shopDataFromCsv(csv: string): ShopData {
  const [headers, ...rows] = parseCsv(csv);
  const at = (name: string) => headers.findIndex((h) => h.trim() === name);
  const col = Object.fromEntries(["Month", "AsOf", "DaysInMonth", "Product", "BranchName", "Unit", "Target", "Runrate", "PreviousActual", "Day01"].map((n) => [n, at(n)]));
  if (Object.values(col).some((i) => i < 0)) throw new Error("Google Sheet is missing a column");
  const out: ShopData = {};
  for (const row of rows) {
    const product = PRODUCT_KEY[row[col.Product]?.trim()];
    const [name, year] = (row[col.Month] ?? "").trim().split(/\s+/);
    const m = MONTHS.indexOf((name ?? "").toLowerCase());
    const date = (row[col.AsOf] ?? "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    const asOf = date ? `${date[3]}-${date[2].padStart(2, "0")}-${date[1].padStart(2, "0")}` : (row[col.AsOf] ?? "").trim();
    if (!product || m < 0 || !asOf) continue;
    const key = `${year}-${String(m + 1).padStart(2, "0")}`;
    // ต.ค. เก็บไว้เป็นฐาน WoW ของต้น พ.ย. (หน้าเว็บให้เลือกตั้งแต่ พ.ย.)
    if (key < "2026-10") continue;
    const days = num(row[col.DaysInMonth]) || 30;
    const month = (out[key] ??= { asOf, days, rows: [] });
    if (asOf > month.asOf) month.asOf = asOf;
    const daily = Array.from({ length: days }, (_, d) => num(row[col.Day01 + d]));
    const mtd = daily.reduce((sum, value) => sum + value, 0);
    month.rows.push([row[col.BranchName].trim(), product, row[col.Unit].trim().toUpperCase() === "QTY" ? "qty" : "amt",
      num(row[col.Target]), mtd, num(row[col.Runrate]), num(row[col.PreviousActual]), daily]);
  }
  if (!Object.keys(out).length) throw new Error("Google Sheet has no overview rows");
  return out;
}

export async function loadShopData(signal?: AbortSignal) {
  const response = await fetch(`${GOOGLE_SHEET_CSV_URL}&_=${Date.now()}`, { cache: "no-store", signal });
  if (!response.ok) throw new Error(`Google Sheet request failed: ${response.status}`);
  return shopDataFromCsv(await response.text());
}
