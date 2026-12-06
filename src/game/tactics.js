// The fight's AI: used by the dead, by summons, and by the party when Auto is on (Battle.plan calls plan() here).
// Every skill from every tile in reach, at every target it could take, scored; the best is done. What bends the scores:
// a hero's stance (doctrine.js STANCES), the player's call (Battle.call: focus, all out, hold), what the tile itself
// threatens (a lord's wind-up, a hazard, how many of the other side could reach it), and what the blow would set off
// (a combo, a body knocked into a wall or onto a trap, a runner stopped). intent() says the plan in words.
// Life is weighed in the fight's own measure (Battle.norm: one at level 1, some sixty at level 200), so a status, a
// summon or a wall is worth the same beside a blow at any level. A hero's gambits (doctrine.js WHENS and DOS: the
// player sets them on the Party screen) lean the choice when their condition holds.
import { manhattan } from '../core/util.js';
import { STATUS, COMBOS, comboFor } from '../data/classes.js';
import { STANCES, stanceOf, WHENS, DOS } from './doctrine.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const K = (x, z) => x + ',' + z;
const NEUTRAL = { dmg: 1, kill: 1, heal: 1, safe: 0, ward: 0, thrift: 1 };
const lifeCost = (u, sk) => (sk.hpCost ? Math.max(1, Math.round(u.maxhp * sk.hpCost)) : 0);
const hurts = (sk) => sk && (sk.kind === 'phys' || sk.kind === 'magic');
const first = (u) => u.name.split(' ')[0];

/** How the fight looks before it starts: the dead's weight against the party's, in a word. */
export function threat(heroes, foes) {
  const us = heroes.reduce((a, s) => a + s.hp / 10 + Math.max(s.atk, s.mag) * 2.2, 0);
  const them = foes.reduce((a, s) => a + s.hp / 10 + s.atk * 2.2, 0);
  const r = them / Math.max(1, us);
  const i = r < 0.45 ? 0 : r < 0.8 ? 1 : r < 1.15 ? 2 : r < 1.6 ? 3 : 4;
  return { ratio: r, i, word: ['A formality', 'In hand', 'Even', 'Ugly', 'Grave'][i] };
}

// The weights this unit fights by: its stance under auto-play, bent by the player's call if one stands.
function weights(b, u) {
  if (!u.hero || !b.st.auto) return NEUTRAL;
  let S = STANCES[stanceOf(u.hero)];
  const call = b.call?.left > 0 ? b.call.mode : null;
  if (call === 'allout') S = { ...S, dmg: S.dmg * 1.5, kill: 2, safe: 0, thrift: 0 };
  if (call === 'hold') S = { ...S, dmg: S.dmg * 0.8, heal: 1.8, safe: Math.max(3, S.safe), ward: Math.max(2, S.ward) };
  return S;
}
// Is this a fight to spend mana on? A lord or the keeper, a crowd, or the party already hurting.
function worthIt(b, u, foes, friends) {
  if (foes.some((f) => f.lord) || foes.length >= 5) return true;
  const heroes = friends.filter((f) => f.hero);
  return heroes.reduce((a, f) => a + f.hp / f.maxhp, 0) / Math.max(1, heroes.length) < 0.55;
}
// What knocking `o` n tiles along `dir` would be worth: into a wall or a body, or onto one of our traps.
function shoveGain(b, u, o, dir, n) {
  if (b.unmoved(o)) return 0;
  let x = o.x, z = o.z;
  for (let i = 0; i < n; i++) {
    const X = x + dir[0], Z = z + dir[1], blocker = b.unitAt(X, Z);
    if (!b.open(X, Z) || (blocker && blocker !== u) || b.w.height(X, Z) - b.w.height(x, z) > 1) return Math.min(o.hp, o.maxhp * 0.08 * (n - i)) / b.norm + (blocker && blocker.side === o.side ? 3 : 0);
    x = X; z = Z;
    const trap = b.trapAt(x, z);
    if (trap && trap.side !== o.side) return 12.5;          // (the half marks it as a trap, for intent())
    const drop = b.w.height(x - dir[0], z - dir[1]) - b.w.height(x, z);
    if (drop >= 3) return Math.min(o.hp, o.maxhp * 0.05 * drop) / b.norm;
  }
  return 0;
}
function shoveDir(u, sk, o, c) {
  const aimed = sk.aoe && sk.at !== 'self';
  const O = !aimed || (o.x === c.x && o.z === c.z) ? u : c;
  const dx = o.x - O.x, dz = o.z - O.z;
  if (!dx && !dz) return null;
  return Math.abs(dx) >= Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
}

