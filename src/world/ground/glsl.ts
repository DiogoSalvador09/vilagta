// GLSL shared by the ground, sidewalk, kerb and road shaders.
// Conventions: world x = east, z = south, y = up. Surface functions fill globals gAlb (linear albedo),
// gN (world-space normal), gRough, gMetal; `patchStandard` wires them into MeshStandardMaterial.
// Everything that needs screen derivatives computes them at the top level of surface() and passes
// footprints down, so branches never take derivatives (undefined in non-uniform control flow).
import type * as THREE from 'three';
import { LAMP_GLSL, bindNight } from '../lighting';
import { groundShared, DETAIL_LAYERS, L_ASPHALT, L_CONCRETE, L_DIRT, L_DRYGRASS, L_FOREST, L_GRASS, L_SAND } from './detail';
import { WET_GLSL, bindWet, wetLights, wetLightsBegin } from './wet';

/** Town grid orientation (Pombaline baixa, measured from the praça polygon): -15.29 deg. */
export const GRID_ANGLE = -0.26686;
export const PRACA = { x: 6.325, z: 4.15 };

export const LIB = /* glsl */ `
uniform highp sampler2DArray tDetail;
uniform vec3 uDetailMean[${DETAIL_LAYERS.length}];
varying vec3 vWp;
varying vec3 vNw;
vec3 gAlb; vec3 gN; float gRough; float gMetal;

#define L_ASPHALT ${L_ASPHALT}.0
#define L_GRASS ${L_GRASS}.0
#define L_DIRT ${L_DIRT}.0
#define L_SAND ${L_SAND}.0
#define L_FOREST ${L_FOREST}.0
#define L_CONCRETE ${L_CONCRETE}.0
#define L_DRYGRASS ${L_DRYGRASS}.0

float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h12(i), h12(i+vec2(1,0)), f.x), mix(h12(i+vec2(0,1)), h12(i+vec2(1,1)), f.x), f.y); }
float fbm3(vec2 p){ return vn(p)*0.5 + vn(p*2.07+17.3)*0.3 + vn(p*4.13-9.1)*0.2; }

// Screen-space gradients of world xz, set once per fragment.
vec2 gDx; vec2 gDy; float gFp;

struct Det { float rel; vec2 n; float rough; };
Det detS(vec2 p, float scale, float layer) {
  vec4 t = textureGrad(tDetail, vec3(p / scale, layer), gDx / scale, gDy / scale);
  Det d; d.rel = t.r * 2.0; d.n = vec2(t.g * 2.0 - 1.0, -(t.b * 2.0 - 1.0)); d.rough = t.a; return d;
}
// Two decorrelated samples blended by noise: hides tiling on big open surfaces.
Det detAT(vec2 p, float scale, float layer) {
  Det a = detS(p, scale, layer);
  const mat2 R = mat2(0.8, 0.6, -0.6, 0.8);
  vec2 p2 = R * p + 37.0;
  Det b = detS(p2, scale * 1.37, layer);
  b.n = transpose(R) * b.n;
  float m = smoothstep(0.3, 0.7, vn(p / (scale * 3.1)));
  Det o; o.rel = mix(a.rel, b.rel, m); o.n = mix(a.n, b.n, m); o.rough = mix(a.rough, b.rough, m); return o;
}
vec3 detMean(float layer) { return uDetailMean[int(layer)]; }

// Perturb a world-space geometric normal by a tangent-plane offset (x along +x, y along +z).
vec3 perturb(vec3 Ng, vec2 d) {
  vec3 T = normalize(vec3(1.0, 0.0, 0.0) - Ng * Ng.x);
  vec3 B = normalize(vec3(0.0, 0.0, 1.0) - Ng * Ng.z);
  return normalize(Ng + T * d.x + B * d.y);
}
`;

