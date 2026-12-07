// How heavy a frame is, scene by scene, in a headless browser: the game's own frame (Game.update: the world, the
// figures, the render) timed on the CPU and again with the GPU waited for, and what three.js was asked to draw.
//   python3 tools/serve.py 8417 &      then      node tools/perf.mjs
//   SCENES=hollow,battle   only those    FRAMES=240 frames timed on the CPU (at a quarter of the pixels, the GPU never waited on)
//   GFRAMES=12 frames timed at full size with the GPU waited for         PROFILE=1   the hottest functions (of the CPU frames)
//   OUT=file.json          the numbers kept, to compare a later run against (BASE=file.json prints the change)
//   ALLOC=20               what the timed frames made new (the garbage collector's work), by where it was made
//   PORTS=8420,8421 ROUNDS=3   two builds (each served from its own folder) measured in turn, scene by scene, the
//                              change printed: what else the machine is doing then weighs on both alike
// The numbers are SwiftShader's (the GPU drawn in software), so the GPU column is the fill and the shaders' cost far
// slower than a real card would be: read it against another run of this, not against a phone.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const PORTS = (process.env.PORTS || process.env.PORT || '8417').split(','), ROUNDS = +(process.env.ROUNDS || 1), FRAMES = +(process.env.FRAMES || 240), GFRAMES = +(process.env.GFRAMES || 12);
const ALL = ['hollow', 'pines', 'battle', 'glasssea', 'karnhold', 'deeps', 'carrow', 'ashenplane', 'longdark@3'];
const SCENES = process.env.SCENES ? process.env.SCENES.split(',') : ALL;

