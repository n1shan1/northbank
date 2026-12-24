import { Builder, THREE, fbm, lerp, maps, mat, paintMaps, plainMaps, rng, sky, woodMaps } from "./lib.js";

/*
 * The house as an architect's scale model, cut open at the front. Ten units are one foot.
 * x runs along the front, y up from the first floor, z back into the house (negative).
 */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

const C = {
  board: hex("#f4f2ec"), shade: hex("#e6e3da"), ink: hex("#22313d"), wood: hex("#e2bf90"), pale: hex("#efd9b6"), dark: hex("#9a7048"), concrete: hex("#c6c8c5"),
  warm: hex("#e4431f"), cool: hex("#1f62cc"), steel: hex("#b9c0c4"), cloth: hex("#d8d5cc"), rug: hex("#c9b79c"), glass: hex("#e9f0f2"), pink: hex("#f0a9a0"),
};

/** The three seasons. Snow, leaves, light and lamps differ. The house stays the same. */
const SEASONS = {
  winter: { sun: [0.75, 0.42, 0.75], sunPower: 420, level: 0.62, zenith: [0.62, 0.74, 0.95], horizon: [0.86, 0.92, 1], sunColor: [1, 0.93, 0.85], lamps: 1, exposure: 1.32, ground: hex("#f6f8fa"), leaves: 0 },
  mild: { sun: [0.62, 0.72, 0.7], sunPower: 900, level: 0.88, zenith: [0.7, 0.8, 0.95], horizon: [1, 0.98, 0.93], sunColor: [1, 0.93, 0.8], lamps: 0, exposure: 1.02, ground: hex("#a9bd76"), leaves: 0.62, leaf: ["#b9cf76", "#9dbb62", "#cfdc92"] },
  autumn: { sun: [0.85, 0.5, 0.62], sunPower: 900, level: 0.82, zenith: [0.7, 0.78, 0.92], horizon: [1, 0.95, 0.86], sunColor: [1, 0.85, 0.64], lamps: 0, exposure: 1.08, ground: hex("#a6a860"), leaves: 0.8, leaf: ["#d98a2b", "#c4562a", "#e2b044"] },
  summer: { sun: [0.5, 0.95, 0.62], sunPower: 1700, level: 0.92, zenith: [0.6, 0.76, 0.98], horizon: [1, 0.95, 0.84], sunColor: [1, 0.86, 0.62], lamps: 0, exposure: 0.98, ground: hex("#86a04d"), leaves: 1, leaf: ["#5f8a3a", "#4c7431", "#7b9f49"] },
};

