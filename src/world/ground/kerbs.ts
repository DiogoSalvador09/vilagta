// Kerbs and raised sidewalks along town roads. Real geometry: a limestone kerb (13 cm vertical face,
// small bevel, 16 cm top) on each edge of every urban road ribbon, and a 2.4 m calçada sidewalk slab
// behind it that ramps back down to the terrain. Kerbs are cut exactly (CPU, against the other roads'
// asphalt) so junction mouths stay open; slabs are cut per pixel by the asphalt SDF in the ground shader.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import { patchStandard } from './glsl';
import { LIFT, mitres, type Network } from './network';

const KERB_H = 0.13;
const KERB_TOP = 0.16;
const WALK0 = 2.4;
const RAMP = 0.9;
const STEP = 0.5;

export interface KerbBuild { kerbs: THREE.Mesh; slabs: THREE.Mesh; collider: { verts: Float32Array; idx: Uint32Array } }

/** The shader drops slab pixels closer than this to any asphalt (glsl.ts, uSlab); the collider follows it. */
const SLAB_CUT = 0.14;

export function buildKerbs(net: Network, terrain: Terrain, slabMaterial: THREE.Material, isPedestrian: (x: number, z: number) => boolean = () => false): KerbBuild {
  const kp: number[] = [], ku: number[] = [], ki: number[] = [];
  const sp: number[] = [], si: number[] = [];
  // Collider: the kerb faces as drawn, plus the slab top and ramp, cut where the drawn slab is cut.
  const cp: number[] = [], ci: number[] = [];

  net.roads.forEach((r, ri) => {
    if (!net.urban[ri]) return;
    const p = r.pts, n = p.length / 2;
    const half = r.width / 2, lift = LIFT[r.cls] ?? 0.04;
    // the EN125's pavement holds the red cycle lane (en125Lane.ts, 0.3-2.3 m behind the kerb) and ~2 m of calçada beyond:
    // a 2.4 m slab ramped down right behind the lane, leaving it a raised strip (Diogo, 10 Dec: "some parts of the
    // ciclovia are raised"; data/audit/lane-raise.mjs: 219 of 964 lane points proud of the ground beside them)
    const WALK = (r.cls === 'primary' && r.name === 'Avenida Fernando Salgueiro Maia') || r.name === 'Avenida Municipio de Playa' ? 4.3 : WALK0;
    const mt = mitres(p);
    for (const side of [-1, 1]) {
      const at = (seg: number, t: number) => {
        const a = mt[seg], b = mt[seg + 1];
        const cx = p[seg * 2] + (p[seg * 2 + 2] - p[seg * 2]) * t, cz = p[seg * 2 + 1] + (p[seg * 2 + 3] - p[seg * 2 + 1]) * t;
        const vx = (a.nx * a.k + (b.nx * b.k - a.nx * a.k) * t) * side, vz = (a.nz * a.k + (b.nz * b.k - a.nz * a.k) * t) * side;
        return { cx, cz, vx, vz };
      };
      const keep = (seg: number, t: number) => {
        const s = at(seg, t);
        const x = s.cx + s.vx * (half + 0.08), z = s.cz + s.vz * (half + 0.08);
        // ...and not where the slab (centre ~1.3 m behind the kerb) would sit on a pedestrian area.
        const sx = s.cx + s.vx * (half + 1.3), sz = s.cz + s.vz * (half + 1.3);
        return net.inTown(x, z) && net.sdfOthers(x, z, ri) > 0.12 && !terrain.isWater(x, z) && !isPedestrian(sx, sz);
      };
      // Walk the edge, collecting runs of kept samples (bisecting the cut points).
      const runs: { seg: number; t: number }[][] = [];
      let run: { seg: number; t: number }[] | null = null;
      for (let seg = 0; seg < n - 1; seg++) {
        const len = Math.hypot(p[seg * 2 + 2] - p[seg * 2], p[seg * 2 + 3] - p[seg * 2 + 1]);
        const steps = Math.max(1, Math.ceil(len / STEP));
        let prevT = 0, prevK = keep(seg, 0);
        if (seg === 0 && prevK) { run = [{ seg, t: 0 }]; runs.push(run); }
        for (let k = 1; k <= steps; k++) {
          const t = k / steps, kk = keep(seg, t);
          if (kk !== prevK) {
            let lo = prevT, hi = t;
            for (let b = 0; b < 7; b++) { const m = (lo + hi) / 2; if (keep(seg, m) === prevK) lo = m; else hi = m; }
            const tc = prevK ? lo : hi;
            if (prevK) { run!.push({ seg, t: tc }); run = null; }
            else { run = [{ seg, t: tc }]; runs.push(run); }
          }
          if (kk && run) run.push({ seg, t });
          prevT = t; prevK = kk;
        }
      }
      for (const raw of runs) {
        if (raw.length < 2) continue;
        // Keep a row every ~2 m (the terrain grid), at polyline vertices and at the cut ends.
        const rn: typeof raw = [];
        let acc = 0;
        for (let i = 0; i < raw.length; i++) {
          if (i > 0) { const a = at(raw[i - 1].seg, raw[i - 1].t), b = at(raw[i].seg, raw[i].t); acc += Math.hypot(b.cx - a.cx, b.cz - a.cz); }
          if (i === 0 || i === raw.length - 1 || raw[i].t === 1 || acc >= 2) { rn.push(raw[i]); acc = 0; }
        }
        // Kerb: three faces (vertical, bevel, top), each its own strip so the edges stay sharp.
        const faces: [number, number, number, number][] = [[0, -0.04, 0, KERB_H - 0.025], [0, KERB_H - 0.025, 0.025, KERB_H], [0.025, KERB_H, KERB_TOP, KERB_H]];
        let dist = 0, px0 = 0, pz0 = 0;
        const frames = rn.map((s, i) => {
          const f = at(s.seg, s.t);
          if (i > 0) dist += Math.hypot(f.cx - px0, f.cz - pz0);
          px0 = f.cx; pz0 = f.cz;
          return { ...f, dist };
        });
        faces.forEach(([o0, y0, o1, y1], fi) => {
          const base = kp.length / 3;
          for (const f of frames) {
            for (const [o, y, v] of [[o0, y0, fi], [o1, y1, fi + 1]] as const) {
              const x = f.cx + f.vx * (half + o), z = f.cz + f.vz * (half + o);
              kp.push(x, terrain.heightAt(x, z) + lift + y, z);
              ku.push(f.dist, v / 3);
            }
          }
          for (let i = 0; i < frames.length - 1; i++) {
            const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
            // Winding so faces point away from the road centre on either side.
            if (side > 0) ki.push(a, b, c, b, d, c); else ki.push(a, c, b, b, c, d);
          }
        });
        // Collider for the slab: same profile as drawn, but cut against the other roads' asphalt on the
        // fine (0.5 m) samples so a junction mouth never gets an invisible step. Kept cells are merged
        // into ~2 m quads (the terrain grid) to keep the triangle count down.
        const fine = raw.map((s) => at(s.seg, s.t));
        const bands: [number, number, number, number][] = [[SLAB_CUT, KERB_H - 0.002, WALK, KERB_H - 0.002], [WALK, KERB_H - 0.002, WALK + RAMP, -lift + 0.004]];
        for (const [o0, y0, o1, y1] of bands) {
          const clear = (f: { cx: number; cz: number; vx: number; vz: number }, o: number) =>
            net.sdfOthers(f.cx + f.vx * (half + o), f.cz + f.vz * (half + o), ri) >= SLAB_CUT;
          const ok = fine.map((f) => clear(f, o0) && clear(f, (o0 + o1) / 2) && clear(f, o1));
          let i = 0;
          while (i < fine.length - 1) {
            if (!(ok[i] && ok[i + 1])) { i++; continue; }
            let j = i + 1;
            while (j < fine.length - 1 && ok[j + 1]) j++;
            // fine[i..j] is a run of kept cells: rows at i, every >= 2 m, and j.
            const rows = [i];
            let acc = 0;
            for (let k = i + 1; k <= j; k++) {
              acc += Math.hypot(fine[k].cx - fine[k - 1].cx, fine[k].cz - fine[k - 1].cz);
              if (k === j || acc >= 2) { rows.push(k); acc = 0; }
            }
            for (let r = 0; r < rows.length - 1; r++) {
              const b0 = cp.length / 3;
              for (const k of [rows[r], rows[r + 1]]) for (const [o, y] of [[o0, y0], [o1, y1]] as const) {
                const x = fine[k].cx + fine[k].vx * (half + o), z = fine[k].cz + fine[k].vz * (half + o);
                cp.push(x, terrain.heightAt(x, z) + lift + y, z);
              }
              ci.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2);
            }
            i = j;
          }
        }
        // Sidewalk slab: flat top behind the kerb, then a short ramp down to the ground.
        const prof: [number, number][] = [[0.1, KERB_H - 0.002], [WALK, KERB_H - 0.002], [WALK + RAMP, -lift + 0.004]];
        const sbase = sp.length / 3;
        for (const f of frames) for (const [o, y] of prof) {
          const x = f.cx + f.vx * (half + o), z = f.cz + f.vz * (half + o);
          sp.push(x, terrain.heightAt(x, z) + lift + y, z);
        }
        for (let i = 0; i < frames.length - 1; i++) for (let j = 0; j < 2; j++) {
          const a = sbase + i * 3 + j, b = a + 1, c = a + 3, d = a + 4;
          if (side > 0) si.push(a, b, c, b, d, c); else si.push(a, c, b, b, c, d);
        }
      }
    }
  });

  // The kerb faces join the collider as drawn (they are already cut exactly).
  const kb = cp.length / 3;
  for (const v of kp) cp.push(v);
  for (const i of ki) ci.push(i + kb);

  const kg = new THREE.BufferGeometry();
  kg.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3));
  kg.setAttribute('kuv', new THREE.Float32BufferAttribute(ku, 2));
  kg.setIndex(ki);
  kg.computeVertexNormals();
  const kerbs = new THREE.Mesh(kg, kerbMaterial());
  kerbs.castShadow = true; kerbs.receiveShadow = true; kerbs.name = 'kerbs';

  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  sg.setIndex(si);
  sg.computeVertexNormals();
  const slabs = new THREE.Mesh(sg, slabMaterial);
  slabs.receiveShadow = true; slabs.name = 'sidewalks';
  return { kerbs, slabs, collider: { verts: new Float32Array(cp), idx: new Uint32Array(ci) } };
}

