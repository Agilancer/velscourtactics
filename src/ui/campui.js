// The Camp leaf of the book: what the player sees to while auto-play does the walking (game/camp.js has the rules).
// Four parts: the camp's upgrades (bought with relics), expeditions for whoever is waiting at the inn, the bench
// (gems cut up a grade, kit tempered up a tier with dust), and the bestiary (kinds of the dead studied for harm).
import { el, esc } from '../core/util.js';
import { CLASSES } from '../data/classes.js';
import { ZOMBIES } from '../data/enemies.js';
import { RARITY, TIERS, GEM_GRADES, gemInfo, itemName, itemLines, dustFor, temperCost } from '../data/items.js';
import { gainXp, addToBag, setBoons, SLOTS, lead } from '../game/party.js';
import { CAMP, campLevel, campCost, buyCamp, STUDY_AT, studyRank, studyReady, studyDue, studyBonus, studyFor, setStudyFor, STUDY_LIFE_MAX, autoCut, EXPEDS, expedSlots, expedOf, sendOut, expedDone, expedsDue, expedSpoils, canCombine, combine, salvage, canTemper, temperItem } from '../game/camp.js';
import { note } from '../game/chronicle.js';
import { sfx } from '../core/audio.js';
import { itemPic, gemPic, goodsPic, roleIcons, ic } from './art.js';

