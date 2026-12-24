# Takes the grain out of the finished renders and compresses them into the site. Transparent parts stay transparent, so the page colour shows through.
node clean.mjs
for f in out/clean/*.png; do n=$(basename "$f" .png); [ "../public/images/$n.webp" -nt "$f" ] || cwebp -quiet -q 84 -m 6 -sharp_yuv -alpha_q 95 "$f" -o "../public/images/$n.webp"; done
ls -la ../public/images
