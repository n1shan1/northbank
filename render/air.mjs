// Turns the way of the air through the house into lines on the picture. Run: node air.mjs <out.json>
import { writeFileSync } from "node:fs"; import { THREE, rng } from "./lib.js"; import { AIR, LINE, PLACES, camera, house } from "./scenes.js";
const view = { season: "mild", fov: 13.6, target: [191, 112, -90] }, { scene } = house(view, 1.4), eye = camera(view, 1.4); scene.updateMatrixWorld(true);
const meshes = scene.children.filter((o) => o.isMesh), ray = new THREE.Raycaster(), n3 = (x) => Math.round(x * 1000) / 1000;
const project = (p) => { const q = p.clone().project(eye); return [(q.x + 1) / 2, (1 - q.y) / 2]; };
/** How far behind the first surface a place lies. A duct hides its own air by a few units, so that does not count. */
const hidden = (p) => { const dir = p.clone().sub(eye.position), far = dir.length(); ray.set(eye.position, dir.normalize()); ray.far = far; const hit = ray.intersectObjects(meshes, false)[0]; return hit && far - hit.distance > 16 ? 1 : 0; };
function lane(points, spread, seed, open) {
  const r = rng(seed), moved = points.map(([x, y, z], i) => { const w = open(i) ? spread : Math.min(spread, 3); return new THREE.Vector3(x + (r() - 0.5) * 2 * w, y + (r() - 0.5) * 2 * w * 0.8, Math.min(-3, z + (r() - 0.5) * 2 * w)); });
  const curve = new THREE.CatmullRomCurve3(moved, false, "centripetal"), length = curve.getLength(), n = Math.round(length / 14); return { curve, at: Array.from({ length: n + 1 }, (_, i) => curve.getPointAt(i / n)), length };
}
const out = { rooms: [], line: [], fan: [], places: {} };
for (const [room, path] of Object.entries(AIR)) { const from = 5, to = path.length - 7; // The part in the room lies between the register and the grille.
  for (let k = 0; k < 4; k++) { const { curve, at, length } = lane(path, 13, k * 31 + room.length * 7 + 3, (i) => i > from && i < to); const share = (i) => { let best = 0, d = 1e9; const p = curve.points[i]; for (let s = 0; s <= 400; s++) { const q = curve.getPointAt(s / 400).distanceTo(p); if (q < d) { d = q; best = s / 400; } } return n3(best); };
    out.rooms.push({ room, enter: share(from), leave: share(to), long: Math.round(length), at: at.map((p) => [...project(p).map(n3), hidden(p)]) }); } }
out.line = lane(LINE, 0, 1, () => false).at.map((p) => [...project(p).map(n3), hidden(p)]);
for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, [x, y] = [419 + Math.cos(a) * 11, 28 + Math.sin(a) * 11], p = lane([[x, y, -110], [x, y, -70], [x, y, -44], [x + Math.cos(a) * 8, y + Math.sin(a) * 6, -10], [x + Math.cos(a) * 26 + 10, y + Math.sin(a) * 14 + 6, 44]], 0, k, () => true); out.fan.push({ long: Math.round(p.length), at: lane([[x, y, -47], [x + Math.cos(a) * 5, y + Math.sin(a) * 4, -24], [x + Math.cos(a) * 14 + 4, y + Math.sin(a) * 9 + 3, -4]], 0, k, () => true).at.map((q) => [...project(q).map(n3), 0]) }); }
for (const [k, p] of Object.entries(PLACES)) out.places[k] = project(new THREE.Vector3(...p)).map(n3);
writeFileSync(process.argv[2], JSON.stringify(out)); console.log(out.rooms.length, "lanes", out.rooms.map((r) => [r.room, r.enter, r.leave, r.at.length, r.at.filter((p) => p[2]).length].join(" ")).filter((_, i) => i % 4 === 0), out.places);
