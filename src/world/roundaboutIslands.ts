// Roundabout islands the game didn't draw (8 Dec 2026, Street View road sweep: the EN125's roundabouts and Monte
// Gordo's Dunamar one were flat asphalt rings). Each listed ring gets a raised island: a kerb in red and white blocks,
// as Portuguese roundabouts are, a grass top, solid.
// Rebuilt the same day (Diogo: "these roundabouts are lifted in the sky ... all wrong"): the first version sat flat at
// the centre's height (floating on any slope, a mound poking through it), took its size from OSM's ring width (tiny
// islands in a sea of asphalt) and covered the Auchan corner's real hand-built island. Now:
//  - the radius is the real island's, measured on the DGT 2023 photo (24 rays from the centre to the ring's asphalt);
//  - the kerb blocks and the grass follow the ground: every vertex at the terrain under it (a radial grid);
//  - only the west strip's four (the town's roundabouts have their own islands).
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';

/** [centre x, centre z, island radius m (photo)]: the EN125's three roundabouts, Estrada da Mata's at Monte Gordo. */
const RINGS: [number, number, number][] = [[-1936, 504.9, 6.4], [-2367.5, 622.6, 5.5], [-3132.1, 828.8, 14.2], [-2542.9, 1710.3, 6.4]];
const H = 0.19, KERB = 0.25, BLOCK = 1.0;

/** Each listed ring's island: centre (from its roundabout ways) and radius (the photo's). */
export function islandRings(worlds: World[]): { cx: number; cz: number; R: number }[] {
  const out: { cx: number; cz: number; R: number }[] = [];
  for (const [rx, rz, R] of RINGS) {
    const pts: number[] = [];
    for (const W of worlds) for (const r of W.roads) { if (!r.roundabout) continue; for (let i = 0; i < r.pts.length; i += 2) if (Math.hypot(r.pts[i] - rx, r.pts[i + 1] - rz) < 40) pts.push(r.pts[i], r.pts[i + 1]); }
    if (pts.length < 6) continue;
    let cx = 0, cz = 0; for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cz += pts[i + 1]; } cx /= pts.length / 2; cz /= pts.length / 2;
    out.push({ cx, cz, R });
  }
  return out;
}