// ---------- small tools ----------
const M = new THREE.Matrix4();
const box = (b, x0, x1, y0, y1, z0, z1, col, uvs = 0.012, off = [0, 0]) => b.box(M.makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), col, uvs, off);
const turned = (b, center, rotation, w, h, d, col, uvs = 0.012) => b.box(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)).setPosition(...center), w, h, d, col, uvs);
const ring = (r, n = 22) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
function tube(b, points, r, col, joints = true) {
  points.slice(1).forEach((to, i) => { const from = points[i], dir = to.clone().sub(from).normalize(), side = Math.abs(dir.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(side).normalize(); b.sweep(from, to, side, up, ring(r), col, 0.02, true, true); if (joints && i) ball(b, from, r * 1.02, col, 3); });
}
function ball(b, center, r, col, detail = 3, squash = [1, 1, 1]) {
  const g = new THREE.IcosahedronGeometry(1, detail).attributes.position;
  for (let i = 0; i < g.count; i++) { const n = V(g.getX(i), g.getY(i), g.getZ(i)).normalize(); b.p.push(center.x + n.x * r * squash[0], center.y + n.y * r * squash[1], center.z + n.z * r * squash[2]); b.n.push(n.x, n.y, n.z); b.u.push(n.x * 0.5, n.y * 0.5); b.c.push(...col); }
}
/** A flat wall with rectangular openings. `at` turns a place on the wall into a box. */
function wall(u0, u1, v0, v1, holes, at) {
  const us = [...new Set([u0, u1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b), vs = [...new Set([v0, v1, ...holes.flatMap((h) => [h[2], h[3]])])].sort((a, b) => a - b);
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const [u, v] = [(us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2]; if (!holes.some((h) => u > h[0] && u < h[1] && v > h[2] && v < h[3])) at(us[i], us[i + 1], vs[j], vs[j + 1]); }
}

// ---------- measurements ----------
const W = 360, D = -200, T = 6; // Inside width, depth, and thickness of the walls.
const LOW = -86, UP = 98, TOP = 186, PEAK = 330; // Floors of the basement, the second floor and the attic, and the ridge.
const slope = Math.atan2(PEAK - TOP, W / 2 + 16);

/** Where things are, for the page: the camera turns these into places on the picture. */
export const PLACES = {
  outdoor: [424, 14, -52], basement: [86, -50, -96], ducts: [215, -20, -60], hall: [206, 48, -30], bedroom: [292, 128, -70], attic: [180, 232, -60],
};
const TRUNK = -24, TZ = -62, RZ = -128; // Height of the two trunks, and how far back the warm and the cool one lie.
const riser = (x, z, y) => [[x, TRUNK, TZ], [x, TRUNK, z], [x, y, z]];
/** The way of the air: out of the furnace, through a register into a room, and back through the hall. */
const back = (y) => [[214, y, -30], [220, y - 6, RZ], [220, TRUNK, RZ], [84, TRUNK, RZ], [62, TRUNK, RZ], [62, -76, RZ], [70, -76, -96]];
const out = [[84, -44, -96], [84, TRUNK, -90], [84, TRUNK, TZ]];
export const AIR = {
  living: [...out, ...riser(40, -40, 2), [42, 44, -46], [70, 72, -70], [130, 66, -80], [178, 44, -50], ...back(20)],
  kitchen: [...out, ...riser(322, -40, 2), [318, 42, -46], [296, 70, -80], [262, 60, -90], [232, 36, -50], ...back(20)],
  west: [...out, ...riser(140, -100, 90), [126, 104, -96], [100, 134, -90], [54, 160, -96], [34, 132, -70], [88, 112, -50], [150, 118, -40], ...back(112)],
  east: [...out, ...riser(352, -100, 100), [340, 118, -92], [314, 156, -90], [268, 158, -90], [240, 124, -56], ...back(112)],
};
export const LINE = [[404, -2, -52], [384, -8, -60], [372, -26, -100], [104, -30, -104], [96, -44, -98]];

// ---------- the model ----------
export function house(o, aspect) {
  const s = SEASONS[o.season ?? "mild"], scene = new THREE.Scene(), r = rng(12);
  const b = Object.fromEntries(["board", "wood", "floor", "cork", "paint", "ink", "stone", "soft", "snow", "leaf", "metal", "glow"].map((k) => [k, new Builder()]));

  // Ground: layers of cork and card around the basement, as on a site model.
  const layers = 11, bottom = LOW - 12;
  for (let i = 0; i < layers; i++) {
    const [y0, y1] = [lerp(bottom, -4, i / layers), lerp(bottom, -4, (i + 1) / layers) - 0.35], k = 0.72 + r() * 0.42, tone = i % 3 === 1 ? C.dark.map((c) => c * k * 1.1) : C.wood.map((c) => c * k * 0.82);
    for (const [x0, x1] of [[-104 + r() * 3, -T - 1], [W + T + 1, 486 - r() * 3]]) box(b.cork, x0, x1, y0, y1, -268, -r() * 1.4, tone, 0.02, [r(), r()]);
    if (y1 < LOW - 5) box(b.cork, -T - 1, W + T + 1, y0, y1, -268, -r() * 1.4, tone, 0.02, [r(), r()]);
  }
  for (const [x0, x1] of [[-104, -T - 1], [W + T + 1, 486]]) box(b.leaf, x0, x1, -4, -1.5, -268, 0, s.lamps ? C.shade : s.ground, 0.03);
  box(b.cork, -T - 1, W + T + 1, -4, -2, -268, D - T, C.wood, 0.02);

  // Floors, with a dark face where the model is cut.
  const cut = (x0, x1, y0, y1) => box(b.ink, x0, x1, y0, y1, 0, 1.6, C.ink);
  box(b.stone, 0, W, LOW - 5, LOW, D, 0, C.concrete); cut(-T, W + T, LOW - 5, LOW);
  const planks = (y, x0, x1, z0, z1) => { for (let z = z1; z > z0; z -= 7) box(b.floor, x0, x1, y - 1.2, y, Math.max(z0, z - 6.8), z, C.pale.map((c) => c * (0.9 + r() * 0.16)), 0.006, [r() * 3, r() * 3]); };
  box(b.board, 0, W, -7, -1.2, D, 0, C.board); planks(0, 0, W, D, 0); cut(-T, W + T, -7, 0);
  const stairs = [108, 206, -192, -162];
  wall(0, W, D, 0, [stairs], (x0, x1, z0, z1) => { box(b.board, x0, x1, 91, UP - 1.2, z0, z1, C.board); planks(UP, x0, x1, z0, z1); }); cut(-T, W + T, 91, UP);
  box(b.board, 0, W, TOP - 7, TOP, D, 0, C.board); cut(-16, W + 16, TOP - 7, TOP);

  // Outside walls and rooms.
  const windows = [[24, 58, 26, 74], [70, 104, 26, 74], [262, 304, 38, 74], [36, 84, 122, 164], [160, 190, 126, 164], [274, 322, 122, 164]];
  wall(-T, W + T, LOW, TOP, [...windows, [318, 344, 0, 72]], (x0, x1, y0, y1) => box(b.board, x0, x1, y0, y1, D - T, D, y1 <= -4 ? C.concrete : C.board));
  for (const x of [-T, W]) {
    wall(D, 0, LOW, TOP, [[-130, -84, 28, 74], [-130, -84, 124, 164]], (z0, z1, y0, y1) => box(y1 <= -4 ? b.stone : b.board, x, x + T, y0, y1, z0, z1, y1 <= -4 ? C.concrete : C.board));
    cut(x, x + T, LOW - 5, TOP);
  }
  const frame = (x0, x1, y0, y1) => { const z = D - T / 2; for (const [a, c, d, e] of [[x0, x1, y0, y0 + 2], [x0, x1, y1 - 2, y1], [x0, x0 + 2, y0, y1], [x1 - 2, x1, y0, y1], [(x0 + x1) / 2 - 0.8, (x0 + x1) / 2 + 0.8, y0, y1], [x0, x1, (y0 + y1) / 2 - 0.8, (y0 + y1) / 2 + 0.8]]) box(b.wood, a, c, d, e, z - 1.5, z + 3.6, C.wood); box(b.wood, x0 - 3, x1 + 3, y0 - 2.4, y0, D, D + 5, C.wood); };
  windows.forEach((w) => frame(...w));
  box(b.wood, 318, 344, 0, 72, D - T, D - T + 2, C.wood); ball(b.metal, V(340, 34, D + 1), 1.6, C.steel);
  const inside = (x, y0, y1, door) => { wall(D, 0, y0, y1, [[door, door + 30, y0, y0 + 72]], (z0, z1, v0, v1) => box(b.board, x - 2.5, x + 2.5, v0, v1, z0, z1, C.board)); cut(x - 2.5, x + 2.5, y0, y1); };
  inside(214, 0, 91, -120); inside(134, UP, TOP - 7, -78); inside(226, UP, TOP - 7, -78); inside(190, LOW, -7, -70);

  // Roof: a board on each side with rows of card shingles.
  for (const side of [-1, 1]) {
    const long = Math.hypot(PEAK - TOP, W / 2 + 16) + 4, eave = V(W / 2 + side * (W / 2 + 16), TOP - 1, 0), up = V(-side * Math.cos(slope), Math.sin(slope), 0), normal = V(side * Math.sin(slope), Math.cos(slope), 0);
    const strip = (builder, from, to, lift, thick, z0, z1, col) => { const c = eave.clone().addScaledVector(up, (from + to) / 2).addScaledVector(normal, lift + thick / 2); turned(builder, [c.x, c.y, (z0 + z1) / 2], [0, 0, Math.atan2(up.y, up.x)], to - from, thick, z1 - z0, col); };
    strip(b.board, 0, long, 0, 6, D - 16, 0, C.board); strip(b.ink, 0, long, 0, 6, 0, 1.6, C.ink);
    for (let d = 0; d < long - 2; d += 9) for (let z = D - 18; z < 2;) { const w = Math.min(12 + r() * 10, 3 - z); strip(b.wood, d - 1, d + 10, 6.4 + r() * 0.5, 1.4, z, z + w - 0.5, C.dark.map((c) => c * (0.72 + r() * 0.5))); z += w; }
    if (s.lamps) drift(b.snow, r, long, (d, z, lift) => eave.clone().addScaledVector(up, d).addScaledVector(normal, 7.6 + lift).setZ(z));
  }
  turned(b.wood, [W / 2, PEAK + 11, D / 2 - 8], [0, 0, Math.PI / 4], 9, 9, -D + 20, C.dark.map((c) => c * 0.8));
  // The gable at the back, with a small window.
  { const n = 40, z0 = D - T, z1 = D; for (let i = 0; i < n; i++) { const [x0, x1] = [lerp(-4, W + 4, i / n), lerp(-4, W + 4, (i + 1) / n)], y = TOP - 2 + (W / 2 + 16 - Math.max(Math.abs(x0 - W / 2), Math.abs(x1 - W / 2))) * Math.tan(slope), hole = x0 > 160 && x1 < 200; box(b.board, x0, x1, TOP - 2, hole ? TOP + 44 : y, z0, z1, C.board); if (hole) box(b.board, x0, x1, TOP + 84, y, z0, z1, C.board); } }
  // Chimney.
  box(b.stone, 96, 122, 214, 322, -160, -134, C.concrete.map((c) => c * 0.95)); box(b.stone, 92, 126, 318, 326, -164, -130, C.concrete);

  // Rafters, and wool between the joists on one side of the attic.
  for (let z = -8; z > D; z -= 27) for (const side of [-1, 1]) turned(b.wood, [W / 2 + side * 88, TOP + 74, z], [0, 0, side > 0 ? -slope : slope], 232, 7, 3, C.wood);
  for (let x = 6; x < W; x += 24) box(b.wood, x, x + 3, TOP, TOP + 7, D, -1, C.wood);
  for (let x = 9; x < 150; x += 24) for (let z = 0; z > D; z -= 13) box(b.soft, x + 0.5, x + 20.5, TOP, TOP + 7.5 + r() * 3, z - 12.6, z, C.pink.map((c) => c * (0.9 + r() * 0.2)), 0.06, [r(), r()]);
  box(b.wood, 246, 276, TOP + 7, TOP + 27, -80, -50, C.wood); box(b.wood, 252, 272, TOP + 27, TOP + 41, -74, -54, C.pale); box(b.wood, 284, 306, TOP + 7, TOP + 22, -110, -86, C.dark);

  rooms(b, r, s, stairs); machines(b, r); outside(b, r, s);

  return finish(scene, b, s, o, aspect);
}

function finish(scene, b, s, o, aspect) {
  const paper = paintMaps(512, 0.03, 0.5, 0.97), wood = woodMaps(1024, [1, 0.96, 0.9]), cork = plainMaps(512, 1.6), felt = plainMaps(512, 2.4, 71);
  const flat = (extra) => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, metalness: 0, roughness: 0.8, ...extra });
  const look = {
    board: mat(paper), wood: mat(wood, { roughness: 0.7 }), floor: mat(wood, { roughness: 0.55 }), cork: mat(cork), stone: mat(plainMaps(512, 1, 81)), soft: mat(felt), leaf: mat(felt), ink: flat({ roughness: 0.6 }),
    paint: flat({ roughness: 0.42 }), metal: flat({ roughness: 0.4, metalness: 0.25 }), snow: flat({ roughness: 0.9 }), glow: flat({ emissive: new THREE.Color(1, 0.72, 0.4), emissiveIntensity: s.lamps ? 7 : 0.05 }),
  };
  for (const [name, builder] of Object.entries(b)) if (builder.p.length) scene.add(builder.mesh(look[name]));

  scene.environment = sky({ sun: V(...s.sun), sunPower: s.sunPower, level: s.level, zenith: s.zenith, horizon: s.horizon, sunColor: s.sunColor, ground: [0.42, 0.42, 0.4] }); scene.background = null;
  if (s.lamps) for (const [x, y, z, w, d, power] of [[70, 88, -100, 60, 60, 9], [290, 88, -100, 60, 60, 9], [66, 176, -100, 50, 60, 7.5], [180, 176, -100, 40, 60, 6], [294, 176, -100, 50, 60, 7.5], [90, -12, -30, 60, 30, 5.5], [280, -12, -100, 60, 60, 5]]) { const light = new THREE.RectAreaLight(new THREE.Color(1, 0.7, 0.42), power, w, d); light.position.set(x, y, z); light.lookAt(x, y - 10, z); scene.add(light); }

  else if (!o.who) { const work = new THREE.RectAreaLight(new THREE.Color(1, 0.86, 0.68), 7, 70, 24); work.position.set(95, -12, -34); work.lookAt(95, -60, -80); scene.add(work); }
  return { scene, camera: camera(o, aspect), exposure: s.exposure };
}

export function camera(o, aspect) {
  const c = new THREE.PerspectiveCamera(o.fov ?? 12.5, aspect, 10, 20000), t = V(...(o.target ?? [190, 104, -80])), [yaw, down, far] = [o.yaw ?? 0.3, o.down ?? 0.15, o.far ?? 2350];
  c.position.copy(t).add(V(Math.sin(yaw) * Math.cos(down), Math.sin(down), Math.cos(yaw) * Math.cos(down)).multiplyScalar(far)); c.lookAt(t); if (o.crop) { const [x, y, w, h] = o.crop, H = 1000, W1 = 1000 * (o.full ?? aspect); c.aspect = o.full ?? aspect; c.setViewOffset(W1, H, x * W1, y * H, w * W1, h * H); } c.updateProjectionMatrix(); c.updateMatrixWorld(); return c;
}

/** Snow with an uneven top and soft edges, on any surface. `at` gives a place at a distance, a depth and a height. */
function drift(b, r, long, at, z0 = -218, z1 = 1, deep = 10) {
  const n = fbm(Math.floor(r() * 90) + 3, 5, 3), I = 40, J = 34, P = (i, j) => { const [u, v] = [i / I, j / J], edge = Math.min(1, Math.min(u, 1 - u) * 14, Math.min(v, 1 - v) * 16); return at(u * long, lerp(z0, z1, v), deep * Math.sqrt(Math.max(0, edge * (2 - edge))) * (0.72 + n(u, v) * 0.55)); };
  const col = hex("#f7f9fb");
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) b.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [0, 0], [1, 0], [1, 1], [0, 1], col);
}

