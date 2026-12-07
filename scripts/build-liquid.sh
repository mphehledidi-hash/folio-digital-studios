#!/usr/bin/env bash
set -euo pipefail
src="${1:-assets/molt-film.mp4}"
out="${2:-assets/liquid}"
mkdir -p "$out"
make_sheet(){
  local name=$1 start=$2 x=$3 y=$4 w=$5 h=$6 tw=$7 th=$8 rows=$9
  ffmpeg -hide_banner -loglevel error -y -ss "$start" -i "$src" -an -vf "fps=10,crop=$((w*2)):$((h*2)):$((x*2)):$((y*2)),scale=$tw:$th:flags=lanczos,tile=8x$rows" -frames:v 1 -c:v libwebp -quality 76 -compression_level 4 "$out/$name.webp"
}
make_sheet nav 2.8 300 35 360 64 352 64 5
make_sheet hero 2.8 510 126 400 355 360 320 5
make_sheet design 14.3 57 139 274 334 272 332 7
make_sheet build 14.3 350 139 270 334 272 332 7
make_sheet motion 14.3 637 139 265 334 272 332 7
make_sheet core 25.9 316 132 326 326 320 320 8
