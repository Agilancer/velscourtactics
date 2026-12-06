// Shapes of light: fire, lightning, runes, rings and warnings worked out per pixel on a card, the way Bellmourn draws
// its spells (bm/src/gfx/spellfx.js, brought from WGSL), with Hollowbound's best kinds beside them (its fxshader.js:
// the explosion that ages, the six-armed frost, the standing wall of fire, the tongue, the engraved sigil).
//
// One instanced quad layer holds every shape alive this frame: sixteen floats an instance, four vec4s:
//   p  where it is, and its size            a  an axis (or a facing), and a length
//   m  shape, school, seed, age             x  alpha, how the card lies (LAY), a second number of its own, an extra
// (Bellmourn's x.y and x.z are a light and its reach; here FX.light does that on the CPU, so the card's lie and a
// second parameter ride in their place.) Two materials draw the one buffer: cards laid on the ground (tested against
// the world's depth, so whoever stands there stands on them) and cards in the air (ribbons along an axis, upright
// cards, billboards, walls), drawn over everything as the rest of the fight's show is.
//
// Bellmourn is HDR with bloom; this game has neither, so the heat is turned down and each pixel is brought under 1 by
// 1 - exp(-c) on its brightest channel (its colour kept), then let go toward white only where it is hottest.
import * as THREE from 'three';

export const SHAPE = {
  orb: 0, beam: 1, bolt: 2, ring: 3, disc: 4, flame: 5, puff: 6, flare: 7, trail: 8, rune: 9, column: 10, vortex: 11, shock: 12,
  dome: 13, mark: 14, glyph: 15, halo: 16, blast: 17, frost: 18, wall: 19, tongue: 20, sigil: 21, crack: 22, pool: 23, ray: 24, smear: 25,
};
// how a card lies: turned to the eye, a ribbon along its axis, flat on the ground, upright (turned to the eye about
// the upright), a card facing along its axis, a wall along its axis
export const LAY = { bill: 0, ribbon: 1, ground: 2, up: 3, card: 4, wall: 5 };
const LAY_OF = {
  orb: 0, beam: 1, bolt: 1, ring: 2, disc: 2, flame: 3, puff: 0, flare: 0, trail: 1, rune: 2, column: 3, vortex: 2, shock: 2,
  dome: 0, mark: 2, glyph: 0, halo: 0, blast: 0, frost: 2, wall: 5, tongue: 3, sigil: 2, crack: 2, pool: 2, ray: 1, smear: 0,
};
// the signs a glyph can be (its extra)
export const GLYPH = { quaver: 0, quavers: 1, crotchet: 2, sound: 3, star4: 4, crescent: 5, drop: 6, cross: 7, rang: 8, hammer: 9, star6: 10, spark: 11, wings: 12, shield: 13, skull: 14, eye: 15, feather: 16 };
// the shapes a warning on the ground can be (bm/src/core/perils.js)
export const MARK = { circle: 0, ring: 1, cone: 2, line: 3, cross: 4 };

// The schools, in the order the shader's colour table has them. `hostile` is the red-orange of the dead's own
// warnings and nothing else (Velscour's rule: a hero's spell never wears it); `bone` and `ash` are for what's left.
export const SCHOOLS = ['fire', 'cold', 'storm', 'holy', 'light', 'shadow', 'poison', 'acid', 'arcane', 'blood', 'earth', 'wind', 'sound', 'phys', 'hostile', 'bone', 'ash', 'gold'];
// four tones each, white-hot first, down to the deep shade the edges fall off through (sRGB; made linear below)
const RAMP = {
  fire: [0xfff1c0, 0xff8a2a, 0xd8341a, 0x3a0c04], cold: [0xf2fcff, 0x8ad8ff, 0x3a7ae0, 0x0a2050], storm: [0xffffff, 0xbcdcff, 0x7a6aff, 0x18104a],
  holy: [0xfffbe8, 0xffe48a, 0xffaa3a, 0x4a2a06], light: [0xeafff6, 0x8affd8, 0x2ac8a0, 0x063a2c], shadow: [0xecd0ff, 0xa060ff, 0x5a20b0, 0x12042e],
  poison: [0xeaffa0, 0xa8d84a, 0x4a8a1a, 0x0c2404], acid: [0xf6ffb0, 0xb4f040, 0x3aa020, 0x0a2c06], arcane: [0xeaf4ff, 0x7ab8ff, 0x8a5aff, 0x180c4a],
  blood: [0xffd0d0, 0xff4a4a, 0xa01020, 0x2a0206], earth: [0xffe8c0, 0xc8a070, 0x7a5a3a, 0x20160c], wind: [0xf0fffa, 0xa0f0dc, 0x4ac8a8, 0x08342a],
  sound: [0xfff0f6, 0xff9ab8, 0xff5a8a, 0x40081c], phys: [0xffffff, 0xffe2a0, 0xc89a5a, 0x2a1c0a], hostile: [0xffd0a0, 0xff5418, 0xb01c06, 0x2a0602],
  bone: [0xffffee, 0xc8e8a8, 0x58a070, 0x0a2014], ash: [0xd8d0c8, 0x807870, 0x3a3430, 0x0c0a08], gold: [0xfffff0, 0xffd860, 0xe08a18, 0x3a1c02],
};
const EL = Object.fromEntries(SCHOOLS.map((s, i) => [s, i]));
export const schoolIndex = (el) => EL[el] ?? EL.phys;

const VERT = /* glsl */`
attribute vec4 iP, iA, iM, iX;
uniform vec3 uRight, uUp, uView, uSide;
uniform vec3 uRamp[${SCHOOLS.length * 4}];
uniform float uGround;
varying vec2 vUv;
varying vec4 vP, vA, vM, vX;
varying vec3 vC0, vC1, vC2, vC3;
void main() {
  vec2 q = position.xy;
  float lay = floor(iX.y + 0.5);
  if ((lay == 2.0) != (uGround > 0.5) || iX.x == 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  int e = int(iM.y + 0.5) * 4;
  vC0 = uRamp[e]; vC1 = uRamp[e + 1]; vC2 = uRamp[e + 2]; vC3 = uRamp[e + 3];
  vP = iP; vA = iA; vM = iM; vX = iX;
  float size = iP.w;
  int shape = int(iM.x + 0.5);
  vec3 W; vec2 uv = q;
  if (lay == 1.0) {
    // a ribbon along its length, turned to face the eye; a beam widens to its extra
    float s = (q.y + 1.0) * 0.5;
    vec3 P = iP.xyz + iA.xyz * iA.w * s;
    vec3 c = cross(iA.xyz, uView);
    vec3 side = dot(c, c) < 1e-5 ? uSide : normalize(c);
    float w = size, room = 1.0;
    if (shape == 1) { w = mix(size, iX.w > 0.0 ? iX.w : size, s); room = 1.5; }
    W = P + side * q.x * w * room;
    uv = vec2(q.x * room, s);
  } else if (lay == 2.0) {
    W = iP.xyz + vec3(q.x, 0.0, q.y) * size * 1.35;
    uv = q * 1.35;
  } else if (lay == 3.0) {
    // standing up, turned to you about the upright; larger than the fire on it, which never reaches the card's edge
    vec2 al = vec2(q.x * 1.4, (q.y + 1.0) * 0.5 * 1.4);
    W = iP.xyz + uSide * al.x * iA.w + vec3(0.0, al.y * size, 0.0);
    uv = vec2(al.x, al.y * 2.0 - 1.0);
  } else if (lay == 4.0) {
    vec3 n = normalize(iA.xyz);
    vec3 other = abs(n.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    vec3 t1 = normalize(cross(other, n)); vec3 t2 = cross(n, t1);
    W = iP.xyz + (t1 * q.x + t2 * q.y) * size;
  } else if (lay == 5.0) {
    vec3 ax = normalize(iA.xyz);
    W = iP.xyz + ax * q.x * iA.w * 0.5 + vec3(0.0, (q.y + 1.0) * 0.5 * size, 0.0);
    uv = vec2(q.x * 0.5 + 0.5, (q.y + 1.0) * 0.5);
  } else {
    W = iP.xyz + (uRight * q.x + uUp * q.y) * size;
  }
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.0);
}`;

const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uNoise;
uniform float uT;
varying vec2 vUv;
varying vec4 vP, vA, vM, vX;
varying vec3 vC0, vC1, vC2, vC3;
#define HOT 2.4
#define BEAM_ROOM 1.5
#define FLAME_ROOM 1.4
#define TAU 6.2831853