function rooms(b, r, s, stairs) {
  const rug = (x0, x1, y, z0, z1, col) => box(b.soft, x0, x1, y, y + 0.9, z0, z1, col, 0.05);
  const legs = (x0, x1, y0, y1, z0, z1, col = C.wood) => { for (const x of [x0, x1 - 2.4]) for (const z of [z0, z1 - 2.4]) box(b.wood, x, x + 2.4, y0, y1, z, z + 2.4, col); };
  const table = (x0, x1, y, h, z0, z1) => { box(b.wood, x0, x1, y + h - 2, y + h, z0, z1, C.wood); legs(x0 + 1, x1 - 1, y, y + h - 2, z0 + 1, z1 - 1); };
  const chair = (x, y, z, side) => { box(b.wood, x, x + 14, y + 15, y + 17, z, z + 14, C.wood); legs(x, x + 14, y, y + 15, z, z + 14); box(b.wood, side > 0 ? x + 12 : x, side > 0 ? x + 14 : x + 2, y + 17, y + 34, z, z + 14, C.wood); };
  const lamp = (x, y, z, h) => { tube(b.metal, [V(x, y, z), V(x, y + h, z)], 0.7, C.ink); box(b.metal, x - 4, x + 4, y, y + 1, z - 4, z + 4, C.ink); ball(b.glow, V(x, y + h + 4, z), 6, hex("#fff2dc"), 3, [1, 0.85, 1]); };
  const bed = (x0, x1, y, z0, z1, cover) => { box(b.wood, x0, x1, y + 5, y + 10, z0, z1, C.wood); legs(x0, x1, y, y + 5, z0, z1); box(b.soft, x0 + 1, x1 - 1, y + 10, y + 18, z0 + 1, z1 - 1, C.board, 0.03); box(b.soft, x0 - 0.5, x1 + 0.5, y + 12, y + 20, z0 + 24, z1, cover, 0.03); box(b.wood, x0, x1, y, y + 32, z0 - 3, z0, C.wood); for (const x of [x0 + 4, (x0 + x1) / 2 + 2]) box(b.soft, x, x + (x1 - x0) / 2 - 6, y + 18, y + 23, z0 + 4, z0 + 18, C.board, 0.03); };

  // Living room: sofa, shelves, lamp, stairs.
  rug(28, 128, 0, -112, -34, hex("#d9cbb2"));
  box(b.soft, 40, 112, 5, 17, -106, -78, C.cloth, 0.03); box(b.soft, 40, 112, 17, 34, -110, -98, C.cloth, 0.03); for (const x of [36, 108]) box(b.soft, x, x + 8, 5, 25, -108, -78, C.cloth, 0.03); for (const x of [48, 78]) turned(b.soft, [x + 8, 24, -94], [-0.25, 0.1, 0], 16, 14, 5, x < 60 ? C.warm.map((c) => c * 0.9) : C.pale, 0.05);
  legs(40, 112, 0, 5, -106, -80); table(58, 98, 0, 14, -62, -40); box(b.wood, 66, 78, 14, 16, -56, -48, C.dark); lamp(124, 0, -100, 46);
  for (const y of [0, 16, 32, 48, 64]) box(b.wood, 4, 20, y, y + 1.6, -188, -120, C.wood); for (const z of [-188, -155, -121]) box(b.wood, 4, 20, 0, 66, z, z + 1.6, C.wood);
  for (const y of [1.6, 17.6, 33.6, 49.6]) for (let z = -185; z < -125;) { const w = 1.6 + r() * 2.8; if (r() > 0.22 && Math.abs(z + 154) > 3) { const k = r(); box(b.soft, 6, 16 + r() * 2, y, y + 8 + r() * 4, z, z + w - 0.3, (k < 0.18 ? C.warm : k < 0.34 ? C.cool : k < 0.6 ? C.pale : C.shade).map((c) => c * (0.75 + r() * 0.3)), 0.05); } z += w; }
  const steps = 11; for (let i = 0; i < steps; i++) { const x = lerp(stairs[0] - 2, stairs[1] - 8, i / steps), h = (UP / steps) * (i + 1); box(b.wood, x, x + 10, h - 2, h, -190, -164, C.wood); box(b.board, x, x + 1.4, h - UP / steps, h - 2, -190, -164, C.board); }
  tube(b.wood, [V(stairs[0], 32, -163), V(stairs[1] - 4, UP + 30, -163)], 1, C.dark); for (let i = 0; i <= 10; i++) { const x = lerp(stairs[0] + 2, stairs[1] - 8, i / 10), y = lerp(6, UP, i / 10); tube(b.wood, [V(x, y, -163), V(x, y + 28, -163)], 0.6, C.wood); }
  figure(b, 150, 0, -64, 57, C.shade, -0.4);
  // The thermostat, beside the hall's return grille.
  box(b.board, 209.6, 211.5, 44, 53, -52, -43, C.board); tube(b.paint, [V(209.7, 48.5, -47.5), V(208.6, 48.5, -47.5)], 3, C.warm, false);

  // Kitchen.
  box(b.wood, 226, 316, 0, 32, D, D + 24, C.pale); box(b.board, 224, 317, 32, 35, D, D + 26, C.board); for (let x = 226; x < 312; x += 22) box(b.board, x + 0.8, x + 21.2, 3, 30, D + 24, D + 25.2, C.board);
  box(b.wood, 226, 256, 54, 80, D, D + 14, C.pale); box(b.metal, 306, 312, 35, 47, D + 8, D + 14, C.steel); tube(b.metal, [V(282, 35, D + 6), V(282, 45, D + 6), V(282, 46, D + 15)], 0.9, C.steel);
  table(252, 312, 0, 29, -112, -76); chair(236, 0, -101, -1); chair(314, 0, -101, 1); box(b.soft, 274, 286, 29, 33, -98, -88, C.warm); tube(b.metal, [V(282, 90, -94), V(282, 66, -94)], 0.5, C.ink); ball(b.glow, V(282, 62, -94), 7, hex("#fff2dc"), 3, [1, 0.7, 1]);

  // Two bedrooms and a hall between them.
  rug(22, 114, UP, -132, -52, hex("#cfd6d2")); bed(38, 92, UP, -150, -78, hex("#b9c6cc")); table(98, 114, UP, 20, -148, -132); lamp(106, UP + 20, -140, 7); box(b.wood, 4, 22, UP, UP + 66, -120, -76, C.pale); box(b.wood, 22, 22.8, UP + 2, UP + 64, -98.5, -97.5, C.dark);
  box(b.wood, 152, 176, UP, UP + 30, D, D + 12, C.pale); box(b.soft, 160, 168, UP + 30, UP + 37, D + 3, D + 9, C.cool.map((c) => c * 0.9)); ball(b.leaf, V(164, UP + 44, D + 6), 8, hex("#6f8f55"), 2);
  rug(248, 330, UP, -120, -56, hex("#ead9bd")); bed(236, 272, UP, -160, -96, hex("#e2a48c")); table(306, 350, UP, 26, -176, -152); box(b.wood, 322, 336, UP + 14, UP + 16, -146, -132, C.wood); legs(322, 336, UP, UP + 14, -146, -132); ball(b.paint, V(340, UP + 33, -164), 6, C.cool, 3); lamp(314, UP + 26, -166, 9);
  figure(b, 298, UP, -84, 39, C.pale, -1.6); for (const [x, z, c] of [[270, -66, C.warm], [276, -60, C.cool], [266, -58, C.pale]]) box(b.paint, x, x + 5, UP + 0.9, UP + 5.9, z, z + 5, c);

  // Basement: laundry, shelves, and the technician with a tool box.
  for (const x of [236, 264]) { box(b.board, x, x + 26, LOW, LOW + 33, -150, -124, C.board); tube(b.metal, [V(x + 13, LOW + 17, -124), V(x + 13, LOW + 17, -122.4)], 8.5, C.steel, false); tube(b.ink, [V(x + 13, LOW + 17, -122.6), V(x + 13, LOW + 17, -122)], 6, C.ink, false); }
  for (const y of [LOW + 4, LOW + 24, LOW + 44]) box(b.wood, 312, 356, y, y + 1.6, -150, -122, C.wood); for (const x of [312, 354]) box(b.wood, x, x + 2, LOW, LOW + 62, -124, -122, C.wood);
  for (const [x, y, w, h, c] of [[316, 5.6, 14, 12, C.pale], [334, 5.6, 16, 9, C.warm], [318, 25.6, 18, 11, C.shade], [340, 25.6, 10, 14, C.pale], [320, 45.6, 12, 9, C.cool]]) box(b.soft, x, x + w, LOW + y, LOW + y + h, -146, -126, c.map((k) => k * 0.92));
  figure(b, 126, LOW, -58, 57, C.warm, Math.PI * 0.8); ball(b.paint, V(126, LOW + 55, -58), 4.7, C.warm, 3, [1, 0.8, 1]); box(b.paint, 142, 160, LOW, LOW + 9, -46, -37, C.warm); tube(b.metal, [V(146, LOW + 9, -41.5), V(146, LOW + 14, -41.5), V(156, LOW + 14, -41.5), V(156, LOW + 9, -41.5)], 0.7, C.ink);
}

