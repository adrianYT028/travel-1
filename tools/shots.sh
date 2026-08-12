#!/bin/zsh
# Dev-only helper: capture vertical slices of a page with headless Chrome so
# layout can be reviewed. Injects a temporary offset into style.css, then
# restores it. Requires the local server: python3 -m http.server 8000
#
# usage: tools/shots.sh <page> <offset1> [offset2 ...]
#        tools/shots.sh index 0 1500 3000

set -e
ROOT="${0:A:h:h}"
CSS="$ROOT/assets/css/style.css"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PAGE="${1:-index}"
shift || true
OFFSETS=("$@")
[[ ${#OFFSETS[@]} -eq 0 ]] && OFFSETS=(0 1500 3000 4500)

cp "$CSS" "$CSS.bak"
trap 'mv -f "$CSS.bak" "$CSS"' EXIT

for off in $OFFSETS; do
  cp "$CSS.bak" "$CSS"
  cat >> "$CSS" <<EOF

/* TEMP-PREVIEW-OVERRIDE */
.js [data-reveal], .js [data-reveal-img] img, .js .hero__title .line > span,
.js .hero__copy, .js .hero__actions, .js .hero__facts, .js .hero__eyebrow {
  opacity: 1 !important;
  transform: none !important;
}
body { margin-top: -${off}px; }
EOF
  W="${WIDTH:-1440}"
  H="${HEIGHT:-1500}"
  OUT="/tmp/shot-$PAGE-${W}-$off.png"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars \
    --force-device-scale-factor="${DSF:-1}" --virtual-time-budget=4000 \
    --window-size="$W,$H" \
    --screenshot="$OUT" \
    "http://localhost:${PORT:-8000}/$PAGE.html" >/dev/null 2>&1
  echo "$OUT"
done