vec3 ramp(float t) {
  float s = clamp(t, 0.0, 1.0) * 2.999;
  float f = fract(s);
  if (s < 1.0) return mix(vC3, vC2, f);
  if (s < 2.0) return mix(vC2, vC1, f);
  return mix(vC1, vC0, f);
}
float n1(vec2 p) { return texture2D(uNoise, p).r; }
float fbm(vec2 p) {
  return texture2D(uNoise, p).r * 0.5 + texture2D(uNoise, p * 2.03 + vec2(0.37, 0.11)).g * 0.27
    + texture2D(uNoise, p * 4.07 + vec2(0.71, 0.53)).b * 0.15 + texture2D(uNoise, p * 8.13 + vec2(0.13, 0.91)).a * 0.08;
}
// noise with its contrast brought back up: the sums above bunch round the middle
float cn(float v) { return clamp((v - 0.5) * 2.1 + 0.5, 0.0, 1.0); }
float fh(vec2 p) { vec2 q = fract(p * vec2(0.1031, 0.11369)); q += dot(q, q.yx + 19.19); return fract((q.x + q.y) * q.x * 37.13); }
// Hollowbound's noises, read off the same picture (its lowest octave one cell a unit)
float ffbm(vec2 p) { return texture2D(uNoise, p * 0.25).r; }
float ffbm2(vec2 p) { return texture2D(uNoise, p * 0.25 + vec2(0.31, 0.67)).g; }
float fnz(vec2 p) { return texture2D(uNoise, p * 0.125 + vec2(0.57, 0.19)).b; }
float line(float v, float at, float w) { float d = (v - at) / w; return exp(-d * d); }
float fline(float d, float w) { return 1.0 - smoothstep(w * 0.45, w, d); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a; vec2 ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float ink(float d, float w) { return smoothstep(w, w * 0.45, d); }
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
// what a flame is at a given heat
vec3 fheat(float h) { return ramp(h) * (0.3 + h * h * HOT * 0.9); }

vec4 orb(vec2 uv, float seed, float T) {
  float r = length(uv);
  if (r >= 1.0) return vec4(0.0);
  // noise on the face of a ball, boiling
  vec2 sp = uv / (1.0 + sqrt(max(1.0 - r * r, 0.0)));
  vec2 flow = vec2(T * 0.11, -T * 0.19);
  float w = cn(fbm(sp * 0.22 + flow * 0.6 + seed));
  float n = cn(fbm(sp * 0.42 + w * 0.2 - flow));
  float body = smoothstep(0.74, 0.14, r + (n - 0.5) * 0.62);
  float halo = pow(1.0 - r, 2.4);
  float heat = clamp(body * (0.42 + n * 0.8) + pow(1.0 - r, 5.0) * 0.5, 0.0, 1.0);
  return vec4(ramp(heat) * (0.2 + heat * heat * HOT * 1.4) * body * smoothstep(1.0, 0.72, r) + ramp(0.5) * halo * 0.8, 0.0);
}

// a thread of light between two things (a tether, a leap, a lash): soft, and round at both ends
vec4 thread(vec2 uv, float L, float near, float far, float seed, float T) {
  float d = abs(uv.x);
  float s = uv.y * L;
  float n = cn(fbm(vec2(s * 0.045 - T * 0.85 + seed, uv.x * 0.1 + seed)));
  float m = cn(fbm(vec2(s * 0.12 - T * 1.7, uv.x * 0.2 - seed)));
  float edge = d + (n - 0.5) * 0.78;
  float body = smoothstep(0.95, 0.12, edge) * smoothstep(BEAM_ROOM, 0.92, d);
  float core = exp(-d * d * 7.0);
  float heat = clamp(core * (0.5 + m * 0.65) + body * 0.22, 0.0, 1.0);
  float toEnd = (1.0 - uv.y) * L / max(mix(near, far, uv.y), 0.001) + (n - 0.5) * 0.9;
  float fromStart = uv.y * L / max(near, 0.001);
  float ends = smoothstep(0.0, 1.0, fromStart * 1.6 - d * d) * smoothstep(0.0, 1.3, toEnd - d * d * 0.8);
  return vec4(ramp(heat) * (0.3 + heat * heat * HOT * 1.3) * body * ends, 0.0);
}

// A beam that's held (style: 1 fire, 2 frost, 3 force; 0 is the thread above): a hot wire down the middle, a sheath
// of the school's colour running away from the hands, and two strands wound round it.
vec4 beam(vec2 uv, float L, float near, float far, float seed, float T, float style) {
  if (style < 0.5) return thread(uv, L, near, far, seed, T);
  bool fire = style < 1.5;
  bool frost = style > 1.5 && style < 2.5;
  float d = abs(uv.x);
  float s = uv.y * L;
  float wide = max(mix(near, far, uv.y), 0.001);
  float flow = cn(fbm(vec2(s * 0.028 - T * 2.1 + seed, uv.x * 0.14 + seed)));
  float grain = cn(fbm(vec2(s * 0.085 - T * 3.6 - seed, uv.x * 0.42 + seed * 2.0)));
  float rag = fire ? 0.62 : 0.22;
  float edge = d + (flow - 0.5) * rag;
  float sheath = smoothstep(1.0, fire ? 0.2 : 0.55, edge) * smoothstep(BEAM_ROOM, 0.96, d);
  float ph = s / (max((near + far) * 0.5, 0.01) * (fire ? 5.0 : 7.0)) * TAU - T * (fire ? 17.0 : 13.0) + seed * 40.0;
  float amp = 0.3 + (grain - 0.5) * (fire ? 0.2 : 0.06);
  float thin = frost ? 90.0 : 34.0;
  float x1 = uv.x - sin(ph) * amp;
  float x2 = uv.x + sin(ph) * amp;
  float strands = exp(-x1 * x1 * thin) * (0.58 + 0.42 * cos(ph)) + exp(-x2 * x2 * thin) * (0.58 - 0.42 * cos(ph));
  float wire = exp(-d * d * 70.0);
  float glow = exp(-d * d * 6.5);
  float beat = pow(0.5 + 0.5 * sin(s * 2.6 - T * 24.0 + seed * 9.0), 5.0);
  float glint = 0.0;
  if (frost) glint = pow(n1(vec2(s * 0.31 - T * 1.3, uv.x * 0.9 + seed)), 9.0) * 5.0 * sheath;
  float ends = smoothstep(0.0, 1.0, s / max(near * 5.0, 0.05) - d * d * 0.6) * smoothstep(0.0, 0.5, (1.0 - uv.y) * L / wide);
  float heat = clamp(glow * (0.3 + grain * 0.5) + strands * 0.55 + sheath * (0.12 + flow * 0.12), 0.0, 1.0);
  float body = max(sheath, min(strands, 1.0) * smoothstep(BEAM_ROOM, 1.05, d));
  vec3 rgb = ramp(heat) * (0.3 + heat * heat * HOT * 1.05) * body + mix(ramp(0.8), ramp(1.0), 0.35 + beat * 0.4) * wire * HOT * (0.75 + beat * 1.1) + ramp(0.7) * (glint + beat * glow * 1.6 + glow * 0.5);
  return vec4(rgb * ends, 0.0);
}

vec4 bolt(vec2 uv, float L, float jag, float seed, float T) {
  float s = uv.y;
  float env = sin(s * 3.14159);
  float t = floor(T * 22.0) * 0.137 + seed * 0.71;
  float wander = (n1(vec2(s * L * 0.021 + t, seed)) - 0.5) * 2.0 + (n1(vec2(s * L * 0.075 - t, seed + 0.4)) - 0.5);
  float x = uv.x - clamp(wander * jag * 1.7, -0.55, 0.55) * pow(env, 0.6);
  float core = exp(-x * x * 900.0);
  float glow = exp(-abs(x) * 12.0);
  float fall = smoothstep(0.0, 0.02, s) * smoothstep(1.0, 0.98, s);
  // a fork that wanders off and dies
  float wf = (n1(vec2(s * L * 0.05 + t * 1.7, seed + 0.8)) - 0.5) * 3.2;
  float xf = uv.x - clamp(wf * jag, -0.6, 0.6) * smoothstep(0.25, 0.9, s);
  float fork = exp(-xf * xf * 1300.0) * smoothstep(0.2, 0.32, s) * smoothstep(0.95, 0.5, s);
  return vec4((ramp(1.0) * HOT * 3.0 * core + ramp(1.0) * HOT * 1.2 * fork + ramp(0.55) * glow * 1.8) * fall * smoothstep(1.0, 0.68, abs(uv.x)), 0.0);
}

vec4 ring(vec2 uv, float age, float seed, float T) {
  float r = length(uv);
  if (r > 1.3) return vec4(0.0);
  float a = atan(uv.y, uv.x);
  float n = cn(fbm(vec2(cos(a) * 0.3 + seed, sin(a) * 0.3 + r * 0.14 - T * 0.05)));
  float w = 0.035 + 0.09 * age;
  float dr = (r - 0.93) / w;
  float band = exp(-dr * dr) * (0.35 + n * 1.1);
  float haze = smoothstep(0.95, 0.15, r) * 0.07 * (1.0 - age);
  return vec4(ramp(band) * (band * band * HOT * 1.5 + band * 1.2) + ramp(0.45) * haze, 0.0);
}

// The mark a spell leaves on the ground. style: 0 a scorch with fire in its veins, 1 a frost crust, 2 a stain with a
// sickly glow, 3 soot and nothing else.
vec4 disc(vec2 uv, float size, float age, float style, float seed, float T) {
  float r = length(uv);
  if (r > 1.25) return vec4(0.0);
  vec2 q = uv * size * 0.024;
  float w = cn(fbm(q + vec2(T * 0.008, -T * 0.006) + seed));
  float n = cn(fbm(q * 2.1 + w * 0.12 + seed * 0.3));
  float edge = smoothstep(1.0, 0.45, r + (w - 0.5) * 0.7) * smoothstep(1.25, 0.95, r);
  float v = 1.0 - abs(n * 2.0 - 1.0);    // ridges where the noise crosses its middle
  v = pow(v, 5.0);
  if (style > 2.5) return vec4(vec3(0.0), edge * 0.7);
  if (style > 1.5) return vec4(ramp(0.5) * edge * (0.14 + v * 0.8), edge * 0.4);
  if (style > 0.5) {
    float crust = smoothstep(0.32, 0.7, n) * edge;
    float tw = pow(n1(q * 9.0 + vec2(T * 0.02, seed)), 10.0) * 3.0 * edge;
    return vec4(ramp(0.75) * (crust * 0.4 + v * edge * 0.9) + ramp(1.0) * tw, crust * 0.35);
  }
  float pulse = 0.72 + 0.28 * n1(q * 0.5 + vec2(T * 0.06, 0.0));
  float burn = v * pulse * (1.0 - age * 0.75);
  return vec4(ramp(0.4 + burn * 0.6) * burn * edge * HOT * 0.7, edge * 0.74);
}

vec4 rune(vec2 uv, float seed, float T, float holy) {
  float r = length(uv);
  if (r > 1.2) return vec4(0.0);
  float a = atan(uv.y, uv.x);
  // circles, and the gauge marks between the outer two, slowly turning against each other
  float c = line(r, 0.97, 0.012) + line(r, 0.9, 0.007) * 0.5 + line(r, 0.52, 0.009) * 0.7;
  float ticks = step(0.86, fract((a + T * 0.12) / TAU * 60.0)) * step(0.935, r) * step(r, 0.968);
  // two polygons, one turning each way: an open seven inside a closing three
  float sec7 = TAU / 7.0;
  float f7 = (fract((a - T * 0.3 + seed) / sec7) - 0.5) * sec7;
  float hept = r * cos(f7);
  float sec3 = TAU / 3.0;
  float f3 = (fract((a + T * 0.42 + seed) / sec3) - 0.5) * sec3;
  float tri = r * cos(f3);
  if (holy > 0.5) {
    // hallowed ground: rays going out from a cross at its heart
    float rays = pow(abs(cos(a * 8.0 + T * 0.15)), 60.0) * step(0.56, r) * step(r, 0.88);
    float bar = max(step(abs(uv.x), 0.035) * step(abs(uv.y + 0.03), 0.34), step(abs(uv.y - 0.1), 0.035) * step(abs(uv.x), 0.2));
    c += rays * 0.9 + bar * 1.1;
  } else {
    c += line(hept, 0.84, 0.009) * step(r, 0.9) + line(tri, 0.25, 0.009) * step(r, 0.52) * 1.2;
  }
  float sweep = 0.55 + 0.45 * sin(a * 2.0 - T * 2.6);
  return vec4(ramp(0.85) * (c * HOT * 1.1 * (0.5 + sweep * 0.5) + ticks * HOT * 0.3) + ramp(0.35) * smoothstep(1.0, 0.1, r) * 0.1, 0.0);
}

// A flame's shape is its own, and comes to nothing inside its card: narrow at the tip, leaning as it climbs.
vec4 flame(vec2 uv, float wide, float tall, float seed, float T) {
  float s = (uv.y + 1.0) * 0.5;
  float fx = 0.16 + wide * 0.05;
  float fy = 0.1 + tall * 0.035;
  float n = cn(fbm(vec2(uv.x * fx + seed, s * fy - T * 0.34)));
  float m = cn(fbm(vec2(uv.x * fx * 2.4 - seed, s * fy * 2.6 - T * 0.7)));
  float lean = (cn(fbm(vec2(seed * 3.1, s * fy * 0.7 - T * 0.2))) - 0.5) * 0.5 * s;
  float x = uv.x + lean;
  float tongues = cn(fbm(vec2(x * (fx * 3.2) + seed * 2.0, T * 0.42)));
  float top = max(1.0 - x * x * 0.8, 0.0) * (0.42 + tongues * 0.62 + (n - 0.5) * 0.3);
  float body = clamp(1.0 - s / max(top, 0.05), 0.0, 1.0);
  float across = (0.86 - abs(x) * (0.86 + (m - 0.5) * 0.5)) * pow(body, 0.42) * 1.5;
  float d = across + (n * 0.5 + m * 0.5 - 0.5) * body * 0.7;
  float v = smoothstep(0.0, 0.62, d);
  float h = v * (0.55 + m * 0.55) * (0.62 + body * 0.5);
  float foot = smoothstep(0.0, 0.09, s - 0.2 * x * x);      // its root rounded, as if on a patch of ground
  float safe = smoothstep(FLAME_ROOM, 1.12, abs(uv.x)) * smoothstep(FLAME_ROOM, 1.12, s);
  return vec4(ramp(h) * (0.2 + h * h * HOT * 1.1) * smoothstep(0.0, 0.1, d) * foot * safe, 0.0);
}

// smoke (dark = how much of it is matter over what's behind, not light)
vec4 puff(vec2 uv, float seed, float T, float dark) {
  float r = length(uv);
  if (r >= 1.0) return vec4(0.0);
  float n = cn(fbm(uv * 0.13 + vec2(T * 0.02, -T * 0.03) + seed));
  float d = smoothstep(1.0, 0.1, r + (n - 0.5) * 0.9) * smoothstep(1.0, 0.62, r);
  return vec4(ramp(0.2 + n * 0.32) * d * d * mix(0.5, 0.12, dark), d * d * mix(0.3, 0.8, dark));
}

vec4 flare(vec2 uv, float seed) {
  float r = length(uv);
  if (r >= 1.0) return vec4(0.0);
  float edge = (1.0 - r) * (1.0 - r);
  float core = 0.028 / (r * r + 0.028);
  // a wide lens streak, and four thin rays
  float streak = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 2.2);
  float a = atan(uv.y, uv.x) + seed * 3.0;
  float rays = pow(abs(cos(a * 2.0)), 24.0) * exp(-r * 4.5);
  return vec4((ramp(1.0) * core * HOT * 0.8 + ramp(0.62) * (streak * 2.4 + rays * 1.5 + exp(-r * 3.2) * 0.9)) * edge, 0.0);
}

