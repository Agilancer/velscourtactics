// A sign for each status (classes.js STATUS), small enough to sit under a unit's bar: a 12 px SVG in the status's
// colour, ringed red for what hurts and gold for what helps, with the turns it has left. Shapes only, no letters.
import { STATUS } from '../data/classes.js';

const P = {
  flame: 'M6 .8c.6 2.2 3.6 3.6 3.6 6.6A3.6 3.6 0 0 1 6 11.2a3.6 3.6 0 0 1-3.6-3.8c0-1.6 1-2.6 1.6-3.4.2 1 .7 1.6 1.4 1.9C5 4.6 5.2 2.6 6 .8z',
  drop: 'M6 1c1.8 2.8 3.6 4.8 3.6 6.8A3.6 3.6 0 0 1 6 11.4a3.6 3.6 0 0 1-3.6-3.6C2.4 5.8 4.2 3.8 6 1z',
  bubbles: 'M4.2 8.4a2.4 2.4 0 1 0 0 .01zM8.6 4.6a1.8 1.8 0 1 0 0 .01zM8.4 9.4a1.2 1.2 0 1 0 0 .01zM4.6 2.8a1.2 1.2 0 1 0 0 .01z',
  star4: 'M6 .6l1.4 4 4 1.4-4 1.4L6 11.4 4.6 7.4.6 6l4-1.4z',
  snail: 'M1 9.6h10v1.2H1zM5.4 3a3 3 0 1 1-.01 0zM5.4 4.6a1.4 1.4 0 1 0 .01 0zM8.4 6.8l2.2-3 .8.5-2 2.7z',
  roots: 'M5.4 1h1.2v4.2l2.6-2 .7.9-3.3 2.6v1.6l3-1.4.5 1-3.5 1.7V11H5.4V9.6L2 8l.5-1 2.9 1.4V6.7L2.1 4.1l.7-.9 2.6 2z',
  down: 'M4.6 1h2.8v5.2h2.4L6 11 2.2 6.2h2.4z',
  up: 'M4.6 11h2.8V5.8h2.4L6 1 2.2 5.8h2.4z',
  skull: 'M6 1a4.4 4.4 0 0 0-4.4 4.4c0 1.6.8 2.6 1.6 3.2V11h5.6V8.6c.8-.6 1.6-1.6 1.6-3.2A4.4 4.4 0 0 0 6 1zM4.2 4.6a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2zm3.6 0a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2zM5.4 8h1.2v1.6H5.4z',
  wing: 'M1 7.6C3 3 6.6 1.4 11 1c-.6 1.4-1.6 2.2-2.8 2.6 1 .2 1.8 0 2.4-.4-.6 1.6-1.8 2.6-3.2 3 .8.2 1.6.1 2.2-.2-1 1.8-3 2.8-5.2 2.8L2 11z',
  shield: 'M6 .8l4.6 1.8v3.2c0 2.8-2 4.6-4.6 5.6-2.6-1-4.6-2.8-4.6-5.6V2.6z',
  sword: 'M9.8 1.2H11v1.2L5.2 8.2l1 1-1 1-1-1-1.6 1.6-.9-.9 1.6-1.6-1-1 1-1 1 1z',
  plus: 'M4.6 1h2.8v3.6H11v2.8H7.4V11H4.6V7.4H1V4.6h3.6z',
  hourglass: 'M2.4 1h7.2v1.2c0 1.8-1.4 3-2.6 3.8 1.2.8 2.6 2 2.6 3.8V11H2.4V9.8c0-1.8 1.4-3 2.6-3.8-1.2-.8-2.6-2-2.6-3.8zm1.4 1.2c.2 1.2 1.2 2 2.2 2.6 1-.6 2-1.4 2.2-2.6zM6 7.4c-1 .6-2 1.4-2.2 2.4h4.4C8 8.8 7 8 6 7.4z',
  bomb: 'M5.2 3.4a4 4 0 1 0 .01 0zM7.4 3.6l1.6-1.6.8.8-1.6 1.6zM9.6 1a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8z',
  hexshield: 'M6 .6l4.8 2.7v5.4L6 11.4 1.2 8.7V3.3zM6 2.4L2.8 4.2v3.6L6 9.6l3.2-1.8V4.2z',
  crossed: 'M1.6 1l4.4 4.2L10.4 1l.9.9-4.3 4.3 1.5 1.5 1-1 .8.8-1 1 1.5 1.6-.9.9L8.4 9.5l-1 1-.8-.8 1-1L6 7.2 4.5 8.7l1 1-.8.8-1-1L2.2 11l-.9-.9 1.5-1.5-1-1 .8-.8 1 1L5.1 6.2.7 1.9z',
  eye: 'M6 2.6c2.8 0 4.6 2 5.4 3.4-.8 1.4-2.6 3.4-5.4 3.4S1.4 7.4.6 6C1.4 4.6 3.2 2.6 6 2.6zm0 1.4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  claws: 'M2.2 10.6L6.4 1.4l1 .5-4.2 9.2zM5 11l3.8-8.4 1 .4L6 11.4zM7.8 11.2l2.6-5.8 1 .4-2.6 5.8z',
  flake: 'M5.4.8h1.2v2.1l1.5-1 .6 1-2.1 1.4v1.4l1.2-.7V2.8l1.1.1v1.8l1.8-1 .6 1-1.8 1L9.5 6.3l-.1 1.1L7.6 6.5l-1.2.7 1.2.7 1.8-1 .6 1-1.8 1V11H7.1V9.4L6.6 9v2.2H5.4V9L4.9 9.4V11H3.8V8.9l-1.8-1 .6-1 1.8 1 1.2-.7-1.2-.7-1.8 1-.6-1L3.8 6 2 5 2.6 4l1.8 1V3.4L3.3 2.7l.6-1L5.4 2.9z',
  bolt: 'M7.2.6L2.4 7h3l-1 4.4L9.6 4.8h-3.1z',
  crystal: 'M6 .6l3.4 3v4.8L6 11.4 2.6 8.4V3.6zM6 2.2v7.6l2-1.8V4z',
  ghost: 'M6 1a4 4 0 0 0-4 4v6l1.4-1.2L4.7 11 6 9.8 7.3 11l1.3-1.2L10 11V5a4 4 0 0 0-4-4zM4.4 4.4a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zm3.2 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8z',
  hush: 'M1.4 4.4h2.4L7 1.6v8.8L3.8 7.6H1.4zM8.2 3.6l2.8 4.6-.9.6-2.8-4.6z',
  blind: 'M6 2.6c2.8 0 4.6 2 5.4 3.4-.8 1.4-2.6 3.4-5.4 3.4S1.4 7.4.6 6C1.4 4.6 3.2 2.6 6 2.6zM1.4 1.4l9.2 9.2-.8.8L.6 2.2z',
  target: 'M6 .8a5.2 5.2 0 1 1 0 10.4A5.2 5.2 0 0 1 6 .8zm0 1.4a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6zm0 2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z',
  round: 'M6 1a5 5 0 1 1 0 10A5 5 0 0 1 6 1zm0 2.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z',
  thorns: 'M6 .4l1 2.4 2.4-1-.9 2.5 2.5 1L8.6 6.4 11 7.6l-2.5.8.9 2.4-2.4-.9-1 2.5-1-2.5-2.4.9.9-2.4L1 7.6l2.4-1.2L1 5.3l2.5-.9-.9-2.5 2.4 1z',
  horns: 'M1 1.4c.4 2 1.4 3 2.6 3.4L4.2 6a2 2 0 0 0 3.6 0l.6-1.2C9.6 4.4 10.6 3.4 11 1.4 9.8 2.8 8.6 3.2 7.6 3.2H4.4c-1 0-2.2-.4-3.4-1.8zM4 7.4h4l-.6 3.6H4.6z',
  moon: 'M7.6 1A5 5 0 1 0 11 8.6 4 4 0 0 1 7.6 1z',
  heart: 'M6 10.8L1.6 6.4A2.6 2.6 0 0 1 6 2.8a2.6 2.6 0 0 1 4.4 3.6z',
  lock: 'M3.4 5.2V3.8a2.6 2.6 0 0 1 5.2 0v1.4h1v6H2.4v-6zm1.2 0h2.8V3.8a1.4 1.4 0 0 0-2.8 0zM5.4 7.2v2h1.2v-2z',
  halo: 'M6 1c2.8 0 5 1 5 2.2S8.8 5.4 6 5.4 1 4.4 1 3.2 3.2 1 6 1zm0 1.1c-2 0-3.6.5-3.6 1.1S4 4.3 6 4.3s3.6-.5 3.6-1.1S8 2.1 6 2.1zM3.6 6.4h4.8L9.4 11H2.6z',
  court: 'M1.2 4.4L3.2 6 6 1.6 8.8 6l2-1.6-.8 6H2z',
};
const SIGN = {
  poison: 'bubbles', burn: 'flame', bleed: 'drop', stun: 'star4', slow: 'snail', root: 'roots', weaken: 'down', curse: 'skull', haste: 'wing', guard: 'shield',
  might: 'up', regen: 'plus', doom: 'hourglass', bomb: 'bomb', ward: 'hexshield', counter: 'crossed', taunt: 'eye', wyrm: 'claws', rime: 'flake', shock: 'bolt',
  freeze: 'crystal', fear: 'ghost', silence: 'hush', blind: 'blind', mark: 'target', shield: 'round', thorns: 'thorns', berserk: 'horns', stealth: 'moon',
  charm: 'heart', stasis: 'lock', undying: 'halo',
};
/** The SVG for a status (id) in its colour. */
export const statusSvg = (id, color) => `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${P[SIGN[id]] || P.round}" fill="${color || STATUS[id]?.color || '#ccc'}"/></svg>`;
/** One pip: the sign, the turns left, ringed for bad or good. */
export function pip(id, turns, extra = '') {
  const S = STATUS[id] || {};
  return `<i class="pip ${S.bad ? 'bad' : 'good'}${extra}" title="${S.name || id}">${statusSvg(id)}${turns != null && turns < 50 ? `<b>${turns}</b>` : ''}</i>`;
}
/** The row under a unit's bar: up to four, then "+n". A lord warded by its court shows that first. */
export function pipRow(u, max = 4) {
  const list = [...u.st].sort((a, b) => (STATUS[b.id]?.bad ? 1 : 0) - (STATUS[a.id]?.bad ? 1 : 0) || a.turns - b.turns);
  const out = [];
  if (u.bulwark) out.push(`<i class="pip good court" title="Warded by its court"><svg viewBox="0 0 12 12"><path d="${P.court}" fill="#d8c8ff"/></svg></i>`);
  for (const s of list.slice(0, Math.max(0, max - out.length))) out.push(pip(s.id, s.turns));
  const more = list.length - Math.max(0, max - (u.bulwark ? 1 : 0));
  if (more > 0) out.push(`<i class="pip more">+${more}</i>`);
  return out.join('');
}