// What a skill is, for a gambit to lean on (doctrine.js DOS).
const CC = new Set(['stun', 'root', 'freeze', 'stasis', 'charm', 'fear', 'silence', 'blind', 'slow']);
function sort(sk) {
  if (sk.kind === 'heal' || sk.kind === 'cleanse' || sk.kind === 'revive' || (sk.kind === 'item' && sk.item !== 'ether')) return 'heal';
  if (sk.kind === 'summon' || sk.kind === 'trap') return 'summon';
  if (sk.kind === 'buff' || (sk.shield && !hurts(sk))) return 'guard';
  if (sk.kind === 'debuff' || sk.kind === 'wall' || sk.delay || sk.pullAll || CC.has(sk.st?.[0])) return 'control';
  if (hurts(sk)) return sk.aoe || sk.shape || sk.chain ? 'blast' : 'single';
  return '';
}
// The gambits of u that hold right now: a list of DOS keys.
function leanings(b, u, foes, friends) {
  if (!u.hero || !b.st.auto || !u.hero.gambits?.length) return [];
  const holds = {
    always: true, hurt: u.hp < u.maxhp * 0.4, allyHurt: friends.some((f) => f !== u && !f.summon && f.hp < f.maxhp * 0.5), crowd: foes.length >= 4,
    lord: foes.some((f) => f.lord || f.elite || f.zdef?.boss), fresh: (u.turnN || 0) <= 2, dry: !u.rage && u.mp < u.maxmp / 3,
  };
  return u.hero.gambits.filter((g) => g && WHENS[g.when] && DOS[g.do] && holds[g.when]).map((g) => g.do);
}