vec4 trail(vec2 uv, float L, float seed, float T) {
  float f = 1.0 - uv.y;
  float cap = sqrt(clamp(uv.y / clamp(vP.w / max(L, 0.001), 0.02, 0.5), 0.0, 1.0));      // a round head, not a cut one
  float w = abs(uv.x) / max(pow(f, 0.8) * cap, 0.001);
  if (w >= 1.0) return vec4(0.0);
  float n = cn(fbm(vec2(uv.y * L * 0.05 + T * 0.55 + seed, uv.x * 0.09)));
  float body = smoothstep(1.0, 0.1, w + (n - 0.5) * 0.7 * (1.0 - f * 0.6)) * smoothstep(1.0, 0.62, w);
  float h = clamp(body * f * (0.5 + n * 0.75) + f * f * f * body * 0.3, 0.0, 1.0);
  return vec4(ramp(h) * (0.18 + h * h * HOT * 1.2) * body * f, 0.0);
}

vec4 column(vec2 uv, float seed, float T) {
  float s = clamp((uv.y + 1.0) * 0.5, 0.0, 1.0);
  float n = cn(fbm(vec2(uv.x * 0.14 + seed, s * 0.11 - T * 0.22)));
  float wire = exp(-uv.x * uv.x * 90.0) * pow(1.0 - s, 0.8);
  float c = exp(-uv.x * uv.x * 5.0) * pow(1.0 - s, 1.3) * (0.32 + n * 0.95) * smoothstep(0.0, 0.05, s) * smoothstep(1.2, 0.72, abs(uv.x));
  return vec4(ramp(c) * (0.25 + c * c * HOT * 1.2) * c * 1.6 + ramp(0.95) * wire * 0.9 * smoothstep(0.0, 0.05, s), 0.0);
}

vec4 vortex(vec2 uv, float seed, float T) {
  float r = length(uv);
  if (r >= 1.0) return vec4(0.0);
  float a = atan(uv.y, uv.x);
  // arms winding tighter toward the hole, and everything falling in
  float swirl = a + 1.4 / (r + 0.16) - T * 2.4 + seed;
  float n = cn(fbm(vec2(cos(swirl), sin(swirl)) * 0.2 + vec2(r * 0.3 - T * 0.09, 0.0)));
  float disk = smoothstep(1.0, 0.42, r) * smoothstep(0.2, 0.36, r) * n * n * 1.8;
  float rim = line(r, 0.3, 0.03);
  float hole = smoothstep(0.34, 0.25, r);
  vec3 rgb = ramp(disk * 0.75) * disk * (0.5 + disk * HOT * 0.65) + ramp(1.0) * rim * HOT * 1.3;
  return vec4(rgb, max(hole, disk * 0.2));
}

vec4 shock(vec2 uv, float age, float seed, float T) {
  float r = length(uv);
  if (r >= 1.0) return vec4(0.0);
  float a = atan(uv.y, uv.x);
  float n = cn(fbm(vec2(cos(a), sin(a)) * 0.22 + vec2(seed, r * 0.1)));
  float w = 0.02 + 0.04 * age;
  float dr = (r - 0.9) / w;
  float band = exp(-dr * dr) * (0.3 + n * 0.8) * smoothstep(1.0, 0.95, r) * (1.0 - age * 0.5);
  float inner = smoothstep(0.9, 0.3, r) * 0.1 * (1.0 - age);
  return vec4(ramp(band) * (band * band * HOT * 1.5 + band * 0.9) + ramp(0.5) * inner * 0.5, 0.0);
}