function machines(b) {
  // Furnace and air handler.
  box(b.metal, 68, 100, LOW + 3, -44, -114, -80, C.steel); box(b.ink, 66, 102, LOW, LOW + 3, -116, -78, C.ink); box(b.board, 70, 98, LOW + 8, -64, -80, -78.6, C.board); box(b.board, 70, 98, -62, -47, -80, -78.6, C.board); box(b.paint, 70, 98, -63.4, -62.6, -79, -78, C.warm); box(b.paint, 90, 95, -52, -48, -78.6, -78, C.warm); for (let y = LOW + 12; y < -70; y += 3) box(b.ink, 75, 88, y, y + 1.1, -78.6, -78.2, C.ink);
  // Warm trunk, its branches and the registers in the floors.
  const W0 = TRUNK - 6, W1 = TRUNK + 6; box(b.paint, 72, 96, -44, W1, -108, -84, C.warm); box(b.paint, 30, 356, W0, W1, TZ - 10, TZ + 10, C.warm); box(b.paint, 72, 96, W0, W1, -86, TZ, C.warm); for (let x = 30; x <= 356; x += 40.75) box(b.paint, x - 0.8, x + 0.8, W0 - 0.8, W1 + 0.8, TZ - 10.8, TZ + 10.8, C.warm);
  for (const x of [40, 322]) { tube(b.paint, [V(x, TRUNK, TZ + 6), V(x, TRUNK, -40), V(x, -1, -40)], 5, C.warm); box(b.paint, x - 9, x + 9, -0.6, 1, -46, -34, C.warm); for (let k = -7; k < 8; k += 2.8) box(b.ink, x + k, x + k + 1, 1, 1.2, -44.5, -35.5, C.ink); }
  tube(b.paint, [V(140, TRUNK, TZ - 6), V(140, TRUNK, -100), V(140, UP + 6, -100)], 5, C.warm); box(b.paint, 129.5, 131.5, UP + 2, UP + 12, -110, -90, C.warm); tube(b.paint, [V(140, UP + 6, -100), V(131, UP + 7, -100)], 4.6, C.warm);
  tube(b.paint, [V(352, TRUNK, TZ - 6), V(352, TRUNK, -100), V(352, UP + 7, -100), V(345, UP + 9, -100)], 5, C.warm); box(b.paint, 343, 345.4, UP + 3, UP + 15, -111, -89, C.warm);
  // Cool return: grilles in both halls, down to the filter beside the furnace.
  box(b.paint, 52, 250, W0, W1, RZ - 10, RZ + 10, C.cool); box(b.paint, 52, 72, LOW + 4, W1, RZ - 8, RZ + 8, C.cool); box(b.paint, 52, 72, LOW + 4, LOW + 16, RZ, -86, C.cool); tube(b.paint, [V(221, TRUNK, RZ), V(221, UP + 30, RZ)], 5.4, C.cool);
  for (const y of [8, UP + 6]) { box(b.paint, 209.8, 211.6, y, y + 26, -40, -14, C.cool); for (let k = 3; k < 24; k += 3) box(b.ink, 209.4, 209.8, y + k, y + k + 1, -38, -16, C.ink); }
  // Water heater.
  tube(b.metal, [V(30, LOW, -150), V(30, LOW + 48, -150)], 11, C.board, false); tube(b.paint, [V(26, LOW + 48, -150), V(26, -8, -150)], 1.2, C.warm); tube(b.paint, [V(34, LOW + 48, -150), V(34, -8, -150)], 1.2, C.cool);
  // The two thin pipes between the outdoor unit and the coil.
  for (const [d, c] of [[0, C.warm], [3.4, C.cool]]) tube(b.paint, LINE.map(([x, y, z]) => V(x, y - d, z + d)), 1.2, c);
}

