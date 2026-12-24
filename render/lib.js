import * as THREE from "three";

// ---------- repeatable random numbers and tileable noise ----------
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function tileNoise(seed) { // value noise on a wrapped lattice
  const r = rng(seed), table = new Float32Array(65536); for (let i = 0; i < 65536; i++) table[i] = r();
  const at = (x, y, p) => table[((((x % p) + p) % p) + (((y % p) + p) % p) * 251) & 65535];
  return (x, y, p) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10); return lerp(lerp(at(xi, yi, p), at(xi + 1, yi, p), u), lerp(at(xi, yi + 1, p), at(xi + 1, yi + 1, p), u), v); };
}
export function fbm(seed, base, octaves, gain = 0.5, stretch = [1, 1]) { const n = tileNoise(seed); return (u, v) => { let s = 0, a = 1, t = 0, f = base; for (let i = 0; i < octaves; i++) { s += a * n(u * f * stretch[0], v * f * stretch[1], f * Math.max(1, 1)); t += a; a *= gain; f *= 2; } return s / t; }; }

// ---------- textures: a height field gives the normal map, a colour rule gives the rest ----------
export function maps(size, height, color, rough, strength, repeat = 1) {
  const h = new Float32Array(size * size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
  const c = new Uint8Array(size * size * 4), n = new Uint8Array(size * size * 4), r = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, k = i * 4, H = h[i];
    const dx = (h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)]) * strength, dy = (h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x]) * strength;
    const l = Math.hypot(dx, dy, 1); n[k] = (-dx / l * 0.5 + 0.5) * 255; n[k + 1] = (-dy / l * 0.5 + 0.5) * 255; n[k + 2] = (1 / l * 0.5 + 0.5) * 255; n[k + 3] = 255;
    const col = color(x / size, y / size, H); c[k] = clamp(col[0]) * 255; c[k + 1] = clamp(col[1]) * 255; c[k + 2] = clamp(col[2]) * 255; c[k + 3] = 255;
    const q = clamp(rough(x / size, y / size, H)) * 255; r[k] = 255; r[k + 1] = q; r[k + 2] = 255; r[k + 3] = 255;
  }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.repeat.set(repeat, repeat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: tex(c, true), normalMap: tex(n), roughnessMap: tex(r) };
}

// ---------- mesh builder ----------
export class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  tri(a, b, c, ua, ub, uc, col, normal) {
    const N = normal ?? new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (const [v, t] of [[a, ua], [b, ub], [c, uc]]) { this.p.push(v.x, v.y, v.z); this.n.push(N.x, N.y, N.z); this.u.push(t[0], t[1]); this.c.push(col[0], col[1], col[2]); }
  }
  quad(a, b, c, d, ua, ub, uc, ud, col) { this.tri(a, b, c, ua, ub, uc, col); this.tri(a, c, d, ua, uc, ud, col); }
  box(m, w, h, d, col, uvs = 1, off = [0, 0]) { // a box through a matrix, with even texture scale
    const V = (x, y, z) => new THREE.Vector3(x * w / 2, y * h / 2, z * d / 2).applyMatrix4(m);
    const f = (a, b, c, e, s, t) => this.quad(V(...a), V(...b), V(...c), V(...e), off, [off[0] + s * uvs, off[1]], [off[0] + s * uvs, off[1] + t * uvs], [off[0], off[1] + t * uvs], col);
    f([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], w, h); f([1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], w, h);
    f([1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], d, h); f([-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], d, h);
    f([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], w, d); f([-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], w, d);
  }
  /** Sweeps a 2D profile [[side, up], ...] along a line. */
  sweep(from, to, side, up, profile, col, uvs = 0.02, closed = false, ends = false) {
    const len = from.distanceTo(to), P = (o, [s, q]) => o.clone().addScaledVector(side, s).addScaledVector(up, q); let run = 0; const steps = Math.max(1, Math.round(len / 24));
    const count = closed ? profile.length : profile.length - 1;
    for (let i = 0; i < count; i++) { const A = profile[i], B = profile[(i + 1) % profile.length], w = Math.hypot(B[0] - A[0], B[1] - A[1]);
      for (let s = 0; s < steps; s++) { const f = from.clone().lerp(to, s / steps), t = from.clone().lerp(to, (s + 1) / steps); const l0 = len * s / steps * uvs, l1 = len * (s + 1) / steps * uvs;
        this.quad(P(f, A), P(t, A), P(t, B), P(f, B), [l0, run * uvs], [l1, run * uvs], [l1, (run + w) * uvs], [l0, (run + w) * uvs], col); }
      run += w; }
    if (ends) for (const [o, flip] of [[from, 1], [to, -1]]) for (let i = 1; i < profile.length - 1; i++) { const t = [P(o, profile[0]), P(o, profile[i]), P(o, profile[i + 1])]; if (flip < 0) t.reverse(); this.tri(...t, [0, 0], [0.1, 0], [0.1, 0.1], col); }
  }
  mesh(material) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); material.vertexColors = true; return new THREE.Mesh(g, material); }
}

