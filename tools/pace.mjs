// How long the game is, and whether a fight on the level is a fight.
//   node tools/pace.mjs            the table: kills and fights a level, hours and days of auto-play to reach it
//   node tools/pace.mjs --match    plays fights in a headless browser with the game's own AI, for three ways of keeping
//                                  a party (PROFILES) and a party left to itself, and prints the regression table: life
//                                  left, wins, against the targets (needs the game served: python3 tools/serve.py 8417;
//                                  PORT=... to look elsewhere; N=6 fights a cell, LEVELS=..., ROWS=0,2 to pick rows,
//                                  PAGES=2 to play two fights at once (one on a machine short of memory),
//                                  FIGHTS=file.json to keep every fight's threat and outcome, to fit tactics.js
//                                  THREAT_AT by)
// RATE is fights an hour of auto-play at 1x: see the note on it below for what was measured and what was not.
import { MAX_LEVEL, growth, foeGrowth, killXp, fightsFor, packAt, xpNeed, gapXp } from '../src/data/scale.js';
import { ZOMBIES, KIND, zombieStats, eliteChance } from '../src/data/enemies.js';
import { ZONES } from '../src/world/zones.js';
import { CLASSES, CLASS_IDS } from '../src/data/classes.js';
import { TIERS, tierForLevel } from '../src/data/items.js';
import { heroStats, kitFor } from '../src/game/party.js';
import { STARTS, autoBuild } from '../src/data/tree.js';
import { FOE } from '../src/data/scale.js';

// Every class, the hidden one too: a fight's six are six of these in turn, so that over six fights all eighteen fight.
const ALL = [...CLASS_IDS, 'doorkeeper'];
// How a party is kept (window.party's options). rar 'cu': Common and Uncommon by turns.
//   a  kept: three quarters of the tree spent as autoBuild would (and of the skill ranks placed), kit two levels behind,
//      Common or Uncommon (the first kit's pieces kept on while they are finer, as they are until about level 10)
//   b  well kept: the tree full, Rare kit of the level, ranks placed
//   c  engaged: the tree full, Epic kit of the level forged to +5, ranks placed
//   u  left to itself: nothing spent, the first kit kept for ever
export const PROFILES = {
  a: { tend: 0.75, lag: 2, rar: 'cu', augs: 0.75 },
  b: { tend: 1, lag: 0, rar: 2, augs: true },
  c: { tend: 1, lag: 0, rar: 3, plus: 5, augs: true },
  u: { tend: 0, starter: true },
};
// (PROFILES='{"a":{"augs":true}}' changes a profile for one run, to see what one part of the keeping is worth)
if (process.env.PROFILES) for (const [k, o] of Object.entries(JSON.parse(process.env.PROFILES))) Object.assign(PROFILES[k], o);

// Fights an hour of auto-play at 1x, the fights it loses taken out (they give nothing). Early is measured: a fresh
// party, kept as a diligent player would keep it, played its first 59 fights (level 1 to 28) in 4064 seconds of the
// game's clock, walking and resting included (14 s of walking and 55 s of fighting each), and lost 6 of them: 52 an
// hour, 47 that count (measured at the old 1x, which was half the speed the fights were built at; 1x is now that
// speed, so the fighting half of each takes half as long: about 41 s a fight, 78 an hour). Late is worked out, not
// measured: the --match fights of a kept party (a and b) from level 80 up last about 34 s at 1x, a real pack (often
// fewer than four) about four fifths of that, with a longer walk in the far lands (20 s), less a tenth for losses:
// 69. The far lands' roads and the lords' fights are not in it, so the late days may run longer.
export const RATE = { early: 78, late: 69 };
const rateAt = (L) => RATE.early + (RATE.late - RATE.early) * Math.min(1, L / 120);
const pad = (v, n) => String(v).padStart(n);

