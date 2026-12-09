#!/usr/bin/env python3
"""อ่านไฟล์ Summary_877X (portion ราย Week ต่อ Product) -> app/week-portion.json
ใช้: python3 scripts/week_portion_from_xlsx.py <Summary_877X.xlsx>
Portion = ยอดรวมของ Week นั้น (ทุกเดือนในไฟล์) ÷ ยอดรวมทุก Week"""
import json, os, sys, openpyxl

OUT = os.path.join(os.path.dirname(__file__), "..", "app", "week-portion.json")
GROUPS = {"Device": "Device", "Honor": "Device", "HUAWEI": "Device", "IPAD": "Device", "IPHONE": "Device", "OPPO": "Device", "REALME": "Device",
          "SAMSUNG": "Device", "VIVO": "Device", "XIAOMI": "Device", "GIA": "GIA & อื่นๆ", "ACCESSORIES": "GIA & อื่นๆ", "GADGET": "GIA & อื่นๆ", "IOT": "GIA & อื่นๆ",
          "POST": "Postpay / TOL / Prepay", "TOL": "Postpay / TOL / Prepay", "PREPAID": "Postpay / TOL / Prepay"}
def group_of(name):
    return GROUPS.get(name, "Retention" if name.startswith("RETENTION") else "อื่นๆ")

def main(path):
    wb = openpyxl.load_workbook(path, data_only=True)
    cond = wb["Condition Setting"]
    days = {}
    for col in range(3, cond.max_column + 1):
        n = cond.cell(2, col).value
        if isinstance(n, (int, float)):
            w = [cond.cell(r, col).value for r in (3, 4, 5)]
            days[str(int(n))] = [int(x) for x in w] + [int(n) - sum(int(x) for x in w)]
    sheets = []
    for ws in wb.worksheets[1:]:
        rows = list(ws.iter_rows(values_only=True))
        head = rows[2]
        months = [(i, h) for i, h in enumerate(head[1:5], 1) if h and h != "Total"]
        weeks = [rows[r] for r in range(3, 7)]
        use = [(i, m) for i, m in months if any(isinstance(w[i], (int, float)) for w in weeks)]
        vals = [[float(w[i] or 0) for i, _ in use] for w in weeks]
        grand = sum(sum(v) for v in vals)
        if grand <= 0:
            continue
        sheets.append({"key": ws.title, "label": ws.title if ws.title == "IOT" else str(head[0]), "group": group_of(ws.title), "metric": str(rows[1][1] or ""),
                       "months": [m for _, m in use], "weeks": [[round(x, 2) for x in v] for v in vals],
                       "share": [round(sum(v) / grand, 4) for v in vals]})
    json.dump({"source": "Summary 877X Dec (Export)", "days": days, "sheets": sheets}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for s in sheets:
        print(f"{s['label']:12} {s['months']} " + " ".join(f"{x*100:5.1f}%" for x in s["share"]))
    print(days)

if __name__ == "__main__":
    main(sys.argv[1])
