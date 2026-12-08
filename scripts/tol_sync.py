#!/usr/bin/env python3
"""ดึง TOL Connect / Register เฉพาะ BMA V - Central จาก dashboard ต้นทาง -> app/tol-data.json
อ่านเฉพาะก้อน JSON `const ALL = {...}` ไม่รันโค้ดจากหน้าต้นทาง และไม่เก็บรหัสพนักงาน"""
import json, os, sys, urllib.request

SOURCE = "https://kittiphanaum.github.io/Performance-TrueOnline/"
AREA = "BMA V - Central"
OUT = os.path.join(os.path.dirname(__file__), "..", "app", "tol-data.json")

def num(v):
    return round(float(v or 0), 2)

def series(row):
    return {k: [int(x or 0) for x in row.get(k) or []] for k in ("co", "cp", "ro", "rp")}

def build(html):
    marker = "const ALL = "
    data, _ = json.JSONDecoder().raw_decode(html, html.index(marker) + len(marker))
    months = {}
    for m in data.values():
        shops = [s for s in m["shops"] if s.get("a") == AREA]
        names = {s["c"]: str(s["n"]) for s in shops}
        if not shops:
            continue
        months[str(m["asOf"])[:7]] = {
            "asOf": str(m["asOf"]), "days": int(m["mDays"]), "connectDay": int(m["maxDay"]),
            "registerDay": int(m.get("rMax") or m["maxDay"]),
            "shops": [{"name": names[s["c"]], "tc": num(s.get("tg")), "tr": num(s.get("tr")),
                       "po": int(s.get("po") or 0), "pn": int(s.get("pn") or 0), **series(s)} for s in shops],
            "people": [{"name": str(p["n"]), "position": str(p.get("ty") or ""), "shop": names[p["s"]], "tc": num(p.get("tg")),
                        "po": int(p.get("po") or 0), "pn": int(p.get("pn") or 0), **series(p)}
                       for p in m["staff"] if p.get("s") in names],
        }
    if not months or len(months[max(months)]["shops"]) < 10:
        raise ValueError("ข้อมูล BMA V จากต้นทางไม่ครบ")
    return months

if __name__ == "__main__":
    if len(sys.argv) > 1:
        html = open(sys.argv[1], encoding="utf-8").read()
    else:
        request = urllib.request.Request(SOURCE, headers={"User-Agent": "bmav-dashboard-sync", "Cache-Control": "no-cache"})
        html = urllib.request.urlopen(request, timeout=90).read().decode("utf-8")
    months = build(html)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(months, f, ensure_ascii=False, separators=(",", ":"))
    for key, m in sorted(months.items()):
        print(key, "as of", m["asOf"], len(m["shops"]), "shops", len(m["people"]), "people")
