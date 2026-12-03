// The riverfront quay: a dressed-stone wall where the town meets the Guadiana (top at the surveyed promenade level), with a
// granite coping, a tide stain at the waterline, a paved apron that hides the terrain's soft bank, railings
// along the promenades and cast-iron mooring bitts on the working quay north of the ferry. Traced along the
// river polygon the terrain is cut from; the rip-rap / sand beach between the commercial quay and the ferry
// (photo) is left alone.
import * as THREE from 'three';
import { WATER_LEVEL, type Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, beam, paintMat, stoneMat, trs } from './kit';

interface Run { pts: number[]; railing: boolean; bitts: boolean; gaps?: number[]; white?: boolean; riprap?: boolean }

const RUNS: Run[] = [
  // Commercial quay (Avenida da República north), working edge with bitts.
  { pts: [99.9, -642, 139.1, -388], railing: false, bitts: true },
  // Ferry terminal -> marina north quay -> marina west quay (promenade).
  { pts: [157.3, -262.5, 157.6, -260.7, 157.8, -259.4, 160.9, -225.3, 160, -215.9, 161.4, -209.1, 163, -203.1, 102.3, -186.7, 85.6, -182.2, 161.5, 99], railing: true, bitts: false, gaps: [101.4, -187.3, 2.4, 157.4, -261.2, 3.2], white: true },
  // (findings_river fixes[3], photos 89/92/200/222/198/419/24, 2007-2019: the marina railing is WHITE tubular steel,
  //  round posts every ~1.8-2 m, a top rail at ~1.05 m and one mid rail at ~0.5 m.)
  // South of the marina: the riverside garden promenade.
  { pts: [188, 100, 197.8, 129.5, 198.8, 133.1, 225.2, 214.1], railing: true, bitts: false },
  // South of the Clube Naval (findings_river fixes[4], photos 215/197/203/152/163/211/220 + the pale boulder band
  // on the 2023 ortho): no railing and no dressed wall, a plain concrete coping over a rip-rap slope of pale
  // limestone boulders (0.5-1.2 m) running 4-6 m down into the river, from (225,214) to (307,690).
  { pts: [225.2, 214.1, 226.3, 217.9, 236.5, 250.9, 298.6, 465.6, 305.4, 644.1, 307.2, 690], railing: false, bitts: false, riprap: true },
];

/** A round tube between two points (white tubular railings). */
const _tUp = new THREE.Vector3(0, 1, 0);
function tube(a: THREE.Vector3, c: THREE.Vector3, r: number): THREE.BufferGeometry {
  const d = new THREE.Vector3().subVectors(c, a), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, 6, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_tUp, d.normalize()));
  g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
  return g;
}

const CHUNK = 4; // metres of quay per height sample

/**
 * The surveyed land level behind the quay at (x, z): walk inland from the wall until the terrain stops
 * climbing out of the river bank. `width` is how far that is (the apron covers it), `level` the height there.
 */
function landBehind(terrain: Terrain, x: number, z: number, nx: number, nz: number): { level: number; width: number } {
  const h = (d: number) => terrain.heightAt(x - nx * d, z - nz * d);
  let d = 2;
  while (d < 9 && h(d + 1.5) - h(d) > 0.08) d += 0.5;
  return { level: h(d), width: d + 0.3 };
}
/** `promenadeTop`: the ground's calçada material (with the promenade waves); along the promenade quays the
 *  apron is paved with it right up to the coping, as one continuous surface, instead of dressed stone. */
