// How long the game is, and whether a fight on the level is a fight.
//   node tools/pace.mjs            the table: kills and fights a level, hours and days of auto-play to reach it
//   node tools/pace.mjs --match    plays on-level fights in a headless browser with the game's own AI and prints how
//                                  much life the party has left (needs the game served: python3 tools/serve.py 8417;
//                                  PORT=... to look elsewhere)
// RATE is fights an hour of auto-play at 1x: see the note on it below for what was measured and what was not.
import { MAX_LEVEL, growth, foeGrowth, killXp, fightsFor, packAt, xpNeed, gapXp } from '../src/data/scale.js';
import { ZOMBIES, zombieStats, eliteChance } from '../src/data/enemies.js';
import { CLASSES } from '../src/data/classes.js';
import { TIERS, tierForLevel } from '../src/data/items.js';
import { heroStats, kitFor } from '../src/game/party.js';
import { STARTS, autoBuild } from '../src/data/tree.js';

// Fights an hour of auto-play at 1x, the fights it loses taken out (they give nothing). Early is measured: a fresh
// party, kept as a diligent player would keep it, played its first 59 fights (level 1 to 28) in 4064 seconds of the
// game's clock, walking and resting included (14 s of walking and 55 s of fighting each), and lost 6 of them: 52 an
// hour, 47 that count. Late is worked out, not measured: the --match fights from level 80 up last about 85 s at 1x,
// a real pack (often fewer than four) about four fifths of that, with a longer walk in the far lands (20 s), less a
// tenth for losses: 36. The far lands' roads and the lords' fights are not in it, so the late days may run longer.
export const RATE = { early: 47, late: 36 };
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
  console.log('\nLevel   paladin life/atk/arm     wizard life/mag        shambler life/atk     brute life/atk      blows to drop a shambler   its blows to drop the paladin');
  for (const L of [1, 10, 25, 50, 100, 150, 200]) {
    const mk = (cls) => { const h = kitFor({ id: 'x', cls, lvl: L, equip: {}, spells: [], tree: [STARTS[cls]], pts: 0 }, L, 1); autoBuild(h, CLASSES); return heroStats(h); };
    const p = mk('paladin'), w = mk('wizard'), z = zombieStats(0, L), b = zombieStats(ZOMBIES.findIndex((q) => q.id === 'brute'), L);
    const hit = (A, D) => A * 1.3 * A / (A + 0.5 * D);
    console.log(`${pad(L, 5)}   ${pad(`${p.hp}/${p.atk}/${p.def}`, 20)} ${pad(`${w.hp}/${w.mag}`, 18)} ${pad(`${z.hp}/${z.atk}`, 20)} ${pad(`${b.hp}/${b.atk}`, 18)} ${pad((z.hp / hit(p.atk, z.def)).toFixed(1), 18)} ${pad((p.hp / hit(z.atk, p.def)).toFixed(1), 26)}`);
  }
}