// A ward: a ball of six-sided panes, lit along their joins, a band of light climbing it. hit flares the whole of it.
float hexd(vec2 p) {
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 hc = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - hc.xy * s, p - (hc.zw + 0.5) * s);
  vec2 g = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw;
  g = abs(g);
  return max(dot(g, s * 0.5), g.x);
}
vec4 dome(vec2 uv, float seed, float T, float hit) {
  float r = length(uv);
  if (r >= 1.0) return vec4(0.0);
  float z = sqrt(1.0 - r * r);
  vec2 sp = uv / (0.55 + z) * 2.6 + vec2(seed, T * 0.08);
  float hx = hexd(sp);
  float join = smoothstep(0.4, 0.5, hx);
  float rim = pow(r, 5.0) * smoothstep(1.0, 0.94, r);
  float y = uv.y - (fract(T * 0.35 + seed) * 3.0 - 1.5);
  float sweep = exp(-y * y * 14.0);
  float pane = (1.0 - join) * 0.05 * (0.5 + 0.5 * sin(fh(floor(sp * 1.2)) * 40.0 + T * 3.0));
  float v = join * (0.16 + sweep * 0.9 + hit * 1.2) * (0.35 + 0.65 * r) + rim * (0.7 + hit) + pane + hit * 0.12;
  return vec4(ramp(0.45 + 0.5 * clamp(v, 0.0, 1.0)) * v * 1.5, 0.0);
}

// ---- signs drawn in light: the bards' notes and their sound, a throwing star, the crescent a blade leaves, a cross
float head(vec2 p, vec2 c) {
  vec2 q = p - c;
  vec2 r = vec2(q.x * 0.94 + q.y * 0.34, -q.x * 0.34 + q.y * 0.94);
  return smoothstep(1.0, 0.72, length(r / vec2(0.27, 0.19)));
}
float starN(vec2 p, float n, float inner) {
  float a = atan(p.y, p.x);
  float r = length(p);
  float s = 3.14159 / n;
  float f = abs(fract(a / (2.0 * s) + 0.5) - 0.5) * 2.0;
  float edge = mix(0.95, inner, pow(f, 0.8));
  return smoothstep(edge, edge * 0.8, r);
}
vec4 glyph(vec2 uv0, float which, float turn, float age, float seed, float T) {
  vec2 uv = rot(uv0, -turn);
  float r = length(uv);
  if (r >= 1.42) return vec4(0.0);
  float m = 0.0, hot = 0.75, hl = 0.35;
  if (which < 0.5) {            // a quaver
    m = max(head(uv, vec2(-0.16, -0.56)), ink(seg(uv, vec2(0.08, -0.5), vec2(0.08, 0.72)), 0.06));
    m = max(m, ink(seg(uv, vec2(0.08, 0.72), vec2(0.46, 0.34)), 0.085 - 0.03 * smoothstep(0.1, 0.5, uv.x)));
    m = max(m, ink(seg(uv, vec2(0.46, 0.34), vec2(0.4, 0.02)), 0.05));
  } else if (which < 1.5) {     // two, beamed
    m = max(head(uv, vec2(-0.56, -0.58)), head(uv, vec2(0.34, -0.46)));
    m = max(m, max(ink(seg(uv, vec2(-0.32, -0.52), vec2(-0.32, 0.6)), 0.055), ink(seg(uv, vec2(0.58, -0.4), vec2(0.58, 0.72)), 0.055)));
    m = max(m, ink(seg(uv, vec2(-0.32, 0.6), vec2(0.58, 0.72)), 0.1));
    m = max(m, ink(seg(uv, vec2(-0.32, 0.36), vec2(0.58, 0.48)), 0.06));
  } else if (which < 2.5) {     // a crotchet
    m = max(head(uv, vec2(-0.14, -0.56)), ink(seg(uv, vec2(0.1, -0.5), vec2(0.1, 0.74)), 0.06));
  } else if (which < 3.5) {     // sound: arcs going out along +x, each fainter
    float a = atan(uv.y, uv.x);
    float fan = smoothstep(1.05, 0.55, abs(a));
    for (int i = 0; i < 3; i++) { float rr = 0.3 + float(i) * 0.3; m = max(m, ink(abs(r - rr), 0.05) * fan * (1.0 - float(i) * 0.22)); }
    hl = 0.12;
  } else if (which < 4.5) {     // a throwing star: four points, a hole at its heart
    m = starN(uv, 4.0, 0.2) * smoothstep(0.07, 0.13, r); hot = 0.95;
  } else if (which < 5.5) {     // the crescent a blade leaves
    float a = atan(uv.y, uv.x);
    float w = 0.2 * pow(max(cos(a * 1.15), 0.0), 1.6);
    m = smoothstep(w, w * 0.3, abs(r - 0.78 + 0.1 * cos(a))) * step(0.001, w);
    hot = 0.68; hl = 0.0;
  } else if (which < 6.5) {     // a drop
    vec2 q = vec2(uv.x, uv.y + 0.3);
    m = max(smoothstep(0.46, 0.34, length(q)), smoothstep(0.26 * (1.0 - smoothstep(-0.1, 1.0, uv.y)), 0.0, abs(uv.x)) * step(-0.1, uv.y) * step(uv.y, 0.92));
    hot = 0.55; hl = 0.1;
  } else if (which < 7.5) {     // a cross
    m = max(ink(seg(uv, vec2(0.0, -0.85), vec2(0.0, 0.85)), 0.11), ink(seg(uv, vec2(-0.5, 0.3), vec2(0.5, 0.3)), 0.11));
    hot = 0.72;
  } else if (which < 8.5) {     // a boomerang
    float w = 0.2 - 0.11 * smoothstep(0.1, 0.9, abs(uv.x));
    m = max(ink(seg(uv, vec2(0.0, 0.42), vec2(-0.82, -0.36)), w), ink(seg(uv, vec2(0.0, 0.42), vec2(0.82, -0.36)), w));
    hot = 0.9;
  } else if (which < 9.5) {     // a hammer
    float hd = max(abs(uv.x) - 0.52, abs(uv.y - 0.52) - 0.27);
    m = max(smoothstep(0.03, -0.03, hd), ink(seg(uv, vec2(0.0, -0.88), vec2(0.0, 0.3)), 0.09));
    hot = 0.9;
  } else if (which < 10.5) {    // a six-pointed star
    m = starN(uv, 6.0, 0.42); hot = 0.9;
  } else if (which < 11.5) {    // a spark: eight thin rays
    float a = atan(uv.y, uv.x);
    m = pow(abs(cos(a * 4.0)), 26.0) * smoothstep(0.8, 0.05, r) + pow(abs(cos(a * 2.0)), 40.0) * smoothstep(1.0, 0.1, r);
    m = clamp(m + smoothstep(0.2, 0.0, r), 0.0, 1.0);
    hot = 1.0;
  } else if (which < 12.5) {    // a pair of wings
    vec2 q = vec2(abs(uv.x) - 0.08, uv.y + 0.35);
    float a = atan(q.x, q.y);
    float rr = length(q);
    float feather = pow(abs(cos(a * 9.0)), 2.5);
    float span = 1.25 - 0.32 * abs(a - 0.75);
    m = smoothstep(0.1, 0.3, a) * smoothstep(1.75, 1.35, a) * smoothstep(span, span * 0.62, rr) * smoothstep(0.04, 0.22, rr) * (0.3 + 0.7 * feather) * step(0.0, q.x);
    hot = 0.78; hl = 0.0;
  } else if (which < 13.5) {    // a shield: a kite, rimmed
    float x = abs(uv.x);
    float d = max(uv.y - (0.85 - x * x * 0.3), x - 0.7 * clamp((uv.y + 1.0) / 1.2, 0.0, 1.0));
    m = smoothstep(0.0, -0.05, d) * (0.3 + 0.7 * smoothstep(-0.16, -0.02, d));
    m = max(m, smoothstep(0.0, -0.05, d) * (ink(abs(uv.x), 0.05) + ink(abs(uv.y - 0.25), 0.05)) * 0.8);
    hot = 0.85;
  } else if (which < 14.5) {    // a skull: a dome, a jaw, two sockets and a nose cut out of it
    float sk = max(smoothstep(0.62, 0.56, length(uv - vec2(0.0, 0.18))), step(abs(uv.x), 0.34) * step(-0.62, uv.y) * step(uv.y, 0.0));
    float cut = max(smoothstep(0.2, 0.15, length((uv - vec2(-0.24, 0.12)) * vec2(1.0, 0.85))), smoothstep(0.2, 0.15, length((uv - vec2(0.24, 0.12)) * vec2(1.0, 0.85))));
    cut = max(cut, smoothstep(0.1, 0.06, abs(uv.x) + abs(uv.y + 0.2) * 0.6));
    cut = max(cut, step(abs(fract(uv.x * 4.5 + 0.5) - 0.5), 0.1) * step(uv.y, -0.4));
    m = sk * (1.0 - cut); hot = 0.7; hl = 0.25;
  } else if (which < 15.5) {    // an eye: two lids and what looks out of it
    float lid = abs(uv.y) - (0.42 * (1.0 - uv.x * uv.x / 0.81));
    m = ink(abs(lid), 0.07) * step(abs(uv.x), 0.9);
    m = max(m, smoothstep(0.2, 0.14, length(uv)) * 1.0);
    m = max(m, ink(abs(length(uv) - 0.3), 0.04) * step(lid, 0.0));
    hot = 0.85;
  } else {                      // a feather: a quill and a vane, barbed
    float q = uv.y * 0.5 + 0.5;
    float vane = (0.3 * sin(clamp(q, 0.0, 1.0) * 3.14159) + 0.02) * step(-0.75, uv.y) * step(uv.y, 0.95);
    float barb = 0.75 + 0.25 * sin((uv.y + abs(uv.x) * 1.4) * 34.0);
    m = smoothstep(vane, vane * 0.6, abs(uv.x)) * barb * step(-0.75, uv.y) * step(uv.y, 0.95);
    m = max(m, ink(abs(uv.x), 0.035) * step(abs(uv.y), 0.98));
    hot = 0.8; hl = 0.1;
  }
  float shimmer = 0.85 + 0.15 * sin(T * 9.0 + seed * 40.0);
  float glow = exp(-r * 2.6) * hl * smoothstep(0.95, 0.35, r);
  return vec4(ramp(hot) * m * HOT * 0.55 * shimmer + ramp(0.5) * (glow + m * 0.7), 0.0);
}