function table() {
  console.log('Level   xp to next   kills/level  fights/level   fights so far   hours so far   days (24h)   foe life x   tier');
  let fights = 0, hours = 0; const at = {};
  const marks = new Set([1, 2, 3, 5, 8, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 199]);
  for (let L = 1; L < MAX_LEVEL; L++) {
    // an on-level fight: packAt(L) of the dead, each worth killXp(L) times an average kind's weight (zombieStats: the
    // world's kinds come to about 1.3 of life once weighed, so 0.6 + 0.4 * 1.3), an elite among them worth twice
    const perFight = killXp(L) * packAt(L) * gapXp(L, L) * (0.6 + 0.4 * 1.3) * (1 + eliteChance(L)), f = xpNeed(L) / perFight;
    if (marks.has(L)) console.log(`${pad(L, 5)} ${pad(xpNeed(L), 12)} ${pad((xpNeed(L) / killXp(L)).toFixed(0), 12)} ${pad(f.toFixed(1), 13)} ${pad(Math.round(fights), 15)} ${pad(hours.toFixed(1), 14)} ${pad((hours / 24).toFixed(2), 12)} ${pad(foeGrowth(L).toFixed(1), 11)}   ${TIERS[tierForLevel(L)].name}`);
    fights += f; hours += f / rateAt(L); at[L + 1] = hours;
  }
  console.log(`${pad(MAX_LEVEL, 5)} ${pad('-', 12)} ${pad('-', 12)} ${pad('-', 13)} ${pad(Math.round(fights), 15)} ${pad(hours.toFixed(1), 14)} ${pad((hours / 24).toFixed(2), 12)} ${pad(foeGrowth(MAX_LEVEL).toFixed(1), 11)}   ${TIERS[tierForLevel(MAX_LEVEL)].name}`);
  console.log(`\n(at ${RATE.early} fights an hour early and ${RATE.late} from level 120 on; rests, losses and the walk between packs are in the rate)`);
  console.log(`Days of auto-play at 1x to reach level 50: ${(at[50] / 24).toFixed(1)}, 100: ${(at[100] / 24).toFixed(1)}, 150: ${(at[150] / 24).toFixed(1)}, 200: ${(at[200] / 24).toFixed(1)} (at 2x, a little under two thirds of that: the walking does not quicken)`);
  // the two sides, bare numbers, by level: a tended hero (kit of the level, the tree spent as tree.js autoBuild would)
  // against one of the dead of that level
  console.log('\nLevel   paladin life/atk/arm     wizard life/mag        shambler life/atk     brute life/atk      blows to drop a shambler   its blows to drop the paladin   the land\'s own: blows a kill / to fall');
  const ramp = (pts, L) => { if (L <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (L <= pts[i][0]) { const [a, va] = pts[i - 1], [b2, vb] = pts[i]; return va + (vb - va) * (L - a) / (b2 - a); } return pts[pts.length - 1][1]; };
  for (const L of [1, 5, 12, 30, 50, 80, 120, 160, 200]) {
    const mk = (cls) => { const h = kitFor({ id: 'x', cls, lvl: L, equip: {}, spells: [], tree: [STARTS[cls]], pts: 0, augs: {} }, L, 2); autoBuild(h, CLASSES); return heroStats(h); };
    const p = mk('paladin'), w = mk('wizard'), z = zombieStats(0, L), b = zombieStats(ZOMBIES.findIndex((q) => q.id === 'brute'), L);
    const hit = (A, D) => A * 1.3 * A / (A + 0.5 * D);
    // the kinds of the lands whose levels take L in (world/zones.js; under 20, the Hollow's first eight), against all
    // eighteen classes kept as b keeps them
    const land = ZONES.filter((q) => q.foes?.length && q.level[0] <= L && L <= q.level[1]).flatMap((q) => q.foes).map((id) => KIND[id]).filter((i) => i != null && !ZOMBIES[i].lord && !ZOMBIES[i].boss);
    const kinds = [...new Set(land.length ? land : L < 3 ? [0, 1, 2] : L < 8 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6, 7])].map((i) => zombieStats(i, L));
    let bk = 0, bd = 0, n = 0;
    for (const cls of ALL) { const s = mk(cls), mag = s.mag > s.atk; for (const k of kinds) { bk += k.hp / hit(mag ? s.mag : s.atk, mag ? k.res : k.def); bd += s.hp / hit(k.atk, (s.def + s.res) / 2); n++; } }
    console.log(`${pad(L, 5)}   ${pad(`${p.hp}/${p.atk}/${p.def}`, 20)} ${pad(`${w.hp}/${w.mag}`, 18)} ${pad(`${z.hp}/${z.atk}`, 20)} ${pad(`${b.hp}/${b.atk}`, 18)} ${pad((z.hp / hit(p.atk, z.def)).toFixed(1), 18)} ${pad((p.hp / hit(z.atk, p.def)).toFixed(1), 26)}   ${pad(`${(bk / n).toFixed(1)} / ${(bd / n).toFixed(1)}`, 14)}   (the dead's life x${ramp(FOE.hp, L).toFixed(1)} of the level's, harm x${ramp(FOE.atk, L).toFixed(1)})`);
  }
  console.log('(the heroes as profile b keeps them: the tree full, Rare kit of the level; a blow is a plain one at 1.3; in a fight, with its skills, the party takes about half as many turns a kill)');
}

