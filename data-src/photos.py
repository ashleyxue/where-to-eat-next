"""Download a few photos of each restaurant from its own website.

    python3 data-src/photos.py            # find sites + download photos (resumable)
    python3 data-src/photos.py --redo ID  # forget one restaurant and try again

Step 1: find each restaurant's website: OpenStreetMap first (Nominatim),
then a Bing search for the rest. Saved in sites.json;
fix a wrong site there by hand and rerun.
Step 2: fetch the homepage, collect og:image / large <img> photos (skipping logos
and icons), download up to 4, resize to 900px wide JPEGs in public/photos/<id>/.
Saved in photos.json, which build.py merges into restaurants.json.
Personal, non-commercial use only.
"""
import base64
import html
import io
import json
import math
import re
import sys
import time
from collections import Counter
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
DATA = ROOT.parent / "src" / "data" / "restaurants.json"
SITES = ROOT / "sites.json"
PHOTOS = ROOT / "photos.json"
OUTDIR = ROOT.parent / "public" / "photos"
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"}
MAX_PHOTOS = 4
# Sites that are not the restaurant's own page.
NOT_OWN = ("yelp.", "tripadvisor.", "facebook.", "instagram.", "opentable.", "resy.", "tock", "google.",
           "doordash.", "grubhub.", "ubereats.", "timeout.", "eater.", "chicago.suntimes", "chicagotribune",
           "wikipedia.", "infatuation.", "zomato.", "seamless.", "postmates.", "toasttab.", "michelin.",
           "chicagomag.", "choosechicago.", "x.com", "twitter.", "tiktok.", "youtube.", "allmenus.", "menupages.",
           "restaurantji.", "mapquest.", "foursquare.", "linkedin.", "bbb.org", "chicagoreader", "blockclub")
LOGO_WORDS = re.compile(r"logo|icon|favicon|sprite|badge|award|button|arrow|social|placeholder|blank|pixel|spinner|"
                        r"opentable|resy|yelp|tock|doordash|grubhub|instagram|facebook|seal|map[-_.]", re.I)


def fetch(url, timeout=20, data=None):
    req = urllib.request.Request(url, headers=UA, data=data)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(), r.geturl(), r.headers.get_content_type()


def norm(s):
    s = s.lower().replace("&", "and")
    s = re.sub(r"^the\s+", "", s)
    return re.sub(r"[^a-z0-9]", "", s)


def miles(a, b):
    return math.hypot((a[0] - b[0]) / 0.01449, (a[1] - b[1]) / 0.01945)


def own_site(url):
    host = urllib.parse.urlparse(url).netloc.lower()
    return url.startswith("http") and not any(x in host for x in NOT_OWN)


STOP = {"the", "and", "chicago", "restaurant", "cafe", "bar", "grill", "kitchen", "house", "inn", "co"}


def plausible(name, url):
    """The site's domain should look like the restaurant's name (a word of it, or its initials)."""
    host = re.sub(r"^www\.", "", urllib.parse.urlparse(url).netloc.lower())
    host = re.sub(r"[^a-z0-9]", "", host.rsplit(".", 1)[0])
    words = [w for w in re.findall(r"[a-z0-9]+", name.lower().replace("'", "")) if w not in STOP]
    if any(len(w) >= 3 and w[:5] in host for w in words):
        return True
    initials = "".join(w[0] for w in words)
    return len(initials) >= 2 and initials in host


