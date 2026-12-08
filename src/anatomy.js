// Procedural female anatomy: bones, muscles (as fibre bundles) and connective
// tissue, built from landmarks in metres (y up, figure faces +z, +x = her left).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mir = (v) => V(-v.x, v.y, v.z);
const lerpV = (a, b, t) => a.clone().lerp(b, t);

// ---- body axes, used to decide which way is "outward" for a fibre --------
const AX = [];
const axis = (a, b, both = true) => { AX.push([a, b]); if (both) AX.push([mir(a), mir(b)]); };
axis(V(0, 0.84, -0.005), V(0, 1.44, -0.01), false);
axis(V(0, 1.44, -0.01), V(0, 1.6, 0), false);
axis(V(0.09, 0.9, 0.0), V(0.087, 0.49, 0.012));
axis(V(0.087, 0.49, 0.012), V(0.085, 0.08, -0.01));
axis(V(0.165, 1.37, -0.015), V(0.232, 1.09, -0.03));
axis(V(0.232, 1.09, -0.03), V(0.284, 0.85, 0.012));
const _ab = new THREE.Vector3(), _ap = new THREE.Vector3();
function outward(p) {
  let best = 1e9, bc = null;
  for (const [a, b] of AX) {
    _ab.subVectors(b, a); _ap.subVectors(p, a);
    const t = THREE.MathUtils.clamp(_ap.dot(_ab) / _ab.lengthSq(), 0, 1);
    const c = a.clone().addScaledVector(_ab, t), d = c.distanceToSquared(p);
    if (d < best) { best = d; bc = c; }
  }
  const o = p.clone().sub(bc);
  return o.lengthSq() < 1e-8 ? V(0, 0, 1) : o.normalize();
}

