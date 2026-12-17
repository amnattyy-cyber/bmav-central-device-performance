"""Gameplan รายพนักงาน BMA V - Central (A08 / TECNO POP 20C)

ใช้: python3 scripts/gameplan_update.py "template tsm v1.xlsx" [ไฟล์อื่น ๆ ...]
ไฟล์หลัก: template tsm v1.xlsx (sheet "dev data", ตัด credit note แล้ว, วันที่อยู่คอลัมน์ DTAE)
รองรับ daily_sales*.csv (encoding cp874) ด้วย: credit note จะถูกหักออก
รวมยอดต่อวัน x พนักงาน x แบรนด์
เฉพาะ 16 สาขา BMA V - Central เขียนลง app/gameplan-data.json (วันเดิมที่มีอยู่แล้วจะถูกแทนด้วยไฟล์ใหม่)
ไม่เก็บรหัสพนักงาน: ใช้ key แบบ hash
"""
import sys, json, hashlib, datetime, pathlib
import pandas as pd

OUT = pathlib.Path(__file__).resolve().parent.parent / "app" / "gameplan-data.json"
SHOPS = {
    "80101269": "Mahboon Krong 4Fl.", "80100623": "Central Rama 9", "80100478": "Terminal 21",
    "80101349": "Silom Complex", "80101667": "Supreme Complex (D)", "80101633": "Makro Sri Ayutthaya",
    "80100836": "Central World 4Fl.", "80101363": "Chamchuri Square 1", "80101186": "Central Festival East Ville",
    "80101221": "Emquartier", "80101068": "Central Rama 3", "80100622": "Central Rama 9 4Fl.",
    "80100715": "Fortune Town 1Fl.", "80100729": "Station Lotus's Rama 4", "80101347": "U Chu Liang Building",
    "80101630": "Kiosk Lotus's Ramindra",
}
BRANDS = {
    "A08": {"label": "Samsung Galaxy A08 4/64", "match": "GALAXY A08,4G,4/64"},
    "POP20": {"label": "TECNO POP 20C 4/64", "match": "TECNO,POP20C,4G,4/64"},
    "HONOR20A": {"label": "HONOR Play 20A 4/64", "match": "HONOR,PLAY 20A,4G,4/64"},
}
# เฉพาะรุ่น 4/64 (Natty 17 ธ.ค.) · รอบที่ 1: 10–13 ธ.ค. (A08, POP 20C) · รอบที่ 2: 17–20 ธ.ค. Gameplan Entry model (A08, POP 20C, HONOR Play 20A)
META = {"area": "BMA V - Central", "from": "2026-12-17", "to": "2026-12-20", "min": 2, "amt": 100,
        "title": "Gameplan Entry model 17–20 ธ.ค. · ขาย 2 เครื่องขึ้นไป/วัน รับ Voucher 100 (แยก Brand)"}


def is_thai(s):
    return any("฀" <= c <= "๿" for c in s)


def main(files):
    data = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {"days": {}}
    frames = []
    for f in files:
        if f.lower().endswith((".xlsx", ".xlsm")):
            d = pd.read_excel(f, sheet_name="dev data", dtype=str)
            # BILL_DATE ใน template สลับวัน/เดือน: ใช้ DTAE เป็นวันที่ และเอาเฉพาะเวลา
            d["date"] = pd.to_datetime(d.DTAE).dt.strftime("%Y-%m-%d")
            bt, dt = pd.to_datetime(d.BILL_DATE), pd.to_datetime(d.DTAE)
            # เวลาล่าสุด: นับเฉพาะบิลของวันนั้นจริง (บางแถวเป็นบิลค้างจากวันก่อน)
            d["time"] = bt.dt.strftime("%H:%M").where(bt.dt.month.eq(dt.dt.day) | bt.dt.day.eq(dt.dt.day), "")
        else:
            d = pd.read_csv(f, encoding="cp874", dtype=str)
            bt = pd.to_datetime(d.BILL_DATE, format="%m/%d/%Y %I:%M:%S %p")
            d["date"] = bt.dt.strftime("%Y-%m-%d")
            d["time"] = bt.dt.strftime("%H:%M")
        frames.append(d[["SHOP_CODE", "SALE_CODE", "SALE_NAME", "DESCRIPTION", "QTY", "ORDER_STATUS", "BILL_NO", "PRODUCT_CODE", "SERIAL", "date", "time"]].fillna("").astype(str))
    d = pd.concat(frames).drop_duplicates()
    # Excel ตัดเลข 0 หน้ารหัสพนักงาน: เติมกลับให้ครบ 8 หลัก
    d["SALE_CODE"] = d.SALE_CODE.str.strip().map(lambda c: c.zfill(8) if c.isdigit() else c)
    d = d[d.SHOP_CODE.isin(SHOPS)]
    d["qty"] = pd.to_numeric(d.QTY, errors="coerce").fillna(0) * d.ORDER_STATUS.eq("CreditNote").map({True: -1, False: 1})
    d["SALE_NAME"] = d.SALE_NAME.fillna("").str.strip()
    # ชื่อพนักงาน: ใช้ชื่อภาษาไทยถ้ามี ไม่งั้นใช้ชื่อที่พบบ่อยที่สุด
    names = {}
    for code, g in d.groupby("SALE_CODE"):
        th = [n for n in g.SALE_NAME if is_thai(n)]
        pool = th or [n for n in g.SALE_NAME if n]
        names[code] = pd.Series(pool).mode()[0] if pool else "-"
    # วันที่ต้นทาง: วันที่มี transaction มากพอ (ไฟล์ daily_sales มักติดรายการค้างจากวันก่อนมา 1-2 แถว)
    counts = d.date.value_counts()
    days = [x for x in counts.index if counts[x] >= 30]
    stamp = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).strftime("%Y-%m-%d %H:%M")
    for day in sorted(days):
        g = d[d.date == day]
        out = {}
        for b, cfg in BRANDS.items():
            h = g[g.DESCRIPTION.fillna("").str.contains(cfg["match"], regex=False)]
            per = h.groupby(["SALE_CODE", "SHOP_CODE"]).qty.sum()
            rows = []
            for (code, shop), q in per.items():
                if q <= 0:
                    continue
                key = hashlib.sha1(f"bmav-gp:{code}".encode()).hexdigest()[:10]
                rows.append({"key": key, "name": names.get(code, "-"), "shop": shop, "qty": int(q)})
            out[b] = sorted(rows, key=lambda r: (-r["qty"], r["name"]))
        data["days"][day] = {"brands": out, "lastBill": f"{day} {g.time.max()}", "updated": stamp}
        print(day, {b: (sum(r["qty"] for r in v), sum(1 for r in v if r["qty"] >= META["min"])) for b, v in out.items()})
    # ใช้ชื่อภาษาไทยของคนเดียวกันจากวันอื่น ถ้าวันนี้ระบบให้มาเป็นภาษาอังกฤษ
    th = {}
    for dd in data["days"].values():
        for rows in dd["brands"].values():
            for r in rows:
                if is_thai(r["name"]):
                    th[r["key"]] = r["name"]
    for dd in data["days"].values():
        for rows in dd["brands"].values():
            for r in rows:
                if not is_thai(r["name"]) and r["key"] in th:
                    r["name"] = th[r["key"]]
    data["meta"] = {**META, "updated": stamp}
    data["shops"] = SHOPS
    data["brands"] = {k: v["label"] for k, v in BRANDS.items()}
    data["days"] = dict(sorted(data["days"].items()))
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print("wrote", OUT, "days:", list(data["days"]))


if __name__ == "__main__":
    main(sys.argv[1:])
