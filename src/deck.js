// "Come inside": the studio photos as a loose stack, flipped through like a
// bundle of photos in a message. Drag, swipe, tap or use the arrow keys.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initDeck(deck) {
  if (!deck) return;
  const cards = [...deck.querySelectorAll('.d-card')], n = cards.length;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tilt = cards.map((_, i) => [-5, 4, -2.5, 6, -4.5, 3][i % 6]);
  let order = cards.map((_, i) => i), busy = false;
  const cap = document.getElementById('deck-cap'), count = document.getElementById('deck-count');

  // where each card rests for its depth in the pile (0 = top)
  const rest = (d, i) => ({ x: d * 10, y: d * -12, rotate: d === 0 ? tilt[i] * 0.25 : tilt[i], scale: 1 - d * 0.045, opacity: d > 3 ? 0 : 1 });
  function layout(dur = 0.55) {
    order.forEach((ci, d) => {
      const c = cards[ci]; c.style.zIndex = n - d; c.classList.toggle('top', d === 0);
      c.setAttribute('aria-hidden', String(d !== 0));
      gsap.to(c, { ...rest(d, ci), duration: dur, ease: 'power3.out', overwrite: 'auto' });
    });
    const top = cards[order[0]];
    cap.innerHTML = top.querySelector('figcaption').innerHTML;
    count.textContent = `${cards.indexOf(top) + 1} / ${n}`;
  }
  // fling the top card away, then tuck it under the pile
  function next(dir = -1, from = null) {
    if (busy) return; busy = true;
    const c = cards[order[0]];
    const x = dir * (deck.clientWidth * 0.9 + 120);
    gsap.timeline({ onComplete: () => { busy = false; } })
      .to(c, { x, y: (from?.y || 0) + 40, rotate: dir * 24, duration: reduce ? 0.01 : 0.32, ease: 'power2.in' })
      .add(() => { order.push(order.shift()); c.style.zIndex = 0; layout(0.5); });
  }
  // pull the bottom card back over the top
  function prev() {
    if (busy) return; busy = true;
    const ci = order.pop(), c = cards[ci];
    gsap.set(c, { x: deck.clientWidth * 0.9 + 120, rotate: 24, opacity: 1, zIndex: n + 1 });
    order.unshift(ci); layout(0.5);
    gsap.delayedCall(0.5, () => { busy = false; });
  }

  // drag the top card
  let drag = null;
  deck.addEventListener('pointerdown', (e) => {
    const c = cards[order[0]]; if (busy || !c.contains(e.target)) return;
    drag = { c, x0: e.clientX, y0: e.clientY, t: performance.now(), dx: 0, dy: 0 };
    c.setPointerCapture(e.pointerId);
  });
  deck.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x0; drag.dy = e.clientY - drag.y0;
    gsap.set(drag.c, { x: drag.dx, y: drag.dy * 0.4, rotate: drag.dx * 0.06 });
  });
  const end = () => {
    if (!drag) return;
    const { dx, dy, t } = drag, v = Math.abs(dx) / Math.max(1, performance.now() - t);
    drag = null;
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return next(-1);           // a tap flips to the next photo
    if (Math.abs(dx) > 90 || v > 0.6) return next(Math.sign(dx), { y: dy * 0.4 });
    layout(0.45);                                                        // not far enough: settle back
  };
  deck.addEventListener('pointerup', end); deck.addEventListener('pointercancel', end);
  deck.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(-1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });
  document.getElementById('deck-next')?.addEventListener('click', () => next(-1));
  document.getElementById('deck-prev')?.addEventListener('click', prev);

  // deal the photos onto the table when the section arrives
  layout(0);
  if (!reduce) {
    gsap.set(cards, { y: 420, x: (i) => (i % 2 ? 160 : -160), rotate: (i) => tilt[i] * 4, opacity: 0 });
    ScrollTrigger.create({ trigger: deck, start: 'top 75%', once: true, onEnter: () => {
      [...order].reverse().forEach((ci, k) => {
        const d = order.indexOf(ci);
        gsap.to(cards[ci], { ...rest(d, ci), duration: 0.9, delay: k * 0.12, ease: 'back.out(1.4)' });
      });
    } });
  }
}
