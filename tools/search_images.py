#!/usr/bin/env python3
"""List Wikimedia Commons candidates for a search string: dimensions + title."""
import json
import sys
import urllib.parse
import urllib.request

API = "https://commons.wikimedia.org/w/api.php"
UA = "VNHolidaysSiteBuilder/1.0"


def main():
    query = " ".join(sys.argv[1:])
    url = API + "?" + urllib.parse.urlencode({
        "action": "query", "format": "json", "formatversion": 2, "generator": "search",
        "gsrsearch": f"filetype:bitmap {query}", "gsrnamespace": 6, "gsrlimit": 25,
        "prop": "imageinfo", "iiprop": "url|size|mime",
    })
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = json.load(r)
    for page in data.get("query", {}).get("pages", []):
        i = (page.get("imageinfo") or [{}])[0]
        w, h = i.get("width", 0), i.get("height", 1)
        print(f"{w}x{h}  r={w/max(h,1):.2f}  {page['title']}")


if __name__ == "__main__":
    main()
