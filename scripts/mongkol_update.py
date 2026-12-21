"""เบอร์มงคล BMA V: build app/mongkol-data.json from Lucky_Number_by_Employee_*.xlsx (sheet 'Lucky Dec 2026' style).
Usage: python3 scripts/mongkol_update.py <Lucky_Number_by_Employee.xlsx> [--area "BMA V - Central"]
       [--carry-targets-from <older_xlsx_with_Target_column>]  (when the new file has no per-employee Target column)
"""
import argparse, json, re, datetime, pandas as pd
ap = argparse.ArgumentParser(); ap.add_argument('xlsx'); ap.add_argument('--area', default='BMA V - Central')
ap.add_argument('--carry-targets-from', default=None, help='older workbook (same layout) to pull per-employee Target from, keyed by emp_id8')
a = ap.parse_args()


def pick_sheet_and_header(path):
    x = pd.ExcelFile(path)
    cands = [s for s in x.sheet_names if s.lower().startswith('lucky') and 'transaction' not in s.lower()]
    if not cands:  # ไฟล์รายเดือน (Lucky_Number_Monthly_...): ใช้ชีตเดือนล่าสุดที่มี emp_id8 (ไม่บังคับว่าต้องมี Target แล้ว)
        def has_empid(s):
            r = pd.read_excel(x, s, header=None, nrows=10)
            return any('emp_id8' in [str(v).strip() for v in r.iloc[i]] for i in range(len(r)))
        cands = [s for s in reversed(x.sheet_names) if re.match(r'[A-Za-z]{3}\s*\d{4}', s) and has_empid(s)][:1]
    if not cands:
        raise SystemExit(f'cannot find a Lucky/month sheet with emp_id8 in {path}')
    sheet = cands[0]
    raw = pd.read_excel(x, sheet, header=None, nrows=10)
    hdr = next(i for i in range(len(raw)) if 'emp_id8' in [str(v).strip() for v in raw.iloc[i]])  # บางไฟล์มีแถว subtotal อยู่บนหัวตาราง
    d = pd.read_excel(x, sheet, header=hdr, dtype={'emp_id8': str, 'shop_code': str})
    d.columns = [str(c).replace('\n', ' ').strip() for c in d.columns]
    return sheet, d


sheet, d = pick_sheet_and_header(a.xlsx)
days = [c for c in d.columns if re.fullmatch(r'D\d{1,2}', c)]
filled = [c for c in days if d[c].notna().any()]
n = len(filled)
m = re.search(r'([A-Za-z]{3})\s*(\d{4})', sheet); mon = datetime.datetime.strptime(m.group(1) + m.group(2), '%b%Y') if m else None
dim = pd.Period(mon, 'M').days_in_month if mon else 31
d = d[d['Area'] == a.area].copy()
d['emp_id8'] = d['emp_id8'].str.strip()
d['Shop Name'] = d['Shop Name'].str.strip().replace({'True Shop Central World 4Fl.': 'True Shop Central World Fl.4'})
d['act'] = d[filled].fillna(0).sum(axis=1)

carried = 0
if 'Target' not in d.columns:
    d['Target'] = float('nan')
if a.carry_targets_from:
    _, old = pick_sheet_and_header(a.carry_targets_from)
    if 'Target' not in old.columns:
        raise SystemExit(f'--carry-targets-from file has no Target column either: {a.carry_targets_from}')
    old['emp_id8'] = old['emp_id8'].str.strip()
    tmap = dict(zip(old['emp_id8'], pd.to_numeric(old['Target'], errors='coerce')))
    need = d['Target'].isna()
    d.loc[need, 'Target'] = d.loc[need, 'emp_id8'].map(tmap)
    carried = int(need.sum())
missing_ids = list(d.loc[d['Target'].isna(), 'emp_id8'])
d['Target'] = pd.to_numeric(d['Target'], errors='coerce').fillna(0)  # บางคนไม่มี target ในไฟล์ หรือหาไม่เจอแม้ใน carry file
fr = lambda act, tg: (act / n * dim / tg) if tg > 0 and n else 0
indies = []
for _, r in d.sort_values(['Shop Name', 'name_eng']).iterrows():
    tg = float(r['Target'] or 0); act = float(r['act'])
    indies.append(dict(firstName=str(r['name_eng']).strip(), lastName=str(r['sname_eng']).strip(), employeeType=str(r['emp_type_2']), shopCode=str(r['shop_code']),
                       shopName=str(r['Shop Name']).strip(), shopType=str(r['Shop Type']), target=tg, daily=[float(r[c] or 0) for c in filled], actual=act,
                       achievement=act / tg if tg else 0))
areas = []
for shop, g in d.groupby('Shop Name'):
    tg = float(g['Target'].sum()); act = float(g['act'].sum())
    daily = [float(g[c].fillna(0).sum()) for c in filled] + [None] * (dim - n)
    areas.append(dict(area=a.area, branch=shop.strip(), target=tg, daily=daily, actual=act, rrEndMonth=act / n * dim if n else 0,
                      noSaleCount=int((g['act'] <= 0).sum()), indyCount=int(len(g)), achievement=act / tg if tg else 0))
has = [i for i in indies if i['actual'] > 0]
summary = dict(count=len(indies), noSale=len(indies) - len(has), atRisk=sum(fr(i['actual'], i['target']) < 0.85 for i in has),
               watch=sum(0.85 <= fr(i['actual'], i['target']) < 1 for i in has), onTrack=sum(fr(i['actual'], i['target']) >= 1 for i in has))
asof = mon.replace(day=n).strftime('%Y-%m-%d') if mon else ''
meta = dict(area=a.area, month=mon.strftime('%B %Y') if mon else '', asOf=asof, source=f'Lucky Number by Employee (Lucky Number FLAG = Y), Data as of {n} {mon.strftime("%b") if mon else ""}',
            actualLabel=f'1–{n} {mon.strftime("%b") if mon else ""}')
json.dump(dict(meta=meta, areas=areas, indySummary=summary, indies=indies), open('app/mongkol-data.json', 'w'), ensure_ascii=False, indent=1)
print(meta, summary, 'shops', len(areas), 'target', sum(x['target'] for x in areas), 'actual', sum(x['actual'] for x in areas))
if a.carry_targets_from:
    print(f'targets carried forward from {a.carry_targets_from}: {carried} of {len(d)} people')
if missing_ids:
    print(f'!! {len(missing_ids)} people still have no target (defaulted to 0): {missing_ids}')