// A warning on the ground: where something is about to land, in the shape it lands in. Its edge is a bright line, the
// ground inside it darkened and lit, and it fills from where it starts to its far edge as its time runs out; once it
// bites (fill at 1 or over) the whole of it burns. kind: 0 circle, 1 ring (A its inner edge), 2 cone (A half its
// angle), 3 strip (A half its width, B its length), 4 crossed strips (as many as kind's hundredths).
float stripSd(float f, float s, float r, float w) {
  vec2 q = vec2(abs(f - r * 0.5) - r * 0.5, abs(s) - w);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
}
vec4 mark(vec2 uv, vec2 dir, float A, float B, float kindF, float fill, float size, float seed, float T) {
  float r = length(uv);
  if (r > 1.3) return vec4(0.0);
  float kind = floor(kindF + 0.001);
  float f = dot(uv, dir);
  float s = uv.x * dir.y - uv.y * dir.x;
  float d = r - 1.0;
  float along = r;
  if (kind == 1.0) { d = max(r - 1.0, A - r); along = (r - A) / max(1.0 - A, 0.001); }
  else if (kind == 2.0) {
    float a = abs(atan(s, f));
    if (a <= A) d = max(r - 1.0, -r * sin(min(A - a, 1.5708))); else d = max(r * sin(min(a - A, 1.5708)), r - 1.0);
  } else if (kind == 3.0) { d = stripSd(f, s, B, A); along = f / max(B, 0.001); }
  else if (kind == 4.0) {
    float sec = TAU / max(floor(fract(kindF) * 100.0 + 0.5), 1.0);
    float k = (fract(atan(s, f) / sec + 0.5) - 0.5) * sec;
    d = stripSd(r * cos(k), r * sin(k), B, A); along = r * cos(k) / max(B, 0.001);
  }
  float px = d * size;
  if (px > 0.6) return vec4(0.0);
  float inside = smoothstep(0.05, -0.05, px);
  float rim = exp(-px * px / 0.004);
  float glow = exp(-abs(px) * 4.0) * 0.3;
  float n = cn(fbm(uv * size * 0.045 + vec2(seed, T * 0.02)));
  float live = step(1.0, fill);
  float filled = inside * smoothstep(fill + 0.012, fill - 0.012, along);
  float gap = (along - fill) * size / 0.2;
  float front = inside * exp(-gap * gap) * (1.0 - live);
  float beat = 0.72 + 0.28 * sin(T * 11.0 + seed * 20.0);
  // sparks running round the rim, as Velscour's hostile edge has them
  float ang = atan(uv.y, uv.x);
  float crawl = pow(0.5 + 0.5 * sin(ang * 3.0 - T * 5.0 + seed * 9.0), 12.0) * rim;
  float heat = rim + glow + front * 0.9 + filled * (0.14 + n * 0.24) + inside * 0.04 + crawl * 1.5;
  heat += live * inside * (0.22 + n * 0.55) * beat;
  return vec4(ramp(0.5 + 0.5 * max(rim, front)) * heat * HOT * 0.55, inside * (0.36 + 0.22 * filled));
}

vec4 halo(vec2 uv, float hot) {
  float r2 = dot(uv, uv);
  if (r2 >= 1.0) return vec4(0.0);
  float r = sqrt(r2);
  float soft = (1.0 - r) * (1.0 - r) * (1.0 - r);
  float core = exp(-r2 * 60.0) * hot;
  return vec4(ramp(0.6) * (soft * 0.85 + exp(-r2 * 9.0) * 0.6) + ramp(1.0) * core, 0.0);
}

