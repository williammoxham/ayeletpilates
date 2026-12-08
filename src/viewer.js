// The figure, drawn like a Renaissance anatomical study: sepia ink contours and
// left-handed hatching on parchment, with what Pilates trains in red chalk.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { buildAnatomy, loadBody } from './anatomy.js';

const LEG_SPLAY = 0.04;
const INK = {
  muscle: { wash: '#c9906c', amt: 0.32, ink: '#5a3520', hatch: 1, line: 1 },
  bone: { wash: '#f4ead4', amt: 0.55, ink: '#6b5238', hatch: 0.8, line: 1 },
  ligament: { wash: '#e7d9bb', amt: 0.5, ink: '#7a6448', hatch: 0.5, line: 0.9 },
  red: { wash: '#d42a24', amt: 0.88, ink: '#5c1410', hatch: 1, line: 1 },
  gym: { wash: '#3d7fc4', amt: 0.42, ink: '#1d3f6a', hatch: 0.7, line: 1 },
};
const LIGHT = new THREE.Vector3(-0.45, 0.62, 0.64).normalize();

function inkMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide,
    uniforms: {
      uWash: { value: new THREE.Color() }, uInk: { value: new THREE.Color() },
      uWashAmt: { value: 0.3 }, uAlpha: { value: 1 }, uHatch: { value: 1 }, uLine: { value: 1 },
      uPx: { value: 1 }, uL: { value: LIGHT },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uWash; uniform vec3 uInk; uniform float uWashAmt; uniform float uAlpha; uniform float uHatch; uniform float uLine; uniform float uPx; uniform vec3 uL;
      varying vec3 vN; varying vec3 vV;
      float stroke(float t, float s, float w){ float f = fract(t / s); float d = min(f, 1. - f) * s; return 1. - smoothstep(w * 0.45, w, d); }
      void main(){
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        vec3 v = normalize(vV);
        float shade = 1. - clamp(dot(n, uL) * 0.5 + 0.5, 0., 1.);
        float ndv = abs(dot(n, v));
        vec2 p = gl_FragCoord.xy / uPx;
        // left-handed hatching: strokes run from lower right to upper left
        float h1 = stroke((p.x + p.y) * 0.7071, 4.2, 1.25) * smoothstep(0.40, 0.52, shade);
        float h2 = stroke((p.x - p.y) * 0.7071, 5.0, 1.15) * smoothstep(0.62, 0.74, shade);
        float contour = smoothstep(0.36, 0.14, ndv) * uLine;
        float ink = max(contour, max(h1, h2 * 0.8) * uHatch);
        float washA = uWashAmt * (0.75 + 0.35 * shade);
        vec3 col = mix(uWash * (1. - 0.22 * shade), uInk, ink);
        gl_FragColor = vec4(col, clamp(max(washA, ink * 0.92), 0., 1.) * uAlpha);
        #include <colorspace_fragment>
      }`,
  });
}
function setInk(mat, style, alpha = 1, sketch = false) {
  const s = INK[style], u = mat.uniforms;
  u.uWash.value.set(s.wash); u.uInk.value.set(s.ink); u.uWashAmt.value = sketch ? s.amt * 0.2 : s.amt; u.uHatch.value = s.hatch; u.uLine.value = s.line; u.uAlpha.value = alpha;
  mat.depthWrite = alpha > 0.9;
}

export class Viewer {
  constructor(host, { mode = 'full', onSelect = () => {}, onHover = () => {}, onFrame = null } = {}) {
    this.host = host; this.mode = mode; this.onSelect = onSelect; this.onHover = onHover; this.onFrame = onFrame;
    this.layers = { skin: true, superficial: true, deep: true, bone: true, ligament: false };
    this.selected = null; this.meshes = []; this.visible = true; this.anchors = {};
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: false });
    this.px = Math.min(window.devicePixelRatio, 2);
    r.setPixelRatio(this.px);
    r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor('#000', 0);
    host.appendChild(r.domElement);
    const scene = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 20);
    this.camera.position.set(0, 0.95, 3.7);
    this.root = new THREE.Group(); scene.add(this.root);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    c.target.set(0, 0.86, 0); c.enableDamping = true; c.dampingFactor = 0.08; c.enablePan = false;
    c.minDistance = 0.7; c.maxDistance = 5; c.minPolarAngle = 0.25; c.maxPolarAngle = 2.6;
    c.update();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }, { rootMargin: '120px' }); this.io.observe(host);
    this.resize();
    if (mode === 'hero') c.enabled = false;
    this.bindPointer();
    const tick = () => { requestAnimationFrame(tick); if (!this.visible) return; c.update(); r.render(scene, this.camera); this.onFrame?.(); };
    tick();
  }
  async init() {
    const parts = buildAnatomy();
    for (const p of Object.values(parts)) {
      // splay the legs a touch so the anatomy sits inside the body outline's stance
      const pa = p.geometry.attributes.position;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (let i = 0; i < pa.count; i++) {
        let x = pa.getX(i); const y = pa.getY(i);
        if (y < 0.88) { x += LEG_SPLAY * (0.88 - y) * THREE.MathUtils.clamp(x / 0.05, -1, 1); pa.setX(i, x); }
        if (x > 0.012) { sx += x; sy += y; sz += pa.getZ(i); n++; }
      }
      pa.needsUpdate = true; p.geometry.computeBoundingSphere();
      if (!n) { const c = p.geometry.boundingSphere.center; sx = c.x; sy = c.y; sz = c.z; n = 1; }
      const a = new THREE.Vector3(sx / n, sy / n, sz / n);
      this.anchors[p.id] = this.anchors[p.id] ? this.anchors[p.id].lerp(a, 0.5) : a;
      const mesh = new THREE.Mesh(p.geometry, inkMaterial());
      mesh.material.uniforms.uPx.value = this.px;
      mesh.userData = { id: p.id, layer: p.layer };
      mesh.renderOrder = p.layer === 'bone' ? 0 : p.layer === 'deep' ? 1 : p.layer === 'superficial' ? 2 : 3;
      this.root.add(mesh); this.meshes.push(mesh);
    }
    // the body as a contour drawing around the anatomy
    const g = await loadBody();
    const om = inkMaterial(); om.side = THREE.FrontSide; om.depthWrite = false;
    Object.assign(om.uniforms, { uPx: { value: this.px } });
    om.uniforms.uWash.value.set('#e9dcc0'); om.uniforms.uInk.value.set('#4a2f1c');
    om.uniforms.uWashAmt.value = 0.0; om.uniforms.uHatch.value = 0.0; om.uniforms.uLine.value = 1.0; om.uniforms.uAlpha.value = 0.8;
    this.outline = new THREE.Mesh(g, om); this.outline.renderOrder = 10; this.root.add(this.outline);
    this.apply();
  }
  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h); this.camera.aspect = w / h;
    const FIG_H = 1.72, FIG_W = 0.62, MID = 0.85;
    const tight = this.mode === 'still' || this.mode === 'hero';
    const padT = tight ? 20 : (w < 600 ? 52 : 62), padB = tight ? 20 : (w < 600 ? 56 : 64);
    const avail = Math.max(120, h - padT - padB);
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    const worldH = Math.max(FIG_H * 1.05 * h / avail, (FIG_W * 1.15 / this.camera.aspect));
    this.baseDist = worldH / 2 / tan;
    this.baseTarget = new THREE.Vector3(0, MID - ((padB - padT) / 2) * (worldH / h), 0);
    if (!this.focused) {
      const d = this.camera.position.clone().sub(this.controls.target); d.y = 0; if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
      d.setLength(this.baseDist); this.controls.target.copy(this.baseTarget); this.camera.position.copy(this.baseTarget).add(d);
    }
    this.camera.updateProjectionMatrix();
  }
  setLayer(name, on) { this.layers[name] = on; this.apply(); }
  apply() {
    const sel = this.selected, L = !sel && this.lensSet;
    for (const m of this.meshes) {
      const { id, layer } = m.userData, mat = m.material;
      const base = layer === 'bone' ? 'bone' : layer === 'ligament' ? 'ligament' : 'muscle';
      let vis = this.layers[layer];
      if (sel === id || (L && (L.p.includes(id) || L.g.includes(id)))) vis = true;
      m.visible = vis;
      if (L) {
        if (L.p.includes(id)) setInk(mat, 'red');
        else if (L.g.includes(id)) setInk(mat, 'gym', 0.7);
        else setInk(mat, base, layer === 'bone' ? 0.55 : 0.4, true);
      } else if (sel) {
        if (id === sel) setInk(mat, 'red'); else setInk(mat, base, layer === 'bone' ? 0.55 : 0.4, true);
      } else setInk(mat, base);
    }
    if (this.outline) this.outline.visible = this.layers.skin;
  }
  lens(p, g) { this.lensSet = p ? { p, g: g || [] } : null; this.selected = null; this.apply(); }
  // screen position of a structure's anchor, in CSS pixels
  project(id) {
    const a = this.anchors[id]; if (!a) return null;
    const v = a.clone().project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.host.clientWidth, y: (-v.y * 0.5 + 0.5) * this.host.clientHeight, front: v.z < 1 };
  }
  // centre and camera distance that fit a set of structures in view
  fit(ids) {
    const box = new THREE.Box3();
    this.meshes.filter((m) => ids.includes(m.userData.id)).forEach((m) => box.expandByObject(m));
    if (box.isEmpty()) return null;
    const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    const h = this.host.clientHeight || 1;
    const k = h / Math.max(120, h - 150);
    const dist = THREE.MathUtils.clamp(Math.max(size.y * 1.25 * k, size.x * 1.4 / this.camera.aspect) / (2 * tan) * (this.host.clientWidth < 600 ? 1.3 : 1), 1.1, this.baseDist);
    ctr.x = 0; ctr.z = 0;
    return { ctr, dist };
  }
  frame(ids, dirName = 'front', duration = 1.1) {
    const f = this.fit(ids);
    if (!f) return this.view(dirName);
    const dirs = { front: [0.18, 0.06, 1], back: [-0.18, 0.06, -1], side: [1, 0.06, 0.25] };
    const dir = new THREE.Vector3(...dirs[dirName]).normalize();
    this.focused = true;
    this.tweenTo(f.ctr, f.ctr.clone().addScaledVector(dir, f.dist), duration);
  }
  select(id, { focus = true } = {}) {
    this.selected = id; this.apply();
    if (!focus) return;
    if (!id) return this.reset();
    const ms = this.meshes.filter((m) => m.userData.id === id);
    const box = new THREE.Box3(); ms.forEach((m) => box.expandByObject(m));
    const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const dist = THREE.MathUtils.clamp(Math.max(size.y * 1.9, size.x * 1.5, 0.55) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)) * 1.35, 1.0, this.baseDist);
    // face the side the structure is on
    const backIds = ['spinal', 'glutes', 'hamstrings', 'lats', 'traps', 'scapular', 'rotatorcuff', 'tlfascia', 'spinalligs', 'spine', 'shoulder'];
    const dir = new THREE.Vector3(0.35, 0.12, backIds.includes(id) ? -1 : 1).normalize();
    this.focused = true;
    this.tweenTo(ctr, ctr.clone().addScaledVector(dir, dist));
  }
  view(which) {
    const t = this.baseTarget.clone(), d = this.baseDist;
    const dirs = { front: [0, 0, 1], back: [0, 0, -1], side: [1, 0, 0] };
    this.focused = false;
    this.tweenTo(t, t.clone().add(new THREE.Vector3(...dirs[which]).normalize().multiplyScalar(d)));
  }
  reset() { this.view('front'); }
  tweenTo(target, pos, duration = 1.1) {
    const c = this.controls, cam = this.camera;
    this.tweening = true; c.autoRotate = false;
    gsap.to(c.target, { x: target.x, y: target.y, z: target.z, duration, ease: 'power3.inOut' });
    gsap.to(cam.position, { x: pos.x, y: pos.y, z: pos.z, duration, ease: 'power3.inOut', onComplete: () => { this.tweening = false; c.autoRotate = !!this.spinning && !this.held; } });
  }
  // a slow turntable that steps aside while someone is handling the model
  spin(speed = 0.6, resumeAfter = 5000) {
    const c = this.controls; let t;
    this.spinning = true; c.autoRotateSpeed = speed; c.autoRotate = !this.tweening;
    if (this.mode === 'hero') return;
    c.addEventListener('start', () => { this.held = true; c.autoRotate = false; clearTimeout(t); });
    c.addEventListener('end', () => { clearTimeout(t); t = setTimeout(() => { this.held = false; if (!this.tweening) c.autoRotate = true; }, resumeAfter); });
  }
  bindPointer() {
    if (this.mode === 'hero') return;
    const el = this.renderer.domElement, ray = new THREE.Raycaster(), p = new THREE.Vector2();
    let down = null;
    const pick = (e) => {
      const r = el.getBoundingClientRect();
      p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(p, this.camera);
      const hits = ray.intersectObjects(this.meshes.filter((m) => m.visible && (m.material.uniforms.uAlpha.value > 0.5 || !this.selected)), false);
      return hits[0]?.object.userData.id || null;
    };
    el.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const id = pick(e); if (id) this.onSelect(id);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      const id = pick(e); el.style.cursor = id ? 'pointer' : 'grab'; this.onHover(id, e);
    });
    el.addEventListener('pointerleave', () => this.onHover(null));
  }
}
