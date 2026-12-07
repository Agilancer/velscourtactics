// The Map: a leaf of the Journal (ui/journal.js) with the roads of the world as a graph (the Hollow, the four roads
// of four, the road under the hill, the door and what is past it, the Long Dark), each place with what is known of
// it; and the place the party is in, drawn from its own ground, dark where they have not been, with its places, its
// ways out, its waystone and where the story wants them. And the HUD's arrow: which way the story's place lies, or
// the way on, when it is off the screen.
//
// What is kept: st.zones[id].fog, the ground the party has seen in a zone, a bitset of 4x4-tile cells in base64
// (default in party.js migrate); for the Long Dark, of the floor it was last on (fogAt).
import { el, esc } from '../core/util.js';
import { N, T } from '../world/map.js';
import { ZONE, CHAINS, BELLS, canEnter, whyShut } from '../world/zones.js';
import { trackerLines, flagOf, zoneNow } from '../game/quests.js';
import { partyHeroes } from '../game/party.js';
import { sfx } from '../core/audio.js';
import { FOLK } from '../data/cast.js';

const CELL = 4, CN = N / CELL;                         // a cell of the fog: four tiles a side; 64 a side in all

// ---- the fog ----
const fogs = new Map();                                // zone (or floor) -> { bits, dirty }
const fogKey = (w) => w.inst || w.zone?.id || 'hollow';
function fogOf(st, w) {
  const key = fogKey(w), id = w.zone?.id || 'hollow';
  let f = fogs.get(key);
  if (f) return f;
  const zs = ((st.zones ||= {})[id] ||= {}), bits = new Uint8Array(CN * CN / 8);
  if (zs.fog && (zs.fogAt || id) === key) {
    try { const s = atob(zs.fog); for (let i = 0; i < Math.min(s.length, bits.length); i++) bits[i] = s.charCodeAt(i); } catch { /* a bad string: start dark */ }
  }
  f = { bits, zs, key };
  fogs.set(key, f);
  if (fogs.size > 6) fogs.delete(fogs.keys().next().value);
  return f;
}
const seen = (f, x, z) => { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); if (cx < 0 || cz < 0 || cx >= CN || cz >= CN) return false; const i = cz * CN + cx; return !!(f.bits[i >> 3] & (1 << (i & 7))); };
/** The party has looked about from (x, z): what lies within r tiles is no longer dark. */
export function seeAround(st, w, x, z, r = 12) {
  const f = fogOf(st, w);
  let changed = false;
  const c0 = Math.floor((x - r) / CELL), c1 = Math.floor((x + r) / CELL), d0 = Math.floor((z - r) / CELL), d1 = Math.floor((z + r) / CELL);
  for (let cz = Math.max(0, d0); cz <= Math.min(CN - 1, d1); cz++) for (let cx = Math.max(0, c0); cx <= Math.min(CN - 1, c1); cx++) {
    const mx = cx * CELL + CELL / 2, mz = cz * CELL + CELL / 2;
    if ((mx - x) ** 2 + (mz - z) ** 2 > (r + 2) ** 2) continue;
    const i = cz * CN + cx;
    if (f.bits[i >> 3] & (1 << (i & 7))) continue;
    f.bits[i >> 3] |= 1 << (i & 7); changed = true;
  }
  if (changed) { let s = ''; for (const b of f.bits) s += String.fromCharCode(b); f.zs.fog = btoa(s); f.zs.fogAt = f.key; }
  return changed;
}

