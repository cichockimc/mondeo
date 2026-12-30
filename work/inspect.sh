#!/usr/bin/env bash
# From the project root: ./work/inspect.sh path/to/vehicle.glb output-name
# CMT_ROOT should point to a checkout of cichockimc/car-model-toolkit with npm ci
# and its CLI installed in .venv. Set CHROME for the local Chromium executable.
set -euo pipefail
[[ $# == 2 && "$2" =~ ^[A-Za-z0-9][a-zA-Z0-9_-]*$ && "$2" != toolkit && -f "$1" ]] || { echo 'Usage: inspect.sh model.glb run-name' >&2; exit 2; }
work="$(cd "$(dirname "$0")" && pwd)"
model="$(realpath "$1")"
out="$work/$2"
tk="${CMT_ROOT:-$work/toolkit}"
cmt="${CMT:-$tk/.venv/bin/cmt}"
if [[ -z "${CHROME:-}" && -x "$tk/portable/chromium" ]]; then export CHROME="$tk/portable/chromium"; fi
mkdir -p "$out"
sha256sum "$model" > "$out/input.sha256"
"$cmt" inspect "$model" -o "$out/mesh.json" > "$out/mesh-summary.json"
node "$work/inspect-meta.mjs" "$out" spec
if "$cmt" measure "$model" "$out/spec.json" -o "$out/dimensions.json" > "$out/measure.txt"; then
   :
else
   code=$?
   if [[ $code != 1 || ! -s "$out/dimensions.json" ]]; then exit "$code"; fi
   echo 'At least one dimension is outside tolerance. See measure.txt.' >&2
fi
cat "$out/measure.txt"
node "$work/render-check.mjs" "$tk" "$work" "$model" "$out"
for v in side back oblique; do
   d="$out/$v"
   "$cmt" compare "$work/$v-mask.png" "$d/mask.png" -o "$d/errors.json" --heatmap "$d/heatmap.png"
   if [[ -f "$work/$v.jpg" ]]; then
      "$cmt" overlay "$work/$v.jpg" "$d/studio.png" --opacity 0.46 -o "$d/overlay.png"
      convert "$d/mask.png" -alpha extract -threshold 50% -morphology edge diamond:1 -transparent black -fill '#02f4f8' -colorize 100% "PNG32:$d/line.png"
      "$cmt" overlay "$work/$v.jpg" "$d/line.png" --opacity 0.98 -o "$d/contour.png"
   fi
done
node "$work/inspect-meta.mjs" "$out" summary | tee "$out/results.txt"
