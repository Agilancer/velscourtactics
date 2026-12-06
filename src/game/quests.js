// The story's engine. Quests are data (data/story.js and the files it gathers): ordered steps, each a plain thing to
// do, with a scene to play when it is done. This file keeps where each quest stands in the save (st.story), plays the
// scenes through the dialog the game already has, records choices as flags that later lines read, pays rewards, and
// tells auto-play where the story wants the party next (questTargets, autoGoal).
//
// A quest: { id, line: 'main' | 'side' | 'companion', act, chain?, name, zone?, after? (ids done first), when? (a
//   condition), hero? (a companion who must have joined), at? ('zone.poi': where a side quest is met), giver? (an npc
//   id who offers it), offer?/intro? (a scene as it starts), steps: [...], reward?, outro? (a scene), done (a line for
//   the journal once it is over) }.
// A step: { t, say (the journal's words for it), scene?, note? (kept in the quest's account and the chronicle),
//   set? (flags), give?/take? (a story item), open? (zone ids), banter? (an event of cast.js BANTER), choice? } and
//     go     { zone, poi? }            be there
//     find   { zone, poi }             the same, said as a thing found
//     talk   { npc, zone?, poi? }      speak to someone standing in the world
//     kill   { kind | 'any', n, zone?, poi? }   with a poi, only kills made there count, and if too few of the dead
//                                              stand there the step stands them up there (HOLLOW_SPOTS for the Hollow)
//     boss   { zone, kind?, before?, after? }   whoever holds the place is down (kind: one of the Hollow's own lords)
//     bring  { item, n?, npc?, poi?, zone? }    carry a story item to someone
//     have   { hero } | { party: n }
//     wait   { days }
//     choice { choice: { id, title, sub, clock?, when?, options: [{ id, name, desc, when?, set?, give?, take?, scene?, note? }] } }
//   A choice's first option is what auto-play takes when its clock runs out; `clock: false` and auto-play waits for the
//   player however long it takes. An option's give and take are a story item or a list of them (take after its scene).
//   A choice with `when` is put only if that holds; if not, its flag stays unset and the step's `then` plays on.
// A scene is a list of lines [who, text, when?]: who '' is the story's own voice; `when` is a condition, so a line can
// belong to a companion who may not be there ('hero:leif') or to a road not taken ('warden=truth').
// A condition: terms joined by & (all) or | (any): 'flag', '!flag', 'flag=value', 'hero:id' (walking with you),
//   'has:id' (has joined), 'done:quest', 'item:key', and 'N+:a,b,c' (at least N of the comma-separated terms hold,
//   each any of the others: '3+:item:petition,done:k10,play=stage').
//
// What the rest of the game calls (all safe to call when nothing is waiting):
//   quests.onTalk(npc)            before an npc's ordinary lines; resolves true if the story took the conversation
//   quests.onFind(id)             a thing was looked at or opened ('hollow.well', a zone's poi id)
//   quests.onPoi(id)              the party has reached a point of interest (if the world would rather say so itself)
//   quests.onZone(id)             the party has come into a zone
//   quests.beforeFight(foes)      a promise if whoever holds the place has something to say first, else null
//   quests.onBattleEnd(how, report)
//   quests.pump()                 look for anything due (main.js checkStory does this)
import { QUESTS as STORY, QUEST, OPENING_CHOICE, LORE, STORY_NPCS } from '../data/story.js';
import { BANTER, HEROES } from '../data/cast.js';
import { CLASSES } from '../data/classes.js';
import { makeItem, tierForLevel, itemName } from '../data/items.js';
import * as PARTY from './party.js';
import { note, fresh } from './chronicle.js';
import { ZONE, ZONES, canEnter } from '../world/zones.js';
import { TOWN, N as MAPN } from '../world/map.js';
import { KIND } from '../data/enemies.js';
import { pick } from '../core/util.js';
import { music } from '../core/music.js';
import { sfx } from '../core/audio.js';

const { partyHeroes, lead, gainXp, recruit, save } = PARTY;
const LINE_ORDER = { main: 0, companion: 1, side: 2 };
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

// ---- the Hollow's own places that its map does not name (the story's: 'hollow.ashgrove'), worked out from the map
// the same way every time: near where `at` says, on open ground the start can reach, off the road. `r` is how far
// from it a fight still counts as there (a kill step's poi). The ruins, the square and the rest are in locate().
export const HOLLOW_SPOTS = {
  ashgrove: { name: 'Ashgrove', at: (w) => { const x = TOWN.x1 + 24; return { x, z: w.roads.e(x) + 6 }; }, r: 13 },
  splitpine: { name: 'The Split Pine', at: () => ({ x: TOWN.x0 + 3, z: TOWN.z1 + 10 }), r: 11 },
  woodline: { name: 'The Woodcutters’ Line', at: () => ({ x: TOWN.x1 - 6, z: TOWN.z0 - 10 }), r: 11 },
  cryptwood: { name: 'The Crypt Wood', at: (w) => ({ x: Math.round((w.crypt.x * 3 + TOWN.x1 * 2) / 5), z: Math.round((w.crypt.z * 3 + TOWN.z0 * 2) / 5) }), r: 12 },
};
function hollowSpot(w, name) {
  const S = HOLLOW_SPOTS[name];
  if (!S || !w.roads || !w.reach) return null;
  const memo = (w.storySpots ||= {});
  if (memo[name] !== undefined) return memo[name];
  const c = S.at(w), open = (x, z) => w.inMap(x, z) && w.reach[w.I(x, z)] && w.walkable(x, z) && !w.road[w.I(x, z)] && !w.inTown(x, z, 4);
  let best = null, most = -1;
  for (let rad = 0; rad <= 10 && most < 20; rad++) for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad || !open(c.x + dx, c.z + dz)) continue;
    let room = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (open(c.x + dx + a, c.z + dz + b)) room++;
    if (room > most) { most = room; best = { x: c.x + dx, z: c.z + dz }; }
  }
  return (memo[name] = best && { ...best, r: S.r, name: S.name });
}