// ---- where the party is wanted: the story's place here, or the way toward it, or the way on ----
function wanted(g) {
  const st = g.st, w = g.world, here = w.zone?.id || 'hollow';
  const exitTo = (id) => {
    if (id === here) return null;
    const path = g.travel.hops(here, id);
    const e = path && w.exits.find((e) => e.to === path[0] && !e.deeper);
    return e ? { x: e.x, z: e.z, name: ZONE[path[0]]?.name || 'The way on', way: true } : null;
  };
  for (const t of trackerLines(st, 3)) {
    if (!t.poi) continue;
    const zone = t.poi.split('.')[0];
    if (zone === zoneNow(st)) { const p = g.quests?.locate(t.poi); if (p) return { x: p.x, z: p.z, name: w.pois?.[t.poi]?.name || t.name, quest: true }; }
    else if (ZONE[zone]) { const e = exitTo(zone); if (e) return { ...e, quest: true }; }
  }
  const lvl = Math.max(1, ...partyHeroes(st).map((h) => h.lvl || 1));
  const want = g.travel.objective(lvl);
  if (want !== here) { const e = exitTo(want); if (e) return e; }
  if (w.arena && here !== 'hollow' && !st.zones?.[here]?.boss) {
    const p = Object.values(w.pois || {}).find((p) => Math.hypot(p.x - w.arena.x, p.z - w.arena.z) < 6);
    return { x: w.arena.x, z: w.arena.z, name: p?.name || 'Where it waits' };
  }
  return null;
}

// ---- the HUD's arrow ----
export class Wayfinder {
  constructor(ui) {
    this.ui = ui; this.t = 0; this.seeT = 0; this.goal = null;
    this.box = el('div', 'hide', '<i class="wa"></i><span></span>');
    this.box.id = 'way';
    document.querySelector('#hud')?.append(this.box);
  }
  tick(dt) {
    const g = this.ui.g, st = g.st, L = g.explore?.leader;
    const show = !!st && !!L && !g.battle && g.mode === 'explore' && !this.ui.isOpen() && !st.opts?.noWay;
    if (L && st && (this.seeT -= dt) <= 0) { this.seeT = 0.5; seeAround(st, g.world, L.x, L.z); }
    if ((this.t -= dt) <= 0) {
      this.t = 0.3; this.goal = show ? wanted(g) : null;
      // the d-pad and the buttons in the corners: the arrow keeps off them
      this.keep = ['#pad', '#btns'].map((q) => document.querySelector(q)?.getBoundingClientRect()).filter((r) => r && r.width > 0);
    }
    const p = this.goal;
    if (!show || !p) { this.box.classList.add('hide'); return; }
    const r = g.r, a = r.project(L.x, g.world.y(L.x, L.z) + 1, L.z), b = r.project(p.x, g.world.y(Math.round(p.x), Math.round(p.z)) + 0.5, p.z);
    const W = window.innerWidth, H = window.innerHeight, near = Math.max(Math.abs(p.x - L.x), Math.abs(p.z - L.z)) < 5;
    if (near) { this.box.classList.add('hide'); return; }
    const m = this.ui.narrow() ? 46 : 64, top = this.ui.narrow() ? 70 : 96, bot = this.ui.narrow() ? 150 : 110;
    const on = b.x > m && b.x < W - m && b.y > top && b.y < H - bot;
    let x = b.x, y = b.y;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    if (!on) {
      // to the edge of the screen along the line from the party
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const k = Math.min(dx > 0 ? (W - m - a.x) / dx : dx < 0 ? (m - a.x) / dx : 1e9, dy > 0 ? (H - bot - a.y) / dy : dy < 0 ? (top - a.y) / dy : 1e9);
      x = a.x + dx * k; y = a.y + dy * k;
    }
    for (const R of this.keep || []) if (x > R.left - 24 && x < R.right + 24 && y > R.top - 24 && y < R.bottom + 24) y = R.top - 30;
    this.box.classList.remove('hide');
    this.box.classList.toggle('quest', !!p.quest); this.box.classList.toggle('on', on);
    this.box.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    this.box.firstChild.style.transform = `rotate(${on ? 90 : ang * 180 / Math.PI}deg)`;
    const label = (p.way ? 'To ' : '') + p.name;
    const sp = this.box.lastChild;
    if (label !== this.label) { this.label = label; sp.textContent = label; this.lw = sp.offsetWidth || 120; }
    sp.style.left = Math.round(Math.min(Math.max(-this.lw / 2, 6 - x), W - 6 - x - this.lw)) + 'px';
  }
}

