#!/usr/bin/env bash
set -euo pipefail
src="${1:-assets/molt-film.mp4}"
out="${2:-assets/liquid}"
mkdir -p "$out"
# The complete, uncropped composition of each original transformation, native 24fps.
make_scene(){
  ffmpeg -hide_banner -loglevel error -y -ss "$2" -i "$src" -t "$3" -an -vf 'scale=720:405:flags=lanczos,fps=24' -c:v libwebp_anim -lossless 0 -quality 72 -compression_level 4 -loop 1 "$out/full-$1.webp"
}
make_scene drop 0 6.25
make_scene form 12.65 5.15
make_scene core 25.65 5.2

# Retain every frame until the original metal forms have completely settled.
make_scene form-complete 12.65 7.15
make_scene core-complete 25.65 7.15
