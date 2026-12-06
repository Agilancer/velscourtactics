// The tree, drawn: one wheel every hero shares (data/tree.js), on a canvas that is dragged about and zoomed with the
// wheel or two fingers. Gold is what the hero holds; a pale ring is what could be taken next; the rest is dim. Tap a
// node to see the way to it lit and what it costs; tap it again (or Take) to spend the points. A held node that
// nothing else hangs from can be given back for gold. The box finds nodes by what they say. Suggest lights the way a
// careful player would go next (tree.js nextStep, the same as tools/pace.mjs's tended party); a hero with points to
// spend has it lit as the tree opens.
// Drawn when something changes, not every frame: the book is open over a running game.
import { el, esc } from '../core/util.js';
import { CLASSES, TREE_SKILLS } from '../data/classes.js';
import { NODES, EDGES, NODE, ADJ, SECTOR_NAMES, STARTS, LAND_INFO, KEYSTONE_MAX, nodeDesc, treeOf, pointsLeft, pointsSpent, pointsTotal, pathTo, allocate, canRefund, refund, refundCost, respecCost, respec, nextStep, whyNot, keystonesHeld } from '../data/tree.js';
import { sfx } from '../core/audio.js';
import { skillPic } from './art.js';

const R = { small: 11, notable: 18, keystone: 25, start: 21 };
// what a node is about, for its colour: the first stat it gives
const FAMILY = [
  [/^(atkPct|crit|critDmg|counter)$/, '#d8644a'], [/^(magPct|mpPct|mpRegen|costPct)$/, '#5a8fe0'], [/^(hpPct|hpRegen|leech|healPct)$/, '#5cb86a'],
  [/^(defPct|resPct|block|dodge|rsAll)$/, '#a9b4c2'], [/^el_/, '#c07ae0'], [/^(summonPct|statusPct|dotPct)$/, '#58b8a8'], [/^/, '#d8b45a'],
];
const hue = (nd) => { const k = Object.keys(nd.add || {})[0] || ''; return FAMILY.find(([re]) => re.test(k))[1]; };
const textOf = (nd) => `${nd.name} ${nodeDesc(nd)} ${nd.grant ? TREE_SKILLS[nd.grant]?.name + ' ' + TREE_SKILLS[nd.grant]?.desc : ''}`.toLowerCase();

