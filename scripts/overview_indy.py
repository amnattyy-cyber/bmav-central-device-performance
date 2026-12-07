"""Per-person data (6 products) for the All Product page -> app/overview-indy.json."""
import re

PRODUCTS = ["POST", "TOL", "DEVICE", "GIA", "PRE", "TVS"]
SHOPS = {
    "(dtac) Supreme Complex Samsen": "True Shop Supreme Complex (D)",
    "Lotus's Ramindra": "Kiosk Lotus's Ramindra",
    "Central World Fl.4": "True Shop Central World 4Fl.",
}


def shop_name(name):
    n = re.sub(r"\s+", " ", str(name).strip())
    n = re.sub(r"^True (Shop |Kiosk )", "", n)
    return SHOPS.get(n, "True Shop " + n)


def person(name, shop, position, values):
    """values[product] = [target_qty, actual_qty, rr_qty, target_amt, actual_amt, rr_amt]"""
    return {"name": name, "shop": shop_name(shop), "position": position,
            "v": {p: [round(float(x), 2) for x in values[p]] for p in PRODUCTS}}
