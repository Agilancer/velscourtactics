// The Party screen: everyone along the top, and for whoever is picked a paper doll (the hero's own body turning in
// the middle, what they wear in the slots either side), their numbers, and the bag as a grid of squares. Tap a thing in
// the bag and the slots it could go in light up; tap one (or Equip) and it's worn. What's new since the player last
// looked wears a red dot; what would be better than what's on wears a green arrow.
import * as THREE from 'three';
import { el, esc } from '../core/util.js';
import { CLASSES, CLASS_IDS, SPELLS, BAR_SIZE, STATUS, POINTS } from '../data/classes.js';
import { HEROES, FOLK } from '../data/cast.js';
import { ZONE } from '../world/zones.js';
import { REGIONS } from '../world/map.js';
import { rankChoices, augSlots, augsFree, AUG_LEVELS } from '../data/mods.js';
import { foeLife } from '../data/scale.js';
import { RARITY, TIERS, CONSUMABLES, STAT_NAMES, gemInfo, itemName, itemStats, itemLines, sellValue, itemLevel, enhanceCost, enchantCost, socketCost, maxSockets, addAffix, dustFor } from '../data/items.js';
import { PARTY_MAX, wearers, SLOTS, SLOT_NAMES, MAX_LEVEL, heroStats, canEquip, fitsClass, slotsFor, xpNeed, partyHeroes, itemWorth, upgradeSlot, knownSkills, heroSkills, fillBar, skillAsHad } from '../game/party.js';
import { STANCES, stanceOf, WHENS, DOS, GAMBIT_MAX } from '../game/doctrine.js';
import { courierRate, salvage, expedOf, EXPEDS } from '../game/camp.js';
import { pointsLeft } from '../data/tree.js';
import { TreeView } from './treeui.js';
import { fresh, itemIsNew, heroIsNew, newSkills, skillsOpen } from '../game/chronicle.js';
import { animate, sleep } from '../gfx/models.js';
import { heroModel } from '../game/explore.js';
import { sfx } from '../core/audio.js';
import { itemPic, slotPic, gemPic, consumablePic, skillPic, roleIcons, rolesOf, ROLE_NAMES, ic } from './art.js';

const STAT_ROWS = [['hp', 'Life'], ['mp', 'Mana'], ['atk', 'Attack'], ['mag', 'Magic'], ['def', 'Armor'], ['res', 'Ward'], ['spd', 'Speed'], ['crit', 'Crit'], ['move', 'Move'], ['jump', 'Jump']];
const DOLL_L = ['helm', 'weapon', 'ring1'], DOLL_R = ['amulet', 'armor', 'ring2'];
const first = (h) => h.name.split(' ')[0];
const dot = (n) => (n ? `<i class="dot">${n > 1 ? n : ''}</i>` : '');

