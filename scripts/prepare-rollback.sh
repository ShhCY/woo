#!/usr/bin/env bash
set -euo pipefail
# Only stage the known baseline. Never publish or modify browser data here.
target=$(mktemp -d)
git archive 936aa62 index.html manifest.webmanifest sw.js assets css js | tar -x -C "$target"
node_modules/.bin/esbuild "$target/sw.js" --bundle --outfile="$target/sw.js" --allow-overwrite
printf '回退静态目录 %s\n' "$target"