// ---- the leaf ----
const ROWS = [['n', 'The north road'], ['e', 'The east road'], ['s', 'The south road'], ['w', 'The west road'], ['under', 'Under the hill'], ['door', 'Through the door']];
const BELL_SIDE = { skyreach: 'bell_north', saltthrone: 'bell_east', tidewrack: 'bell_south', caldera: 'bell_west' };

function zoneState(st, z) {
  const zs = st.zones?.[z.id] || {}, open = canEnter(z.id, st);
  const known = zs.seen || open;
  const bell = BELLS.includes(z.id) ? (flagOf(st, BELL_SIDE[z.id]) ? 'home' : zs.boss ? 'free' : 'held') : null;
  // (someone met there not yet asked: the zone's own one, once it is seen; down the Long Dark, once their floor is reached)
  const waits = zs.seen ? FOLK.find((f) => f.zone === z.id && f.hero && !st.heroes?.[f.hero] && (f.depth == null || (zs.depth || 1) >= f.depth)) : null;
  return { zs, open, known, bell, waits, beaten: !!zs.boss, way: !!zs.way, seen: !!zs.seen };
}
const BELL_WORD = { home: 'Its bell is home', free: 'Its bell can be taken down', held: 'Its bell is held' };

export function drawMap(ui, b) {
  const g = ui.g, st = g.st, M = (ui.mapSel ||= {}), here = g.world.zone?.id || 'hollow';
  b.append(el('h4', '', 'The roads'));
  const graph = el('div', 'mapgraph');
  const card = (z) => {
    const s = zoneState(st, z), c = el('button', `mz${z.id === here ? ' here' : ''}${s.beaten ? ' beaten' : ''}${!s.known ? ' unknown' : ''}${M.id === z.id ? ' sel' : ''}`);
    c.innerHTML = `<b>${s.known ? esc(z.name) : 'Unknown'}</b><small>Lv ${z.level[0]}–${z.level[1]}</small><span class="mzi">${s.beaten ? '<i class="mi-beaten" title="Its lord is down">✓</i>' : ''}${s.way ? '<i class="mi-way" title="Waystone found">◆</i>' : ''}${s.waits ? '<i class="mi-who" title="Someone waits here who might walk with you">●</i>' : ''}${s.bell ? `<i class="mi-bell b-${s.bell}" title="${BELL_WORD[s.bell]}">◎</i>` : ''}${!s.open ? '<i class="mi-shut" title="Shut">✕</i>' : ''}</span>`;
    c.onclick = () => { sfx.ui(); M.id = M.id === z.id ? null : z.id; ui.draw(); };
    return c;
  };
  const hub = el('div', 'mrow hub');
  hub.append(card(ZONE.hollow));
  graph.append(hub);
  for (const [side, title] of ROWS) {
    const row = el('div', 'mrow'), list = el('div', 'mlist');
    row.append(el('span', 'mtitle', title));
    CHAINS[side].forEach((z, k) => { if (k) list.append(el('i', 'mlink', '›')); list.append(card(z)); });
    row.append(list);
    graph.append(row);
  }
  b.append(graph);
  // what is known of the one picked, and the stones' road there
  if (M.id && ZONE[M.id]) {
    const z = ZONE[M.id], s = zoneState(st, z), info = el('div', 'mapinfo');
    const lines = [];
    if (s.known) lines.push(`<b>${esc(z.name)}</b> <small>${esc(z.sub || '')}</small>`); else lines.push('<b>Somewhere not yet come to</b>');
    lines.push(`Levels ${z.level[0]} to ${z.level[1]}. ${s.seen ? (s.beaten ? 'Its lord is down.' : 'Been there; its lord still stands.') : s.open ? 'Open, not yet walked.' : esc(whyShut(z.id, st) || 'Shut.')}`);
    if (s.bell) lines.push(BELL_WORD[s.bell] + '.');
    if (s.waits) lines.push(z.endless ? 'Someone waits down here who might walk with you.' : `Someone waits here who might walk with you${s.zs.meet ? `, by ${esc(s.zs.meet)}` : ''}.`);
    if (z.endless && s.zs.depth) lines.push(`The deepest floor reached: ${s.zs.depth}.`);
    info.innerHTML = lines.map((l) => `<p>${l}</p>`).join('');
    const hereWay = st.zones?.[here]?.way;
    if (s.way && z.id !== here) {
      const go = el('button', 'btn', `Go by the stones`);
      if (g.battle || !hereWay) { go.disabled = true; info.append(el('p', 'note', g.battle ? 'Not with the dead this close.' : 'Find this place’s waystone first: it knows the way back.')); }
      go.onclick = () => { sfx.ui(); ui.close(); g.travel.toWay(z.id); };
      info.append(go);
    } else if (!s.way && s.seen) info.append(el('p', 'note', 'Its waystone is not found yet.'));
    b.append(info);
  }
  // the place the party is in
  const z = g.world.zone || ZONE.hollow;
  b.append(el('h4', '', `Here: ${esc(z.name)}${g.world.zone?.endless ? `, floor ${g.world.zone.depth || 1}` : ''}`));
  const wrap = el('div', 'mapview'), cv = document.createElement('canvas');
  wrap.append(cv);
  b.append(wrap, el('div', 'maplegend', '<span><i class="lg-you"></i>You</span><span><i class="lg-goal"></i>Wanted</span><span><i class="lg-poi"></i>A place</span><span><i class="lg-way"></i>Waystone</span><span><i class="lg-exit"></i>A way out</span>'));
  drawZone(g, cv, wrap);
}

