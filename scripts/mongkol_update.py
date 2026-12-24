"""เบอร์มงคล BMA V: build app/mongkol-data.json from a Lucky Number source workbook.

Usage: python3 scripts/mongkol_update.py <Lucky_Number...xlsx> [--area "BMA V - Central"]
       [--carry-targets-from <older_xlsx_with_Target_column>]  (older-format files only, when the
       file has no per-employee Target column)

Two source formats are supported, auto-detected:
  - New format (sheet "By Indi"): one row per employee already carrying Subs/Revenue/ARPU and a
    per-employee Target Subs/Target Revenue — used as of the Dec 2026 "Update V1" template.
  - Older format (a sheet named "Lucky ..." or a month-named sheet like "Dec 2026_1-20"): daily
    D1..D31 columns only, actual = sum of filled days, and sometimes no per-employee Target column
    (use --carry-targets-from to pull it from an earlier file with the same layout, keyed by emp_id8).
"""
import argparse, json, re, datetime, pandas as pd

ap = argparse.ArgumentParser()
ap.add_argument('xlsx')
ap.add_argument('--area', default='BMA V - Central')
ap.add_argument('--carry-targets-from', default=None, help='older workbook (same layout) to pull per-employee Target from, keyed by emp_id8 (older format only)')
a = ap.parse_args()


def month_from_name(path):
    m = re.search(r'(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-zA-Z]*[_ ](\d{4})', path)
    return datetime.datetime.strptime(m.group(1) + m.group(2), '%b%Y') if m else None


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


def load(path):
    """Returns (d, filled_day_cols, n, dim, mon, carried, missing_ids) with columns 'act' and 'Target' set."""
    x = pd.ExcelFile(path)
    if 'By Indi' in x.sheet_names:
        d = pd.read_excel(x, 'By Indi', dtype={'emp_id8': str, 'shop_code': str})
        d.columns = [str(c).replace('\n', ' ').strip() for c in d.columns]
        days = [c for c in d.columns if re.fullmatch(r'D\d{1,2}', c)]
        filled = [c for c in days if d[c].notna().any()]
        n = len(filled)
        mon = month_from_name(path.split('/')[-1]) or month_from_name(path)
        dim = pd.Period(mon, 'M').days_in_month if mon else 31
        d['act'] = pd.to_numeric(d['Subs'], errors='coerce').fillna(0)
        d['Target'] = pd.to_numeric(d['Target Subs'], errors='coerce').fillna(0)
        return d, filled, n, dim, mon, 0, []

    sheet, d = pick_sheet_and_header(path)
    days = [c for c in d.columns if re.fullmatch(r'D\d{1,2}', c)]
    filled = [c for c in days if d[c].notna().any()]
    n = len(filled)
    m = re.search(r'([A-Za-z]{3})\s*(\d{4})', sheet)
    mon = datetime.datetime.strptime(m.group(1) + m.group(2), '%b%Y') if m else None
    dim = pd.Period(mon, 'M').days_in_month if mon else 31
    d['act'] = d[filled].fillna(0).sum(axis=1)
    if 'Target' not in d.columns:
        d['Target'] = float('nan')
    carried = 0
    if a.carry_targets_from:
        old_d, *_ = load(a.carry_targets_from)
        if 'Target' not in old_d.columns:
            raise SystemExit(f'--carry-targets-from file has no Target column either: {a.carry_targets_from}')
        old_d['emp_id8'] = old_d['emp_id8'].str.strip()
        tmap = dict(zip(old_d['emp_id8'], pd.to_numeric(old_d['Target'], errors='coerce')))
        need = d['Target'].isna()
        d.loc[need, 'Target'] = d.loc[need, 'emp_id8'].map(tmap)
        carried = int(need.sum())
    missing_ids = list(d.loc[d['Target'].isna(), 'emp_id8'])
    d['Target'] = pd.to_numeric(d['Target'], errors='coerce').fillna(0)
    return d, filled, n, dim, mon, carried, missing_ids


d, filled, n, dim, mon, carried, missing_ids = load(a.xlsx)
d['emp_id8'] = d['emp_id8'].str.strip()
d['Shop Name'] = d['Shop Name'].str.strip().replace({'True Shop Central World 4Fl.': 'True Shop Central World Fl.4'})
d = d[d['Area'] == a.area].copy()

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