const dot = (n) => (n ? `<i class="dot">${n > 1 ? n : ''}</i>` : '');
const first = (h) => h.name.split(' ')[0];
const clock = (secs) => { const m = Math.max(0, Math.ceil(secs / 60)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
/** What is waiting on the player here: expeditions back (the bestiary writes itself up). */
export const campDots = (st) => expedsDue(st) + studyDue(st);

export function drawCamp(ui, b) {
  const g = ui.g, st = g.st, V = (ui.cc ||= { sub: 'camp' });
  b.className = 'body camp';
  b.append(el('div', 'campbar', `<span title="Left by elites and lords. They buy the camp’s upgrades."><i class="cur relic"></i><b>${st.relics || 0}</b> relics</span><span title="What broken-down kit comes to. The bench spends it."><i class="cur dust"></i><b>${st.dust || 0}</b> dust</span><span><i class="ic ic-gold"></i><b>${st.gold}</b></span>`));
  const seg = el('div', 'seg subtabs');
  for (const [id, name, n] of [['camp', 'Camp', 0], ['exped', 'Expeditions', expedsDue(st)], ['bench', 'Bench', 0], ['beasts', 'Bestiary', studyDue(st)]]) {
    const x = el('button', V.sub === id ? 'on' : '', name + dot(n));
    x.onclick = () => { sfx.ui(); V.sub = id; ui.draw(); };
    seg.append(x);
  }
  b.append(seg);
  ({ camp: campTab, exped: expedTab, bench: benchTab, beasts: beastTab })[V.sub](ui, b);
}

function campTab(ui, b) {
  const st = ui.g.st;
  b.append(el('div', 'note', 'Relics come off elites and lords: the bolder the orders and the harder the setting, the more of them there are. Nothing here is bought for you.'));
  const grid = el('div', 'campgrid');
  for (const id in CAMP) {
    const C = CAMP[id], n = campLevel(st, id), max = n >= C.max, cost = campCost(id, n), can = !max && (st.relics || 0) >= cost;
    const c = el('div', 'campcard' + (can ? ' can' : ''), `<b>${C.name}</b><small>${n} of ${C.max}</small><i class="pips">${Array.from({ length: C.max }, (_, i) => `<u class="${i < n ? 'on' : ''}"></u>`).join('')}</i>
      <span>${n ? esc(C.desc(n)) : 'Not built.'}</span>${max ? '' : `<span class="next">Next: ${esc(C.desc(n + 1))}</span>`}`);
    const x = el('button', 'btn sm' + (can ? ' go' : ' off'), max ? 'Finished' : `Build · ${cost} relics`);
    if (can) x.onclick = () => { if (buyCamp(st, id)) { setBoons(st); ui.g.fixAll(); sfx.forge(); note(st, 'shop', `The camp’s ${C.name.toLowerCase()} raised to ${n + 1}.`); ui.draw(); } };
    c.append(x); grid.append(c);
  }
  b.append(grid);
}

function expedTab(ui, b) {
  const st = ui.g.st, out = st.exped || [], slots = expedSlots(st);
  b.append(el('div', 'note', `Whoever is waiting at the inn can be sent out on their own while the line walks. ${out.length} of ${slots} out. (Spare Tents, in the camp, let more go at once.) The clock runs while the game does.`));
  // who is out
  for (const e of [...out]) {
    const h = st.heroes[e.hero], E = EXPEDS.find((x) => x.id === e.id), done = expedDone(st, e);
    if (!h || !E) { out.splice(out.indexOf(e), 1); continue; }
    const C = CLASSES[h.cls], total = E.mins * 60, left = e.end - st.clock;
    const r = el('div', 'exrow' + (done ? ' done' : ''), `<span class="medal" style="--c:${C.color}">${roleIcons(C)}</span><div><b style="color:${C.color}">${esc(h.name)}</b><small>${esc(E.name)} · ${done ? 'back' : clock(left) + ' to go'}</small><i class="qbar${done ? ' ready' : ''}"><u style="width:${Math.min(100, 100 * (1 - left / total))}%"></u></i></div>`);
    const x = el('button', 'btn sm' + (done ? ' go' : ' off'), done ? 'See what they found' : 'Out');
    if (done) x.onclick = () => {
      const sp = expedSpoils(st, e), got = [];
      out.splice(out.indexOf(e), 1);
      st.gold += sp.gold; st.relics = (st.relics || 0) + sp.relics; st.dust = (st.dust || 0) + sp.dust;
      for (const gm of sp.gems) { st.gems[gm] = (st.gems[gm] || 0) + 1; got.push(gemInfo(gm).full); }
      for (const it of sp.items) { if (addToBag(st, it)) got.push(itemName(it)); else { st.dust += dustFor(it); got.push(`${itemName(it)} (no room: broken down)`); } }
      const ups = sp.xp ? gainXp(h, sp.xp) : 0;
      const said = `${first(h)} is back from ${E.name.toLowerCase().replace(/^./, (c) => c.toLowerCase())}: ${[sp.gold ? sp.gold + ' gold' : '', sp.relics ? sp.relics + ' relics' : '', sp.dust ? sp.dust + ' dust' : '', sp.xp ? sp.xp + ' experience' : '', ...got].filter(Boolean).join(', ')}.${ups ? ` Level ${h.lvl}.` : ''}`;
      note(st, 'find', said); ui.toast(said); sfx.coin(); ui.draw();
    };
    r.append(x); b.append(r);
  }
  // who could go
  const idle = st.reserve.filter((id) => st.heroes[id] && !expedOf(st, id));
  if (!st.reserve.length) b.append(el('div', 'note', 'Nobody is waiting at the inn. Past six in the line, that is where they wait; or rest someone from “The line” on the Party screen.'));
  else if (!idle.length && !out.length) b.append(el('div', 'note', 'Everyone at the inn is spoken for.'));
  const full = out.length >= slots;
  const V = ui.cc;
  if (idle.length) {
    if (!idle.includes(V.who)) V.who = idle[0];
    b.append(el('h4', '', 'Send someone'));
    const who = el('div', 'seg');
    for (const id of idle) { const h = st.heroes[id], x = el('button', V.who === id ? 'on' : '', `${esc(first(h))} <small>Lv ${h.lvl}</small>`); x.onclick = () => { V.who = id; sfx.ui(); ui.draw(); }; who.append(x); }
    b.append(who);
    for (const E of EXPEDS) b.append(ui.row(`<b>${E.name}</b><span>${E.desc}</span>`, [[full ? 'No tent free' : `Send ${esc(first(st.heroes[V.who]))}`, () => { if (sendOut(st, V.who, E.id)) { sfx.door?.(false); note(st, 'day', `${st.heroes[V.who].name} went out alone: ${E.name.toLowerCase()}.`); } }, full]], goodsPic(ic('pack'))));
  }
}

function benchTab(ui, b) {
  const st = ui.g.st, lvl = lead(st).lvl;
  const cut = autoCut(st);
  if (cut) ui.toast(`${cut} cut${cut > 1 ? 's' : ''} made at the bench.`);
  b.append(el('h4', '', 'Cut gems'));
  b.append(el('div', 'note', `Three of a grade make one of the next. ${st.opts.keepGems ? 'The bench is keeping them as they come: tap three of a kind to cut them yourself.' : 'The bench cuts them as they come in, up to the best it can.'} A gem set in a piece comes back when the piece is broken down.`));
  const gems = Object.keys(st.gems).filter((k) => st.gems[k] > 0).sort();
  const grid = el('div', 'baggrid satchel');
  for (const k of gems) {
    const can = canCombine(st, k), G = gemInfo(k);
    const c = el('button', 'cell' + (can ? ' lit' : ' unfit'), `${gemPic(k)}<b class="n">${st.gems[k]}</b>`);
    c.title = `${G.full}${can ? `: cut three into a ${GEM_GRADES[G.grade + 1]} ${G.name}` : ''}`;
    if (can) c.onclick = () => { const up = combine(st, k); if (up) { sfx.forge(true); ui.toast(`Cut: ${gemInfo(up).full}.`); ui.draw(); } };
    grid.append(c);
  }
  if (gems.length) b.append(grid); else b.append(el('div', 'note', 'No gems yet.'));
  const all = el('button', 'btn sm' + (st.opts.keepGems ? '' : ' go'), st.opts.keepGems ? 'Keeping them as they come (cut as they come instead)' : 'Cutting as they come (keep them as they are instead)');
  all.onclick = () => { st.opts.keepGems = !st.opts.keepGems; sfx.ui(); ui.draw(); };
  b.append(all);

  b.append(el('h4', '', `Temper <small>${st.dust || 0} dust</small>`));
  b.append(el('div', 'note', 'Dust raises a piece a tier, keeping its rarity, its properties, its + and its gems. A piece can be tempered as far as your leader’s level allows. Dust comes from breaking kit down: here, on the Party screen, or as it is found (Orders: what is picked up).'));
  const items = [...st.bag.map((it) => ({ it, where: 'bag' })), ...Object.values(st.heroes).flatMap((h) => SLOTS.filter((s) => h.equip[s]).map((s) => ({ it: h.equip[s], where: first(h) })))]
    .filter(({ it }) => it.tier < TIERS.length - 1).sort((a, c) => (a.where === 'bag') - (c.where === 'bag') || c.it.rarity - a.it.rarity);
  if (!items.length) b.append(el('div', 'note', 'Nothing to work on.'));
  for (const { it, where } of items.slice(0, 60)) {
    const can = canTemper(st, it, lvl), next = TIERS[it.tier + 1], low = lvl < next.lvl;
    const btns = [[low ? `Leader level ${next.lvl}` : `${next.name} · ${temperCost(it)} dust`, () => { if (temperItem(st, it, lvl)) { ui.g.fixAll(); sfx.forge(); } }, !can]];
    if (where === 'bag') btns.push([`Break down · ${dustFor(it)}`, () => { salvage(st, it); sfx.forge(true); }]);
    b.append(ui.row(`<b style="color:${RARITY[it.rarity].color}">${esc(itemName(it))}</b><small>${TIERS[it.tier].name} ${RARITY[it.rarity].name} · ${esc(where)}</small><span>${itemLines(it).slice(0, 4).join(' · ')}</span>`, btns, itemPic(it)));
  }
}

function beastTab(ui, b) {
  const st = ui.g.st;
  b.append(el('div', 'note', `Put enough of one kind down and it is written up. What a kind’s studies are for is yours: harm (each study 5% more harm against that kind, for everyone) or life (each study 1% more life for everyone, up to ${STUDY_LIFE_MAX}% from the whole book). Change it whenever you like.`));
  const seen = ZOMBIES.filter((z) => (st.kills?.[z.id] || 0) > 0).sort((a, c) => studyReady(st, c.id) - studyReady(st, a.id) || (st.kills[c.id] || 0) - (st.kills[a.id] || 0));
  if (!seen.length) b.append(el('div', 'note', 'Nothing put down yet.'));
  for (const z of seen) {
    const n = st.kills[z.id] || 0, rank = studyRank(st, z.id), max = rank >= STUDY_AT.length, need = STUDY_AT[rank], ready = studyReady(st, z.id);
    const forWhat = studyFor(st, z.id);
    const row = ui.row(`<b>${esc(z.name)}</b><small>${n} put down · study ${rank} of ${STUDY_AT.length}${rank ? (forWhat === 'harm' ? ` · +${studyBonus(st, z.id)}% harm` : ` · +${rank}% life for everyone`) : ''}</small><span>${esc(z.blurb)}${z.weak?.length ? ` Weak to ${z.weak.join(', ')}.` : ''}${z.resist?.length ? ` Resists ${z.resist.join(', ')}.` : ''}</span>${max ? '' : `<i class="qbar${ready ? ' ready' : ''}"><u style="width:${Math.min(100, 100 * n / need)}%"></u></i>`}`,
      [[forWhat === 'harm' ? 'For harm' : 'For life', () => { setStudyFor(st, z.id, forWhat === 'harm' ? 'life' : 'harm'); setBoons(st); ui.g.fixAll(); sfx.ui(); }]], goodsPic(ic('journal')));
    if (!max) row.title = `${n} of ${need} for the next study`;
    b.append(row);
  }
}