// Grey speckled granite, as the town's kerbs are (Poly Haven "Granite Tile 03", CC0): one of its tiles per 0.9 m
// kerb block, so the joints fall on the blocks'.
let granite: THREE.Texture | null = null;
function graniteTex(): THREE.Texture {
  if (!granite) {
    granite = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}assets/tex/granite/diff.jpg`);
    granite.colorSpace = THREE.SRGBColorSpace; granite.wrapS = granite.wrapT = THREE.RepeatWrapping; granite.anisotropy = 8;
  }
  return granite;
}

function kerbMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tGranite = { value: graniteTex() };
    patchStandard(s, /* glsl */ `
uniform sampler2D tGranite;
varying vec2 vKuv;
void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p); gFp = max(length(gDx), length(gDy));
  vec3 Ng = normalize(vNw);
  float along = vKuv.x, v = vKuv.y;            // v: 0 bottom of face .. 1 back of top
  float blk = floor(along / 0.9);
  float hb = h12(vec2(blk, floor(p.x * 0.1) + floor(p.y * 0.1) * 7.0));
  // the texture holds 3 x 3 tiles: this block's tile is picked by its hash, 0.3 m of face + top fits in one
  vec2 guv = vec2((along - blk * 0.9) / 2.7 + floor(hb * 3.0) / 3.0, v * 0.11 + 0.11 + floor(fract(hb * 7.0) * 3.0) / 3.0);
  vec3 gt = texture2D(tGranite, guv).rgb;
  float gl = dot(gt, vec3(0.299, 0.587, 0.114));
  vec3 c = mix(vec3(gl), gt, 0.2) * mix(1.35, 1.6, hb);   // grey, a little of the stone's warmth left
  Det d = detS(vec2(along, vWp.y * 3.0 + v), 0.9, L_CONCRETE);
  c *= mix(1.0, d.rel, 0.25);
  // Grime: tyre rubber and gutter dirt low on the face, dust on top.
  float low = 1.0 - smoothstep(0.0, 0.45, v);
  c *= mix(1.0, 0.45 + 0.25 * vn(vec2(along * 0.7, 0.0)), low);
  c *= 0.85 + 0.25 * fbm3(vec2(along * 0.5, v * 2.0 + p.x * 0.1));
  // Block joints.
  float j = abs(fract(along / 0.9 + 0.5) - 0.5) * 0.9;
  float jm = 1.0 - smoothstep(0.004, 0.004 + gFp, j);
  c = mix(c, vec3(0.06), jm * 0.8);
  gAlb = c;
  gN = normalize(Ng + vec3(d.n.x, 0.0, d.n.y) * 0.25);
  gRough = mix(0.65, 0.9, d.rough) + jm * 0.1;
  gMetal = 0.0;
}`, 'attribute vec2 kuv;\nvarying vec2 vKuv;\n', 'vKuv = kuv;\n');
  };
  return m;
}
