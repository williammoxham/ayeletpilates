// Builds the female body "skin" as one smooth mesh: a signed-distance body
// (tapered capsules, ellipsoids and a profiled torso, smooth-blended) polygonised
// with marching cubes. Output: public/skin.bin (positions, normals, indices).
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';
import { writeFileSync } from 'node:fs';

const CELL = +(process.argv[2] || 0.0075);

const len = (x, y, z) => Math.hypot(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
function smin(a, b, k) { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }

// iq round cone between a and b
function roundCone(px, py, pz, a, b, r1, r2) {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2];
  const y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
function ellipsoid(px, py, pz, c, r) {
  const x = (px - c[0]) / r[0], y = (py - c[1]) / r[1], z = (pz - c[2]) / r[2];
  const k0 = len(x, y, z), k1 = len(x / r[0], y / r[1], z / r[2]);
  return k0 * (k0 - 1) / k1;
}

// Torso cross-section profile: y, half-width, half-depth, z-centre
const PROF = [
  [0.84, 0.150, 0.095, -0.010],
  [0.88, 0.172, 0.108, -0.012],
  [0.93, 0.178, 0.110, -0.010],
  [0.99, 0.163, 0.098, -0.006],
  [1.05, 0.137, 0.084, -0.004],
  [1.09, 0.127, 0.082, -0.004],
  [1.15, 0.134, 0.090, -0.006],
  [1.21, 0.146, 0.098, -0.010],
  [1.28, 0.152, 0.100, -0.014],
  [1.34, 0.156, 0.092, -0.020],
  [1.385, 0.150, 0.078, -0.022],
  [1.42, 0.095, 0.062, -0.018],
  [1.445, 0.052, 0.048, -0.012],
];
function prof(y) {
  if (y <= PROF[0][0]) return PROF[0];
  for (let i = 1; i < PROF.length; i++) if (y <= PROF[i][0]) {
    const a = PROF[i - 1], b = PROF[i], t = (y - a[0]) / (b[0] - a[0]);
    const s = t * t * (3 - 2 * t);
    return [y, mix(a[1], b[1], s), mix(a[2], b[2], s), mix(a[3], b[3], s)];
  }
  return PROF[PROF.length - 1];
}
function torso(px, py, pz) {
  const [, w, d, c] = prof(py);
  const n = 2.5, ax = Math.abs(px) / w, az = Math.abs(pz - c) / d;
  const r = Math.pow(Math.pow(ax, n) + Math.pow(az, n), 1 / n);
  let s = (r - 1) * Math.min(w, d);
  s = Math.max(s, 0.84 - py, py - 1.45);
  return s;
}

function side(px, py, pz) {
  // evaluated for x >= 0 (mirror)
  let d = 1e9;
  // shoulder cap + arm
  const delt = ellipsoid(px, py, pz, [0.168, 1.36, -0.012], [0.05, 0.06, 0.052]);
  const upper = roundCone(px, py, pz, [0.168, 1.355, -0.015], [0.232, 1.09, -0.03], 0.043, 0.032);
  const fore = roundCone(px, py, pz, [0.232, 1.09, -0.03], [0.282, 0.86, 0.012], 0.035, 0.022);
  const forem = ellipsoid(px, py, pz, [0.245, 1.03, -0.018], [0.032, 0.07, 0.03]);
  const hand = roundCone(px, py, pz, [0.285, 0.845, 0.014], [0.300, 0.75, 0.026], 0.024, 0.016);
  let arm = smin(upper, delt, 0.025);
  arm = smin(arm, fore, 0.018);
  arm = smin(arm, forem, 0.02);
  arm = smin(arm, hand, 0.012);
  // leg
  const thigh = roundCone(px, py, pz, [0.092, 0.86, 0.0], [0.086, 0.505, 0.012], 0.082, 0.048);
  const hipc = ellipsoid(px, py, pz, [0.118, 0.84, -0.005], [0.06, 0.1, 0.075]);
  const shin = roundCone(px, py, pz, [0.086, 0.49, 0.012], [0.084, 0.095, -0.008], 0.046, 0.026);
  const calf = ellipsoid(px, py, pz, [0.088, 0.36, -0.028], [0.043, 0.095, 0.047]);
  const knee = ellipsoid(px, py, pz, [0.087, 0.49, 0.022], [0.045, 0.05, 0.045]);
  const heel = roundCone(px, py, pz, [0.084, 0.07, -0.025], [0.084, 0.035, -0.04], 0.03, 0.028);
  const foot = roundCone(px, py, pz, [0.084, 0.035, -0.035], [0.096, 0.02, 0.145], 0.03, 0.019);
  let leg = smin(thigh, hipc, 0.04);
  leg = smin(leg, knee, 0.03);
  leg = smin(leg, shin, 0.03);
  leg = smin(leg, calf, 0.03);
  let ft = smin(heel, foot, 0.02);
  leg = smin(leg, ft, 0.025);
  leg = Math.max(leg, -py + 0.0);
  // breast and glute
  const breast = ellipsoid(px, py, pz, [0.068, 1.255, 0.066], [0.066, 0.06, 0.06]);
  const glute = ellipsoid(px, py, pz, [0.07, 0.905, -0.055], [0.083, 0.092, 0.07]);
  d = { arm, leg, breast, glute };
  return d;
}

function sdf(px, py, pz) {
  const ax = Math.abs(px);
  const s = side(ax, py, pz);
  let b = torso(px, py, pz);
  b = smin(b, s.breast, 0.03);
  b = smin(b, s.glute, 0.035);
  b = smin(b, s.leg, 0.035);
  b = smin(b, s.arm, 0.022);
  const neck = roundCone(px, py, pz, [0, 1.40, -0.016], [0, 1.505, -0.004], 0.05, 0.043);
  b = smin(b, neck, 0.03);
  const skull = ellipsoid(px, py, pz, [0, 1.57, 0.0], [0.071, 0.095, 0.09]);
  const jaw = ellipsoid(px, py, pz, [0, 1.507, 0.03], [0.052, 0.045, 0.055]);
  let head = smin(skull, jaw, 0.03);
  b = smin(b, head, 0.02);
  return b;
}

// grid
const MIN = [-0.36, -0.01, -0.2], MAX = [0.36, 1.7, 0.24];
const nx = Math.ceil((MAX[0] - MIN[0]) / CELL) + 1, ny = Math.ceil((MAX[1] - MIN[1]) / CELL) + 1, nz = Math.ceil((MAX[2] - MIN[2]) / CELL) + 1;
const F = new Float32Array(nx * ny * nz);
const I = (i, j, k) => i + nx * (j + ny * k);
for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
  F[I(i, j, k)] = sdf(MIN[0] + i * CELL, MIN[1] + j * CELL, MIN[2] + k * CELL);

const pos = [], idx = [], vmap = new Map();
const corner = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
function vert(i, j, k, e) {
  const [a, b] = edges[e];
  const ca = corner[a], cb = corner[b];
  const ia = I(i + ca[0], j + ca[1], k + ca[2]), ib = I(i + cb[0], j + cb[1], k + cb[2]);
  const key = ia < ib ? ia * 4e7 + ib : ib * 4e7 + ia;
  let v = vmap.get(key);
  if (v !== undefined) return v;
  const fa = F[ia], fb = F[ib], t = fa / (fa - fb);
  const x = MIN[0] + (i + mix(ca[0], cb[0], t)) * CELL, y = MIN[1] + (j + mix(ca[1], cb[1], t)) * CELL, z = MIN[2] + (k + mix(ca[2], cb[2], t)) * CELL;
  v = pos.length / 3; pos.push(x, y, z); vmap.set(key, v); return v;
}
for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
  let ci = 0;
  for (let c = 0; c < 8; c++) if (F[I(i + corner[c][0], j + corner[c][1], k + corner[c][2])] < 0) ci |= 1 << c;
  if (!edgeTable[ci]) continue;
  const base = ci * 16;
  for (let t = 0; triTable[base + t] !== -1; t += 3) {
    const a = vert(i, j, k, triTable[base + t]), b = vert(i, j, k, triTable[base + t + 1]), c = vert(i, j, k, triTable[base + t + 2]);
    idx.push(a, c, b);
  }
}
// normals from SDF gradient
const nrm = new Float32Array(pos.length), e = 0.002;
for (let v = 0; v < pos.length; v += 3) {
  const x = pos[v], y = pos[v + 1], z = pos[v + 2];
  const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e);
  const l = len(gx, gy, gz) || 1;
  nrm[v] = gx / l; nrm[v + 1] = gy / l; nrm[v + 2] = gz / l;
}
// pack compactly: header u32 nv, ni; positions u16 quantised to the grid box; normals i8; indices u16
const nv = pos.length / 3, ni = idx.length;
if (nv > 65535) throw new Error('too many vertices for u16 indices: ' + nv);
const Q = new Uint16Array(pos.length);
for (let v = 0; v < pos.length; v++) { const a = v % 3; Q[v] = Math.round(((pos[v] - MIN[a]) / (MAX[a] - MIN[a])) * 65535); }
const N = new Int8Array(nrm.length); for (let q = 0; q < nrm.length; q++) N[q] = Math.round(nrm[q] * 127);
const parts = [new Uint32Array([nv, ni]), Q, N];
let size = 8 + Q.byteLength + N.byteLength; const pad = (2 - (size % 2)) % 2; size += pad;
const out = Buffer.alloc(size + ni * 2);
let o = 0; for (const part of parts) { Buffer.from(part.buffer).copy(out, o); o += part.byteLength; } o += pad;
Buffer.from(new Uint16Array(idx).buffer).copy(out, o);
const box = JSON.stringify({ min: MIN, max: MAX });
writeFileSync(new URL('../src/skin-data.js', import.meta.url), `// generated by tools/skin.mjs\nexport const box = ${box};\nexport const data = "${out.toString('base64')}";\n`);
console.log({ nx, ny, nz, verts: nv, tris: ni / 3, bytes: out.length });
