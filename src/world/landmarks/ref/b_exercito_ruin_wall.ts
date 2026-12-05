// Rua do Exército, from Ricardo's photo folder (Street View 2026-05).
// 376092908: not a house but a roofless ruin: a whitewashed wall peeling to orange and bare brick, four blind round
// arches of rough brick and stone along the street, a broken uneven top, a round turret stump at the west end; the
// other sides plain walls. The data's 7 m is the turret.
// 1348058428: a long blank white wall with a yellow dado, no openings on the street side.
import * as THREE from 'three';
import { paintMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const R908: P[] = [[-55.6, -334.2], [-40.1, -338.3], [-36.6, -325.5], [-52.2, -321.4]];
const R428: P[] = [[-366.1, -271.4], [-370.2, -276.6], [-336.0, -286.4], [-338.2, -295.1], [-333.7, -296.0], [-334.0, -297.4], [-327.2, -298.8], [-323.6, -283.3]];

function frame(cb: CB, a: P, b: P, ring: P[]) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front(a, b, ring)); } catch { ({ F, L } = front(b, a, ring)); }
  const g = cb.base(ring), Y = (v: number) => g + v;
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number, solid = false) => {
    const a2 = S(e0), b2 = S(e1), s0 = Math.min(a2, b2), s1 = Math.max(a2, b2);
    cb.box(m, F, s0, s1, o0, o1, Y(y0), Y(y1)); if (solid) cb.solid(F, s0, s1, o0, o1, Y(y0), Y(y1));
  };
  return { F, L, Y, S, box };
}

function build(cb: CB) {
  // ---- the ruin ----
  {
    const { F, L, Y, S, box } = frame(cb, [-55.6, -334.2], [-40.1, -338.3], R908), D = 13.2, T = 0.5;
    let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const wt = textTex(512, 256, (x) => {
      x.fillStyle = '#ece8df'; x.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 60; i++) { x.fillStyle = ['rgba(214,128,80,0.55)', 'rgba(190,110,70,0.5)', 'rgba(200,190,170,0.6)'][i % 3]; x.beginPath(); x.ellipse(rnd() * 512, rnd() * 256, 8 + rnd() * 40, 5 + rnd() * 20, rnd() * 3, 0, 7); x.fill(); }
      for (let i = 0; i < 25; i++) { x.fillStyle = 'rgba(80,70,60,0.25)'; x.fillRect(rnd() * 512, 0, 2 + rnd() * 4, 20 + rnd() * 60); }
    });
    wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    const wall = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.95 }); cb.b.setUV(wall, 0.25);
    const bt = textTex(256, 256, (x) => {
      x.fillStyle = '#b38658'; x.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 10) for (let i = (y / 10) % 2 ? 0 : 12; i < 256; i += 24) { x.fillStyle = ['#a8754c', '#c0915f', '#9a6a45', '#c7744a'][(i * 3 + y) % 4]; x.fillRect(i, y, 22, 8); }
      for (let i = 0; i < 20; i++) { x.fillStyle = 'rgba(225,220,205,0.6)'; x.beginPath(); x.ellipse(rnd() * 256, rnd() * 256, 6 + rnd() * 20, 4 + rnd() * 14, 0, 0, 7); x.fill(); }
    });
    bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
    const brick = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.95 }); cb.b.setUV(brick, 0.4);
    const H = 4.6;
    // the street wall with four blind arches
    const arches = [2.6, 3.0, 3.5, 4.5], pier = (L - arches.reduce((a, b) => a + b, 0)) / 5;
    let e = pier; const spring = 1.9;
    box(wall, 0, L, -T, 0, -0.3, H, true);
    for (const w of arches) {
      box(brick, e, e + w, 0.0, 0.02, 0, spring);
      const [x, z] = F.W(S(e + w / 2), 0.01);
      cb.b.add(brick, new THREE.CylinderGeometry(w / 2, w / 2, 0.02, 20, 1, false, 0, Math.PI), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).setPosition(x, Y(spring), z));
      e += w + pier;
    }
    // broken top: uneven stubs along the wall head
    for (let s = 0; s < L;) { const w = 0.6 + rnd() * 2.2, h = -0.7 + rnd() * 1.3; if (h > 0) box(wall, s, Math.min(L, s + w), -T, 0, H, H + h); else box(paintMat('#8a8378', 0.95, 0), s, Math.min(L, s + w), -T, 0.01, H + h, H); s += w; }
    // the other three sides, plain and a bit lower
    box(wall, 0, L, -D, -D + T, -0.3, H - 0.4, true);
    box(wall, 0, T, -D, -T, -0.3, H - 0.2, true);
    box(wall, L - T, L, -D, -T, -0.3, H - 0.2, true);
    // the turret stump at the west end
    const west = F.W(S(0), 0)[0] < F.W(S(L), 0)[0] ? 0 : L;
    const [tx, tz] = F.W(S(west === 0 ? 1.6 : L - 1.6), -2.2);
    cb.b.add(wall, new THREE.CylinderGeometry(1.3, 1.4, 7.3, 16), new THREE.Matrix4().setPosition(tx, Y(3.35), tz));
    cb.b.add(paintMat('#5a5a58', 0.9, 0), new THREE.CylinderGeometry(1.0, 1.0, 0.1, 16), new THREE.Matrix4().setPosition(tx, Y(7.0), tz));
  }
  // ---- the blank wall ----
  {
    const { L, box } = frame(cb, [-323.6, -283.3], [-366.1, -271.4], R428), H = 3.8;
    cb.mass(paintMat('#f1f0ec', 0.85, 0), R428, cb.base(R428) - 0.5, cb.base(R428) + H);
    box(paintMat('#f1f0ec', 0.85, 0), 0, L, -0.02, 0.02, -0.3, H);
    box(paintMat('#efe0a2', 0.85, 0), 0, L, 0.02, 0.05, -0.3, 1.15);
    box(paintMat('#cfcdc6', 0.9, 0), -0.03, L + 0.03, 0, 0.08, H - 0.1, H + 0.05);
  }
}

const mod: RefModule = { name: 'exercito-ruin-wall', ids: [376092908, 1348058428], build };
export default mod;
