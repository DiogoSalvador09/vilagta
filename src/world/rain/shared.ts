// State shared by the rain pieces (streaks, splashes, the occlusion map) and the wet-ground shaders: time,
// intensity, wind, the lights near the camera (lamp heads, the car's headlights) and the top-down map of what
// the rain lands on.
import * as THREE from 'three';

/** Street lamps that light the rain (and, wet, reflect in the street): the best ones around the camera. */
export const RAIN_LAMPS = 12;
/** Headlight beams that light the rain. */
export const RAIN_SPOTS = 2;

// Until the first occlusion render: "nothing here" (depth 1 = the bottom of the map: the rain falls to the water level).
const noOcc = new THREE.DataTexture(new Float32Array([1]), 1, 1, THREE.RedFormat, THREE.FloatType);
noOcc.needsUpdate = true;
const noPrev = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
noPrev.needsUpdate = true;

/** The rain clouds as the sky dome draws them (sky.ts), linear: overhead and at the horizon (times the sky's
 *  gain), and the glow of the town's lights on the cloud base at night (times the night factor x rainLook.glow). */
export const RAIN_LID = { zenith: [0.3, 0.32, 0.35], horizon: [0.48, 0.5, 0.53], glow: [0.024, 0.018, 0.013] } as const;

/** The rain's look at night and its haze (tests reach it as __vila.rain.look). The friend, 4 Dec: a rainy night went
 *  near black where the street lamps don't reach, and the rain's haze was "foggy as fuck ... dim it down a bit".
 *  glow: the town's lights on the cloud base (x RAIN_LID.glow: the sky, the fog, what wet ground mirrors);
 *  nightFill: the light that glow sheds on the town from above (taking over from the moon and the clear sky): the
 *  dim streets now sit at ~80% of a clear night's brightness in the rain (they were at ~55%);
 *  haze: how much the rain thickens the fog (x the sky's density at full cloud and downpour; was 30: a storm's
 *  daytime haze was half way at 90 m, now at ~145 m). */
export const rainLook = { glow: 1.8, nightFill: 0.28, haze: 18 };

/** The haze the lamp halos see (written by rain.ts weather() every frame, read by lamps.ts): the dry sky's density, and
 *  the rain's extinction per metre on top. Lights shine through rain far beyond where unlit things fade (the haze
 *  above is tuned to swallow buildings within a few hundred metres): Ayamonte's lights, 1.5-2 km off, stay a dim
 *  string over the river in rain, fade in heavy rain and are gone in a storm (the friend, 5 Dec: "we can see ayamonte
 *  lights from the marina, we cant see that if we have rain"). base null: no rain system yet (use the scene's fog). */
export const lampFog = { base: null as number | null, ext: 0 };

/** The cloud lid colour overhead (up = 1) or at the horizon (up = 0), for a sky gain and night factor. */
export function rainLid(out: THREE.Vector3, up: number, gain: number, night: number): THREE.Vector3 {
  const Z = RAIN_LID.zenith, H = RAIN_LID.horizon, G = RAIN_LID.glow, n = night * rainLook.glow;
  return out.set(
    (H[0] + (Z[0] - H[0]) * up) * gain + G[0] * n,
    (H[1] + (Z[1] - H[1]) * up) * gain + G[1] * n,
    (H[2] + (Z[2] - H[2]) * up) * gain + G[2] * n,
  );
}

const v3s = (n: number) => Array.from({ length: n }, () => new THREE.Vector3());
const v4s = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());