export function buildQuay(terrain: Terrain, phys: Physics, promenadeTop?: THREE.Material): THREE.Group {
  const b = new Batch();
  const wall = stoneMat('#b7ae9c', true, 0.9);
  const coping = stoneMat('#d2cbbb', false, 0.75);
  const stain = stoneMat('#56604f', false, 0.95);
  const apron = stoneMat('#cfc8b7', true, 0.85);
  const skirt = stoneMat('#cfc8b7', true, 0.85);
  skirt.side = THREE.DoubleSide;
  const topPos: number[] = [];
  const railM = paintMat('#2d3b37', 0.45, 0.55);
  const railW = paintMat('#f3f1ec', 0.35, 0.3);
  const concrete = stoneMat('#bdb8ac', false, 0.92);
  // rip-rap boulders: one InstancedMesh for the whole slope
  const rocks: THREE.Matrix4[] = [];
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const iron = paintMat('#1d1e1f', 0.6, 0.5);
  b.setUV(wall, 1.2); b.setUV(apron, 1.2); b.setUV(stain, 2);
  const R = phys.R;
  const up = new THREE.Vector3(0, 1, 0);

  for (const run of RUNS) {
    const p = run.pts;
    const inGap = (x: number, z: number) => {
      const g = run.gaps ?? [];
      for (let i = 0; i < g.length; i += 3) if (Math.hypot(x - g[i], z - g[i + 1]) < g[i + 2]) return true;
      return false;
    };
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.3) continue;
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      // Outward (water-side) normal.
      let nx = -uz, nz = ux;
      const mx0 = (ax + bx) / 2, mz0 = (az + bz) / 2;
      if (!terrain.isWater(mx0 + nx * 5, mz0 + nz * 5) && terrain.isWater(mx0 - nx * 5, mz0 - nz * 5)) { nx = -nx; nz = -nz; }
      const ry = -Math.atan2(uz, ux);
      const q = new THREE.Quaternion().setFromAxisAngle(up, ry);
      // The quay follows the surveyed land behind it (LiDAR), piece by piece: the top sits at the level of
      // the promenade, and the apron covers only the soft bank between the wall and that level.
      const n = Math.max(1, Math.round(len / CHUNK));
      const land = Array.from({ length: n }, (_, c) => {
        const sm = ((c + 0.5) / n) * len;
        return landBehind(terrain, ax + ux * sm, az + uz * sm, nx, nz);
      });
      const lv = land.map((_, c) => (land[Math.max(0, c - 1)].level + 2 * land[c].level + land[Math.min(n - 1, c + 1)].level) / 4);
      const levelAt = (s: number) => lv[Math.min(n - 1, Math.max(0, Math.floor((s / len) * n)))];
      // Promenade quays: the calçada (with its waves) runs over the apron right up to the coping.
      const cal = (run.railing || !!run.riprap) && !!promenadeTop;
      const awOf = (c: number) => Math.max(0.6, land[c].width - 0.9 + 0.3);
      const edgeL = (k: number) => (k <= 0 ? lv[0] : k >= n ? lv[n - 1] : (lv[k - 1] + lv[k]) / 2);

      for (let c = 0; c < n; c++) {
        const L = lv[c], W = land[c].width;
        // Overlap the outer corners like before; inner joins only touch.
        const s0 = (c / n) * len - (c === 0 ? 0.45 : 0.01), s1 = ((c + 1) / n) * len + (c === n - 1 ? 0.45 : 0.01);
        const ext = s1 - s0, sm = (s0 + s1) / 2;
        const mx = ax + ux * sm, mz = az + uz * sm;
        const at = (off: number) => [mx - nx * off, mz - nz * off] as const;
        // Wall body (outer face on the edge, from below the waterline up to the coping), stain band, coping, apron.
        const wTop = L + 0.1, wBot = WATER_LEVEL - 0.5;
        let [x, z] = at(0.45);
        if (run.riprap) {
          // concrete coping + a shallow core under it; boulders tumble from its foot into the river
          b.add(concrete, new THREE.BoxGeometry(ext, 0.9, 0.9), trs(x, L + 0.1 - 0.45, z, ry));
          const top = L - 0.25, foot = WATER_LEVEL - 1.0;
          for (let s = s0; s < s1; s += 0.85) {
            for (let o = 0.2; o < 5.6; o += 0.75 + rnd() * 0.3) {
              const t = Math.min(1, o / 5.2), k = 0.5 + rnd() * 0.65;
              const ox = ax + ux * (s + rnd() * 0.5) + nx * o, oz = az + uz * (s + rnd() * 0.5) + nz * o;
              const yy = top + (foot - top) * t + (rnd() - 0.5) * 0.25;
              rocks.push(trs(ox, yy, oz, rnd() * 6.28, k * (0.9 + rnd() * 0.5), k * (0.55 + rnd() * 0.35), k * (0.8 + rnd() * 0.4), rnd() * 0.5, rnd() * 0.5));
            }
          }
        } else {
          b.add(wall, new THREE.BoxGeometry(ext, wTop - wBot, 0.9), trs(x, (wTop + wBot) / 2, z, ry));
          [x, z] = at(-0.02);
          b.add(stain, new THREE.BoxGeometry(ext, 0.75, 0.06), trs(x, WATER_LEVEL + 0.22, z, ry));
          [x, z] = at(0.4);
          b.add(coping, new THREE.BoxGeometry(ext, 0.22, 1.0), trs(x, L + 0.06, z, ry));
        }
        // Apron: flush with the promenade (top 1 cm above it), deep enough to close off the bank below.
        // Under the calçada top it stays just below it (the top is a continuous surface over the chunks).
        const aw = awOf(c), aTop = cal ? Math.min(edgeL(c), edgeL(c + 1), L) - 0.03 : L + 0.01;
        let lo = aTop - 0.3;
        for (let d = 1; d <= W; d += 1) lo = Math.min(lo, terrain.heightAt(mx - nx * d, mz - nz * d) - 0.05);
        [x, z] = at(0.9 + aw / 2);
        b.add(apron, new THREE.BoxGeometry(ext - 0.0, aTop - lo, aw), trs(x, (aTop + lo) / 2, z, ry));
        // Colliders: the apron's walkable top, and the wall's top (a kerb on the working quay, a
        // railing-height barrier on the promenades).
        phys.world.createCollider(R.ColliderDesc.cuboid(ext / 2, 0.15, aw / 2).setTranslation(x, aTop - 0.15, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
        const hh = run.railing ? 0.6 : 0.3;
        const [cx, cz] = at(0.35);
        phys.world.createCollider(R.ColliderDesc.cuboid(ext / 2, hh, 0.35).setTranslation(cx, L + 0.15 + hh - 0.3, cz).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
      }

      if (cal) {
        // One strip per quay segment: heights meet at the chunk joins (no steps), widths take the wider chunk.
        const P = (s: number, off: number, y: number) => new THREE.Vector3(ax + ux * s - nx * off, y, az + uz * s - nz * off);
        const rows: { o: THREE.Vector3; i: THREE.Vector3; g: number }[] = [];
        for (let k = 0; k <= n; k++) {
          const s = k === 0 ? -0.45 : k === n ? len + 0.45 : (k / n) * len;
          const w = k === 0 ? awOf(0) : k === n ? awOf(n - 1) : Math.max(awOf(k - 1), awOf(k));
          const y = edgeL(k) + 0.012;
          const inner = P(s, 0.9 + w, y);
          rows.push({ o: P(s, 0.88, y), i: inner, g: terrain.heightAt(inner.x, inner.z) - 0.15 });
        }
        const skirtPos: number[] = [];
        const tri = (arr: number[], a: THREE.Vector3, bb: THREE.Vector3, c: THREE.Vector3, up: boolean) => {
          const ny = (bb.x - a.x) * (c.z - a.z) - (bb.z - a.z) * (c.x - a.x);   // -(cross).y sign test
          const q3 = up === ny < 0 ? [a, bb, c] : [a, c, bb];
          for (const v of q3) arr.push(v.x, v.y, v.z);
        };
        for (let k = 0; k < n; k++) {
          const A = rows[k], B = rows[k + 1];
          tri(topPos, A.o, B.o, A.i, true); tri(topPos, B.o, B.i, A.i, true);
          // the skirt: the land-side edge down into the ground wherever the bank is lower than the paving
          const a0 = A.i, b0 = B.i, a1 = A.i.clone().setY(Math.min(A.g, A.i.y - 0.05)), b1 = B.i.clone().setY(Math.min(B.g, B.i.y - 0.05));
          skirtPos.push(a0.x, a0.y, a0.z, b0.x, b0.y, b0.z, a1.x, a1.y, a1.z, b0.x, b0.y, b0.z, b1.x, b1.y, b1.z, a1.x, a1.y, a1.z);
        }
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
        sg.computeVertexNormals();
        b.add(skirt, sg);
      }

      if (run.railing) {
        const steps = Math.max(1, Math.round(len / 1.8));
        let prev: THREE.Vector3 | null = null;
        for (let k = 0; k <= steps; k++) {
          const t = k / steps, y0 = levelAt(t * len);
          const px = ax + (bx - ax) * t - nx * 0.3, pz = az + (bz - az) * t - nz * 0.3;
          if (inGap(px, pz)) { prev = null; continue; }
          const base = new THREE.Vector3(px, y0 + 0.17, pz), top = new THREE.Vector3(px, y0 + 1.12, pz);
          if (run.white) {
            // round white tube: post, top rail at ~1.05 m, one mid rail at ~0.5 m
            b.add(railW, tube(base, top, 0.03));
            if (prev) {
              b.add(railW, tube(prev, top, 0.03));
              b.add(railW, tube(prev.clone().setY(prev.y - 0.6), top.clone().setY(y0 + 0.52), 0.022));
            }
          } else {
            b.add(railM, beam(base, top, 0.06));
            if (prev) {
              b.add(railM, beam(prev, top, 0.06, 0.05));
              b.add(railM, beam(prev.clone().setY(prev.y - 0.5), top.clone().setY(y0 + 0.62), 0.03));
              b.add(railM, beam(prev.clone().setY(prev.y - 0.8), top.clone().setY(y0 + 0.32), 0.03));
            }
          }
          prev = top;
        }
      }
      if (run.bitts) {
        for (let s = 6; s < len - 3; s += 14) {
          const px = ax + ux * s - nx * 0.7, pz = az + uz * s - nz * 0.7, y0 = levelAt(s);
          b.cyl(iron, 0.17, 0.22, 0.45, px, y0 + 0.17, pz, 12);
          b.add(iron, new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), trs(px, y0 + 0.62, pz, 0, 1.15, 0.6, 1.15));
        }
      }
    }
  }
  const grp = b.build('quay');
  if (rocks.length) {
    const geo = new THREE.DodecahedronGeometry(0.5, 0);
    const im = new THREE.InstancedMesh(geo, stoneMat('#d6cfbf', false, 0.95), rocks.length);
    rocks.forEach((m, i) => im.setMatrixAt(i, m));
    im.computeBoundingSphere();
    im.castShadow = true; im.receiveShadow = true;
    im.name = 'quay-riprap';
    grp.add(im);
  }
  if (promenadeTop && topPos.length) {
    // The calçada top: drawn by the ground shader (world-space pattern), so it continues the promenade exactly.
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    const nrm = new Float32Array(topPos.length);
    for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.computeBoundingSphere();
    const top = new THREE.Mesh(g, promenadeTop);
    top.name = 'quay-promenade';
    top.receiveShadow = true;
    grp.add(top);
  }
  return grp;
}
