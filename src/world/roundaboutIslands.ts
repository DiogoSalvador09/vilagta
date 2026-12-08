// Roundabout islands the game didn't draw (8 Dec 2026, Street View road sweep: "real is a roundabout with a grass island
// and chevron sign, game is just a curve"; the EN125's and the Auchan corner's the same): only the town's urban roads
// get kerbs, so the west strip's roundabouts were flat asphalt rings, and the small one by the Auchan read as a plain
// junction. Here each listed ring (found from its roundabout ways: centre, mean radius, width) gets a raised island
// inside its inner edge: a kerb painted in red and white blocks, as Portuguese roundabouts are, a grass top, solid.
// Listed by place only, so the hand-built town roundabouts (Encalhe, Bombeiros, Rotunda Norte) are left alone.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';

/** Ring centres (game metres) to give an island: the EN125's three, Estrada da Mata's at Monte Gordo, the Auchan corner. */
const RINGS: [number, number][] = [[-1936, 504.9], [-2367.5, 622.6], [-3132.1, 828.8], [-2542.9, 1710.3], [-467.4, 101.5]];
const H = 0.19, KERB = 0.25, BLOCK = 1.0;   // (a little over the town kerbs' 0.16 slab top, no fighting)

/** Each listed ring's island: centre and radius (inside the carriageway's inner edge), from its roundabout ways. */
export function islandRings(worlds: World[]): { cx: number; cz: number; R: number }[] {
  const out: { cx: number; cz: number; R: number }[] = [];
  for (const [rx, rz] of RINGS) {
    const pts: number[] = []; let w = 0;
    for (const W of worlds) for (const r of W.roads) { if (!r.roundabout) continue; for (let i = 0; i < r.pts.length; i += 2) if (Math.hypot(r.pts[i] - rx, r.pts[i + 1] - rz) < 40) { pts.push(r.pts[i], r.pts[i + 1]); w = Math.max(w, r.width); } }
    if (pts.length < 6) continue;
    let cx = 0, cz = 0; for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cz += pts[i + 1]; } cx /= pts.length / 2; cz /= pts.length / 2;
    let rad = 0; for (let i = 0; i < pts.length; i += 2) rad += Math.hypot(pts[i] - cx, pts[i + 1] - cz); rad /= pts.length / 2;
    const R = rad - w / 2 - 0.15; if (R >= 1.2) out.push({ cx, cz, R });
  }
  return out;
}

export function buildRoundaboutIslands(worlds: World[], terrain: Terrain): { group: THREE.Group; collider: { verts: Float32Array; idx: Uint32Array } } {
  const group = new THREE.Group(); group.name = 'roundabout-islands';
  const red = new THREE.MeshStandardMaterial({ color: 0xc23a2c, roughness: 0.8 }), white = new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.8 });
  const grass = new THREE.MeshStandardMaterial({ color: 0x5f7d3c, roughness: 0.95 });
  const cv: number[] = [], ci: number[] = [];
  for (const { cx, cz, R } of islandRings(worlds)) {
    const y0 = terrain.heightAt(cx, cz) + 0.04, segs = Math.max(16, Math.round((2 * Math.PI * R) / BLOCK));
    // the kerb: one block per segment, red and white in turn
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2, a1 = ((s + 1) / segs) * Math.PI * 2, am = (a0 + a1) / 2;
      const len = 2 * R * Math.sin(Math.PI / segs) + 0.01;
      const g = new THREE.BoxGeometry(len, H, KERB);
      const m = new THREE.Mesh(g, s % 2 ? white : red);
      m.position.set(cx + Math.cos(am) * (R - KERB / 2), y0 + H / 2, cz + Math.sin(am) * (R - KERB / 2));
      m.rotation.y = -am + Math.PI / 2;
      group.add(m);
    }
    // the top: a grass disc inside the kerb
    const top = new THREE.Mesh(new THREE.CircleGeometry(R - KERB + 0.01, segs), grass);
    top.rotation.x = -Math.PI / 2; top.position.set(cx, y0 + H - 0.01, cz); top.receiveShadow = true;
    group.add(top);
    // collider: a low cylinder (the top and its sides), as a fan
    const base = cv.length / 3; cv.push(cx, y0 + H, cz);
    for (let s = 0; s <= segs; s++) { const a = (s / segs) * Math.PI * 2; cv.push(cx + Math.cos(a) * R, y0 + H, cz + Math.sin(a) * R, cx + Math.cos(a) * R, y0 - 0.2, cz + Math.sin(a) * R); }
    for (let s = 0; s < segs; s++) { const t0 = base + 1 + s * 2, t1 = t0 + 2; ci.push(base, t1, t0, t0, t1, t0 + 1, t1, t1 + 1, t0 + 1); }
  }
  // (many small kerb blocks: merged into one mesh per colour so they're two draws)
  const merged = new THREE.Group(); merged.name = group.name;
  for (const mat of [red, white]) {
    const geos: THREE.BufferGeometry[] = [];
    group.children.forEach((o) => { const m = o as THREE.Mesh; if (m.material === mat) { m.updateMatrix(); geos.push(m.geometry.clone().applyMatrix4(m.matrix)); } });
    if (!geos.length) continue;
    const pos: number[] = [], nor: number[] = [], idx: number[] = []; let off = 0;
    for (const g of geos) { const gi = g.index!, gp = g.getAttribute('position'), gn = g.getAttribute('normal'); for (let i = 0; i < gp.count; i++) { pos.push(gp.getX(i), gp.getY(i), gp.getZ(i)); nor.push(gn.getX(i), gn.getY(i), gn.getZ(i)); } for (let i = 0; i < gi.count; i++) idx.push(gi.getX(i) + off); off += gp.count; }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bg.setIndex(idx);
    const mesh = new THREE.Mesh(bg, mat); mesh.castShadow = true; mesh.receiveShadow = true; merged.add(mesh);
  }
  group.children.forEach((o) => { if ((o as THREE.Mesh).material === grass) merged.add(o.clone()); });
  return { group: merged, collider: { verts: new Float32Array(cv), idx: new Uint32Array(ci) } };
}