/** Keeps the part of a polygon inside a convex, counter-clockwise outline. */
export function clip(poly, outline) {
  let out = poly;
  for (let i = 0; i < outline.length && out.length; i++) { const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % outline.length]; const inside = ([x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= -1e-6; const next = [];
    for (let j = 0; j < out.length; j++) { const P = out[j], Q = out[(j + 1) % out.length], p = inside(P), q = inside(Q); if (p) next.push(P); if (p !== q) { const d1 = (bx - ax) * (P[1] - ay) - (by - ay) * (P[0] - ax), d2 = (bx - ax) * (Q[1] - ay) - (by - ay) * (Q[0] - ax), t = d1 / (d1 - d2); next.push([lerp(P[0], Q[0], t), lerp(P[1], Q[1], t)]); } }
    out = next; }
  return out;
}

/** A roof plane: origin at the eave, u along it, v up the slope. Units are inches. */
export class Plane {
  constructor(origin, u, v) { this.o = origin; this.u = u.clone().normalize(); this.v = v.clone().normalize(); this.n = new THREE.Vector3().crossVectors(this.u, this.v).normalize(); }
  at(u, v, n = 0) { return this.o.clone().addScaledVector(this.u, u).addScaledVector(this.v, v).addScaledVector(this.n, n); }
}

/**
 * Lays courses of single pieces (slate, shingle, shake) on a plane, from the eave up.
 * Each piece is its own solid with an uneven tail, a chipped edge, its own tint and its own place in the texture.
 */
export function lay(b, plane, outline, o) {
  const r = rng(o.seed ?? 1); const us = outline.map((p) => p[0]), vs = outline.map((p) => p[1]); const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs); let before = [];
  let course = -1;
  for (let v = v0; v < v1; v += o.exposure) { course++; if (o.from !== undefined && course < o.from) { before = null; } if (o.to !== undefined && course >= o.to) break;
    // Joints keep away from the joints of the course below, as on a real roof.
    const joints = [u0 - r() * o.width[1]]; while (joints.at(-1) < u1) { let w = lerp(o.width[0], o.width[1], r()), x = joints.at(-1) + w; for (let k = 0; k < 8 && (before ?? []).some((q) => Math.abs(q - x) < o.lap); k++) { w = lerp(o.width[0], o.width[1], r()); x = joints.at(-1) + w; } joints.push(x); }
    before = joints; if (o.from !== undefined && course < o.from) continue;
    for (let i = 0; i < joints.length - 1; i++) {
      const g = o.gap / 2 * (0.5 + r()), a = joints[i] + g, c = joints[i + 1] - g; if (c < u0 || a > u1) { r(); continue; }
      const mid = (a + c) / 2, key = o.skip?.(mid - u0, v - v0, r()); if (key) continue;
      const drop = (r() - 0.5) * o.uneven * 2, steps = o.tail ?? 7, poly = []; const skew = (r() - 0.5) * o.uneven;
      for (let s = 0; s <= steps; s++) { const t = s / steps, corner = s === 0 || s === steps; poly.push([lerp(a, c, t) + (corner ? 0 : (r() - 0.5) * 0.3), v + drop + skew * (t - 0.5) + (r() - 0.5) * o.rag + (corner ? r() * o.rag * 1.6 : 0)]); }
      const topV = v + o.exposure * 1.12; poly.push([c, topV], [a, topV]);
      const shape = o.cut ? o.cut(clip(poly, outline)) : clip(poly, outline); if (shape.length < 3) continue;
      const thick = o.thick * (0.8 + r() * 0.5), lift = (r() ** 6) * (o.lift ?? 0.4), twist = (r() - 0.5) * 0.1; const col = o.tint(r, mid, v, course); const off = [r() * 7, r() * 7], turn = r() < 0.5 ? 1 : -1, sc = o.uvs;
      const H = ([pu, pv]) => thick * 1.05 * (1 - (pv - v) / (o.exposure * 1.12)) + 0.05 + lift * clamp(1 - (pv - v) / o.exposure) + twist * (pu - mid) / 10 * thick;
      const UV = o.swap ? ([pu, pv]) => [off[0] + pv * sc, off[1] + turn * pu * sc] : ([pu, pv]) => [off[0] + turn * pu * sc, off[1] + pv * sc]; const cu = shape.reduce((s, p) => s + p[0], 0) / shape.length, cv = shape.reduce((s, p) => s + p[1], 0) / shape.length;
      const bevel = o.bevel ?? 0.1; const inner = shape.map(([pu, pv]) => { const du = cu - pu, dv = cv - pv, d = Math.hypot(du, dv) || 1; const k = bevel * (0.5 + r() * 1.2); return [pu + du / d * k, pv + dv / d * k * (pv < cv ? 1 : 0)]; });
      const top = inner.map((p) => plane.at(p[0], p[1], H(p))), rim = shape.map((p) => plane.at(p[0], p[1], H(p) - bevel * 0.75)), low = shape.map((p) => plane.at(p[0], p[1], Math.max(0.0, H(p) - thick - 0.06)));
      const centre = plane.at(cu, cv, H([cu, cv])); const edge = col.map((x) => x * (o.edge ?? 1.15)), side = col.map((x) => x * 0.8);
      for (let k = 0; k < shape.length; k++) { const m = (k + 1) % shape.length; b.tri(centre, top[k], top[m], UV([cu, cv]), UV(inner[k]), UV(inner[m]), col); b.quad(rim[k], rim[m], top[m], top[k], UV(shape[k]), UV(shape[m]), UV(inner[m]), UV(inner[k]), edge); b.quad(low[k], low[m], rim[m], rim[k], [off[0], off[1]], [off[0] + 0.3, off[1]], [off[0] + 0.3, off[1] + 0.03], [off[0], off[1] + 0.03], side); }
    }
  }
}

