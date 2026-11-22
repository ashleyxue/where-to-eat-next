"""Find freely licensed photos of restaurants on Wikipedia / Wikimedia Commons.

    python3 data-src/wikimedia.py        # writes data-src/wikimedia.json, then run build.py

A photo is only accepted when the Wikipedia article title or the Commons file
name clearly contains the restaurant's name, so we don't attach a random picture.
Review the printed matches; delete any wrong entry from wikimedia.json by hand.
"""
import html
import json
import re
import time
import urllib.parse
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "wikimedia.json"
UA = {"User-Agent": "where-to-eat-next-prototype/0.1 (restaurant finder prototype)"}
SKIP_EXT = (".svg", ".pdf", ".ogg", ".webm", ".gif", ".tif", ".tiff")
SKIP_WORDS = ("logo", "map", "menu", "sign only", "seal")


def get(api, **params):
    params.update(format="json", formatversion=2)
    url = f"https://{api}/w/api.php?" + urllib.parse.urlencode(params)
    for attempt in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
                data = json.load(r)
            time.sleep(1.5)  # stay well under Wikimedia's rate limits
            return data
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 15 * (attempt + 1)
            print(f"  (rate limited, waiting {wait}s)")
            time.sleep(wait)
    raise RuntimeError("still rate limited after retries")


def words(s):
    s = s.lower().replace("&", " and ")
    s = re.sub(r"['’.]", "", s)
    return [w for w in re.findall(r"[a-z0-9]+", s) if w not in {"the", "and", "restaurant", "chicago", "co"}]


def matches(name, title):
    want, have = words(name), set(words(title))
    return bool(want) and all(w in have for w in want)


def from_wikipedia(name):
    res = get("en.wikipedia.org", action="query", list="search", srsearch=f"{name} Chicago restaurant", srlimit=3)
    for hit in res["query"]["search"]:
        if not matches(name, hit["title"]):
            continue
        page = get("en.wikipedia.org", action="query", prop="pageimages", piprop="name", titles=hit["title"])
        img = page["query"]["pages"][0].get("pageimage")
        if img:
            return "File:" + img, hit["title"]
    return None, None


def from_commons(name):
    res = get("commons.wikimedia.org", action="query", list="search", srnamespace=6, srsearch=f"{name} Chicago", srlimit=10)
    for hit in res["query"]["search"]:
        t = hit["title"]
        if matches(name, t) and not t.lower().endswith(SKIP_EXT) and not any(w in t.lower() for w in SKIP_WORDS):
            return t
    return None


def file_info(title):
    res = get("commons.wikimedia.org", action="query", titles=title, prop="imageinfo",
              iiprop="url|extmetadata", iiurlwidth=900)
    page = res["query"]["pages"][0]
    if "imageinfo" not in page:
        return None
    ii = page["imageinfo"][0]
    meta = ii.get("extmetadata", {})
    strip = lambda v: re.sub(r"<[^>]+>", "", html.unescape(v or "")).strip()
    license_ = strip(meta.get("LicenseShortName", {}).get("value"))
    if not license_:
        return None
    return {
        "url": ii.get("thumburl") or ii["url"],
        "credit": strip(meta.get("Artist", {}).get("value")) or "Unknown",
        "license": license_,
        "source": ii["descriptionurl"],
        "file": title,
    }


def main():
    rows = json.loads((ROOT.parent / "src/data/restaurants.json").read_text())
    found = json.loads(OUT.read_text()) if OUT.exists() else {}
    for r in rows:
        if r["id"] in found:
            continue
        try:
            title, via = from_wikipedia(r["name"])
            if not title:
                title, via = from_commons(r["name"]), "Commons search"
            info = file_info(title) if title else None
        except Exception as e:
            print(f"  ! {r['name']}: {e}")
            continue
        if info:
            info["via"] = via
            found[r["id"]] = info
            print(f"{r['name']}  ->  {info['file']}  ({info['license']}, via {via})")
    OUT.write_text(json.dumps(found, indent=1, ensure_ascii=False, sort_keys=True))
    print(f"\n{len(found)} of {len(rows)} restaurants have a Wikimedia photo.")


if __name__ == "__main__":
    main()
