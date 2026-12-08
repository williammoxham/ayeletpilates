import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [,, url, w, h, ...pairs] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', e => errs.push(String(e)));
await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(3500);
for (const pr of pairs) { const [sel, out, click] = pr.split('|');
  if (sel !== 'top') await p.evaluate(s => document.querySelector(s).scrollIntoView(), sel); else await p.evaluate(() => scrollTo(0,0));
  if (click) { await p.evaluate(c => document.querySelector(c).click(), click); }
  await p.waitForTimeout(2600); await p.screenshot({ path: out }); }
console.log(errs); await b.close();