// Torso profile for wrapping bands (y, half width, half depth, z centre)
const PROF = [[0.84, .15, .095, -.01], [0.88, .172, .108, -.012], [0.93, .178, .11, -.01], [0.99, .163, .098, -.006], [1.05, .137, .084, -.004], [1.09, .127, .082, -.004], [1.15, .134, .09, -.006], [1.21, .146, .098, -.01], [1.28, .152, .1, -.014], [1.34, .156, .092, -.02]];
function prof(y) {
  for (let i = 1; i < PROF.length; i++) if (y <= PROF[i][0]) {
    const a = PROF[i - 1], b = PROF[i], t = (y - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
  }
  const l = PROF[PROF.length - 1]; return [l[1], l[2], l[3]];
}
// point on torso wall: ang 0 = front centre, +PI/2 = her left side, PI = back
function wall(y, ang, inset = 0.86) {
  const [w, d, c] = prof(y);
  return V(Math.sin(ang) * w * inset, y, c + Math.cos(ang) * d * inset);
}

// ---- tube / spindle geometry ---------------------------------------------
function tube(points, o = {}) {
  const { r0 = 0.004, r1 = 0.004, rm = 0.01, flat = 0.6, seg = 22, rad = 10, out = null, pow = 0.8, cap = true } = o;
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, P = curve.getPointAt(t), T = curve.getTangentAt(t);
    const on = out ? (out.isVector3 ? out.clone() : out(P)) : outward(P);
    const N = on.sub(T.clone().multiplyScalar(on.dot(T))).normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize();
    const base = r0 + (r1 - r0) * t;
    let r = base + Math.max(0, rm - base) * Math.pow(Math.sin(Math.PI * t), pow);
    if (cap && (i === 0 || i === seg)) r *= 0.35;
    for (let j = 0; j <= rad; j++) {
      const a = (j / rad) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      pos.push(P.x + B.x * ca * r + N.x * sa * r * flat, P.y + B.y * ca * r + N.y * sa * r * flat, P.z + B.z * ca * r + N.z * sa * r * flat);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
    const a = i * (rad + 1) + j, b = a + rad + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// a fan of fibres from an origin line to an insertion line
function fan(origins, inserts, n, o = {}) {
  const oc = origins.length > 2 ? new THREE.CatmullRomCurve3(origins) : null;
  const ic = inserts.length > 2 ? new THREE.CatmullRomCurve3(inserts) : null;
  const at = (arr, c, s) => c ? c.getPointAt(s) : lerpV(arr[0], arr[arr.length - 1], s);
  const gs = [];
  for (let i = 0; i < n; i++) {
    const s = n === 1 ? 0.5 : i / (n - 1);
    const a = at(origins, oc, s), b = at(inserts, ic, s);
    const pts = [a];
    const via = o.via ? o.via(s, a, b) : null;
    if (via) pts.push(...via);
    else { const m = lerpV(a, b, 0.5); pts.push(m.add(outward(m).multiplyScalar(o.bulge ?? 0.01))); }
    pts.push(b);
    gs.push(tube(pts, { rm: o.r ?? 0.008, r0: o.r0 ?? 0.003, r1: o.r1 ?? 0.003, flat: o.flat ?? 0.6, seg: o.seg ?? 20, rad: o.rad ?? 8, out: o.out, pow: o.pow ?? 0.8 }));
  }
  return gs;
}
const mirrorGeo = (g) => {
  const m = g.clone(); m.scale(-1, 1, 1); // scale() also mirrors the normals
  if (m.index) { const ix = m.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
  else {
    for (const name of ['position', 'normal']) { const at = m.attributes[name]; if (!at) continue; const a = at.array;
      for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + k]; a[i + k] = a[i + 3 + k]; a[i + 3 + k] = t; } }
  }
  return m;
};

// ---- registry -------------------------------------------------------------
// part: { id, layer: 'bone'|'superficial'|'deep'|'ligament', geos: [] }
const parts = {};
function add(id, layer, geos, both = true) {
  const key = id + ':' + layer;
  const p = parts[key] || (parts[key] = { id, layer, geos: [] });
  for (const g of geos) { p.geos.push(g); if (both) p.geos.push(mirrorGeo(g)); }
}

// ================= SKELETON ================================================
function buildSkeleton() {
  // skull + jaw
  const skull = new THREE.SphereGeometry(1, 32, 24); skull.scale(0.064, 0.082, 0.085); skull.translate(0, 1.582, -0.004);
  const face = new THREE.SphereGeometry(1, 24, 18); face.scale(0.05, 0.05, 0.05); face.translate(0, 1.535, 0.03);
  const jaw = tube([V(-0.048, 1.53, -0.005), V(-0.04, 1.49, 0.03), V(0, 1.475, 0.062), V(0.04, 1.49, 0.03), V(0.048, 1.53, -0.005)], { r0: 0.008, r1: 0.008, rm: 0.009, flat: 1, cap: false, seg: 30, out: V(0, -1, 0) });
  add('skull', 'bone', [skull, face, jaw], false);
  // spine: S-curve of vertebrae
  const sp = new THREE.CatmullRomCurve3([V(0, 0.985, -0.068), V(0, 1.06, -0.045), V(0, 1.13, -0.052), V(0, 1.2, -0.07), V(0, 1.29, -0.09), V(0, 1.37, -0.082), V(0, 1.42, -0.064), V(0, 1.465, -0.045), V(0, 1.505, -0.03)]);
  const vg = [];
  for (let i = 0; i < 24; i++) {
    const t = i / 23, p = sp.getPointAt(t), tg = sp.getTangentAt(t);
    const sz = i < 5 ? 0.019 : i < 17 ? 0.015 : 0.011; // lumbar, thoracic, cervical
    const body = new THREE.CylinderGeometry(sz, sz * 1.05, 0.011 + sz * 0.25, 16);
    const spinous = new THREE.ConeGeometry(sz * 0.35, sz * 1.5, 8); spinous.rotateX(-Math.PI / 2 - 0.5); spinous.translate(0, -0.004, -sz * 1.3);
    const trans = new THREE.CylinderGeometry(0.0035, 0.0035, sz * 3.2, 6); trans.rotateZ(Math.PI / 2); trans.translate(0, 0, -sz * 0.7);
    const v = mergeGeometries([body.toNonIndexed(), spinous.toNonIndexed(), trans.toNonIndexed()]);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), tg);
    v.applyQuaternion(q); v.translate(p.x, p.y, p.z); vg.push(v);
  }
  // sacrum + coccyx
  vg.push(tube([V(0, 0.99, -0.07), V(0, 0.94, -0.085), V(0, 0.9, -0.075), V(0, 0.875, -0.055)], { r0: 0.032, r1: 0.006, rm: 0.03, flat: 0.45, out: V(0, 0, -1), pow: 0.5 }));
  add('spine', 'bone', vg, false);
  // ribs
  const rg = [];
  for (let i = 0; i < 12; i++) {
    const yb = 1.375 - i * 0.0185, depth = 0.05 + Math.sin(Math.min(1, i / 6) * Math.PI / 2) * 0.05;
    const wid = 0.06 + Math.sin(Math.min(1, (i + 1) / 8) * Math.PI / 2) * 0.075 - (i > 8 ? (i - 8) * 0.006 : 0);
    const drop = 0.03 + i * 0.006, end = i < 7 ? 0.86 : i < 10 ? 0.72 : 0.45;
    const zb = sp.getPointAt(0.55 + (0.33 * (11 - i)) / 11).z;
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const f = (k / 8) * end * Math.PI;
      pts.push(V(Math.sin(f) * wid + 0.012, yb - drop * (1 - Math.cos(f)) / 2, zb + 0.01 + (1 - Math.cos(f)) / 2 * (depth + 0.07)));
    }
    rg.push(tube(pts, { r0: 0.004, r1: 0.004, rm: 0.0055, flat: 0.55, out: V(0, 1, 0), seg: 26, rad: 6, cap: false }));
    if (i < 10) { // costal cartilage to sternum
      const e = pts[pts.length - 1], s = V(0.012, 1.37 - Math.min(i, 6) * 0.026, 0.085 + Math.min(i, 6) * 0.003);
      rg.push(tube([e, lerpV(e, s, 0.5).add(V(0, i > 6 ? 0.025 : 0, 0.004)), s], { r0: 0.003, r1: 0.003, rm: 0.004, flat: 0.6, rad: 6, cap: false, out: V(0, 1, 0) }));
    }
  }
  const stern = tube([V(0, 1.38, 0.074), V(0, 1.3, 0.088), V(0, 1.22, 0.096), V(0, 1.2, 0.098)], { r0: 0.016, r1: 0.006, rm: 0.014, flat: 0.35, out: V(0, 0, 1), pow: 0.3 });
  add('ribs', 'bone', rg); add('ribs', 'bone', [stern], false);
  // shoulder girdle: clavicle + scapula
  const clav = tube([V(0.02, 1.382, 0.072), V(0.07, 1.39, 0.062), V(0.12, 1.402, 0.03), V(0.165, 1.408, -0.002)], { r0: 0.006, r1: 0.006, rm: 0.007, flat: 0.8, out: V(0, 1, 0), cap: false });
  const scap = new THREE.BufferGeometry();
  const sv = [V(0.09, 1.385, -0.097), V(0.1, 1.235, -0.1), V(0.158, 1.365, -0.03), V(0.125, 1.31, -0.09)];
  scap.setFromPoints([sv[0], sv[3], sv[2], sv[3], sv[1], sv[2], sv[0], sv[1], sv[3]]); scap.computeVertexNormals();
  const scapB = scap.clone(); const ix = scapB.attributes.position.array; for (let i = 0; i < ix.length; i += 9) for (let k = 0; k < 3; k++) { const t = ix[i + k]; ix[i + k] = ix[i + 6 + k]; ix[i + 6 + k] = t; } scapB.computeVertexNormals();
  const spineS = tube([V(0.09, 1.36, -0.105), V(0.13, 1.375, -0.085), V(0.165, 1.4, -0.02)], { r0: 0.004, r1: 0.006, rm: 0.007, flat: 0.5, out: V(0, 0, -1), cap: false });
  const border = tube([sv[0], V(0.087, 1.31, -0.105), sv[1], V(0.13, 1.3, -0.08), sv[2]], { r0: 0.004, r1: 0.004, rm: 0.004, flat: 1, cap: false, rad: 6 });
  add('shoulder', 'bone', [clav, scap, scapB, spineS, border]);
  // arm bones
  const hum = tube([V(0.168, 1.37, -0.015), V(0.2, 1.23, -0.024), V(0.232, 1.095, -0.032)], { r0: 0.022, r1: 0.02, rm: 0.009, flat: 1, pow: 0.25, cap: true });
  const rad_ = tube([V(0.245, 1.085, -0.025), V(0.27, 0.97, -0.004), V(0.29, 0.862, 0.016)], { r0: 0.008, r1: 0.014, rm: 0.006, flat: 1, pow: 0.3 });
  const uln = tube([V(0.222, 1.09, -0.045), V(0.25, 0.97, -0.02), V(0.273, 0.858, 0.004)], { r0: 0.012, r1: 0.006, rm: 0.006, flat: 1, pow: 0.3 });
  const hand = [];
  for (let f = 0; f < 5; f++) {
    const s = (f - 2) * 0.011, base = V(0.283 + s * 0.4, 0.84, 0.015 + s * 0.8);
    const tip = f === 0 ? V(0.268, 0.79, 0.05) : V(0.292 + s * 0.5, 0.735 + Math.abs(f - 2.4) * 0.008, 0.024 + s * 1.2);
    hand.push(tube([base, lerpV(base, tip, 0.5), tip], { r0: 0.004, r1: 0.0025, rm: 0.0045, flat: 1, rad: 6, seg: 10 }));
  }
  add('arm', 'bone', [hum, rad_, uln, ...hand]);
  // pelvis: iliac wing sheet + rami
  const crest = new THREE.CatmullRomCurve3([V(0.03, 1.0, -0.07), V(0.09, 1.035, -0.055), V(0.135, 1.028, 0.005), V(0.115, 0.99, 0.068)]);
  const low = new THREE.CatmullRomCurve3([V(0.028, 0.95, -0.065), V(0.055, 0.925, -0.035), V(0.075, 0.915, 0.0), V(0.085, 0.925, 0.04)]);
  const wing = [], N1 = 24, N2 = 6;
  for (let i = 0; i <= N1; i++) for (let j = 0; j <= N2; j++) { const a = crest.getPointAt(i / N1), b = low.getPointAt(i / N1); const p = lerpV(a, b, j / N2); p.x -= Math.sin((j / N2) * Math.PI) * 0.012; wing.push(p); }
  const wg = new THREE.BufferGeometry().setFromPoints(wing); const wi = [];
  for (let i = 0; i < N1; i++) for (let j = 0; j < N2; j++) { const a = i * (N2 + 1) + j, b = a + N2 + 1; wi.push(a, b, a + 1, b, b + 1, a + 1); }
  wg.setIndex(wi); wg.computeVertexNormals();
  const wgB = wg.clone(); const wix = wgB.index.array; for (let i = 0; i < wix.length; i += 3) { const t = wix[i]; wix[i] = wix[i + 1]; wix[i + 1] = t; } wgB.computeVertexNormals();
  const rimg = tube(crest.getPoints(10), { r0: 0.006, r1: 0.006, rm: 0.007, flat: 1, cap: false, rad: 6 });
  const ramus = tube([V(0.085, 0.915, 0.045), V(0.05, 0.9, 0.068), V(0.012, 0.888, 0.07)], { r0: 0.009, r1: 0.008, rm: 0.007, flat: 1 });
  const isch = tube([V(0.085, 0.905, 0.02), V(0.07, 0.86, -0.02), V(0.055, 0.85, -0.035), V(0.035, 0.86, 0.02), V(0.015, 0.875, 0.06)], { r0: 0.01, r1: 0.006, rm: 0.011, flat: 1 });
  const acet = new THREE.TorusGeometry(0.022, 0.006, 8, 20); acet.rotateY(Math.PI / 2.4); acet.translate(0.087, 0.905, 0.022);
  add('pelvis', 'bone', [wg, wgB, rimg, ramus, isch, acet]);
  // leg bones
  const fhead = new THREE.SphereGeometry(0.021, 20, 14); fhead.translate(0.088, 0.905, 0.022);
  const fneck = tube([V(0.088, 0.905, 0.022), V(0.125, 0.885, 0.004)], { r0: 0.014, r1: 0.016, rm: 0.012, flat: 1, cap: false });
  const fem = tube([V(0.128, 0.895, 0.002), V(0.11, 0.7, 0.015), V(0.087, 0.505, 0.012)], { r0: 0.02, r1: 0.03, rm: 0.012, flat: 1, pow: 0.3 });
  const pat = new THREE.SphereGeometry(1, 16, 12); pat.scale(0.02, 0.024, 0.009); pat.translate(0.087, 0.5, 0.05);
  const tib = tube([V(0.087, 0.48, 0.012), V(0.086, 0.28, 0.006), V(0.083, 0.08, -0.004)], { r0: 0.028, r1: 0.018, rm: 0.012, flat: 1, pow: 0.3 });
  const fib = tube([V(0.117, 0.465, -0.012), V(0.114, 0.27, -0.012), V(0.11, 0.075, -0.012)], { r0: 0.008, r1: 0.009, rm: 0.005, flat: 1, pow: 0.3 });
  const calc = tube([V(0.084, 0.05, -0.055), V(0.084, 0.04, -0.02), V(0.084, 0.05, 0.01)], { r0: 0.018, r1: 0.016, rm: 0.018, flat: 1 });
  const feet = [];
  for (let f = 0; f < 5; f++) { const s = f * 0.01; feet.push(tube([V(0.072 + s * 0.6, 0.05 - f * 0.003, 0.02), V(0.065 + s * 1.1, 0.03, 0.08), V(0.06 + s * 1.5, 0.012, 0.14 - f * 0.008)], { r0: 0.006, r1: 0.004, rm: 0.004, flat: 1, rad: 6, seg: 12 })); }
  add('leg', 'bone', [fhead, fneck, fem, pat, tib, fib, calc, ...feet]);
}

