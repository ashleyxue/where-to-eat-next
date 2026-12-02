"""Build src/data/restaurants.json from data-src/restaurants.txt.

    python3 data-src/build.py            # use grid + cached geocodes
    python3 data-src/build.py --geocode  # also look up new addresses on OpenStreetMap (1 per second)

Coordinates: each line carries the Chicago address-grid position (house numbers),
which gives a block-level estimate. With --geocode, OpenStreetMap's Nominatim is
asked for a precise point; that point is used only when it lands within a mile of
the grid estimate, so a bad match can never throw a pin across the city.
"""
import json
import math
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "restaurants.txt"
CACHE = ROOT / "geocache.json"
OUT = ROOT.parent / "src" / "data" / "restaurants.json"

CUISINES = {
    "mexican", "italian", "pizza", "korean", "japanese", "chinese", "thai", "vietnamese", "filipino",
    "south-asian", "middle-eastern", "mediterranean", "french", "eastern-european", "southern", "latin",
    "african", "seafood", "american", "bakery-cafe", "vegetarian",
}
OCCASIONS = {"date", "friends", "solo", "family", "quick", "celebration", "late"}

# Chicago grid origin: State St and Madison St.
ORIGIN_LAT, ORIGIN_LNG = 41.8819, -87.6278
LAT_PER_MILE, LNG_PER_MILE = 0.01449, 0.01945


def grid_to_latlng(n, w):
    """n: + north / - south house number; w: + west / - east house number."""
    if n >= 0:
        lat = ORIGIN_LAT + n / 800 * LAT_PER_MILE
    elif n >= -1200:  # Madison to Roosevelt is 1200 numbers in one mile
        lat = ORIGIN_LAT + n / 1200 * LAT_PER_MILE
    else:
        lat = ORIGIN_LAT - LAT_PER_MILE + (n + 1200) / 800 * LAT_PER_MILE
    lng = ORIGIN_LNG - w / 800 * LNG_PER_MILE
    return lat, lng


def miles(a, b):
    dlat = (a[0] - b[0]) / LAT_PER_MILE
    dlng = (a[1] - b[1]) / LNG_PER_MILE
    return math.hypot(dlat, dlng)


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def parse():
    rows, errors = [], []
    for i, line in enumerate(SRC.read_text().splitlines(), 1):
        if not line.strip() or line.startswith("#"):
            continue
        f = [x.strip() for x in line.split(" | ")]
        if len(f) != 11:
            errors.append(f"line {i}: expected 11 fields, got {len(f)}")
            continue
        name, hood, addr, grid, cuis, price, occ, kind, vibe, desc, dishes = f
        n, w = (int(x) for x in grid.split(","))
        cuisine = cuis.split(",")
        occasions = occ.split(",")
        bad = [c for c in cuisine if c not in CUISINES] + [o for o in occasions if o not in OCCASIONS]
        if bad:
            errors.append(f"line {i} ({name}): unknown tag(s) {bad}")
        if kind not in ("G", "H"):
            errors.append(f"line {i} ({name}): kind must be G or H")
        rows.append({
            "id": slug(name),
            "name": name,
            "neighborhood": hood,
            "address": addr,
            "grid": (n, w),
            "cuisine": cuisine,
            "price": int(price),
            "occasions": occasions,
            "gem": kind == "G",
            "vibe": vibe,
            "description": desc,
            "topDishes": [d.strip() for d in dishes.split(";")],
        })
    ids = [r["id"] for r in rows]
    dupes = {x for x in ids if ids.count(x) > 1}
    if dupes:
        errors.append(f"duplicate restaurants: {sorted(dupes)}")
    return rows, errors


def geocode(addr, cache):
    if addr in cache:
        return cache[addr]
    q = urllib.parse.urlencode({"q": f"{addr}, Chicago, IL", "format": "json", "limit": 1, "countrycodes": "us"})
    req = urllib.request.Request(
        f"https://nominatim.openstreetmap.org/search?{q}",
        headers={"User-Agent": "where-to-eat-next-prototype/0.1"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            hits = json.load(resp)
        result = [float(hits[0]["lat"]), float(hits[0]["lon"])] if hits else None
    except Exception as e:  # network trouble: fall back to the grid, retry next run
        print(f"  ! lookup failed for {addr}: {e}")
        return None
    cache[addr] = result
    time.sleep(1.1)  # Nominatim's usage policy: at most 1 request per second
    return result


def main():
    rows, errors = parse()
    if errors:
        print("\n".join(errors))
        sys.exit(1)

    use_net = "--geocode" in sys.argv
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    far, by_osm = [], 0
    for r in rows:
        est = grid_to_latlng(*r.pop("grid"))
        point = est
        hit = geocode(r["address"], cache) if use_net else cache.get(r["address"])
        if hit:
            gap = miles(est, hit)
            if gap <= 1.0:
                point = hit
                by_osm += 1
            else:
                far.append(f"  {r['name']}: OpenStreetMap is {gap:.1f} mi from the grid estimate, kept the estimate")
        r["lat"], r["lng"] = round(point[0], 5), round(point[1], 5)
    if use_net:
        CACHE.write_text(json.dumps(cache, indent=1, sort_keys=True))

    # Attach freely licensed real photos found by wikimedia.py
    wiki_file = ROOT / "wikimedia.json"
    wiki = json.loads(wiki_file.read_text()) if wiki_file.exists() else {}
    for r in rows:
        if wiki.get(r["id"]):
            w = wiki[r["id"]]
            r["photo"] = {k: w[k] for k in ("url", "credit", "license", "source")}

    # Why each place fits an occasion (reasons.txt), per-person price (prices.txt),
    # and photos scraped from the restaurant's own site (photos.json, from photos.py).
    by_name = {r["name"]: r for r in rows}
    for fname, apply in (("reasons.txt", "why"), ("prices.txt", "priceRange")):
        for line in (ROOT / fname).read_text().splitlines():
            if not line.strip() or line.startswith("#"):
                continue
            name, value = (x.strip() for x in line.split(" | ", 1))
            if name not in by_name:
                errors.append(f"{fname}: unknown restaurant {name!r}")
                continue
            if apply == "priceRange":
                by_name[name]["priceRange"] = value
            else:
                why = {}
                for part in value.split(";"):
                    occ, text = (x.strip() for x in part.split(":", 1))
                    if occ not in OCCASIONS:
                        errors.append(f"reasons.txt ({name}): unknown occasion {occ!r}")
                    why[occ] = text
                by_name[name]["why"] = why
    if errors:
        print("\n".join(errors))
        sys.exit(1)
    site_photos = json.loads((ROOT / "photos.json").read_text()) if (ROOT / "photos.json").exists() else {}
    for r in rows:
        if site_photos.get(r["id"]):
            r["sitePhotos"] = site_photos[r["id"]]

    OUT.write_text(json.dumps(rows, indent=1, ensure_ascii=False) + "\n")
    gems = sum(r["gem"] for r in rows)
    print(f"Wrote {len(rows)} restaurants ({gems} hidden gems, {len(rows) - gems} local favorites) to {OUT}")
    print(f"{sum('photo' in r for r in rows)} have a real Wikimedia photo, {sum('sitePhotos' in r for r in rows)} have website photos")
    print(f"{by_osm} placed by OpenStreetMap address lookup, the rest by the street grid")
    if far:
        print("Check these:\n" + "\n".join(far))


if __name__ == "__main__":
    main()
