#!/bin/sh
# Packs site/ into one double-clickable file: glorious-intersection.html
cd "$(dirname "$0")"
npx esbuild site/js/main.js --bundle --minify --format=esm --alias:three=./site/vendor/three.module.js --outfile=.bundle.js --log-level=warning
node -e '
const fs=require("fs");let h=fs.readFileSync("site/index.html","utf8"),j=fs.readFileSync(".bundle.js","utf8").replace(/<\/script/gi,"<\\/script");
h=h.replace(/<script type="importmap">.*?<\/script>\n/,"").replace("<script type=\"module\" src=\"./js/main.js\"></script>",()=>"<script type=\"module\">"+j+"</script>");
fs.writeFileSync("glorious-intersection.html",h)'
rm .bundle.js
