// node run.mjs <out.png> <scene> <w> <h> <samples> [json options]
import { chromium } from "playwright"; import { build } from "esbuild"; import { writeFileSync } from "node:fs";
const [out, scene, w, h, samples, options = "{}"] = process.argv.slice(2);
const { outputFiles } = await build({ entryPoints: ["main.js"], bundle: true, write: false, format: "iife", external: [], logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } });
const b = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }); const p = await b.newPage(); p.on("console", (m) => console.log(m.text().slice(0, 400))); p.on("pageerror", (e) => console.log("ERR", e.message));
await p.setContent("<body></body>"); await p.addScriptTag({ content: outputFiles[0].text });
if (process.env.MASK) { const u = await p.evaluate((a) => window.maskOf(a), { scene, w: +w, h: +h, options: JSON.parse(options) }); writeFileSync(process.env.MASK, Buffer.from(u.split(",")[1], "base64")); }
const { url, info } = await p.evaluate((a) => window.draw(a), { scene, w: +w, h: +h, samples: +samples, options: JSON.parse(options) });
writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); console.log(out, JSON.stringify(info)); await b.close();