const { chromium } = await import(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright/index.mjs');
// (lavapipe, Mesa's Vulkan on the CPU, where the machine has it: many times quicker than SwiftShader. The browser's own
// wrapper reads CHROMIUM_WEBGL_RENDERER and puts its switches in; SWIFT=1 keeps SwiftShader.)
if (!process.env.SWIFT && existsSync('/opt/lavapipe/lvp_icd.json')) { process.env.CHROMIUM_WEBGL_RENDERER = process.env.PERF_GL || 'lavapipe'; process.env.CHROMIUM_LAVAPIPE_THREADS ||= '2'; }   // (the machine may name another: this wins; two threads to draw with)
const b = await chromium.launch({ env: { ...process.env }, args: process.env.CHROMIUM_WEBGL_RENDERER ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const T0 = Date.now(), say = (...a) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0)}s]`, ...a);
// one page a build (PORTS=8420,8421: each served from its own folder), the scenes measured by each in turn, ROUNDS
// times over, so whatever else the machine is doing falls on all of them alike
async function open(port) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p.port = port;
  p.on('pageerror', (e) => console.log(port, 'PAGE ERROR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  p.on('console', (m) => { if (m.type() === 'error') console.log(port, 'console.error', m.text().slice(0, 200)); });
  // (chance made the same on every run, so two builds stand the same dead in the same fight: SEED=n for another)
  await p.addInitScript((seed) => {
    window.requestAnimationFrame = () => 0; try { localStorage.clear(); } catch { /* none */ }
    let a = seed >>> 0;
    Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }, +(process.env.SEED || 1));
  await p.goto(`http://localhost:${port}/index.html?nosplash&open`);
  await p.waitForFunction(() => window.game && game.world && game.r, null, { timeout: 120000, polling: 250 });
  say(port, 'booted', await p.evaluate(() => { const g = game.r.gl.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; }));

  await p.evaluate(async () => {
    const P = await import('/src/game/party.js'), t = await import('/src/ui/title.js');
    const { HEROES } = await import('/src/data/cast.js');
    try { t.title?.hide?.(); } catch { /* not up */ }
    const gl = game.r.gl, ctx = gl.getContext(), px = new Uint8Array(4);
    // every render of the frame counted (the figures' edges draw again after the scene)
    const info = (window.__info = { calls: 0, tris: 0, renders: 0 });
    const r0 = gl.render.bind(gl);
    gl.render = (s, c) => { r0(s, c); info.calls += gl.info.render.calls; info.tris += gl.info.render.triangles; info.renders++; };
    window.sync = () => ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
    window.yieldT = () => new Promise((r) => setTimeout(r, 0));
    // to a zone: the way there waits on the game's own frames (its shaders and pictures made ready), so they are stepped
    window.goTo = async (zone) => {
      let there = false;
      const go = game.goto(zone).then(() => { there = true; });
      for (let i = 0; !there && i < 4000; i++) { game.update(1 / 30); await new Promise((r) => setTimeout(r, 8)); }
      return go;
    };
    // until the world is warmed and its pictures are up (they decode off the thread: let the loop run between frames)
    window.settle = async (cap = 40) => {
      const t0 = performance.now();
      game.r.adapt = () => {}; game.r.gl.setPixelRatio(0.25); game.r.resize();
      for (let i = 0; (game.warming || game.r.texQueue.length || i < 30) && performance.now() - t0 < cap * 1000; i++) { game.update(1 / 60); await yieldT(); }
      for (let i = 0; i < 20; i++) { game.update(1 / 60); await yieldT(); }
    };
    // n frames: the CPU's share at a quarter of the pixels (the same view, so the same things drawn, with next to nothing
    // to fill, so the GPU never holds the page back), then `g` frames at full size with the GPU waited for each time
    window.measure = async (n, g) => {
      await measureCpu(n);
      return measureGpu(g);
    };
    // (more: the frames added to those already timed, for another round of the same scene)
    window.measureCpu = async (n, more = false) => {
      const cpu = (window.__cpu = more ? window.__cpu || [] : []), R = game.r;
      R.adapt = () => {};                                       // (the picture's fineness held where it is set)
      let calls = 0, tris = 0;
      R.gl.setPixelRatio(0.25); R.resize();
      for (let i = 0; i < 8; i++) { game.update(1 / 60); sync(); }
      for (let i = 0; i < n; i++) {
        info.calls = 0; info.tris = 0;
        const a = performance.now();
        game.update(1 / 60);
        cpu.push(performance.now() - a); calls += info.calls; tris += info.tris;
        sync();
        if (i % 10 === 9) await yieldT();
      }
      window.__ct = more && window.__ct ? [window.__ct[0] + calls, window.__ct[1] + tris] : [calls, tris];
    };
    window.measureGpu = async (g) => {
      const cpu = window.__cpu, all = [], R = game.r, at = R.res.at, n = cpu.length, [calls, tris] = window.__ct;
      R.gl.setPixelRatio(1); R.resize();
      for (let i = 0; i < 3; i++) { game.update(1 / 60); sync(); }
      for (let i = 0; i < g; i++) {
        const a = performance.now();
        game.update(1 / 60); sync();
        all.push(performance.now() - a);
        await yieldT();
      }
      R.gl.setPixelRatio(at); R.resize();
      const q = (v, f) => { const s = [...v].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
      const mean = (v) => v.reduce((x, y) => x + y, 0) / Math.max(1, v.length);
      const mem = gl.info.memory;
      let skinned = 0, meshes = 0;
      game.r.scene.traverse((o) => { if (o.isSkinnedMesh) skinned++; if (o.isMesh) meshes++; });
      return { cpu: +mean(cpu).toFixed(2), cpu50: +q(cpu, 0.5).toFixed(2), cpu95: +q(cpu, 0.95).toFixed(2), gpu: +mean(all).toFixed(1), gpu95: +q(all, 0.95).toFixed(1),
        calls: Math.round(calls / n), tris: Math.round(tris / n), programs: gl.info.programs.length, geos: mem.geometries, texs: mem.textures,
        meshes, skinned, figures: game.r.units.children.length, heap: Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576) };
    };
    // one frame's draws, by what drew them: the scene's top-level part (and the one below it), the pass, the material
    window.breakdown = () => {
      const gl = game.r.gl, by = new Map(), rb = gl.renderBufferDirect.bind(gl);
      let pass = 0;
      const r0 = gl.render;
      gl.render = (s, c) => { pass++; r0(s, c); };
      const name = (o) => o.name || o.userData?.key || o.type;
      gl.renderBufferDirect = (cam, scene, geo, mat, obj, group) => {
        rb(cam, scene, geo, mat, obj, group);
        let top = obj, sub = null;
        while (top.parent && top.parent !== scene) { sub = top; top = top.parent; }
        const n = (geo.index ? geo.index.count : geo.attributes.position?.count || 0);
        let t = group ? Math.min(group.count, n) : Math.min(geo.drawRange.count, n);
        t = (obj.isMesh ? t / 3 : 0) * (obj.isInstancedMesh ? obj.count : 1);
        const k = `p${pass} ${name(top)}/${sub ? name(sub) : '-'} ${mat.type}${mat.transparent ? '+T' : ''}${obj.isSkinnedMesh ? ' skin' : ''}${obj.isInstancedMesh ? ' inst' : ''}`;
        const e = by.get(k) || by.set(k, { calls: 0, tris: 0 }).get(k);
        e.calls++; e.tris += t;
      };
      game.update(1 / 60);
      gl.renderBufferDirect = rb; gl.render = r0;
      return [...by].sort((a, b) => b[1].tris - a[1].tris).map(([k, v]) => `${String(v.calls).padStart(5)} calls ${String(Math.round(v.tris)).padStart(9)} tris  ${k}`);
    };
    // a party of six from the cast, at level 30, standing in the Hollow
    const st = P.newState({ name: 'Perf', cls: 'paladin', g: 'm' }); st.flags.opened = true;
    for (const k of Object.keys(HEROES).filter((k) => k !== 'lisandra').slice(0, 5)) P.recruit(st, k);
    for (const h of Object.values(st.heroes)) h.lvl = 30;
    P.restAll(st);
    game.begin(st);
    // (the first night's question and errands taken as answered: a choice left open holds every scene after it)
    const { OPENING_CHOICE } = await import('/src/data/story.js'), q = game.quests;
    q.sto.flags[OPENING_CHOICE.id] ??= 0;
    for (const id of ['m01', 'm02', 'm03']) if (!q.sto.q[id]) q.mark(id);
    await settle();
  });
  return p;
}
const pages = [];
for (const port of PORTS) pages.push(await open(port));

