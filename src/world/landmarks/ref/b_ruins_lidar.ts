// Roofless ruins the town drew as whole roofed houses (8 Dec 2026, Diogo's roadmap 11, "buildings that don't make
// sense"). tools/map-audit-lidar.mjs: on these footprints the 2024 DGT LiDAR sees only a thin line of wall heads (2.7 m
// at most) and the ground inside; the 2023 DGT photo shows bare walls round rubble and scrub, no roof:
//  - 329664350 (OSM building=collapsed), west of the town by the saltpans: a long walled shell with a cross wall,
//  - 285244768, in the block east of the praça: a walled plot of rubble,
//  - 374561877, Monte Gordo road: a small square shell with inner walls.
// Drawn as their outer walls only (rough whitewash gone grey, a broken top at the LiDAR wall height), solid, no roof.
// Rings: the game's aligned outlines (data/audit/dump.json).
import * as THREE from 'three';
import { front, textTex } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const RUINS: { ring: P[]; h: number }[] = [
  { ring: [[-1086.4, -525.7], [-1085.9, -511], [-1111.6, -510.5], [-1112.6, -524.3]], h: 2.7 },
  { ring: [[80.5, 44.9], [80.9, 46.3], [78.1, 47], [79, 50.1], [81.7, 49.3], [85, 61.5], [81.5, 62.4], [82.4, 66], [86, 65], [86.7, 67.6], [82.2, 68.8], [80.3, 69.3], [76.4, 70.3], [76, 68.5], [73.6, 59.7], [69.4, 60.9], [68.7, 61], [67.2, 55.7], [73.6, 54], [71.6, 47.2]], h: 3.0 },
  { ring: [[-1410.6, 501.4], [-1409.7, 511.1], [-1419.4, 512.1], [-1420.2, 502.3]], h: 2.7 },
];

function build(cb: CB) {
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const t = textTex(512, 256, (x) => {
    x.fillStyle = '#bdb6a8'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 70; i++) { x.fillStyle = ['rgba(150,120,95,0.45)', 'rgba(120,110,100,0.4)', 'rgba(225,220,210,0.55)'][i % 3]; x.beginPath(); x.ellipse(rnd() * 512, rnd() * 256, 8 + rnd() * 40, 5 + rnd() * 22, rnd() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(70,62,55,0.25)'; x.fillRect(rnd() * 512, 0, 2 + rnd() * 4, 20 + rnd() * 70); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const wall = new THREE.MeshStandardMaterial({ map: t, roughness: 0.97 }); cb.b.setUV(wall, 0.25);
  const T = 0.35;
  for (const { ring, h } of RUINS) {
    const g = cb.base(ring);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.3) continue;
      let F: ReturnType<typeof front>['F'], L: number;
      try { ({ F, L } = front(a, b, ring)); } catch { ({ F, L } = front(b, a, ring)); }
      // the wall, its head broken into uneven stubs (some sections fallen to waist height)
      let head = h - 0.4, fallen = 0;
      for (let s = 0; s < L;) {
        // (not even steps: that reads as battlements) the head wanders down and up along the wall; now and then a stretch
        //  has fallen to a stump
        const w = Math.min(L - s, 0.35 + rnd() * 0.5);
        head += (rnd() - 0.5) * 0.35; head = Math.max(h - 1.4, Math.min(h, head));
        if (rnd() < 0.04) fallen = 2 + Math.floor(rnd() * 6);
        const top = fallen-- > 0 ? 0.5 + rnd() * 0.4 : head;
        cb.box(wall, F, s, s + w, -T, 0, g - 0.3, g + top); cb.solid(F, s, s + w, -T, 0, g - 0.3, g + top);
        s += w;
      }
    }
  }
}

const mod: RefModule = { name: 'ruins-lidar', ids: [329664350, 285244768, 374561877], build };
export default mod;