// ---- the save ----
/** The story's part of the save, mended if a field is missing (party.js migrate() gives a new save its blank). */
export function storyOf(st) {
  const s = (st.story ||= {});
  s.q ||= {}; s.flags ||= {}; s.items ||= {}; s.bosses ||= {}; s.seen ||= {}; s.lore ||= {}; s.picks ||= [];
  s.kills ||= { ...(st.kills || {}) };
  return s;
}
export const zoneNow = (st) => String(st.zone || 'hollow').split('@')[0];
export const flagOf = (st, k) => storyOf(st).flags[k];
export const questState = (st, id) => storyOf(st).q[id]?.state || null;
export const questDone = (st, id) => questState(st, id) === 'done';

/** A condition (see the head of the file) against the save. */
export function cond(st, c) {
  if (!c) return true;
  const s = storyOf(st);
  const term = (t) => {
    t = t.trim();
    if (t[0] === '!') return !term(t.slice(1));
    if (t.startsWith('hero:')) return st.party.includes(t.slice(5));
    if (t.startsWith('has:')) return !!st.heroes[t.slice(4)];
    if (t.startsWith('done:')) return s.q[t.slice(5)]?.state === 'done';
    if (t.startsWith('item:')) return (s.items[t.slice(5)] || 0) > 0;
    const most = /^(\d+)\+:(.*)$/.exec(t);                // 'N+:a,b,c': at least N of the terms hold
    if (most) return most[2].split(',').filter((x) => x.trim() && term(x)).length >= +most[1];
    if (t.includes('=')) { const [k, v] = t.split('='); return String(s.flags[k] ?? '') === v; }
    return !!s.flags[t];
  };
  return c.split('|').some((any) => any.split('&').every(term));
}

const COUNT = ['None', 'One', 'Two', 'Three', 'Four'];
/** A scene's lines as they would be said now: conditions applied, the player's name put in, {bells} the count home. */
export function sceneLines(st, scene) {
  const f = storyOf(st).flags, bells = COUNT[['bell_north', 'bell_east', 'bell_south', 'bell_west'].filter((k) => f[k]).length];
  return (scene || []).filter((l) => cond(st, l[2])).map(([who, text]) => [who, text.replaceAll('{name}', st.name || 'traveller').replaceAll('{bells}', bells)]);
}

// ---- what a step asks, in the journal's words ----
const bossDown = (st, step) => {
  const s = storyOf(st), zone = step.zone || 'hollow';
  if (zone === 'hollow' && step.kind) return (st.kills?.[step.kind] || 0) > 0;
  return !!(s.bosses[zone] || st.zones?.[zone]?.boss);
};
export function stepProgress(st, q, step, s) {
  if (step.t === 'kill') return [Math.min(step.n, s.n || 0), step.n];
  if (step.t === 'have' && step.party) return [Math.min(step.party, st.party.length), step.party];
  if (step.t === 'wait') return [Math.min(step.days, st.day - (s.day0 ?? st.day)), step.days];
  if (step.t === 'bring') return [Math.min(step.n || 1, storyOf(st).items[step.item] || 0), step.n || 1];
  return null;
}
/** Every quest in hand, the main road first: [{ q, s, step, say, prog }]. */
export function activeQuests(st) {
  const sto = storyOf(st);
  return STORY.filter((q) => sto.q[q.id]?.state === 'active').sort((a, b) => LINE_ORDER[a.line] - LINE_ORDER[b.line])
    .map((q) => { const s = sto.q[q.id], step = q.steps[s.step]; return { q, s, step, say: step?.say || '', prog: step ? stepProgress(st, q, step, s) : null }; });
}
export const doneQuests = (st) => STORY.filter((q) => storyOf(st).q[q.id]?.state === 'done').sort((a, b) => (storyOf(st).q[b.id].n0 || 0) - (storyOf(st).q[a.id].n0 || 0));

/** Where each step in hand wants the party: [{ quest, name, line, type, zone, poi, npc, kind, n, left, say }]. A side
 * quest not yet taken up is there too, as type 'offer', at whoever would give it. Auto-play's travel reads this. */
