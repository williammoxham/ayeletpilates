import './base.css';
import './atlas.css';
import { initCursor } from './cursor.js';
import { noWidows } from './widows.js';
initCursor(); noWidows();
import { initSwooshes } from './swooshes.js';
import { springText } from './reveal.js';
initSwooshes();
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) springText('#atlas-title, #why-title', { start: 'top 95%' });
import { Viewer } from './viewer.js';
import { ITEMS, REGIONS, LENSES, WHY } from './data.js';

{
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // atlas
  let region = 'core', selected = null;
  const wrap = $('.atlas-stage-wrap'), tip = $('#tip');
  const atlas = new Viewer($('#atlas-stage'), {
    mode: 'full',
    onSelect: (id) => choose(id === selected ? null : id),
    onHover: (id, e) => {
      if (!id) { tip.hidden = true; return; }
      const r = wrap.getBoundingClientRect();
      tip.textContent = ITEMS[id]?.name || id; tip.hidden = false;
      tip.style.left = e.clientX - r.left + 'px'; tip.style.top = e.clientY - r.top + 'px';
    },
  });
  atlas.init().then(() => { $('#loading').hidden = true; window.ready = true; window.atlas = atlas; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) atlas.spin(0.45, 6000); })
    .catch((e) => { $('#loading').textContent = 'The 3D figure needs WebGL, which this browser has turned off.'; console.error(e); });

  function renderRegions() {
    $('#regions').innerHTML = REGIONS.map((r) => `<button type="button" role="tab" id="tab-${r.id}" aria-selected="${r.id === region}" data-region="${r.id}">${esc(r.name)}</button>`).join('');
  }
  function renderChips() {
    const ids = Object.keys(ITEMS).filter((k) => ITEMS[k].region === region);
    $('#chips').innerHTML = ids.map((k) => `<button type="button" id="chip-${k}" data-id="${k}" aria-pressed="${k === selected}">${esc(ITEMS[k].name)}</button>`).join('');
  }
  function renderInfo() {
    const it = ITEMS[selected];
    if (!it) {
      $('#info').innerHTML = `<h3>Choose a structure</h3><p>Tap the figure or pick a muscle above and I'll tell you about it. Drag to turn the body, pinch or scroll to zoom.</p>`;
      return;
    }
    $('#info').innerHTML = `<h3>${esc(it.name)}</h3><p class="also">${esc(it.also)}</p>
      <h4>What it does</h4><p>${esc(it.does)}</p>
      <h4>How we strengthen it in class</h4><p>${esc(it.pilates)}</p>
      <h4>Ask me for these</h4><ul>${it.moves.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
      <h4>Joints &amp; connective tissue</h4><p>${esc(it.joints)}</p>`;
  }
  function choose(id) {
    selected = id;
    if (id && ITEMS[id].region !== region) { region = ITEMS[id].region; renderRegions(); }
    if (id) { setSkin(false); if (mode !== 'explore') setMode('explore'); }
    if (id) {
      const layer = ITEMS[id].region === 'bones' ? 'bone' : ITEMS[id].region === 'tissue' ? 'ligament' : null;
      if (layer && !atlas.layers[layer]) { atlas.setLayer(layer, true); $('#L-' + layer).checked = true; }
    }
    renderChips(); renderInfo();
    atlas.lens(null); $('#legend').hidden = true; setNotes(id ? [id] : []);
    if (mode === 'explore') fig.innerHTML = id ? `Fig. VII <span>${esc(ITEMS[id].name)}</span>` : 'Fig. VII <span>The body, layer by layer</span>';
    atlas.select(id);
  }
  $('#regions').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    region = b.dataset.region; renderRegions(); renderChips();
    const first = Object.keys(ITEMS).find((k) => ITEMS[k].region === region);
    choose(first);
  });
  $('#regions').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = REGIONS.findIndex((r) => r.id === region), n = REGIONS[(i + (e.key === 'ArrowRight' ? 1 : REGIONS.length - 1)) % REGIONS.length];
    region = n.id; renderRegions(); renderChips(); choose(Object.keys(ITEMS).find((k) => ITEMS[k].region === region));
    $('#tab-' + region).focus();
  });
  $('#chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) choose(b.dataset.id === selected ? null : b.dataset.id); });
  function setSkin() {}

  // hand-lettered notes beside the drawing, with leader lines to each structure
  const notesEl = $('#notes'), linesEl = $('#notes-lines');
  let noteIds = [];
  function setNotes(ids) {
    noteIds = ids.filter((id) => ITEMS[id]);
    notesEl.innerHTML = noteIds.map((id) => `<span data-id="${id}">${esc(ITEMS[id].name)}</span>`).join('');
  }
  function drawNotes() {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (!noteIds.length || w < 560) { linesEl.innerHTML = ''; notesEl.style.display = 'none'; return; }
    notesEl.style.display = '';
    const pts = noteIds.map((id) => ({ id, p: atlas.project(id) })).filter((o) => o.p && o.p.front);
    const cols = { l: [], r: [] };
    pts.forEach((o) => cols[o.p.x < w / 2 ? 'l' : 'r'].push(o));
    let svg = '';
    for (const side of ['l', 'r']) {
      const col = cols[side].sort((a, b) => a.p.y - b.p.y);
      let last = 70;
      col.forEach((o) => { o.y = Math.max(o.p.y, last + 30); last = o.y; });
      const over = last - (h - 80); if (over > 0) col.forEach((o) => { o.y -= over; });
      col.forEach((o) => {
        const el = notesEl.querySelector(`[data-id="${o.id}"]`); if (!el) return;
        const lx = side === 'l' ? 26 : w - 26;
        el.style.transform = `translate(${side === 'l' ? lx : lx - el.offsetWidth}px, ${o.y - 12}px)`;
        el.style.opacity = 1;
        const ex = side === 'l' ? lx + el.offsetWidth + 8 : lx - el.offsetWidth - 8;
        svg += `<path d="M${ex} ${o.y} C ${(ex + o.p.x) / 2} ${o.y}, ${(ex + o.p.x) / 2} ${o.p.y}, ${o.p.x} ${o.p.y}"/><circle cx="${o.p.x}" cy="${o.p.y}" r="2.6"/>`;
      });
    }
    noteIds.forEach((id) => { if (!pts.find((o) => o.id === id)) { const el = notesEl.querySelector(`[data-id="${id}"]`); if (el) el.style.opacity = 0; } });
    linesEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
    linesEl.innerHTML = svg;
  }
  atlas.onFrame = drawNotes;
  const fig = $('#fig');
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

  // lenses: what Pilates trains vs a typical gym routine
  let mode = 'why', lens = LENSES[0].id;
  const compare = $('#compare');
  $('#lenses').innerHTML = LENSES.map((l) => `<button type="button" data-lens="${l.id}" aria-pressed="false" style="--lc:${l.color}">${esc(l.name)}</button>`).join('');
  function showLens(id, { peel = true } = {}) {
    lens = id; const L = LENSES.find((l) => l.id === id);
    document.querySelectorAll('#lenses button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lens === id)));
    $('#lens-info').innerHTML = `<h3>${esc(L.title)}</h3>
      <div class="vs"><div class="vs-p"><h4>In my classes</h4><p>${esc(L.pilatesText)}</p></div>
      <div class="vs-g"><h4>In typical weightlifting</h4><p>${esc(L.gymText)}</p></div></div>
      <p class="life"><span>Why it matters for life</span>${esc(L.life)}</p>`;
    atlas.lens(L.pilates, compare.checked ? L.gym : []);
    $('#legend').hidden = false; $('#legend').classList.toggle('solo', !compare.checked || !L.gym.length);
    selected = null; atlas.frame(L.pilates.concat(L.gym), L.view || 'front');
    setNotes(L.pilates);
    fig.innerHTML = `Fig. ${ROMAN[LENSES.indexOf(L)]} <span>${esc(L.name)}</span>`;
    document.querySelector('.atlas').style.setProperty('--lens', L.color);
  }
  $('#lenses').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) showLens(b.dataset.lens); });
  compare.addEventListener('change', () => showLens(lens, { peel: false }));
  function setMode(m) {
    mode = m;
    $('#mode-why').setAttribute('aria-selected', String(m === 'why'));
    $('#mode-explore').setAttribute('aria-selected', String(m === 'explore'));
    $('#panel-why').hidden = m !== 'why'; $('#panel-explore').hidden = m !== 'explore';
    if (m === 'why') { showLens(lens); }
    else { atlas.lens(null); $('#legend').hidden = true; setNotes(selected ? [selected] : []); fig.innerHTML = 'Fig. VII <span>The body, layer by layer</span>'; }
  }
  $('#mode-why').addEventListener('click', () => setMode('why'));
  $('#mode-explore').addEventListener('click', () => setMode('explore'));
  showLens(lens, { peel: false });
  $('#why-grid').innerHTML = WHY.map((w, i) => `<div class="why-card" style="--wc:${['#d8222a', '#2f6fae', '#0c1a33', '#b8141f'][i % 4]}"><span class="n">0${i + 1}</span><h3>${esc(w.k)}</h3><p>${esc(w.t)}</p></div>`).join('');

  document.querySelectorAll('.layers input').forEach((i) => i.addEventListener('change', () => atlas.setLayer(i.dataset.layer, i.checked)));
  document.querySelectorAll('.views button').forEach((b) => b.addEventListener('click', () => {
    atlas.view(b.dataset.view);
  }));
  renderRegions(); renderChips(); renderInfo();
}
