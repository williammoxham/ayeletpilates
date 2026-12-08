// Visit Aptos artwork, drawn in SVG.
// Three references, not one style:
//  - Richard Diebenkorn's Ocean Park paintings: flat colour planes, charcoal drawing lines left showing,
//    ghosted edges (pentimenti) where a plane was moved.
//  - Hiroshige / Hokusai bokashi: the hand-wiped indigo ombré of a woodblock sky and sea.
//  - David Hockney's California water: loose doubled squiggles of light on blue.
const NS = 'http://www.w3.org/2000/svg';
export const P = {
  navy: '#0c1a33', ink: '#132a4c', deep: '#173a66', blue: '#2f6fae', sky: '#6a9acc', mist: '#a9c8da', pale: '#d8e5ee',
  bone: '#efe4cb', sand: '#ece3d2',
  red: '#e8202e', redDk: '#a3121c', redwood: '#b8141f', bark: '#7a1016', charcoal: '#1d2430',
};

// deterministic randomness so the pictures don't reshuffle on every load
export function rng(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const defs = (id) => `
  <defs>
    <filter id="${id}-rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" result="t"/>
      <feDisplacementMap in="SourceGraphic" in2="t" scale="7" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="${id}-paint" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/>
      <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0" result="g"/>
      <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
      <feBlend in="SourceGraphic" in2="gi" mode="multiply"/>
    </filter>
  </defs>`;

// a bokashi gradient: woodblock printers wiped the block by hand, so the band is uneven and stops short
const bokashi = (id, stops, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;

// Hockney water: short doubled wiggles
function ripples(r, { x0, x1, y0, y1, n, color = '#efe4cb', w = [2.5, 4.5], len = [50, 140], amp = [4, 9], op = [0.35, 0.85] }) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const y = y0 + (y1 - y0) * Math.pow(r(), 1.3), depth = (y - y0) / (y1 - y0);
    const L = (len[0] + r() * (len[1] - len[0])) * (0.6 + depth * 0.8), x = x0 + r() * (x1 - x0 - L);
    const a = amp[0] + r() * (amp[1] - amp[0]), k = 2 + Math.floor(r() * 2), seg = L / (k * 2);
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let j = 0; j < k * 2; j++) d += ` q${(seg / 2).toFixed(1)} ${(j % 2 ? a : -a).toFixed(1)} ${seg.toFixed(1)} 0`;
    const sw = (w[0] + r() * (w[1] - w[0])) * (0.7 + depth * 0.6), o = op[0] + r() * (op[1] - op[0]);
    out += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw.toFixed(1)}" stroke-linecap="round" opacity="${o.toFixed(2)}"/>`;
    if (r() < 0.45) out += `<path d="${d}" transform="translate(${(6 + r() * 10).toFixed(1)} ${(7 + r() * 5).toFixed(1)})" fill="none" stroke="${color}" stroke-width="${(sw * 0.6).toFixed(1)}" stroke-linecap="round" opacity="${(o * 0.6).toFixed(2)}"/>`;
  }
  return out;
}