// ================= MUSCLES =================================================
function buildMuscles() {
  // --- core ---
  const ra = [];
  const levels = [[0.885, 0.018, 0.07], [0.985, 0.03, 0.088], [1.06, 0.038, 0.083], [1.135, 0.043, 0.09], [1.215, 0.048, 0.097]];
  for (let i = 0; i < 4; i++) {
    const a = levels[i], b = levels[i + 1];
    ra.push(tube([V(a[1], a[0] + 0.004, a[2]), V((a[1] + b[1]) / 2, (a[0] + b[0]) / 2, (a[2] + b[2]) / 2 + 0.006), V(b[1], b[0] - 0.004, b[2])], { r0: i === 0 ? 0.008 : 0.019, r1: 0.022, rm: 0.025, flat: 0.42, out: V(0, 0, 1), pow: 0.5, cap: true }));
  }
  add('rectus', 'superficial', ra);
  add('obliques', 'superficial', fan([V(0.125, 1.27, 0.06), V(0.145, 1.18, 0.01), V(0.14, 1.11, -0.035)], [V(0.06, 1.17, 0.092), V(0.058, 1.03, 0.087), V(0.12, 0.99, 0.045)], 10, { r: 0.0085, bulge: 0.006, flat: 0.5 }));
  add('obliques', 'deep', fan([V(0.14, 1.015, -0.03), V(0.128, 1.0, 0.03), V(0.11, 0.985, 0.06)], [V(0.12, 1.17, 0.03), V(0.07, 1.1, 0.076), V(0.05, 1.01, 0.08)], 7, { r: 0.007, bulge: 0.002, flat: 0.5 }));
  const tva = [];
  for (let i = 0; i < 17; i++) {
    const y = 0.93 + i * 0.0155, pts = [];
    for (let k = 0; k <= 6; k++) pts.push(wall(y, 0.08 + (k / 6) * 2.3, 0.84));
    tva.push(tube(pts, { r0: 0.005, r1: 0.007, rm: 0.0095, flat: 0.3, rad: 8, seg: 26, pow: 0.4 }));
  }
  add('tva', 'deep', tva);
  // diaphragm: radial umbrella under the ribs
  const dia = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2, rimY = 1.17 - (1 - Math.cos(a)) * 0.03;
    const rim = wall(rimY, a, 0.82), top = V(Math.sin(a) * 0.02, 1.265, -0.01 + Math.cos(a) * 0.02);
    dia.push(tube([top, lerpV(top, rim, 0.45).add(V(0, 0.022, 0)), rim], { r0: 0.003, r1: 0.003, rm: 0.009, flat: 0.3, out: V(0, 1, 0), rad: 6, seg: 14 }));
  }
  add('diaphragm', 'deep', dia, false);
  const pf = [];
  for (let i = 0; i < 9; i++) { const s = (i / 8) * 2 - 1; pf.push(tube([V(s * 0.012, 0.886, 0.06), V(s * 0.045, 0.857, 0.002), V(s * 0.016, 0.88, -0.055)], { r0: 0.003, r1: 0.003, rm: 0.006, flat: 0.4, out: V(0, -1, 0), rad: 6, seg: 14 })); }
  add('pelvicfloor', 'deep', pf, false);
  // spine stabilisers
  const back = (y, x, inset = 0.0) => { const [w, d, c] = prof(Math.min(y, 1.34)); return V(x, y, c - d + 0.018 + inset); };
  const er = [];
  for (const [x0, x1, top] of [[0.018, 0.02, 1.4], [0.035, 0.045, 1.34], [0.05, 0.07, 1.28]]) {
    const pts = []; for (let k = 0; k <= 6; k++) { const y = 0.95 + (k / 6) * (top - 0.95); pts.push(back(y, x0 + (x1 - x0) * (k / 6), 0.004)); }
    er.push(tube(pts, { r0: 0.005, r1: 0.004, rm: 0.012, flat: 0.55, out: V(0, 0, -1), seg: 30, pow: 0.4 }));
  }
  const mf = []; for (let i = 0; i < 14; i++) { const y = 0.96 + i * 0.03; mf.push(tube([back(y, 0.022, 0.012), back(y + 0.045, 0.01, 0.012)], { r0: 0.003, r1: 0.003, rm: 0.005, flat: 0.6, out: V(0, 0, -1), rad: 6, seg: 8 })); }
  add('spinal', 'deep', [...er, ...mf]);
  // --- hips ---
  add('glutes', 'superficial', fan([V(0.03, 1.0, -0.085), V(0.018, 0.93, -0.094), V(0.03, 0.875, -0.075)], [V(0.145, 0.905, -0.025), V(0.135, 0.82, -0.012)], 11, { r: 0.012, bulge: 0.03, flat: 0.55 }));
  add('glutes', 'deep', fan([V(0.06, 1.02, -0.07), V(0.135, 1.035, -0.015), V(0.125, 1.0, 0.04)], [V(0.13, 0.9, -0.01), V(0.135, 0.895, 0.01)], 8, { r: 0.009, bulge: 0.008, flat: 0.5 }));
  add('hipflexors', 'deep', [
    ...fan([V(0.02, 1.15, -0.035), V(0.025, 1.02, -0.045)], [V(0.093, 0.84, 0.008), V(0.096, 0.835, 0.0)], 4, { r: 0.009, via: (s, a, b) => [V(0.055, 0.97, 0.0), V(0.075, 0.91, 0.05)], flat: 0.8 }),
    ...fan([V(0.12, 1.01, 0.0), V(0.06, 0.985, -0.04)], [V(0.093, 0.84, 0.005), V(0.096, 0.835, -0.002)], 5, { r: 0.007, via: (s, a, b) => [lerpV(a, V(0.085, 0.92, 0.052), 0.6)], flat: 0.5 }),
  ]);
  // --- legs ---
  add('quads', 'superficial', [
    tube([V(0.1, 0.94, 0.058), V(0.108, 0.74, 0.088), V(0.088, 0.53, 0.07)], { rm: 0.022, r0: 0.005, r1: 0.008, flat: 0.6, pow: 0.7 }),
    ...fan([V(0.135, 0.87, 0.01), V(0.13, 0.86, -0.02)], [V(0.105, 0.525, 0.055), V(0.11, 0.53, 0.03)], 4, { r: 0.017, bulge: 0.03, flat: 0.6 }),
    ...fan([V(0.085, 0.79, 0.03), V(0.082, 0.75, 0.01)], [V(0.072, 0.53, 0.052), V(0.068, 0.54, 0.035)], 3, { r: 0.016, via: (s, a, b) => [V(0.06, 0.6, 0.05)], flat: 0.7, pow: 1.3 }),
  ]);
  add('hamstrings', 'superficial', [
    ...fan([V(0.06, 0.85, -0.042), V(0.068, 0.85, -0.038)], [V(0.117, 0.47, -0.022), V(0.112, 0.48, -0.028)], 3, { r: 0.015, bulge: 0.035, flat: 0.7 }),
    ...fan([V(0.056, 0.85, -0.04), V(0.06, 0.848, -0.036)], [V(0.06, 0.465, -0.012), V(0.066, 0.47, -0.02)], 3, { r: 0.016, bulge: 0.036, flat: 0.7 }),
  ]);
  add('adductors', 'superficial', fan([V(0.015, 0.885, 0.055), V(0.035, 0.865, 0.03), V(0.055, 0.852, -0.025)], [V(0.098, 0.83, 0.0), V(0.085, 0.7, 0.0), V(0.075, 0.53, 0.005)], 9, { r: 0.011, bulge: 0.012, flat: 0.6 }));
  add('lowerleg', 'superficial', [
    ...fan([V(0.07, 0.5, -0.025), V(0.075, 0.49, -0.035)], [V(0.084, 0.21, -0.045), V(0.086, 0.2, -0.047)], 3, { r: 0.016, bulge: 0.035, flat: 0.75, pow: 1.4 }),
    ...fan([V(0.103, 0.5, -0.03), V(0.1, 0.49, -0.035)], [V(0.088, 0.21, -0.045), V(0.09, 0.2, -0.047)], 3, { r: 0.014, bulge: 0.03, flat: 0.75, pow: 1.4 }),
    tube([V(0.104, 0.45, 0.028), V(0.1, 0.3, 0.038), V(0.083, 0.1, 0.035), V(0.066, 0.035, 0.06)], { rm: 0.012, r0: 0.006, r1: 0.003, flat: 0.6, pow: 0.7 }),
  ]);
  add('lowerleg', 'deep', fan([V(0.078, 0.43, -0.02), V(0.114, 0.43, -0.024)], [V(0.084, 0.2, -0.04), V(0.088, 0.2, -0.04)], 5, { r: 0.011, bulge: 0.012, flat: 0.6 }));
  // --- back + shoulders ---
  add('lats', 'superficial', fan([V(0.0, 1.27, -0.105), V(0.0, 1.12, -0.085), V(0.03, 1.0, -0.08), V(0.125, 1.02, -0.035)], [V(0.158, 1.315, -0.002), V(0.162, 1.3, -0.012)], 13, { r: 0.009, flat: 0.45, via: (s, a, b) => { const m = lerpV(a, b, 0.55); m.add(outward(m).multiplyScalar(0.012)); return [m]; } }));
  add('traps', 'superficial', fan([V(0.0, 1.53, -0.065), V(0.0, 1.43, -0.068), V(0.0, 1.32, -0.105), V(0.0, 1.19, -0.08)], [V(0.12, 1.408, 0.012), V(0.162, 1.408, -0.018), V(0.11, 1.37, -0.103), V(0.09, 1.355, -0.105)], 13, { r: 0.009, bulge: 0.008, flat: 0.45 }));
  add('scapular', 'deep', [
    ...fan([V(0.088, 1.37, -0.103), V(0.098, 1.24, -0.105)], [V(0.12, 1.3, 0.055), V(0.135, 1.16, 0.035)], 8, { r: 0.008, flat: 0.5, via: (s, a, b) => [V(0.152, (a.y + b.y) / 2, -0.04)] }),
    ...fan([V(0.0, 1.42, -0.07), V(0.0, 1.3, -0.1)], [V(0.086, 1.38, -0.103), V(0.092, 1.26, -0.106)], 6, { r: 0.007, bulge: 0.004, flat: 0.5 }),
  ]);
  add('rotatorcuff', 'deep', [
    ...fan([V(0.095, 1.375, -0.1), V(0.12, 1.385, -0.08)], [V(0.162, 1.385, -0.012), V(0.165, 1.38, -0.02)], 3, { r: 0.008, bulge: 0.008 }),
    ...fan([V(0.095, 1.34, -0.105), V(0.1, 1.26, -0.104)], [V(0.168, 1.37, -0.03), V(0.17, 1.355, -0.03)], 5, { r: 0.009, bulge: 0.008 }),
  ]);
  add('pecs', 'superficial', fan([V(0.025, 1.385, 0.076), V(0.09, 1.396, 0.052), V(0.012, 1.34, 0.09), V(0.012, 1.22, 0.1)], [V(0.162, 1.335, 0.022), V(0.162, 1.32, 0.012)], 12, { r: 0.0095, flat: 0.45, via: (s, a, b) => { const m = lerpV(a, b, 0.45); m.add(outward(m).multiplyScalar(0.014)); return [m]; } }));
  add('delts', 'superficial', fan([V(0.12, 1.402, 0.036), V(0.175, 1.412, -0.0), V(0.125, 1.385, -0.075)], [V(0.195, 1.255, -0.01), V(0.198, 1.25, -0.02)], 11, { r: 0.0105, flat: 0.55, via: (s, a, b) => { const m = lerpV(a, b, 0.35); m.add(outward(m).multiplyScalar(0.026)); return [m]; } }));
  add('arms', 'superficial', [
    ...fan([V(0.165, 1.36, 0.012), V(0.15, 1.35, 0.025)], [V(0.24, 1.07, -0.008), V(0.238, 1.075, -0.004)], 3, { r: 0.013, bulge: 0.02, flat: 0.75, pow: 1.3 }),
    ...fan([V(0.16, 1.34, -0.045), V(0.19, 1.25, -0.05), V(0.18, 1.3, -0.04)], [V(0.226, 1.08, -0.058), V(0.232, 1.082, -0.056)], 4, { r: 0.012, bulge: 0.022, flat: 0.75 }),
    ...fan([V(0.215, 1.08, -0.03), V(0.22, 1.08, -0.01)], [V(0.272, 0.87, 0.02), V(0.28, 0.87, 0.024)], 3, { r: 0.011, bulge: 0.016, flat: 0.75 }),
    ...fan([V(0.252, 1.08, -0.045), V(0.255, 1.075, -0.03)], [V(0.29, 0.87, 0.006), V(0.295, 0.87, 0.012)], 3, { r: 0.01, bulge: 0.014, flat: 0.75 }),
  ]);
  add('neck', 'superficial', fan([V(0.048, 1.53, -0.025), V(0.052, 1.525, -0.02)], [V(0.015, 1.388, 0.074), V(0.045, 1.39, 0.068)], 3, { r: 0.008, bulge: 0.006, flat: 0.7 }));
}