export function buildRoundaboutIslands(worlds: World[], terrain: Terrain): { group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } } {
  const group = new THREE.Group(); group.name = 'roundabout-islands';
  const red = new THREE.MeshStandardMaterial({ color: 0xc23a2c, roughness: 0.8 }), white = new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.8 });
  const grass = new THREE.MeshStandardMaterial({ color: 0x5f7d3c, roughness: 0.95 });
  const gy = (x: number, z: number) => terrain.heightAt(x, z);
  const kerbPos: number[][] = [[], []], kerbIdx: number[][] = [[], []];
  const gPos: number[] = [], gIdx: number[] = [], cv: number[] = [], ci: number[] = [];
  for (const { cx, cz, R } of islandRings(worlds)) {
    const segs = Math.max(24, Math.round((2 * Math.PI * R) / BLOCK));
    // kerb: one block per segment, each corner at the ground under it (outer face, top, inner face)
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2, a1 = ((s + 1) / segs) * Math.PI * 2, P = kerbPos[s % 2], I = kerbIdx[s % 2];
      const c = [[a0, R], [a1, R], [a1, R - KERB], [a0, R - KERB]].map(([a, r]) => { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; return [x, gy(x, z), z]; });
      const b = P.length / 3;
      for (const [x, y, z] of c) P.push(x, y - 0.05, z);        // bottom (a little into the road)
      for (const [x, y, z] of c) P.push(x, y + H, z);           // top
      I.push(b, b + 1, b + 5, b, b + 5, b + 4, b + 4, b + 5, b + 6, b + 4, b + 6, b + 7, b + 3, b + 7, b + 6, b + 3, b + 6, b + 2);
    }
    // grass: a radial grid inside the kerb, each vertex at the ground under it + the kerb's height (a mound follows)
    const rings = Math.max(2, Math.ceil((R - KERB) / 1.5)), base = gPos.length / 3;
    gPos.push(cx, gy(cx, cz) + H - 0.01, cz);
    for (let k = 1; k <= rings; k++) { const r = ((R - KERB + 0.02) * k) / rings;
      for (let s = 0; s < segs; s++) { const a = (s / segs) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; gPos.push(x, gy(x, z) + H - 0.01, z); } }
    for (let s = 0; s < segs; s++) { const s1 = (s + 1) % segs; gIdx.push(base, base + 1 + s1, base + 1 + s); }
    for (let k = 1; k < rings; k++) for (let s = 0; s < segs; s++) {
      const s1 = (s + 1) % segs, a = base + 1 + (k - 1) * segs + s, b = base + 1 + (k - 1) * segs + s1, c = base + 1 + k * segs + s, d = base + 1 + k * segs + s1;
      gIdx.push(a, b, d, a, d, c);
    }
    // collider: the outline as a wall from just under the road to the kerb top, and the grass top
    const cb = cv.length / 3;
    for (let s = 0; s <= segs; s++) { const a = (s / segs) * Math.PI * 2, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, y = gy(x, z); cv.push(x, y - 0.2, z, x, y + H, z); }
    for (let s = 0; s < segs; s++) { const t0 = cb + s * 2, t1 = t0 + 2; ci.push(t0, t1, t0 + 1, t1, t1 + 1, t0 + 1); }
    const gb = cv.length / 3; for (let i = base * 3; i < gPos.length; i++) cv.push(gPos[i]);
    for (let i = 0; i < gIdx.length; i++) if (gIdx[i] >= base) ci.push(gb + gIdx[i] - base);
  }
  const mesh = (pos: number[], idx: number[], mat: THREE.Material, shadow: boolean) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  };
  if (kerbIdx[0].length) group.add(mesh(kerbPos[0], kerbIdx[0], red, true));
  if (kerbIdx[1].length) group.add(mesh(kerbPos[1], kerbIdx[1], white, true));
  if (gIdx.length) group.add(mesh(gPos, gIdx, grass, false));
  // the small islands are raised brick planters (Street View, 8 Dec 2026: the EN125's two west of town and Estrada da
  // Mata's): a low brick wall (~0.35 m) ~0.7 m inside the kerb, soil, stones and shrubs on top; Monte Gordo's big one is a lawn
  const brick = new THREE.MeshStandardMaterial({ color: 0xb87a5e, roughness: 0.9 }), soil = new THREE.MeshStandardMaterial({ color: 0x7a6650, roughness: 1 }), shrub = new THREE.MeshStandardMaterial({ color: 0x4f6a35, roughness: 0.95, flatShading: true });
  for (const { cx, cz, R } of islandRings(worlds)) {
    if (R >= 10) continue;
    const r = R - 0.7, y0 = terrain.heightAt(cx, cz) + H, wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.45, 48, 1, true), brick);
    wall.position.set(cx, y0 + 0.08, cz); wall.material.side = THREE.DoubleSide; wall.castShadow = true; wall.receiveShadow = true; group.add(wall);
    { const b = cv.length / 3; for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; cv.push(x, y0 - 0.1, z, x, y0 + 0.3, z); } for (let k = 0; k < 48; k++) { const t0 = b + k * 2, t1 = t0 + 2; ci.push(t0, t1, t0 + 1, t1, t1 + 1, t0 + 1); } }   // (solid)
    for (let k = 0; k < 7; k++) { const a = k * 2.4 + cx * 0.37, d = (0.25 + ((k * 0.618) % 1) * 0.6) * (r - 0.5), sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + (k % 3) * 0.15, 1), shrub); sh.position.set(cx + Math.cos(a) * d, y0 + 0.45, cz + Math.sin(a) * d); sh.scale.y = 0.75; sh.castShadow = true; group.add(sh); }
    const top = new THREE.Mesh(new THREE.CircleGeometry(r, 48), soil); top.rotation.x = -Math.PI / 2; top.position.set(cx, y0 + 0.26, cz); top.receiveShadow = true; group.add(top);
  }
  return { group, collider: { verts: new Float32Array(cv), idx: new Uint32Array(ci) } };
}