async function scene(p, name) {
  return p.evaluate(async (name) => {
    const ex = () => game.explore, w = () => game.world;
    // (a fight left behind is run from, and walked out of, before going anywhere)
    if (game.battle) { const B = game.battle; B.finish('flee'); B.done?.(); for (let i = 0; i < 900 && game.battle; i++) { game.update(1 / 20); await new Promise((r) => setTimeout(r, 4)); } }
    if (name === 'hollow') { if (game.travel.away) await goTo('hollow'); ex().teleport(w().well.x + 2, w().well.z + 3); }
    else if (name === 'pines' || name === 'battle') {
      if (game.travel.away) await goTo('hollow');
      // out on the road south of the Hollow, among the trees
      const f = ex().foes.filter((f) => f.alive !== false).sort((a, c) => Math.hypot(a.x - w().well.x, a.zz - w().well.z) - Math.hypot(c.x - w().well.x, c.zz - w().well.z))[0];
      const spot = ex().nearestFree(f.x + 5, f.zz + 5, true);
      ex().teleport(spot[0], spot[1]);
      if (name === 'battle') {
        await settle(20);
        const L = ex().leader, near = ex().foes.sort((a, c) => Math.hypot(a.x - L.x, a.zz - L.z) - Math.hypot(c.x - L.x, c.zz - L.z)).slice(0, 4);
        game.startBattle(near, near[0], { kind: 'rout', told: true });
        for (let i = 0; i < 400 && game.battle?.phase === 'enter'; i++) { game.update(1 / 30); await yieldT(); }
      }
    } else await goTo(name);
    game.st.auto = name !== 'battle' ? false : game.st.auto;
    await settle();
    const L = ex().leader; game.r.follow(L.x, w().y(L.x, L.z), L.z, 0, true);
    return { where: game.world.zone?.id || 'hollow', mode: game.mode };
  }, name);
}

