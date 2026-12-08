import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [,, ...jobs] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
for (const j of jobs) {
  const [q, out] = j.split('|'); const u = new URLSearchParams(q);
  const p = await b.newPage({ viewport: { width: +u.get('w'), height: +u.get('h') } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://localhost:5173/tools/render.html?' + q, { waitUntil: 'networkidle' });
  await p.waitForFunction('window.ready===true', null, { timeout: 170000 });
  await p.screenshot({ path: out, type: out.endsWith('.jpg') ? 'jpeg' : 'png', quality: out.endsWith('.jpg') ? 88 : undefined });
  console.log(out, errs); await p.close();
}
await b.close();
