// Ayelet's map of Aptos: an illustrated, not-to-scale map with one pin per neighbourhood,
// a list of places, and a pop-up card for each. On the live site the card also shows a
// Google Maps embed of the exact spot; inside the preview frame, outside embeds are blocked,
// so the card shows the drawn map instead.
import { P } from './aptos-art.js';

// pins sit roughly where each area is (north up, the bay to the south-west)
const AREAS = {
  cabrillo: { x: 120, y: 96, name: 'Cabrillo College' },
  nisene: { x: 500, y: 96, name: 'Nisene Marks' },
  statepark: { x: 250, y: 236, name: 'State Park Drive' },
  village: { x: 430, y: 214, name: 'Aptos Village' },
  rdm: { x: 610, y: 286, name: 'Deer Park' },
  seacliff: { x: 230, y: 372, name: 'Seacliff', ly: 50, sea: 1 },
  rdmbeach: { x: 480, y: 432, name: 'Rio Del Mar beach', ly: 50, sea: 1 },
  manresa: { x: 880, y: 700, name: 'Manresa', ly: 50, sea: 1 },
  seascape: { x: 700, y: 470, name: 'Seascape' },
  hills: { x: 840, y: 150, name: 'Wine country' },
  eastsoquel: { x: 720, y: 236, name: 'Soquel Dr east' },
};
const KIND = { coffee: 'Coffee & treats', drink: 'Wine & brews', dine: 'Dinner', shop: 'Shop', outdoors: 'Beach & trail' };

