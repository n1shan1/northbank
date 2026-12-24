// Makes the link preview and the phone icon from the finished pictures. The site must be running: node card.mjs http://localhost:3008
import { chromium } from "playwright"; import { readFileSync } from "node:fs";
const base = process.argv[2] ?? "http://localhost:3008", app = "../src/app", b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(`${base}/privacy`, { waitUntil: "networkidle" }); // A page of the site, because it has the font.
await p.evaluate(async () => {
  document.body.innerHTML = `<div style="position:fixed;inset:0;background:#cfdde8;color:#10233a;overflow:hidden">
    <img src="/images/winter.webp" style="position:absolute;right:-70px;top:32px;width:800px;max-width:none">
    <div style="position:absolute;left:64px;top:150px;font-size:86px;line-height:1;font-weight:750;letter-spacing:-.035em">It’s −11°<br>outside.<br>In here, 70°.</div>
    <div style="position:absolute;left:66px;bottom:60px;font-size:28px;line-height:1.3;font-weight:500"><b>Northbank Heating &amp; Air</b><br>Concept project</div></div>`;
  await document.fonts.ready; await document.querySelector("img").decode();
});
await p.screenshot({ path: `${app}/opengraph-image.jpg`, type: "jpeg", quality: 88 });
const icon = await b.newPage({ viewport: { width: 180, height: 180 } });
await icon.setContent(`<body style="margin:0;background:#c5300f">${readFileSync(`${app}/icon.svg`, "utf8").replace("<svg", '<svg width="180" height="180" style="display:block"')}`);
await icon.screenshot({ path: `${app}/apple-icon.png` });
await b.close();
