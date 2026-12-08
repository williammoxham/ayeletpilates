import './base.css';
import './home.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initSwooshes } from './swooshes.js';
import { springText } from './reveal.js';
import { initDeck } from './deck.js';
import Lenis from 'lenis';
import { initBadge } from './logo.js';
import { initCursor } from './cursor.js';
import { initBodyLive } from './body-live.js';
import { noWidows } from './widows.js';

gsap.registerPlugin(ScrollTrigger);
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];

  initCursor(); noWidows(); initBodyLive(document.querySelector('.body-fig'));

  // smooth scroll
  let lenis = null;
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const t = document.querySelector(a.getAttribute('href')); if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -60, duration: 1.6 }); } }));
  }

  // header: solid after the intro, hides on the way down, returns on the way up
  const bar = $('#top-bar'); let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    bar.classList.toggle('solid', y > innerHeight * 0.6);
    bar.classList.toggle('hide', y > innerHeight * 1.2 && y > lastY + 4);
    if (y < lastY - 4) bar.classList.remove('hide');
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // badge
  const badge = initBadge($('#badge'), { reduce });
  if (lenis) lenis.on('scroll', ({ velocity }) => badge.kick(Math.abs(velocity) * 0.04));

  initDeck(document.getElementById('deck'));
  if (reduce) { $('#class-video').setAttribute('controls', ''); return; }

  initSwooshes();
  springText('#statement', { start: 'top 75%', each: 0.012 });
  springText('main h2.display:not(#intro-title), main h3.display');
  const mm = gsap.matchMedia();
  mm.add({ wide: '(min-width: 861px)', narrow: '(max-width: 860px)' }, (ctx) => {
    const { wide } = ctx.conditions;

    // 1. intro: the badge's circle opens into the studio
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#intro', start: 'top top', end: 'bottom bottom', scrub: 1.6 } });
    const r0 = () => { const b = $('#badge').getBoundingClientRect(); return (b.width / 2 / Math.hypot(innerWidth, innerHeight)) * 100 * 1.414; };
    tl.fromTo('.intro-photo', { clipPath: () => `circle(${r0()}% at 50% 50%)` }, { clipPath: 'circle(75% at 50% 50%)', ease: 'power2.inOut', duration: 1 }, 0.12)
      .to('#badge', { scale: 0.55, opacity: 0, ease: 'power2.in', duration: 0.6 }, 0.12)
      .to('.w-hearts', { xPercent: -60, opacity: 0, duration: 0.7 }, 0.05)
      .to('.w-core', { xPercent: 60, opacity: 0, duration: 0.7 }, 0.05)
      .to('.scroll-cue', { opacity: 0, duration: 0.2 }, 0.05)
      .to('.intro-photo img', { scale: 1, duration: 1.3, ease: 'none' }, 0.12)
      .fromTo('.intro-copy', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }, 0.95)
      .to({}, { duration: 0.35 });

    // 3. class film: phone grows in, steps light up, video plays only in view
    const vid = $('#class-video');
    ScrollTrigger.create({ trigger: '.class-film', start: 'top 80%', end: 'bottom top', onToggle: (s) => { if (s.isActive) vid.play().catch(() => {}); else vid.pause(); } });
    gsap.fromTo('.phone', { scale: 0.78, rotate: -4 }, { scale: 1, rotate: 0, ease: 'none', scrollTrigger: { trigger: '.class-film', start: 'top bottom', end: 'top 15%', scrub: true } });
    $$('.step').forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 40%', toggleClass: 'on' }));

    // 5. Ayelet: name rises, creds stagger
    gsap.from('.creds > div', { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.creds', start: 'top 85%' } });

    // 6. community: count to 100, photo parallax
    const c = $('#count'), o = { v: 0 };
    gsap.to(o, { v: 100, duration: 2.2, ease: 'power3.out', onUpdate: () => { c.textContent = Math.round(o.v); }, scrollTrigger: { trigger: '.community', start: 'top 70%' } });
    gsap.fromTo('.community-img img', { objectPosition: '50% 12%' }, { objectPosition: '50% 40%', ease: 'none', scrollTrigger: { trigger: '.community', start: 'top bottom', end: 'bottom top', scrub: true } });

    // 7. body figure floats up
    gsap.from('.body-fig', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.body-band', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    // 9. visit: storefront parallax
    gsap.fromTo('.visit-img', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.visit', start: 'top bottom', end: 'bottom top', scrub: true } });

    // footer wordmark slides in
    gsap.from('.foot-word', { xPercent: 8, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  });
  addEventListener('load', () => ScrollTrigger.refresh());
})();