export function questTargets(st) {
  const out = [];
  for (const { q, s, step, say } of activeQuests(st)) {
    if (!step) continue;
    const t = { quest: q.id, name: q.name, line: q.line, type: step.t, zone: step.zone || (step.t === 'talk' && !step.poi ? STORY_NPCS[step.npc]?.zone : null) || q.zone || null, poi: step.poi || null, npc: step.npc || null, kind: step.kind || null, say };
    if (step.t === 'kill') { t.n = step.n; t.left = Math.max(0, step.n - (s.n || 0)); }
    if (step.t === 'have') t.hero = step.hero || null;
    out.push(t);
  }
  const sto = storyOf(st);
  for (const q of STORY) if (q.line === 'side' && !sto.q[q.id] && ready(st, q)) out.push({ quest: q.id, name: q.name, line: 'side', type: 'offer', zone: q.zone || (q.at || '').split('.')[0] || null, poi: q.at || null, npc: q.giver || null, say: 'Someone here has something to ask.' });
  return out;
}
// (The story opens zones by flags its rewards set: st.flags['open_<id>'], and 'bells' and 'act3' for the gated ones.
// It shuts nothing: a party strong enough to walk a road before the story sends it there may, and the world's own
// rule in zones.js canEnter holds. So it gives zones.js no gate of its own.)

/** May a paper on the board be taken yet? The Hollow's own always; one for the land beyond, once the party has been
 * where that kind walks and is within a few levels of it. */
export function boardOpen(st, q) {
  if (!q || q.lvl == null) return true;
  if ((lead(st)?.lvl || 1) < q.lvl - 4) return false;
  const homes = ZONES.filter((z) => z.foes?.includes(q.kill) || z.boss?.kind === q.kill);
  return !homes.length || homes.some((z) => st.zones?.[z.id]?.seen);
}

/** The HUD's tracker: the story's quests in hand, the main road first, as [{ name, say, prog, line, poi }] (poi: the
 * place the step wants, if it names one: Quests.bearing says which way it lies). */
export function trackerLines(st, n = 3) {
  return activeQuests(st).filter((a) => a.step).slice(0, n).map((a) => ({ name: a.q.name, say: a.say, prog: a.prog, line: a.q.line, poi: a.step.poi || null }));
}

const ready = (st, q) => list(q.after).every((id) => questDone(st, id)) && cond(st, q.when) && (!q.hero || !!st.heroes[q.hero]);
// a companion's quest begins with them walking in the line, so the one it is about is there to say it
const due = (st, q) => ready(st, q) && (q.line !== 'companion' || st.party.includes(q.hero));
const ACTS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];

// every boss step there is, by where and who: a lord's words are said when the fight happens, whatever quest is in hand
const BOSS_STEPS = [];
for (const q of STORY) q.steps.forEach((step, i) => { if (step.t === 'boss') BOSS_STEPS.push({ q, i, step, key: (step.zone || 'hollow') + (step.kind ? ':' + step.kind : '') }); });

export class Quests {
  constructor(g) { this.g = g; this.busy = false; this.t = 0; this.idle = 0; this.hits = new Set(); this.zone = null; this.bannerAt = -1e9; }
  get st() { return this.g.st; }
  get sto() { return storyOf(this.st); }

  /** A save taken up: its story mended, and the main road begun if it never was (a save from before there was one). */
  begin() {
    const st = this.st, sto = this.sto;
    this.hits.clear(); this.idle = 0; this.zone = zoneNow(st);
    if (st.flags.opened && !Object.keys(sto.q).length) {
      // (an old save: Lisandra's two first errands were kept in st.quests)
      const old = st.quests || {};
      if (old.first?.state === 'done') this.mark('m01');
      if (old.six?.state === 'done') { this.mark('m02'); this.mark('m03'); }
    }
  }
  mark(id) { const q = QUEST[id]; if (q) this.sto.q[id] = { state: 'done', step: q.steps.length, log: [], n0: this.sto.picks.length }; }

  // ---- the first night: who the player buried, then the first errand ----
  opening() {
    return this.guard(async () => {
      await this.choose(OPENING_CHOICE);
      await this.start(QUEST.m01, true);
      save(this.st);
    });
  }
  /** A title across the screen; a second one inside a few seconds of the last goes to the log instead. */
  banner(title, sub) {
    const now = performance.now();
    if (now - this.bannerAt < 2500) { this.g.ui.toast(`${title}. ${sub}`); return; }
    this.bannerAt = now;
    this.g.ui.banner(title, sub);
  }

  // ---- scenes ----
  async play(scene) {
    const lines = sceneLines(this.st, scene);
    if (!lines.length) return;
    await this.calm();
    this.idle = 0;
    await this.g.ui.dialog(lines);
  }
  /** The story waits for a fight to be over: a scene or a fork is never put over one (it would stop the fight's HUD). */
  async calm() { while (this.g.battle) await new Promise((r) => setTimeout(r, 250)); }
  /** A fork in the story. It waits for the player; under auto-play a minute's clock runs and the first is taken (not
   * for a choice with `clock: false`: that one waits for the player, auto-play or not). */
  async choose(c) {
    const g = this.g, st = this.st, sto = this.sto;
    if (sto.flags[c.id] != null) return;
    await this.calm();
    const opts = c.options.filter((o) => cond(st, o.when)), secs = c.clock === false ? 0 : 60;
    let got = await g.ui.choose(c.title, c.sub || '', opts.map((o) => ({ name: o.name, desc: o.desc, value: o })), secs, secs ? ' Auto-play will take the first in a minute. Choose now if you want a say.' : '');
    if (!got || !got.id) got = opts[0];
    sto.flags[c.id] = got.id;
    for (const k in got.set || {}) sto.flags[k] = got.set[k];
    for (const k of list(got.give)) sto.items[k] = (sto.items[k] || 0) + 1;
    sto.picks.push({ id: c.id, pick: got.id, day: st.day });
    if (got.note) this.keep(c.quest, got.note);
    save(st);
    await this.play(got.scene);
    for (const k of list(got.take)) sto.items[k] = Math.max(0, (sto.items[k] || 0) - 1);
  }
  keep(qid, text) {
    const s = qid && this.sto.q[qid];
    if (s) (s.log ||= []).push(text);
    note(this.st, 'story', text);
  }
  /** Somebody in the line says something about what has just happened: their own line if they have one. */
  react(ev) {
    const g = this.g, pool = BANTER[ev];
    if (!pool) return;
    setTimeout(() => {
      if (!g.st || g.mode !== 'explore') return;
      const own = Array.isArray(pool) ? [] : partyHeroes(g.st).filter((h) => h.hp > 0 && pool[h.heroId]);
      if (own.length && Math.random() < 0.75) { const h = pick(own); g.ui.speak(h.name, pick(pool[h.heroId])); } else g.banter.say(ev, { force: true });
    }, 1500);
  }

