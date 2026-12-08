// Offline art direction: a sunlit studio with a maple-and-navy Reformer and a
// Tower, rendered to stills for the website (no stock photography needed).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function woodTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, '#d9b98f'); grad.addColorStop(1, '#cfae83');
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 256);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = `rgba(${120 + rnd() * 40},${80 + rnd() * 30},${40 + rnd() * 20},${0.05 + rnd() * 0.12})`;
    g.lineWidth = 0.5 + rnd() * 2; g.beginPath();
    const y = rnd() * 256; g.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x / 140 + i) * (2 + rnd() * 5));
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function floorTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 2048;
  const g = c.getContext('2d'); g.fillStyle = '#cdbba3'; g.fillRect(0, 0, 2048, 2048);
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pw = 128;
  for (let x = 0; x < 2048; x += pw) {
    let y = -rnd() * 900;
    while (y < 2048) {
      const L = 500 + rnd() * 700, tone = 190 + rnd() * 28;
      g.fillStyle = `rgb(${tone + 12},${tone - 6},${tone - 32})`; g.fillRect(x + 1, y + 1, pw - 2, L - 2);
      for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(110,80,50,${0.04 + rnd() * 0.06})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const xx = x + rnd() * pw; g.moveTo(xx, y); g.bezierCurveTo(xx + 6, y + L / 3, xx - 6, y + L * 2 / 3, xx + rnd() * 4, y + L); g.stroke(); }
      g.fillStyle = 'rgba(90,65,40,.35)'; g.fillRect(x, y, pw, 2);
      y += L;
    }
    g.fillStyle = 'rgba(90,65,40,.3)'; g.fillRect(x, 0, 2, 2048);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8;
  return t;
}

