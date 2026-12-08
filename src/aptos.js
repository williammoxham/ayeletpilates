import './base.css';
import './aptos.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initCursor } from './cursor.js';
import { noWidows } from './widows.js';
import { springText } from './reveal.js';
import { initPlaceMap } from './aptos-places.js';

gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

initCursor(); noWidows();

initPlaceMap();

// header goes solid once the hero is behind you
const bar = $('#top-bar'); let lastY = 0;
const onScroll = () => {
  const y = scrollY;
  bar.classList.toggle('solid', y > innerHeight * 0.5);
  bar.classList.toggle('hide', y > innerHeight * 1.2 && y > lastY + 4);
  if (y < lastY - 4) bar.classList.remove('hide');
  lastY = y;
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();

if (!reduce) {
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const t = $(a.getAttribute('href')); if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -40, duration: 1.6 }); } }));

  // the cover settles in, then drifts slowly as you scroll away
  gsap.fromTo('.ap-cover', { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
  // layered parallax: the photo sinks, the words lift away at different speeds
  const heroST = { trigger: '.ap-hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.ap-cover', { yPercent: 18, ease: 'none', scrollTrigger: heroST });
  gsap.to('.ap-hero .eyebrow', { yPercent: -260, ease: 'none', scrollTrigger: heroST });
  gsap.to('#ap-title', { yPercent: -55, ease: 'none', scrollTrigger: heroST });
  gsap.to('.ap-hero-copy > p:not(.eyebrow)', { yPercent: -120, ease: 'none', scrollTrigger: heroST });
  gsap.to('.ap-hero-copy', { opacity: 0, ease: 'none', scrollTrigger: { ...heroST, start: 'top+=15% top', end: 'bottom+=10% top' } });
  gsap.to('.ap-index', { yPercent: -60, ease: 'none', scrollTrigger: heroST });
  // and a little drift with the pointer, on screens that have one
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const cx = gsap.quickTo('.ap-cover', 'x', { duration: 1.4, ease: 'power3.out' }), cy = gsap.quickTo('.ap-cover', 'y', { duration: 1.4, ease: 'power3.out' });
    const tx = gsap.quickTo('#ap-title', 'x', { duration: 1.2, ease: 'power3.out' });
    $('.ap-hero').addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      cx(nx * -28); cy(ny * -18); tx(nx * 18);
    });
  }
  gsap.from('.ap-hero-copy > *, .ap-index li', { y: 30, opacity: 0, duration: 1.2, delay: 0.4, stagger: 0.08, ease: 'expo.out' });

  ['#coast', '#trails'].forEach((sec) => $$(`${sec} [data-depth]`).forEach((g) => gsap.fromTo(g, { y: 60 * +g.dataset.depth }, { y: -60 * +g.dataset.depth, ease: 'none',
    scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } })));

  // the fire road draws itself up the hill as you read the trails section
  const road = $('#art-forest .road');
  if (road) {
    const L = road.getTotalLength(), m = document.createElementNS('http://www.w3.org/2000/svg', 'mask');
    m.id = 'road-mask'; const mp = road.cloneNode(); mp.removeAttribute('class');
    mp.setAttribute('stroke', '#efe4cb'); mp.setAttribute('stroke-dasharray', `${L} ${L}`); mp.setAttribute('stroke-dashoffset', L); mp.setAttribute('stroke-width', 20); mp.setAttribute('opacity', 1);
    m.setAttribute('maskUnits', 'userSpaceOnUse'); m.append(mp); $('#art-forest defs').append(m); road.setAttribute('mask', 'url(#road-mask)');
    gsap.to(mp, { attr: { 'stroke-dashoffset': 0 }, ease: 'none', scrollTrigger: { trigger: '#trails', start: 'top 60%', end: 'bottom 70%', scrub: true } });
  }

  // the closing sun sets as you arrive, its rays fanning out and turning at their own speeds
  const ctaST = { trigger: '.ap-cta', start: 'top bottom', end: 'bottom bottom', scrub: true };
  gsap.fromTo('.cta-sun', { yPercent: -45 }, { yPercent: 0, ease: 'none', scrollTrigger: ctaST });
  gsap.fromTo('.cta-rays', { rotate: -18, scale: 0.55, opacity: 0 }, { rotate: 14, scale: 1, opacity: 0.9, ease: 'none', scrollTrigger: ctaST });
  gsap.fromTo('.cta-rays.two', { rotate: 22, scale: 0.7 }, { rotate: -10, scale: 1.15, ease: 'none', scrollTrigger: ctaST });

  // place cards lift in, one by one
  $$('.place, .day li').forEach((el) => gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
  springText('main h2.display', { start: 'top 85%' });
}
