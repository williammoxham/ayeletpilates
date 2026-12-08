// The homepage figure comes alive: the ink drawing loads, eases in on the deep core,
// then turns slowly. The whole plate stays a plain link to the full map of the body.
import gsap from 'gsap';
const CORE = ['tva', 'diaphragm', 'pelvicfloor', 'spinal'];

export function initBodyLive(fig) {
  if (!fig || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const { Viewer } = await import('./viewer.js');
    const live = document.createElement('div');
    live.className = 'body-live'; live.setAttribute('aria-hidden', 'true');
    live.innerHTML = '<p class="fig-cap">Fig. I <span>The deep core</span></p><p class="fig-tap">Tap to explore</p>';
    fig.appendChild(live);
    const v = new Viewer(live, { mode: 'hero' });
    await v.init();
    v.lens(CORE, []);
    // start on the whole figure, three-quarter view
    const az = 0.32, d = v.baseDist, t = v.baseTarget;
    v.controls.target.copy(t);
    v.camera.position.set(t.x + Math.sin(az) * d, t.y + 0.05, t.z + Math.cos(az) * d);
    v.controls.update();
    requestAnimationFrame(() => live.classList.add('on'));
    // swoop in on the core while making one full turn, then keep turning
    const go = () => {
      const f = v.fit(CORE); if (!f) return v.spin(2.4);
      const from = { az, d, y: t.y }, to = { az: az + Math.PI * 2, d: Math.max(0.75, f.dist * 0.78), y: f.ctr.y };
      v.focused = true;
      gsap.to(from, { ...to, duration: 2.4, ease: 'power2.inOut',
        onUpdate: () => {
          v.controls.target.set(0, from.y, 0);
          v.camera.position.set(Math.sin(from.az) * from.d, from.y + 0.04, Math.cos(from.az) * from.d);
        },
        onComplete: () => v.spin(2.4) });
    };
    const watch = new IntersectionObserver(([en]) => {
      if (en.intersectionRatio < 0.45) return;
      watch.disconnect(); setTimeout(go, 250);
    }, { threshold: [0, 0.45, 1] });
    watch.observe(fig);
  }, { rootMargin: '500px 0px' });
  io.observe(fig);
}