  // ---- a quest's life ----
  async start(q, quiet = false) {
    const st = this.st, sto = this.sto;
    if (sto.q[q.id]) return;
    sto.q[q.id] = { state: 'active', step: 0, n: 0, day0: st.day, log: [], n0: sto.picks.length + Object.keys(sto.q).length };
    (fresh(st).story ||= {})[q.id] = 1;
    await this.play(q.offer || q.intro);
    if (!quiet || q.line === 'main') this.banner(q.name, q.line === 'main' ? `The road · Act ${ACTS[q.act || 1]}` : q.line === 'companion' ? `${HEROES[q.hero]?.name.split(' ')[0] || 'A companion'} asks something of you` : 'Something asked of you');
    note(st, 'story', `Began: ${q.name}.`);
    this.enter(q);
    save(st);
  }
  /** Standing at a step's start: what it counts from. */
  enter(q) { const s = this.sto.q[q.id]; s.n = 0; s.day0 = this.st.day; this.hits.delete(q.id); this.idle = 0; }

  /** Is the step this quest stands at done? */
  stepDone(q, s) {
    const g = this.g, st = this.st, step = q.steps[s.step], sto = this.sto;
    if (!step) return true;
    const here = !step.zone || step.zone === zoneNow(st);
    switch (step.t) {
      case 'go': case 'find': return here && (!step.poi || this.hits.has(q.id) || this.near(step.poi) || this.lost(step.poi));
      case 'talk': return this.hits.has(q.id) || (!this.npc(step.npc) && this.unmet(step));
      case 'kill': return (s.n || 0) >= step.n;
      case 'boss': return bossDown(st, step);
      case 'bring': return (sto.items[step.item] || 0) >= (step.n || 1) && (this.hits.has(q.id) || (!this.npc(step.npc) && this.unmet(step)));
      case 'have': return step.hero ? st.party.includes(step.hero) : st.party.length >= step.party;
      case 'wait': return st.day - (s.day0 ?? st.day) >= step.days;
      case 'choice': return true;
      default: return true;
    }
    void g;
  }
  // somebody the world has not stood anywhere: the step is met where they would be, or after a while in their zone
  unmet(step) {
    const zone = step.zone || STORY_NPCS[step.npc]?.zone || 'hollow', poi = step.poi || STORY_NPCS[step.npc]?.poi;
    if (zone !== zoneNow(this.st)) return false;
    return poi ? this.near(poi) || this.lost(poi) : this.idle > 10;
  }
  /** The effects of a step, once: what it sets and gives (before its scene, which may count them), its scene, its
   * fork, what it takes (after, since the scene may still speak of it), its line in the account. */
  async runStep(q, i) {
    const st = this.st, sto = this.sto, step = q.steps[i], key = q.id + '#' + i;
    if (sto.seen[key]) return;
    sto.seen[key] = st.day;
    for (const k in step.set || {}) sto.flags[k] = step.set[k];
    for (const k of list(step.give)) sto.items[k] = (sto.items[k] || 0) + 1;
    for (const z of list(step.open)) st.flags['open_' + z] = true;
    if (step.dread) st.dread = Math.min(100, (st.dread || 0) + step.dread);   // (time spent while the dead are not idle)
    await this.play(step.scene || step.after);
    if (step.choice && cond(st, step.choice.when)) await this.choose({ ...step.choice, quest: q.id });
    await this.play(step.then);
    for (const k of list(step.take)) sto.items[k] = Math.max(0, (sto.items[k] || 0) - 1);
    if (step.note) this.keep(q.id, step.note);
    if (step.banter) this.react(step.banter);
  }
  async finish(q) {
    const g = this.g, r = q.reward || {};
    await this.play(q.outro);
    const st = this.st, sto = this.sto, s = sto?.q?.[q.id];   // (read after the scene: a save loaded meanwhile has its own)
    if (!s) return;
    s.state = 'done';
    delete fresh(st).story?.[q.id];
    const got = [];
    if (r.gold) { st.gold += r.gold; got.push(`${r.gold} gold`); }
    if (r.xp) {
      for (const h of partyHeroes(st)) {
        const n = Math.round((PARTY.xpNeed ? PARTY.xpNeed(h.lvl) : 40 + 25 * h.lvl * h.lvl) * r.xp);
        if (gainXp(h, n)) { g.ui.toast(`${h.name.split(' ')[0]} reaches level ${h.lvl}.`); note(st, 'level', `${h.name} reached level ${h.lvl}.`); }
      }
      got.push('experience');
    }
    for (const k in r.consum || {}) st.consum[k] = (st.consum[k] || 0) + r.consum[k];
    for (const it of list(r.items)) {
      const L = lead(st), C = CLASSES[L.cls], kind = it.slot === 'weapon' ? C.weapon[0] : it.slot === 'armor' ? C.armor : it.slot;
      const made = makeItem(kind, tierForLevel(L.lvl), it.rar ?? 2);
      g.stuff(made); got.push(itemName(made));
    }
    if (r.points) { for (const h of Object.values(st.heroes)) PARTY.grantPoints?.(h, r.points); if (PARTY.grantPoints) got.push(`${r.points} passive point${r.points > 1 ? 's' : ''} each`); }
    if (r.recruit && !st.heroes[r.recruit] && recruit(st, r.recruit)) { g.partyChanged(false); got.push(`${HEROES[r.recruit].name} joins`); }
    for (const z of list(r.open)) st.flags['open_' + z] = true;
    for (const k in r.set || {}) { sto.flags[k] = r.set[k]; }
    for (const k of list(r.flags)) st.flags[k] = true;      // the game's own flags (the world's gates: 'roads', 'bells', 'act3')
    if (r.boon) st.boonDue = (st.boonDue || 0) + 1;
    if (q.done) this.keep(q.id, q.done);
    this.bannerAt = -1e9;
    this.banner(q.line === 'main' ? q.name : 'Done: ' + q.name, got.join(' · ') || 'It is done');
    note(st, 'quest', `Done: ${q.name}.${got.length ? ' ' + got.join(', ') + '.' : ''}`);
    if (!music.stinger('triumph')) sfx.level();
    g.ui.refresh(); save(st);
    if (r.boon) g.offerBoon?.();
  }