// ---- Hollowbound's ----
// the heat of a flame: d how deep inside its outline, y how high
float fflame(float d, float y, vec2 nc, vec2 flow) {
  float n = ffbm(nc * vec2(1.8, 0.85) + flow);
  float rd = 1.0 - abs(ffbm2(nc * vec2(2.9, 1.1) + flow * 1.35 + 3.1) - 0.5) * 2.0;      // streaks running up through it
  float h = d * (1.25 - 0.8 * y);
  h = h * 1.5 - n * (0.42 + 1.05 * y) + (rd - 0.62) * 0.3 * smoothstep(0.0, 0.5, d);
  return clamp(h, 0.0, 1.0);
}
// An explosion by its age: a fireball that swells, tears open along its folds and goes to soot.
vec4 blast(vec2 c2, float u, float seed, float T) {
  float r = length(c2);
  if (r >= 1.0) return vec4(0.0);
  float grow = 1.0 - pow(1.0 - u, 3.0);
  float R = 0.3 + 0.62 * grow;
  vec2 nc = c2 * (2.2 - 0.5 * grow) / (0.55 + 0.45 * grow) + vec2(seed * 11.3, seed * 4.7);
  float w = ffbm2(nc * 0.8 + vec2(0.0, -T * 0.25));
  float n = ffbm(nc + (w - 0.5) * 1.6 + vec2(0.0, u * 1.3));
  float n2 = ffbm(nc * 2.1 + n * 1.2 + vec2(seed, -u * 2.0));
  float rr = r / R + (n - 0.5) * (0.65 + 0.4 * u);
  float body = (1.0 - smoothstep(0.78, 1.0, rr)) * smoothstep(1.0, 0.9, r);
  // heat: hottest at the heart early on, then the heart burns out and only the folds still glow
  float h = (1.0 - rr) * (1.12 - 0.55 * u) + (n2 - 0.5) * (1.0 + 0.8 * u) + 0.1;
  h -= u * u * 1.15;
  h = clamp(h, 0.0, 1.0);
  vec3 fire = fheat(h) * smoothstep(0.02, 0.2, h) * (1.25 - 0.5 * u);
  // soot: what the fire leaves, lit a little from above, thinning as it lifts
  float soot = body * (1.0 - smoothstep(0.1, 0.45, h)) * smoothstep(0.12, 0.5, u) * (1.0 - smoothstep(0.72, 1.0, u));
  float lit = 0.5 + 0.5 * smoothstep(0.3, 0.7, n2 - c2.y * 0.25);
  vec3 sc = vec3(0.03, 0.022, 0.02) * (0.6 + 0.8 * lit) + vC2 * 0.03;
  float fa = body * smoothstep(0.02, 0.2, h);
  // a thin bright skin on the front while it is still swelling
  float skin = exp(-pow((rr - 0.84) * 9.0, 2.0)) * (1.0 - smoothstep(0.0, 0.35, u)) * body;
  return vec4(fire * body + sc * soot * 0.8 + ramp(0.9) * skin * 0.9, max(fa * 0.35, soot * 0.8));
}
// Frost: a six-armed crystal growing out of its middle (u its growth), ferns on every arm.
vec4 frost(vec2 c2, float u, float seed, float T) {
  float r = length(c2);
  if (r > 1.0) return vec4(0.0);
  float ang = atan(c2.y, c2.x) + seed * 3.0;
  float k = TAU / 6.0;
  float sa = abs(fract(ang / k + 0.5) - 0.5) * k;          // folded into one arm
  vec2 p = vec2(cos(sa), sin(sa)) * r;                     // along the arm, across it
  float L = u * 0.96;
  float m = (1.0 - smoothstep(0.0, 0.04 * (1.0 - p.x / max(L, 0.01)) + 0.008, p.y)) * step(p.x, L);
  // barbs: side branches at sixty degrees, shorter toward the tip
  float bs = 0.11; float bi = floor(p.x / bs); float bx = p.x - (bi + 0.5) * bs;
  float bl = (L - (bi + 0.5) * bs) * 0.55 * (0.6 + 0.4 * fh(vec2(bi, seed)));
  vec2 bq = vec2(bx * 0.5 + p.y * 0.866, -bx * 0.866 + p.y * 0.5);
  m = max(m, (1.0 - smoothstep(0.0, 0.02, abs(bq.y))) * step(0.0, bq.x) * step(bq.x, bl) * step(0.5, bi + 1.0));
  // a second, finer order of barbs on the barbs
  float b2 = fract(bq.x / 0.045) - 0.5;
  m = max(m, (1.0 - smoothstep(0.0, 0.2, abs(abs(b2) - bq.y / 0.045 * 0.9))) * step(bq.x, bl * 0.8) * step(0.0, bq.x) * step(bq.y, 0.03) * 0.7 * step(0.5, bi + 1.0));
  float haze = exp(-r * 3.5) * 0.35 * (1.0 - u * 0.5) + (1.0 - smoothstep(L * 0.6, L, r)) * 0.1;
  float tw = pow(max(0.0, sin(T * 5.0 + r * 30.0 + ang * 3.0)), 12.0) * m;
  return vec4(mix(ramp(0.7), ramp(1.0), m) * m * 1.5 + ramp(0.55) * haze + vec3(1.0) * tw * 0.6, m * 0.2);
}
// A body of fire standing on the bottom of its card, as wide as the card (walls, burning ground). q: 0..1 across and up.
vec4 wall(vec2 q, float len, float tall, float seed, float T) {
  float y = q.y;
  vec2 nc = vec2(q.x * len, y * tall) * 1.1 + vec2(seed * 7.7, 0.0);
  vec2 flow = vec2(0.0, -T * 2.1);
  float w = ffbm2(nc * 0.6 + flow * 0.4) - 0.5;
  // crests along its length that sway and change places, each its own height
  float tx = nc.x * 0.8 + w * 1.5 * y;
  float cr = 1.0 - abs(fnz(vec2(tx * 2.0, T * 0.7 + seed * 3.0)) - 0.5) * 2.0;
  float th2 = 0.6 + 0.4 * ffbm2(vec2(nc.x * 0.3 + T * 0.15, T * 0.5 + seed));
  float ex = smoothstep(0.0, 0.08, q.x) * smoothstep(1.0, 0.92, q.x);          // its two ends die down
  float top = max((0.42 + 0.58 * cr * cr) * th2 * ex, 0.02);
  float lick = ffbm(vec2(tx * 2.2, nc.y * 0.7) + flow * 1.2);                   // tongues tearing off the crest
  float d = clamp(1.0 - y / top + (lick - 0.5) * 0.9 * smoothstep(0.05, 0.5, y), 0.0, 1.0);
  float h = fflame(pow(d, 0.55) * 0.8, y, vec2(nc.x + w * y, nc.y), flow) * 0.84 * smoothstep(0.0, 0.1, y - 0.07 * fnz(vec2(nc.x * 3.0, seed)));
  float body = smoothstep(0.04, 0.12, h) * smoothstep(1.0, 0.9, y);
  return vec4(fheat(h * 1.05) * body * 1.1, body * 0.2);
}
// A tongue of flame: root at the bottom of its card, tip at the top (what burns on a body).
vec4 tongue(vec2 uv, float wide, float tall, float seed, float T) {
  float y = clamp((uv.y + 1.0) * 0.5, 0.0, 1.0);
  if (abs(uv.x) > 1.3 || uv.y > 1.2) return vec4(0.0);
  vec2 nc = vec2(uv.x * wide, y * tall) * 2.2 + vec2(seed * 13.7, seed * 5.1);
  vec2 flow = vec2(0.0, -T * 2.4);
  float w1 = ffbm2(nc * vec2(1.0, 0.55) + flow * 0.5) - 0.5;
  float x = uv.x + w1 * 1.25 * y * (0.3 + y) + sin(y * 5.0 + T * 7.0 + seed * 40.0) * 0.08 * y;
  float wd = pow(max(1.0 - y, 0.0), 0.7) * (0.45 + 0.55 * smoothstep(0.0, 0.2, y));
  float d = clamp(1.0 - abs(x) / max(wd, 0.001), 0.0, 1.0);
  float h = fflame(pow(d, 0.75), y, nc, flow);
  float body = smoothstep(0.04, 0.12, h) * smoothstep(0.0, 0.06, y);
  return vec4(fheat(h * 0.98) * body * 1.1, body * 0.12);
}
// An engraved circle: a double rim, a band of strokes, a star that turns against a ring, studs on its points.
float fstar(vec2 p, float n, float R) {
  float d = 9.0; float st = TAU / n;
  for (float i = 0.0; i < 6.5; i += 1.0) { if (i >= n) break; float a0 = i * st - 1.5707963; float a1 = a0 + st * 2.0; d = min(d, seg(p, vec2(cos(a0), sin(a0)) * R, vec2(cos(a1), sin(a1)) * R)); }
  return d;
}
vec4 sigil(vec2 c2, float size, float seed, float T, float on) {
  float r = length(c2);
  if (r > 1.0) return vec4(0.0);
  float lw = 0.018 + 0.03 / max(size, 0.4);
  float n = fract(seed * 7.31) > 0.62 ? 6.0 : 5.0;
  float ang = atan(c2.y, c2.x);
  // drawn round from its top as it is inscribed (on 0..1)
  float drawn = smoothstep(on * 1.05, on * 1.05 - 0.04, fract(ang / TAU + 0.75));
  float m = fline(abs(r - 0.955), lw) + fline(abs(r - 0.8), lw * 0.8);
  // the band between the rims: one little sign a sector, each built of strokes (no letters: three kinds of stroke)
  float bn = 30.0; float ba = (ang / TAU + 0.5) * bn; float cell = floor(ba); float bu = fract(ba) - 0.5; float bv = (r - 0.8775) / 0.0775;
  float hr = fh(vec2(cell, 3.0 + floor(seed * 9.0)));
  float gx = abs(bu); float gy = bv;
  float gl = fline(abs(gx - 0.12 - 0.14 * hr), 0.09) * step(abs(gy), 0.62);
  gl = max(gl, fline(abs(gy - (hr - 0.5) * 0.9), 0.2) * step(gx, 0.3) * step(0.35, hr));
  gl = max(gl, fline(abs(gy + bu * (hr * 4.0 - 2.0)), 0.22) * step(gx, 0.3) * step(hr, 0.5));
  m += gl * step(abs(bv), 0.8) * 0.85;
  // the star, turning; an inner ring and polygon turning the other way
  vec2 ps = rot(c2, T * 0.3 + seed * 5.0);
  float sd = fstar(ps, n, 0.8);
  m += fline(sd, lw * 0.9);
  vec2 pi = rot(c2, -T * 0.5 - seed * 3.0);
  m += fline(abs(r - 0.42), lw * 0.75);
  float dp = 9.0; float st = TAU / n;
  for (float i = 0.0; i < 6.5; i += 1.0) {
    if (i >= n) break;
    float a0 = i * st + 1.5707963; vec2 p0 = vec2(cos(a0), sin(a0)); vec2 p1 = vec2(cos(a0 + st), sin(a0 + st));
    dp = min(dp, seg(pi, p0 * 0.42, p1 * 0.42));
    vec2 sp = vec2(cos(a0 + 3.1415927), sin(a0 + 3.1415927)) * 0.8; float dc = length(ps - sp);
    m += fline(abs(dc - 0.075), lw * 0.7) + (1.0 - smoothstep(0.02, 0.035, dc));
  }
  m += fline(dp, lw * 0.7);
  m += fline(abs(r - 0.1), lw * 0.7) + (1.0 - smoothstep(0.02, 0.04, r));
  // twelve ticks inside the outer rim
  float tk = abs(fract(ang / TAU * 12.0 + T * 0.02) - 0.5); m += step(tk, 0.035) * step(abs(r - 0.76), 0.035);
  m = clamp(m, 0.0, 1.0) * drawn;
  float run = 0.72 + 0.28 * sin(ang * 3.0 - T * 3.2 + r * 5.0);       // light running round the engraving
  float hl = (exp(-abs(r - 0.955) * 14.0) * 0.42 + exp(-abs(r - 0.42) * 20.0) * 0.18 + exp(-sd * 26.0) * 0.2 + (1.0 - smoothstep(0.0, 0.95, r)) * 0.1) * drawn;
  return vec4(mix(ramp(0.62), ramp(1.0), m * m * run) * m * (0.9 + 0.8 * run) + ramp(0.5) * hl, m * 0.25);
}