function outside(b, r, s) {
  // The outdoor unit: a case on feet, with a fan behind rings.
  const [x0, x1, y0, y1, z0, z1] = [398, 450, 6, 50, -72, -46]; box(b.stone, 388, 460, -2, 1.5, -84, -34, C.concrete); for (const x of [x0 + 3, x1 - 7]) box(b.ink, x, x + 4, 1.5, y0, z0 + 2, z1 - 2, C.ink);
  box(b.board, x0, x1, y0, y1, z0, z1, C.board); box(b.metal, x0 - 0.8, x1 + 0.8, y1, y1 + 1.6, z0 - 0.8, z1 + 0.8, C.steel); const [cx, cy] = [x0 + 21, (y0 + y1) / 2]; tube(b.ink, [V(cx, cy, z1), V(cx, cy, z1 + 0.5)], 18.5, C.ink, false); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; turned(b.metal, [cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, z1 + 1], [0.35, 0, a], 15, 7, 0.8, C.steel); } ball(b.metal, V(cx, cy, z1 + 1.4), 3, C.steel, 2);
  const hoop = (rad, col, t = 0.5) => { const n = 40; for (let i = 0; i < n; i++) { const [a, c] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]; tube(b.metal, [V(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, z1 + 2.4), V(cx + Math.cos(c) * rad, cy + Math.sin(c) * rad, z1 + 2.4)], t, col, false); } }; for (const rad of [5, 8.5, 12, 15.5]) hoop(rad, C.board); hoop(19, C.warm, 0.9); for (let k = 0; k < 4; k++) box(b.ink, x0 + 43, x0 + 49, y0 + 8 + k * 4, y0 + 9.5 + k * 4, z1, z1 + 0.3, C.ink);
  if (s.lamps) {
    for (const [a, z] of [[-104, 0], [W + T + 1, 0]]) drift(b.snow, r, a < 0 ? 97 : 118, (d, depth, lift) => V(a + d, -1.6 + lift, depth), -268, z, 7);
    drift(b.snow, r, x1 - x0 + 1, (d, depth, lift) => V(x0 - 0.5 + d, y1 + 1.6 + lift, depth), z0, z1, 6); drift(b.snow, r, 35, (d, depth, lift) => V(91.5 + d, 326 + lift, depth), -164, -130, 7);
  }
  tree(b, r, s, V(-58, -2, -150), 128); tree(b, r, s, V(462, -2, -196), 104); tree(b, r, s, V(-84, -2, -60), 62);
}

