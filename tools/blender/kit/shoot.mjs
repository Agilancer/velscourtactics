// Pictures of the kit from the game's camera:  node tools/blender/kit/shoot.mjs <outdir> [family...] [--vc]
// The game must be served (python3 tools/serve.py 8417). One PNG a page: <outdir>/<family>_<n>.jpg
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const args = process.argv.slice(2), vc = args.includes('--vc'), out = args[0];
const kq = args.find((a) => a.startsWith('--keys='));
const cat = JSON.parse(fs.readFileSync(new URL('../../../assets/props/kit/catalog.json', import.meta.url)));
let fams = args.slice(1).filter((a) => !a.startsWith('--'));
if (!fams.length) fams = [...new Set(cat.map((c) => c.family))];
if (kq) fams = ['pick'];
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1800, height: 1250 } });
pg.on('console', (m) => { if (m.type() === 'error') console.log('page:', m.text()); });
pg.on('pageerror', (e) => console.log('page error:', e.message));
for (const f of fams) {
  for (let p = 0, n = 1; p < n; p++) {
    await pg.goto(`http://localhost:8417/tools/blender/kit/sheet.html?${kq ? 'keys=' + kq.slice(7) : 'family=' + f}&page=${p}${vc ? '&vc=1' : ''}`);
    await pg.waitForFunction('window.done === true', null, { timeout: 120000 });
    n = await pg.evaluate('window.pages');
    const name = `${out}/${f}_${p}${vc ? '_vc' : ''}.jpg`;
    await pg.screenshot({ path: name, type: 'jpeg', quality: 88 });
    console.log(name);
  }
}
await b.close();