const outs = pages.map(() => ({}));
const cdp = process.env.PROFILE ? await pages[0].context().newCDPSession(pages[0]) : null;   // (the first build's)
const alloc = process.env.ALLOC ? await pages[0].context().newCDPSession(pages[0]) : null;
for (const s of SCENES) {
  const ats = [];
  for (const p of pages) { ats.push(await scene(p, s)); say(p.port, 'at', s); }
  if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  if (alloc) { await alloc.send('HeapProfiler.enable'); await alloc.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); }
  for (let k = 0; k < ROUNDS; k++) for (const p of pages) { await p.bringToFront(); await p.evaluate(([n, more]) => measureCpu(n, more), [FRAMES, k > 0]); }
  const prof = cdp ? (await cdp.send('Profiler.stop')).profile : null;
  if (alloc) {
    // what the timed frames made new, by the function that made it (garbage: what the collector then has to take away)
    const { profile } = await alloc.send('HeapProfiler.stopSampling'), by = new Map();
    let total = 0;
    const walk = (n, path) => {
      const f = n.callFrame, here = /\/src\//.test(f.url) ? `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/src\//, 'src/')}:${f.lineNumber + 1}` : path;
      const own = n.selfSize;
      if (own) { const k = `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/(src|vendor)\//, '$1/')}:${f.lineNumber + 1}  <  ${here || '?'}`; by.set(k, (by.get(k) || 0) + own); total += own; }
      for (const c of n.children || []) walk(c, here);
    };
    walk(profile.head, null);
    const frames = FRAMES * ROUNDS;
    console.log(`  made new: ${(total / frames / 1024).toFixed(1)} KB a frame`);
    for (const [k, b] of [...by].sort((a, c) => c[1] - a[1]).slice(0, +process.env.ALLOC > 1 ? +process.env.ALLOC : 20)) console.log(`      ${(b / frames / 1024).toFixed(2).padStart(7)} KB  ${k}`);
  }
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i], at = ats[i], out = outs[i];
    await p.bringToFront();
    const r = await p.evaluate((g) => measureGpu(g), GFRAMES);
    out[s] = r;
    if (process.env.SHOT) {
      // the frame as drawn at full size, held still (the clock stopped), for a look or to set against another build's
      await p.evaluate(() => { const R = game.r; R.shared.uTime.value = 100; R.gl.setPixelRatio(1); R.resize(); R.render(); R.render(); sync(); });
      await p.screenshot({ path: `${process.env.SHOT}/${pages.length > 1 ? p.port + '_' : ''}${s.replace(/[^a-z0-9]/gi, '_')}.png` });
      await p.evaluate(() => { const R = game.r; R.gl.setPixelRatio(R.res.at); R.resize(); });
    }
    for (const f of (process.env.DIAG || '').split(',').filter(Boolean)) console.log(await p.evaluate(`(async () => { ${readFileSync(f, 'utf8')} })()`));
    if (process.env.BREAK) console.log((await p.evaluate(() => breakdown())).slice(0, +process.env.BREAK > 1 ? +process.env.BREAK : 40).join('\n'));
    console.log(`${pages.length > 1 ? p.port + ' ' : ''}${s.padEnd(12)} ${at.mode.padEnd(8)} cpu ${String(r.cpu).padStart(6)} ms (median ${String(r.cpu50).padStart(6)}, p95 ${String(r.cpu95).padStart(6)})  +gpu ${String(r.gpu).padStart(7)} ms (p95 ${String(r.gpu95).padStart(7)})  calls ${String(r.calls).padStart(5)}  tris ${String(r.tris).padStart(8)}  progs ${r.programs}  geos ${r.geos}  texs ${r.texs}  meshes ${r.meshes} skinned ${r.skinned} figs ${r.figures} heap ${r.heap}MB`);
    if (cdp && i === 0) {
      const profile = prof;
      const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n]));
      const dt = profile.timeDeltas, counts = new Map();
      const waits = new Set(profile.nodes.filter((n) => /^(readPixels|\(idle\)|\(program\))$/.test(n.callFrame.functionName)).map((n) => n.id));
      profile.samples.forEach((id, i) => { if (!waits.has(id)) counts.set(id, (counts.get(id) || 0) + (dt[i] || 0)); });
      const total = [...counts.values()].reduce((a, c) => a + c, 0);
      for (const [id, us] of counts) {
        const n = byId.get(id), f = n.callFrame, k = `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/(src|vendor)\//, '$1/')}:${f.lineNumber + 1}`;
        self.set(k, (self.get(k) || 0) + us);
      }
      const top = [...self].sort((a, c) => c[1] - a[1]).slice(0, +(process.env.PROFILE) > 1 ? +process.env.PROFILE : 25);
      for (const [k, us] of top) console.log(`      ${(100 * us / total).toFixed(1).padStart(5)}%  ${k}`);
      // the game's own functions with all they call (each counted once a sample, however deep it recurses)
      const up = new Map();
      for (const n of profile.nodes) for (const c of n.children || []) up.set(c, n.id);
      const keyOf = (n) => { const f = n.callFrame; return /\/src\//.test(f.url) ? `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/src\//, 'src/')}:${f.lineNumber + 1}` : null; };
      const incl = new Map();
      for (const [id, us] of counts) {
        const seen = new Set();
        for (let at = id; at != null; at = up.get(at)) { const k = keyOf(byId.get(at)); if (k && !seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + us); } }
      }
      console.log('    with what they call:');
      for (const [k, us] of [...incl].sort((a, c) => c[1] - a[1]).slice(0, +(process.env.PROFILE) > 1 ? +process.env.PROFILE : 25)) console.log(`      ${(100 * us / total).toFixed(1).padStart(5)}%  ${k}`);
    }
  }
}
const out = outs[outs.length - 1];
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
// two builds side by side: the last against the first
const change = (base, label) => {
  console.log('\nagainst', label);
  for (const s of Object.keys(out)) if (base[s]) {
    const d = (k) => `${k} ${base[s][k]} -> ${out[s][k]} (${(100 * (out[s][k] - base[s][k]) / (base[s][k] || 1)).toFixed(0)}%)`;
    console.log(`${s.padEnd(12)} ${['cpu', 'cpu50', 'gpu', 'calls', 'tris', 'programs'].filter((k) => base[s][k] != null).map(d).join('   ')}`);
  }
};
if (pages.length > 1) change(outs[0], `the build on ${pages[0].port}`);
if (process.env.BASE && existsSync(process.env.BASE)) change(JSON.parse(readFileSync(process.env.BASE, 'utf8')), process.env.BASE);
await b.close();
