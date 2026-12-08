import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [,, base, ...shots] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
for (const s of shots) {
  const [q, out, w = 900, h = 1000] = s.split('|');
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const errs = []; p.on('console', m => { if (m.type() === 'error' || m.type()==='warning') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
  await p.goto(base + q, { waitUntil: 'networkidle' });
  try { await p.waitForFunction('window.ready===true', null, { timeout: 30000 }); } catch {}
  await p.waitForTimeout(800);
  await p.screenshot({ path: out });
  console.log(out, errs.slice(0, 5));
  await p.close();
}
await b.close();
