#!/bin/bash
# Increment the visible build marker, asset versions and version manifest together.
set -euo pipefail
cd "$(dirname "$0")/.."
old=$(node -p "require('./version.json').build")
new=${1:-$((old+1))}
sed -i -E "s/(form-build\" content=\")$old\"/\1$new\"/; s/\?v=$old\b/?v=$new/g; s/Build $old · Unknown/Build $new · Unknown/" index.html
printf '{"series":"form-diagnostic","build":%s}' "$new" > version.json
echo "build $old -> $new; versioned refs: $(grep -o "v=$new" index.html | wc -l)"