  // ---- where things are ----
  npc(id) { return id ? this.g.explore?.npcs.find((n) => n.id === id) || null : null; }
  /** A point of interest of the zone the party is in: { x, z, r }, or null if the world has no such place (yet). */
  locate(id) {
    const g = this.g, w = g.world, st = this.st;
    if (!id || !w) return null;
    const [zone, name] = id.split('.');
    if (zone !== zoneNow(st)) return null;
    const p = Array.isArray(w.pois) ? w.pois.find((o) => o.id === id) : w.pois?.[id] || w.poi?.(id);
    if (p && p.x != null) return { x: p.x, z: p.z, r: p.r || 4 };
    if (zone !== 'hollow') return null;
    if (HOLLOW_SPOTS[name]) return hollowSpot(w, name);
    const reg = { fort: 1, court: 2, abbey: 3, halt: 4 }[name];
    if (reg) { const pl = w.places?.find((o) => o.region === reg); return pl ? { x: pl.cx, z: pl.cz, r: Math.max(pl.w, pl.d) / 2 + 5 } : null; }
    if (name === 'well' && w.well) return { x: w.well.x, z: w.well.z, r: 1.5 };
    if (name === 'square' && w.board) return { x: w.board.x, z: w.board.z, r: 2 };
    if ((name === 'inn' || name === 'cellar')) { const b = w.buildings?.find((o) => o.id === 'inn'); return b ? { x: b.front.x, z: b.front.z, r: 2.5 } : null; }
    if (name === 'crypt' && w.crypt) return { x: w.crypt.x, z: w.crypt.z + w.crypt.r, r: w.crypt.r + 3 };
    if (name === 'hill' && w.lisandraSpot) return { x: w.lisandraSpot.x, z: w.lisandraSpot.z, r: 4 };
    return null;
  }
  near(id) { const p = this.locate(id), L = this.g.explore?.leader; return !!p && !!L && Math.max(Math.abs(L.x - p.x), Math.abs(L.z - p.z)) <= p.r; }
  /** Which way a place lies from the party, in a word the tracker can show ('north-east'), or '' if it is here, in
   * another zone, or nowhere the world knows. */
  bearing(id) {
    const p = id && this.locate(id), L = this.g.explore?.leader;
    if (!p || !L || this.near(id)) return '';
    const a = Math.atan2(-(p.z - L.z), p.x - L.x) * 180 / Math.PI;        // (-z is north, +x east)
    return ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'][((Math.round(a / 45) % 8) + 8) % 8];
  }
  // a place the world does not have: it is taken as reached after a little while in its zone, so the story is never stuck
  lost(id) { return id.split('.')[0] === zoneNow(this.st) && !this.locate(id) && this.idle > 10; }