export const rainUniforms = {
  /** Seconds, wrapped every hour (positions are computed from it). */
  uRainTime: { value: 0 },
  /** 0 dry .. 1 full rain (eased). */
  uRain: { value: 0 },
  /** Drop size (1 = a downpour's 3-6 mm; a drizzle's are a few tenths of that) and the seconds of fall at a
   *  downpour's speed so far (integrated: drops slow down in light rain without jumping). */
  uRainDrop: { value: 1 },
  uRainFall: { value: 0 },
  /** How full the puddles are: 0 none .. 1 after a couple of minutes of rain (nightUniforms.uWet is the film). */
  uPuddle: { value: 0 },
  /** Wind velocity (m/s, x/z) and how far it has carried the rain so far (m). */
  uRainWind: { value: new THREE.Vector2(1.6, 0.6) },
  uRainWindOff: { value: new THREE.Vector2() },
  /** Smoothed camera velocity: streaks are drawn with the motion blur the eye would see. */
  uRainCamVel: { value: new THREE.Vector3() },
  /** Top-down depth map of the static town around the camera. */
  tRainOcc: { value: noOcc as THREE.Texture },
  /** Map centre x, centre z, span (m), camera height (y). */
  uRainOcc: { value: new THREE.Vector4(0, 0, 96, 1000) },
  uRainOccFar: { value: 2000 },
  uWaterY: { value: -3.4 },
  /** Lamp heads: position, and colour x luminous intensity (0 when off). */
  uRainLampP: { value: v3s(RAIN_LAMPS) },
  uRainLampC: { value: v3s(RAIN_LAMPS) },
  /** Headlights: position + cos(outer angle), direction + cos(inner angle), colour x intensity. */
  uRainSpotP: { value: v4s(RAIN_SPOTS) },
  uRainSpotD: { value: v4s(RAIN_SPOTS) },
  uRainSpotC: { value: v3s(RAIN_SPOTS) },
  /** What a drop shows by itself: the sky it refracts (linear). */
  uRainAmb: { value: new THREE.Vector3() },
  /** Pixels per radian on screen (thin streaks fade instead of shimmering). */
  uRainPx: { value: 600 },
  /** The scene's FogExp2 density. */
  uRainFog: { value: 0 },
  /** How far the streak box reaches under the eye: just below the ground, so no drop is spent underground. */
  uRainBelow: { value: 3 },
  /** The rain clouds overhead and at the horizon (linear, with the sky's gain): what wet ground mirrors. */
  uRainSkyZ: { value: new THREE.Vector3() },
  uRainSkyH: { value: new THREE.Vector3() },
  /** A wall in the rain light, for mirrored walls last frame didn't show. */
  uRainWall: { value: new THREE.Vector3() },
  /** Last frame's lit picture (half resolution, mipmapped), its camera's view-projection, and 1 when it is fresh. */
  tRainPrev: { value: noPrev as THREE.Texture },
  uRainPrevVP: { value: new THREE.Matrix4() },
  uRainPrevK: { value: 0 },
};

export const RAIN_GLSL = /* glsl */ `
#define RAIN_LAMPS ${RAIN_LAMPS}
#define RAIN_SPOTS ${RAIN_SPOTS}
uniform float uRainTime; uniform float uRain; uniform float uRainDrop; uniform float uRainFall;
uniform vec2 uRainWind; uniform vec2 uRainWindOff; uniform vec3 uRainCamVel;
uniform highp sampler2D tRainOcc; uniform vec4 uRainOcc; uniform float uRainOccFar; uniform float uWaterY;
uniform vec3 uRainLampP[RAIN_LAMPS]; uniform vec3 uRainLampC[RAIN_LAMPS];
uniform vec4 uRainSpotP[RAIN_SPOTS]; uniform vec4 uRainSpotD[RAIN_SPOTS]; uniform vec3 uRainSpotC[RAIN_SPOTS];
uniform vec3 uRainAmb; uniform float uRainPx; uniform float uRainFog; uniform float uRainBelow;

vec2 rh22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }

// Height where the rain stops at (x, z): ground, roof, awning, umbrella, or the river.
float rainSurface(vec2 xz) {
  vec2 uv = vec2(0.5 + (xz.x - uRainOcc.x) / uRainOcc.z, 0.5 - (xz.y - uRainOcc.y) / uRainOcc.z);
  float d = textureLod(tRainOcc, clamp(uv, 0.0, 1.0), 0.0).r;
  return max(uRainOcc.w - d * uRainOccFar, uWaterY);
}

// Light a drop sends to the eye: the sky it refracts, and the lamps and headlights near it. Water drops throw
// most light forward (a lamp right behind a drop makes it glint), a little everywhere else.
vec3 rainLight(vec3 p, vec3 toEye) {
  vec3 c = uRainAmb;
  for (int i = 0; i < RAIN_LAMPS; i++) {
    vec3 L = uRainLampP[i] - p;
    float d2 = dot(L, L);
    float cs = max(dot(-L * inversesqrt(d2), toEye), 0.0);
    float cs2 = cs * cs, cs4 = cs2 * cs2;
    c += uRainLampC[i] * (0.1 + 0.8 * cs2 + 3.0 * cs4 * cs4) / (d2 + 0.8);
  }
  for (int i = 0; i < RAIN_SPOTS; i++) {
    vec3 L = uRainSpotP[i].xyz - p;
    float d2 = dot(L, L);
    vec3 l = L * inversesqrt(d2);
    float cone = smoothstep(uRainSpotP[i].w, uRainSpotD[i].w, dot(-l, uRainSpotD[i].xyz));
    float cs = dot(-l, toEye);
    c += uRainSpotC[i] * cone * (0.35 + 0.45 * max(-cs, 0.0) + 2.0 * pow(max(cs, 0.0), 8.0)) / (d2 + 1.0);
  }
  return c;
}
`;
