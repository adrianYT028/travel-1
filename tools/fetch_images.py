#!/usr/bin/env python3
"""
Download the hand-picked, freely-licensed photography used across the VN Holidays
site from Wikimedia Commons, then normalise it for the web.

Every file below was chosen by hand (most are Commons "Quality images") so the
site ships with properly exposed, high-resolution photography.

Usage:  python3 tools/fetch_images.py [slug ...]
Then :  python3 tools/optimise_images.py     (resize + recompress)
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://commons.wikimedia.org/w/api.php"
UA = "VNHolidaysSiteBuilder/1.0 (contact: nasarnajumudheen@gmail.com)"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "img")

# slug -> Commons file title
FILES = {
    "hero-backwaters":  "File:Nedumudy - Houseboat.jpg",
    "hero-munnar":      "File:Munnar Tea Plantations-WUS07343-Pano.jpg",
    "munnar":           "File:Munnar - Lockhart tea plantation.jpg",
    "mattupetty":       "File:Mattupetty Lake View.jpg",
    "thekkady":         "File:Boat safari at Periyar elephant reserve.jpg",
    "alappuzha":        "File:Houseboat Thevally Bridge Ashtamudi Kollam Mar22 R16 05860.jpg",
    "canal":            "File:Kerala Backwaters - Canal near Chamabakulam.jpg",
    "varkala":          "File:Varkala cliff 01.jpg",
    "trivandrum":       "File:Yali pillars at entrance to Padmanabhaswamy temple at Thiruvanthapuram.jpg",
    "athirappilly":     "File:Athirappilly Waterfalls July 2022 P08.jpg",
    "wayanad":          "File:Wayanad - Pookode Lake - 2.jpg",
    "kochi":            "File:Chinese Fishing Nets - 3.jpg",
    "vagamon":          "File:Vagamon grasslands. Kerala, India.jpg",
    "kovalam":          "File:Kovalam 3.jpg",
    "spice":            "File:KardamomHillsTee.jpg",
    "kathakali":        "File:MINUKKA, the feminine character of Kathakali.jpg",
    "palms":            "File:Mangrove Shore Ashtamudi Lake Kerala Mar22 A7C 01472.jpg",
    "boat-sunset":      "File:Mangrove Reflection Wide Ashtamudi Kollam Kerala Mar22 A7C 01464.jpg",
    "sadya":            "File:Onam Sadya.jpg",
    "road":             "File:Paravur-Kollam Coastal Road at Pozhikara, Dec 2015.jpg",
    # fleet
    "car-sedan":        "File:Maruti Suzuki Dzire VXi VVT - Subcompact Car - Kolkata 2018-01-17 7574.JPG",
    "car-suv":          "File:Toyota Innova Crysta 2.4 Z side.jpg",
    "car-tempo":        "File:Force Traveller Luxury.jpg",
    "car-coach":        "File:Force Motors - Traveller 26 - Agra 2014-05-14 4222.JPG",
}


def request(url, tries=5):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=180) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503) and attempt < tries - 1:
                wait = 4 * (attempt + 1)
                print(f"   retry in {wait}s ({e.code})")
                time.sleep(wait)
                continue
            raise
    raise RuntimeError("unreachable")


def clean(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()


def info_for(titles):
    """Batch imageinfo lookup, 10 titles at a time."""
    out = {}
    titles = list(titles)
    for i in range(0, len(titles), 10):
        chunk = titles[i:i + 10]
        url = API + "?" + urllib.parse.urlencode({
            "action": "query", "format": "json", "formatversion": 2,
            "titles": "|".join(chunk), "prop": "imageinfo",
            "iiprop": "url|size|extmetadata", "iiurlwidth": 2200,
        })
        data = json.loads(request(url))
        for page in data.get("query", {}).get("pages", []):
            if "imageinfo" not in page:
                print(f"!! missing on Commons: {page.get('title')}")
                continue
            ii = page["imageinfo"][0]
            meta = ii.get("extmetadata", {})
            out[page["title"]] = {
                "url": ii.get("thumburl") or ii.get("url"),
                "page": ii.get("descriptionurl", ""),
                "author": clean(meta.get("Artist", {}).get("value", "")) or "Unknown",
                "licence": clean(meta.get("LicenseShortName", {}).get("value", "")) or "see file page",
            }
        time.sleep(1.5)
    return out


def write_credits(credits):
    lines = [
        "# Photography credits", "",
        "Interim imagery from Wikimedia Commons, used while VN Holidays' own trip",
        "photography is collected. To swap in in-house shots, drop replacements into",
        "`assets/img/` using the same filenames. If these files stay, keep the",
        "attributions below somewhere public (the site footer links here).", "",
    ]
    for slug, h in sorted(credits.items()):
        lines.append(f"- `{slug}.jpg` — {h['title'].replace('File:', '')} · "
                     f"{h['author']} · {h['licence']} · {h['page']}")
    with open(os.path.join(OUT, "CREDITS.md"), "w") as f:
        f.write("\n".join(lines) + "\n")
    print(f"wrote CREDITS.md ({len(credits)} files)")


def main():
    args = sys.argv[1:]

    # rebuild attribution for every entry without re-downloading anything
    if "--credits" in args:
        meta = info_for(set(FILES.values()))
        write_credits({s: dict(meta[t], title=t) for s, t in FILES.items() if t in meta})
        return

    only = set(args)
    wanted = {s: t for s, t in FILES.items() if not only or s in only}
    os.makedirs(OUT, exist_ok=True)
    meta = info_for(set(wanted.values()))

    credits = {}
    for slug, title in wanted.items():
        hit = meta.get(title)
        if not hit:
            print(f"!! skipped {slug}")
            continue
        dest = os.path.join(OUT, f"{slug}.jpg")
        with open(dest, "wb") as f:
            f.write(request(hit["url"]))
        credits[slug] = dict(hit, title=title)
        print(f"ok {slug}.jpg  {os.path.getsize(dest)//1024}KB  <- {title}")
        time.sleep(1.0)

    if not only:
        write_credits(credits)
    else:
        print("partial run — rerun with --credits to refresh CREDITS.md")


if __name__ == "__main__":
    main()