export const PLACES = [
  { n: 'Cat & Cloud', k: 'coffee', a: 'village', addr: '10 Parade St, Aptos', t: 'A local roaster with big, bright windows. Get the mocha.' },
  { n: "Norma Jean's Coffee", k: 'coffee', a: 'village', addr: '8043 Soquel Dr, Aptos', t: 'A relaxed café that bakes its own pastries.' },
  { n: "Peet's Coffee", k: 'coffee', a: 'rdm', addr: 'Deer Park Shopping Center, 783 Rio Del Mar Blvd', t: 'Downstairs in Deer Park, for the coffee on the way up to class.', q: "Peet's Coffee 783 Rio Del Mar Blvd Aptos" },
  { n: 'Emilie and the Frenchies', k: 'coffee', a: 'cabrillo', addr: '7564 Soquel Dr, Aptos', t: 'Two friends from Nice brought a real French café to Aptos: madeleines, strawberry tarts, tartines and coffee imported from France.' },
  { n: 'Pacific Coffee Roasting Co.', k: 'coffee', a: 'cabrillo', addr: '7564 Soquel Dr, Aptos', t: 'A local roaster and a true hideout of a coffee shop, with Companion Bakeshop pastries a few doors down.', q: 'Pacific Coffee Roasting Company Aptos' },
  { n: 'California Coffee', k: 'coffee', a: 'eastsoquel', addr: '9105 Soquel Dr, Aptos', t: 'A small neighborhood spot locals love, tucked away on the east end of Soquel Drive.' },
  { n: 'The Penny Ice Creamery', k: 'coffee', a: 'village', addr: '141 Aptos Village Way, Aptos', t: 'Ice cream made from scratch with seasonal, organic local ingredients. You earned it.' },
  { n: 'Sno-White Drive-In', k: 'coffee', a: 'statepark', addr: '223 State Park Dr, Aptos', t: 'A 1950s burger stand near Seacliff, famous for soft serve and shakes.' },
  { n: 'Charmant Vineyards', k: 'drink', a: 'hills', addr: '800 Larsen Rd, Aptos', t: 'A small family winery in the hills above town, all about Pinot Noir, farmed sustainably and made with a light hand. Tastings are on Saturdays and seats are limited, so book ahead.' },
  { n: 'Storrs Winery & Vineyards', k: 'drink', a: 'hills', addr: '1560 Pleasant Valley Rd, Aptos', t: 'Award-winning Santa Cruz Mountains wines from an organically farmed estate in Corralitos. Open weekends; check their site for hours.' },
  { n: 'Sante Arcangeli Family Wines', k: 'drink', a: 'village', addr: 'Aptos Village', t: 'A family winery known for Pinot Noir, with a tasting room right in the Village. An easy glass after a beach walk.', q: 'Sante Arcangeli Family Wines Aptos' },
  { n: 'Cantine WinePub', k: 'drink', a: 'village', addr: 'Aptos Village', t: 'A relaxed wine and beer bar with tapas, good for a long, lingering evening.', q: 'Cantine WinePub Aptos' },
  { n: 'Other Brother Beer Co.', k: 'drink', a: 'village', addr: '10 Parade St, Aptos', t: "The Seaside brewery's Aptos taproom, with 22 taps and great sandwiches. Their Tropic Desert sour won bronze at the 2025 World Beer Cup." },
  { n: 'Parish Publick House', k: 'drink', a: 'village', addr: 'Aptos Village', t: 'A cozy pub with rotating taps, cocktails and burgers.' },
  { n: 'Aptos St. BBQ', k: 'drink', a: 'village', addr: 'Aptos Village', t: 'Meat smoked over California oak, local beer on tap and live blues on the patio.' },
  { n: 'Cavalletta', k: 'dine', a: 'eastsoquel', addr: '9067 Soquel Dr, Aptos', t: 'Casual but refined Italian from chef Nick Sherman: house-made pasta, everything else out of the wood-fired oven, and local ingredients throughout. Get the Cavalletta Caesar. Open Thursday to Monday.' },
  { n: 'The Hideout', k: 'dine', a: 'eastsoquel', addr: '9051 Soquel Dr, Aptos', t: 'Its owners call it the Cheers of Aptos: a remodeled 1920s house with a full bar, a patio and generous comfort food. Try the salmon risotto.' },
  { n: 'Bittersweet Bistro', k: 'dine', a: 'rdm', addr: '787 Rio Del Mar Blvd, Aptos (Deer Park)', t: 'Right at Deer Park, steps from my studio: a cozy, upscale dining room and patio with seasonal, farm-to-table cooking and seafood. Perfect for date night.' },
  { n: 'Fawn Pizza & Vinyl Bar', k: 'dine', a: 'rdm', addr: '783 Rio Del Mar Blvd, Suite 45 (Deer Park)', t: 'My upstairs neighbor at Deer Park: thin-crust Neapolitan-style pizza and DJ-curated vinyl, modeled on the listening bars of Japan. Family-friendly, and great after an evening class.' },
  { n: 'Dos Pescados', k: 'dine', a: 'seascape', addr: 'Seascape Village, Aptos', t: 'Coastal Mexican cooking with views of the Pacific, a few minutes from the beach.', q: 'Dos Pescados Aptos' },
  { n: 'Mentone', k: 'dine', a: 'village', addr: '174 Aptos Village Way, Aptos', t: "Chef David Kinch's Italian-Californian restaurant, wood-fired pizza and handmade pasta from the chef behind Manresa in Los Gatos. It's a Bib Gourmand in the 2026 Michelin Guide. Start with a frozen Aperol spritz, end with the gelato." },
  { n: 'Persephone', k: 'dine', a: 'village', addr: '7945 Soquel Dr, Aptos', t: 'A farm-to-table cottage with a seasonal menu that changes with whatever local farms bring in, and a well-regarded wine list. My pick for a special night; reserve ahead.' },
  { n: 'Venus Spirits Beachside', k: 'dine', a: 'rdmbeach', addr: '131 Esplanade, Aptos', t: 'Steps from the sand on the Rio Del Mar esplanade: sand dabs, lobster and Low Country flavors, with cocktails made from Venus\'s own Santa Cruz spirits. Come for the sunset.' },
  { n: "Sevy's Bar + Kitchen", k: 'dine', a: 'statepark', addr: 'Seacliff Inn, Aptos', t: 'Contemporary California cooking at the Seacliff Inn, with a dog-friendly patio and a full bar.', q: "Sevy's Bar + Kitchen Aptos" },
  { n: 'Sanderlings', k: 'dine', a: 'seascape', addr: '1 Seascape Resort Dr, Aptos', t: 'Seascape Resort\'s dining room on the bluff, with California farm-to-table cooking and a long view over the bay. Lovely for brunch, too.' },
  { n: 'Deluxe Foods of Aptos', k: 'shop', a: 'rdm', addr: 'Deer Park Shopping Center, 783 Rio Del Mar Blvd', t: 'Not your usual supermarket: a one-of-a-kind local grocery downstairs from my studio. Grab beach picnic supplies on your way down the hill.', q: 'Deluxe Foods of Aptos' },
  { n: 'New Leaf Community Market', k: 'shop', a: 'village', addr: 'Aptos Village', t: 'Grab picnic supplies for the beach.' },
  { n: 'The Warmth Company', k: 'shop', a: 'village', addr: 'Aptos Village', t: 'Home goods and gifts.' },
  { n: 'Calicoastal Boutique', k: 'shop', a: 'village', addr: 'Aptos Village', t: 'Beachy clothing and things for the home.' },
  { n: 'Jet Set Bohemian', k: 'shop', a: 'village', addr: 'Aptos Village', t: 'Designer consignment, always worth a look.' },
  { n: 'Magnolia Fine Gifts & Gallery', k: 'shop', a: 'village', addr: 'Aptos Village', t: 'Gifts and local art.' },
  { n: 'Sock Shop and Shoe Company', k: 'shop', a: 'village', addr: 'Aptos Village', t: 'Socks and shoes, with a sense of humour.' },
  { n: 'Garrett Jewelers', k: 'shop', a: 'seascape', addr: 'Seascape Village, Aptos', t: 'Fine jewelry in Seascape Village.', q: 'Garrett Jewelers Aptos' },
  { n: 'Cinnamon Bay Clothing', k: 'shop', a: 'seascape', addr: 'Seascape Village, Aptos', t: 'Easy coastal clothing in Seascape Village.', q: 'Cinnamon Bay Clothing Aptos' },
  { n: 'Seascape Flowers', k: 'shop', a: 'seascape', addr: 'Seascape Village, Aptos', t: 'Flowers for any occasion, just up from the beach.', q: 'Seascape Flowers Aptos' },
  { n: 'Aptos Farmers Market', k: 'shop', a: 'cabrillo', addr: '6500 Soquel Dr, Aptos (Cabrillo College)', t: 'Saturdays 8 am to noon, all year round.', q: 'Aptos Farmers Market Cabrillo College' },
  { n: 'Seacliff State Beach', k: 'outdoors', a: 'seacliff', addr: 'State Park Dr, Aptos', t: 'Walk out to the S.S. Palo Alto, the concrete ship beached here in 1930.' },
  { n: 'Rio Del Mar beach', k: 'outdoors', a: 'rdmbeach', addr: 'Rio Del Mar Blvd, Aptos', t: 'The long esplanade, soft waves for learners and bonfires at sunset.', q: 'Rio Del Mar State Beach Aptos' },
  { n: 'Manresa State Beach', k: 'outdoors', a: 'manresa', addr: 'San Andreas Rd, La Selva Beach', t: 'Wide, wild and powerful. For strong surfers only.' },
  { n: 'The Forest of Nisene Marks', k: 'outdoors', a: 'nisene', addr: 'Aptos Creek Rd, Aptos', t: 'Redwood trails, Five Finger Falls and the fire road climb.', q: 'The Forest of Nisene Marks State Park' },
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mapsUrl = (p) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.q || `${p.n}, ${p.addr.includes('Aptos') || p.addr.includes('La Selva') ? p.addr : 'Aptos, CA'}`)}`;
// framed = we're inside the preview's sandbox, where outside iframes can't load
const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();

// drawn like the anatomy plates: sepia ink on parchment, hatched sea, little ink trees,
// italic Bodoni labels, red ink only for the places themselves
const INK = '#4a2f1c', PAPER = '#efe4cb';
function rnd(seed) { let x = seed; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); }
function drawMap(svg) {
  svg.setAttribute('viewBox', '0 0 1000 800');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const r = rnd(7);
  const coast = 'M-10 335 C100 345 170 365 230 388 S400 430 480 448 S640 520 720 580 S850 690 900 718 L1010 790';
  // engraved sea: horizontal strokes, denser and darker further from shore
  let sea = '';
  for (let y = 350; y < 810; y += 9) {
    const k = (y - 340) / 470;
    for (let x = -10; x < 1010; x += 60 + r() * 50) {
      const len = 20 + r() * 50 * (0.6 + k);
      sea += `<path d="M${x.toFixed(0)} ${(y + r() * 3).toFixed(1)} q${(len / 2).toFixed(0)} ${(-1.5 - r() * 2).toFixed(1)} ${len.toFixed(0)} 0" stroke-width="${(0.6 + k * 0.9).toFixed(2)}" opacity="${(0.25 + k * 0.5).toFixed(2)}"/>`;
    }
  }
  // redwoods: tiny ink conifers scattered over the hills and Nisene
  const tree = (x, y, h) => `<path d="M${x} ${y} l${h * 0.32} ${h} M${x} ${y} l${-h * 0.32} ${h} M${x} ${y + h * 0.35} l${h * 0.22} ${h * 0.2} M${x} ${y + h * 0.35} l${-h * 0.22} ${h * 0.2} M${x} ${y} v${h * 1.15}"/>`;
  let trees = '';
  for (let i = 0; i < 140; i++) {
    const x = 330 + r() * 640, y = -6 + r() * 170;
    if (Math.hypot(x - 840, y - 150) < 70 || Math.hypot(x - 500, y - 96) < 40) continue;
    trees += tree(x.toFixed(0), y.toFixed(0), 12 + r() * 12);
  }
  // vineyard rows around wine country
  let vines = '';
  for (let i = 0; i < 9; i++) vines += `<path d="M${790 + i * 4} ${190 + i * 11} l120 -26" stroke-dasharray="2 5"/>`;
  // hill contours, hatched on one side like a da Vinci landscape study
  const hills = [[300, 230, 160], [610, 240, 140], [140, 160, 130], [900, 300, 120]].map(([x, y, w]) =>
    `<path d="M${x - w} ${y} q${w} ${-w * 0.42} ${w * 2} 0" stroke-width="1.3"/>` +
    Array.from({ length: 7 }, (_, j) => `<path d="M${x + 10 + j * 12} ${y - w * 0.3 + j * 4} l9 ${12 - j}" stroke-width=".8" opacity=".6"/>`).join('')).join('');
  const pins = Object.entries(AREAS).map(([id, a]) => `
    <g class="pin${a.sea ? ' sea' : ''}" data-a="${id}" transform="translate(${a.x} ${a.y})">
      <circle r="22" class="pin-halo"/><circle r="9" class="pin-dot"/><circle r="15" class="pin-ring"/>
      <text y="${a.ly || -28}" text-anchor="middle">${esc(a.name)}</text>
    </g>`).join('');
  svg.innerHTML = `<defs>
      <radialGradient id="m-paper" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#f6eedb"/><stop offset=".6" stop-color="${PAPER}"/><stop offset="1" stop-color="#dcc8a0"/></radialGradient>
      <filter id="m-grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .12 0 0 0 .14 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
      <clipPath id="m-seaclip"><path d="${coast} L1010 810 L-10 810Z"/></clipPath>
    </defs>
    <rect width="1000" height="800" fill="url(#m-paper)"/>
    <rect width="1000" height="800" filter="url(#m-grain)"/>
    <rect x="14" y="14" width="972" height="772" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="1.5"/>
    <g fill="none" stroke="${INK}" stroke-linecap="round" clip-path="url(#m-seaclip)">${sea}</g>
    <path d="${coast}" fill="none" stroke="${INK}" stroke-width="2.4"/>
    <path d="${coast}" fill="none" stroke="${INK}" stroke-width="1" opacity=".45" transform="translate(0 9)"/>
    <g fill="none" stroke="${INK}" stroke-linecap="round" opacity=".55">${hills}</g>
    <g fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round" opacity=".5">${trees}</g>
    <g fill="none" stroke="${INK}" stroke-width="1.4" opacity=".55">${vines}</g>
    <path d="M-10 290 C120 292 250 296 380 300 S560 312 640 330 S820 450 1010 600" fill="none" stroke="${INK}" stroke-width="2.2" opacity=".7"/>
    <path d="M-10 296 C120 298 250 302 380 306 S560 318 638 337 S818 457 1010 607" fill="none" stroke="${INK}" stroke-width="1" opacity=".45"/>
    <text x="800" y="458" class="road" transform="rotate(38 800 458)">Highway 1</text>
    <path d="M-10 70 C60 80 100 92 140 110 S300 190 430 214 S560 250 610 286" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="7 5" opacity=".6"/>
    <text x="190" y="146" class="road" transform="rotate(26 190 146)">Soquel Dr</text>
    <path d="M500 110 C480 160 450 190 436 214 S450 360 480 432" fill="none" stroke="${INK}" stroke-width="1.3" opacity=".55"/>
    <path d="M505 112 C486 162 456 192 442 214 S456 360 486 430" fill="none" stroke="${INK}" stroke-width=".8" opacity=".35"/>
    <text x="468" y="330" class="creek" transform="rotate(78 468 330)">Aptos Creek</text>
    <text x="150" y="650" class="bay">Monterey Bay</text>
    <g class="compass" transform="translate(70 500)" fill="none" stroke="${INK}">
      <circle r="34" stroke-width="1"/><circle r="28" stroke-width=".6"/>
      <path d="M0 -44 L7 0 L0 44 L-7 0Z M-44 0 L0 6 L44 0 L0 -6Z" fill="${PAPER}" stroke-width="1.2"/>
      <path d="M0 -44 L7 0 L-7 0Z" fill="${INK}" stroke="none"/>
      <text y="-52" text-anchor="middle">N</text>
    </g>
    ${pins}
    <g class="me" transform="translate(${AREAS.rdm.x + 26} ${AREAS.rdm.y + 4})"><path d="M0 0 h18" stroke="#c8201f" stroke-width="1.5"/><text x="24" y="6">my studio</text></g>
    <text x="40" y="770" class="fig">Fig. III <tspan>Aptos, as I walk it</tspan></text>`;
}

export function initPlaceMap() {
  const svg = document.getElementById('art-map'), list = document.getElementById('place-list');
  if (!svg || !list) return;
  drawMap(svg);
  list.innerHTML = PLACES.map((p, i) => `<li data-k="${p.k}"><button type="button" data-i="${i}">
      <span class="pl-n">${esc(p.n)}</span><span class="pl-k">${esc(KIND[p.k])} · ${esc(AREAS[p.a].name)}</span></button></li>`).join('');

  const pop = document.getElementById('pop'), $ = (id) => document.getElementById(id);
  let last = null;
  function open(i, from) {
    const p = PLACES[i];
    $('pop-kind').textContent = KIND[p.k]; $('pop-title').textContent = p.n;
    $('pop-where').textContent = p.addr; $('pop-text').textContent = p.t;
    $('pop-dir').href = mapsUrl(p); $('pop-rev').href = mapsUrl(p);
    const m = $('pop-map');
    m.innerHTML = framed ? '' : `<iframe title="Map of ${esc(p.n)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(p.q || `${p.n}, Aptos, CA`)}&output=embed"></iframe>`;
    m.hidden = framed;
    svg.querySelectorAll('.pin').forEach((g) => g.classList.toggle('on', g.dataset.a === p.a));
    list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(+b.dataset.i === i)));
    pop.hidden = false; last = from; $('pop-x').focus({ preventScroll: true });
  }
  function close() { pop.hidden = true; svg.querySelectorAll('.pin').forEach((g) => g.classList.remove('on')); last?.focus({ preventScroll: true }); }
  list.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) open(+b.dataset.i, b); });
  // a pin opens the first visible place in that area and filters the list to it
  svg.addEventListener('click', (e) => {
    const g = e.target.closest('.pin'); if (!g) return;
    const i = PLACES.findIndex((p, j) => p.a === g.dataset.a && !list.children[j].hidden);
    if (i >= 0) open(i, list.querySelector(`button[data-i="${i}"]`));
  });
  $('pop-x').addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) close(); });

  document.querySelectorAll('.map-filters button').forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.f;
    document.querySelectorAll('.map-filters button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    [...list.children].forEach((li) => { li.hidden = f !== 'all' && li.dataset.k !== f; });
    const live = new Set(PLACES.filter((p) => f === 'all' || p.k === f).map((p) => p.a));
    svg.querySelectorAll('.pin').forEach((g) => g.classList.toggle('dim', !live.has(g.dataset.a)));
  }));
}