// ---- the browser half: real fights, the game's own AI on both sides ----
// (PAGES=2 plays a cell's fights on two pages of the one browser at once: about half the time, twice the memory)
async function browser() {
  const { chromium } = await import(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright/index.mjs');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pages = [];
  for (let k = 0; k < Math.max(1, +(process.env.PAGES || 1)); k++) pages.push(await page(b));
  return { b, p: pages[0], pages };
}
async function page(b) {
  const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.addInitScript(() => { window.requestAnimationFrame = () => 0; try { localStorage.clear(); } catch { /* none */ } });
  await p.goto(`http://localhost:${process.env.PORT || 8417}/index.html?nosplash`);
  await p.waitForFunction(() => window.game && game.world && game.r, null, { timeout: 90000, polling: 200 });
  await p.evaluate(async () => {
    const P = (window.P = await import('/src/game/party.js')), T = await import('/src/data/tree.js'), C = await import('/src/data/classes.js'), E = await import('/src/data/enemies.js');
    const B = (await import('/src/game/battle.js')).Battle, enc = await import('/src/game/encounter.js'), Zs = (await import('/src/world/zones.js')).ZONES;
    const t = await import('/src/ui/title.js'); try { t.title?.hide?.(); } catch { /* not up */ }
    // the fight's clock is counted, not waited for
    window.clock = 0;
    game.r.render = () => {};                              // (nothing is looked at)
    // (as battle.js waits them: auto-play's quicker beat, and the fight's pace, which is half at the default 1x)
    B.prototype.wait = function (ms) { window.clock += ms / ((this.st.auto ? 1.7 : 1) * game.pace); return Promise.resolve(); };
    B.prototype.clipWait = function (ms) { window.clock += ms / game.pace; return Promise.resolve(); };
    B.prototype.later = function (fn) { return setTimeout(fn, 0); };
    const st0 = window.setTimeout.bind(window); window.setTimeout = (fn, ms, ...a) => st0(fn, Math.min(ms || 0, 4), ...a);
    window.step = (n = 1, dt = 1 / 20) => { for (let i = 0; i < n; i++) game.update(dt); };
    const M = await import('/src/data/mods.js'), I = await import('/src/data/items.js');
    /** A party of six at a level (`line`: their classes): kit of the level, or `lag` levels behind it (`rar`: its
     *  rarity, `plus`: forged), or the first kit kept (`starter`); the tree spent (`tend`: how much of it); ranks
     *  placed on the bar's latest skills (`augs`: all of them, or that share). */
    window.party = (L, { rar = 1, tend = 1, plus = 0, lag = 0, starter = false, augs = false, line = ['paladin', 'lancer', 'ranger', 'wizard', 'bard', 'ninja'] } = {}) => {
      const st = P.newState({ name: 'Pace', cls: line[0], g: 'm' }); st.flags.opened = true; st.auto = true; st.consum = { potion: 3, ether: 2, tonic: 1 };
      line.forEach((cls, i) => {
        const h = i ? P.newHero('h' + i, { name: C.CLASSES[cls].name, cls, g: 'f', lvl: Math.min(9, L) }) : st.heroes.lead;
        h.lvl = L;
        if (starter) { if (!i) { h.lvl = 1; P.starterKit(h); h.lvl = L; } } else {
          h.equip = {}; P.kitFor(h, Math.max(1, L - lag), rar);
          // (nobody kept takes off the first kit for worse: while it is finer than what falls, its pieces stay on)
          if (L - lag < 10) { const s0 = P.starterKit({ ...h, equip: {} }).equip, worth = (it) => I.TIERS[it.tier].mult * I.RARITY[it.rarity].base; for (const k in s0) if (!h.equip[k] || worth(s0[k]) > worth(h.equip[k])) h.equip[k] = s0[k]; }
          for (const s in h.equip) if (h.equip[s]) h.equip[s].plus = plus;
        }
        h.tree = [T.startOf(cls)]; h.pts = -Math.round((L - 1) * (1 - tend)); T.autoBuild(h, C.CLASSES);
        h.bar = []; P.fillBar(h, true);
        h.augs = {};
        if (augs) { const n = Math.round(M.augSlots(h) * (augs === true ? 1 : augs)); P.heroSkills(h).filter((k) => M.rankChoices(k).length).sort((a, b2) => b2.lvl - a.lvl).slice(0, n).forEach((k) => { h.augs[k.id] = 0; }); }
        st.heroes[h.id] = h; if (i) st.party.push(h.id);
      });
      P.wearers(st); P.restAll(st);
      return st;
    };
    /** One fight: a level-L party against a pack (`n` of the dead of level `fl`, of `kinds`). */
    window.fight = async (L, opts = {}) => {
      const st = window.party(L, opts);
      game.tween = (dur, fn) => { window.clock += dur * 1000 / game.pace; fn(1); return Promise.resolve(); };
      game.begin(st); step(4);
      // (fl 'eff': the level auto-play would pick for this party by its strength, auto.js by partyPower)
      const ex = game.explore, Ld = ex.leader, fl = opts.fl === 'eff' ? P.partyPower(st).eff : opts.fl ?? L, n = opts.n || 4;
      // the kinds the world sets at that level (world/zones.js: the zones whose levels take it in; under 20, the Hollow's
      // own that stand within three levels of it)
      const at = Zs.filter((z) => z.foes?.length && z.level[0] <= fl && fl <= z.level[1]);
      const near = at.length ? at : fl >= 20 ? [Zs.filter((z) => z.foes?.length).sort((a, c) => Math.abs((a.level[0] + a.level[1]) / 2 - fl) - Math.abs((c.level[0] + c.level[1]) / 2 - fl))[0]] : [];
      const pool = opts.kinds || (near.length ? [...new Set(near.flatMap((z) => z.foes))].map((id) => E.KIND[id]).filter((i) => i != null && !E.ZOMBIES[i].lord && !E.ZOMBIES[i].boss)
        : E.ZOMBIES.map((z, i) => i).filter((i) => !E.ZOMBIES[i].lord && !E.ZOMBIES[i].boss && ex.foes.some((f) => f.kind === i && Math.abs(f.level - fl) <= 3)));
      // the nearest pack of the world's own, made over: its bodies, the kinds and level asked for
      const foes = [...ex.foes].sort((a, c) => Math.hypot(a.x - Ld.x, a.zz - Ld.z) - Math.hypot(c.x - Ld.x, c.zz - Ld.z)).slice(0, n);
      const spots = []; for (let r = 3; r < 9 && spots.length < n; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dz) === r && spots.length < n && game.world.walkable(Ld.x + dx, Ld.z + dz) && !ex.npcAt.has((Ld.z + dz) * game.world.N + Ld.x + dx)) spots.push([Ld.x + dx, Ld.z + dz]);
      // which kinds: from `seed` when given, so that two settings are tried against the same packs
      let sd = opts.seed ?? Math.floor(Math.random() * 1e9);
      const rnd = () => { sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      foes.forEach((f, i) => { const k = opts.lord != null && i === 0 ? opts.lord : pool[Math.floor(rnd() * pool.length)]; f.kind = k; f.z = E.ZOMBIES[k]; f.level = fl; f.x = spots[i][0]; f.zz = spots[i][1]; f.rival = false; });
      const c0 = window.clock;
      game.startBattle(foes, foes[0], { kind: 'rout', told: true });   // (told: no words from a lord first)
      const b = game.battle;
      if (opts.elite) for (const u of b.units) if (u.side === 'foe' && !u.elite) { u.foe.id = 'e' + Math.random(); }
      for (let i = 0; i < 60000 && !b.over; i++) { step(1); await new Promise((r) => st0(r, 0)); }
      const hs = b.units.filter((u) => u.hero);
      const fs = b.units.filter((u) => u.side === 'foe' && !u.owner), sum = (us, f) => us.reduce((a, u) => a + f(u), 0);
      // blows: how many of the party's own blows (skills and plain) it took to put down one of the dead, on the mean
      const kills = fs.filter((u) => !u.alive).length;
      const r = { line: (opts.line || []).join(','), blows: kills ? sum(hs, (u) => u.turnN || 0) / kills : 0, how: b.report?.how || 'timeout', turns: b.turns, left: hs.reduce((a, u) => a + (u.alive ? u.hp : 0) / u.maxhp, 0) / hs.length, down: hs.filter((u) => !u.alive).length, secs: (window.clock - c0) / 1000, threat: b.threat.word, ratio: b.threat.ratio, foes: fs.map((u) => u.name).join(', '),
        // turns each side took, and what the dead dealt against the party's whole life
        fl, fturns: sum(fs, (u) => u.turnN || 0), hturns: sum(hs, (u) => u.turnN || 0), dealt: sum(fs, (u) => u.tally.dealt) / sum(hs, (u) => u.maxhp) };
      b.done?.(); for (let i = 0; i < 30 && game.battle; i++) { step(1); await new Promise((r2) => st0(r2, 0)); }
      return r;
    };
  });
  return p;
}
// The regression table: each row a kind of fight and a way of keeping the party, each cell N fights with the classes
// turned through all eighteen, and the target beside it.
// (no lord stands before the crypt's keeper at 11, so the lords' rows start at 12)
const LORDS_AT = [12, 30, 50, 80, 120, 160, 200];
const ROWS = [
  { name: 'even pack of 4, a (kept)', p: 'a', target: 'wins >=2/3, with >=30% left in the fights it wins', ok: (w, left, L, won) => w >= 2 / 3 && won >= 30 },
  { name: 'even pack of 4, b (well kept)', p: 'b', target: '50-70% left', ok: (w, left) => w >= 0.9 && left >= 50 && left <= 70 },
  { name: 'even pack of 4, c (engaged)', p: 'c', target: 'loses 25-45% of its life', ok: (w, left) => w >= 0.95 && left >= 55 && left <= 75 },
  { name: 'even pack of 4, u (left to itself)', p: 'u', target: 'loses from about 20', ok: (w, left, L) => (L < 20 ? w >= 0.5 : w <= 0.34) },
  { name: 'a lord and three, a', p: 'a', lord: true, levels: LORDS_AT, target: 'wins about 40%', ok: (w) => w >= 0.25 && w <= 0.6 },
  { name: 'a lord and three, b', p: 'b', lord: true, levels: LORDS_AT, target: 'wins about 60%', ok: (w) => w >= 0.45 && w <= 0.8 },
  { name: 'a lord and three, c', p: 'c', lord: true, levels: LORDS_AT, target: 'wins about 80%', ok: (w) => w >= 0.65 && w <= 0.95 },
  { name: 'even pack of 4, b with kit 30 levels behind', p: 'b', lag: 30, levels: [120, 200], target: 'clearly worse than b; loses at 200', ok: (w) => w < 0.5 },
  { name: 'pack of 4 auto-play would pick, u', p: 'u', eff: true, target: 'struggles, not hopeless: wins some', ok: (w) => w >= 0.34 },
];
async function match() {
  const { b, pages } = await browser();
  const only = process.env.ROWS ? process.env.ROWS.split(',').map(Number) : null;
  const levels = (process.env.LEVELS || '1,5,12,30,50,80,120,160,200').split(',').map(Number), N = +(process.env.N || 6);
  // (the lands' lords stand from level 20; under it the one there is, the crypt's keeper, is the lord fought)
  const lords = ZOMBIES.map((z, i) => (z.lord ? i : -1)).filter((i) => i >= 0), keeper = KIND.bone_golem;
  const lordAt = (i, L) => (L < 20 ? keeper : lords[(i + L) % lords.length]);
  const table = [], byClass = {}, all = [];   // (all: every fight, for THREAT_AT; FIGHTS=file.json keeps them)
  console.log(`Fights of a party of six (all eighteen classes in turn), N=${N} a cell: life left (of the fights won, over all fights), wins, length at 1x, the party's blows to put one down`);
  for (const [ri, row] of ROWS.entries()) {
    if (only && !only.includes(ri)) continue;
    console.log(`\n  ${row.name}   (target: ${row.target})`);
    for (const L of (row.levels ? row.levels.filter((x) => !process.env.LEVELS || levels.includes(x)) : levels)) {
      const out = new Array(N); let next = 0;
      await Promise.all(pages.map(async (p) => {
        while (next < N) {
          const i = next++;
          const line = Array.from({ length: 6 }, (_, j) => ALL[(i * 6 + j + L) % ALL.length]);
          const P0 = PROFILES[row.p], o = { ...P0, rar: P0.rar === 'cu' ? i % 2 : P0.rar, line, lag: row.lag ?? P0.lag };
          const seed = (+(process.env.SEED || 7) * 7919 + i * 15485863 + L * 104729) % 2147483647;
          const r = await p.evaluate(([L2, o2, lord, sd]) => window.fight(L2, { ...o2, fl: o2.eff ? 'eff' : L2, lord, seed: sd }), [L, { ...o, eff: !!row.eff }, row.lord ? lordAt(i, L) : null, seed]);
          out[i] = r; all.push({ row: row.name, L, how: r.how, left: r.left, ratio: r.ratio, word: r.threat });
          for (const c of line) { const e = (byClass[c] ||= { w: 0, n: 0 }); e.n++; if (r.how === 'win') e.w++; }
        }
      }));
      const wins = out.filter((r) => r.how === 'win'), w = wins.length / N, left = Math.round(100 * out.reduce((a, r) => a + (r.how === 'win' ? r.left : 0), 0) / N);
      const won = wins.length ? Math.round(100 * wins.reduce((a, r) => a + r.left, 0) / wins.length) : 0;
      const pass = row.ok(w, left, L, won);
      if (process.env.FIGHTS) (await import('node:fs')).writeFileSync(process.env.FIGHTS, JSON.stringify(all));   // (kept as it goes)
      table.push({ row: row.name, L, w, left: row.p === 'a' && !row.lord ? won : left, pass });
      const blows = out.filter((r) => r.blows).reduce((a, r) => a + r.blows, 0) / Math.max(1, out.filter((r) => r.blows).length);
      console.log(`    level ${pad(L, 3)}: ${pad(left, 3)}% left (${pad(won, 3)}% in a win)   ${wins.length}/${N} won   ${pad(Math.round(out.reduce((a, r) => a + r.secs, 0) / N), 3)}s   ${pad(Math.round(out.reduce((a, r) => a + r.turns, 0) / N), 3)} turns   blows a kill ${blows.toFixed(1).padStart(5)}   down ${pad(out.reduce((a, r) => a + r.down, 0), 2)}   foe turns ${pad(Math.round(out.reduce((a, r) => a + r.fturns, 0) / N), 3)} (party ${pad(Math.round(out.reduce((a, r) => a + r.hturns, 0) / N), 3)})   ${pass ? 'ok' : 'MISS'}${out.some((r) => r.how === 'timeout' || r.how === 'apart') ? ' (some unfinished)' : ''}${row.eff ? `   (the dead at level ${out[0].fl})` : ''}`);
    }
  }
  console.log('\nRegression table (life left % / wins; for a\'s even pack, the life left in the fights it won), against the targets:');
  const lv = [...new Set(table.map((t) => t.L))].sort((a, c) => a - c);
  console.log(''.padEnd(46) + lv.map((L) => pad('L' + L, 10)).join(''));
  for (const name of [...new Set(table.map((t) => t.row))]) console.log(name.padEnd(46) + lv.map((L) => { const t = table.find((x) => x.row === name && x.L === L); return t ? pad(`${t.left}/${Math.round(t.w * 100)}${t.pass ? '' : '!'}`, 10) : pad('-', 10); }).join(''));
  console.log(`(! misses its target; ${table.filter((t) => t.pass).length} of ${table.length} cells on target)`);
  console.log('\nWins by class, every fight it was in: ' + Object.entries(byClass).sort((a, c) => a[1].w / a[1].n - c[1].w / c[1].n).map(([c, e]) => `${c} ${Math.round(100 * e.w / e.n)}%`).join(', '));
  if (process.env.FIGHTS) (await import('node:fs')).writeFileSync(process.env.FIGHTS, JSON.stringify(all));
  await b.close();
}

if (process.argv.includes('--match')) await match(); else table();