// ---- the browser half: real fights, the game's own AI on both sides ----
async function browser() {
  const { chromium } = await import(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright/index.mjs');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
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
    const LINE = ['paladin', 'lancer', 'ranger', 'wizard', 'bard', 'ninja'];
    /** A party of six at a level: kit of the level, or `lag` levels behind it (`rar`: its rarity), the tree spent
     *  (`tend`: how much of it). */
    window.party = (L, { rar = 1, tend = 1, plus = 0, lag = 0 } = {}) => {
      const st = P.newState({ name: 'Pace', cls: LINE[0], g: 'm' }); st.flags.opened = true; st.auto = true; st.consum = { potion: 3, ether: 2, tonic: 1 };
      LINE.forEach((cls, i) => {
        const h = i ? P.newHero('h' + i, { name: C.CLASSES[cls].name, cls, g: 'f', lvl: L }) : st.heroes.lead;
        h.lvl = L; h.equip = {}; P.kitFor(h, Math.max(1, L - lag), rar); for (const s in h.equip) if (h.equip[s]) h.equip[s].plus = plus;
        h.tree = [T.startOf(cls)]; h.pts = -Math.round((L - 1) * (1 - tend)); T.autoBuild(h, C.CLASSES);
        h.bar = []; P.fillBar(h, true);
        st.heroes[h.id] = h; if (i) st.party.push(h.id);
      });
      P.restAll(st);
      return st;
    };
    /** One fight: a level-L party against a pack (`n` of the dead of level `fl`, of `kinds`). */
    window.fight = async (L, opts = {}) => {
      const st = window.party(L, opts);
      game.tween = (dur, fn) => { window.clock += dur * 1000 / game.pace; fn(1); return Promise.resolve(); };
      game.begin(st); step(4);
      const ex = game.explore, Ld = ex.leader, fl = opts.fl ?? L, n = opts.n || 4;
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
      const r = { how: b.report?.how || 'timeout', turns: b.turns, left: hs.reduce((a, u) => a + (u.alive ? u.hp : 0) / u.maxhp, 0) / hs.length, down: hs.filter((u) => !u.alive).length, secs: (window.clock - c0) / 1000, threat: b.threat.word, foes: fs.map((u) => u.name).join(', '),
        // turns each side took, and what the dead dealt against the party's whole life
        fturns: sum(fs, (u) => u.turnN || 0), hturns: sum(hs, (u) => u.turnN || 0), dealt: sum(fs, (u) => u.tally.dealt) / sum(hs, (u) => u.maxhp) };
      b.done?.(); for (let i = 0; i < 30 && game.battle; i++) { step(1); await new Promise((r2) => st0(r2, 0)); }
      return r;
    };
  });
  return { b, p };
}
async function match() {
  const { b, p } = await browser();
  // (kept: the tree spent, plain kit two levels behind, what finds and the Hollow's shelves give a party that keeps up)
  const K = { lag: 2, rar: 0 };
  const rows = [['an even pack of 4, the party kept', K], ['the same, kit of the level and uncommon', {}], ['a pack of 5, two levels up', { ...K, n: 5, up: 2 }],
    ['untended (no tree spent)', { ...K, tend: 0 }], ['half tended (half the tree)', { ...K, tend: 0.5 }], ['a lord and three', { ...K, lordFight: true }], ['a keeper and three', { ...K, bossFight: true }]];
  const only = process.env.ROWS ? process.env.ROWS.split(',').map(Number) : null;
  const levels = (process.env.LEVELS || '1,5,12,25,50,80,120,160,200').split(',').map(Number), N = +(process.env.N || 3);
  const lords = ZOMBIES.map((z, i) => (z.lord ? i : -1)).filter((i) => i >= 0), bosses = ZOMBIES.map((z, i) => (z.boss ? i : -1)).filter((i) => i >= 0);
  console.log(`Life the party of six has left after a fight (mean of ${N}), wins/fights, and the fight's length in seconds at 1x:`);
  for (const [name, o] of rows.filter((r, i) => !only || only.includes(i))) {
    console.log(`\n  ${name}`);
    for (const L of levels) {
      const out = [];
      // the same kinds at every level and from run to run, so levels and settings are tried against like packs (SEED=... for others)
      for (let i = 0; i < N; i++) out.push(await p.evaluate(([L2, o2, lord, seed]) => window.fight(L2, { ...o2, fl: L2 + (o2.up || 0), lord, seed }), [L, o, o.lordFight ? lords[i % lords.length] : o.bossFight ? bosses[i % bosses.length] : null, (+(process.env.SEED || 7) * 7919 + i * 15485863) % 2147483647]));
      const wins = out.filter((r) => r.how === 'win');
      console.log(`    level ${pad(L, 3)}: ${pad(Math.round(100 * out.reduce((a, r) => a + (r.how === 'win' ? r.left : 0), 0) / N), 3)}% left   ${wins.length}/${N} won   ${pad(Math.round(out.reduce((a, r) => a + r.secs, 0) / N), 3)}s   ${pad(Math.round(out.reduce((a, r) => a + r.turns, 0) / N), 3)} turns   down ${pad(out.reduce((a, r) => a + r.down, 0), 2)}   foe turns ${pad(Math.round(out.reduce((a, r) => a + r.fturns, 0) / N), 3)} (party ${pad(Math.round(out.reduce((a, r) => a + r.hturns, 0) / N), 3)})   dealt ${pad(Math.round(100 * out.reduce((a, r) => a + r.dealt, 0) / N), 3)}% of the party's life   ${process.env.FOES ? out.map((r) => r.foes).join(' / ') : ''}${out.some((r) => r.how === 'timeout' || r.how === 'apart') ? '(some unfinished)' : ''}`);
    }
  }
  await b.close();
}

if (process.argv.includes('--match')) await match(); else table();