export function plan(b, u) {
  const foes = b.foesOf(u).filter((f) => !f.gone), friends = b.friendsOf(u), N = b.norm || 1, me = b.sd(u);
  const lean = leanings(b, u, foes, friends);
  let S = weights(b, u);
  if (lean.includes('finish')) S = { ...S, kill: S.kill * 2 };
  if (lean.includes('guard')) S = { ...S, safe: S.safe + 2 };
  const big = worthIt(b, u, foes, friends);
  const usable = b.usable(u), skills = u.acted ? [] : usable;
  // how far it is, walking, to somewhere it could strike from (Battle.strikeSteps); and while there is a way, never a
  // tile with none, whatever it would do there (a hollow it couldn't climb out of, to guard the friends in it)
  const steps = b.strikeSteps(u, usable.length ? usable : [u.basic, ...u.skills].filter(Boolean), foes), hereN = steps.get(K(u.x, u.z));
  const R = (u.moved ? [{ x: u.x, z: u.z, d: 0, prev: null }] : [...b.reach(u).values()].filter((t) => !t.pass || (t.x === u.x && t.z === u.z)))
    .filter((t) => hereN === undefined || steps.has(K(t.x, t.z)));
  const nearFoe = (x, z) => foes.reduce((m, f) => Math.min(m, manhattan(x, z, f.x, f.z)), 99);
  const inRange = (sk, t, x, z) => { const d = manhattan(t.x, t.z, x, z); return d >= sk.r[0] && d <= sk.r[1]; };
  const freeTile = (c) => b.open(c.x, c.z) && !b.unitAt(c.x, c.z) && !b.trapAt(c.x, c.z);
  // how far each of the other side can reach (its walk and its longest arm), and the tiles to keep off
  const arm = new Map(foes.map((f) => [f, b.moveRange(f) + Math.max(1, ...[f.basic, ...f.skills].filter(hurts).map((s) => s.r[1]))]));
  const exposed = (x, z) => { let n = 0; for (const f of foes) if (manhattan(x, z, f.x, f.z) <= arm.get(f)) n++; return n; };
  const bad = b.badTiles(u);
  // the worst hurt friend (for a Shield to stand by), and whoever is at their throat
  const weak = S.ward ? friends.filter((f) => f !== u && !f.summon && f.hp < f.maxhp * 0.75).sort((a, c) => a.hp / a.maxhp - c.hp / c.maxhp)[0] : null;
  // which combos somebody else on this side could set off, if this blow left the mark for them
  const mates = friends.filter((f) => f !== u);
  const setups = COMBOS.filter((c) => mates.some((f) => [f.basic, ...f.skills].some((s) => hurts(s) && c.when(s))));
  const marks = (sk) => [sk.st?.[0], sk.st2?.[0], sk.el === 'cold' && hurts(sk) ? 'rime' : null].filter(Boolean);
  const focus = u.side === 'party' && !u.turned && b.call?.left > 0 ? b.call.focus : null;
  const priced = (sk) => (sk.cost ? sk.cost * (1 + (u.s.costPct || 0) / 100) : 0);
  const costly = (sk) => (sk.cost || 0) > 0 && !u.rage && u.side === 'party' && !u.summon;
  const pow = Math.max(u.s.atk, u.s.mag);
  // what a status is worth laid on one of theirs (or, a blessing, on one of ours)
  const statusWorth = (o, st, friendly) => {
    if (!st || b.has(o, st[0]) || !foes.length) return 0;
    const id = st[0], T = STATUS[id];
    if (!T) return 0;
    if (friendly) return id === 'undying' ? (o.hp < o.maxhp * 0.4 ? 14 : 2) : id === 'stealth' ? (o.hp < o.maxhp * 0.5 ? 8 : 4) : id === 'taunt' ? (o.hp > o.maxhp * 0.6 ? 7 : 1) : id === 'berserk' ? (o.hp > o.maxhp * 0.5 ? 6 : 0) : T.hot ? (o.hp < o.maxhp * 0.8 ? 6 : 2) : 6;
    if (T.cc && (o.ccFree > 0 || o.st.some((q) => STATUS[q.id]?.skip))) return 0;
    let v = T.skip || id === 'charm' ? 11 : id === 'root' || id === 'fear' ? 9 : T.doom ? 10 : id === 'silence' ? (o.skills.some((q) => q.kind !== 'phys') ? 8 : 2) : 6;
    if (T.cc && (o.lord || o.zdef?.boss)) v *= 0.5;
    return v * Math.min(1, st[2] ?? 1) + (setups.some((cb) => cb.need === id) ? 4 : 0);
  };
  let best = { score: 0 }, spared = false;
  const real = { x: u.x, z: u.z };
  const tileWorth = (t) => {
    let v = -t.d * 0.05;
    if (bad.has(K(t.x, t.z))) v -= bad.get(K(t.x, t.z));
    if (S.safe) v -= S.safe * exposed(t.x, t.z) * (u.hp < u.maxhp * 0.5 ? 1.8 : 1) * 0.9;
    if (weak && manhattan(t.x, t.z, weak.x, weak.z) <= 1) v += S.ward * 1.5;
    return v;
  };
  for (const t of R) {
    const gap = nearFoe(t.x, t.z);
    for (const sk of skills) {
      let centres, here = tileWorth(t);
      if (sk.at === 'self') centres = [t];
      else if (sk.kind === 'summon') {
        if (!foes.length) continue;
        if (sk.call ? b.units.filter((o) => o.alive && o.calledBy === u.id).length >= 2 : b.units.some((o) => o.alive && o.owner === u.id && o.kind === sk.summon)) continue;
        const c = b.rangeTiles(sk, t.x, t.z).filter((c) => freeTile(c) && !(c.x === t.x && c.z === t.z)).sort((a, c2) => nearFoe(a.x, a.z) - nearFoe(c2.x, c2.z))[0];
        const v = (lean.includes('summon') ? 22 : 14) + here;
        if (c && v > best.score) best = { score: v, tile: t, sk, x: c.x, z: c.z };
        continue;
      } else if (sk.kind === 'trap') {
        // in the way: the free tile in reach nearest one of them, but not one they're already beside
        if (!foes.length) continue;
        const mine = b.traps.filter((p) => p.owner === u.id).length;
        const c = b.rangeTiles(sk, t.x, t.z).filter((c) => freeTile(c) && !(c.x === t.x && c.z === t.z) && nearFoe(c.x, c.z) >= 1).sort((a, c2) => nearFoe(a.x, a.z) - nearFoe(c2.x, c2.z))[0];
        const score = c ? (8 - mine * 3 - nearFoe(c.x, c.z) * 0.4) * (lean.includes('summon') ? 1.6 : 1) + here : 0;
        if (score > best.score) best = { score, tile: t, sk, x: c.x, z: c.z };
        continue;
      } else if (sk.kind === 'wall') {
        // across the way of those who have to walk up to strike: worth it while two or more of them are still coming
        if (b.walls.some((w) => w.owner === u.id)) continue;
        const coming = foes.filter((f) => arm.get(f) - b.moveRange(f) <= 2 && b.moveRange(f) > 0 && !friends.some((a) => manhattan(a.x, a.z, f.x, f.z) <= 1));
        if (coming.length < 2) continue;
        let bw = null;
        for (const c of b.rangeTiles(sk, t.x, t.z)) {
          if (!freeTile(c) || nearFoe(c.x, c.z) < 1) continue;
          const tiles = b.wallTiles({ x: t.x, z: t.z }, sk, c.x, c.z);
          if (tiles.length < 2) continue;
          const n = coming.filter((f) => tiles.some((w) => manhattan(w.x, w.z, f.x, f.z) <= 2)).length;
          const v = n * 3 + tiles.length - (friends.some((a) => tiles.some((w) => manhattan(w.x, w.z, a.x, a.z) < 1)) ? 9 : 0);
          if (n && (!bw || v > bw.v)) bw = { v, c };
        }
        const score = bw ? (2 + bw.v) * (lean.includes('control') ? 1.6 : 1) + here : 0;
        if (score > best.score) best = { score, tile: t, sk, x: bw.c.x, z: bw.c.z };
        continue;
      } else if (sk.leap) centres = b.rangeTiles(sk, t.x, t.z).filter((c) => freeTile(c) && nearFoe(c.x, c.z) <= sk.aoe).sort((a, c2) => exposed(c2.x, c2.z) - exposed(a.x, a.z)).slice(0, 8);
      else if (sk.blink) centres = b.rangeTiles(sk, t.x, t.z).filter(freeTile);
      else if (sk.shape === 'line' || sk.shape === 'cone') { const n = Math.max(1, sk.r[0]); centres = DIRS.map(([dx, dz]) => ({ x: t.x + dx * n, z: t.z + dz * n })).filter((c) => b.inBounds(c.x, c.z)); }
      else if (sk.at === 'fallen') centres = b.units.filter((o) => !o.alive && o.hero && o.side === me && !b.unitAt(o.x, o.z) && inRange(sk, t, o.x, o.z));
      else centres = (sk.at === 'ally' ? friends : foes).filter((o) => !(o === u && sk.kind === 'tempo') && inRange(sk, t, o === u ? t.x : o.x, o === u ? t.z : o.z)).map((o) => (o === u ? t : o));
      const kind = sort(sk), friendly = b.good(sk);
      for (const c of centres) {
        u.x = t.x; u.z = t.z;                             // judge it as if already standing there
        let score = 0, need = false;                      // need: a kill, or a friend pulled back from the edge
        const hit = b.affected(u, sk, c.x, c.z), solid = hit.length;
        // (who a drawing-in would bring under it counts for most of a hit)
        if (sk.pullAll) for (const o of b.pulled(u, sk, c.x, c.z)) if (!hit.includes(o)) hit.push(o);
        if (sk.leap) here = tileWorth({ x: c.x, z: c.z, d: 0 });
        hit.forEach((o, i) => {
          if (hurts(sk)) {
            const d = b.damage(u, o, sk, true, sk.leap ? c : u, (i < solid ? b.falloff(hit, i) : 0.85) * (sk.charge || 1));
            const n = d.n * (sk.hits || 1) * (1 + (sk.echo || 0)), kills = n >= o.hp && !sk.charge;
            let v = Math.min(n, o.hp) / N * S.dmg * (sk.charge ? (sk.aoe || sk.shape ? 0.5 : 0.8) : 1) + (kills ? b.killWorth(u, sk, o, foes) * S.kill : 0) + statusWorth(o, sk.st) * 0.5 + statusWorth(o, sk.st2) * 0.5 + (sk.delay ? 3 : 0) + (b.has(o, 'taunt') ? 10 : 0);
            if ((sk.push || sk.pull) && !b.unmoved(o)) { const dir = sk.push && shoveDir(u, sk, o, c); v += 3 + (dir ? shoveGain(b, u, o, dir, sk.push) : 0); }
            if (!kills) for (const m of marks(sk)) if (!b.has(o, m) && setups.some((cb) => cb.need === m)) v += 5;
            if (sk.mark && !kills && !b.has(o, 'mark')) v += 4 + Math.min(o.hp, b.through(pow * sk.mark[1], pow, o)) / N * 0.6;
            if (sk.zone && !kills) v += Math.min(o.hp, b.through(pow * sk.zone.pow, pow, o)) / N * (b.moveRange(o) ? 0.6 : 1.4) + (sk.zone.st ? 1.5 : 0);
            if (sk.spend && (u.pts || 0) < 2 && !kills) v *= 0.7;
            if (d.weak) v += 1.5;
            if (o === focus) v += 25;
            if (o.courier) v += 18;
            if (o.ward) v += 4;
            if (o.elite || o.calledBy) v += 1;
            if (weak && manhattan(o.x, o.z, weak.x, weak.z) <= 1) v += S.ward * 2;
            if (kills) need = true;
            score += v;
          } else if (sk.kind === 'heal') {
            const miss = o.maxhp - o.hp;
            if (miss > o.maxhp * 0.25) { score += Math.min(miss, b.healing(u, sk, o)) / N * 1.1 * S.heal; if (o.hp < o.maxhp * 0.4) need = true; }
            if (sk.shield && !b.has(o, 'shield') && foes.length) score += 4;
            if (sk.zone && foes.length) score += 2;
            score += statusWorth(o, sk.st, true) * 0.5;
          } else if (sk.kind === 'cleanse') {
            score += o.st.filter((s) => STATUS[s.id]?.bad).length * 5 + (o.st.some((s) => STATUS[s.id]?.cc) ? 8 : 0);
            if (sk.pow || sk.healPct) { const miss = o.maxhp - o.hp; if (miss > o.maxhp * 0.25) score += Math.min(miss, b.healing(u, sk, o)) / N * 0.8 * S.heal; }
          } else if (sk.kind === 'revive') { score += 40; need = true; }
          else if (sk.kind === 'item') {
            // a draught: the red one for a hero at half their life or less, the bell tonic for one who is down
            // (a little under a spell that does the same, so the bag is the second thing reached for; the blue is the player's)
            if (sk.item === 'tonic') { score += 36; need = true; }
            else if (sk.item === 'potion' && o.hero && o.hp <= o.maxhp * 0.5) { score += Math.min(o.maxhp - o.hp, Math.round(o.maxhp * 0.45)) / N * S.heal; if (o.hp < o.maxhp * 0.4) need = true; }
          }
          else if (sk.kind === 'tempo') { if (o.ct < 90 && foes.length) score += 8 + (90 - o.ct) * 0.04; }
          else if (friendly) {
            // a blessing: worth most on whoever is in the thick of it
            score += statusWorth(o, sk.st, true) + statusWorth(o, sk.st2, true) * 0.6;
            if (sk.shield && !b.has(o, 'shield') && foes.length) score += 5 + (o.hp < o.maxhp * 0.6 ? 4 : 0) + Math.min(3, exposed(o.x, o.z));
            if (sk.tempo && o !== u && o.ct < 90 && foes.length) score += 5;
          } else {
            score += statusWorth(o, sk.st) + statusWorth(o, sk.st2) * 0.5;
            if (sk.mark && !b.has(o, 'mark') && foes.length) score += 4 + Math.min(o.hp, b.through(pow * sk.mark[1], pow, o)) / N * 0.7;
            if (sk.delay && foes.length) score += 5;
            if (o === focus) score += 8;
          }
        });
        if (sk.allyHeal) for (const a of b.aoeTiles(sk, c.x, c.z)) { const o = b.unitAt(a.x, a.z); if (o && o.side === me && o.hp < o.maxhp * 0.7) score += 4 * S.heal; }
        if (sk.self && !b.has(u, sk.self[0]) && score > 0) score += 3;
        if (sk.shield && hurts(sk) && !b.has(u, 'shield') && score > 0) score += 3;
        u.x = real.x; u.z = real.z;
        if (score <= 0) continue;
        // what the player's gambits lean to
        if (lean.length) {
          if (lean.includes(kind)) score *= 1.6;
          if (lean.includes('spare') && costly(sk) && !need) score *= 0.3;
        }
        // mana is held dearly by the Sparing, unless the fight is worth it or the blow is needed
        if (costly(sk) && S.thrift >= 5 && !big && !need) { score *= 0.45; spared = true; }
        score += (sk.r[1] > 1 && !sk.leap ? Math.min(gap, 4) * 0.4 : 0) + here - priced(sk) * 0.05 * Math.min(2, S.thrift) - (sk.cd ? 0.3 : 0) - (sk.hpCost ? u.maxhp * sk.hpCost * 0.3 / N : 0);
        if (score > best.score) best = { score, tile: t, sk, x: c.x, z: c.z };
      }
    }
  }
  if (best.sk) { best.spared = spared && !costly(best.sk); return best; }
  // Nothing worth doing from anywhere in reach: close in. Not as the crow flies (with a stand of trunks or a rise
  // between them, that leaves both sides standing still for good) but along the walk to where it could strike;
  // among tiles as near, the better ground (off a hazard, out of reach, by the hurt).
  if (hereN !== undefined) {
    let to = null;
    for (const t of R) {
      const n = steps.get(K(t.x, t.z));
      if (n === undefined || n > hereN) continue;
      const v = -n * 3 + tileWorth(t) * 0.5;
      if ((n < hereN || bad.has(K(u.x, u.z))) && (!to || v > to.v)) to = { t, v };
    }
    return { tile: to && (to.t.x !== u.x || to.t.z !== u.z) ? to.t : null };
  }
  // nowhere it could ever strike from: edge toward them anyway, and say it's stuck (Battle.stalemate)
  let to = null, bd = nearFoe(u.x, u.z);
  for (const t of R) { const d = nearFoe(t.x, t.z); if (d < bd || (d === bd && to && t.d < to.d)) { bd = d; to = t; } }
  return { tile: to, stuck: true };
}

