"""Update the Performance Indy JSON files of this site from the PDT By Indy inputs.

Usage:
  python3 scripts/pdt_person_update.py <PDT_Sales_Summary.csv> <target .xlsx files...>

Inputs are the same files used for the PDT By Indy dashboard:
  - PDT_Sales_Summary_*.csv (PRODUCT, BM, SALE_ID, QTY, NET_AMOUNT, RUNRATE_QTY,
    RUNRATE_NET_AMOUNT, DATA_ASOF_DATE, ...), already summed per SALE_ID x month x product
  - one Retail WW Individual Target file per month (sheet 'Indy Target', header on row 2)

Writes app/{device,gia,postpay,tol}-person-performance.json for BMA V - Central, latest month
that has a target file. Device/GIA/Postpay use Net Amount, TOL uses QTY (same as the site).
Tenure is recomputed from data/tenure-start.json (start dates derived from earlier data);
real start dates in the target file (not 2000-01-01) take priority.
"""
import json
import re
import sys
from datetime import date
from pathlib import Path

import pandas as pd

import overview_indy

ROOT = Path(__file__).resolve().parent.parent
AREA = "Regional Management BMA V - Central"
MON = {m: i + 1 for i, m in enumerate("JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split())}
# site product -> (summary PRODUCT, target column, target section, actual col, runrate col, json file)
PRODUCTS = {
    "Device": ("DEVICE", "DEV", "amt", "NET_AMOUNT", "RUNRATE_NET_AMOUNT", "device"),
    "GIA": ("GIA", "ACC", "amt", "NET_AMOUNT", "RUNRATE_NET_AMOUNT", "gia"),
    "Postpay": ("POST", "POST_NEW", "amt", "NET_AMOUNT", "RUNRATE_NET_AMOUNT", "postpay"),
    "TrueOnline": ("TOL", "TOL", "qty", "QTY", "RUNRATE_QTY", "tol"),
}
SHOP_ALIASES = {
    "True Shop (dtac) Supreme Complex Samsen": "True Shop Supreme Complex (D)",
    "True Shop Lotus's Ramindra": "Kiosk Lotus's Ramindra",
    "True Shop Central World Fl.4": "True Shop Central World 4Fl.",
}


def norm_shop(name):
    n = re.sub(r"\s+", " ", str(name or "").strip())
    n = re.sub(r"^True Kiosk ", "Kiosk ", n)
    return SHOP_ALIASES.get(n, n)


def target_month(path):
    m = re.search(r"(?i)of[ _]([A-Za-z]{3})[ _](\d{2})", Path(path).name)
    if not m:
        sys.exit(f"cannot read month from target file name: {path}")
    return f"20{m.group(2)}{MON[m.group(1).upper()]:02d}"


def load_target(path):
    raw = pd.read_excel(path, sheet_name="Indy Target", header=None, dtype=str)
    hdr = list(raw.iloc[1])
    d = raw.iloc[2:].reset_index(drop=True)
    rv = hdr.index("TG REVENUE")
    col = lambda n, sec: (rv + hdr[rv:].index(n)) if sec == "amt" else hdr.index(n)
    d = d[(d[hdr.index("Area")] == AREA) & d[hdr.index("emp_id8")].notna() & (d[hdr.index("name_eng")] != "Dummy code")]
    out = pd.DataFrame({
        "id": d[hdr.index("emp_id8")].str.strip(),
        "name": (d[hdr.index("name_eng")].fillna("").str.strip() + " " + d[hdr.index("sname_eng")].fillna("").str.strip()).str.strip(),
        "position": d[hdr.index("emp_type_2")].fillna("").str.strip(),
        "shopName": d[hdr.index("Shop Name")].map(norm_shop),
        "start": d[hdr.index("New_comer_StartDate")].fillna("").str[:10],
    })
    for site, (_, tcol, sec, *_r) in PRODUCTS.items():
        out["t_" + site] = pd.to_numeric(d[col(tcol, sec)], errors="coerce").fillna(0).values
    agg = {c: "sum" for c in out.columns if c.startswith("t_")}
    agg.update({c: "first" for c in ("name", "position", "shopName", "start")})
    return out.groupby("id", sort=False).agg(agg).reset_index()


def tenure(start, asof):
    try:
        s = date.fromisoformat(start)
    except ValueError:
        return ""
    y, m, dd = asof.year - s.year, asof.month - s.month, asof.day - s.day
    if dd < 0:
        m -= 1
        prev = (asof.replace(day=1) - pd.Timedelta(days=1)).day
        dd += prev
    if m < 0:
        y -= 1
        m += 12
    return f"{y}ปี {m}เดือน  {dd}วัน" if y >= 0 else ""


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    summary, targets = sys.argv[1], sys.argv[2:]
    s = pd.read_csv(summary, dtype={"SALE_ID": str, "BM": str}, encoding="utf-8-sig")
    s["SALE_ID"] = s.SALE_ID.fillna("").str.strip()
    tg = {target_month(t): t for t in sorted(targets, key=lambda p: Path(p).stat().st_mtime)}
    months = [m for m in sorted(s.BM.unique()) if m in tg]
    if not months:
        sys.exit("!! no month in the sales summary has a target file - nothing written")
    bm = months[-1]
    people = load_target(tg[bm])
    starts_path = ROOT / "data" / "tenure-start.json"
    starts = json.loads(starts_path.read_text(encoding="utf-8")) if starts_path.exists() else {}
    sm = s[s.BM == bm]
    print(f"month {bm}: {len(people)} people in {AREA} ({Path(tg[bm]).name})")
    for site, (prod, _t, _sec, acol, rcol, fname) in PRODUCTS.items():
        g = sm[sm.PRODUCT == prod]
        if g.empty:
            print(f"  {site}: no sales rows - file left unchanged")
            continue
        asof_s = str(g.DATA_ASOF_DATE.max())[:10]
        asof = date.fromisoformat(asof_s)
        sums = g.groupby("SALE_ID")[[acol, rcol]].sum()
        rows = []
        for _, p in people.iterrows():
            target = float(p["t_" + site])
            if target <= 0:
                continue
            actual = float(sums[acol].get(p.id, 0.0))
            rr = float(sums[rcol].get(p.id, 0.0))
            start = p.start if p.start and not p.start.startswith("2000-01-01") else starts.get(p.id, "")
            rows.append({
                "id": p.id, "name": p["name"], "position": p.position, "shopName": p.shopName, "area": AREA,
                "target": round(target, 2), "actual": round(actual, 2), "actualRunrate": round(rr, 2),
                "runrateAchievement": rr / target, "tenure": tenure(start, asof),
            })
        rows.sort(key=lambda r: (-r["runrateAchievement"], -r["actualRunrate"], r["name"]))
        data = {"meta": {"product": site, "asOf": asof_s, "area": AREA,
                         "source": f"PDT By Indy • {Path(summary).name} • {Path(tg[bm]).name}"},
                "people": rows}
        out = ROOT / "app" / f"{fname}-person-performance.json"
        out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tot_t = sum(r["target"] for r in rows)
        tot_rr = sum(r["actualRunrate"] for r in rows)
        no_sales = sum(r["actual"] == 0 for r in rows)
        print(f"  {site:10} as of {asof_s}  people {len(rows):3}  %RR ACH {tot_rr / tot_t * 100 if tot_t else 0:6.1f}%  No Sales {no_sales}")
    write_overview(s, tg, months)


def write_overview(s, tg, months):
    """All Product page: 6 products, qty and amount, every month that has a target file."""
    import openpyxl  # noqa: F401  (needed by pandas.read_excel)
    cols = {"POST": ("POST", "POST_NEW"), "TOL": ("TOL", "TOL_NEW"), "DEVICE": ("DEVICE", "DEV"),
            "GIA": ("ACC", "ACC"), "PRE": ("PRE", "PRE"), "TVS": ("TVS", "TVS_NEW")}
    out_path = ROOT / "app" / "overview-indy.json"
    out = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}
    for bm in [m for m in months if m >= "202611"]:
        raw = pd.read_excel(tg[bm], sheet_name="Indy Target", header=None, dtype=str)
        hdr = list(raw.iloc[1])
        d = raw.iloc[2:]
        d = d[(d[hdr.index("Area")] == AREA) & d[hdr.index("emp_id8")].notna() & (d[hdr.index("name_eng")] != "Dummy code")]
        rv = hdr.index("TG REVENUE")
        sm = s[s.BM == bm]
        people = []
        for emp, g in d.groupby(d[hdr.index("emp_id8")].str.strip(), sort=False):
            first = g.iloc[0]
            values = {}
            for p, (q, a) in cols.items():
                x = sm[(sm.PRODUCT == p) & (sm.SALE_ID == emp)]
                tq = pd.to_numeric(g[hdr.index(q)], errors="coerce").sum()
                ta = pd.to_numeric(g[rv + hdr[rv:].index(a)], errors="coerce").sum()
                values[p] = [tq, x.QTY.sum(), x.RUNRATE_QTY.sum(), ta, x.NET_AMOUNT.sum(), x.RUNRATE_NET_AMOUNT.sum()]
            text = lambda c: "" if pd.isna(first[hdr.index(c)]) else str(first[hdr.index(c)]).strip()
            people.append(overview_indy.person(f"{text('name_eng')} {text('sname_eng')}".strip(),
                                               text("Shop Name"), text("emp_type_2"), values))
        key = f"{bm[:4]}-{bm[4:]}"
        out[key] = {"asOf": str(sm.DATA_ASOF_DATE.max())[:10], "people": people}
    out_path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"  All Product page: {', '.join(sorted(out))}")


if __name__ == "__main__":
    main()