/** The hero's own body on a little turntable: drag it round. One GL context, kept while the screen is open. */
export class Doll {
  constructor(canvas) {
    this.canvas = canvas; this.alive = true; this.model = null; this.sig = '';
    try { this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { this.gl = null; }
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    this.scene.add(new THREE.HemisphereLight(0xb8c4e8, 0x2a2018, 2.5));
    const sun = new THREE.DirectionalLight(0xffe0b0, 2.8); sun.position.set(3, 5, 4); this.scene.add(sun);
    const rim = new THREE.DirectionalLight(0x8090ff, 1.2); rim.position.set(-4, 3, -3); this.scene.add(rim);
    this.spin = 0.5; this.vel = 0.006;
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); this.vel = 0; });
    canvas.addEventListener('pointermove', (e) => { if (drag == null) return; this.spin += (e.clientX - drag) * 0.012; drag = e.clientX; });
    const up = () => { drag = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    const loop = () => { if (!this.alive) return; this.frame(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  set(h) {
    const sig = `${h.id}|${h.equip?.weapon?.uid}|${h.equip?.armor?.uid}|${h.equip?.helm?.uid}`;
    if (sig === this.sig || !this.gl) return;
    this.sig = sig;
    if (this.model) { sleep(this.model); this.scene.remove(this.model); }
    this.model = heroModel(h);
    this.scene.add(this.model);
  }
  frame() {
    if (!this.gl) return;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    if (this.model) {
      const tall = this.model.userData.height || 1.7;
      this.cam.position.set(0, tall * 0.58, tall * 2.5 + 1.1 / Math.max(0.55, this.cam.aspect)); this.cam.lookAt(0, tall * 0.5, 0);
      this.spin += this.vel; this.model.rotation.y = this.spin;
      animate(this.model, 1 / 60);
    }
    this.gl.render(this.scene, this.cam);
  }
  dispose() {
    this.alive = false;
    if (this.model) { sleep(this.model); this.scene.remove(this.model); }
    if (this.gl) { this.gl.dispose(); this.gl.forceContextLoss(); }
  }
}

// what wearing `it` in `slot` would change, stat by stat
function deltas(h, it, slot) {
  const was = heroStats(h), old = h.equip[slot];
  h.equip[slot] = it; const now = heroStats(h); h.equip[slot] = old;
  const d = {}; for (const [k] of STAT_ROWS) if ((now[k] || 0) !== (was[k] || 0)) d[k] = (now[k] || 0) - (was[k] || 0);
  return d;
}

export function drawParty(ui, b) {
  const g = ui.g, st = g.st, P = (ui.pp ||= { sub: 'gear', filter: 'all', pick: null });
  if (!st.heroes[ui.sel]) ui.sel = st.party[0];
  const h = st.heroes[ui.sel], C = CLASSES[h.cls], s = heroStats(h), f = fresh(st);
  const inParty = st.party.includes(h.id);
  const wide = P.sub === 'tree' || P.sub === 'roster';
  b.className = 'body party2' + (wide ? ' wide' : '');

  // ---- everyone, along the top: the line first, then whoever is waiting at the inn ----
  const rail = el('div', 'herorail');
  const chip = (id, i) => {
    const o = st.heroes[id], OC = CLASSES[o.cls], os = heroStats(o);
    const up = st.party.includes(id) && st.bag.some((it) => upgradeSlot(o, it)), pts = pointsLeft(o);
    const c = el('button', 'hchip' + (id === ui.sel ? ' on' : '') + (i < 0 ? ' res' : '') + (o.hp <= 0 ? ' down' : ''),
      `<span class="medal" style="--c:${OC.color}">${roleIcons(OC)}</span><span class="hn"><b>${esc(first(o))}</b><small>Lv ${o.lvl} ${esc(OC.name)}</small><i class="hpbar"><u style="width:${100 * Math.max(0, o.hp) / os.hp}%"></u></i></span>${up ? '<i class="upmark" title="Something in the bag is better"></i>' : ''}${pts ? `<i class="ptsmark" title="Points to spend on the tree">${pts}</i>` : ''}${dot(heroIsNew(st, o) ? 1 : 0)}`);
    c.onclick = () => { sfx.ui(); ui.sel = id; P.pick = null; delete f.heroes[id]; ui.draw(); };
    return c;
  };
  st.party.forEach((id, i) => rail.append(chip(id, i)));
  if (st.reserve.length) {
    rail.append(el('span', 'raildiv', 'At the inn'));
    [...st.reserve].sort((a, c) => st.heroes[c].lvl - st.heroes[a].lvl).forEach((id) => rail.append(chip(id, -1)));
  }
  b.append(rail);
  // (kept where it was from draw to draw, and brought round to whoever is picked if they're out of sight)
  queueMicrotask(() => { rail.scrollLeft = ui.railX || 0; const on = rail.querySelector('.on'); if (on && (on.offsetLeft < rail.scrollLeft || on.offsetLeft + on.offsetWidth > rail.scrollLeft + rail.clientWidth)) rail.scrollLeft = on.offsetLeft - 20; rail.onscroll = () => { ui.railX = rail.scrollLeft; }; });

  // ---- the paper doll ----
  const pick = P.pick && P.pick.kind === 'bag' ? st.bag.find((x) => x.uid === P.pick.uid) : null;
  const pickSlots = pick && canEquip(h, pick) ? slotsFor(pick) : [];
  const left = el('div', 'dollcol');
  const head = el('div', 'dollhead', `<div><h3 style="color:${C.color}">${esc(h.name)}</h3><p>Level ${h.lvl} ${esc(C.name)} · ${esc(C.role)}</p>
    <i class="xpbar" title="${h.xp}/${xpNeed(h.lvl)} experience"><u style="width:${h.lvl >= MAX_LEVEL ? 100 : Math.min(100, 100 * h.xp / xpNeed(h.lvl))}%"></u></i><small class="xpn">${h.lvl >= MAX_LEVEL ? 'As far as anyone goes' : `${h.xp} / ${xpNeed(h.lvl)} to level ${h.lvl + 1}`}</small></div><span class="roles">${roleIcons(C, true)}</span>`);
  left.append(head);
  const doll = el('div', 'doll');
  const col = (slots) => {
    const c = el('div', 'dslots');
    for (const slot of slots) {
      const it = h.equip[slot], lit = pickSlots.includes(slot), on = P.pick?.kind === 'worn' && P.pick.slot === slot;
      const x = el('button', 'dslot' + (lit ? ' lit' : '') + (on ? ' on' : '') + (it ? '' : ' empty'), `${it ? itemPic(it, slot) : slotPic(slot)}<small>${SLOT_NAMES[slot]}</small>${it?.plus ? `<em>+${it.plus}</em>` : ''}${it && it.sockets ? `<span class="gems">${Array.from({ length: it.sockets }, (_, i) => `<i class="${it.gems[i] ? 'full' : ''}" style="${it.gems[i] ? `background:${gemInfo(it.gems[i]).color}` : ''}"></i>`).join('')}</span>` : ''}`);
      x.onclick = () => {
        if (lit) return wear(ui, h, pick, slot);
        sfx.ui(); P.pick = it && !on ? { kind: 'worn', slot } : null; ui.draw();
      };
      c.append(x);
    }
    return c;
  };
  const stage = el('div', 'dstage', '<canvas></canvas>');
  doll.append(col(DOLL_L), stage, col(DOLL_R));
  left.append(doll);
  // (the canvas is kept from draw to draw, so the turntable doesn't start again each time something is tapped)
  if (!ui.doll || !ui.doll.alive) { ui.dollCanvas = stage.querySelector('canvas'); ui.doll = new Doll(ui.dollCanvas); } else stage.replaceChild(ui.dollCanvas, stage.firstChild);
  ui.doll.set(h);

  // the numbers, with what the picked thing would change
  const dl = pick && pickSlots.length ? deltas(h, pick, pickSlots.reduce((a, c) => (itemWorth(h, h.equip[a]) <= itemWorth(h, h.equip[c]) ? a : c))) : {};
  const stats = el('div', 'dstats');
  for (const [k, name] of STAT_ROWS) {
    const v = k === 'hp' ? `${Math.max(0, h.hp)}<small>/${s.hp}</small>` : k === 'mp' ? `${h.mp}<small>/${s.mp}</small>` : k === 'crit' ? s.crit + '%' : s[k];
    const d = dl[k];
    stats.append(el('div', 'dstat' + (d ? (d > 0 ? ' up' : ' dn') : ''), `<span>${k === 'mp' && C.resource === 'rage' ? 'Rage' : name}</span><b>${v}</b>${d ? `<em>${d > 0 ? '+' : ''}${d}</em>` : ''}`));
  }
  // the rest of what they are: what a tree, a camp and good kit add beyond the plain ten
  const more = [['critDmg', 'Crit harm', '%', 50], ['leech', 'Leech', '%', 0], ['dodge', 'Dodge', '%', 0], ['block', 'Block', '%', 0], ['counter', 'Riposte', '%', 0], ['mpRegen', 'Mana a turn', '%', 4], ['hpRegen', 'Life a turn', '%', 0], ['healPct', 'Mending', '%', 0], ['summonPct', 'Summons', '%', 0], ['statusPct', 'Statuses', '%', 0], ['xpPct', 'Experience', '%', 0]]
    .filter(([k, , , base]) => (s[k] || 0) !== base).map(([k, name, u]) => `<span>${name} <b>${k === 'critDmg' ? '+' : s[k] > 0 ? '+' : ''}${+(+s[k]).toFixed(1)}${u}</b></span>`);
  for (const k in s.el) more.push(`<span>${k} <b>+${s.el[k]}%</b></span>`);
  for (const k in s.ks) more.push(`<span class="ks">${k.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>`);
  if (more.length) left.append(el('div', 'dmore', more.join('')));
  left.append(stats);

  // ---- the right-hand side: gear, skills, stance, the line ----
  const right = el('div', 'bagcol');
  const seg = el('div', 'seg subtabs');
  const nBag = st.bag.filter((it) => f.items[it.uid]).length;
  const nNew = Object.keys(f.heroes).filter((id) => st.heroes[id]).length;
  for (const [id, name, n] of [['gear', 'Bag', nBag], ['tree', 'Tree', pointsLeft(h)], ['skills', 'Skills', newSkills(h) + augsFree(h)], ['stance', 'Tactics', 0], ['line', 'The line', 0], ['roster', 'Roster', nNew]]) {
    const x = el('button', P.sub === id ? 'on' : '', name + (id === 'tree' && n ? `<i class="ptsmark in">${n}</i>` : dot(n)));
    x.onclick = () => { sfx.ui(); P.sub = id; P.pick = null; ui.draw(); };
    seg.append(x);
  }
  right.append(seg);
  if (P.sub !== 'tree' && ui.tree) { ui.tree.dispose(); ui.tree = null; }
  if (P.sub === 'gear') gearTab(ui, right, h, pick);
  else if (P.sub === 'tree') treeTab(ui, right, h);
  else if (P.sub === 'skills') skillsTab(ui, right, h);
  else if (P.sub === 'stance') stanceTab(ui, right, h);
  else if (P.sub === 'roster') rosterTab(ui, right);
  else lineTab(ui, right);
  if (wide) b.append(right); else b.append(left, right);
  if (!inParty && P.sub !== 'line' && !wide) right.prepend(el('div', 'note', `${esc(first(h))} is waiting at The Last Toll. “The line” brings them along.`));
}

function wear(ui, h, it, slot) {
  const st = ui.g.st, old = h.equip[slot];
  st.bag.splice(st.bag.indexOf(it), 1);
  if (old) st.bag.push(old);
  h.equip[slot] = it; delete fresh(st).items[it.uid];
  ui.g.fixHp(h); sfx.equip(it);
  ui.pp.pick = { kind: 'worn', slot };
  ui.draw();
}

function gearTab(ui, right, h, pick) {
  const st = ui.g.st, P = ui.pp, f = fresh(st);
  const chips = el('div', 'chips');
  for (const [id, name] of [['all', 'All'], ['fits', `Fits ${first(h)}`], ['new', 'New']]) {
    const x = el('button', 'chip' + (P.filter === id ? ' on' : ''), esc(name));
    x.onclick = () => { sfx.ui(); P.filter = id; ui.draw(); };
    chips.append(x);
  }
  chips.append(el('span', 'count', `${st.bag.length}/${st.bagSize}`));
  right.append(chips);
  const order = { weapon: 0, armor: 1, helm: 2, ring: 3, amulet: 4 };
  const items = st.bag.filter((it) => (P.filter === 'fits' ? canEquip(h, it) : P.filter === 'new' ? f.items[it.uid] : true))
    .sort((a, c) => order[a.slot] - order[c.slot] || c.tier - a.tier || c.rarity - a.rarity);
  const grid = el('div', 'baggrid');
  for (const it of items) {
    const fits = canEquip(h, it), up = fits && upgradeSlot(h, it), on = pick === it;
    const c = el('button', 'cell' + (on ? ' on' : '') + (fits ? '' : ' unfit'), `${itemPic(it)}${up ? '<i class="upmark"></i>' : ''}${itemIsNew(st, it) ? '<i class="dot"></i>' : ''}${it.plus ? `<em>+${it.plus}</em>` : ''}`);
    c.title = itemName(it);
    c.onclick = () => { sfx.ui(); delete f.items[it.uid]; P.pick = on ? null : { kind: 'bag', uid: it.uid }; ui.draw(); };
    c.ondblclick = () => { const slot = fits && (upgradeSlot(h, it) || slotsFor(it)[0]); if (slot) wear(ui, h, it, slot); };
    grid.append(c);
  }
  const blanks = P.filter === 'all' ? st.bagSize - st.bag.length : Math.max(0, 6 - items.length);
  for (let i = 0; i < blanks; i++) grid.append(el('span', 'cell blank'));
  right.append(grid);
  if (!st.bag.length) right.append(el('div', 'note', 'Empty. The dead carry things, now and then.'));

  // the satchel: draughts and gems, each a square with how many
  const sat = el('div', 'baggrid satchel');
  for (const k in CONSUMABLES) {
    const n = st.consum[k] || 0, on = P.pick?.kind === 'consum' && P.pick.k === k;
    const c = el('button', 'cell' + (on ? ' on' : '') + (n ? '' : ' none'), `${consumablePic(k)}<b class="n">${n}</b>`);
    c.title = CONSUMABLES[k].name;
    c.onclick = () => { sfx.ui(); P.pick = on ? null : { kind: 'consum', k }; ui.draw(); };
    sat.append(c);
  }
  for (const k of Object.keys(st.gems).filter((k) => st.gems[k] > 0)) {
    const on = P.pick?.kind === 'gem' && P.pick.k === k;
    const c = el('button', 'cell' + (on ? ' on' : ''), `${gemPic(k)}<b class="n">${st.gems[k]}</b>`);
    c.title = gemInfo(k).full;
    c.onclick = () => { sfx.ui(); P.pick = on ? null : { kind: 'gem', k }; ui.draw(); };
    sat.append(c);
  }
  right.append(el('h4', '', 'Satchel'), sat);
  const card = itemCard(ui, h);
  if (card) right.append(card);
  else right.append(el('div', 'note hint', 'Tap a thing to see it. Tap a lit slot to wear it.'));
}

// The card for whatever is picked: what it is, what it would change, what can be done with it.
function itemCard(ui, h) {
  const st = ui.g.st, P = ui.pp, p = P.pick;
  if (!p) return null;
  const card = el('div', 'itemcard'), acts = el('div', 'acts');
  const btn = (label, fn, off, cls = '') => { const x = el('button', `btn sm ${cls}` + (off ? ' off' : ''), label); if (!off) x.onclick = () => { fn(); ui.draw?.(); }; acts.append(x); };
  const close = el('button', 'x', '<i class="ic ic-close"></i>'); close.onclick = () => { P.pick = null; ui.draw(); };
  if (p.kind === 'consum') {
    const D = CONSUMABLES[p.k], n = st.consum[p.k] || 0;
    card.innerHTML = `<div class="ichead">${consumablePic(p.k)}<div><b>${D.name}</b><small>You have ${n}</small></div></div><p>${D.desc}</p>`;
    btn('Use', () => ui.g.useOutside(p.k), p.k === 'tonic' || !n);
  } else if (p.kind === 'gem') {
    const G = gemInfo(p.k);
    card.innerHTML = `<div class="ichead">${gemPic(p.k)}<div><b style="color:${G.color}">${esc(G.full)}</b><small>You have ${st.gems[p.k]}</small></div></div><p>+${G.val} ${STAT_NAMES[G.stat]} once set. Pick something worn that has an empty socket, and set it there.</p>`;
  } else {
    const worn = p.kind === 'worn', it = worn ? h.equip[p.slot] : st.bag.find((x) => x.uid === p.uid);
    if (!it) { P.pick = null; return null; }
    const R = RARITY[it.rarity], fits = canEquip(h, it);
    const slot = worn ? p.slot : fits ? (upgradeSlot(h, it) || slotsFor(it).find((sl) => !h.equip[sl]) || slotsFor(it)[0]) : null;
    const d = !worn && slot ? deltas(h, it, slot) : {};
    const dl = Object.keys(d).map((k) => `<span class="${d[k] > 0 ? 'up' : 'dn'}">${d[k] > 0 ? '+' : ''}${d[k]} ${STAT_ROWS.find((r) => r[0] === k)[1]}</span>`).join('');
    const who = worn ? '' : partyHeroes(st).filter((o) => canEquip(o, it)).map(first).join(', ');
    card.innerHTML = `<div class="ichead">${itemPic(it, worn ? p.slot : undefined)}<div><b style="color:${R.color}">${esc(itemName(it))}</b><small>${TIERS[it.tier].name} · ${R.name}${worn ? ' · worn' : ''}</small></div></div>
      <ul class="iclines">${itemLines(it).map((l) => `<li>${l}</li>`).join('')}</ul>
      ${dl ? `<div class="icdelta"><small>On ${esc(first(h))}${h.equip[slot] ? ', instead of the ' + esc(itemName(h.equip[slot])) : ''}</small>${dl}</div>` : !worn && fits && slot ? `<div class="icdelta"><small>No better and no worse than what ${esc(first(h))} has on.</small></div>` : ''}
      ${!worn ? `<small class="fits">${fits ? '' : `<span class="dn">${fitsClass(h, it) ? `${esc(first(h))} needs level ${itemLevel(it)} for this.` : `${esc(first(h))} can’t use this.`}</span> `}${who ? 'Fits ' + esc(who) : 'Fits nobody in the line'} · sells for ${sellValue(it)}</small>` : ''}`;
    if (it.sockets) {
      const sk = el('div', 'socks');
      for (let i = 0; i < it.sockets; i++) {
        const gm = it.gems[i], x = el('button', 'sock' + (gm ? ' full' : ''), gm ? `${gemPic(gm, true)}${esc(gemInfo(gm).full)}` : '<span class="pic round"></span>empty socket');
        if (gm) x.style.color = gemInfo(gm).color;
        else if (worn) x.onclick = () => { ui.socketing = ui.socketing?.it === it ? null : { it, i }; ui.draw(); };
        sk.append(x);
      }
      card.append(sk);
      if (worn && ui.socketing?.it === it) {
        const have = Object.keys(st.gems).filter((k) => st.gems[k] > 0);
        if (!have.length) card.append(el('div', 'note', 'You have no gems. Zafir sells them; the dead sometimes carry them.'));
        const gl = el('div', 'gempick');
        for (const k of have) { const x = el('button', 'sock', `${gemPic(k, true)}+${gemInfo(k).val} ${STAT_NAMES[gemInfo(k).stat]} <small>x${st.gems[k]}</small>`); x.style.color = gemInfo(k).color; x.onclick = () => { it.gems[ui.socketing.i] = k; st.gems[k]--; ui.socketing = null; ui.g.fixHp(h); sfx.forge(true); ui.draw(); }; gl.append(x); }
        card.append(gl);
      }
    }
    // the forge's work, from the book: at the Hollow's price in the Hollow, by courier (dearer) from the road
    const rate = ui.inTown() ? 1 : courierRate(st), by = rate > 1 ? ' by courier' : '', gp = (n) => `<i class="ic ic-gold"></i>${n}`;
    const cost = (n) => Math.round(n * rate), forge = el('div', 'acts forge');
    const fb = (label, title, fn, off) => { const x = el('button', 'btn sm' + (off ? ' off' : ''), label); x.title = title; if (!off) x.onclick = () => { fn(); ui.g.fixAll(); ui.draw?.(); }; forge.append(x); };
    fb(it.plus >= 10 ? 'Hammered +10' : `Hammer +${it.plus + 1} ${gp(cost(enhanceCost(it)))}`, 'Ten of them make the piece about a third better', () => { if (ui.pay(cost(enhanceCost(it)))) { it.plus++; sfx.forge(); } }, it.plus >= 10);
    fb(it.affixes.length >= 4 ? 'Enchanted' : `Enchant ${gp(cost(enchantCost(it)))}`, 'Adds a property', () => { if (ui.pay(cost(enchantCost(it)))) { addAffix(it); it.rarity = Math.max(it.rarity, Math.min(4, it.affixes.length)); sfx.enchant(); } }, it.affixes.length >= 4);
    if (it.sockets < maxSockets(it)) fb(`Socket ${gp(cost(socketCost(it)))}`, 'Drills a socket for a gem', () => { if (ui.pay(cost(socketCost(it)))) { it.sockets++; sfx.forge(true); } });
    card.append(el('small', 'forgenote', rate > 1 ? `Forge work${by}: ${Math.round((rate - 1) * 100)}% over the Hollow’s price out here.` : 'Forge work, at the Hollow’s price.'), forge);
    if (worn) btn('Take off', () => { if (ui.room()) { st.bag.push(it); h.equip[p.slot] = null; ui.g.fixHp(h); if (p.slot === 'weapon') sfx.sheath(); else sfx.ui(); P.pick = { kind: 'bag', uid: it.uid }; } });
    else {
      btn(slot && h.equip[slot] ? 'Swap in' : 'Wear', () => wear(ui, h, it, slot), !slot, 'go');
      btn(`Break down · ${dustFor(it)} dust`, () => { salvage(st, it); P.pick = null; sfx.forge(true); });
    }
  }
  card.prepend(close); card.append(acts);
  return card;
}

// The tree: the whole width of the book (treeui.js draws it and spends the points).
function treeTab(ui, right, h) {
  const host = el('div', 'treewrap');
  right.append(host);
  const V = (ui.tt ||= {});
  ui.onTree = (o) => { fillBar(o); };
  // (made once it is in the page, so it knows its size; kept while the tab is open so a redraw does not lose the view)
  queueMicrotask(() => { ui.tree?.dispose(); ui.tree = new TreeView(ui, host, h, V); });
}

// What a skill does beyond its words, in a few marks.
function skillMeta(k, C) {
  const out = [k.cost ? `${k.cost} ${C.resource === 'rage' ? 'rage' : 'mp'}` : 'free', k.r[1] ? `reach ${k.r[1]}` : 'self'];
  if (k.aoe) out.push(`blast ${k.aoe}`);
  if (k.shape) out.push(k.beam ? 'beam' : k.shape);
  if (k.hits > 1) out.push(`${k.hits} hits`);
  if (k.chain) out.push(`chains ${k.chain}`);
  if (k.charge) out.push('held a turn');
  if (k.cd) out.push(`${k.cd} turns to return`);
  if (k.zone) out.push(`ground ${k.zone.turns} turns`);
  if (k.spend) out.push('spends points');
  for (const st of [k.st, k.st2, k.self]) if (st && STATUS[st[0]]) out.push(`<i style="color:${STATUS[st[0]].color}">${STATUS[st[0]].name.toLowerCase()}</i>`);
  return out.join(' · ');
}
// What a skill comes to in this hero's hands, against an ordinary one of the dead of their level (battle.js's sums,
// without luck): a hit, a mend, a shield, and the odds of what it leaves taking.
function skillSums(h, k) {
  const s = heroStats(h), H = foeLife(h.lvl), out = [];
  const magic = k.kind === 'magic', A = Math.max(1, magic ? Math.max(s.mag, s.atk * 0.8) : Math.max(s.atk, s.mag * 0.6));
  const foe = { hp: 42 * H, def: 3.2 * H, res: 1.9 * H };
  if (k.kind === 'phys' || k.kind === 'magic') {
    let v = A * k.pow * A / (A + 0.5 * (magic ? foe.res : foe.def));
    const school = k.el || (magic ? 'arcane' : 'phys');
    if (s.el?.[school]) v *= 1 + s.el[school] / 100;
    const n = Math.round(v * (k.hits || 1) * (1 + (k.echo || 0)) * (k.charge || 1));
    out.push(`about <b class="dmg">${n}</b>${k.hits > 1 ? ` in ${k.hits} blows` : ''}${k.charge ? ' the turn after' : ''} (${Math.max(1, Math.round(100 * n / foe.hp))}% of an ordinary one’s life)`);
  }
  if (k.kind === 'heal') out.push(`mends about <b class="heal">${Math.round((k.healPct ? 0 : Math.max(s.mag, s.atk * 0.7) * k.pow + 4 + h.lvl) * (1 + (s.healPct || 0) / 100))}${k.healPct ? ` and ${Math.round(k.healPct * 100)}% of their life` : ''}</b>`);
  if (k.shield) out.push(`a shield of about <b class="heal">${Math.round(Math.max(s.atk, s.mag) * k.shield + heroStats(h).hp * 0.1)}</b>`);
  for (const st of [k.st, k.st2]) if (st && STATUS[st[0]] && st[2] != null && (k.kind !== 'buff' && k.kind !== 'heal')) {
    const S = STATUS[st[0]], p = Math.min(1, st[2] * (S.bad ? 1 + (s.statusPct || 0) / 100 : 1));
    out.push(`${S.name.toLowerCase()} ${Math.round(p * 100)}%${S.cc ? ` (${Math.round(p * 50)}% on a lord)` : ''}`);
  }
  return out.length ? `<span class="sksum">${out.join(' · ')}</span>` : '';
}
// Skills: the eight taken into a fight (the bar: the AI uses these, in a fight of your own they are the menu), and
// under it everything known, then what is still to come.
function skillsTab(ui, right, h) {
  const C = CLASSES[h.cls], known = knownSkills(h), bar = heroSkills(h), onBar = new Set(bar.map((k) => k.id));
  h.bar = bar.map((k) => k.id);
  const slots = augSlots(h), free = augsFree(h), nextAug = AUG_LEVELS.find((l) => l > h.lvl);
  right.append(el('div', 'note', `${esc(first(h))} takes eight skills into a fight. Tap one on the bar to take it off; tap one below to put it on.${C.points ? ` ${POINTS[C.points] || 'Points'}: every other skill builds a point, up to five; a skill that spends them hits a quarter harder for each.` : ''}${slots ? ` Ranks: ${slots - free} of ${slots} placed.${free ? ` <i class="dot"></i>` : ''} Each skill can take one of two; change them as often as you like.` : h.lvl >= 100 ? ` The first rank on a skill comes at level ${AUG_LEVELS[0]}.` : ''}${slots && nextAug ? ` Another at ${nextAug}.` : ''}`));
  const row = el('div', 'skbar');
  for (let i = 0; i < BAR_SIZE; i++) {
    const k = bar[i], x = el('button', 'skslot' + (k ? '' : ' empty'), k ? `${skillPic(k, true)}<small>${esc(k.name)}</small>` : '<span class="pic round"></span><small>empty</small>');
    if (k) { x.title = k.desc; x.onclick = () => { sfx.ui(); h.bar = h.bar.filter((id) => id !== k.id); ui.draw(); }; }
    row.append(x);
  }
  right.append(row);
  const ul = el('ul', 'skl');
  const seenN = h.seenSkills ?? 0;
  const li = (k, i, tag) => {
    const on = onBar.has(k.id), isNew = i >= 0 && i >= seenN, had = skillAsHad(h, k), picks = slots ? rankChoices(k) : [];
    const x = el('li', (on ? 'onbar' : 'offbar') + (isNew ? ' new' : ''), `${skillPic(k, true)}<div><b>${esc(k.name)}</b>${isNew ? '<i class="newtag">new</i>' : ''}${tag ? ` <i class="newtag src">${tag}</i>` : ''}${had.rank ? ` <i class="newtag rank">${esc(picks[h.augs[k.id]]?.name || '')}</i>` : ''} <small>${skillMeta(had, C)}</small><br>${esc(k.desc)}${skillSums(h, had)}</div>`);
    // a rank: one of two, while there is one to place (or to move from one choice to the other)
    if (picks.length) {
      const rk = el('div', 'skrank'), mine = h.augs[k.id];
      picks.forEach((p, j) => {
        const b = el('button', 'btn sm' + (mine === j ? ' on' : ''), `${esc(p.name)}<small>${esc(p.text)}</small>`);
        b.disabled = mine == null && !free;
        b.onclick = (e) => { e.stopPropagation(); sfx.ui(); if (mine === j) delete h.augs[k.id]; else h.augs[k.id] = j; ui.draw(); };
        rk.append(b);
      });
      x.querySelector('div').append(rk);
    }
    const b = el('button', 'btn sm' + (on ? '' : ' go'), on ? 'On the bar' : 'Add');
    b.onclick = () => {
      if (on) h.bar = h.bar.filter((id) => id !== k.id);
      else if (h.bar.length >= BAR_SIZE) { sfx.deny(); ui.toast('The bar is full. Take one off first.'); return; }
      else h.bar.push(k.id);
      sfx.ui(); ui.draw();
    };
    x.append(b); ul.append(x);
  };
  const cls = C.skills.filter((k) => h.lvl >= k.lvl);
  cls.forEach((k, i) => li(k, i));
  for (const k of known) if (!cls.includes(k)) li(k, -1, h.spells.includes(k.id) ? 'scroll' : 'tree');
  for (const k of C.skills.filter((k) => h.lvl < k.lvl)) ul.append(el('li', 'locked', `${skillPic(k, false)}<div><b>${esc(k.name)}</b> <small><i class="ic ic-locked"></i>opens at level ${k.lvl}</small><br>${esc(k.desc)}</div>`));
  right.append(ul);
  h.seenSkills = skillsOpen(h);         // looked at: the dot goes the next time the screen is drawn
}

// Tactics: the stance, and up to three gambits (standing instructions the AI leans on when their condition holds).
function stanceTab(ui, right, h) {
  const cur = stanceOf(h);
  right.append(el('div', 'note', `How ${esc(first(h))} fights when auto-play has the party. (Your own hand in a fight is always your own.)`));
  const list = el('div', 'cards');
  for (const id in STANCES) {
    const S = STANCES[id];
    const c = el('button', 'pickcard' + (cur === id ? ' on' : ''), `<span class="pic round${cur === id ? ' lit' : ''}"><img src="${ic(S.icon)}" alt=""></span><div><b>${S.name}</b><span>${S.desc}</span></div>`);
    c.onclick = () => { sfx.ui(); h.stance = id; ui.draw(); };
    list.append(c);
  }
  right.append(list);
  const all = el('button', 'btn sm', `Everyone fights ${STANCES[cur].name.toLowerCase()}`);
  all.onclick = () => { sfx.ui(); for (const o of Object.values(ui.g.st.heroes)) o.stance = cur; ui.toast(`Everyone: ${STANCES[cur].name}.`); ui.draw(); };
  right.append(all);
  right.append(el('h4', '', `Gambits <small>${(h.gambits || []).length}/${GAMBIT_MAX}</small>`));
  right.append(el('div', 'note', 'A gambit is a standing instruction: when its condition holds, auto-play leans hard toward that kind of move. The first that fits a move counts.'));
  h.gambits ||= [];
  const sel = (opts, cur2, set) => { const x = el('select', 'gsel'); for (const k in opts) { const o = el('option', '', esc(opts[k].name)); o.value = k; if (k === cur2) o.selected = true; x.append(o); } x.onchange = () => { set(x.value); sfx.ui(); ui.draw(); }; x.onfocus = () => { ui.busy = true; }; x.onblur = () => { ui.busy = false; }; return x; };
  h.gambits.forEach((gm, i) => {
    const r = el('div', 'gambit');
    r.append(sel(WHENS, gm.when, (v) => { gm.when = v; }), el('span', '', '→'), sel(DOS, gm.do, (v) => { gm.do = v; }));
    const x = el('button', 'btn sm', 'Remove'); x.onclick = () => { h.gambits.splice(i, 1); sfx.ui(); ui.draw(); };
    r.append(x, el('small', '', esc(DOS[gm.do]?.desc || '')));
    right.append(r);
  });
  if (h.gambits.length < GAMBIT_MAX) { const add = el('button', 'btn sm go', 'Add a gambit'); add.onclick = () => { h.gambits.push({ when: 'hurt', do: 'heal' }); sfx.ui(); ui.draw(); }; right.append(add); }
}

// After the line has changed: who wears what (party.js wearers), the party walking in the world, and the page again.
function lineChanged(ui) { wearers(ui.g.st); ui.g.partyChanged(); ui.draw(); }
// One sent off from the camp is away till they're back (game/camp.js): why they can't walk with you, or ''.
function awayText(st, id) {
  const e = expedOf(st, id);
  if (!e) return '';
  const left = Math.max(1, Math.ceil((e.end - (st.clock || 0)) / 60));
  return `Away: ${EXPEDS.find((x) => x.id === e.id)?.name || 'on an errand'}, back in ${left} min`;
}

// Where somebody not met yet is to be found, roughly: in the Hollow, out in a land, in a zone that has been seen,
// or somewhere past the last place before it that has (world/zones.js: each zone's `prev`, and its chain's road).
const ROAD_FROM = { n: 'the White Waste', e: 'the Red Badlands', s: 'the Drowned Fen', w: 'the Cinder Reach', under: 'the Hill', door: 'the door in the hill' };
const NOT_FOUND = 'Not yet found';
function whereIs(st, f) {
  if (!f) return NOT_FOUND;
  if (f.land) return 'Out in ' + (REGIONS.find((R) => R.id === f.land)?.name || 'the lands');
  if (!f.zone) return 'In Herrington Hollow';
  const z = ZONE[f.zone], zs = st.zones?.[f.zone];
  if (!z) return NOT_FOUND;
  // (seen: by the place they stand at, as explore.js spawnNpcs noted it; down the Long Dark, on any floor from theirs)
  if (zs?.seen) return z.endless ? ((zs.depth || 1) >= f.depth ? `${z.name}, floor ${f.depth} or deeper` : `Further down ${z.name}`) : zs.meet ? `${z.name}, by ${zs.meet}` : z.name;
  const prev = z.prev && ZONE[z.prev];
  if (!prev) return 'Somewhere past ' + (ROAD_FROM[z.chain] || 'the Hollow');
  return st.zones?.[prev.id]?.seen ? 'Somewhere past ' + prev.name : NOT_FOUND;
}

// Everyone collected, as cards: tap one to bring them into the line or send them to the inn. Who hasn't been met
// yet is a locked card saying roughly where. And lines saved under a name, to walk again with one tap.
export const PRESET_MAX = 8;
function rosterTab(ui, right) {
  const g = ui.g, st = g.st, P = ui.pp, f = fresh(st), fight = !!g.battle, head = st.party[0];
  st.presets ||= [];
  P.rRole ||= 'all'; P.rCls ||= 'all';
  const ids = Object.keys(HEROES), have = ids.filter((id) => st.heroes[id]).length;
  const wrap = el('div', 'rosterwrap');
  wrap.append(el('div', 'rtop', `<b>Collected ${have} of ${ids.length}, and you</b><span>In the line ${st.party.length}/${PARTY_MAX}</span><span>At The Last Toll ${st.reserve.length}</span>`));
  if (fight) wrap.append(el('div', 'note', 'Not in the middle of a fight. The line can be changed after.'));

  // ---- the saved lines ----
  wrap.append(el('h4', '', `Saved parties <small>${st.presets.length}/${PRESET_MAX}</small>`));
  const plist = el('div', 'presets');
  st.presets.forEach((p) => {
    const r = el('div', 'preset');
    const name = el('input', 'pname'); name.value = p.name; name.maxLength = 24; name.title = 'Rename';
    name.onfocus = () => { ui.busy = true; };
    name.onblur = () => { ui.busy = false; const v = name.value.trim(); if (v && v !== p.name) { p.name = v; ui.toast(`Renamed: ${v}.`); } else name.value = p.name; };
    name.onkeydown = (e) => { if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Escape') name.value = p.name; name.blur(); } };
    // (who is in it, by name as well as by medal: eight lines of six discs can't be told apart on a phone)
    const who = el('span', 'pwho', p.ids.map((id) => { const o = st.heroes[id], C = o && CLASSES[o.cls]; return C ? `<span class="pmed"><span class="medal" style="--c:${C.color}" title="${esc(o.name)}">${roleIcons(C)}</span><i>${esc(first(o))}</i></span>` : ''; }).join(''));
    const now = p.ids.length === st.party.length && p.ids.every((id, k) => st.party[k] === id);
    if (now) { r.classList.add('pcur'); who.append(el('em', 'pnow', 'Walking now')); }
    const use = el('button', 'btn sm go' + (fight ? ' off' : ''), 'Use'); use.title = fight ? 'Not in the middle of a fight' : 'Walk with this line';
    if (!fight) use.onclick = () => { sfx.ui(); usePreset(ui, p); };
    const del = el('button', 'btn sm', 'Forget'); del.title = 'Forget this line';
    del.onclick = () => { sfx.ui(); const k = st.presets.indexOf(p); if (k >= 0) st.presets.splice(k, 1); ui.toast(`${p.name} forgotten.`); ui.draw(); };
    r.append(name, who, use, del);
    plist.append(r);
  });
  if (!st.presets.length) plist.append(el('div', 'note', 'Save the line as it stands, and walk with it again later in one tap.'));
  wrap.append(plist);
  const full = st.presets.length >= PRESET_MAX;
  const save = el('button', 'btn sm go' + (full ? ' off' : ''), 'Save this line'); save.title = full ? `${PRESET_MAX} at most. Forget one first.` : 'Keep the line as it stands, under a name';
  if (!full) save.onclick = () => {
    sfx.ui();
    let k = 1; while (st.presets.some((p) => p.name === `Party ${k}`)) k++;
    st.presets.push({ name: `Party ${k}`, ids: [...st.party] });
    ui.toast(`Saved as Party ${k}. Tap the name to rename it.`); ui.draw();
  };
  wrap.append(save);

  // ---- who, by role or class ----
  const filt = el('div', 'chips rfilt');
  for (const [k, name] of [['all', 'Everyone'], ...Object.entries(ROLE_NAMES)]) {
    const c = el('button', 'chip' + (P.rRole === k ? ' on' : ''), name);
    c.onclick = () => { sfx.ui(); P.rRole = k; ui.draw(); };
    filt.append(c);
  }
  const cls = el('select', 'gsel');
  for (const k of ['all', ...CLASS_IDS.filter((c) => !CLASSES[c].hidden)]) { const o = el('option', '', k === 'all' ? 'Every class' : esc(CLASSES[k].name)); o.value = k; if (k === P.rCls) o.selected = true; cls.append(o); }
  cls.onchange = () => { P.rCls = cls.value; sfx.ui(); ui.draw(); }; cls.onfocus = () => { ui.busy = true; }; cls.onblur = () => { ui.busy = false; };
  filt.append(cls);
  wrap.append(filt);
  const shows = (c) => (P.rRole === 'all' || rolesOf(CLASSES[c]).includes(P.rRole)) && (P.rCls === 'all' || P.rCls === c);

  // (the dot on a card is someone newly met, and the Roster seen is them seen: tapping is for moving people, not for
  // putting out dots. A new skill's dot is on the hero's own leaves.)
  const met = new Set(Object.keys(f.heroes).filter((id) => st.heroes[id] && shows(st.heroes[id].cls)));
  // (one just moved, from line to inn or back, is lit where they land and brought into view: the page is not lost)
  const moved = P.rMoved; P.rMoved = null;
  for (const id of met) delete f.heroes[id];
  const card = (id) => {
    const o = st.heroes[id], C = CLASSES[o.cls], i = st.party.indexOf(id), away = awayText(st, id);
    const where = id === head ? 'Leads the line' : i >= 0 ? `In the line, ${i + 1} of ${st.party.length}` : away || 'At The Last Toll';
    // (the rail's marks: something better in the bag, points for the tree, and how much life is left)
    const up = i >= 0 && st.bag.some((it) => upgradeSlot(o, it)), pts = pointsLeft(o);
    const c = el('button', 'rcard' + (i >= 0 ? ' in' : ' res') + (id === head ? ' lead' : '') + (away ? ' away' : '') + (fight ? ' off' : '') + (ui.sel === id ? ' sel' : '') + (moved === id ? ' moved' : ''),
      `<span class="medal" style="--c:${C.color}">${roleIcons(C)}</span><span class="rn"><b>${esc(o.name)}</b><small>Lv ${o.lvl} ${esc(C.name)}</small><em>${esc(where)}</em><i class="hpbar"><u style="width:${100 * Math.max(0, o.hp) / heroStats(o).hp}%"></u></i></span>${up ? '<i class="upmark" title="Something in the bag is better"></i>' : ''}${pts ? `<i class="ptsmark" title="Points to spend on the tree">${pts}</i>` : ''}${dot(met.has(id) ? 1 : 0)}`);
    c.title = id === head ? 'The leader walks first, always' : fight ? 'Not in the middle of a fight' : i >= 0 ? 'Tap to send to the inn' : away || (st.party.length >= PARTY_MAX ? 'The line is full' : 'Tap to bring along');
    c.onclick = () => {
      sfx.ui(); ui.sel = id;
      if (fight) { ui.toast('Not in the middle of a fight.'); return ui.draw(); }
      if (id === head) { ui.toast(`${first(o)} leads. The leader always walks first.`); return ui.draw(); }
      if (i >= 0) { toInn(st, id); P.rMoved = id; return lineChanged(ui); }
      if (away) { ui.toast(`${first(o)} is away from the camp, and back in a while.`); return ui.draw(); }
      if (st.party.length >= PARTY_MAX) { ui.toast(`The line is full. Tap someone in it to send them to the inn.`); return ui.draw(); }
      toLine(st, id); P.rMoved = id; lineChanged(ui);
    };
    // the line's order, up and down, on its own cards as on the Line leaf (the leader stays first)
    if (i >= 1 && !fight) {
      // (the column takes its own taps, a greyed arrow's and the gap's too: one falling through to the card would send them to the inn)
      const ord = el('span', 'rord'); ord.onclick = (e) => e.stopPropagation();
      for (const [t, d, title] of [['▲', -1, 'Up the line'], ['▼', 1, 'Down the line']]) {
        const j = i + d, ok = j >= 1 && j < st.party.length;
        const b = el('span', 'rmv' + (ok ? '' : ' rmv-off'), t); b.title = title; b.setAttribute('role', 'button');
        b.onclick = (e) => { e.stopPropagation(); if (!ok) return; sfx.ui(); [st.party[j], st.party[i]] = [st.party[i], st.party[j]]; ui.sel = id; P.rMoved = id; lineChanged(ui); };
        ord.append(b);
      }
      c.append(ord);
    }
    return c;
  };
  const section = (title, list, make) => {
    if (!list.length) return;
    wrap.append(el('h4', '', `${title} <small>${list.length}</small>`));
    const grid = el('div', 'rgrid');
    for (const x of list) grid.append(make(x));
    wrap.append(grid);
  };
  const byLvl = (a, c) => st.heroes[c].lvl - st.heroes[a].lvl || st.heroes[a].name.localeCompare(st.heroes[c].name);
  section('The line', st.party.filter((id) => shows(st.heroes[id].cls)), card);
  section('At The Last Toll', st.reserve.filter((id) => shows(st.heroes[id].cls)).sort(byLvl), card);
  // Not yet met: folded by where they are to be found (the people the party has collected are the page; these are a
  // list of places to go back to), those nowhere near yet only counted
  const where = new Map(FOLK.filter((x) => x.hero).map((x) => [x.hero, x]));
  const unmet = ids.filter((id) => !st.heroes[id] && shows(HEROES[id].cls)), groups = new Map();
  for (const id of unmet) { const w = whereIs(st, where.get(id)); if (!groups.has(w)) groups.set(w, []); groups.get(w).push(id); }
  const lost = groups.get(NOT_FOUND) || []; groups.delete(NOT_FOUND);
  if (unmet.length) {
    const h = el('h4', 'rfold', `Not yet met <small>${unmet.length}</small>`);
    const tog = el('button', 'btn sm', P.rUnmet ? 'Fold' : 'Show where');
    tog.onclick = () => { sfx.ui(); P.rUnmet = !P.rUnmet; ui.draw(); };
    h.append(tog); wrap.append(h);
    const places = [...groups.entries()];
    if (!P.rUnmet) {
      wrap.append(el('div', 'rwhere', places.map(([w, l]) => `<span>${esc(w)} <b>${l.length}</b></span>`).join('') + (lost.length ? `<span class="rlost">Not yet found <b>${lost.length}</b></span>` : '')));
    } else {
      for (const [w, l] of places) {
        wrap.append(el('h5', 'rplace', `${esc(w)} <small>${l.length}</small>`));
        const grid = el('div', 'rgrid');
        for (const id of l) {
          const C = CLASSES[HEROES[id].cls];
          const c = el('div', 'rcard locked', `<span class="medal" style="--c:${C.color}">${roleIcons(C)}</span><span class="rn"><b>Not yet met</b><small>${esc(C.name)}</small></span>`);
          c.title = 'Somebody who might walk with you, if asked'; grid.append(c);
        }
        wrap.append(grid);
      }
      if (lost.length) wrap.append(el('div', 'note', `And ${lost.length} more, somewhere not yet found.`));
    }
  }
  if (!wrap.querySelector('.rgrid') && !unmet.length) wrap.append(el('div', 'note', 'Nobody of that kind, yet.'));
  right.append(wrap);
  if (moved) setTimeout(() => wrap.querySelector('.rcard.moved')?.scrollIntoView({ block: 'nearest' }), 0);
}
// To the inn and back: one sent to wait keeps the place they left (`h.was`), and comes back to it, not to the end.
function toInn(st, id) {
  const i = st.party.indexOf(id); if (i < 1) return;
  st.party.splice(i, 1); st.reserve.push(id); st.heroes[id].was = i;
}
function toLine(st, id) {
  const k = st.reserve.indexOf(id); if (k < 0 || st.party.length >= PARTY_MAX) return;
  st.reserve.splice(k, 1);
  const was = st.heroes[id].was; delete st.heroes[id].was;
  if (was >= 1 && was < st.party.length) st.party.splice(was, 0, id); else st.party.push(id);
}
// Walk with a saved line: the leader stays first, the rest in the order saved, as many as are here to walk; whoever
// is away or not met is left out, and everyone else waits at the inn.
function usePreset(ui, p) {
  const st = ui.g.st, head = st.party[0], line = [head], left = [];
  for (const id of p.ids) {
    if (id === head || line.includes(id)) continue;
    if (!st.heroes[id] || expedOf(st, id)) { left.push(st.heroes[id]?.name || HEROES[id]?.name || id); continue; }
    if (line.length < PARTY_MAX) line.push(id);
  }
  const all = [...st.party, ...st.reserve];
  st.party = line; st.reserve = all.filter((id) => !line.includes(id));
  ui.toast(left.length ? `${p.name}: ${left.map((n) => n.split(' ')[0]).join(', ')} ${left.length > 1 ? 'are' : 'is'} not here to walk.` : `${p.name} walks.`);
  lineChanged(ui);
}

// Who walks, in what order, and who waits at the inn.
function lineTab(ui, right) {
  const st = ui.g.st;
  right.append(el('h4', '', `Marching order <small>${st.party.length}/${PARTY_MAX}</small>`));
  const row = (id, i) => {
    const o = st.heroes[id], OC = CLASSES[o.cls];
    const r = el('div', 'hrow2' + (ui.sel === id ? ' on' : ''), `<span class="medal" style="--c:${OC.color}">${roleIcons(OC)}</span><div><b style="color:${OC.color}">${i >= 0 ? i + 1 + '. ' : ''}${esc(o.name)}</b><small>Lv ${o.lvl} ${esc(OC.name)}${i === 0 ? ' · leads' : ''} · ${STANCES[stanceOf(o)].name}</small></div>`);
    r.onclick = () => { ui.sel = id; ui.draw(); };
    const a = el('span', 'acts');
    const mk = (t, fn, off0, title) => { const off = !!off0 || !!ui.g.battle; const x = el('button', 'btn sm' + (off ? ' off' : ''), t); x.title = ui.g.battle ? 'Not in the middle of a fight' : typeof off0 === 'string' ? off0 : title; if (!off) x.onclick = (e) => { e.stopPropagation(); sfx.ui(); fn(); lineChanged(ui); }; a.append(x); };
    if (i >= 0) {
      mk('▲', () => { [st.party[i - 1], st.party[i]] = [st.party[i], st.party[i - 1]]; }, i <= 1, 'Up the line');
      mk('▼', () => { [st.party[i + 1], st.party[i]] = [st.party[i], st.party[i + 1]]; }, i === 0 || i === st.party.length - 1, 'Down the line');
      mk('Rest', () => toInn(st, id), i === 0, 'Send to the inn');
    } else mk('Join', () => toLine(st, id), awayText(st, id) || st.party.length >= PARTY_MAX, 'Bring along');
    r.append(a);
    return r;
  };
  st.party.forEach((id, i) => right.append(row(id, i)));
  if (st.reserve.length) {
    right.append(el('h4', '', `Waiting at The Last Toll <small>${st.reserve.length}</small>`));
    [...st.reserve].sort((a, c) => st.heroes[c].lvl - st.heroes[a].lvl || st.heroes[a].name.localeCompare(st.heroes[c].name)).forEach((id) => right.append(row(id, -1)));
  } else right.append(el('div', 'note', 'Nobody is waiting at the inn. Past six, that is where they wait.'));
}

export { SLOTS };