/** Calçada portuguesa: hand-laid limestone/basalt cubes (~6 cm), with the town's patterns. */
export const CALCADA = /* glsl */ `
const float CS = 0.062;              // stone pitch (m)
const vec2 PRACA_C = vec2(${PRACA.x}, ${PRACA.z});
const float GA = ${GRID_ANGLE};
// world -> grid frame (rotate by -GA), and back.
vec2 toGrid(vec2 p) { float c = cos(-GA), s = sin(-GA); return vec2(c*p.x - s*p.y, s*p.x + c*p.y); }
vec2 fromGrid(vec2 q) { float c = cos(GA), s = sin(GA); return vec2(c*q.x - s*q.y, s*q.x + c*q.y); }

// Signed "blackness" of the pattern at a point, ~metres: > 0 means basalt.
// Praça Marquês de Pombal: 48 black rays from the obelisk, a ring round the base and a frame.
float pracaPattern(vec2 p) {
  vec2 q = toGrid(p - PRACA_C);
  float rinf = max(abs(q.x), abs(q.y));
  if (rinf > 26.5) return -9.0;
  if (rinf > 22.9) return 0.32 - abs(rinf - 23.35);
  float r = length(q);
  if (r < 7.4) return max(0.2 - abs(r - 6.9), r < 3.3 ? 0.18 - abs(rinf - 3.0) : -9.0);
  float a = atan(q.y, q.x);
  const float K = 48.0;
  float f = fract(a / 6.2831853 * K + 0.25);
  const float W = 0.44;                       // basalt share of each ray period
  float df = f < W ? min(f, W - f) : -min(f - W, 1.0 - f);
  float s = df * 6.2831853 / K * r;
  // Rays start a little out from the ring, like the real square.
  return min(s, r - 8.1);
}
// Riverfront promenade: "mar largo" waves running along the river.
float wavePattern(vec2 p) {
  vec2 q = toGrid(p);
  float ph = q.x + 1.05 * sin(q.y * 6.2831853 / 8.0);
  float f = fract(ph / 3.6) * 3.6;
  return 0.75 - abs(f - 1.8);
}
// Pedestrian streets: a pair of basalt border lines either side of the centreline.
float pedPattern(float dc) { return 0.11 - abs(dc - 2.05); }

// The diagonal lattice ("malha de losangos"): basalt lines at 45 deg to the street grid, 0.5 m apart, ~2 stones wide,
// on white limestone. A survey of Diogo's photos (228 pavement crops across the core) found it only in the western
// streets: Teófilo Braga's west end, Av. Ministro Duarte Pacheco, Colaço Fernandes and round Eça de Queirós; the
// old grid, Av. da República and the north are plain calçada. So it's laid in that box only (fading at its edges).
float latticeZone(vec2 p) {
  vec2 lo = vec2(-345.0, 18.0), hi = vec2(-232.0, 132.0);
  vec2 d = min(p - lo, hi - p);
  return smoothstep(0.0, 4.0, min(d.x, d.y));
}
float latticePattern(vec2 p, float fp) {
  float zone = latticeZone(p);
  if (zone <= 0.0) return -9.0;
  vec2 q = toGrid(p);
  vec2 d = vec2(q.x + q.y, q.x - q.y) * 0.70710678;
  const float P = 0.5, HW = 0.045;
  vec2 f = abs(fract(d / P + 0.5) - 0.5) * P;            // distance to the nearest line in each direction
  float s = HW - min(f.x, f.y);
  // the lines are one stone wide: past the pixel size they'd shimmer, so they fade to the stone's average
  float far = smoothstep(0.06, 0.16, fp) + (1.0 - zone);
  return mix(s, -9.0, clamp(far, 0.0, 1.0));
}

float calcPattern(vec2 p, float decor, float ped) {
  float s = pracaPattern(p);
  if (decor > 0.5) s = max(s, wavePattern(p));
  if (ped < 3.0) s = max(s, pedPattern(ped));
  return s;
}
// Av. da República's west pavement by Casa Centenária (Diogo's photos, z -224..-130): plain white calçada with a chain of long lozenges
// outlined in single basalt lines down its middle, and a small filled four-point star where two lozenges meet.
// Placed off the LiDAR facade line x = 57.95 + 0.263 (z + 150) (the c2 rebuild): d = metres out from the facades.
float avenidaPattern(vec2 p, float fp) {
  if (p.y < -232.0 || p.y > -118.0) return -9.0;   // the stretch the photos show it on (the facade line drifts beyond)
  float d = ((p.x - 57.95) - 0.263 * (p.y + 150.0)) / 1.0340;
  if (d < 0.3 || d > 3.9) return -9.0;
  float a = ((p.y + 150.0) + 0.263 * (p.x - 57.95)) / 1.0340;
  const float PER = 4.6, HL = 2.0, HW = 1.05, CX = 2.0;
  float u = mod(a, PER) - PER * 0.5, v = d - CX;
  // the lozenge: a long hexagon (pointed ends), one stone-line wide
  float f = abs(v) / HW + max(abs(u) - 0.55, 0.0) / (HL - 0.55);
  float line = 0.055 - abs(f - 1.0) * min(HW, HL - 0.55);
  // the star between lozenges (at u = +-PER/2)
  vec2 q = vec2(PER * 0.5 - abs(u), v);
  float star = 0.5 - (sqrt(abs(q.x)) + sqrt(abs(q.y))) * 0.72;
  float s = max(line, star);
  return mix(s, -9.0, smoothstep(0.1, 0.3, fp));
}

float calcPatternFp(vec2 p, float decor, float ped, float fp) {
  float s = calcPattern(p, decor, ped);
  // the lattice: everywhere else (not on the praça's square, the promenade's waves or a pedestrian street's borders)
  vec2 q = toGrid(p - PRACA_C);
  if (max(abs(q.x), abs(q.y)) > 27.0 && decor <= 0.5 && ped >= 3.0) s = max(s, latticePattern(p, fp));
  if (decor <= 0.5 && ped >= 3.0) s = max(s, avenidaPattern(p, fp));
  return s;
}

// VRSA calçada (ported): photographed stones (CC0 PBR set, 1.6 m per repeat) recoloured into white limestone and
// black basalt by the town's real patterns above. Returns albedo, world normal offset (xz), roughness.
uniform sampler2D tCalc; uniform sampler2D tCalcN;
void calcada(vec2 p, float fp, float decor, float ped, out vec3 alb, out vec2 nrm, out float rough) {
  vec2 uv = toGrid(p) / 1.6;
  float l = dot(texture2D(tCalc, uv).rgb, vec3(0.333));
  float lm = dot(textureLod(tCalc, vec2(0.5), 12.0).rgb, vec3(0.333));   // texture mean (smallest mip)
  float k = clamp(l / max(lm, 1e-3), 0.0, 1.6);                            // 1 = average stone, ~0.3 = joint
  float black = smoothstep(-fp, fp, calcPatternFp(p, decor, ped, fp));
  float grime = fbm3(p * 0.35);
  float stain = smoothstep(0.55, 0.85, fbm3(p * 0.09 + 11.0));
  vec3 white = vec3(0.60, 0.585, 0.545) * (0.42 + 0.58 * k);
  vec3 basalt = vec3(0.060, 0.058, 0.060) * (0.55 + 0.6 * k);
  // Old calçada: grey-brown dirt packed in the joints (more where the stone is older), and blackened chewing gum,
  // thick where people walk (a few per square metre; gone once smaller than a pixel).
  float old = smoothstep(0.3, 0.75, fbm3(p * 0.05 + 3.0));
  float jt = 1.0 - smoothstep(0.25, 0.7, k);
  white = mix(white, vec3(0.13, 0.115, 0.095), jt * (0.35 + 0.35 * old));
  alb = mix(white, basalt, black) * (0.9 + 0.18 * grime) * (1.0 - 0.22 * stain);
  vec2 gq = p * 3.0, gcell = floor(gq), go = 0.2 + 0.6 * h22(gcell + 5.3);
  float gumR = (0.18 + 0.27 * h12(gcell + 2.7)) * 0.033 * 3.0;
  float gum = step(ped < 3.0 ? 0.6 : 0.82, h12(gcell + 7.1)) * (1.0 - smoothstep(gumR - fp * 3.0, gumR + fp * 3.0, length(fract(gq) - go)));
  alb = mix(alb, vec3(0.16, 0.155, 0.15) * (0.7 + 0.5 * h12(gcell)), gum * (1.0 - smoothstep(0.008, 0.02, fp)) * 0.85);
  vec3 tn = texture2D(tCalcN, uv).xyz * 2.0 - 1.0;
  vec2 nGrid = tn.xy / max(tn.z, 0.35) * 0.9;
  float cs = cos(GA), sn = sin(GA);
  nrm = vec2(cs * nGrid.x - sn * nGrid.y, sn * nGrid.x + cs * nGrid.y);
  // Worn limestone: satin, not glossy (a lower value turned the whole square into glare looking into the sun).
  rough = mix(0.95, 0.72 - 0.08 * black, smoothstep(0.5, 1.0, k));
  gJoint = 1.0 - smoothstep(0.35, 0.75, k);   // rain fills the joints first (ground/wet.ts)
  // Praça apron: large smooth limestone flagstones (~1.0 x 0.6 m, running bond along the grid, light grey) in a
  // ~3.8 m band along the facades round the square, with a dashed line of slot drains on its inner edge
  // (museum findings_old: Commons photos 399, 462). Facade lines from the OSM footprints, in the grid frame
  // round PRACA_C: N 34.1, S 39.3, E 37.6, W 35.4 m.
  vec2 pq = toGrid(p - PRACA_C);
  vec2 bc = vec2((37.6 - 35.4) * 0.5, (39.3 - 34.1) * 0.5), bh = vec2((37.6 + 35.4) * 0.5, (39.3 + 34.1) * 0.5);
  vec2 dq = abs(pq - bc) - bh;                 // < 0 inside the facade box
  float din = -max(dq.x, dq.y);                // distance in from the nearest facade
  if (din > -0.4 && din < 3.8) {
    bool alongX = dq.y > dq.x;                 // the nearest facade runs along x (N / S sides)
    vec2 sv = alongX ? pq : pq.yx;             // u along the facade, v across
    float row = floor(sv.y / 0.6);
    vec2 cell = vec2(sv.x / 1.0 + 0.5 * mod(row, 2.0), sv.y / 0.6);
    vec2 cf = abs(fract(cell) - 0.5) * vec2(1.0, 0.6);
    float joint = smoothstep(0.004 + fp * 0.5, 0.0, min(0.5 - cf.x, 0.3 - cf.y) - 0.006);
    vec2 id = floor(cell);
    float tone = 0.93 + 0.1 * fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 slab = vec3(0.61, 0.6, 0.565) * tone * (0.92 + 0.12 * grime) * (1.0 - 0.12 * stain);
    slab = mix(slab, slab * 0.55, joint);
    // slot drains: 0.6 m slots every 1 m, 6 cm wide, on the band's inner edge
    float du = abs(din - 3.6), slot = step(fract(sv.x / 1.0), 0.6);
    slab = mix(slab, vec3(0.05), slot * (1.0 - smoothstep(0.03, 0.03 + fp, du)));
    float edge = smoothstep(3.8, 3.75, din) * smoothstep(-0.4, -0.35, din);
    alb = mix(alb, slab, edge);
    nrm = mix(nrm, vec2(0.0), edge);
    rough = mix(rough, 0.8, edge);
    gJoint = mix(gJoint, joint, edge);
  }
}

// Original procedural VILA stones (kept for reference / fallback).
void calcadaProcedural(vec2 p, float fp, float decor, float ped, out vec3 alb, out vec2 nrm, out float rough) {
  float far = smoothstep(0.32, 0.85, fp / CS);
  // Average look for when stones are sub-pixel: pattern AA'd by the footprint.
  float black = smoothstep(-fp, fp, calcPatternFp(p, decor, ped, fp));
  float grime = fbm3(p * 0.35);
  vec3 whiteAvg = vec3(0.43, 0.415, 0.37), blackAvg = vec3(0.055, 0.053, 0.052);
  float stain = smoothstep(0.55, 0.85, fbm3(p * 0.09 + 11.0));
  vec3 farAlb = mix(whiteAvg, blackAvg, black) * (0.84 + 0.24 * grime) * (1.0 - 0.18 * stain);
  float polish = smoothstep(0.45, 0.75, vn(p * 0.21 + 3.0));
  float farRough = mix(0.74, 0.6, polish);
  alb = farAlb; nrm = vec2(0.0); rough = farRough;
  if (far > 0.999) return;

  vec2 g = toGrid(p) / CS;
  vec2 ip = floor(g), fq = fract(g);
  float d1 = 9.0; vec2 r1 = vec2(0.0); vec2 id1 = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y));
    vec2 j = h22(ip + o);
    vec2 r = o + 0.5 + (j - 0.5) * vec2(0.72, 0.42) - fq;
    float d = dot(r, r);
    if (d < d1) { d1 = d; r1 = r; id1 = ip + o; }
  }
  float e = 9.0; vec2 en = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y));
    vec2 j = h22(ip + o);
    vec2 r = o + 0.5 + (j - 0.5) * vec2(0.72, 0.42) - fq;
    vec2 dr = r - r1;
    float l2 = dot(dr, dr);
    if (l2 > 1e-5) { vec2 nd = dr * inversesqrt(l2); float dd = dot(0.5 * (r1 + r), nd); if (dd < e) { e = dd; en = nd; } }
  }
  vec2 hs = h22(id1 * 1.31 + 7.7);
  float hc = h12(id1 * 0.77 + 3.1);
  // Pattern decided per stone (at its centre), so borders follow the stones like the real thing.
  vec2 cw = fromGrid((g + r1) * CS);
  bool isBlack = calcPattern(cw, decor, ped) > 0.0;
  vec3 sc = isBlack
    ? mix(vec3(0.030, 0.030, 0.032), vec3(0.075, 0.072, 0.070), hs.x)
    : mix(vec3(0.40, 0.385, 0.34), vec3(0.58, 0.56, 0.50), hs.x);
  if (!isBlack) {
    if (hc > 0.93) sc *= vec3(1.02, 0.95, 0.80);       // ochre limestone
    else if (hc < 0.05) sc *= vec3(0.78, 0.79, 0.80);  // grey stone
  }
  sc *= 0.9 + 0.2 * hs.y;
  float aa = fp / CS;
  float jw = 0.055 + 0.035 * hs.y;
  float stone = smoothstep(jw - aa, jw + aa, e);
  float t = clamp((e - jw) / 0.24, 0.0, 1.0);
  float slope = 2.0 * (1.0 - t);
  vec3 joint = vec3(0.075, 0.068, 0.058) * (0.8 + 0.5 * grime);
  vec3 s = sc * mix(0.62, 1.0, t) * (0.88 + 0.22 * grime) * (1.0 - 0.18 * stain);
  vec3 nearAlb = mix(joint, s, stone);
  vec2 tilt = (hs - 0.5) * 0.09;
  vec2 nGrid = en * slope * 0.16 * stone + tilt * stone;
  float cs = cos(GA), sn = sin(GA);
  vec2 nW = vec2(cs * nGrid.x - sn * nGrid.y, sn * nGrid.x + cs * nGrid.y);
  float nearRough = mix(0.95, mix(0.62, 0.38, polish) + 0.12 * hs.y - (isBlack ? 0.06 : 0.0), stone);
  alb = mix(nearAlb, farAlb, far);
  nrm = nW * (1.0 - far);
  rough = mix(nearRough, farRough, far);
}
`;

