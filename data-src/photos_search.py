"""Fill in photos for restaurants that photos.py couldn't cover, from Bing image search.

    python3 data-src/photos_search.py

Only takes images whose page title names the restaurant (so roundup articles about
other places are skipped), prefers Yelp photos, and uses the same size and
flat-graphic filters as photos.py. Adds to photos.json; run build.py afterwards.
Personal, non-commercial use only.
"""
import html
import io
import json
import re
import time
import urllib.parse
from collections import Counter
from pathlib import Path

from PIL import Image

from photos import DATA, OUTDIR, PHOTOS, STOP, fetch

MAX_PHOTOS = 4
SKIP_HOSTS = ("clipart", "pngtree", "dreamstime", "shutterstock", "istock", "alamy", "logo", "menu")


def name_words(name):
    return [w for w in re.findall(r"[a-z0-9]+", name.lower().replace("'", "")) if w not in STOP and len(w) >= 3]


def search(r):
    q = f'{r["name"]} {r["neighborhood"].split(" /")[0]} Chicago restaurant'
    url = "https://www.bing.com/images/async?" + urllib.parse.urlencode({"q": q, "first": 0, "count": 35, "mmasync": 1})
    body, _, _ = fetch(url)
    words = name_words(r["name"]) or [r["name"].lower()]
    hits = []
    for raw in re.findall(r'class="iusc"[^>]*\sm="([^"]+)"', body.decode("utf-8", "ignore")):
        m = json.loads(html.unescape(raw))
        title, murl = re.sub(r"['’]", "", m.get("t", "").lower()), m.get("murl", "")
        if not murl or any(x in murl.lower() for x in SKIP_HOSTS):
            continue
        # every distinctive word of the name must be in the title (handles "Pho 777" vs other pho)
        # ...and the title must place it in Chicago, so "Next" isn't the clothing store
        place = ["chicago", "chi-town"] + [w.lower() for w in re.findall(r"[A-Za-z]{4,}", r["neighborhood"])]
        if all(w in title for w in words[:2]) and any(x in title for x in place):
            hits.append(murl)
    hits.sort(key=lambda u: "yelpcdn" not in u)  # Yelp photos first: real dishes and rooms
    return hits


def flat(im):
    counts = Counter((r >> 4, g >> 4, b >> 4) for r, g, b in im.resize((64, 64)).getdata())
    return len(counts) < 120 or sum(n for _, n in counts.most_common(4)) / 4096 >= 0.6


def main():
    rows = json.loads(DATA.read_text())
    photos = json.loads(PHOTOS.read_text())
    todo = [r for r in rows if len(photos.get(r["id"]) or []) < 2]
    print(f"Searching images for {len(todo)} restaurants…")
    for r in todo:
        saved = list(photos.get(r["id"]) or [])
        hashes = set()
        try:
            urls = search(r)
        except Exception as e:
            print(f"  ! search failed for {r['name']}: {e}")
            time.sleep(5)
            continue
        for u in urls:
            if len(saved) >= MAX_PHOTOS:
                break
            if "yelpcdn" in u:
                u = re.sub(r"/(\d+s|ls|ms|l|o)\.jpg$", "/o.jpg", u)
            try:
                data, _, _ = fetch(u, timeout=15)
                im = Image.open(io.BytesIO(data)).convert("RGB")
            except Exception:
                continue
            if im.width < 450 or im.height < 300 or not (0.6 <= im.width / im.height <= 2.4) or flat(im):
                continue
            h = im.resize((8, 8)).convert("L").tobytes()
            if h in hashes:
                continue
            hashes.add(h)
            if im.width > 900:
                im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
            d = OUTDIR / r["id"]
            d.mkdir(parents=True, exist_ok=True)
            n = 1
            while (d / f"s{n}.jpg").exists():
                n += 1
            im.save(d / f"s{n}.jpg", "JPEG", quality=78, optimize=True)
            saved.append(f"/photos/{r['id']}/s{n}.jpg")
        photos[r["id"]] = saved
        print(f"  {r['name']}: {len(saved)}")
        PHOTOS.write_text(json.dumps(photos, indent=1, sort_keys=True))
        time.sleep(4.0)  # Bing throttles fast searches
    covered = sum(1 for r in rows if photos.get(r["id"]))
    print(f"Done: {covered}/{len(rows)} restaurants have photos")


if __name__ == "__main__":
    main()