// ================= CONNECTIVE TISSUE =======================================
function buildLigaments() {
  add('lineaalba', 'ligament', [tube([V(0, 1.2, 0.099), V(0, 1.05, 0.087), V(0, 0.885, 0.072)], { r0: 0.003, r1: 0.003, rm: 0.004, flat: 0.4, out: V(0, 0, 1) })], false);
  // thoracolumbar fascia diamond
  const tl = [], grid = 10;
  for (let i = 0; i <= grid; i++) for (let j = 0; j <= grid; j++) {
    const u = i / grid * 2 - 1, v = j / grid, y = 0.9 + v * 0.31, wmax = Math.sin(Math.min(1, v * 1.4) * Math.PI / 1.0) * 0.11 + 0.012;
    const x = u * Math.max(0.012, (v < 0.55 ? Math.sin(v / 0.55 * Math.PI / 2) : Math.cos((v - 0.55) / 0.45 * Math.PI / 2)) * 0.11 + 0.012);
    const [w, d, c] = prof(y); const z = c - d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) + 0.006; tl.push(V(x, y, z));
  }
  const tg = new THREE.BufferGeometry().setFromPoints(tl); const ti = [];
  for (let i = 0; i < grid; i++) for (let j = 0; j < grid; j++) { const a = i * (grid + 1) + j, b = a + grid + 1; ti.push(a, a + 1, b, b, a + 1, b + 1); }
  tg.setIndex(ti); tg.computeVertexNormals();
  add('tlfascia', 'ligament', [tg], false);
  add('itband', 'ligament', [tube([V(0.14, 0.96, 0.01), V(0.148, 0.75, 0.0), V(0.12, 0.47, -0.005)], { r0: 0.01, r1: 0.006, rm: 0.009, flat: 0.25 })]);
  add('knee', 'ligament', [
    tube([V(0.087, 0.485, 0.055), V(0.087, 0.43, 0.05)], { r0: 0.007, r1: 0.006, rm: 0.007, flat: 0.4, out: V(0, 0, 1) }),
    tube([V(0.055, 0.525, 0.012), V(0.058, 0.43, 0.004)], { r0: 0.005, r1: 0.005, rm: 0.005, flat: 0.4, out: V(-1, 0, 0) }),
    tube([V(0.12, 0.52, 0.0), V(0.118, 0.45, -0.012)], { r0: 0.004, r1: 0.004, rm: 0.004, flat: 0.7, out: V(1, 0, 0) }),
  ]);
  add('achilles', 'ligament', [tube([V(0.086, 0.21, -0.046), V(0.085, 0.12, -0.05), V(0.084, 0.045, -0.068)], { r0: 0.007, r1: 0.008, rm: 0.006, flat: 0.5, out: V(0, 0, -1) })]);
  add('pelvicligs', 'ligament', [
    tube([V(0.113, 0.985, 0.07), V(0.07, 0.93, 0.08), V(0.022, 0.895, 0.072)], { r0: 0.003, r1: 0.003, rm: 0.0035, flat: 1, cap: false }),
    tube([V(0.025, 0.94, -0.086), V(0.045, 0.89, -0.07), V(0.058, 0.85, -0.045)], { r0: 0.008, r1: 0.006, rm: 0.007, flat: 0.5 }),
    tube([V(0.03, 0.99, -0.078), V(0.05, 0.985, -0.074)], { r0: 0.007, r1: 0.007, rm: 0.008, flat: 0.5 }),
  ]);
  add('spinalligs', 'ligament', [tube([V(0, 0.98, -0.088), V(0, 1.13, -0.072), V(0, 1.29, -0.112), V(0, 1.42, -0.085), V(0, 1.5, -0.06)], { r0: 0.002, r1: 0.002, rm: 0.0025, flat: 1, out: V(0, 0, -1), cap: false, seg: 40, rad: 5 })], false);
}