/** Twigs first. The warmer seasons hang foam leaves on their ends. */
function tree(b, r, s, foot, high) {
  const ends = [];
  const grow = (from, dir, long, thick, depth) => {
    const to = from.clone().addScaledVector(dir, long); tube(b.wood, [from, to], thick, C.dark.map((c) => c * 0.8), false);
    if (depth === 0) return ends.push(to); if (depth < 3) ends.push(to);
    const n = depth > 3 ? 3 : 2 + (r() > 0.5 ? 1 : 0); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 1.4, spread = 0.42 + r() * 0.34; grow(to, dir.clone().multiplyScalar(Math.cos(spread)).add(V(Math.cos(a) * Math.sin(spread), 0.1, Math.sin(a) * Math.sin(spread))).normalize(), long * (0.66 + r() * 0.16), thick * 0.66, depth - 1); }
  };
  grow(foot, V(0.02, 1, 0).normalize(), high * 0.32, high * 0.026, 4);
  if (s.leaves) for (const end of ends) if (r() < 0.5 + s.leaves * 0.5) ball(b.leaf, end, high * (0.045 + r() * 0.05) * (0.6 + s.leaves * 0.55), hex(s.leaf[Math.floor(r() * 3)]).map((c) => c * (0.85 + r() * 0.3)), 2, [1, 0.85, 1]);
}