// a Diebenkorn plane: flat colour, a ghost of where it used to be, roughened edge
const plane = (id, x, y, w, h, fill, ghost = null, extra = '') =>
  (ghost ? `<rect x="${x + ghost[0]}" y="${y + ghost[1]}" width="${w}" height="${h}" fill="none" stroke="${fill}" stroke-width="10" opacity=".28" filter="url(#${id}-rough)"/>` : '') +
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" filter="url(#${id}-rough)" ${extra}/>`;
const line = (x1, y1, x2, y2, w = 2, o = 0.55) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${P.charcoal}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;

function mount(svg, vb, body, par = 'xMidYMid slice') {
  svg.setAttribute('viewBox', vb); svg.setAttribute('preserveAspectRatio', par);
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.innerHTML = body;
}

// HERO: the bay at dusk as an Ocean Park composition
export function drawHero(svg) {
  const id = 'h', r = rng(11);
  mount(svg, '0 0 1600 1000', `${defs(id)}<defs>
      ${bokashi('h-sky', [[0, P.navy], [0.38, P.deep], [0.78, P.blue], [1, P.mist]])}
      ${bokashi('h-sea', [[0, '#3a6ea8'], [0.3, P.deep], [1, P.navy]])}
    </defs>
    <g filter="url(#${id}-paint)">
      <g data-depth="0.15" data-in="top"><rect x="-60" y="-80" width="1720" height="520" fill="url(#h-sky)"/>
        <circle cx="720" cy="440" r="78" fill="${P.red}" filter="url(#${id}-rough)"/></g>
      <g data-depth="0.35" data-in="bottom"><rect x="-60" y="436" width="1720" height="640" fill="url(#h-sea)"/>
        <g class="drift">${ripples(r, { x0: -40, x1: 1640, y0: 470, y1: 1000, n: 46, op: [0.18, 0.55] })}</g></g>
      <g data-depth="0.25" data-in="top"><rect x="-60" y="424" width="1720" height="12" fill="${P.bone}" opacity=".85"/></g>
      <g data-depth="0.55" data-in="right">
        ${plane(id, 1050, 170, 620, 560, P.mist, [-22, -14])}
        ${plane(id, 1120, 610, 560, 150, P.sand)}
        ${plane(id, 1170, 250, 320, 230, P.bone, [14, 10])}
        ${plane(id, 1250, 250, 34, 230, P.sky)}
      </g>
      <g data-depth="0.7" data-in="top">${plane(id, 990, 70, 46, 800, P.red, [8, -30])}</g>
      <g data-depth="0.9" data-in="right">${plane(id, 1500, 108, 46, 46, P.red)}</g>
      <g data-depth="0.45" class="lines">
        ${line(1040, -10, 1040, 1010, 2.2)}${line(960, 170, 1640, 170, 1.6)}${line(1050, 770, 1640, 590, 2)}${line(1110, 730, 1110, 1010, 1.4, 0.35)}
      </g>
    </g>`);
}

// COAST: Seacliff, the cement ship and Rio Del Mar, with the Monterey hills across the bay
export function drawCoast(svg) {
  const id = 'c', r = rng(4);
  mount(svg, '0 0 1000 1000', `${defs(id)}<defs>
      ${bokashi('c-sky', [[0, P.deep], [0.45, P.sky], [1, P.pale]])}
      ${bokashi('c-sea', [[0, P.blue], [0.55, P.deep], [1, P.ink]])}
    </defs>
    <g filter="url(#${id}-paint)">
      <rect width="1000" height="420" fill="url(#c-sky)"/>
      <circle cx="790" cy="170" r="46" fill="${P.red}" filter="url(#${id}-rough)"/>
      <path d="M280 412 C420 360 520 378 640 392 S880 368 1000 384 L1000 420 L280 420Z" fill="#7b8ea6" opacity=".75" filter="url(#${id}-rough)"/>
      <rect y="412" width="1000" height="360" fill="url(#c-sea)"/>
      <g class="drift">${ripples(r, { x0: 260, x1: 1040, y0: 440, y1: 760, n: 46, w: [2, 3.6], len: [30, 110] })}</g>
      <g data-depth="0.25">
        <path d="M470 676 L500 660 L690 654 L694 678 L486 690Z" fill="#6a7079" filter="url(#${id}-rough)"/>
        <path d="M708 656 L900 648 L930 640 L906 672 L712 682Z" fill="#555c66" transform="rotate(-2 800 660)" filter="url(#${id}-rough)"/>
        <rect x="830" y="630" width="34" height="22" fill="#737a84" filter="url(#${id}-rough)"/>
      </g>
      <path d="M0 770 Q250 744 500 766 T1000 758 L1000 1000 L0 1000Z" fill="${P.sand}" filter="url(#${id}-rough)"/>
      <path d="M0 770 Q250 744 500 766 T1000 758" fill="none" stroke="#efe4cb" stroke-width="7" opacity=".8" filter="url(#${id}-rough)"/>
      <g data-depth="0.5">
        <path d="M-20 150 L210 190 L250 300 L300 1010 L-20 1010Z" fill="${P.mist}" filter="url(#${id}-rough)"/>
        ${[260, 380, 520, 690, 860].map((y, i) => `<path d="M-10 ${y} Q120 ${y - 14} ${236 + i * 12} ${y + 8}" stroke="${P.blue}" stroke-width="3" fill="none" opacity=".55"/>`).join('')}
      </g>
      ${line(300, -10, 300, 1010, 2)}${line(-10, 412, 1010, 412, 1.4, 0.4)}
    </g>`);
}

// TRAILS: second-growth redwoods in Nisene Marks, with the fire road climbing through them
export function drawForest(svg) {
  const id = 'f', r = rng(23);
  let trunks = '';
  const layers = [[0.25, 0.4, 16, 24], [0.55, 0.7, 10, 46], [0.95, 1, 6, 86]];
  layers.forEach(([depth, op, n, wmax]) => {
    let g = '';
    for (let i = 0; i < n; i++) {
      const x = -40 + r() * 1080, w = wmax * (0.45 + r() * 0.55), lean = (r() - 0.5) * 10;
      const col = r() < 0.12 ? P.navy : r() < 0.5 ? P.redwood : P.bark;
      g += `<path d="M${x} 1010 L${x + w} 1010 L${x + w * 0.72 + lean} -10 L${x + w * 0.28 + lean} -10Z" fill="${col}" opacity="${op}" filter="url(#${id}-rough)"/>`;
    }
    trunks += `<g data-depth="${depth}">${g}</g>`;
  });
  mount(svg, '0 0 1000 1000', `${defs(id)}<defs>
      ${bokashi('f-air', [[0, P.pale], [0.35, P.mist], [0.7, P.sky], [1, P.deep]])}
      ${bokashi('f-shaft', [[0, '#efe4cb', 0.5], [1, '#efe4cb', 0]])}
    </defs>
    <g filter="url(#${id}-paint)">
      <rect width="1000" height="1000" fill="url(#f-air)"/>
      <path d="M420 -10 L560 -10 L760 1010 L420 1010Z" fill="url(#f-shaft)" opacity=".55"/>
      <path d="M140 -10 L200 -10 L330 1010 L200 1010Z" fill="url(#f-shaft)" opacity=".35"/>
      ${trunks}
      <rect y="900" width="1000" height="110" fill="${P.deep}" filter="url(#${id}-rough)"/>
      <path class="road" d="M40 930 C160 900 200 820 300 800 S420 760 470 690 S600 640 640 560 S760 470 800 400 S900 300 960 250" fill="none" stroke="${P.bone}" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 14" opacity=".95"/>
      <circle cx="40" cy="930" r="11" fill="${P.red}"/><circle cx="960" cy="250" r="11" fill="${P.bone}" stroke="${P.red}" stroke-width="5"/>
      ${line(700, -10, 700, 1010, 1.6, 0.4)}
    </g>`);
}

// a small Ocean Park study for each place card, seeded by its name
const CARD = [[P.mist, P.blue, P.bone], [P.deep, P.mist, P.sand], [P.sky, P.navy, P.bone], [P.sand, P.blue, P.deep], [P.mist, P.redwood, P.navy], [P.bone, P.deep, P.sky]];
export function drawCard(svg, name, i) {
  const r = rng([...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)), id = 'k' + i, [a, b, c] = CARD[i % CARD.length];
  const sx = 80 + r() * 160, sy = 60 + r() * 100, note = r() < 0.5;
  mount(svg, '0 0 400 260', `${defs(id)}<g filter="url(#${id}-paint)">
    <rect width="400" height="260" fill="${a}"/>
    ${plane(id, sx, -10, 420 - sx, sy + 10, b, [-10, 6])}
    ${plane(id, -10, sy + 40 + r() * 40, sx + 10 - 18, 200, c)}
    ${note ? `<rect x="${sx + 30 + r() * 80}" y="${sy + 30 + r() * 60}" width="22" height="22" fill="${P.red}" filter="url(#${id}-rough)"/>` : ''}
    ${line(sx, -10, sx, 270, 1.6, 0.5)}${line(-10, sy + 10, 410, sy - 20 + r() * 50, 1.4, 0.4)}
  </g>`);
}
