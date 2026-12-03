// Rua Doutor Teófilo Braga's real paving (photos of the street): cream limestone tiles laid in cells
// outlined by rose-pink bands, a small ornament tile in each cell, and a cast-iron drain channel down the
// middle. Laid as a ribbon from facade to facade over the calçada ground, following the street, so the
// pattern stays aligned with it. Lit by the street lamps at night and darkened/glossy in the rain.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';
import { LAMP_GLSL, bindNight } from './lighting';
import { WET_GLSL, bindWet, wetLights, wetLightsBegin } from './ground/wet';

const NAME = /Te[oó]filo Braga/i;
const MAX_HALF = 7.5;
/** Asphalt half-width + kerb + 2.4 m sidewalk slab + 0.9 m ramp (ground/kerbs.ts), plus a little air. */
const ROAD_CLEAR = 3.6;

export function buildPaving(world: World, terrain: Terrain, inside: (x: number, z: number) => unknown): THREE.Mesh | null {
  // Only the pedestrian stretch (the west end of the street is an ordinary road with kerbs).
  const ways = world.roads.filter((r) => r.name && NAME.test(r.name) && !r.drivable);
  if (!ways.length) return null;
  const pos: number[] = [], uv: number[] = [], ind: number[] = [];
  const ACROSS = [-1, -0.5, 0, 0.5, 1];
  // Where the pedestrian street starts or ends on a road junction (the west end, where the street becomes a
  // road again), the tiles stop short of that road's asphalt and sidewalks instead of running in under them.
  const ends: number[] = [];
  for (const w of ways) ends.push(w.pts[0], w.pts[1], w.pts[w.pts.length - 2], w.pts[w.pts.length - 1]);
  const segs: number[][] = [];
  for (const r of world.roads) {
    if (!r.drivable) continue;
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3];
      let near = false;
      for (let e = 0; e < ends.length && !near; e += 2) near = segDist(ax, az, bx, bz, ends[e], ends[e + 1]) < 40;
      if (near) segs.push([ax, az, bx, bz, r.width / 2]);
    }
  }
  const nearRoad = (x: number, z: number) => segs.some(([ax, az, bx, bz, hw]) => segDist(ax, az, bx, bz, x, z) < hw + ROAD_CLEAR);
  let sCarry = 0, lastEnd: [number, number] | null = null;
  for (const w of ways) {
    const p = w.pts, n = p.length / 2;
    // continue the along coordinate where one way picks up from the last
    if (!lastEnd || Math.hypot(p[0] - lastEnd[0], p[1] - lastEnd[1]) > 0.5) sCarry = 0;
    // resample the centreline every metre
    const S: { x: number; z: number; tx: number; tz: number; s: number }[] = [];
    let s = sCarry;
    for (let i = 0; i < n - 1; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[i * 2 + 2], bz = p[i * 2 + 3];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-3) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, k = Math.max(1, Math.round(L));
      for (let j = 0; j < k; j++) { const f = j / k; S.push({ x: ax + (bx - ax) * f, z: az + (bz - az) * f, tx, tz, s: s + L * f }); }
      s += L;
      if (i === n - 2) S.push({ x: bx, z: bz, tx, tz, s });
    }
    sCarry = s; lastEnd = [p[(n - 1) * 2], p[(n - 1) * 2 + 1]];
    if (S.length < 2) continue;
    // smooth the tangents at the bends (mitre-like)
    for (let i = 1; i < S.length - 1; i++) {
      const a = S[i - 1], b = S[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      S[i].tx = (b.x - a.x) / l; S[i].tz = (b.z - a.z) / l;
    }
    // facade to facade: march out to the walls on each side
    const march = (x: number, z: number, nx: number, nz: number) => {
      for (let d = 0.3; d <= MAX_HALF; d += 0.1) if (inside(x + nx * d, z + nz * d)) return d - 0.03;
      return NaN;
    };
    const wl = S.map((q) => march(q.x, q.z, -q.tz, q.tx)), wr = S.map((q) => march(q.x, q.z, q.tz, -q.tx));
    const fill = (a: number[]) => {
      const ok = a.filter((v) => !Number.isNaN(v)).sort((x, y) => x - y);
      const med = ok.length ? ok[Math.floor(ok.length / 2)] : 3.2;
      // gaps (side streets) keep the street's usual width; spikes (door recesses) are cut back
      const out = a.map((v) => (Number.isNaN(v) ? med : Math.min(v, med + 0.6)));
      return out.map((v, i) => Math.min(v, out[Math.max(0, i - 1)] + 0.4, out[Math.min(out.length - 1, i + 1)] + 0.4));
    };
    const L = fill(wl), R = fill(wr);
    // trim the ends back to the first cross-section that is clear of every road's footprint
    const clear = (i: number) => {
      const q = S[i], nx = -q.tz, nz = q.tx;
      return !nearRoad(q.x, q.z) && !nearRoad(q.x + nx * L[i], q.z + nz * L[i]) && !nearRoad(q.x - nx * R[i], q.z - nz * R[i]);
    };
    let i0 = 0, i1 = S.length - 1;
    while (i0 < i1 && !clear(i0)) i0++;
    while (i1 > i0 && !clear(i1)) i1--;
    if (i1 - i0 < 1) continue;
    const base = pos.length / 3;
    for (let i = i0; i <= i1; i++) {
      const q = S[i], nx = -q.tz, nz = q.tx;
      for (const a of ACROSS) {
        const t = a < 0 ? a * R[i] : a * L[i];
        const x = q.x + nx * t, z = q.z + nz * t;
        pos.push(x, terrain.heightAt(x, z) + 0.022, z);
        uv.push(q.s, t);
      }
    }
    const C = ACROSS.length;
    for (let i = 0; i < i1 - i0; i++) for (let j = 0; j < C - 1; j++) {
      const a = base + i * C + j, b = a + C;
      ind.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  // make sure the faces point up whatever the way direction
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  let flip = 0;
  for (let i = 0; i < nrm.count; i++) flip += nrm.getY(i);
  if (flip < 0) { for (let i = 0; i < ind.length; i += 3) { const t = ind[i + 1]; ind[i + 1] = ind[i + 2]; ind[i + 2] = t; } g.setIndex(ind); g.computeVertexNormals(); }
  const mesh = new THREE.Mesh(g, pavingMaterial());
  mesh.name = 'teofilo-paving';
  mesh.receiveShadow = true;
  return mesh;
}

function segDist(ax: number, az: number, bx: number, bz: number, x: number, z: number): number {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  return Math.hypot(ax + dx * u - x, az + dz * u - z);
}

function pavingMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    bindWet(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSt; varying vec3 vPw;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvSt = uv;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
${LAMP_GLSL}
${WET_GLSL}
varying vec2 vSt; varying vec3 vPw;
float ph(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ph(i), ph(i + vec2(1, 0)), f.x), mix(ph(i + vec2(0, 1)), ph(i + vec2(1, 1)), f.x), f.y); }
// returns albedo (rgb) and roughness (a); gH = relief for the bump
float gH; float gMet;
vec4 paving(vec2 st, float fw) {
  float s = st.x, t = st.y, at = abs(t);
  gMet = 0.0;
  // cast-iron drain channel down the middle: frame + transverse slots
  if (at < 0.19) {
    float frame = step(0.15, at);
    float slot = smoothstep(0.35 - fw * 30.0, 0.35, abs(fract(s / 0.035) - 0.5)) ;
    vec3 iron = mix(vec3(0.045, 0.04, 0.035), vec3(0.11, 0.09, 0.075), pn(vec2(s * 3.0, t * 9.0)));
    iron *= mix(1.0, 0.25, (1.0 - slot) * (1.0 - frame));
    gH = mix(-0.6 * (1.0 - slot), 0.0, frame);
    gMet = 0.55;
    return vec4(iron, mix(0.55, 0.85, 1.0 - slot));
  }
  // cells: 2.4 m along; across from the drain to the facade in ~1.7 m bands
  float cs = s / 2.4, ct = (at - 0.19) / 1.7;
  float bandW = 0.1;
  float dS = abs(fract(cs + 0.5) - 0.5) * 2.4, dT = abs(fract(ct + 0.5) - 0.5) * 1.7;
  float edge = at < 0.32 ? 1.0 : 0.0;   // pink border along the drain
  float pink = max(1.0 - smoothstep(bandW * 0.5 - fw, bandW * 0.5 + fw, min(dS, dT)), edge);
  // limestone tiles 0.4 m, running bond, colour per tile
  vec2 tp = vec2(s / 0.4, (at - 0.19) / 0.4);
  tp.x += 0.5 * step(1.0, mod(floor(tp.y), 2.0));
  vec2 ti = floor(tp), tf = fract(tp);
  float grout = 1.0 - smoothstep(0.012 - fw * 2.5, 0.012 + fw * 2.5, min(min(tf.x, 1.0 - tf.x), min(tf.y, 1.0 - tf.y)) * 0.4);
  float h = ph(ti + floor(cs) * 7.0);
  vec3 tile = mix(vec3(0.62, 0.55, 0.42), vec3(0.72, 0.66, 0.53), h) * (0.93 + 0.12 * pn(st * 3.1));
  // worn traffic lane: slightly darker and polished in the middle third
  tile *= mix(1.0, 0.94, smoothstep(2.6, 0.8, at));
  vec3 rose = mix(vec3(0.46, 0.25, 0.24), vec3(0.54, 0.31, 0.29), ph(ti * 1.7)) * (0.94 + 0.1 * pn(st * 4.0));
  // ornament tile in the middle of each cell: a rose diamond with a cream centre
  vec2 cc = vec2((fract(cs) - 0.5) * 2.4, (fract(ct) - 0.5) * 1.7);
  float dia = abs(cc.x) + abs(cc.y);
  float orn = (1.0 - smoothstep(0.2 - fw, 0.2 + fw, dia)) * (at > 0.6 ? 1.0 : 0.0);
  float ornIn = 1.0 - smoothstep(0.1 - fw, 0.1 + fw, dia);
  vec3 c = mix(tile, rose, max(pink, orn * (1.0 - ornIn)));
  c *= mix(1.0, 0.55, grout * (1.0 - pink));
  // grime in the corners by the walls, gum spots and stains
  c *= 0.9 + 0.1 * pn(st * 0.35) ;
  c *= 1.0 - 0.25 * step(0.985, ph(floor(st * 6.0))) * (1.0 - pink);
  gH = -grout * 0.5 - pink * 0.05;
  return vec4(c, mix(0.62, 0.78, ph(ti)) + grout * 0.15);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float fw = max(fwidth(vSt.x), fwidth(vSt.y));
  vec4 pv = paving(vSt, fw);
  diffuseColor.rgb = pv.rgb;
  // rain (ground/wet.ts): water runs to the drain, so puddles sit along it, never on the grating
  gPuddleBias = abs(vSt.y) < 0.19 ? -1.0 : 0.6 * (1.0 - smoothstep(0.2, 1.0, abs(vSt.y)));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pv.a;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMet;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    // derivative bump: grout lines and drain slots sit a few millimetres down
    vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
    float hx = dFdx(gH) * 0.004, hy = dFdy(gH) * 0.004;
    vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
    float det = dot(dpdx, r1);
    vec3 grad = sign(det) * (hx * r1 + hy * r2);
    normal = normalize(abs(det) * normal - grad);
  }
  vec3 wetNw = inverseTransformDirection(normal, viewMatrix);
  wetSurface(vPw, inverseTransformDirection(nonPerturbedNormal, viewMatrix), diffuseColor.rgb, roughnessFactor, wetNw);
  normal = normalize((viewMatrix * vec4(wetNw, 0.0)).xyz);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vPw) * diffuseColor.rgb;')
      .replace('#include <lights_fragment_begin>', wetLightsBegin())
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${wetLights('vPw', 'wetNw')}`);
  };
  m.customProgramCacheKey = () => 'vila-paving';
  return m;
}
