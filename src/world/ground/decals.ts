// Painted lines as thin geometry (crisp at any distance, no texture budget): football pitch markings
// fitted to each OSM pitch's oriented box, and parking bays laid out in the car parks.
import * as THREE from 'three';
import type { World } from '../data';
import type { Terrain } from '../ground';
import { patchStandard } from './glsl';

interface Obb { cx: number; cz: number; ux: number; uz: number; L: number; W: number }

/** Minimum-area oriented box from the polygon's edge directions; u = long axis. */
function obb(p: Float32Array): Obb {
  const n = p.length / 2;
  let best: Obb | null = null, bestA = Infinity;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    let ux = p[j * 2] - p[i * 2], uz = p[j * 2 + 1] - p[i * 2 + 1];
    const l = Math.hypot(ux, uz); if (l < 0.5) continue;
    ux /= l; uz /= l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let k = 0; k < n; k++) {
      const x = p[k * 2], z = p[k * 2 + 1];
      const a = x * ux + z * uz, b = -x * uz + z * ux;
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
    }
    const area = (a1 - a0) * (b1 - b0);
    if (area < bestA) {
      bestA = area;
      const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
      let o: Obb = { cx: ca * ux - cb * uz, cz: ca * uz + cb * ux, ux, uz, L: a1 - a0, W: b1 - b0 };
      if (o.W > o.L) o = { ...o, ux: -uz, uz: ux, L: o.W, W: o.L };
      best = o;
    }
  }
  return best!;
}

function inside(p: Float32Array, x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export function buildDecals(world: World, terrain: Terrain): THREE.Mesh {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const quad = (o: Obb, a0: number, b0: number, a1: number, b1: number, w: number, c: number) => {
    // A line from local (a0,b0) to (a1,b1) in the box frame, width w.
    const toW = (a: number, b: number) => [o.cx + a * o.ux - b * o.uz, o.cz + a * o.uz + b * o.ux];
    const [x0, z0] = toW(a0, b0), [x1, z1] = toW(a1, b1);
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * w * 0.5, nz = (dx / l) * w * 0.5;
    const base = pos.length / 3;
    for (const [x, z] of [[x0 + nx, z0 + nz], [x0 - nx, z0 - nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz]]) {
      pos.push(x, terrain.heightAt(x, z) + 0.012, z);
      col.push(c, c, c);
    }
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  };
  const arc = (o: Obb, ca: number, cb: number, r: number, t0: number, t1: number, w: number, c: number) => {
    const n = Math.max(8, Math.ceil(((t1 - t0) * r) / 0.6));
    for (let i = 0; i < n; i++) {
      const s0 = t0 + ((t1 - t0) * i) / n, s1 = t0 + ((t1 - t0) * (i + 1)) / n;
      quad(o, ca + Math.cos(s0) * r, cb + Math.sin(s0) * r, ca + Math.cos(s1) * r, cb + Math.sin(s1) * r, w, c);
    }
  };

  for (const a of world.areas) {
    if (a.kind === 'pitch') {
      const o = obb(a.pts);
      if (o.L < 18 || o.W < 10 || o.L > 130) continue;
      const L = o.L / 2 - 1.2, W = o.W / 2 - 1.2, w = 0.12, c = 1;
      const rect = (a0: number, b0: number, a1: number, b1: number) => {
        quad(o, a0, b0, a1, b0, w, c); quad(o, a1, b0, a1, b1, w, c); quad(o, a1, b1, a0, b1, w, c); quad(o, a0, b1, a0, b0, w, c);
      };
      rect(-L, -W, L, W);
      quad(o, 0, -W, 0, W, w, c);
      const big = o.L > 70;
      arc(o, 0, 0, big ? 9.15 : Math.min(3, W * 0.4), 0, Math.PI * 2, w, c);
      const pd = big ? 16.5 : Math.min(6, L * 0.25), pw = big ? Math.min(20.15, W * 0.75) : Math.min(5, W * 0.6);
      for (const s of [-1, 1]) {
        rect(s * L, -pw, s * (L - pd), pw);
        if (big) { rect(s * L, -9.15, s * (L - 5.5), 9.15); arc(o, s * (L - 11), 0, 9.15, s > 0 ? Math.PI - 0.93 : -0.93, s > 0 ? Math.PI + 0.93 : 0.93, w, c); }
      }
    } else if (a.kind === 'parking' && !a.unpaved) {   // sand lots have no painted bays
      const o = obb(a.pts);
      if (o.W < 5 || o.L < 8) continue;
      const c = 0.92, w = 0.1;
      // Double rows of 5 m bays either side of a 6 m aisle, repeated across the lot.
      const strips: number[] = [];
      for (let b = -o.W / 2 + 0.3; b + 5 <= o.W / 2; ) {
        strips.push(b);
        if (b + 16 <= o.W / 2 + 0.3) { strips.push(b + 11); b += 16.5; } else b += 999;
      }
      for (const b of strips) {
        for (let u = -o.L / 2 + 0.6; u <= o.L / 2 - 0.6; u += 2.5) {
          const x0 = o.cx + u * o.ux - b * o.uz, z0 = o.cz + u * o.uz + b * o.ux;
          const x1 = o.cx + u * o.ux - (b + 5) * o.uz, z1 = o.cz + u * o.uz + (b + 5) * o.ux;
          if (inside(a.pts, x0, z0) && inside(a.pts, x1, z1) && !terrain.isWater(x0, z0)) quad(o, u, b + 0.2, u, b + 4.8, w, c);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (s) => patchStandard(s, /* glsl */ `
void surface() {
  vec2 p = vWp.xz;
  gDx = dFdx(p); gDy = dFdy(p); gFp = max(length(gDx), length(gDy));
  float wear = vn(p * 3.1) * 0.6 + vn(p * 13.0) * 0.4;
  if (wear < 0.3 && gFp < 0.2) discard;
  gAlb = vec3(0.6, 0.6, 0.57) * (0.85 + 0.2 * wear);
  gN = normalize(vNw); gRough = 0.65; gMetal = 0.0;
}`);
  const mesh = new THREE.Mesh(geo, m);
  mesh.receiveShadow = true;
  mesh.name = 'ground-decals';
  return mesh;
}