/** Ground (terrain + sidewalk slabs): blends calçada, grass, photo-textured open land, asphalt and plain classes. */
export const GROUND_SURFACE = /* glsl */ `
uniform sampler2D tMaskA; uniform sampler2D tMaskB; uniform sampler2D tGColour; uniform sampler2D tOrtho;
uniform sampler2D tGreen;
uniform vec4 uGBox; uniform float uSlab; uniform float uHasGreen; uniform float uDecor;
uniform vec3 uWildC[2];
uniform vec3 uLotC;
uniform vec3 uCycC[3];

// Bare lots read as flat beige in the photo / class paint: give them what they are on the ground. Compacted ochre
// earth with gravel and rubble specks, clumps of summer-dry weeds and the tyre tracks of people parking on them.
// All shader-side; the fine detail fades out with the pixel footprint.
void bareLot(vec2 p, Det dd, float bare, float rel, inout vec3 a, inout vec2 n, inout float r) {
  if (bare < 0.01) return;
  bare = smoothstep(0.0, 0.6, bare);
  float l0 = dot(a, vec3(0.2126, 0.7152, 0.0722));
  vec3 earth = vec3(0.215, 0.16, 0.1) * mix(0.8, 1.05, smoothstep(0.1, 0.35, l0));
  earth *= 0.72 + 0.5 * fbm3(p * 0.23 + 5.0);
  float gfine = 1.0 - smoothstep(0.02, 0.08, gFp);
  vec2 gc = floor(p * 22.0), gf = fract(p * 22.0) - 0.5 - (h22(gc) - 0.5) * 0.4;
  float gravel = step(0.7, h12(gc)) * (1.0 - smoothstep(0.18, 0.3, length(gf))) * gfine;
  float gcol = h12(gc + 3.1);
  earth = mix(earth, mix(vec3(0.42, 0.40, 0.36), vec3(0.16, 0.15, 0.14), gcol), gravel * 0.55);
  float wz = smoothstep(0.42, 0.65, fbm3(p * 0.3 + 9.0));
  float tuft = smoothstep(0.35, 0.75, vn(p * 4.5) * 0.7 + vn(p * 13.0) * 0.3) * wz;
  vec3 weed = mix(vec3(0.17, 0.14, 0.07), vec3(0.085, 0.09, 0.035), vn(p * 1.7));
  earth = mix(earth, weed, tuft * 0.85);
  vec2 tq = p + vec2(vn(p * 0.05) * 14.0, vn(p * 0.05 + 7.0) * 14.0);
  float tr = abs(fract(tq.x / 11.0) - 0.5) * 11.0;
  float rut = (1.0 - smoothstep(0.18, 0.3 + gFp * 2.0, abs(tr - 0.8))) * smoothstep(0.4, 0.6, vn(tq * 0.04 + 2.0));
  earth *= 1.0 - 0.25 * rut * (1.0 - tuft);
  a = mix(a, earth * mix(1.0, rel, 0.6), bare * 0.92);
  n = mix(n, dd.n * (1.0 + gravel), bare * 0.7);
  r = mix(r, 0.97 - 0.1 * rut, bare);
}

void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p);
  gFp = max(length(gDx), length(gDy));
  vec3 Ng = normalize(vNw);
  vec2 muv = (p - uGBox.xy) / uGBox.zw;
  vec4 mA = texture2D(tMaskA, muv);
  vec4 mB = texture2D(tMaskB, muv);
  vec3 cls = texture2D(tGColour, muv).rgb;
  vec3 ortho = texture2D(tOrtho, muv).rgb;
  vec4 gr = texture2D(tGreen, muv);
  float sdf = (mB.g * 255.0 - 128.0) / 16.0;
  if (uSlab > 0.5 && sdf < 0.14) discard;
  bool inBox = muv.x > 0.0 && muv.y > 0.0 && muv.x < 1.0 && muv.y < 1.0;
  // Real lawns (vegetation/green.ts): signed distance in metres, < 0 inside.
  float lawnD = inBox && uHasGreen > 0.5 ? (gr.r * 255.0 - 128.0) / 32.0 : 4.0;

  float wC = mA.r, wG = mA.g, wO = mA.b, wA = mA.a;
  // (a cycle lane the raised pavement slab covers - OSM draws many beside the carriageway, under the slab: Street View
  //  shows them red on the pavement level, 8 Dec 2026 - keeps its class paint there instead of calçada)
  float cycK = max(max(1.0 - smoothstep(0.01, 0.03, distance(cls, uCycC[0])), 1.0 - smoothstep(0.01, 0.03, distance(cls, uCycC[1]))), 1.0 - smoothstep(0.01, 0.03, distance(cls, uCycC[2])));   // (and planted medians)
  if (uSlab > 0.5) { wC = 1.0 - cycK; wG = 0.0; wO = 0.0; wA = 0.0; }
  if (!inBox) { wC = 0.0; wG = 0.0; wO = 0.0; wA = 0.0; }
  float sum = wC + wG + wO + wA;
  if (sum > 1.0) { wC /= sum; wG /= sum; wO /= sum; wA /= sum; sum = 1.0; }
  float wR = 1.0 - sum;
  // With the real vegetation map, drawn parks and pitches only say "open ground": outside the real lawns they
  // show what the photo shows (summer-dry grass, earth, gravel, turf). The lawns themselves are painted crisp
  // over calçada, photo and class paint (a roundabout island, a verge behind the kerb), never over asphalt.
  float wL = 0.0;
  if (uHasGreen > 0.5 && inBox) {
    // Parks go to the photo; pitches (class colour #4d8a3b, darker red than parks) stay turf.
    float toPhoto = wG * smoothstep(0.1, 0.15, cls.r);
    wO += toPhoto; wG -= toPhoto;
    float aa = 0.035 + gFp * 0.75;
    wL = (1.0 - smoothstep(-aa, aa, lawnD)) * (1.0 - wA);
    float k = 1.0 - wL;
    wC *= k; wO *= k; wR *= k;
  }

  vec3 alb = vec3(0.0); vec2 nrm = vec2(0.0); float rough = 0.0;
  float macro = fbm3(p * 0.045);
  if (wL > 0.003) {
    // Watered municipal lawn (Bermuda / kikuyu), drier and patchier where the infrared says so. The colours are
    // the photoscanned tufts' own (vegetation/grass.ts cards, mean albedo 0.098 0.119 0.031), a little darker:
    // what shows between the tufts is the shaded thatch under them.
    float lush = clamp(gr.g, 0.0, 1.0);
    Det d = detAT(p, 1.3, L_GRASS);
    Det d2 = detS(p, 0.45, L_GRASS);
    vec3 lushC = vec3(0.068, 0.098, 0.022), dryC = vec3(0.118, 0.104, 0.034);
    vec3 c = mix(dryC, lushC, smoothstep(0.0, 0.5, lush));
    c *= 0.78 + 0.42 * fbm3(p * 0.42 + 3.0);
    c = mix(c, dryC * 1.05, smoothstep(0.6, 0.85, fbm3(p * 0.09 + 21.0)) * (1.0 - lush) * 0.6);
    vec3 a = c * mix(1.0, d.rel * mix(1.0, d2.rel, 0.6), 0.9);
    // Round the camera, where the grass cards stand (vegetation/grass.ts: dense to 13 m, sparse to 34 m), what
    // shows between the tufts is the turf under them: dark green-brown thatch and soil in the blades' shade,
    // not the lawn's sunlit top the paint stands for from afar.
    float turfK = 1.0 - smoothstep(16.0, 30.0, distance(vWp, cameraPosition));
    if (turfK > 0.0) {
      vec3 turf = mix(vec3(0.055, 0.045, 0.02), vec3(0.034, 0.047, 0.015), smoothstep(0.1, 0.55, lush));
      turf *= 0.8 + 0.4 * fbm3(p * 0.42 + 3.0);
      a = mix(a, turf * mix(1.0, d2.rel, 0.8), turfK * 0.9);
    }
    alb += a * wL; nrm += (d.n * 0.6 + d2.n * 0.5) * wL; rough += mix(0.8, 0.97, d.rough) * wL;
  }

  if (wC > 0.003) {
    vec3 a; vec2 n; float r;
    float ped = mB.a * 255.0 / 32.0;
    calcada(p, gFp, max(mB.r, uDecor), ped, a, n, r);
    alb += a * wC; nrm += n * wC; rough += r * wC;
  }
  if (wG > 0.003) {
    Det d = detAT(p, 2.2, L_GRASS);
    // Real colour from the aerial photo, kept in a plausible lawn range.
    vec3 tint = mix(cls, ortho, 0.75);
    float l = dot(tint, vec3(0.2126, 0.7152, 0.0722));
    tint *= clamp(l, 0.06, 0.22) / max(l, 1e-3);
    vec3 a = tint * mix(1.0, d.rel, 0.85) * (0.85 + 0.3 * macro);
    alb += a * wG; nrm += d.n * 0.8 * wG; rough += mix(0.85, 1.0, d.rough) * wG;
  }
  if (wO > 0.003) {
    float lum = dot(ortho, vec3(0.2126, 0.7152, 0.0722));
    float green = ortho.g - max(ortho.r, ortho.b);
    float wg = smoothstep(-0.005, 0.02, green);
    float sandy = smoothstep(0.16, 0.3, lum) * (1.0 - wg);
    Det dd = detAT(p, 3.0, L_DIRT);
    Det dg = detAT(p, 2.2, L_GRASS);
    Det ds = detS(p, 4.0, L_SAND);
    float rel = mix(mix(dd.rel, ds.rel, sandy), dg.rel, wg);
    vec2 n = mix(mix(dd.n, ds.n * 0.5, sandy), dg.n, wg);
    float r = mix(mix(dd.rough, 0.9, sandy), dg.rough, wg);
    // Break the 1 m photo pixels with a little mid-frequency variation.
    float mid = 0.9 + 0.2 * vn(p * 0.6);
    vec3 a = ortho * 0.92 * mix(1.0, rel, 0.7) * mid;
    bareLot(p, dd, sandy * (1.0 - wg), rel, a, n, r);

    // Under tree crowns the photo shows the canopy, not the ground: pine needles and leaf litter on sand there
    // (green.ts G channel away from lawns = crown cover).
    float under = uHasGreen > 0.5 ? smoothstep(0.3, 0.8, gr.g * smoothstep(1.2, 2.2, lawnD)) : 0.0;
    // ...except in the pinewoods and scrub (class map: the Mata Nacional das Dunas Litorais and its dunes).
    // Their floor is green (Commons photos of the Mata, 3D tiles): grasses and low Mediterranean scrub (white
    // broom, lentisk, rockrose, juniper) with pine needles in patches; bare sand only where the photo sees
    // it between the crowns (firebreaks, clearings, blowouts) and on the tracks (painted as dirt).
    float wild = max(1.0 - smoothstep(0.012, 0.04, distance(cls, uWildC[0])), 1.0 - smoothstep(0.012, 0.04, distance(cls, uWildC[1])));
    if (under > 0.001 || wild > 0.001) {
      Det df = detAT(p, 2.4, L_FOREST);
      float kU = under * (1.0 - wild);
      vec3 fl = mix(detMean(L_FOREST), detMean(L_SAND) * 0.55, 0.35) * mix(1.0, df.rel, 0.85) * (0.85 + 0.3 * macro);
      a = mix(a, fl, kU); n = mix(n, df.n, kU); r = mix(r, df.rough, kU);
      if (wild > 0.001) {
        float litter = smoothstep(0.55, 0.72, fbm3(p * 0.15 + 7.0)) * 0.7;
        vec3 cover = mix(vec3(0.026, 0.05, 0.013), vec3(0.058, 0.088, 0.022), fbm3(p * 0.45 + 3.0));
        // drier, greyer scrub in places
        cover = mix(cover, vec3(0.07, 0.078, 0.036), smoothstep(0.55, 0.8, fbm3(p * 0.07 + 31.0)) * 0.45);
        Det dy = detAT(p, 1.8, L_DRYGRASS);
        vec3 wf = mix(cover * mix(1.0, dy.rel, 0.85), vec3(0.088, 0.064, 0.038) * mix(1.0, df.rel, 0.85), litter) * (0.85 + 0.3 * macro);
        float kW = wild * (1.0 - sandy * (1.0 - under));
        a = mix(a, wf, kW); n = mix(n, mix(dy.n, df.n, litter), kW); r = mix(r, mix(dy.rough, df.rough, litter), kW);
      }
    }
    alb += a * wO; nrm += n * wO; rough += mix(0.8, 1.0, r) * wO;
  }
  if (wA > 0.003) {
    Det d = detAT(p, 3.0, L_ASPHALT);
    vec3 a = cls * 0.5 * d.rel * (0.85 + 0.3 * macro);
    alb += a * wA; nrm += d.n * 0.6 * wA; rough += mix(0.75, 0.95, d.rough) * wA;
  }
  if (wR > 0.003) {
    float dirt = mB.b;
    Det dc = detAT(p, 4.0, L_CONCRETE);
    Det dd = detAT(p, 3.0, L_DIRT);
    float rel = mix(dc.rel, dd.rel, dirt);
    vec3 a = cls * mix(1.0, rel, 0.8) * (0.85 + 0.3 * macro);
    vec2 n = mix(dc.n * 0.5, dd.n, dirt); float r = mix(0.85, mix(0.8, 1.0, dd.rough), dirt);
    // Sand/earth class paint (warm, unpaved) gets the same bare-lot ground as the photo-textured lots.
    float warm = smoothstep(0.02, 0.06, cls.r - cls.b) * (1.0 - smoothstep(0.0, 0.03, cls.g - cls.r));
    bareLot(p, dd, max(dirt, warm), rel, a, n, r);
    // Sand car parks (class 'lot', measured on the aerial) are pale grey-beige sand, not ochre earth: same
    // gravel, weeds and tyre tracks, lifted to their colour.
    float sandLot = 1.0 - smoothstep(0.012, 0.04, distance(cls, uLotC));
    a *= mix(vec3(1.0), uLotC * 0.88 / vec3(0.225, 0.168, 0.105), sandLot);
    alb += a * wR; nrm += n * wR; rough += r * wR;
  }
  // Lived-in paving (calçada, asphalt, plain paved classes): it was evenly clean everywhere. Big soft areas of
  // older, greyer stone (~20 m), metre-scale mottling, and dirt gathered at the foot of walls, kerbs and street
  // furniture (from the town's height map: within ~1.5 m of anything standing, with a ragged edge).
  float paved = wC + wA + wR;
  if (paved > 0.01) {
    float age = smoothstep(0.3, 0.75, fbm3(p * 0.05 + 3.0));
    float wf = mix(1.0, 0.82, age) * (0.92 + 0.16 * fbm3(p * 0.7 + 5.0));
    vec3 tint = mix(vec3(1.0), vec3(1.0, 0.97, 0.91), age);
    float foot = 0.0;
#ifdef SKYLIGHT
    foot = smoothstep(0.35, 2.5, slH(p) - vWp.y) * (0.55 + 0.45 * vn(p * 1.9 + 3.0));
    tint = mix(tint, vec3(0.93, 0.9, 0.82), foot);
    wf *= 1.0 - 0.32 * foot;
#endif
    alb *= mix(vec3(1.0), tint * wf, paved);
    rough = mix(rough, min(rough + 0.1 * foot, 1.0), paved);
  }
  gAlb = alb;
  gN = perturb(Ng, nrm);
  gRough = clamp(rough, 0.05, 1.0);
  gMetal = 0.0;
}
`;

