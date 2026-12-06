// node fxshot.mjs <sheet> [page] [times, e.g. 0.3,0.8,1.6] [json opts] : shoots fx/<sheet>_<page>_<t>.png from the lab
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [sheet = 'shapes', page = '0', times = '0.5', opts = '{}', tag = ''] = process.argv.slice(2);
const out = process.env.OUT || '/tmp/fx'; (await import('fs')).mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 800) } });
p.on('pageerror', (e) => console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')));
p.on('console', (m) => { const t = m.text(); if (/GPU stall|GL Driver/.test(t)) return; if (m.type() === 'error' || m.type() === 'warning') console.log('CON', m.type(), t.slice(0, 1200)); });
await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
await p.goto(`http://localhost:${process.env.PORT || 8417}/fxlab.html?bare`);
await p.waitForFunction(() => window.lab, null, { timeout: 30000 });
const pages = await p.evaluate(([s, pg, o]) => lab.sheet(s, pg, o), [sheet, +page, JSON.parse(opts)]);
let t = 0;
for (const at of times.split(',').map(Number)) {
  const n = Math.max(1, Math.round((at - t) * 30)); t = at;
  const ms = await p.evaluate(async (n) => { const t0 = performance.now(); await lab.step(1 / 30, n); return (performance.now() - t0) / n; }, n);
  const f = `${out}/${sheet}${tag}_${page}_${at}.png`; await p.screenshot({ path: f }); console.log(f, 'ms/step', ms.toFixed(1));
}
const errs = await p.evaluate(() => [...new Set(lab.errors)]); if (errs.length) console.log('ERRORS', errs.join('\n'));
console.log('pages', pages);
await b.close();
