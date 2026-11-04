export type ProductName = "Device" | "GIA" | "Postpay" | "TrueOnline";

export type ProductValue = {
  target: number;
  daily: number[];
  dailyByDate?: Record<string, number>;
  runrate: number;
  julyActual: number;
};

export type Branch = {
  name: string;
  tds: number | null;
  ww: number | null;
  products: Record<ProductName, ProductValue>;
};

export type DashboardData = {
  meta: {
    area: string;
    month: string;
    monthKey?: string;
    asOf: string;
    targetUpdated: string;
    daysInMonth: number;
    currency: string;
  };
  products: ProductName[];
  branches: Branch[];
};

export const GOOGLE_SHEET_ID = "1UTvefrVV2fuCS07_dAxvsp2NLAtMumQumyw8gvbMl4w";
export const GOOGLE_SHEET_TAB = "Dashboard_Data";
export const GOOGLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/edit`;
export const GOOGLE_SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRL3jDKCZEI0VJuYlPlRZCkTqH4tBwEQoSkcfQGmXzMs0SgbDCqrkdukhk2Gko9DoW9zwyE7hUs-h0w/pub?gid=54305357&single=true&output=csv";

const PRODUCT_NAMES: ProductName[] = ["Device", "GIA", "Postpay", "TrueOnline"];
const PRODUCT_UNITS: Record<ProductName, "THB" | "QTY"> = {
  Device: "THB",
  GIA: "THB",
  Postpay: "THB",
  TrueOnline: "QTY",
};
const MONTH_NUMBERS: Record<string, string> = {
  january: "01",
  february: "02",
  march: "03",
  april: "04",
  may: "05",
  june: "06",
  july: "07",
  august: "08",
  september: "09",
  october: "10",
  november: "11",
  december: "12",
};

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];

    if (character === '"' && quoted && next === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      row.push(value);
      value = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && next === "\n") index += 1;
      row.push(value);
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      value = "";
    } else {
      value += character;
    }
  }

  row.push(value);
  if (row.some((cell) => cell !== "")) rows.push(row);
  return rows;
}

function toNumber(value: string) {
  const parsed = Number(value.replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function toIdentifier(value: string) {
  const normalized = value.trim();
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function toIsoDate(value: string) {
  const normalized = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return normalized;

  const match = normalized.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!match) throw new Error(`Invalid date from Google Sheet: ${value}`);
  const [, day, month, year] = match;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function toMonthPrefix(value: string) {
  const match = value.trim().match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (!match) throw new Error(`Invalid reporting month from Google Sheet: ${value}`);
  const month = MONTH_NUMBERS[match[1].toLowerCase()];
  if (!month) throw new Error(`Invalid reporting month from Google Sheet: ${value}`);
  return `${match[2]}-${month}`;
}

export function dashboardDataFromCsv(csv: string, selectedMonthPrefix?: string): DashboardData {
  const [headers, ...values] = parseCsv(csv);
  if (!headers || values.length === 0) throw new Error("Google Sheet returned no dashboard rows");

  const column = new Map(headers.map((header, index) => [header.trim(), index]));
  const required = ["Area", "Month", "AsOf", "TargetUpdated", "DaysInMonth", "Product", "BranchName", "TDS", "WW", "Target", "Runrate"];
  for (const header of required) {
    if (!column.has(header)) throw new Error(`Google Sheet is missing column: ${header}`);
  }

  const read = (row: string[], header: string) => row[column.get(header) ?? -1] ?? "";
  const canonicalRows = values.filter((row) => {
    const product = read(row, "Product").trim() as ProductName;
    if (!PRODUCT_NAMES.includes(product) || !read(row, "BranchName").trim()) return false;
    return !column.has("Unit") || read(row, "Unit").trim().toUpperCase() === PRODUCT_UNITS[product];
  });
  if (canonicalRows.length === 0) throw new Error("Google Sheet has no rows in the expected Product units");

  const latestAsOf = canonicalRows.reduce((latest, row) => {
    const rowAsOf = toIsoDate(read(row, "AsOf"));
    return rowAsOf > latest ? rowAsOf : latest;
  }, "");
  const eligibleMonthPrefixes = canonicalRows
    .map((row) => toMonthPrefix(read(row, "Month")))
    .filter((month) => month <= latestAsOf.slice(0, 7));
  const availableMonths = [...new Set(canonicalRows.map((row) => toMonthPrefix(read(row, "Month"))))]
    .filter((month) => month <= latestAsOf.slice(0, 7))
    .sort();
  const reportingMonthPrefix = selectedMonthPrefix ?? eligibleMonthPrefixes.sort().at(-1)
    ?? toMonthPrefix(read(canonicalRows[0], "Month"));
  if (!availableMonths.includes(reportingMonthPrefix)) {
    throw new Error(`Google Sheet has no dashboard rows for ${reportingMonthPrefix}`);
  }
  const reportingRows = canonicalRows.filter((row) => toMonthPrefix(read(row, "Month")) === reportingMonthPrefix);
  const first = reportingRows[0];
  const daysInMonth = Math.max(1, Math.min(31, Math.round(toNumber(read(first, "DaysInMonth")))));
  const asOf = reportingRows.reduce((latest, row) => {
    const rowAsOf = toIsoDate(read(row, "AsOf"));
    return rowAsOf > latest ? rowAsOf : latest;
  }, "");
  const datedColumns = headers.flatMap((header, index) => {
    const match = header.trim().match(/^(?:Date[_-]?)?(\d{4}-\d{2}-\d{2})$/i);
    return match ? [{ date: match[1], index }] : [];
  });
  const historyByBranchProduct = new Map<string, Record<string, number>>();
  for (const row of canonicalRows) {
    const product = read(row, "Product").trim() as ProductName;
    const branchName = read(row, "BranchName").trim();
    const rowMonthPrefix = toMonthPrefix(read(row, "Month"));
    const key = `${branchName}\u0000${product}`;
    const history = historyByBranchProduct.get(key) ?? {};
    const rowDays = Math.max(1, Math.min(31, Math.round(toNumber(read(row, "DaysInMonth")))));
    for (let index = 0; index < rowDays; index += 1) {
      const raw = read(row, `Day${String(index + 1).padStart(2, "0")}`).trim();
      if (raw !== "") history[`${rowMonthPrefix}-${String(index + 1).padStart(2, "0")}`] = toNumber(raw);
    }
    for (const { date, index } of datedColumns) {
      const raw = (row[index] ?? "").trim();
      if (raw !== "") history[date] = toNumber(raw);
    }
    historyByBranchProduct.set(key, history);
  }
  const branches = new Map<string, Branch>();

  for (const row of reportingRows) {
    const product = read(row, "Product").trim() as ProductName;
    const branchName = read(row, "BranchName").trim();

    let branch = branches.get(branchName);
    if (!branch) {
      branch = {
        name: branchName,
        tds: toIdentifier(read(row, "TDS")),
        ww: toIdentifier(read(row, "WW")),
        products: {} as Record<ProductName, ProductValue>,
      };
      branches.set(branchName, branch);
    }

    const daily = Array.from({ length: daysInMonth }, (_, index) =>
      toNumber(read(row, `Day${String(index + 1).padStart(2, "0")}`)));
    const dailyByDate = historyByBranchProduct.get(`${branchName}\u0000${product}`) ?? {};

    branch.products[product] = {
      target: toNumber(read(row, "Target")),
      runrate: toNumber(read(row, "Runrate")),
      julyActual: column.has("PreviousActual")
        ? toNumber(read(row, "PreviousActual"))
        : column.has("JulyActual") ? toNumber(read(row, "JulyActual")) : 0,
      daily,
      dailyByDate,
    };
  }

  const completeBranches = Array.from(branches.values()).filter((branch) =>
    PRODUCT_NAMES.every((product) => branch.products[product]));
  if (completeBranches.length === 0) throw new Error("Google Sheet has no complete branch data");

  return {
    meta: {
      area: read(first, "Area").trim() || "BMAV-Central",
      month: read(first, "Month").trim(),
      monthKey: reportingMonthPrefix,
      asOf,
      targetUpdated: toIsoDate(read(first, "TargetUpdated")),
      daysInMonth,
      currency: "THB",
    },
    products: PRODUCT_NAMES,
    branches: completeBranches,
  };
}

export function dashboardMonthsFromCsv(csv: string): DashboardData[] {
  const [headers, ...rows] = parseCsv(csv);
  const monthIndex = headers.findIndex((header) => header.trim() === "Month");
  const asOfIndex = headers.findIndex((header) => header.trim() === "AsOf");
  if (monthIndex < 0 || asOfIndex < 0) throw new Error("Google Sheet is missing Month or AsOf columns");
  const latestAsOf = rows.reduce((latest, row) => {
    const rowAsOf = toIsoDate(row[asOfIndex] ?? "");
    return rowAsOf > latest ? rowAsOf : latest;
  }, "");
  const monthPrefixes = [...new Set(rows.map((row) => toMonthPrefix(row[monthIndex] ?? "")))]
    .filter((month) => month <= latestAsOf.slice(0, 7))
    .sort();
  if (monthPrefixes.length === 0) throw new Error("Google Sheet has no available reporting months");
  return monthPrefixes.map((month) => dashboardDataFromCsv(csv, month));
}

export async function loadGoogleSheetData(signal?: AbortSignal) {
  const endpoint = `${GOOGLE_SHEET_CSV_URL}&_=${Date.now()}`;
  const response = await fetch(endpoint, { cache: "no-store", signal });
  if (!response.ok) throw new Error(`Google Sheet request failed: ${response.status}`);
  return dashboardMonthsFromCsv(await response.text());
}