export function mat(m, extra = {}) { return new THREE.MeshPhysicalMaterial({ map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, roughness: 1, metalness: 0, side: THREE.DoubleSide, normalScale: new THREE.Vector2(1, 1), ...extra }); }

// ---------- materials ----------
export const slateMaps = (size = 1024) => { const big = fbm(3, 4, 6, 0.55), layer = fbm(9, 3, 4), fine = fbm(5, 32, 4, 0.6), pits = fbm(21, 24, 3); // Split stone: thin steps, not bumps.
  const h = (u, v) => { const a = big(u, v) * 7, step = Math.floor(a), f = a - step; return (step + smooth(0.0, 0.14, f)) / 7 * 0.55 + layer(u, v) * 0.35 + fine(u, v) * 0.1; };
  return maps(size, h, (u, v, H) => { const k = 0.72 + (H - 0.5) * 0.35 + (fine(u, v) - 0.5) * 0.24 + (pits(u, v) > 0.7 ? -0.06 : 0); return [k * 0.985, k, k * 1.02]; }, (u, v, H) => 0.52 + (fine(u, v) - 0.5) * 0.35 + (0.5 - H) * 0.2, 16); };
export const copperMaps = (size = 1024, age = 0.35) => { const blot = fbm(31, 5, 6, 0.6), run = fbm(33, 9, 4, 0.55), fine = fbm(35, 48, 3);
  return maps(size, (u, v) => blot(u, v) * 0.3 + fine(u, v) * 0.03, (u, v) => { const t = clamp(age + (blot(u, v) - 0.5) * 0.9 + (run(u, v) - 0.5) * 0.7), m = fine(u, v) * 0.1 - 0.05; const fresh = [0.93, 0.56, 0.4], brown = [0.42, 0.235, 0.165]; return fresh.map((x, i) => lerp(x, brown[i], t) + m); }, (u, v) => 0.3 + (blot(u, v) - 0.3) * 0.5 + fine(u, v) * 0.1, 3); };