// The zone from above, turned as the camera sees it (north to the upper right), dark where nobody has been.
const COL = {};
for (const [k, c] of Object.entries({ GRASS1: '#4d5a34', GRASS2: '#56603a', GRASS3: '#5a5c40', PINE: '#3c4a2e', DIRT: '#6a5438', ROAD: '#8a7656', FLAGS: '#8c8676', MOSS: '#4c5a30',
  ROCK: '#6a6864', SNOW: '#c8ccd4', ICE: '#8ea8c0', SNOWROCK: '#9aa0aa', SAND: '#b08a58', CLAY: '#9a6a48', REDROCK: '#9a5034', OASIS: '#5a7040', FEN: '#4a5640', WATER: '#2e4a5e',
  ASH: '#5a5450', BASALT: '#3c3a3c', RUST: '#7a4a30', RUIN: '#7a7468', CRYPT: '#6a6670', DAIS: '#8a8490', GRAVE: '#5a4c40', LAVA: '#e0601c', FLOOR: '#7a7268', FLOOR2: '#8a6a5a',
  CAVE: '#5a5048', PLANK: '#8a6a44', GLOW: '#7a8aa0' })) COL[T[k]] = c;
function drawZone(g, cv, wrap) {
  const w = g.world, st = g.st, f = fogOf(st, w), b = w.bounds || { x0: 0, z0: 0, x1: N - 1, z1: N - 1 };
  const x0 = Math.max(0, b.x0 - 2), z0 = Math.max(0, b.z0 - 2), x1 = Math.min(N - 1, b.x1 + 2), z1 = Math.min(N - 1, b.z1 + 2);
  const tw = x1 - x0 + 1, th = z1 - z0 + 1;
  // the tiles, one pixel each, then turned and scaled onto the canvas
  const src = document.createElement('canvas'); src.width = tw; src.height = th;
  const sx = src.getContext('2d'), img = sx.createImageData(tw, th), rgb = {};
  const hex = (t) => (rgb[t] ||= [1, 3, 5].map((k) => parseInt((COL[t] || '#666666').slice(k, k + 2), 16)));
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const i = w.I(x, z), o = ((z - z0) * tw + (x - x0)) * 4, t = w.type[i];
    if (t === T.VOID && !w.wall?.[i]) continue;
    let [r, gg, bb] = w.wall?.[i] ? [40, 38, 42] : hex(t);
    const k = (0.78 + Math.min(w.h[i], 12) * 0.035) * (w.block[i] && !w.reach?.[i] ? 0.72 : 1) * (w.road?.[i] ? 1.08 : 1);
    if (!seen(f, x, z)) { img.data.set([20, 18, 22, 255], o); continue; }   // only the shape of the land where nobody has been
    img.data[o] = Math.min(255, r * k); img.data[o + 1] = Math.min(255, gg * k); img.data[o + 2] = Math.min(255, bb * k); img.data[o + 3] = 255;
  }
  sx.putImageData(img, 0, 0);
  const dpr = Math.min(2, window.devicePixelRatio || 1), Wc = Math.min(560, wrap.clientWidth || 340);
  const diag = (tw + th) / Math.SQRT2, s = Wc / diag, Hc = Math.round(diag * s * 0.62 + 20);
  cv.width = Wc * dpr; cv.height = Hc * dpr; cv.style.width = Wc + 'px'; cv.style.height = Hc + 'px';
  const c = cv.getContext('2d');
  c.scale(dpr, dpr);
  // (tile x, z) -> canvas: the camera's turn, the screen's up being north-west, and its squash
  const cx = Wc / 2, cy = Hc / 2, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, SQ = 0.62;
  const P = (x, z) => [cx + ((x - mx) - (z - mz)) / Math.SQRT2 * s, cy + ((x - mx) + (z - mz)) / Math.SQRT2 * s * SQ];
  c.save();
  c.translate(cx, cy); c.scale(1, SQ); c.rotate(Math.PI / 4); c.scale(s, s); c.translate(-(mx - x0) - 0.5, -(mz - z0) - 0.5);
  c.imageSmoothingEnabled = false;
  c.drawImage(src, 0, 0);
  c.restore();
  // pins: the places, the ways out, the waystone, what is wanted, the party
  const font = (px, bold = false) => `${bold ? '600 ' : ''}${px}px Georgia, serif`;
  const tag = (x, y, text, color) => {
    c.font = font(11); const tw2 = c.measureText(text).width + 8;
    const X = Math.min(Math.max(x - tw2 / 2, 2), Wc - tw2 - 2), Y = Math.min(Math.max(y - 22, 2), Hc - 16);
    c.fillStyle = 'rgba(10,8,8,.78)'; c.fillRect(X, Y, tw2, 15);
    c.fillStyle = color; c.fillText(text, X + 4, Y + 11);
  };
  for (const p of Object.values(w.pois || {})) {
    if (!seen(f, p.x, p.z)) continue;
    const [x, y] = P(p.x, p.z);
    c.fillStyle = '#e8d4a0'; c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.fill();
    tag(x, y, p.name, '#e8d4a0');
  }
  for (const e of w.exits || []) {
    if (!seen(f, e.x, e.z) && !e.back) continue;
    const [x, y] = P(e.x, e.z), Z = ZONE[e.to];
    c.fillStyle = '#9fd0ff'; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 5, y + 4); c.lineTo(x - 5, y + 4); c.closePath(); c.fill();
    tag(x, y, (e.deeper ? 'Down' : Z?.name || e.to), '#9fd0ff');
  }
  if (w.waystone && (seen(f, w.waystone.x, w.waystone.z) || st.zones?.[w.zone?.id || 'hollow']?.way)) {
    const [x, y] = P(w.waystone.x, w.waystone.z);
    c.fillStyle = '#70e0d0'; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 5, y); c.lineTo(x, y + 6); c.lineTo(x - 5, y); c.closePath(); c.fill();
  }
  const goal = wanted(g);
  if (goal) {
    const [x, y] = P(goal.x, goal.z);
    c.strokeStyle = '#ffd24a'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.stroke();
    tag(x, y - 4, (goal.way ? 'To ' : '') + goal.name, '#ffd24a');
  }
  const L = g.explore?.leader;
  if (L) {
    const [x, y] = P(L.x, L.z);
    c.fillStyle = '#ffffff'; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  // north
  c.font = font(12, true); c.fillStyle = '#c8b890'; c.fillText('N ↗', Wc - 34, 16);
}
