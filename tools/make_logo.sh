#!/bin/zsh
# Dev-only: lift the VN Holidays lockup and palm off the supplied banner
# (assets/img/logo-source.jpg) into transparent PNGs.
#
# Needs the local server running:  python3 -m http.server 8000
# usage: tools/make_logo.sh

set -e
ROOT="${0:A:h:h}"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
BASE="http://localhost:8000/tools/key_logo.html"

shoot() { # mode width height outfile
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars \
    --force-device-scale-factor=1 --default-background-color=00000000 \
    --virtual-time-budget=6000 --window-size="$2,$3" \
    --screenshot="$4" "$BASE?mode=$1" >/dev/null 2>&1
  echo "$4  $(sips -g pixelWidth -g pixelHeight "$4" | tail -2 | tr -d ' \n')"
}

shoot lockup 1440 692 "$ROOT/assets/img/logo.png"
shoot palm 504 504 "$ROOT/assets/img/logo-palm.png"
shoot icon 645 645 "$ROOT/assets/favicon.png"

# web-sized copies
sips -Z 880 "$ROOT/assets/img/logo.png" --out "$ROOT/assets/img/logo.png" >/dev/null
sips -Z 320 "$ROOT/assets/img/logo-palm.png" --out "$ROOT/assets/img/logo-palm.png" >/dev/null
sips -Z 256 "$ROOT/assets/favicon.png" --out "$ROOT/assets/favicon.png" >/dev/null
ls -la "$ROOT/assets/img/logo.png" "$ROOT/assets/img/logo-palm.png" "$ROOT/assets/favicon.png"