  // ---- hooks ----
  /** Before an npc's own lines. True if the story had something to say through them. */
  async onTalk(npc) {
    const id = npc?.id || npc, st = this.st;
    if (!st || this.busy) return false;
    for (const { q, step } of activeQuests(st)) {
      if (!step || step.npc !== id || !['talk', 'bring'].includes(step.t)) continue;
      if (step.t === 'bring' && (this.sto.items[step.item] || 0) < (step.n || 1)) continue;
      this.hits.add(q.id);
      await this.pump();
      return true;
    }
    const offer = STORY.find((q) => q.line === 'side' && q.giver === id && !this.sto.q[q.id] && ready(st, q));
    if (offer) { await this.guard(() => this.start(offer)); return true; }
    return false;
  }
  async onFind(id) { return this.onPoi(id); }
  async onPoi(id) {
    const st = this.st;
    if (!st) return false;
    let hit = false;
    for (const { q, step } of activeQuests(st)) if (step && step.poi === id && ['go', 'find', 'talk', 'bring'].includes(step.t)) { this.hits.add(q.id); hit = true; }
    if (LORE.some((l) => l.at === id && !this.sto.lore[l.id])) hit = true;
    this.at = id;
    if (hit) await this.pump();
    return hit;
  }
  onZone(id) { this.idle = 0; this.hits.clear(); this.at = null; this.zone = id || zoneNow(this.st); }
  /** A lord's words before the fight: a promise while they are said, or null if there are none (or they have been). */
  beforeFight(foes) {
    const st = this.st, zone = zoneNow(st);
    const boss = (foes || []).find((f) => f.z?.lord || f.z?.boss || f.lord || f.boss);
    if (!boss) return null;
    const hit = BOSS_STEPS.find((b) => b.step.before && (b.key === zone + ':' + boss.z?.id || (zone !== 'hollow' && b.key === zone)));
    if (!hit || this.sto.seen[hit.key + ':before']) return null;
    this.sto.seen[hit.key + ':before'] = st.day;
    return this.play(hit.step.before);
  }
  /** A fight is over (main.js endBattle, before the party is stood up again: the leader is still where it began).
   * slain: the ids of the dead it put down. */
  onBattleEnd(how, report = {}, slain = []) {
    const st = this.st, sto = this.sto, zone = zoneNow(st);
    if (how === 'win') for (const id of report.lords || []) { sto.bosses[zone + ':' + id] = st.day; if (zone !== 'hollow') sto.bosses[zone] = st.day; }
    this.sync(slain);
    for (const id in st.slain) if (id.startsWith('story:')) delete st.slain[id];     // (the story's own come and go)
  }
  /** The kills since last looked, counted toward whatever steps want them: only in the zone they name, and for a step
   * bound to a place, only a fight there (or the dead the step stood up there, wherever they were put down). */
  sync(slain = []) {
    const st = this.st, sto = this.sto, zone = zoneNow(st);
    const delta = {}; let any = 0;
    for (const k in st.kills) { const d = st.kills[k] - (sto.kills[k] || 0); if (d > 0) { delta[k] = d; any += d; sto.kills[k] = st.kills[k]; } }
    if (!any) return;
    for (const { q, s, step } of activeQuests(st)) {
      if (!step || step.t !== 'kill' || (step.zone && step.zone !== zone)) continue;
      let n = step.kind === 'any' ? any : list(step.kind).reduce((a, k) => a + (delta[k] || 0), 0);
      if (step.poi && this.locate(step.poi) && !this.near(step.poi)) n = Math.min(n, slain.filter((id) => String(id).startsWith(`story:${q.id}:`)).length);
      s.n = (s.n || 0) + n;
    }
  }