export function buildStudio(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d9d0c4');
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.28;

  const wood = new THREE.MeshPhysicalMaterial({ map: woodTexture(), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const leather = new THREE.MeshPhysicalMaterial({ color: '#0f1d36', roughness: 0.42, sheen: 0.5, sheenColor: new THREE.Color('#6d8fb3'), sheenRoughness: 0.5, clearcoat: 0.15 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e8e8ea', metalness: 1, roughness: 0.14 });
  const satin = new THREE.MeshStandardMaterial({ color: '#c9ccd1', metalness: 0.9, roughness: 0.32 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c9a66b', metalness: 1, roughness: 0.28 });
  const rope = new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.9 });
  const plaster = new THREE.MeshStandardMaterial({ color: '#f1ece4', roughness: 0.95 });

  const add = (geo, mat, x, y, z, o = {}) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
    m.castShadow = o.cast !== false; m.receiveShadow = true; (o.parent || scene).add(m); return m;
  };
  const rbox = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, 4, r);
  const tube = (pts, r, mat, parent) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 120, r, 16), mat, 0, 0, 0, { parent });

  // room
  const floor = add(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.55 }), 0, 0, 0, { rx: -Math.PI / 2, cast: false });
  add(new THREE.PlaneGeometry(14, 6), plaster, 0, 3, -3.2, { cast: false });
  add(new THREE.PlaneGeometry(14, 6), plaster, -3.4, 3, 0, { ry: Math.PI / 2, cast: false });
  add(new THREE.BoxGeometry(14, 0.12, 0.03), new THREE.MeshStandardMaterial({ color: '#e7e0d5', roughness: 0.8 }), 0, 0.06, -3.18, { cast: false });

  // ---------------- Reformer ----------------
  const R = new THREE.Group(); scene.add(R);
  const L = 2.4, W = 0.68;
  for (const sx of [-1, 1]) {
    add(rbox(0.075, 0.15, L), wood, sx * (W / 2), 0.27, 0, { parent: R });
    for (const sz of [-1, 1]) add(rbox(0.09, 0.2, 0.09, 0.01), wood, sx * (W / 2), 0.1, sz * (L / 2 - 0.08), { parent: R });
    add(rbox(0.032, 0.022, L - 0.2, 0.006), satin, sx * 0.25, 0.335, 0, { parent: R });
  }
  add(rbox(W + 0.075, 0.15, 0.075), wood, 0, 0.27, -L / 2, { parent: R });
  add(rbox(W + 0.075, 0.15, 0.075), wood, 0, 0.27, L / 2, { parent: R });
  // carriage
  const cz = -0.5;
  add(rbox(0.6, 0.05, 0.8, 0.01), satin, 0, 0.37, cz, { parent: R });
  add(rbox(0.6, 0.075, 0.8, 0.03), leather, 0, 0.43, cz, { parent: R });
  add(rbox(0.32, 0.05, 0.2, 0.022), leather, 0, 0.475, cz - 0.3, { parent: R, rx: -0.12 });
  for (const sx of [-1, 1]) add(rbox(0.085, 0.15, 0.085, 0.03), leather, sx * 0.13, 0.52, cz - 0.17, { parent: R });
  // springs + bar
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 20), chrome, 0, 0.31, 0.62, { parent: R, rz: Math.PI / 2 });
  const spCols = [brass, brass, brass, brass, brass];
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.075, z0 = cz + 0.4, z1 = 0.6, pts = [];
    for (let k = 0; k <= 400; k++) { const t = k / 400, a = t * Math.PI * 2 * 52; pts.push(V(x + Math.cos(a) * 0.011, 0.315 + Math.sin(a) * 0.011, z0 + (z1 - z0) * t)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 1600, 0.0025, 6), spCols[i], 0, 0, 0, { parent: R });
  }
  // footbar
  const fz = 0.98;
  tube([V(-0.33, 0.33, fz - 0.05), V(-0.33, 0.5, fz - 0.02), V(-0.33, 0.62, fz), V(-0.3, 0.66, fz), V(0.3, 0.66, fz), V(0.33, 0.62, fz), V(0.33, 0.5, fz - 0.02), V(0.33, 0.33, fz - 0.05)], 0.016, chrome, R);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 32), leather, 0, 0.665, fz, { parent: R, rz: Math.PI / 2 });
  // standing platform
  add(rbox(0.6, 0.045, 0.24, 0.015), leather, 0, 0.37, L / 2 - 0.15, { parent: R });
  // risers, pulleys, ropes
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2);
    add(new THREE.CylinderGeometry(0.016, 0.016, 0.5, 20), chrome, x, 0.58, -L / 2 + 0.02, { parent: R });
    add(new THREE.TorusGeometry(0.028, 0.008, 12, 32), satin, x, 0.83, -L / 2 + 0.02, { parent: R, ry: Math.PI / 2 });
    tube([V(x, 0.83, -L / 2 + 0.05), V(x * 0.8, 0.72, cz - 0.5), V(x * 0.55, 0.55, cz - 0.3), V(x * 0.5, 0.5, cz - 0.05)], 0.0045, rope, R);
    tube([V(x * 0.5, 0.5, cz - 0.05), V(x * 0.62, 0.485, cz + 0.06), V(x * 0.5, 0.48, cz + 0.16), V(x * 0.36, 0.485, cz + 0.06), V(x * 0.5, 0.5, cz - 0.05)], 0.012, leather, R);
  }
  R.position.set(0.2, 0, 0.1); R.rotation.y = -0.08;

  // ---------------- Tower ----------------
  const T = new THREE.Group(); scene.add(T);
  const TL = 2.0, TW = 0.68;
  add(rbox(TW, 0.11, TL, 0.04), leather, 0, 0.52, 0, { parent: T });
  add(rbox(TW + 0.04, 0.12, TL + 0.04, 0.012), wood, 0, 0.41, 0, { parent: T });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(rbox(0.08, 0.36, 0.08, 0.01), wood, sx * (TW / 2 - 0.02), 0.18, sz * (TL / 2 - 0.06), { parent: T });
  for (const sx of [-1, 1]) add(rbox(0.07, 1.62, 0.07, 0.01), wood, sx * (TW / 2 + 0.03), 1.19, -TL / 2 + 0.03, { parent: T });
  add(rbox(TW + 0.13, 0.07, 0.07, 0.01), wood, 0, 2.0, -TL / 2 + 0.03, { parent: T });
  add(rbox(TW + 0.13, 0.05, 0.05, 0.01), wood, 0, 1.25, -TL / 2 + 0.03, { parent: T });
  // push-through bar (angled toward the mat)
  const pbY = 1.05, pbZ = -TL / 2 + 0.5;
  tube([V(-TW / 2 - 0.02, 0.9, -TL / 2 + 0.05), V(-TW / 2 + 0.02, pbY, pbZ), V(TW / 2 - 0.02, pbY, pbZ), V(TW / 2 + 0.02, 0.9, -TL / 2 + 0.05)], 0.015, chrome, T);
  for (const sx of [-0.18, 0.18]) {
    const pts = [], a0 = V(sx, 1.97, -TL / 2 + 0.06), a1 = V(sx, pbY + 0.02, pbZ - 0.02);
    for (let k = 0; k <= 300; k++) { const t = k / 300, a = t * Math.PI * 2 * 38, p = a0.clone().lerp(a1, t); const d = a1.clone().sub(a0).normalize(), n = V(1, 0, 0), b = d.clone().cross(n); pts.push(p.add(n.multiplyScalar(Math.cos(a) * 0.011)).add(b.multiplyScalar(Math.sin(a) * 0.011))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 1200, 0.0025, 6), brass, 0, 0, 0, { parent: T });
  }
  // roll-down bar hanging on springs
  add(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 24), chrome, 0, 1.38, -TL / 2 + 0.2, { parent: T, rz: Math.PI / 2 });
  for (const sx of [-0.28, 0.28]) tube([V(sx, 1.97, -TL / 2 + 0.06), V(sx, 1.4, -TL / 2 + 0.2)], 0.004, satin, T);
  // leg springs coiled on the uprights
  for (const sx of [-1, 1]) add(new THREE.TorusGeometry(0.035, 0.006, 10, 28), brass, sx * (TW / 2 + 0.07), 1.55, -TL / 2 + 0.03, { parent: T, ry: Math.PI / 2 });
  T.position.set(-1.65, 0, -0.9); T.rotation.y = 0.04;

  // small details: rolled mat and a plant pot
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.62, 32), new THREE.MeshStandardMaterial({ color: '#7f9db3', roughness: 0.8 }), 1.5, 0.07, -2.6, { rz: Math.PI / 2, ry: 0.3 });
  add(new THREE.CylinderGeometry(0.18, 0.14, 0.42, 40), new THREE.MeshStandardMaterial({ color: '#e4ddd2', roughness: 0.7 }), 2.3, 0.21, -2.7);
  const leaves = new THREE.MeshStandardMaterial({ color: '#4f6b52', roughness: 0.6, side: THREE.DoubleSide });
  let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, h = 0.7 + rnd() * 0.9, lean = 0.25 + rnd() * 0.4;
    const stem = [V(2.3, 0.4, -2.7), V(2.3 + Math.cos(a) * lean * 0.3, 0.4 + h * 0.6, -2.7 + Math.sin(a) * lean * 0.3), V(2.3 + Math.cos(a) * lean, 0.4 + h, -2.7 + Math.sin(a) * lean)];
    tube(stem, 0.004, leaves);
    const lf = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), leaves); lf.scale.set(0.05, 0.005, 0.17);
    lf.position.copy(stem[2]); lf.lookAt(stem[2].clone().add(V(Math.cos(a), 0.3, Math.sin(a)))); lf.castShadow = true; scene.add(lf);
  }

  // window light with mullion gobo
  const sun = new THREE.DirectionalLight('#ffe2bd', 7.5);
  sun.position.set(5, 5.5, 2.5); sun.target.position.set(0, 0, -0.5); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 6; sun.shadow.blurSamples = 24; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 }); scene.add(sun);
  const gobo = new THREE.Group(), gm = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const gw = 1.9, gh = 2.3;
  const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), gm); m.position.set(x, y, 0); m.castShadow = true; gobo.add(m); };
  for (let i = 0; i <= 3; i++) bar(0.07, gh, -gw / 2 + (i * gw) / 3, 0);
  for (let j = 0; j <= 2; j++) bar(gw, 0.07, 0, -gh / 2 + (j * gh) / 2);
  bar(12, 4, 0, gh / 2 + 2.02); bar(12, 4, 0, -gh / 2 - 2.02); bar(4, gh, -gw / 2 - 2.02, 0); bar(4, gh, gw / 2 + 2.02, 0);
  gobo.position.copy(sun.position.clone().multiplyScalar(0.55)); gobo.lookAt(sun.target.position); scene.add(gobo);
  scene.add(new THREE.HemisphereLight('#fff6ea', '#a8927a', 0.3));
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.35); fill.position.set(-4, 3, 4); scene.add(fill);
  return { scene, reformer: R, tower: T };
}
