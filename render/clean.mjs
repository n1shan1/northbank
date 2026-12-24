// Removes the grain that path tracing leaves in dark corners, and keeps edges sharp. Run: node clean.mjs (all of out/) or node clean.mjs furnace attic
// Every pixel becomes the mean of the pixels around it whose own surroundings look the same (non-local means).
import { chromium } from "playwright"; import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
mkdirSync("out/clean", { recursive: true }); const asked = process.argv.slice(2), names = asked.length ? asked : readdirSync("out").filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)).filter((n) => !existsSync(`out/clean/${n}.png`) || statSync(`out/clean/${n}.png`).mtimeMs < statSync(`out/${n}.png`).mtimeMs);
const b = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), p = await b.newPage(); await p.setContent("<body></body>");
for (const n of names) {
  const url = await p.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode(); const [w, h] = [img.width, img.height], c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true, antialias: false });
    const vs = `#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
    const fs = `#version 300 es\nprecision highp float;uniform sampler2D t;uniform ivec2 size;out vec4 o;const int R=6;vec4 at(ivec2 q){return texelFetch(t,clamp(q,ivec2(0),size-1),0);}
      void main(){ivec2 p=ivec2(int(gl_FragCoord.x),size.y-1-int(gl_FragCoord.y));vec4 me=at(p);if(me.a<.01){o=me;return;}vec3 sum=vec3(0);float all=0.;
      for(int y=-R;y<=R;y++)for(int x=-R;x<=R;x++){ivec2 q=p+ivec2(x,y);vec4 c=at(q);if(c.a<.98&&me.a>.98)continue;float d=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 e=at(p+ivec2(i,j)).rgb-at(q+ivec2(i,j)).rgb;d+=dot(e,e);}d/=27.;float k=exp(-max(d-.0022,0.)/.0016);sum+=c.rgb*k;all+=k;}
      o=vec4(sum/all,me.a);}`;
    const make = (type, code) => { const s = g.createShader(type); g.shaderSource(s, code); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; }, pr = g.createProgram(); g.attachShader(pr, make(g.VERTEX_SHADER, vs)); g.attachShader(pr, make(g.FRAGMENT_SHADER, fs)); g.linkProgram(pr); g.useProgram(pr);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); g.uniform2i(g.getUniformLocation(pr, "size"), w, h); g.viewport(0, 0, w, h); g.enable(g.SCISSOR_TEST);
    for (let y = 0; y < h; y += 256) for (let x = 0; x < w; x += 256) { g.scissor(x, y, 256, 256); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } return c.toDataURL("image/png");
  }, `data:image/png;base64,${readFileSync(`out/${n}.png`).toString("base64")}`);
  writeFileSync(`out/clean/${n}.png`, Buffer.from(url.split(",")[1], "base64")); console.log("cleaned", n);
}
await b.close();