export const VERT_PARS = /* glsl */ `varying vec3 vWp;\nvarying vec3 vNw;\n`;
export const VERT_MAIN = /* glsl */ `vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvNw = normalize(mat3(modelMatrix) * objectNormal);\n`;

type Shader = THREE.WebGLProgramParametersWithUniforms;

/** Wire a surface() into a MeshStandardMaterial shader: albedo, normal, roughness, metalness, lamp light. */
export function patchStandard(s: Shader, pars: string, extraVertPars = '', extraVertMain = '') {
  bindNight(s);
  s.uniforms.tDetail = groundShared.tDetail;
  s.uniforms.uDetailMean = groundShared.uDetailMean;
  bindWet(s);
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>\n${VERT_PARS}${extraVertPars}`)
    .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${VERT_MAIN}${extraVertMain}`);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\n${WET_GLSL}\n${LIB}\n${pars}`)
    .replace('#include <map_fragment>', 'surface();\ndiffuseColor.rgb = gAlb;')
    // Rain (ground/wet.ts): darker, glossier, puddles with ripples, dry under cover; mirrors clouds, town, lamps.
    .replace('#include <roughnessmap_fragment>', `vec3 wetA = gAlb;
wetSurface(vWp, normalize(vNw), wetA, gRough, gN);
diffuseColor.rgb *= wetA / max(gAlb, vec3(1e-5));
gAlb = wetA;
float roughnessFactor = gRough;`)
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
    .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vWp) * gAlb;')
    .replace('#include <lights_fragment_begin>', wetLightsBegin())
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${wetLights('vWp', 'gN')}`);
}