let built = null;
export function buildAnatomy() {
  if (built) return built;
  buildSkeleton(); buildMuscles(); buildLigaments();
  built = {};
  for (const p of Object.values(parts)) {
    const g = mergeGeometries(p.geos.map((x) => { const n = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); if (!n.attributes.normal) n.computeVertexNormals(); return n; }));
    g.computeBoundingSphere();
    built[p.id + ':' + p.layer] = { id: p.id, layer: p.layer, geometry: g };
  }
  return built;
}

// Lifelike figure (MakeHuman CC0 base mesh, baked by tools/mh_bake.py).
// Returns a geometry with one draw group per material id:
// 0 skin, 1 leggings, 2 top, 3 hair, 4 sclera, 5 lashes, 6 iris.
let bodyPromise;
export function loadBody() { return bodyPromise || (bodyPromise = readBody()); }
async function readBody() {
  const { box, counts, data } = await import('./body-data.js');
  const bin = atob(data), buf = new ArrayBuffer(bin.length), u8 = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const nv = counts.verts, nt = counts.tris;
  let o = 0;
  const Q = new Uint16Array(buf, o, nv * 3); o += nv * 6;
  const N8 = new Int8Array(buf, o, nv * 3); o += nv * 3;
  const M = new Uint8Array(buf, o, nv); o += nv + counts.pad;
  const I = new Uint16Array(buf, o, nt * 3);
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3);
  for (let i = 0; i < P.length; i++) { const a = i % 3; P[i] = box.min[a] + (Q[i] / 65535) * (box.max[a] - box.min[a]); N[i] = N8[i] / 127; }
  // sort triangles by material (a face takes the highest-priority id of its corners)
  const pri = [0, 2, 3, 5, 1, 4, 6]; // skin loses to clothing at seams
  const buckets = Array.from({ length: 7 }, () => []);
  for (let t = 0; t < nt; t++) {
    const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
    let m = M[a];
    for (const v of [M[b], M[c]]) if (pri[v] > pri[m]) m = v;
    if (m === 0 || m === 1 || m === 2) { // clothing needs all three corners, so edges stay clean
      const cnt = [M[a], M[b], M[c]].filter((v) => v === m).length;
      if (cnt < 2) m = 0;
    }
    buckets[m].push(a, b, c);
  }
  const idx = new Uint16Array(nt * 3); const g = new THREE.BufferGeometry();
  let s = 0;
  buckets.forEach((arr, m) => { idx.set(arr, s); if (arr.length) g.addGroup(s, arr.length, m); s += arr.length; });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}
