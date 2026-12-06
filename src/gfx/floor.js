// Art drawn on the floor. Velscour draws its glyph circles, its warnings and its ultimates' sigils on a 2D canvas in
// the floor's own unsquashed frame, then lets the view squash them; here the same drawing code runs on a small
// canvas that is mapped on a plate lying on the ground, so the camera does the squashing. At most a few are alive at
// once (each is a canvas redrawn and sent to the GPU as it turns): the oldest gives way to a new one.
//
// Brought over: drawGlyph and its marks (velscour/src/gfx/spellfx_arcane.js, fxkit.js), the hostile warning and its
// edge (spellfx_foe.js), and six of the ultimates' sigils (ultimates_fx.js). The red-orange HOSTILE palette is the
// dead's alone: nothing a hero casts is ever drawn in it. Nothing here is a letter or a monogram: the marks round a
// circle are strokes, dots and arcs that spell nothing.
import * as THREE from 'three';

const TAU = Math.PI * 2;
export const HOSTILE = '#ff5418', HOSTILE_DARK = '#2a0602', HOSTILE_HOT = '#ffd0a0', HOSTILE_DEEP = '#73260b';
const K = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const easeOut = (k) => 1 - (1 - k) * (1 - k), easeOut3 = (k) => 1 - (1 - k) ** 3;
const hex = (n) => (typeof n === 'string' ? n : '#' + n.toString(16).padStart(6, '0'));
const rgb = (c) => { const n = parseInt(hex(c).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixHex = (a, b, k) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a))})`; };
// a deeper, more saturated body colour for an additive stroke (a light colour on 'lighter' washes out to white)
const deep = (col, k = 0.55) => mixHex(col, '#0a0830', k);

function floorGlow(c, R, col, a) {
  if (a <= 0.004) return;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.6, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
}
function hot(c, x, y, R, col, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, rgba('#ffffff', a)); g.addColorStop(0.35, rgba(col, a * 0.7)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
}

// ---- the marks round a circle: ten of them, each a few strokes. None is a letter of anything.
const MARKS = [
  (c, s) => { c.moveTo(0, -s); c.lineTo(s * 0.7, 0); c.lineTo(0, s); c.lineTo(-s * 0.7, 0); c.closePath(); c.moveTo(s * 0.18, 0); c.arc(0, 0, s * 0.18, 0, TAU); },
  (c, s) => { c.moveTo(-s * 0.8, s * 0.2); c.lineTo(0, -s); c.lineTo(s * 0.8, s * 0.2); c.moveTo(-s * 0.8, s * 0.8); c.lineTo(s * 0.8, s * 0.8); },
  (c, s) => { c.moveTo(-s * 0.7, s); c.lineTo(-s * 0.7, -s * 0.2); c.moveTo(0, s); c.lineTo(0, -s); c.moveTo(s * 0.7, s); c.lineTo(s * 0.7, s * 0.3); },
  (c, s) => { c.moveTo(s * 0.6, s * 0.3); c.arc(0, s * 0.3, s * 0.6, 0, TAU); c.moveTo(0, -s * 0.5); c.lineTo(0, -s); },
  (c, s) => { c.moveTo(-s * 0.8, 0); c.lineTo(0, -s * 0.9); c.lineTo(s * 0.8, 0); c.moveTo(-s * 0.8, s * 0.8); c.lineTo(0, -s * 0.1); c.lineTo(s * 0.8, s * 0.8); },
  (c, s) => { c.moveTo(-s * 0.7, s); c.lineTo(-s * 0.7, -s * 0.8); c.lineTo(s * 0.7, -s * 0.8); c.lineTo(s * 0.7, s); c.moveTo(s * 0.2, s * 0.3); c.arc(0, s * 0.3, s * 0.2, 0, TAU); },
  (c, s) => { c.moveTo(s * 0.8, s * 0.4); c.arc(0, s * 0.4, s * 0.8, 0, Math.PI, true); c.moveTo(-s * 0.3, s * 0.75); c.arc(-s * 0.45, s * 0.75, s * 0.12, 0, TAU); c.moveTo(s * 0.57, s * 0.75); c.arc(s * 0.45, s * 0.75, s * 0.12, 0, TAU); },
  (c, s) => { c.moveTo(0, -s); c.lineTo(0, s); c.moveTo(-s * 0.8, 0); c.lineTo(s * 0.8, 0); for (const [x, y] of [[-0.5, -0.55], [0.5, -0.55], [-0.5, 0.55], [0.5, 0.55]]) { c.moveTo(x * s + s * 0.1, y * s); c.arc(x * s, y * s, s * 0.1, 0, TAU); } },
  (c, s) => { c.moveTo(s * 0.2, -s * 0.9); c.arc(0, 0, s * 0.9, -1.35, 1.35, true); c.moveTo(s * 0.5, -s * 0.5); c.arc(s * 0.35, 0, s * 0.55, -1.15, 1.15, true); },
  (c, s) => { c.moveTo(-s * 0.8, -s * 0.8); c.lineTo(s * 0.8, -s * 0.8); c.moveTo(-s * 0.5, -s * 0.2); c.lineTo(s * 0.5, -s * 0.2); c.moveTo(-s * 0.2, s * 0.4); c.lineTo(s * 0.2, s * 0.4); c.moveTo(s * 0.1, s * 0.9); c.arc(0, s * 0.9, s * 0.1, 0, TAU); },
];
/** mark i at (x, y), size s, turned rot (strokes added to the current path; the caller strokes) */
export function runePath(c, i, x, y, s, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  MARKS[((i % MARKS.length) + MARKS.length) % MARKS.length](c, s);
  c.restore();
}
// what stands at a circle's heart, by name
const SIGILS = {
  skull: (c, s) => {
    c.moveTo(s * 0.62, -0.1 * s); c.arc(0, -0.1 * s, 0.62 * s, 0, Math.PI, true); c.lineTo(-0.4 * s, 0.55 * s); c.lineTo(0.4 * s, 0.55 * s); c.closePath();
    for (const x of [-0.26, 0.26]) { c.moveTo((x + 0.17) * s, -0.1 * s); c.arc(x * s, -0.1 * s, 0.17 * s, 0, TAU); }
    c.moveTo(-0.08 * s, 0.3 * s); c.lineTo(0, 0.14 * s); c.lineTo(0.08 * s, 0.3 * s);
  },
  eye: (c, s) => { c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.9, s, 0); c.quadraticCurveTo(0, s * 0.9, -s, 0); c.moveTo(s * 0.3, 0); c.arc(0, 0, s * 0.3, 0, TAU); },
  glass: (c, s) => { c.moveTo(-s * 0.6, -s * 0.9); c.lineTo(s * 0.6, -s * 0.9); c.lineTo(-s * 0.6, s * 0.9); c.lineTo(s * 0.6, s * 0.9); c.closePath(); },
  thorn: (c, s) => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3 - Math.PI / 2; c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a + 0.9) * s * 0.7, Math.sin(a + 0.9) * s * 0.7, Math.cos(a) * s, Math.sin(a) * s); } },
  flame: (c, s) => { c.moveTo(0, -s); c.bezierCurveTo(s * 0.5, -s * 0.3, s * 0.8, s * 0.2, s * 0.5, s * 0.7); c.arc(0, s * 0.55, s * 0.52, 0.3, Math.PI - 0.3); c.bezierCurveTo(-s * 0.8, s * 0.2, -s * 0.5, -s * 0.3, 0, -s); },
  moon: (c, s) => { c.moveTo(s * 0.25, -s * 0.9); c.arc(0, 0, s * 0.9, -1.3, 1.3, true); c.arc(s * 0.45, 0, s * 0.75, 1.05, -1.05, false); },
};

/**
 * A glyph circle, radius R. g: { on 0..1 how much is inscribed, a, rot, col, dk (deep colour), ink (the dark hairline),
 * n star points, seed, hot 0..1 the flare, sigil (a SIGILS key), core, runeCol }.
 */
export function drawGlyph(c, R, g) {
  const a = g.a ?? 1, on = g.on ?? 1, rot = g.rot || 0, col = g.col, dk = g.dk || deep(col), ink = g.ink || '#05030a', n = g.n || 7, hotK = g.hot || 0;
  if (a <= 0.01 || R < 2) return;
  c.globalCompositeOperation = 'lighter';
  floorGlow(c, R * 1.2, col, (0.14 + 0.26 * hotK) * a * on);
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  const s1 = K(on, 0, 0.35), s2 = K(on, 0.1, 0.45), s3 = K(on, 0.2, 0.65), s4 = K(on, 0.35, 0.9), sg = easeOut3(K(on, 0.3, 0.7));
  const sig = g.sigil && SIGILS[g.sigil], ss = R * 0.2 * (0.6 + 0.4 * sg), lw = R / 100;
  const path = () => {
    c.beginPath();
    if (s1 > 0) { c.moveTo(Math.cos(rot - Math.PI / 2) * R, Math.sin(rot - Math.PI / 2) * R); c.arc(0, 0, R, rot - Math.PI / 2, rot - Math.PI / 2 + s1 * TAU); }
    if (s2 > 0) { const r2 = R * 0.78, a0 = -rot * 1.3 + Math.PI / 2; c.moveTo(Math.cos(a0) * r2, Math.sin(a0) * r2); c.arc(0, 0, r2, a0, a0 - s2 * TAU, true); }
    if (s2 > 0) { const r3 = R * 0.3, a0 = rot * 2; c.moveTo(Math.cos(a0) * r3, Math.sin(a0) * r3); c.arc(0, 0, r3, a0, a0 + s2 * TAU); }
    if (s3 > 0) { // the polygram {n/k} between the rings, stroke by stroke
      const step = n === 5 ? 2 : 3, r2 = R * 0.78, tot = s3 * n, q0 = -rot * 0.6;
      for (let i = 0; i < Math.ceil(tot); i++) {
        const f = Math.min(1, tot - i), qa = q0 + (i * step * TAU) / n, qb = q0 + ((i + 1) * step * TAU) / n;
        const ax = Math.cos(qa) * r2, ay = Math.sin(qa) * r2, bx = Math.cos(qb) * r2, by = Math.sin(qb) * r2;
        const cut = sig ? 0.32 / 0.78 : 0; // with a sigil, the star's lines stop at the inner ring
        if (!cut) { c.moveTo(ax, ay); c.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f); continue; }
        c.moveTo(ax, ay); c.lineTo(ax + (bx - ax) * Math.min(f, 0.5 - cut * 0.5), ay + (by - ay) * Math.min(f, 0.5 - cut * 0.5));
        if (f > 0.5 + cut * 0.5) { c.moveTo(ax + (bx - ax) * (0.5 + cut * 0.5), ay + (by - ay) * (0.5 + cut * 0.5)); c.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f); }
      }
    }
    for (let i = 0; i < 24 && s1 >= 1; i++) { // ticks between the rings
      const q = rot + (i * TAU) / 24, r0 = R * 0.8, r1 = R * (i % 3 ? 0.84 : 0.88);
      c.moveTo(Math.cos(q) * r0, Math.sin(q) * r0); c.lineTo(Math.cos(q) * r1, Math.sin(q) * r1);
    }
  };
  const sigPath = () => { c.beginPath(); if (sig && sg > 0) sig(c, ss); };
  const stroke = (pth, w, col2, al) => { c.strokeStyle = col2; c.lineWidth = w * lw; c.globalAlpha = Math.min(1, al * a); pth(); c.stroke(); };
  // a dark hairline under every bright stroke, then the deep body, the colour, the white-hot flare
  c.globalCompositeOperation = 'source-over';
  stroke(path, 5.2, ink, 0.5); if (sig) stroke(sigPath, 7, ink, 0.65 * sg);
  c.globalCompositeOperation = 'lighter';
  stroke(path, 8, dk, 0.55 + 0.3 * hotK);
  stroke(path, 2.6, col, 0.9);
  if (hotK > 0) stroke(path, 1.4, '#ffffff', hotK * 0.8);
  if (sig && sg > 0) { stroke(sigPath, 9, dk, 0.7 * sg); stroke(sigPath, 4, col, sg); stroke(sigPath, 1.6, g.core || '#ffffff', (0.35 + 0.65 * hotK) * sg); }
  // marks popping in one by one round the band, the newest flaring white
  const nr = 12, shown = s4 * nr, rs = R * 0.05;
  for (let i = 0; i < Math.floor(shown + 0.999); i++) {
    const f = Math.min(1, shown - i), q = rot * 0.7 + (i * TAU) / nr + 0.13, rx = Math.cos(q) * R * 0.92, ry = Math.sin(q) * R * 0.92;
    c.globalAlpha = a * f; c.strokeStyle = f < 1 ? '#ffffff' : g.runeCol || col; c.lineWidth = 1.8 * lw;
    c.beginPath(); runePath(c, (g.seed || 0) + i * 3, rx, ry, rs * (1 + (1 - f) * 0.8), q + Math.PI / 2); c.stroke();
  }
  c.restore();
  if (hotK > 0) { hot(c, 0, 0, R * 0.22 * (1 + hotK), g.core || '#ffffff', 0.45 * hotK * a); floorGlow(c, R * 1.4, col, 0.4 * hotK * a); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}

// the bright hostile outline: a dark hairline round it, sparks crawling round it, a snap flash in the last frames
function edgeRing(c, R, k, t) {
  const lw = R / 100;
  c.globalCompositeOperation = 'source-over'; c.strokeStyle = HOSTILE_DARK; c.lineWidth = 5 * lw; c.globalAlpha = 0.6 + 0.3 * k;
  c.beginPath(); c.arc(0, 0, R + 2 * lw, 0, TAU); c.stroke();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = HOSTILE; c.lineWidth = 6 * lw; c.globalAlpha = 0.35 + 0.35 * k;
  c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
  c.strokeStyle = HOSTILE_HOT; c.lineWidth = 2.4 * lw; c.globalAlpha = 0.6 + 0.4 * k;
  c.setLineDash([R * 0.18, R * 0.12]); c.lineDashOffset = -t * R * 0.9;
  c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); c.setLineDash([]);
  c.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { const q = t * (3 + i) + (i * TAU) / 3; hot(c, Math.cos(q) * R, Math.sin(q) * R, (10 + 6 * k) * lw, HOSTILE_HOT, 0.8); }
  if (k > 0.88) { const f = K(k, 0.88, 1); c.strokeStyle = HOSTILE_HOT; c.lineWidth = 8 * lw; c.globalAlpha = 0.7 * f; c.beginPath(); c.arc(0, 0, R * 1.08, 0, TAU); c.stroke(); c.globalAlpha = 1; floorGlow(c, R * 1.1, HOSTILE, 0.5 * f); }
}
// the outline of a set of tiles, as edges: every side of a tile that has no tile across it
function tileEdges(tiles) {
  const has = new Set(tiles.map((t) => t.dx + ',' + t.dz)), out = [];
  for (const t of tiles) for (const [ex, ez, x0, z0, x1, z1] of [[1, 0, 0.5, -0.5, 0.5, 0.5], [-1, 0, -0.5, 0.5, -0.5, -0.5], [0, 1, 0.5, 0.5, -0.5, 0.5], [0, -1, -0.5, -0.5, 0.5, -0.5]]) {
    if (!has.has((t.dx + ex) + ',' + (t.dz + ez))) out.push([t.dx + x0, t.dz + z0, t.dx + x1, t.dz + z1]);
  }
  return out;
}
const sigilEnv = (c, R, inner, mid, outer, a = 1) => {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
  g.addColorStop(0, rgba(inner[0], inner[1] * a)); g.addColorStop(0.65, rgba(mid[0], mid[1] * a)); g.addColorStop(1, rgba(outer, 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
};
// a stroke with a dark hairline under it and a deep body, as every bright line on the floor has
const lit = (c, path, w, col, dk, R) => {
  const lw = R / 100;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#05030a'; c.globalAlpha = 0.5; c.lineWidth = (w + 2.6) * lw; c.beginPath(); path(); c.stroke();
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7; c.strokeStyle = dk; c.lineWidth = (w + 3) * lw; c.beginPath(); path(); c.stroke();
  c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = w * lw; c.beginPath(); path(); c.stroke();
  c.globalAlpha = 0.7; c.strokeStyle = '#ffffff'; c.lineWidth = w * 0.3 * lw; c.beginPath(); path(); c.stroke();
  c.globalAlpha = 1;
};

/**
 * The painters. Each draws on a canvas already cleared and moved to its middle: (c, R, t, k, o), R the radius in
 * pixels, t seconds alive, k 0..1 of its time (0 while it is held). The plate fades it in and out.
 */
export const PAINTERS = {
  // a curse's circle: inscribed fast, a flare at about half a second, then held, turning
  glyph(c, R, t, k, o) {
    const on = Math.min(1, t / (o.write || 0.45)), fl = Math.max(0, 1 - Math.abs(t - (o.write || 0.45) - 0.1) / 0.22);
    drawGlyph(c, R, { on, a: 1, rot: t * (o.turn ?? 0.5), col: o.col, dk: o.dk, core: o.core, n: o.n || 7, seed: o.seed || 0, hot: Math.max(fl, o.hot || 0), sigil: o.sigil });
  },
  // where one of the dead's great blows will land (hostile, always): a dark wash, the fill sweeping out to the edge
  // as its time runs, the edge crawling. o.k: how far along (a number or a function of t); o.tiles: [{dx, dz}] for a
  // footprint of tiles, else a circle; o.span: tiles across the plate.
  telegraph(c, R, t, k, o) {
    const kk = typeof o.k === 'function' ? o.k(t) : o.k ?? (0.55 + 0.25 * Math.sin(t * 2.4));
    if (o.glyph) { drawGlyph(c, R, { on: Math.min(1, kk * 1.8), a: 1, rot: t * 0.8, col: HOSTILE, dk: HOSTILE_DEEP, ink: HOSTILE_DARK, core: HOSTILE_HOT, n: 5, seed: o.seed || 0, hot: K(kk, 0.82, 1), runeCol: HOSTILE_HOT }); edgeRing(c, R, kk, t); return; }
    if (!o.tiles) {
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.24 + 0.12 * kk; c.fillStyle = HOSTILE_DARK; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2 + 0.24 * kk; c.fillStyle = HOSTILE; c.beginPath(); c.arc(0, 0, R * easeOut(kk), 0, TAU); c.fill();
      c.strokeStyle = HOSTILE_HOT; c.lineWidth = R / 60; c.globalAlpha = 0.5 + 0.5 * kk; c.beginPath(); c.arc(0, 0, Math.max(1, R * easeOut(kk)), 0, TAU); c.stroke();
      c.globalAlpha = 1; edgeRing(c, R, kk, t); return;
    }
    const u = (R * 2) / (o.span || 5), lw = u / 50, edges = tileEdges(o.tiles);
    const far = Math.max(1, ...o.tiles.map((q) => Math.abs(q.dx) + Math.abs(q.dz))) + 0.5;
    c.globalCompositeOperation = 'source-over';
    for (const q of o.tiles) { c.globalAlpha = 0.3 + 0.12 * kk; c.fillStyle = HOSTILE_DARK; c.fillRect((q.dx - 0.5) * u, (q.dz - 0.5) * u, u, u); }
    c.globalCompositeOperation = 'lighter';
    // the fill runs out from the middle, tile by tile, to the edge right as it lands
    for (const q of o.tiles) {
      const d = (Math.abs(q.dx) + Math.abs(q.dz)) / far, f = K(easeOut(kk), d - 0.15, d + 0.2);
      if (f <= 0) continue;
      c.globalAlpha = (0.16 + 0.3 * kk) * f; c.fillStyle = HOSTILE; const s = u * (0.55 + 0.41 * f); c.fillRect(q.dx * u - s / 2, q.dz * u - s / 2, s, s);
      c.globalAlpha = 0.35 * f; c.strokeStyle = HOSTILE_HOT; c.lineWidth = 1.2 * lw; c.strokeRect(q.dx * u - s / 2, q.dz * u - s / 2, s, s);
    }
    const path = () => { for (const [x0, z0, x1, z1] of edges) { c.moveTo(x0 * u, z0 * u); c.lineTo(x1 * u, z1 * u); } };
    c.lineCap = 'round';
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = HOSTILE_DARK; c.lineWidth = 7 * lw; c.globalAlpha = 0.7; c.beginPath(); path(); c.stroke();
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = HOSTILE; c.lineWidth = 4.5 * lw; c.globalAlpha = 0.5 + 0.4 * kk; c.beginPath(); path(); c.stroke();
    c.strokeStyle = HOSTILE_HOT; c.lineWidth = 1.8 * lw; c.globalAlpha = 0.6 + 0.4 * kk; c.setLineDash([u * 0.3, u * 0.2]); c.lineDashOffset = -t * u * 1.2; c.beginPath(); path(); c.stroke(); c.setLineDash([]);
    c.globalAlpha = 1;
    // sparks running along the outline
    for (let i = 0; i < 4 && edges.length; i++) { const e = edges[Math.floor((t * (2.2 + i * 0.6) + i * edges.length / 4) % edges.length)], f = (t * (2.2 + i * 0.6) * 1) % 1; hot(c, (e[0] + (e[2] - e[0]) * f) * u, (e[1] + (e[3] - e[1]) * f) * u, (9 + 5 * kk) * lw, HOSTILE_HOT, 0.85); }
    if (kk > 0.88) { const f = K(kk, 0.88, 1); c.globalCompositeOperation = 'lighter'; for (const q of o.tiles) { c.globalAlpha = 0.45 * f; c.fillStyle = HOSTILE_HOT; c.fillRect((q.dx - 0.5) * u, (q.dz - 0.5) * u, u, u); } c.globalAlpha = 1; }
  },
  // the Paladin's: consecrated ground, a cross of four arms turning, ticks turning against it
  holySigil(c, R, t) {
    const rot = t * 0.5;
    c.globalCompositeOperation = 'lighter';
    sigilEnv(c, R * 1.05, ['#ffe68c', 0.42], ['#ffb432', 0.22], '#ff9600');
    lit(c, () => { c.arc(0, 0, R, 0, TAU); c.moveTo(R * 0.82, 0); c.arc(0, 0, R * 0.82, 0, TAU); }, 2.5, '#fff0b4', '#a8660c', R);
    lit(c, () => {
      for (let i = 0; i < 4; i++) {
        const a = rot + (i * TAU) / 4, cs = Math.cos(a), sn = Math.sin(a), mid = R * 0.55;
        c.moveTo(cs * R * 0.15, sn * R * 0.15); c.lineTo(cs * R * 0.78, sn * R * 0.78);
        c.moveTo(cs * mid + sn * R * 0.16, sn * mid - cs * R * 0.16); c.lineTo(cs * mid - sn * R * 0.16, sn * mid + cs * R * 0.16);
      }
    }, 3, '#ffffff', '#b07818', R);
    lit(c, () => { for (let i = 0; i < 16; i++) { const a = -rot * 0.7 + (i * TAU) / 16; c.moveTo(Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84); c.lineTo(Math.cos(a + 0.04) * R * 0.96, Math.sin(a + 0.04) * R * 0.96); } }, 1.8, '#ffd75a', '#8a5008', R);
    hot(c, 0, 0, R * 0.16, '#ffe48a', 0.7);
  },
  // the Carrion Witch's: a bubbling pool, a five-pointed star burning in it
  pentagram(c, R, t) {
    const rot = -t * 0.6;
    c.globalCompositeOperation = 'source-over';
    sigilEnv(c, R, ['#1e3c0a', 0.7], ['#0f1e05', 0.5], '#50a014');
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { const ph = (t * (0.5 + (i % 3) * 0.2) + i * 0.37) % 1, a = i * 2.4, d = R * (0.2 + 0.55 * ((i * 0.618) % 1)); c.strokeStyle = rgba('#b4f050', (1 - ph) * 0.8); c.lineWidth = R / 70; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, ph * R * 0.09 + 1, 0, TAU); c.stroke(); }
    lit(c, () => {
      c.arc(0, 0, R * 0.9, 0, TAU);
      for (let i = 0; i < 5; i++) { const a1 = rot + (i * 2 * TAU) / 5, a2 = rot + (((i + 1) % 5) * 2 * TAU) / 5; c.moveTo(Math.cos(a1) * R * 0.88, Math.sin(a1) * R * 0.88); c.lineTo(Math.cos(a2) * R * 0.88, Math.sin(a2) * R * 0.88); }
    }, 2.5, '#8cf028', '#2a6a08', R);
  },
  // the Monk's: a seven-pointed star in two rings, eight petals round it
  lotus(c, R, t) {
    const rot = t * 0.45;
    c.globalCompositeOperation = 'lighter';
    sigilEnv(c, R, ['#ffe16e', 0.46], ['#eb911e', 0.24], '#b45000');
    lit(c, () => {
      c.arc(0, 0, R * 0.92, 0, TAU); c.moveTo(R * 0.58, 0); c.arc(0, 0, R * 0.58, 0, TAU);
      for (let i = 0; i < 7; i++) { const a1 = rot + (i * 2 * TAU) / 7, a2 = rot + (((i + 1) % 7) * 2 * TAU) / 7; c.moveTo(Math.cos(a1) * R * 0.9, Math.sin(a1) * R * 0.9); c.lineTo(Math.cos(a2) * R * 0.9, Math.sin(a2) * R * 0.9); }
    }, 2.2, '#ffeb96', '#a05a0a', R);
    lit(c, () => { for (let i = 0; i < 8; i++) { const a = -rot * 0.8 + (i * TAU) / 8, cs = Math.cos(a), sn = Math.sin(a), px = -sn, py = cs; c.moveTo(cs * R * 0.1, sn * R * 0.1); c.quadraticCurveTo(cs * R * 0.34 + px * R * 0.16, sn * R * 0.34 + py * R * 0.16, cs * R * 0.56, sn * R * 0.56); c.quadraticCurveTo(cs * R * 0.34 - px * R * 0.16, sn * R * 0.34 - py * R * 0.16, cs * R * 0.1, sn * R * 0.1); } }, 1.6, '#fff4c8', '#a86a10', R);
  },
  // the Death Knight's: six arms of frost with barbs, growing out as it is laid
  glacier(c, R, t) {
    const gk = Math.min(1, t / 0.5);
    c.globalCompositeOperation = 'lighter';
    sigilEnv(c, R, ['#8cd2ff', 0.46], ['#286ec8', 0.26], '#0a2878');
    lit(c, () => {
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + t * 0.08, cs = Math.cos(a), sn = Math.sin(a), L = R * 0.9 * gk;
        c.moveTo(0, 0); c.lineTo(cs * L, sn * L);
        for (const [m, w] of [[0.5, 0.15], [0.72, 0.1], [0.3, 0.12]]) { if (gk < m) continue; c.moveTo(cs * R * m, sn * R * m); c.lineTo(cs * R * (m + 0.1) - sn * R * w, sn * R * (m + 0.1) + cs * R * w); c.moveTo(cs * R * m, sn * R * m); c.lineTo(cs * R * (m + 0.1) + sn * R * w, sn * R * (m + 0.1) - cs * R * w); }
      }
    }, 2.5, '#c8f0ff', '#1c4c9c', R);
    lit(c, () => { c.arc(0, 0, R * 0.96 * gk + 1, 0, TAU); }, 1.4, '#a8dcff', '#143c80', R);
  },
  // the Dragon Knight's: two rings and three long scales turning in fire
  hellfire(c, R, t) {
    c.globalCompositeOperation = 'lighter';
    sigilEnv(c, R, ['#ff5a1e', 0.5], ['#b4280a', 0.32], '#3c0a00');
    lit(c, () => { c.arc(0, 0, R * 0.9, 0, TAU); c.moveTo(R * 0.7, 0); c.arc(0, 0, R * 0.7, 0, TAU); }, 2.5, '#ffb432', '#8a2206', R);
    for (let i = 0; i < 3; i++) {
      c.save(); c.rotate((i * TAU) / 3 + t * 0.4);
      lit(c, () => { c.moveTo(0, R * 0.2); c.lineTo(R * 0.2, R * 0.7); c.lineTo(0, R * 0.9); c.lineTo(-R * 0.2, R * 0.7); c.closePath(); }, 2.2, '#ffd27a', '#9a2c08', R);
      c.restore();
    }
    lit(c, () => { for (let i = 0; i < 12; i++) { const a = -t * 0.5 + (i * TAU) / 12; c.moveTo(Math.cos(a) * R * 0.73, Math.sin(a) * R * 0.73); c.lineTo(Math.cos(a) * R * 0.87, Math.sin(a) * R * 0.87); } }, 1.4, '#ff8a2a', '#6a1804', R);
  },
  // the Dragoon's: where the dive comes down, four blades of sky closing on the middle
  skydive(c, R, t) {
    const rot = t * 0.9, close = 0.85 + 0.15 * Math.cos(t * 5);
    c.globalCompositeOperation = 'lighter';
    sigilEnv(c, R * 1.1, ['#64aaff', 0.42], ['#2864f0', 0.24], '#143cc8');
    lit(c, () => { c.arc(0, 0, R, 0, TAU); }, 2.5, '#b4dcff', '#1a3c9c', R);
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(rot + (i * TAU) / 4);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba('#78beff', 0.28); c.beginPath(); c.moveTo(0, R * 0.2 * close); c.lineTo(R * 0.25, R * 0.7 * close); c.lineTo(0, R * 0.95 * close); c.lineTo(-R * 0.25, R * 0.7 * close); c.closePath(); c.fill();
      lit(c, () => { c.moveTo(0, R * 0.2 * close); c.lineTo(R * 0.25, R * 0.7 * close); c.lineTo(0, R * 0.95 * close); c.lineTo(-R * 0.25, R * 0.7 * close); c.closePath(); }, 2, '#d0e8ff', '#2050b0', R);
      c.restore();
    }
    lit(c, () => { c.moveTo(-R * 0.12, 0); c.lineTo(R * 0.12, 0); c.moveTo(0, -R * 0.12); c.lineTo(0, R * 0.12); }, 2, '#ffffff', '#2050b0', R);
  },
};
export const PAINTER_NAMES = Object.keys(PAINTERS);

/** The plates the painters draw on. show() gives back a handle: { end(fade), o (its options, live), dead }. */
// a soft round light, white in the middle and nothing at the edge (tinted per sigil)
let FALL = null;
function falloff() {
  if (FALL) return FALL;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.45, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  FALL = new THREE.CanvasTexture(cv); FALL.colorSpace = THREE.SRGBColorSpace;
  return FALL;
}
export class Floor {
  constructor(group, n = 4, size = 512) {
    this.size = size;
    this.slots = Array.from({ length: n }, () => {
      const cv = document.createElement('canvas'); cv.width = cv.height = size;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.premultiplyAlpha = true; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat);
      mesh.visible = false; mesh.renderOrder = 5; group.add(mesh);
      // not flat neon: a soft light pooled under the lines, and the lines again a little above the floor, fainter and
      // a touch smaller, as if the sigil stood up off the stone
      const under = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ map: falloff(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      under.visible = false; under.renderOrder = 4; group.add(under);
      const lift = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      lift.visible = false; lift.renderOrder = 6; group.add(lift);
      return { cv, ctx: cv.getContext('2d'), tex, mat, mesh, under, lift, live: null, acc: 1 };
    });
  }
  // name: a PAINTERS key; at: the ground under its middle; radius: tiles; dur: seconds (Infinity: until end()).
  show(name, at, radius, dur = 2, o = {}) {
    if (!PAINTERS[name]) return null;
    let s = this.slots.find((q) => !q.live);
    if (!s) { s = this.slots.reduce((a, b) => (a.live.born <= b.live.born ? a : b)); s.live.dead = true; }   // the oldest gives way
    const h = { name, t: 0, dur, o, born: performance.now(), dead: false, out: -1, outDur: 0.35, end(fade = 0.35) { if (this.out < 0) { this.out = 0; this.outDur = fade; } } };
    s.live = h; s.acc = 1;
    s.mesh.position.set(at.x, at.y + 0.05, at.z); s.mesh.scale.set(radius * 2.5, 1, radius * 2.5); s.mesh.visible = true; s.mat.opacity = 0;
    const flat = name === 'telegraph';           // (a warning stays on the ground: it is a warning, not a light)
    s.under.visible = s.lift.visible = !flat; s.under.material.opacity = s.lift.material.opacity = 0;
    s.under.material.color.set(o.col || (name === 'hellfire' ? '#ff8a2a' : name === 'glacier' ? '#8ad8ff' : '#ffe48a'));
    s.under.position.copy(s.mesh.position); s.under.position.y -= 0.01; s.under.scale.set(radius * 2.9, 1, radius * 2.9);
    s.lift.position.copy(s.mesh.position); s.lift.position.y += 0.22; s.lift.scale.set(radius * 2.3, 1, radius * 2.3);
    return h;
  }
  update(dt) {
    for (const s of this.slots) {
      const h = s.live; if (!h) continue;
      h.t += dt;
      const hold = !isFinite(h.dur), k = hold ? 0 : Math.min(1, h.t / h.dur);
      let env = Math.min(1, h.t / 0.18) * (hold ? 1 : Math.min(1, (1 - k) / 0.25));
      if (h.out >= 0) { h.out += dt; env *= Math.max(0, 1 - h.out / h.outDur); }
      if (h.dead || k >= 1 || (h.out >= 0 && h.out >= h.outDur)) { h.dead = true; s.live = null; s.mesh.visible = s.under.visible = s.lift.visible = false; continue; }
      s.mat.opacity = env * (h.o.alpha ?? 1);
      s.under.material.opacity = env * (h.o.alpha ?? 1) * (0.42 + 0.08 * Math.sin(h.t * 3));
      s.lift.material.opacity = env * (h.o.alpha ?? 1) * 0.3;
      if (h.o.follow) { const p = h.o.follow.position || h.o.follow; s.mesh.position.set(p.x, p.y + 0.05, p.z); s.under.position.set(p.x, p.y + 0.04, p.z); s.lift.position.set(p.x, p.y + 0.27, p.z); }
      s.acc += dt;
      if (s.acc < 1 / 30) continue;      // thirty redraws a second is plenty for something that turns slowly
      s.acc = 0;
      const c = s.ctx, S = this.size;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, S, S);
      c.translate(S / 2, S / 2);
      PAINTERS[h.name](c, S * 0.4, h.t, k, h.o);
      s.tex.needsUpdate = true;
    }
  }
  clear() { for (const s of this.slots) { if (s.live) s.live.dead = true; s.live = null; s.mesh.visible = s.under.visible = s.lift.visible = false; } }
}