/** A plain figure, as in scale models. */
function figure(b, x, y, z, h, coat = C.board, facing = 0) { const k = h / 57; for (const d of [-2.6, 2.6]) tube(b.soft, [V(x + d * k, y, z), V(x + d * k * 0.9, y + 27 * k, z)], 2.5 * k, C.board, false); const dir = V(Math.cos(facing), 0, Math.sin(facing)); tube(b.soft, [V(x, y + 25 * k, z), V(x, y + 45 * k, z)], 5.6 * k, coat, false); ball(b.soft, V(x, y + 45 * k, z), 5.6 * k, coat, 3, [1, 0.6, 1]); ball(b.soft, V(x, y + 53 * k, z), 4.3 * k, C.board, 3, [1, 1.12, 1]); for (const d of [-1, 1]) { const from = V(x + d * 6 * k, y + 44 * k, z); tube(b.soft, [from, from.clone().add(V(d * 1.5, -11 * k, 0).addScaledVector(dir, 2 * k)), from.clone().add(V(0, -17 * k, 0).addScaledVector(dir, 11 * k))], 1.7 * k, coat); } }

/** The team, one figure each on a piece of cork, with the thing they use most. */
export function portrait(o, aspect) {
  const s = { ...SEASONS.mild, sun: [0.7, 0.6, 0.9], level: 1.05, sunPower: 700, exposure: 1.1 }, r = rng(5), b = Object.fromEntries(["board", "wood", "floor", "cork", "paint", "ink", "stone", "soft", "snow", "leaf", "metal", "glow"].map((k) => [k, new Builder()]));
  for (let i = 0; i < 3; i++) for (let k = 0, n = 40, R = 34 - i * 0.6; k < n; k++) { const [a, c] = [(k / n) * Math.PI * 2, ((k + 1) / n) * Math.PI * 2], [y0, y1] = [-9 + i * 3, -9 + i * 3 + 2.8], P = (t, y) => V(Math.cos(t) * R, y, Math.sin(t) * R), tone = (i === 1 ? C.dark : C.wood).map((x) => x * 0.95); b.cork.quad(P(c, y0), P(a, y0), P(a, y1), P(c, y1), [k * 0.05, 0], [k * 0.05 + 0.05, 0], [k * 0.05 + 0.05, 0.06], [k * 0.05, 0.06], tone); b.cork.tri(V(0, y1, 0), P(c, y1), P(a, y1), [0.5, 0.5], [0.5 + Math.cos(c) / 2, 0.5 + Math.sin(c) / 2], [0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2], tone); }
  const top = -0.2, cap = (x, z, col) => ball(b.paint, V(x, top + 55.2, z), 4.7, col, 3, [1, 0.8, 1]);
  if (o.who === "ines") { figure(b, -5, top, 0, 57, C.cool, 0.9); box(b.wood, 2, 14, 27 + top, 28 + top, 9, 18, C.pale); // A drawing of a house on a stand.
    turned(b.board, [15, 28, -10], [-0.12, -0.2, 0], 26, 32, 1.2, C.board); for (const [x0, y0, x1, y1] of [[-8, -10, 8, -10], [-8, -10, -8, 2], [8, -10, 8, 2], [-10, 1, 0, 10], [10, 1, 0, 10]]) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.12, -0.2, 0)).setPosition(15, 28, -10), A = V(x0, y0, 1).applyMatrix4(m), B = V(x1, y1, 1).applyMatrix4(m); tube(b.ink, [A, B], 0.5, C.warm); } for (const x of [6, 24]) tube(b.wood, [V(x, 14, -10), V(x + (x - 15) * 0.3, top, -14)], 0.9, C.wood); }
  if (o.who === "marcus") { figure(b, -4, top, 0, 57, C.warm, 0.8); cap(-4, 0, C.warm); box(b.paint, 8, 26, top, top + 9, 4, 13, C.warm); tube(b.metal, [V(12, top + 9, 8.5), V(12, top + 14, 8.5), V(22, top + 14, 8.5), V(22, top + 9, 8.5)], 0.7, C.ink); }
  if (o.who === "dot") { figure(b, -8, top, 2, 57, hex("#e0a93b"), 0.7); cap(-8, 2, C.board); for (const x of [10, 22]) tube(b.wood, [V(x, top, 4), V(x + 1, 62, -16)], 1.1, C.wood); for (let k = 1; k < 8; k++) tube(b.wood, [V(10.4 + k * 0.1, k * 7.6, 4 - k * 2.45), V(22.4 + k * 0.1, k * 7.6, 4 - k * 2.45)], 0.8, C.wood); tube(b.soft, [V(-28, top + 6.5, -12), V(-10, top + 6.5, -16)], 6.5, C.pink, false); }
  if (o.who === "sam") { figure(b, -2, top, -9, 57, hex("#5f8a5a"), 1.4); box(b.wood, -22, 22, 26, 28, 2, 18, C.wood); for (const x of [-21, 19]) for (const z of [3, 15]) box(b.wood, x, x + 2, top, 26, z, z + 2, C.wood); box(b.paint, 6, 16, 28, 31, 6, 14, C.warm); tube(b.paint, [V(5, 32.6, 10), V(17, 32.6, 10)], 1.5, C.warm); tube(b.paint, [V(-14, 28, 11), V(-14, 32, 11)], 2.2, C.cool, false); box(b.board, -9, 2, 28, 28.5, 7, 15, C.board); }
  return finish(new THREE.Scene(), b, s, { target: [4, 25, 0], fov: 10.8, yaw: 0.35, down: 0.2, far: 560, ...o }, aspect);
}
