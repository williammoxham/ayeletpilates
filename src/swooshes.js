// The swoosh from the logo (the stroke through the A) as a pattern:
// scattered swooshes that drift with parallax, and ribbons of swooshes that slide with scroll.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import mask from './swoosh-mask.png';
gsap.registerPlugin(ScrollTrigger);

const PAL = { red: '#e8202e', rose: '#e8202e', chive: '#2f6fae', swamp: '#a9c8da', peach: '#a9c8da', sky: '#6a9acc', redwood: '#2f6fae', gold: '#6a9acc', bone: '#efe4cb', navy: '#0c1a33', sage: '#a9c8da', plum: '#173a66' };

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296; }

function swoosh(color) {
  const el = document.createElement('span');
  el.className = 'swoosh';
  el.style.setProperty('--c', PAL[color] || color);
  el.style.maskImage = el.style.webkitMaskImage = `url(${mask})`;
  return el;
}

export function initSwooshes() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // a faded tessellation: every swoosh at the logo's own angle, in three depths that
  // drift at different speeds; a few stand out in the accent colour
  document.querySelectorAll('[data-swooshes]').forEach((host, hi) => {
    const sec = host.parentElement; sec.classList.add('has-swooshes');
    const pal = (host.dataset.palette || 'navy').split(','), accent = host.dataset.accent || 'red', r = rng(hi * 7919 + 17);
    const op = +(host.dataset.opacity || 0.08);
    const W = sec.offsetWidth || innerWidth, H = Math.max(sec.offsetHeight, innerHeight * 0.6);
    const cell = Math.max(64, Math.min(120, W / 12)), cols = Math.ceil(W / cell) + 1, rows = Math.ceil((H + 320) / (cell * 1.1)) + 1;
    const layers = [0.25, 0.6, 1].map((depth) => { const l = document.createElement('div'); l.className = 'swoosh-depth'; l.dataset.depth = depth; host.appendChild(l); return l; });
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (r() < 0.18) continue; // leave a little air in the pattern
      const d = r(), li = d < 0.55 ? 0 : d < 0.88 ? 1 : 2;
      const scale = [0.45, 0.8, 1.35][li] * (0.75 + r() * 0.5);
      const standout = li === 2 && r() < 0.22;
      const el = swoosh(standout ? accent : pal[(i + j) % pal.length]);
      const x = (i + (j % 2) * 0.5) * cell, y = j * cell * 1.1 - 160;
      Object.assign(el.style, { left: `${(x / W) * 100}%`, top: `${y}px`, height: `${cell * scale}px`, opacity: (standout ? op * 2.6 : op * [0.7, 1, 1.25][li]).toFixed(3) });
      layers[li].appendChild(el);
    }
    if (!reduce) layers.forEach((l) => {
      const k = +l.dataset.depth * 140;
      gsap.fromTo(l, { y: k }, { y: -k, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });
  // dividers: a small swoosh in the middle that grows a line out to both edges as you scroll
  document.querySelectorAll('.squiggle').forEach((sq) => {
    sq.innerHTML = '<span class="sq-line l"></span><span class="sq-mark"></span><span class="sq-line r"></span>';
    if (reduce) return;
    const tl = gsap.timeline({ scrollTrigger: { trigger: sq, start: 'top 98%', end: 'top 40%', scrub: 0.6 } });
    tl.fromTo(sq.querySelector('.sq-mark'), { scale: 0.45, rotate: -8 }, { scale: 1, rotate: 0, ease: 'power2.out', duration: 0.35 }, 0)
      .fromTo(sq.querySelectorAll('.sq-line'), { scaleX: 0 }, { scaleX: 1, ease: 'power2.inOut', duration: 1 }, 0.1);
  });
}