export class TreeView {
  /** host: an element to fill. V: { x, y, k, q, pick } kept by the caller from draw to draw. */
  constructor(ui, host, h, V) {
    this.ui = ui; this.h = h; this.V = V; this.host = host;
    host.classList.add('treehost');
    host.innerHTML = `<canvas></canvas>
      <div class="treebar"><input type="search" placeholder="Find: life, fire, crit…" value="${esc(V.q || '')}"><span class="pts"></span><span class="grow"></span>
        <button class="btn sm sugg" data-a="suggest" title="Light the way a careful player would go next">Suggest</button><button class="btn sm" data-a="home" title="Back to where this class begins">Home</button><button class="btn sm" data-a="out">−</button><button class="btn sm" data-a="in">+</button><button class="btn sm" data-a="respec"></button></div>
      <div class="treetip hide"></div><div class="treecard hide"></div>`;
    this.cv = host.querySelector('canvas'); this.cx = this.cv.getContext('2d');
    this.tip = host.querySelector('.treetip'); this.card = host.querySelector('.treecard');
    const start = NODE.get(treeOf(h)[0]);
    if (V.k == null || V.hero !== h.id) { V.hero = h.id; V.k = 0.9; V.x = start.x * 0.82; V.y = start.y * 0.82; V.pick = null; }
    this.ptrs = new Map(); this.moved = 0;
    const cv = this.cv;
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.moved = 0; this.ui.busy = true; });
    cv.addEventListener('pointermove', (e) => this.move(e));
    const up = (e) => { const was = this.ptrs.size; this.ptrs.delete(e.pointerId); this.pinch = null; if (!this.ptrs.size) this.ui.busy = false; if (was === 1 && this.moved < 6 && e.type === 'pointerup') this.tap(e); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { this.hover = null; this.tip.classList.add('hide'); this.draw(); });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
    const q = host.querySelector('input');
    q.oninput = () => { V.q = q.value; this.find(); this.draw(); };
    q.onfocus = () => { this.ui.busy = true; }; q.onblur = () => { this.ui.busy = false; };
    for (const b of host.querySelectorAll('[data-a]')) b.onclick = () => this.button(b.dataset.a);
    this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(host);
    this.find(); this.sync();
    // (points waiting: the next step is lit at once, and the Suggest button wears a dot)
    if (pointsLeft(h) > 0 && !V.pick) this.suggest(false);
    this.draw();
  }
  dispose() { this.ro?.disconnect(); this.ui.busy = false; }
  setHero(h) { this.h = h; this.sync(); this.draw(); }

  // ---- what is held, what is in reach ----
  sync() {
    const h = this.h;
    this.have = new Set(treeOf(h));
    this.near = new Set();
    for (const id of this.have) for (const nb of ADJ.get(id)) if (!this.have.has(nb)) this.near.add(nb);
    const pick = this.V.pick && NODE.get(this.V.pick);
    this.path = pick && !this.have.has(pick.id) ? new Set(pathTo(h, pick.id) || []) : new Set();
    if (this.sugg && [...this.sugg].every((id) => this.have.has(id))) this.sugg = null;
    const left = pointsLeft(h);
    this.host.querySelector('.pts').innerHTML = `<b>${left}</b> to spend · ${pointsSpent(h)} of ${pointsTotal(h)} spent · keystones ${keystonesHeld(h)} of ${KEYSTONE_MAX}`;
    this.host.querySelector('.sugg').classList.toggle('due', left > 0);
    this.host.querySelector('.pts').classList.toggle('has', left > 0);
    const rb = this.host.querySelector('[data-a="respec"]'), cost = respecCost(h);
    rb.innerHTML = `Start over <i class="ic ic-gold"></i>${cost}`; rb.classList.toggle('off', !pointsSpent(h));
    this.drawCard();
  }
  find() { const q = (this.V.q || '').trim().toLowerCase(); this.found = q.length >= 2 ? new Set(NODES.filter((nd) => textOf(nd).includes(q)).map((nd) => nd.id)) : null; }

  // ---- the view ----
  size() { const w = this.host.clientWidth, hh = this.host.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (this.cv.width !== Math.round(w * d) || this.cv.height !== Math.round(hh * d)) { this.cv.width = Math.round(w * d); this.cv.height = Math.round(hh * d); } return { w, h: hh, d }; }
  toScreen(x, y, S) { return [(x - this.V.x) * this.V.k + S.w / 2, (y - this.V.y) * this.V.k + S.h / 2]; }
  toWorld(px, py) { const r = this.cv.getBoundingClientRect(); return [(px - r.left - r.width / 2) / this.V.k + this.V.x, (py - r.top - r.height / 2) / this.V.k + this.V.y]; }
  nodeAt(px, py) {
    const [x, y] = this.toWorld(px, py); let best = null, bd = 1e9;
    for (const nd of NODES) { const d = Math.hypot(nd.x - x, nd.y - y), r = R[nd.kind] + 6 / this.V.k; if (d < r && d < bd) { bd = d; best = nd; } }
    return best;
  }
  zoomAt(f, px, py) {
    const V = this.V, [wx, wy] = this.toWorld(px, py), k = Math.max(0.28, Math.min(2.2, V.k * f));
    V.x = wx - (wx - V.x) * V.k / k; V.y = wy - (wy - V.y) * V.k / k; V.k = k;
    this.draw();
  }
  move(e) {
    const p = this.ptrs.get(e.pointerId);
    if (!p) { const nd = this.nodeAt(e.clientX, e.clientY); if (nd !== this.hover) { this.hover = nd; this.draw(); } this.showTip(nd, e); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (this.ptrs.size === 2) {
      // two fingers: the distance between them is the zoom
      p.x = e.clientX; p.y = e.clientY;
      const [a, b] = [...this.ptrs.values()], dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinch) this.zoomAt(dist / this.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      this.pinch = dist; this.moved = 99;
      return;
    }
    this.moved += Math.abs(dx) + Math.abs(dy);
    this.V.x -= dx / this.V.k; this.V.y -= dy / this.V.k; p.x = e.clientX; p.y = e.clientY;
    this.tip.classList.add('hide');
    this.draw();
  }
  tap(e) {
    const nd = this.nodeAt(e.clientX, e.clientY);
    if (!nd) { this.V.pick = null; this.sync(); this.draw(); return; }
    sfx.ui();
    if (this.V.pick === nd.id && !this.have.has(nd.id)) return this.take();
    this.V.pick = nd.id; this.sync(); this.draw();
  }
  take() {
    const h = this.h, path = pathTo(h, this.V.pick) || [];
    if (!path.length) return;
    if (pointsLeft(h) <= 0) { sfx.deny(); this.ui.toast('No points to spend. A level is a point.'); return; }
    const n = allocate(h, path);
    if (!n) { sfx.deny(); return; }
    sfx.chime?.(); this.changed(n < path.length ? `${n} of the ${path.length} on the way taken: the points ran out.` : '');
  }
  giveBack() {
    const h = this.h, id = this.V.pick, st = this.ui.g.st, cost = refundCost(h);
    if (!canRefund(h, id)) { sfx.deny(); return; }
    if (!this.ui.pay(cost)) return;
    refund(h, id); this.changed();
  }
  /** Lights the next step a careful player would take, and picks its end. `pan`: bring it into view. */
  suggest(pan = true) {
    const path = nextStep(this.h, CLASSES);
    if (!path.length) { this.sugg = null; if (pan) this.ui.toast('Nothing near is worth the walk for this hero.'); return; }
    this.sugg = new Set(path); this.V.pick = path[path.length - 1];
    if (pan) { const nd = NODE.get(this.V.pick); this.V.x = nd.x; this.V.y = nd.y; this.V.k = Math.max(this.V.k, 0.8); }
    this.sync();
  }
  button(a) {
    const V = this.V, h = this.h;
    if (a === 'suggest') { sfx.ui(); this.suggest(true); return this.draw(); }
    if (a === 'in' || a === 'out') { const r = this.cv.getBoundingClientRect(); return this.zoomAt(a === 'in' ? 1.3 : 1 / 1.3, r.left + r.width / 2, r.top + r.height / 2); }
    if (a === 'home') { const s = NODE.get(treeOf(h)[0]); V.x = s.x * 0.82; V.y = s.y * 0.82; V.k = 0.9; return this.draw(); }
    if (a === 'respec') {
      if (!pointsSpent(h)) return;
      if (!this.armed) { this.armed = true; this.host.querySelector('[data-a="respec"]').innerHTML = 'Sure? Tap again'; setTimeout(() => { this.armed = false; this.sync(); }, 2600); return; }
      this.armed = false;
      if (!this.ui.pay(respecCost(h))) return;
      respec(h); V.pick = null; this.changed('Every point is back in hand.');
    }
  }
  // the hero's tree changed: their numbers with it
  changed(say = '') {
    const g = this.ui.g;
    g.fixHp(this.h); this.ui.onTree?.(this.h);
    if (say) this.ui.toast(say);
    this.sync(); this.draw(); this.ui.refresh();
    // the book around the canvas is not redrawn (the view would jump): its two counts of points are put right here
    const left = pointsLeft(this.h), book = document.querySelector('#modal .body');
    for (const m of book?.querySelectorAll('.hchip.on .ptsmark, .subtabs .ptsmark') || []) m.textContent = left;
    if (!left) for (const m of book?.querySelectorAll('.hchip.on .ptsmark, .subtabs .ptsmark') || []) m.remove();
  }

  // ---- the card for the picked node, and the tip for the one under the pointer ----
  words(nd) {
    const sk = nd.grant && TREE_SKILLS[nd.grant];
    return `<b class="k-${nd.kind}">${esc(nd.name)}</b><small>${nd.kind === 'keystone' ? 'Keystone' : nd.kind === 'notable' ? 'Notable' : nd.kind === 'start' ? `${esc(CLASSES[nd.cls]?.name || '')} begins here` : SECTOR_NAMES[nd.sector] || ''}</small>
      <p>${esc(nodeDesc(nd))}</p>${sk ? `<p class="teach">${skillPic(sk, true)}Teaches <b>${esc(sk.name)}</b>: ${esc(sk.desc)}</p>` : ''}`;
  }
  showTip(nd, e) {
    if (!nd || this.ptrs.size) return this.tip.classList.add('hide');
    const r = this.host.getBoundingClientRect(), path = this.have.has(nd.id) ? null : pathTo(this.h, nd.id);
    this.tip.innerHTML = this.words(nd) + `<em>${this.have.has(nd.id) ? 'Held' : path ? `${path.length} point${path.length > 1 ? 's' : ''} from here` : ''}</em>`;
    this.tip.classList.remove('hide');
    const x = e.clientX - r.left + 16, y = e.clientY - r.top + 16;
    this.tip.style.left = Math.min(x, r.width - this.tip.offsetWidth - 8) + 'px'; this.tip.style.top = Math.min(y, r.height - this.tip.offsetHeight - 8) + 'px';
  }
  drawCard() {
    const nd = this.V.pick && NODE.get(this.V.pick), c = this.card, h = this.h;
    c.classList.toggle('hide', !nd);
    if (!nd) return;
    const held = this.have.has(nd.id), path = held ? [] : pathTo(h, nd.id) || [], left = pointsLeft(h);
    c.innerHTML = this.words(nd);
    const acts = el('div', 'acts');
    if (held) {
      if (nd.kind !== 'start') { const ok = canRefund(h, nd.id), b = el('button', 'btn sm' + (ok ? '' : ' off'), ok ? `Give back <i class="ic ic-gold"></i>${refundCost(h)}` : 'Others hang from it'); if (ok) b.onclick = () => this.giveBack(); acts.append(b); }
    } else {
      // what the way there adds up to
      if (path.length > 1) { const sum = {}; for (const id of path) for (const k in NODE.get(id).add) sum[k] = (sum[k] || 0) + NODE.get(id).add[k]; c.append(el('p', 'way', `The way there, ${path.length} points: ${esc(nodeDesc({ add: sum }))}`)); }
      const why = path.length ? whyNot(h, nd.id) : '';
      if (why) c.append(el('p', 'way', esc(why)));
      if (this.sugg?.has(nd.id)) c.append(el('p', 'way', 'The suggested next step.'));
      const b = el('button', 'btn sm go' + (left && !why ? '' : ' off'), why ? 'Three keystones held' : left >= path.length ? `Take · ${path.length} point${path.length > 1 ? 's' : ''}` : left ? `Take ${left} of ${path.length}` : `Needs ${path.length} point${path.length > 1 ? 's' : ''}`);
      if (left && !why) b.onclick = () => this.take();
      acts.append(b);
    }
    const x = el('button', 'btn sm', 'Close'); x.onclick = () => { this.V.pick = null; this.sync(); this.draw(); };
    acts.append(x); c.append(acts);
  }

  // ---- the picture ----
  draw() {
    const S = this.size(), c = this.cx, V = this.V, k = V.k;
    if (!S.w || !S.h) return;
    c.setTransform(S.d, 0, 0, S.d, 0, 0);
    const bg = c.createRadialGradient(S.w / 2, S.h / 2, 40, S.w / 2, S.h / 2, Math.max(S.w, S.h) * 0.75);
    bg.addColorStop(0, '#1d1a22'); bg.addColorStop(1, '#0b0a0e');
    c.fillStyle = bg; c.fillRect(0, 0, S.w, S.h);
    const P = (nd) => this.toScreen(nd.x, nd.y, S);
    // the six lands: a faint line between each two, each land's name out past its rim, and its classes under the name
    const [ox, oy] = this.toScreen(0, 0, S);
    c.lineWidth = 1; c.strokeStyle = 'rgba(216,180,90,0.08)';
    for (const L of LAND_INFO) { const a = L.angle + Math.PI / 6, [x1, y1] = this.toScreen(Math.cos(a) * 300, Math.sin(a) * 300, S), [x2, y2] = this.toScreen(Math.cos(a) * 1350, Math.sin(a) * 1350, S); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    c.beginPath(); c.arc(ox, oy, 300 * k, 0, Math.PI * 2); c.stroke();
    if (k > 0.3) {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const L of LAND_INFO) {
        const [x, y] = this.toScreen(Math.cos(L.angle) * 1420, Math.sin(L.angle) * 1420, S), own = L.classes.includes(this.h.cls);
        c.font = `600 ${Math.max(12, 17 * k)}px Cinzel, Georgia, serif`; c.fillStyle = own ? 'rgba(240,208,128,0.95)' : 'rgba(200,190,170,0.42)';
        c.fillText(L.name, x, y);
        c.font = `${Math.max(9, 11 * k)}px Georgia, serif`; c.fillStyle = own ? 'rgba(240,208,128,0.7)' : 'rgba(200,190,170,0.28)';
        c.fillText(L.classes.map((id) => CLASSES[id]?.name).join(' · '), x, y + Math.max(13, 19 * k));
      }
    }
    // edges: held to held in gold, the lit way in pale, the rest dim
    const line = (pass) => {
      c.beginPath();
      for (const [a, b] of EDGES) {
        const ha = this.have.has(a), hb = this.have.has(b), way = (this.path.has(a) || ha) && (this.path.has(b) || hb) && (this.path.has(a) || this.path.has(b));
        const kind = ha && hb ? 2 : way ? 1 : 0;
        if (kind !== pass) continue;
        const [x1, y1] = P(NODE.get(a)), [x2, y2] = P(NODE.get(b));
        if ((x1 < -50 && x2 < -50) || (y1 < -50 && y2 < -50) || (x1 > S.w + 50 && x2 > S.w + 50) || (y1 > S.h + 50 && y2 > S.h + 50)) continue;
        c.moveTo(x1, y1); c.lineTo(x2, y2);
      }
      c.stroke();
    };
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(150,140,125,0.22)'; c.lineWidth = Math.max(1, 2.2 * k); line(0);
    c.strokeStyle = 'rgba(245,235,205,0.85)'; c.lineWidth = Math.max(1.5, 3.2 * k); c.setLineDash([6 * k + 2, 5 * k + 2]); line(1); c.setLineDash([]);
    c.strokeStyle = '#e2b84e'; c.lineWidth = Math.max(2, 4.2 * k); c.shadowColor = 'rgba(240,190,70,0.6)'; c.shadowBlur = 8; line(2); c.shadowBlur = 0;
    // nodes
    for (const nd of NODES) {
      const [x, y] = P(nd), r = R[nd.kind] * k;
      if (x < -40 || y < -40 || x > S.w + 40 || y > S.h + 40) continue;
      const held = this.have.has(nd.id), near = this.near.has(nd.id), way = this.path.has(nd.id), hit = this.found?.has(nd.id), dim = this.found && !hit && !held;
      const col = hue(nd);
      c.globalAlpha = dim ? 0.25 : 1;
      if (hit) { c.beginPath(); c.arc(x, y, r + 7 * k + 3, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.16)'; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.stroke(); }
      c.beginPath();
      if (nd.kind === 'keystone') { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }
      else if (nd.kind === 'notable') { c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); }
      else c.arc(x, y, r, 0, Math.PI * 2);
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      if (held) { g.addColorStop(0, '#fff0b8'); g.addColorStop(0.55, '#e2b84e'); g.addColorStop(1, '#8a6420'); }
      else { g.addColorStop(0, near || way ? '#4a4452' : '#2c2832'); g.addColorStop(1, near || way ? '#27232d' : '#17151b'); }
      c.fillStyle = g;
      if (held) { c.shadowColor = 'rgba(240,190,70,0.75)'; c.shadowBlur = 12 * Math.max(0.6, k); }
      c.fill(); c.shadowBlur = 0;
      c.lineWidth = Math.max(1.2, (nd.kind === 'small' ? 2 : 3) * k);
      c.strokeStyle = held ? '#fff3c8' : way ? '#f5ebcd' : near ? '#d9c9a0' : 'rgba(150,140,125,0.45)';
      c.stroke();
      // what it is about: a spot of its family's colour (dimmer on what is far off)
      if (r > 4) { c.beginPath(); c.arc(x, y, r * (nd.kind === 'small' ? 0.42 : 0.36), 0, Math.PI * 2); c.fillStyle = col; c.globalAlpha = (dim ? 0.25 : 1) * (held ? 1 : near || way ? 0.85 : 0.45); c.fill(); }
      c.globalAlpha = 1;
      if (this.sugg?.has(nd.id) && !held) { c.beginPath(); c.arc(x, y, r + 4 * k + 3, 0, Math.PI * 2); c.strokeStyle = '#7fe0ff'; c.lineWidth = 2; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]); }
      if (this.V.pick === nd.id || this.hover === nd) { c.beginPath(); c.arc(x, y, r + 5, 0, Math.PI * 2); c.strokeStyle = this.V.pick === nd.id ? '#ffffff' : 'rgba(255,255,255,0.5)'; c.lineWidth = 2; c.stroke(); }
      if (nd.kind !== 'small' && k > 0.55) {
        c.font = `${nd.kind === 'keystone' ? '600 ' : ''}${Math.max(10, 12.5 * k)}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'top';
        c.fillStyle = held ? '#f0d080' : dim ? 'rgba(200,190,170,0.25)' : 'rgba(225,215,195,0.8)';
        c.fillText(nd.kind === 'start' ? CLASSES[nd.cls]?.name || nd.name : nd.name, x, y + r + 4);
      }
    }
  }
}
