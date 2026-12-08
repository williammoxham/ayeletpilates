// No widows: the last two words of every paragraph, list item and caption stay together,
// so a single word never sits alone on the last line. CSS text-wrap: pretty does the same where
// browsers support it; this covers the rest, including text the pages write in later.
const SEL = 'p, li, dd, figcaption, label, h4, blockquote';
const NB = ' ';

function fix(el) {
  if (el.closest('svg, #statement, .sp-w')) return;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  for (let i = nodes.length - 1; i >= 0; i--) {
    const t = nodes[i], v = t.nodeValue, trimmed = v.replace(/\s+$/, '');
    if (!trimmed) continue;
    const k = trimmed.lastIndexOf(' ');
    if (k > 0) { t.nodeValue = trimmed.slice(0, k) + NB + trimmed.slice(k + 1) + v.slice(trimmed.length); return; }
    if (/\S\s*$/.test(trimmed) && i > 0) {
      // the last text is one word (often a link): glue it to the space before it
      const prev = nodes[i - 1], pv = prev.nodeValue;
      if (/ $/.test(pv)) { prev.nodeValue = pv.replace(/ $/, NB); return; }
    }
    return;
  }
}

export function noWidows(root = document) {
  root.querySelectorAll(SEL).forEach(fix);
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.matches(SEL)) fix(n);
      n.querySelectorAll?.(SEL).forEach(fix);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
