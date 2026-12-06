// The named places, the boss arenas and the landmarks along a zone's roads, built from the prop kit. A generator
// lays a place out (where it stands, how high, which way it is reached from) and hands it here; what stands there is
// chosen by the place's own id, so no two camps, ruins or arenas in the world are alike.
//
//   placeSet(c, poi, P, o)      a zone's named place (zones.js pois): c the generator's grid, P {x, z} its middle,
//                               o { hh: ground height (half-steps), room: free radius, face: [dx, dz] toward its way in }.
//                               Returns { x, z, door } (door: where a path should arrive) or null if it has no set.
//   placeArena(c, A, o)         the boss's ground at A, o { hh, r, room (a hall's rect), face }: sets c.arena. true/false.
//   placeLandmark(c, P, o)      something to see by the road (a ruined farm, a cairn field, a gallows hill) at P.
import { T, STEP } from './map.js';

export function placeSet(c, poi, P, o = {}) { void c; void poi; void P; void o; void T; void STEP; return null; }
export function placeArena(c, A, o = {}) { void c; void A; void o; return false; }
export function placeLandmark(c, P, o = {}) { void c; void P; void o; return false; }