  // ---- the dead a kill step bound to a place wants, stood up there if there are too few ----
  /** How many of the dead a step could count stand at its place now, and the place: { p, have, left }. */
  standing(q, s, step) {
    const p = this.locate(step.poi), ex = this.g.explore;
    if (!p || !ex) return null;
    const kinds = step.kind === 'any' ? null : list(step.kind);
    const have = ex.foes.filter((f) => f.alive !== false && (!kinds || kinds.includes(f.z.id)) && Math.max(Math.abs(f.x - p.x), Math.abs(f.zz - p.z)) <= p.r).length;
    return { p, have, left: Math.max(0, step.n - (s.n || 0)) };
  }
  raise() {
    const g = this.g, st = this.st, ex = g.explore, w = g.world, zone = zoneNow(st);
    if (!ex || !w || ex.busy) return;
    for (const { q, s, step } of activeQuests(st)) {
      if (!step || step.t !== 'kill' || !step.poi || (step.zone && step.zone !== zone) || step.poi.split('.')[0] !== zone) continue;
      const at = this.standing(q, s, step);
      if (!at || at.have >= at.left) continue;
      const { p } = at, L = ex.leader, kind = KIND[step.kind === 'any' ? 'shambler' : list(step.kind)[0]] ?? 0;
      // in threes, a few paces apart, so one fight is not all of them; never under the party's nose
      const top = lead(st).lvl + 1, lvl = Math.max(1, Math.min(top, 1 + 2 * Math.max(0, Math.min(4, Math.floor((Math.hypot(p.x - TOWN.cx, p.z - TOWN.cz) - 24) / 11)))));
      const GROUPS = [[0, 0], [6, 2], [-5, 4], [2, -6], [-6, -3], [5, 7]];
      const taken = new Set(ex.foes.map((f) => f.x + ',' + f.zz));
      const free = (x, z, room) => w.inMap(x, z) && (!w.reach || w.reach[w.I(x, z)]) && w.walkable(x, z) && !(w.inTown && w.inTown(x, z, 4)) && !taken.has(x + ',' + z) && !ex.npcAt.has(z * MAPN + x)
        && Math.max(Math.abs(x - L.x), Math.abs(z - L.z)) > room && Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) <= p.r && !ex.actors.some((a) => a.x === x && a.z === z);
      // (out of sight of the party if there is room; if it is standing in the middle of the place, a little nearer)
      for (let made = 0, room = 7; room >= 4 && made < at.left - at.have; room -= 3) for (let slot = 0; made < at.left - at.have && slot < GROUPS.length * 3; slot++) {
        const [gx, gz] = GROUPS[Math.floor(slot / 3)], ox = gx + (slot % 3) - 1, oz = gz + ((slot % 3) === 1 ? 1 : 0);
        let spot = null;
        for (let rad = 0; rad <= 2 && !spot; rad++) for (let dz = -rad; dz <= rad && !spot; dz++) for (let dx = -rad; dx <= rad; dx++) if (free(p.x + ox + dx, p.z + oz + dz, room)) { spot = [p.x + ox + dx, p.z + oz + dz]; break; }
        if (!spot) continue;
        this.raised = (this.raised || 0) + 1;
        ex.addFoe(`story:${q.id}:${this.raised}`, kind, Math.min(top, lvl + (made % 2)), spot[0], spot[1], this.raised);
        taken.add(spot[0] + ',' + spot[1]); made++;
      }
    }
  }

  // ---- the turn of the crank ----
  update(dt) {
    const g = this.g;
    if (!this.st || g.mode !== 'explore' || !g.explore || g.explore.busy) return;
    if (zoneNow(this.st) !== this.zone) this.onZone(zoneNow(this.st));
    this.idle += dt;
    if ((this.raiseT = (this.raiseT ?? 1) - dt) <= 0) { this.raiseT = 1.5; if (!this.busy) this.raise(); }
    if ((this.t -= dt) > 0) return;
    this.t = 0.35;
    if (!this.busy) this.pump();
  }
  async guard(fn) {
    if (this.busy) return false;
    this.busy = true; this.g.storyBusy = true;
    try { return await fn(); } catch (e) { console.error('story', e); return false; } finally { this.busy = false; this.g.storyBusy = false; }
  }
  /** Do whatever is due, one thing after another, until nothing is. */
  pump() {
    const g = this.g;
    // (the book open over the game under auto-play does not hold the story up; a window the player opened does)
    if (!this.st || this.busy || g.mode !== 'explore' || g.battle || (g.ui.isOpen?.() && !g.ui.overlay)) return Promise.resolve(false);
    return this.guard(async () => {
      let did = false;
      for (let guardN = 0; guardN < 40; guardN++) {
        if (g.mode !== 'explore' || g.battle) break;
        if (!(await this.one())) break;
        did = true;
      }
      if (did) { g.ui.refresh(); save(this.st); }
      return did;
    });
  }
  /** One thing, if anything is due. */
  async one() {
    const st = this.st, sto = this.sto;
    this.sync();
    // a lord is down: what was said over them, whichever quest that belongs to
    for (const b of BOSS_STEPS) if (bossDown(st, b.step) && !sto.seen[b.q.id + '#' + b.i] && (b.step.after || b.step.choice)) { await this.runStep(b.q, b.i); return true; }
    // quests in hand
    for (const { q, s } of activeQuests(st)) {
      if (s.step >= q.steps.length) { await this.finish(q); return true; }
      const step = q.steps[s.step];
      // a step for a road not taken is passed over
      if (step.when && !cond(st, step.when)) { sto.seen[q.id + '#' + s.step] = st.day; s.step++; if (s.step >= q.steps.length) await this.finish(q); else this.enter(q); return true; }
      if (!this.stepDone(q, s)) continue;
      await this.runStep(q, s.step);
      s.step++;
      if (s.step >= q.steps.length) await this.finish(q); else this.enter(q);
      return true;
    }
    // quests that begin by themselves: the main road, and a companion with something on their mind
    // (m01 begins with the first night; a save from before the story had it begins it here)
    for (const q of STORY) {
      if (sto.q[q.id] || q.line === 'side' || (q.id === 'm01' && !st.flags.opened) || !due(st, q)) continue;
      if (q.id === 'm01' && sto.flags[OPENING_CHOICE.id] == null) await this.choose(OPENING_CHOICE);
      await this.start(q); return true;
    }
    // a side quest met where it lives, when nobody is standing there to offer it
    for (const q of STORY) {
      if (q.line !== 'side' || sto.q[q.id] || !ready(st, q)) continue;
      const zone = q.zone || (q.at || '').split('.')[0];
      if (zone !== zoneNow(st) || (q.giver && this.npc(q.giver))) continue;
      if (q.at ? this.near(q.at) || this.lost(q.at) : this.idle > 10) { await this.start(q); return true; }
    }
    // what is written on things
    for (const l of LORE) {
      if (sto.lore[l.id] || !cond(st, l.when)) continue;
      if (l.at.split('.')[0] !== zoneNow(st) || !(this.near(l.at) || this.at === l.at)) continue;
      sto.lore[l.id] = st.day;
      await this.play([['', l.text]]);
      note(st, 'find', `${l.name}: ${l.text}`);
      return true;
    }
    return false;
  }

  // ---- for auto-play: where the story wants the party, as one of Auto.goals()'s goals ----
  // Here: whoever is to be spoken to, the place to stand, the dead it wants put down (no more than the orders' nerve
  // over the party). Elsewhere: the road to the zone the main road or a companion wants, if it is open and no more
  // than a level over the party. And a wait: a night's sleep, by the inn or a waystone.
  autoGoal() {
    const g = this.g, st = this.st, ex = g.explore, zone = zoneNow(st);
    if (!ex || !st) return null;
    const lvl = lead(st).lvl, nerve = st.orders?.nerve ?? 2;
    const targets = questTargets(st);
    const whyOf = (t) => (t.line === 'main' ? 'Following the road' : t.line === 'companion' ? 'On a companion’s errand' : 'Seeing to something asked');
    const here = (t) => {
      const q = QUEST[t.quest];
      const why = whyOf(t);
      const n = t.npc && this.npc(t.npc);
      if (n && ['talk', 'bring', 'offer'].includes(t.type)) return { why, detail: q.name, targets: [n], act: (x) => g.interact({ kind: 'npc', npc: x }) };
      const p = t.poi && this.locate(t.poi);
      if (p && ['go', 'find', 'talk', 'bring', 'offer'].includes(t.type)) {
        if (this.near(t.poi)) return null;                       // (there already: the step will see to itself)
        return { why, detail: q.name, targets: [{ x: Math.round(p.x), z: Math.round(p.z) }], near: Math.max(1, Math.min(6, Math.floor(p.r))), act: () => { this.onPoi(t.poi); } };
      }
      if (t.type === 'kill') {
        const kinds = list(t.kind), at = t.poi ? this.locate(t.poi) : null;
        // (a step bound to a place: the dead there, or the road to it while there are none to be seen)
        const foes = ex.foes.filter((f) => (t.kind === 'any' || kinds.includes(f.z.id)) && f.level <= lvl + nerve + 1 && (!at || Math.max(Math.abs(f.x - at.x), Math.abs(f.zz - at.z)) <= at.r));
        if (foes.length) return { why, detail: q.name, targets: foes.map((f) => ({ x: f.x, z: f.zz })), act: null, near: 3, wild: true };
        if (at && !this.near(t.poi)) return { why, detail: `${q.name}: ${at.name || 'the place'}`, targets: [{ x: at.x, z: at.z }], near: 4, act: null };
      }
      if (t.type === 'boss') {
        const step = q.steps[this.sto.q[q.id].step];
        const foes = ex.foes.filter((f) => (f.z.lord || f.z.boss || f.boss) && (!step.kind || f.z.id === step.kind) && f.level <= lvl + nerve);
        if (foes.length) return { why, detail: q.name, targets: foes.map((f) => ({ x: f.x, z: f.zz })), act: null, near: 3, wild: true };
      }
      if (t.type === 'wait') {
        const away = g.travel?.away, ws = g.world.waystone, inn = ex.npcs.find((o) => o.id === 'aggie');
        const at = away ? ws && g.travel.beside?.(g.world, ws) && ws : inn;
        if (at) return { why, detail: `${q.name}: a night’s sleep`, targets: [at], act: () => g.rest() };
      }
      return null;
    };
    // the main road and the companions here; then the road to where they want the party; then what strangers ask here
    const local = (side) => { for (const t of targets) if ((t.line === 'side') === side && (!t.zone || t.zone === zone)) { const got = here(t); if (got) return got; } return null; };
    return local(false) || this.roadTo(targets, zone, lvl, whyOf) || local(true);
  }
  // the road to the zone the main road or a companion wants, if it is open and no more than a level over the party
  roadTo(targets, zone, lvl, whyOf) {
    const g = this.g, st = this.st, tr = g.travel;
    if (!tr?.hops) return null;
    for (const t of targets) {
      if (t.line === 'side' || !t.zone || t.zone === zone || !ZONE[t.zone]) continue;
      const Z = ZONE[t.zone];
      if (!canEnter(Z.id, st) || Z.level[0] > lvl + 1) continue;
      const w = g.world, ws = w.waystone && tr.beside?.(w, w.waystone) ? w.waystone : null, path = tr.hops(zone, Z.id);
      let goal = null;
      if (ws && st.zones?.[Z.id]?.way && (!path || path.length > 1)) goal = { targets: [ws], act: () => { tr.foundWay(); tr.toWay(Z.id); } };
      else if (path) { const e = w.exits?.find((o) => o.to === path[0] && !o.deeper); if (e) goal = { targets: e.tiles, near: 0, act: null }; }
      if (goal) return { why: `${whyOf(t)}: the road to ${Z.name}`, detail: QUEST[t.quest].name, ...goal };
    }
    return null;
  }

  /** For whoever is trying the story out: finish the step in hand without doing it (window.game.quests.skip()). */
  async skip(id) {
    const a = activeQuests(this.st).find((o) => !id || o.q.id === id);
    if (!a) return false;
    const { q, s, step } = a;
    if (step?.t === 'boss') { this.sto.bosses[step.zone || 'hollow'] = this.st.day; if (step.kind) this.st.kills[step.kind] = (this.st.kills[step.kind] || 0) + 1; this.sto.kills = { ...this.st.kills }; }
    if (step?.t === 'kill') s.n = step.n;
    if (step?.t === 'wait') s.day0 = this.st.day - step.days;
    if (step?.t === 'bring') this.sto.items[step.item] = step.n || 1;
    if (step?.t === 'have' && step.hero && !this.st.heroes[step.hero]) recruit(this.st, step.hero);
    this.hits.add(q.id);
    return this.pump();
  }
}