export const woodMaps = (size = 1024, tone = [0.62, 0.47, 0.33], grey = 0) => { const warp = fbm(41, 2, 3), grain = fbm(43, 6, 5, 0.6), fine = fbm(45, 64, 2); const ring = (u, v) => { const x = v * 46 + warp(u, v) * 2.2; return 0.5 + 0.5 * Math.sin(x * 2 * Math.PI / 2 + grain(u * 0.2 % 1, v) * 3); };
  return maps(size, (u, v) => ring(u, v) * 0.35 + fine(u * 0.1, v) * 0.3, (u, v) => { const k = 0.8 + ring(u, v) * 0.22 + (fine(u, v) - 0.5) * 0.12 + (warp(u, v) - 0.5) * 0.3; const g = [0.56, 0.54, 0.51]; return tone.map((x, i) => lerp(x, g[i], grey) * k); }, () => 0.78, 5); };
export const grainMaps = (size = 1024, contrast = 0.6) => { const r = rng(77), d = new Float32Array(size * size), t = new Float32Array(size * size); for (let i = 0; i < d.length; i++) { d[i] = r(); t[i] = r(); } const cell = 2.6, blot = fbm(55, 3, 4); // Loose mineral granules.
  const near = (u, v) => { const x = u * size / cell, y = v * size / cell, xi = Math.floor(x), yi = Math.floor(y), N = Math.floor(size / cell); let best = 9, id = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const cx = (xi + a + N) % N, cy = (yi + b + N) % N, k = cy * size + cx, dx = xi + a + d[k] - x, dy = yi + b + t[k] - y, q = dx * dx + dy * dy; if (q < best) { best = q; id = k; } } return [Math.sqrt(best), d[(id * 7 + 13) % d.length]]; };
  return maps(size, (u, v) => (1 - near(u, v)[0]) * 0.5, (u, v) => { const [q, id] = near(u, v), k = 0.62 + (id - 0.5) * contrast - q * 0.18 + (blot(u, v) - 0.5) * 0.12; return [k, k, k]; }, () => 0.94, 3.2); };
export const paintMaps = (size = 256, contrast = 0.05, bump = 0.25, base = 0.95, weave = 0) => { const a = fbm(91, 5, 4), f = fbm(92, 64, 2); return maps(size, (u, v) => a(u, v) * 0.2 + f(u, v) * 0.2 + (weave ? 0.12 * (Math.sin(u * size * Math.PI / 2) * Math.sin(v * size * Math.PI / 2)) : 0), (u, v) => { const k = base + (a(u, v) - 0.5) * contrast * 2 + (f(u, v) - 0.5) * contrast; return [k, k, k]; }, () => 0.7, 4 * bump); };
export const plainMaps = (size = 512, bump = 1, seed = 61) => { const a = fbm(seed, 6, 5), f = fbm(seed + 1, 64, 2); return maps(size, (u, v) => a(u, v) * 0.4 + f(u, v) * 0.15, (u, v) => { const k = 0.86 + (a(u, v) - 0.5) * 0.3 + (f(u, v) - 0.5) * 0.14; return [k, k, k]; }, () => 0.9, 4 * bump); };

// ---------- light: a soft sky with one sun ----------
export function sky({ sun, sunSize = 0.03, sunPower = 260, zenith = [0.62, 0.74, 0.95], horizon = [1, 0.97, 0.92], ground = [0.3, 0.28, 0.26], level = 1, sunColor = [1, 0.86, 0.68] }) {
  const w = 1024, h = 512, d = new Float32Array(w * h * 4), s = sun.clone().normalize();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const phi = (x + 0.5) / w * 2 * Math.PI - Math.PI, th = (0.5 - (y + 0.5) / h) * Math.PI; const dir = [Math.cos(th) * Math.cos(phi), Math.sin(th), Math.cos(th) * Math.sin(phi)]; const up = dir[1], a = Math.acos(clamp(dir[0] * s.x + dir[1] * s.y + dir[2] * s.z, -1, 1)); const glow = Math.exp(-a * 3.2) * 1.6 + Math.exp(-a * 14) * 6, k = (y * w + x) * 4;
    for (let i = 0; i < 3; i++) { let c = up > 0 ? lerp(horizon[i], zenith[i], Math.pow(up, 0.55)) : lerp(horizon[i] * 0.55, ground[i], clamp(-up * 6)); c = c * level + (up > -0.02 ? glow * sunColor[i] * 0.35 : 0) + (a < sunSize ? sunPower * sunColor[i] : 0); d[k + i] = c; } d[k + 3] = 1; }
  // Rows run from the top of the sky down, while the texture starts at the bottom.
  const f = new Float32Array(d.length); for (let y = 0; y < h; y++) f.set(d.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  const t = new THREE.DataTexture(f, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}
export { THREE, lerp };
