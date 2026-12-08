// Interactive badge: assembles on load, tilts in 3D toward the pointer with each
// layer at its own depth, spins its ring with scroll speed, and springs when tapped.
import gsap from 'gsap';

export function initBadge(el, { reduce = false } = {}) {
  const disc = el.querySelector('.l-disc'), ring = el.querySelector('.l-ring'), ap = el.querySelector('.l-ap'), sw = el.querySelector('.l-swoosh'), glow = el.querySelector('.badge-glow');
  const state = { rx: 0, ry: 0, tx: 0, ty: 0, spin: 0, vel: 0 };
  const depth = [[disc, 0], [ring, 26], [ap, 60], [sw, 96]];

  if (!reduce) {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from(glow, { scale: 0.2, opacity: 0, duration: 1.6 })
      .from(disc, { scale: 0.6, opacity: 0, duration: 1.3 }, 0.05)
      .from(ring, { rotate: -200, scale: 1.15, opacity: 0, duration: 2.0 }, 0.15)
      .from(ap, { y: 40, opacity: 0, duration: 1.2 }, 0.45)
      .fromTo(sw, { clipPath: 'inset(0 100% 100% 0)' }, { clipPath: 'inset(0 0% 0% 0)', duration: 1.4, ease: 'power3.inOut' }, 0.6);
  }

  const move = (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    state.ty = gsap.utils.clamp(-1, 1, x * 2) * 16; state.tx = -gsap.utils.clamp(-1, 1, y * 2) * 16;
    el.style.setProperty('--mx', (x + 0.5) * 100 + '%'); el.style.setProperty('--my', (y + 0.5) * 100 + '%');
  };
  const leave = () => { state.tx = 0; state.ty = 0; };
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') move(e); }, { passive: true });
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', leave);

  // tap: compress like a spring, release, send a ripple out
  el.addEventListener('click', () => {
    gsap.timeline()
      .to(el, { scale: 0.88, duration: 0.14, ease: 'power2.in' })
      .to(el, { scale: 1, duration: 1.1, ease: 'elastic.out(1.1, 0.32)' });
    state.vel += 22;
    for (let i = 0; i < 3; i++) {
      const rp = document.createElement('span'); rp.className = 'ripple'; el.appendChild(rp);
      gsap.fromTo(rp, { scale: 1, opacity: 0.9 }, { scale: 1.9 + i * 0.35, opacity: 0, duration: 1.4, delay: i * 0.12, ease: 'power2.out', onComplete: () => rp.remove() });
    }
  });

  let cur = { rx: 0, ry: 0 };
  gsap.ticker.add(() => {
    cur.rx += (state.tx - cur.rx) * 0.08; cur.ry += (state.ty - cur.ry) * 0.08;
    state.vel *= 0.94; state.spin += (reduce ? 0 : 0.06) + state.vel * 0.1;
    for (const [node, z] of depth) {
      const rot = node === ring ? `rotate(${state.spin}deg)` : '';
      node.style.transform = `rotateX(${cur.rx}deg) rotateY(${cur.ry}deg) translateZ(${z * 0.35}px) ${rot}`;
    }
  });
  return { kick: (v) => { state.vel += v; } };
}