def osm_site(r):
    """OpenStreetMap's website tag, via Nominatim (1 request per second)."""
    q = urllib.parse.urlencode({"q": f'{r["name"]}, {r["address"]}, Chicago', "format": "json",
                                "extratags": 1, "limit": 1, "countrycodes": "us"})
    req = urllib.request.Request("https://nominatim.openstreetmap.org/search?" + q,
                                 headers={"User-Agent": "where-to-eat-next-prototype/0.1"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        hits = json.load(resp)
    time.sleep(1.1)
    if hits:
        tags = hits[0].get("extratags") or {}
        site = tags.get("website") or tags.get("contact:website")
        if site and own_site(site):
            return site
    return None


def search_site(r):
    """First result on Bing that is the restaurant's own site."""
    q = f'{r["name"]} {r["neighborhood"].split(" /")[0]} Chicago restaurant'
    body, _, _ = fetch("https://www.bing.com/search?" + urllib.parse.urlencode({"q": q}))
    for m in re.finditer(r'<h2[^>]*><a[^>]*href="([^"]+)"', body.decode("utf-8", "ignore")):
        href = html.unescape(m.group(1))
        u = re.search(r"[?&]u=a1([^&]+)", href)
        if u:
            b = u.group(1)
            href = base64.urlsafe_b64decode(b + "=" * (-len(b) % 4)).decode("utf-8", "ignore")
        if own_site(href) and plausible(r["name"], href):
            return href
    return None


def candidate_images(page, base):
    text = page.decode("utf-8", "ignore")
    urls = []
    for m in re.finditer(r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)(?::src)?["\'][^>]*>', text, re.I):
        c = re.search(r'content=["\']([^"\']+)', m.group(0))
        if c:
            urls.append(c.group(1))
    for m in re.finditer(r'<img\b[^>]*>', text, re.I):
        tag = m.group(0)
        src = None
        for attr in ("data-src", "data-image", "data-lazy-src", "src"):
            s = re.search(attr + r'=["\']([^"\']+)', tag)
            if s and not s.group(1).startswith("data:"):
                src = s.group(1)
                break
        if not src:
            ss = re.search(r'srcset=["\']([^"\']+)', tag)
            if ss:
                src = ss.group(1).split(",")[-1].strip().split(" ")[0]
        if src and not LOGO_WORDS.search(tag[:400]):
            urls.append(src)
    for m in re.finditer(r'background-image:\s*url\(["\']?([^"\')]+)', text):
        urls.append(m.group(1))
    out, seen = [], set()
    for u in urls:
        u = urllib.parse.urljoin(base, html.unescape(u.strip()))
        if "squarespace-cdn" in u or "images.squarespace" in u:
            u = u.split("?")[0] + "?format=1500w"
        key = re.sub(r"[?#].*", "", u)
        if key in seen or LOGO_WORDS.search(key) or key.lower().endswith((".svg", ".gif", ".ico")):
            continue
        seen.add(key)
        out.append(u)
    return out[:25]


def grab_photos(rid, site):
    page, final, _ = fetch(site)
    saved, hashes = [], set()
    d = OUTDIR / rid
    for u in candidate_images(page, final):
        if len(saved) >= MAX_PHOTOS:
            break
        try:
            data, _, ctype = fetch(u, timeout=15)
            im = Image.open(io.BytesIO(data))
            if im.width < 500 or im.height < 300 or not (0.6 <= im.width / im.height <= 2.4):
                continue  # small graphics, banners and logos
            im = im.convert("RGB")
            # skip near-flat images (logos on solid backgrounds, blank slides)
            # skip flat graphics: logos, certificates, sketches, solid-color promos
            small = im.resize((64, 64))
            counts = Counter((r >> 4, g >> 4, b >> 4) for r, g, b in small.getdata())
            if len(counts) < 120 or sum(n for _, n in counts.most_common(4)) / 4096 >= 0.6:
                continue
            h = hash(small.resize((8, 8)).convert("L").tobytes())
            if h in hashes:
                continue
            hashes.add(h)
            if im.width > 900:
                im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
            d.mkdir(parents=True, exist_ok=True)
            name = f"{len(saved) + 1}.jpg"
            im.save(d / name, "JPEG", quality=78, optimize=True)
            saved.append(f"/photos/{rid}/{name}")
        except Exception:
            continue
    return saved


def main():
    rows = json.loads(DATA.read_text())
    sites = json.loads(SITES.read_text()) if SITES.exists() else {}
    photos = json.loads(PHOTOS.read_text()) if PHOTOS.exists() else {}
    if "--redo" in sys.argv:
        rid = sys.argv[sys.argv.index("--redo") + 1]
        photos.pop(rid, None)

    names = {r["id"]: r["name"] for r in rows}
    for rid, site in list(sites.items()):
        if site and not plausible(names.get(rid, ""), site):
            print(f"  dropping unlikely site for {names.get(rid, rid)}: {site}")
            sites[rid] = None
    missing = [r for r in rows if not sites.get(r["id"])]
    print(f"Finding websites for {len(missing)} restaurants…")
    for i, r in enumerate(missing):
        for finder in (osm_site, search_site):
            try:
                sites[r["id"]] = finder(r)
            except Exception as e:
                print(f"  ! {finder.__name__} failed for {r['name']}: {e}")
            if sites.get(r["id"]):
                break
        if finder is search_site:
            time.sleep(1.0)
        if i % 25 == 0:
            SITES.write_text(json.dumps(sites, indent=1, sort_keys=True))
    SITES.write_text(json.dumps(sites, indent=1, sort_keys=True))

    todo = [r for r in rows if r["id"] not in photos and sites.get(r["id"])]
    print(f"Downloading photos for {len(todo)} restaurants…")

    def work(r):
        try:
            return r["id"], grab_photos(r["id"], sites[r["id"]])
        except Exception as e:
            return r["id"], []

    with ThreadPoolExecutor(8) as pool:
        for rid, saved in pool.map(work, todo):
            photos[rid] = saved
    PHOTOS.write_text(json.dumps(photos, indent=1, sort_keys=True))
    got = sum(1 for v in photos.values() if v)
    print(f"Done: {got}/{len(rows)} restaurants have site photos ({sum(len(v) for v in photos.values())} photos)")


if __name__ == "__main__":
    main()
