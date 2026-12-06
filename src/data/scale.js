// How everything grows with level, in one place, so heroes, the dead and what they wear stay in step from 1 to 200.
// tools/pace.mjs prints what these come to: kills a level, days to 150, and how an on-level fight goes.
export const MAX_LEVEL = 200;

/** What a level is worth against level 1: life, attack, armour and gear all go by it. 1 at level 1, about 60 at 200. */
export const growth = (L) => { const n = Math.max(0, L - 1); return 1 + 0.12 * n + 0.0009 * n * n; };

// The dead's life grows by about what a tended tree and kept-up kit add to a hero's, so that an even fight takes the
// party eight to twelve blows a kill from level 50 on (never more than about five times the level's worth); their harm
// grows about as a bare hero's life does, so that a hero takes three or four of their blows, not one. What makes a late
// fight hard is not their numbers but their elites, their packs, their skills and their lords' kits. Tuned with
// tools/pace.mjs --match: a party kept in order ends an even fight with about three fifths of its life, and one left to
// itself loses from about level 20.
// FOE: [level, how many times over] for life and armour, and for harm, drawn straight between the marks.
export const FOE = {
  hp: [[1, 3.4], [5, 3.5], [12, 4.4], [30, 4.9], [50, 5.1], [80, 5.1], [120, 5.2], [160, 5.0], [200, 5.0]],
  atk: [[1, 3.0], [5, 2.9], [12, 2.7], [30, 2.8], [50, 2.15], [80, 2.3], [120, 2.45], [160, 2.25], [200, 2.2]],
};
const ramp = (pts, L) => {
  if (L <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (L <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * (L - a) / (b - a); }
  return pts[pts.length - 1][1];
};
export const foeLife = (L) => growth(L) * ramp(FOE.hp, L);
export const foeHarm = (L) => growth(L) * ramp(FOE.atk, L);
export const foeGrowth = foeLife;
/** A kind's Speed at level L: three tenths again by level 90 and six by 200, as a tended party's grows (the tree's
 *  and the kit's Speed), so the dead still get about six turns to a hero's seven. Quick kinds stay quicker than slow
 *  ones, by about half what their weights say, so that one land's packs do not take twice another's turns. */
export const foeSpeed = (base, L) => Math.round((3.2 + 0.58 * base) * (1 + 0.3 * Math.min(1, (L - 1) / 89) + 0.3 * Math.max(0, Math.min(1, (L - 90) / 110))));

/** Experience for putting down one of the dead of level L (before its kind's weight). */
export const killXp = (L) => Math.round(10 + 6 * L + 0.04 * L * L);
/** About how many on-level fights a level takes: one at first, some forty by 100, then half as many again by the story's
 *  end at 150 and twice from 175 on, in the Long Dark, whose floors are new each time (the zones before it come back
 *  after a rest, re-rolled, but a zone walked a dozen times over is a treadmill). At the rate tools/pace.mjs measured
 *  the story's end is about two days of auto-play at 1x and 200 about five. */
export const fightsFor = (L) => (1 + 0.021 * L ** 1.6) * (1 + 0.5 * Math.max(0, Math.min(1, (L - 100) / 50)) + 0.5 * Math.max(0, Math.min(1, (L - 150) / 25)));
/** How many of the dead an on-level fight is taken to hold (the first packs are twos and threes). */
export const packAt = (L) => Math.min(4.2, 1.8 + 0.2 * L);
export const xpNeed = (L) => Math.round(killXp(L) * packAt(L) * fightsFor(L));
/** What a kill is worth to a hero some levels above or below it: little for the long dead, more for a reach. */
export const gapXp = (foeLvl, heroLvl) => { const d = foeLvl - heroLvl; return d >= -4 ? Math.min(1.5, 1 + 0.08 * Math.max(0, d)) : Math.max(0.1, 1 + 0.1 * (d + 4)); };

/** The settings' difficulty: what it does to the dead, and what they pay for it. */
export const DIFFS = [
  { id: 'gentle', name: 'Gentle', hp: 0.8, atk: 0.8, xp: 0.9, desc: 'The dead have a fifth less life and hit a fifth softer. A tenth less experience.' },
  { id: 'fair', name: 'Fair', hp: 1, atk: 1, xp: 1, desc: 'As it was meant.' },
  { id: 'hard', name: 'Hard', hp: 1.25, atk: 1.15, xp: 1.15, desc: 'A quarter more life on the dead, harder blows, more elites. More experience and better finds.' },
  { id: 'grim', name: 'Grim', hp: 1.55, atk: 1.3, xp: 1.3, desc: 'For a party kept in perfect order. Half as much life again on the dead, and they hit to match.' },
];
export const diffOf = (st) => DIFFS.find((d) => d.id === st?.opts?.diff) || DIFFS[1];
