// "Spring-loaded" type: each letter starts stretched like a spring under load,
// then recoils into place with a little overshoot. Plays once, as the line arrives.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

function split(el) {
  const label = document.createElement('span');
  label.className = 'sr'; label.textContent = el.textContent.replace(/\s+/g, ' ').trim();
  const walk = (node) => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType === 1) { if (!ch.classList.contains('sr')) walk(ch); continue; }
      if (ch.nodeType !== 3) continue;
      const frag = document.createDocumentFragment();
      ch.textContent.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.append(' '); return; }
        const word = document.createElement('span'); word.className = 'sp-w';
        for (const c of w) { const s = document.createElement('span'); s.className = 'sp-c'; s.textContent = c; word.append(s); }
        frag.append(word);
      });
      ch.replaceWith(frag);
    }
  };
  walk(el);
  // keep the last two words together so the line never ends on a lone word
  const ws = [...el.querySelectorAll('.sp-w')];
  if (ws.length > 1) {
    const [a, b] = ws.slice(-2);
    if (a.parentNode === b.parentNode && a.nextSibling?.nextSibling === b && !a.nextSibling.textContent.trim()) {
      const pair = document.createElement('span'); pair.className = 'sp-w';
      a.before(pair); pair.append(a, a.nextSibling || '', b);
    }
  }
  // screen readers get the plain sentence, not letter-by-letter spans
  [...el.children].forEach((c) => { if (!c.classList.contains('sr')) c.setAttribute('aria-hidden', 'true'); });
  el.querySelectorAll('.sp-w').forEach((w) => { if (w.parentElement === el) w.setAttribute('aria-hidden', 'true'); });
  el.prepend(label);
  return [...el.querySelectorAll('.sp-c')];
}

export function springText(selector, { start = 'top 82%', each = 0.028 } = {}) {
  document.querySelectorAll(selector).forEach((el) => {
    const chars = split(el);
    const per = Math.min(each, 1.1 / chars.length);
    gsap.set(chars, { yPercent: 70, scaleY: 2.3, scaleX: 0.55, opacity: 0, transformOrigin: '50% 100%' });
    ScrollTrigger.create({ trigger: el, start, once: true, onEnter: () => {
      gsap.to(chars, { opacity: 1, duration: 0.18, stagger: per, ease: 'none' });
      gsap.to(chars, { yPercent: 0, scaleY: 1, scaleX: 1, duration: 1.25, stagger: per, ease: 'elastic.out(1.1, 0.38)' });
    } });
  });
}
