// What a skill leaves on the field after it has landed: ground that works on whoever starts a turn there (a zone),
// and walls nobody walks through. Battle keeps the lists (b.zones, b.walls); this draws them and counts them down.
// A zone: { owner, side, el, pow, st, heal, turns, tiles: [{x,z}], raw } (raw: its maker's strength when it was laid).
// A wall: { owner, x, z, turns, mesh }.
import * as THREE from 'three';
import { palOf } from '../gfx/fx.js';

const K = (x, z) => x + ',' + z;
const BOX = new THREE.BoxGeometry(0.86, 1.1, 0.86);

export function drawZones(b) {
  b.r.clearHighlights('!zoneA'); b.r.clearHighlights('!zoneB'); b.r.clearHighlights('!zoneC');
  const mine = [], theirs = [], kind = [];
  for (const z of b.zones) (z.heal ? kind : z.side === 'party' ? mine : theirs).push(...z.tiles);
  if (mine.length) b.r.highlight(mine, 'attack', '!zoneA');
  if (theirs.length) b.r.highlight(theirs, 'hazard', '!zoneB');
  if (kind.length) b.r.highlight(kind, 'heal', '!zoneC');
}
export function addZone(b, u, sk, tiles) {
  const Z = sk.zone, raw = Math.max(u.s.atk, u.s.mag);
  // (one patch of ground from one skill of one caster: laid again, it is the new one)
  b.zones = b.zones.filter((z) => !(z.owner === u.id && z.id === sk.id));
  b.zones.push({ id: sk.id, name: sk.name, owner: u.id, side: u.side, el: Z.el, pow: Z.pow, st: Z.st, heal: !!Z.heal, turns: Z.turns + (u.s.ks?.linger ? 1 : 0), tiles: tiles.filter((t) => b.w.walkable(t.x, t.z)), raw, dp: 1 + (u.s.dotPct || 0) / 100 });
  drawZones(b);
}
export const zonesAt = (b, x, z) => b.zones.filter((q) => q.tiles.some((t) => t.x === x && t.z === z));

export function addWall(b, u, sk, tiles) {
  const pal = palOf(sk.el || 'phys');
  for (const t of tiles) {
    const mat = new THREE.MeshLambertMaterial({ color: pal.mid ?? 0x8a8478, transparent: true, opacity: sk.el ? 0.82 : 1, emissive: sk.el ? (pal.mid ?? 0) : 0, emissiveIntensity: sk.el ? 0.25 : 0 });
    const mesh = new THREE.Mesh(BOX, mat);
    mesh.position.set(t.x, b.w.y(t.x, t.z) + 0.55, t.z);
    mesh.scale.y = 0.05; mesh.userData.grow = 1;
    b.r.units.add(mesh);
    b.walls.push({ owner: u.id, x: t.x, z: t.z, turns: sk.wall.turns, mesh });
  }
  b.wallSet = new Set(b.walls.map((w) => K(w.x, w.z)));
}
function dropWall(b, w) { b.r.units.remove(w.mesh); w.mesh.material.dispose(); }
/** The start of a unit's turn: what it laid is a turn older, and what has run out (or outlived its maker) goes. */
export function age(b, u) {
  for (const z of b.zones) if (z.owner === u.id) z.turns--;
  for (const w of b.walls) if (w.owner === u.id) w.turns--;
  const live = new Set(b.units.filter((o) => o.alive).map((o) => o.id));
  if (b.zones.some((z) => z.turns <= 0 || !live.has(z.owner))) { b.zones = b.zones.filter((z) => z.turns > 0 && live.has(z.owner)); drawZones(b); }
  if (b.walls.some((w) => w.turns <= 0 || !live.has(w.owner))) {
    for (const w of b.walls) if (w.turns <= 0 || !live.has(w.owner)) dropWall(b, w);
    b.walls = b.walls.filter((w) => w.turns > 0 && live.has(w.owner));
    b.wallSet = new Set(b.walls.map((w) => K(w.x, w.z)));
  }
}
export function tick(b, dt) {
  for (const w of b.walls) if (w.mesh.scale.y < 1) { w.mesh.scale.y = Math.min(1, w.mesh.scale.y + dt * 5); w.mesh.position.y = b.w.y(w.x, w.z) + 0.55 * w.mesh.scale.y; }
}
export function clear(b) {
  for (const w of b.walls) dropWall(b, w);
  b.walls = []; b.zones = []; b.wallSet = new Set();
  b.r.clearHighlights('!zoneA'); b.r.clearHighlights('!zoneB'); b.r.clearHighlights('!zoneC'); b.r.clearHighlights('!held');
}