/** What a plan means to do, in a few words, for the line under the turn order: 'finishing the Gnawer'. */
export function intent(b, u, p) {
  const sk = p.sk;
  if (!sk) {
    if (!p.tile) return 'holding';
    const f = b.foesOf(u).sort((a, c) => manhattan(p.tile.x, p.tile.z, a.x, a.z) - manhattan(p.tile.x, p.tile.z, c.x, c.z))[0];
    return b.badTiles(u).has(K(u.x, u.z)) ? 'getting off bad ground' : f ? `closing on ${f.name}` : 'holding';
  }
  if (sk.kind === 'summon') return sk.call ? 'calling up more of the dead' : `calling a ${sk.name.toLowerCase()}`;
  if (sk.kind === 'trap') return 'laying a trap in their way';
  if (sk.kind === 'wall') return 'walling off their way in';
  if (sk.charge) return `taking aim: ${sk.name} lands next turn`;
  const was = { x: u.x, z: u.z };
  if (p.tile) { u.x = p.tile.x; u.z = p.tile.z; }
  const hit = b.affected(u, sk, p.x, p.z), t = b.unitAt(p.x, p.z) || hit[0];
  let out = `using ${sk.name}`;
  if (t) {
    const who = t === u ? 'themself' : t.name;
    if (sk.kind === 'heal' || (sk.kind === 'item' && sk.item === 'potion')) out = `mending ${who}`;
    else if (sk.kind === 'revive' || sk.at === 'fallen') out = `getting ${who} back up`;
    else if (sk.kind === 'item') out = `a ${sk.name.toLowerCase()} for ${who}`;
    else if (sk.kind === 'cleanse') out = `clearing what ails ${who}`;
    else if (sk.kind === 'buff') out = sk.shield ? `shielding ${who}` : `${sk.name} for ${who}`;
    else if (sk.kind === 'tempo') out = `hurrying ${who} along`;
    else if (sk.kind === 'debuff') out = sk.mark ? `marking ${who}` : STATUS[sk.st?.[0]]?.cc ? `stopping ${who}: ${sk.name}` : `${sk.name} on ${who}`;
    else if (hurts(sk)) {
      const d = b.damage(u, t, sk, true, u), kills = d.n * (sk.hits || 1) >= t.hp;
      const dir = sk.push && shoveDir(u, sk, t, p), slam = dir && shoveGain(b, u, t, dir, sk.push);
      const S = weights(b, u);
      if (t.courier) out = 'stopping the runner';
      else if (kills) out = `finishing ${who}`;
      else if (sk.leap) out = `coming down on ${hit.length > 1 ? hit.length + ' of them' : who}`;
      else if (sk.pullAll) out = 'dragging them together';
      else if (sk.spend && (u.pts || 0) >= 3) out = `spending ${u.pts} points on ${who}`;
      else if (d.weak && !d.combo) out = `${who} is weak to it: ${sk.name}`;
      else if (sk.zone && hit.length >= 2) out = `fouling the ground under ${hit.length} of them`;
      else if (sk.beam) out = `a line through ${hit.length > 1 ? hit.length + ' of them' : who}`;
      else if (d.combo) out = `${d.combo.name}: ${who}`;
      else if (b.call?.left > 0 && b.call.focus === t && u.side === 'party') out = `on your call: ${who}`;
      else if (slam === 12.5) out = `knocking ${who} onto a trap`;
      else if (slam > 0) out = `driving ${who} into the wall`;
      else if (hit.length >= 3) out = `catching ${hit.length} of them at once`;
      else if (d.side === 'back') out = `taking ${who} from behind`;
      else if (d.side === 'side') out = `flanking ${who}`;
      else if (S.ward && b.friendsOf(u).some((f) => f !== u && f.hp < f.maxhp * 0.75 && manhattan(f.x, f.z, t.x, t.z) <= 1)) out = `pulling ${who} off a friend`;
      else {
        const mates = b.friendsOf(u).filter((f) => f !== u);
        const set = COMBOS.find((c) => !b.has(t, c.need) && [sk.st?.[0], sk.el === 'cold' ? 'rime' : null].includes(c.need) && mates.some((f) => [f.basic, ...f.skills].some((s) => hurts(s) && c.when(s))));
        out = set ? `setting up a ${set.name} on ${who}` : `${sk.basic ? 'striking' : sk.name + ' on'} ${who}`;
      }
      if (p.spared) out += ', saving mana';
    }
  }
  u.x = was.x; u.z = was.z;
  return out;
}
export { comboFor, first };