// ---- this game's own ----
// The ground split from a blow: cracks running out from its middle as far as its age, dark, with the school's light
// down in them, cooling.
vec4 crack(vec2 uv, float age, float seed, float T) {
  float r = length(uv);
  if (r > 1.2) return vec4(0.0);
  float a = atan(uv.y, uv.x) + seed * 5.0;
  float heatAll = 0.0, dark = 0.0;
  for (int o = 0; o < 2; o++) {
    float n = o == 0 ? 7.0 : 13.0;
    float sec = TAU / n;
    float id = floor(a / sec + 0.5);
    float da = (fract(a / sec + 0.5) - 0.5) * sec;
    float h1 = fh(vec2(id, seed * 31.0 + float(o) * 7.0));
    float wob = (n1(vec2(r * 0.42 + h1 * 3.0, h1 + seed)) - 0.5) * 0.55 + (n1(vec2(r * 1.3 + h1, seed - h1)) - 0.5) * 0.16;
    float d = abs(da * r - wob * r * (o == 0 ? 0.9 : 0.6));
    float L = clamp(age * 1.6, 0.0, 1.0) * (o == 0 ? 0.62 + 0.38 * h1 : 0.3 + 0.4 * h1) * 1.05;
    float tip = clamp(1.0 - r / max(L, 0.001), 0.0, 1.0);
    float w = (o == 0 ? 0.05 : 0.028) * pow(tip, 0.7) + 0.003;
    float m = smoothstep(w, w * 0.35, d) * step(r, L) * step(o == 0 ? 0.0 : 0.3, o == 0 ? 1.0 : h1);
    dark = max(dark, m);
    heatAll = max(heatAll, (smoothstep(w * 0.6, 0.0, d) + exp(-d * 22.0) * 0.5 * tip) * step(r, L) * step(o == 0 ? 0.0 : 0.3, o == 0 ? 1.0 : h1));
  }
  float cool = (1.0 - smoothstep(0.25, 1.0, age));
  float pit = smoothstep(0.2, 0.0, r);
  return vec4(ramp(0.45 + 0.5 * heatAll * cool) * heatAll * cool * HOT * 0.9 + ramp(0.9) * pit * cool * 0.8, max(dark, pit) * 0.85);
}
// A pool: a wet stain with a slow sheen on it, and bubbles coming up and going.
vec4 pool(vec2 uv, float size, float seed, float T) {
  float r = length(uv);
  if (r > 1.25) return vec4(0.0);
  float w = cn(fbm(uv * size * 0.03 + seed + vec2(T * 0.012, -T * 0.008)));
  float edge = smoothstep(1.0, 0.6, r + (w - 0.5) * 0.55) * smoothstep(1.25, 0.95, r);
  float sheen = pow(1.0 - abs(w * 2.0 - 1.0), 4.0);
  vec2 g = uv * max(2.0, size * 2.4); vec2 id = floor(g); vec2 f = fract(g) - 0.5;
  float h = fh(id + seed * 7.0);
  float ph = fract(T * (0.3 + h * 0.5) + h * 7.0);
  vec2 off = (vec2(fh(id + 3.1), fh(id + 7.7)) - 0.5) * 0.5;
  float br = ph * 0.3 * step(0.4, h);
  float d = length(f - off);
  float bub = (smoothstep(0.07, 0.0, abs(d - br)) + smoothstep(br, br * 0.2, d) * 0.3) * (1.0 - ph) * step(0.001, br);
  float lip = exp(-pow((r + (w - 0.5) * 0.55 - 0.82) * 9.0, 2.0));
  return vec4(ramp(0.45) * edge * (0.22 + sheen * 0.8) + ramp(0.75) * lip * 0.6 * edge + ramp(0.95) * bub * edge * 1.4, edge * 0.55);
}
// A shaft of light let down through the air (a god ray): soft, streaked, gone at both ends.
vec4 ray(vec2 uv, float L, float seed, float T) {
  float d = abs(uv.x);
  if (d >= 1.0) return vec4(0.0);
  float s = uv.y;
  float n = cn(fbm(vec2(uv.x * 0.1 + seed, s * L * 0.02 - T * 0.05)));
  float n2 = n1(vec2(uv.x * 0.7 + seed * 3.0, T * 0.03));
  float body = exp(-d * d * 3.0) * (0.35 + n * 0.5 + smoothstep(0.5, 0.9, n2) * 0.5) * smoothstep(1.0, 0.55, d);
  float ends = smoothstep(0.0, 0.3, s) * smoothstep(1.0, 0.8, s);
  return vec4(ramp(0.5 + body * 0.4) * body * ends * 1.3, 0.0);
}
// The smear a swing leaves: a crescent swept through span radians as its age runs, bright on its leading edge,
// thinning to nothing behind. heavy thickens it.
vec4 smear(vec2 uv0, float turn, float age, float span, float heavy, float seed) {
  vec2 uv = rot(uv0, -turn);
  float r = length(uv);
  if (r >= 1.0) return vec4(0.0);
  float a = atan(uv.y, uv.x);
  float hs = span * 0.5;
  float lead = mix(-hs, hs, smoothstep(0.0, 0.55, age));
  float tail = mix(-hs, hs, smoothstep(0.2, 1.0, age));
  float t = clamp((a - tail) / max(lead - tail, 0.001), 0.0, 1.0);
  float inA = step(tail, a) * step(a, lead);
  float th = (0.05 + 0.1 * heavy) * (0.15 + 0.85 * t * t);
  float n = n1(vec2(r * 1.7 + seed, a * 0.08 + seed));
  float dr = abs(r - 0.82 + 0.06 * (1.0 - t));
  float band = smoothstep(th, th * 0.25, dr) * inA;
  float streak = smoothstep(th * 2.2, 0.0, dr) * inA * t * (0.3 + 0.7 * smoothstep(0.35, 0.7, n)) * 0.5;
  float edge = exp(-pow((a - lead) * 9.0, 2.0)) * smoothstep(th * 1.6, 0.0, dr);
  float v = band * (0.25 + 0.75 * t) + streak + edge * 0.8;
  return vec4(ramp(0.35 + 0.65 * t * band + edge * 0.3) * v * HOT * 0.8 * smoothstep(1.0, 0.92, r), 0.0);
}

void main() {
  int shape = int(vM.x + 0.5);
  float seed = vM.z * 0.37;
  float age = vM.w;
  float alpha = abs(vX.x);
  float x2 = vX.z, extra = vX.w;
  vec2 uv = vUv;
  vec4 c = vec4(0.0);
  if (shape == 0) c = orb(uv, seed, uT);
  else if (shape == 1) c = beam(uv, vA.w, vP.w, extra > 0.0 ? extra : vP.w, seed, uT, age);
  else if (shape == 2) c = bolt(uv, vA.w, extra, seed, uT);
  else if (shape == 3) c = ring(uv, age, seed, uT);
  else if (shape == 4) c = disc(uv, vP.w, age, extra, seed, uT);
  else if (shape == 5) c = flame(uv, vA.w, vP.w, seed, uT);
  else if (shape == 6) c = puff(uv, seed, uT, extra);
  else if (shape == 7) c = flare(uv, seed);
  else if (shape == 8) c = trail(uv, vA.w, seed, uT);
  else if (shape == 9) c = rune(uv, seed, uT, extra);
  else if (shape == 10) c = column(uv, seed, uT);
  else if (shape == 11) c = vortex(uv, seed, uT);
  else if (shape == 12) c = shock(uv, age, seed, uT);
  else if (shape == 13) c = dome(uv, seed, uT, extra);
  else if (shape == 14) c = mark(uv, vA.xz, vA.y, vA.w, extra, age, vP.w, seed, uT);
  else if (shape == 15) c = glyph(uv, extra, x2, age, seed, uT);
  else if (shape == 16) c = halo(uv, extra);
  else if (shape == 17) c = blast(uv, age, seed, uT);
  else if (shape == 18) c = frost(uv, age, seed, uT);
  else if (shape == 19) c = wall(uv, vA.w, vP.w, seed, uT);
  else if (shape == 20) c = tongue(uv, vA.w, vP.w, seed, uT);
  else if (shape == 21) c = sigil(uv, vP.w, seed, uT, extra > 0.0 ? extra : 1.0);
  else if (shape == 22) c = crack(uv, age, seed, uT);
  else if (shape == 23) c = pool(uv, vP.w, seed, uT);
  else if (shape == 24) c = ray(uv, vA.w, seed, uT);
  else if (shape == 25) c = smear(uv, x2, age, extra > 0.0 ? extra : 2.4, vA.w, seed);
  c *= alpha;
  // no bloom here: under 1 on its brightest channel, its colour kept, toward white only at its hottest
  float m = max(c.r, max(c.g, c.b));
  vec3 rgb = vec3(0.0);
  if (m > 1e-4) {
    float t = 1.0 - exp(-m);
    rgb = mix(c.rgb / m * t, vec3(t), smoothstep(2.2, 9.0, m) * 0.55);
  }
  gl_FragColor = vec4(rgb, clamp(c.a, 0.0, 1.0));
  #include <colorspace_fragment>
}`;

// A picture of noise that repeats: four channels, each five octaves of value noise (bm renderer.js makeNoise).
export function makeNoise() {
  const S = 256, data = new Uint8Array(S * S * 4);
  const rnd = (seed) => { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  for (let ch = 0; ch < 4; ch++) {
    const r = rnd(ch * 977 + 13);
    const grids = [4, 8, 16, 32, 64].map((g) => { const a = new Float32Array(g * g); for (let i = 0; i < a.length; i++) a[i] = r(); return { g, a }; });
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let v = 0, amp = 0.5, sum = 0;
      for (const { g, a } of grids) {
        const fx = x / S * g, fy = y / S * g, ix = fx | 0, iy = fy | 0, u = fx - ix, w = fy - iy;
        const su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w);
        const at = (i, j) => a[((j + g) % g) * g + ((i + g) % g)];
        v += amp * (at(ix, iy) * (1 - su) * (1 - sw) + at(ix + 1, iy) * su * (1 - sw) + at(ix, iy + 1) * (1 - su) * sw + at(ix + 1, iy + 1) * su * sw);
        sum += amp; amp *= 0.5;
      }
      data[(y * S + x) * 4 + ch] = Math.max(0, Math.min(255, ((v / sum - 0.5) * 1.9 + 0.5) * 255));
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

const FLOATS = 16;
const tmp = new THREE.Vector3();

export class Shapes {
  constructor(scene, cam, cap = 640) {
    this.cam = cam; this.cap = cap; this.n = 0; this.T = 0; this.dropped = 0;
    this.data = new Float32Array(cap * FLOATS);
    this.bursts = [];
    const plane = new THREE.PlaneGeometry(2, 2);
    const g = (this.geo = new THREE.InstancedBufferGeometry());
    g.index = plane.index; g.setAttribute('position', plane.attributes.position);
    const ib = (this.buf = new THREE.InstancedInterleavedBuffer(this.data, FLOATS, 1));
    ib.setUsage(THREE.DynamicDrawUsage);
    ['iP', 'iA', 'iM', 'iX'].forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(ib, 4, i * 4)));
    g.instanceCount = 0;
    const ramp = [];
    for (const s of SCHOOLS) for (const hex of RAMP[s]) { const c = new THREE.Color(hex); ramp.push(new THREE.Vector3(c.r, c.g, c.b)); }
    // the deepest tone is a shade to fall off through, so it keeps its colour but not its light
    this.noise = makeNoise();
    const shared = { uNoise: { value: this.noise }, uT: { value: 0 }, uRamp: { value: ramp }, uRight: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uView: { value: new THREE.Vector3(0, 0, 1) }, uSide: { value: new THREE.Vector3(1, 0, 0) } };
    const mk = (ground) => new THREE.ShaderMaterial({
      uniforms: { ...shared, uGround: { value: ground ? 1 : 0 } }, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, depthTest: ground, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      polygonOffset: ground, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.uni = shared;
    this.ground = new THREE.Mesh(g, mk(true)); this.air = new THREE.Mesh(g, mk(false));
    this.ground.renderOrder = 4; this.air.renderOrder = 43;
    this.ground.frustumCulled = this.air.frustumCulled = false;
    scene.add(this.ground, this.air);
  }
  // One shape, for this frame only. The raw sixteen (see the top of the file).
  put(shape, el, x, y, z, size, ax = 0, ay = 1, az = 0, len = 0, alpha = 1, age = 0, seed = 0, extra = 0, lay = 0, x2 = 0) {
    if (this.n >= this.cap) { this.dropped++; return; }
    if (!(alpha > 0.004) || !(size > 0)) return;
    const d = this.data, o = this.n++ * FLOATS;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = size;
    d[o + 4] = ax; d[o + 5] = ay; d[o + 6] = az; d[o + 7] = len;
    d[o + 8] = shape; d[o + 9] = el; d[o + 10] = seed; d[o + 11] = age;
    d[o + 12] = alpha; d[o + 13] = lay; d[o + 14] = x2; d[o + 15] = extra;
  }
  // The same by name. o: to (a ribbon's far end: sets axis and len) | axis, len, w (an upright card's half width),
  // alpha, age, seed, extra, x2, lay, turn (a sign's or a smear's), holy, style, and for a mark: mark ('circle' | 'ring' |
  // 'cone' | 'line' | 'cross'), dir (radians, 0 down +z), A, B, arms, fill.
  shape(kind, el, at, size, o = {}) {
    const id = SHAPE[kind]; if (id == null) return;
    let ax = 0, ay = 1, az = 0, len = o.len ?? 0, extra = o.extra ?? 0, x2 = o.x2 ?? 0, age = o.age ?? 0;
    let lay = o.lay != null ? (LAY[o.lay] ?? o.lay) : LAY_OF[kind];
    if (o.to) { tmp.set(o.to.x - at.x, o.to.y - at.y, o.to.z - at.z); len = tmp.length() || 0.001; ax = tmp.x / len; ay = tmp.y / len; az = tmp.z / len; }
    else if (o.axis) { ax = o.axis.x; ay = o.axis.y; az = o.axis.z; }
    if (lay === 3 || kind === 'smear') len = o.w ?? (len || size * 0.5);
    if (kind === 'mark') {
      const m = MARK[o.mark || 'circle'] || 0, dir = o.dir || 0;
      ax = Math.sin(dir); az = Math.cos(dir); ay = o.A ?? (m === 2 ? 0.5 : m === 1 ? 0.5 : 0.25); len = o.B ?? 1;
      extra = m + (m === 4 ? (o.arms || 4) / 100 : 0); age = o.fill ?? age;
    } else if (kind === 'rune') extra = o.holy ? 1 : extra;
    else if (kind === 'disc') extra = o.style ?? (el === 'cold' ? 1 : ['poison', 'acid', 'shadow', 'blood', 'arcane'].includes(el) ? 2 : el === 'ash' ? 3 : 0);
    else if (kind === 'glyph') { extra = typeof o.sign === 'string' ? GLYPH[o.sign] ?? 0 : o.sign ?? extra; x2 = o.turn ?? x2; }
    else if (kind === 'smear') { x2 = o.turn ?? x2; len = o.heavy ?? 0.4; }
    else if (kind === 'beam') age = o.style ?? age;
    this.put(id, schoolIndex(el), at.x, at.y, at.z, size, ax, ay, az, len, o.alpha ?? 1, age, o.seed ?? 0, extra, lay, x2);
  }
  // Something that runs its course and is gone: its size goes from s0 to s1 over its life, its age from 0 to 1.
  // o (besides shape()'s): delay, ease, fade ('out' | 'inout' | 'hold'), in (seconds to come up), follow (an Object3D
  // it goes with) and dy, vel {x,y,z}, spin (its turn, radians a second), age (fixed, instead of running), hold (it
  // stays, breathing, until end()), onEnd.
  burst(kind, el, at, s0, s1, life, o = {}) {
    const b = { kind, el, x: at.x, y: at.y, z: at.z, s0, s1, life, t: -(o.delay || 0), o: { ...o }, seed: o.seed ?? Math.random() * 10, ease: o.ease ?? 2.2, done: false, out: -1 };
    b.end = (fade = 0.25) => { if (b.out < 0) { b.out = 0; b.outDur = fade; } };
    if (o.to) b.to = { x: o.to.x, y: o.to.y, z: o.to.z };
    this.bursts.push(b);
    return b;
  }
  step(dt) {
    let any = false;
    for (const b of this.bursts) {
      b.t += dt;
      if (b.t < 0) continue;
      const o = b.o, hold = o.hold || o.fade === 'hold';
      let k = hold ? 0 : b.t / b.life, a = o.alpha ?? 1;
      if (b.out >= 0) { b.out += dt; a *= Math.max(0, 1 - b.out / Math.max(0.001, b.outDur)); if (b.out >= b.outDur) k = 1; }
      if (k >= 1) { b.done = true; any = true; o.onEnd?.(); continue; }
      const grow = hold ? Math.min(1, b.t / (o.in || 0.3)) : 1 - (1 - k) ** b.ease;
      if (hold) a *= Math.min(1, b.t / (o.in || 0.3));
      else if (o.fade === 'inout') a *= Math.min(1, k / 0.15) * Math.min(1, (1 - k) / 0.3);
      else if (o.fade === 'late') a *= Math.min(1, (1 - k) / 0.35);
      else if (o.fade === 'none') a *= 1;
      else a *= (1 - k) ** 1.5 * (o.in ? Math.min(1, b.t / o.in) : 1);
      if (o.vel) { b.x += o.vel.x * dt; b.y += o.vel.y * dt; b.z += o.vel.z * dt; }
      let x = b.x, y = b.y, z = b.z;
      if (o.follow) { const p = o.follow.position || o.follow; x = p.x + (o.dx || 0); y = p.y + (o.dy || 0); z = p.z + (o.dz || 0); }
      const oo = b.shapeOpts || (b.shapeOpts = { ...o });
      oo.alpha = a; oo.seed = b.seed; oo.age = o.age ?? (hold ? (o.ageHold ?? 1) : k);
      if (o.fill === 'run') oo.fill = hold ? Math.min(1, b.t / (o.fuse || 1)) : k;
      if (o.spin) oo.turn = (o.turn || 0) + o.spin * b.t;
      if (b.to) oo.to = o.follow && o.toFollow ? o.toFollow.position : b.to;
      this.shape(b.kind, b.el, tmp2.set(x, y, z), b.s0 + (b.s1 - b.s0) * grow, oo);
    }
    if (any) this.bursts = this.bursts.filter((b) => !b.done);
  }
  // Sends this frame's shapes to the card layer and starts the next frame's list.
  flush(dt) {
    this.T += dt;
    this.step(dt);
    const cam = this.cam, u = this.uni, m = cam.matrixWorld.elements;
    u.uT.value = this.T;
    u.uRight.value.set(m[0], m[1], m[2]).normalize(); u.uUp.value.set(m[4], m[5], m[6]).normalize(); u.uView.value.set(m[8], m[9], m[10]).normalize();
    u.uSide.value.set(m[0], 0, m[2]).normalize();
    this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * FLOATS); this.buf.needsUpdate = true;
    this.geo.instanceCount = this.n;
    this.ground.visible = this.air.visible = this.n > 0;
    this.last = this.n; this.n = 0;
  }
  clear() { this.bursts.length = 0; this.n = 0; this.geo.instanceCount = 0; }
}
const tmp2 = new THREE.Vector3();
