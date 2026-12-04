// Campo de Jogos "Francisco Gomes Socorro", Lusitano Foot-Ball Club (west of the old town, by the Rua do Lusitano).
// OSM only has the two pitch outlines; everything around them is built here from Diogo's own photos (Dec 2026)
// and placed on the 2023 DGT ortho:
//  - a white perimeter wall (~2.6 m) with red pilaster stripes every ~5 m, round both pitches;
//  - the red tubular spectator railing round the main pitch, the tall green mesh fence round the small one;
//  - floodlight masts with lamp heads, goals on both pitches, red benches (dugouts) on the west touchline;
//  - the entrance portal: red piers with finials, white panel lettered "CAMPO DE JOGOS «FRANCISCO GOMES SOCORRO»"
//    over an arch reading "LUZITANO FOOT-BALL CLUB", red metal doors.
//
// Frame: origin = main pitch centre; u runs across the pitch toward the small pitch (east-ish), v along it
// toward the south. Measured from the OSM pitch polygon (64.8 x 101.3 m).
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, beam, paintMat, plasterMat, trs } from './kit';

const A = new THREE.Vector2(-956.2, 115.3), B = new THREE.Vector2(-893.9, 97.5), C = new THREE.Vector2(-867.1, 195.8), D = new THREE.Vector2(-929.2, 212.9);
const CENTRE = A.clone().add(B).add(C).add(D).multiplyScalar(0.25);
const U = B.clone().sub(A).normalize();          // across the pitch
const V = D.clone().sub(A).normalize();          // along it
const ROT = Math.atan2(-U.y, U.x);               // three rotation.y that turns local +x onto U
const HU = 32.4, HV = 50.6;                       // main pitch half sizes

/** Perimeter wall, closed polyline in (u, v); a gap for the portal on the south side. */
const WALL: [number, number][] = [[-40, -57], [57, -57], [57, 8], [36.5, 8], [36.5, 58], [-40, 58]];
const GATE = { u: -12, w: 4.6 };                 // portal on the south wall (v = 58), facing the road
const SMALL = { u0: 33.6, u1: 53.6, v0: -37.5, v1: 6 };   // small pitch (43 x 20 m)

const W = (u: number, v: number) => new THREE.Vector2(CENTRE.x + U.x * u + V.x * v, CENTRE.y + U.y * u + V.y * v);

/** Is (x, z) inside the ground's perimeter wall? (data.ts drops machine-detected footprints there: the ML
 *  building map traced the real wall as a thick 2.6 m block that stood between the wall and the pitch.) */
export function insideLusitano(x: number, z: number): boolean {
  const dx = x - CENTRE.x, dz = z - CENTRE.y;
  const u = dx * U.x + dz * U.y, v = dx * V.x + dz * V.y;
  return u > -41 && u < 58 && v > -58 && v < 59 && !(u > 37.5 && v > 9);
}

export function buildLusitano(terrain: Terrain, phys: Physics): THREE.Group {
  const gy = terrain.heightAt(CENTRE.x, CENTRE.y);
  const y = (p: THREE.Vector2) => Math.min(terrain.heightAt(p.x, p.y), gy + 0.6);
  const b = new Batch();
  const white = plasterMat('#f1efe9');
  const red = paintMat('#c5202b', 0.55, 0.05);
  const redMetal = paintMat('#b3242b', 0.45, 0.35);
  const steel = paintMat('#9aa1a6', 0.4, 0.7);
  const green = paintMat('#28432f', 0.6, 0.3);
  const goalMat = paintMat('#f4f4f2', 0.4, 0.1);
  b.setUV(white, 2.4);
  const R_ = phys.R;
  const collide = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, rot: number) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0));
    phys.world.createCollider(R_.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };

  // ---- perimeter wall with red pilaster stripes ----
  const WALL_H = 2.6, PIL = 0.42;
  for (let i = 0; i < WALL.length; i++) {
    const [u0, v0] = WALL[i], [u1, v1] = WALL[(i + 1) % WALL.length];
    const segs: [number, number][] = [[0, 1]];
    const south = v0 === 58 && v1 === 58;
    if (south) {                                    // leave the portal's opening
      const len = Math.abs(u1 - u0), t0 = (Math.abs(GATE.u - u0) - GATE.w / 2) / len, t1 = (Math.abs(GATE.u - u0) + GATE.w / 2) / len;
      segs.length = 0; segs.push([0, t0], [t1, 1]);
    }
    for (const [t0, t1] of segs) {
      const a = W(u0 + (u1 - u0) * t0, v0 + (v1 - v0) * t0), c = W(u0 + (u1 - u0) * t1, v0 + (v1 - v0) * t1);
      const len = a.distanceTo(c), mid = a.clone().add(c).multiplyScalar(0.5), yy = y(mid) - 0.3;
      const rot = Math.atan2(-(c.y - a.y), c.x - a.x);
      b.box(white, len, WALL_H + 0.3, 0.24, mid.x, yy, mid.y, rot);
      collide(mid.x, yy + (WALL_H + 0.3) / 2, mid.y, len / 2, (WALL_H + 0.3) / 2, 0.12, rot);
      const n = Math.max(1, Math.round(len / 5.2));
      for (let k = 0; k <= n; k++) {
        const p = a.clone().lerp(c, k / n);
        b.box(red, PIL, WALL_H + 0.38, 0.3, p.x, yy, p.y, rot);
      }
    }
  }

  // ---- the portal ----
  {
    const p = W(GATE.u, 58), rot = ROT, yy = y(p);
    const off = (du: number, dv: number) => W(GATE.u + du, 58 + dv);
    const PIER = 4.9, PANEL0 = 2.9, PANEL1 = 4.95;
    for (const s of [-1, 1]) {
      const q = off(s * (GATE.w / 2 + 0.55), 0);
      b.box(red, 1.1, PIER, 1.0, q.x, yy, q.y, rot);                         // piers
      for (let k = 1; k < 6; k++) b.box(redMetal, 1.12, 0.035, 1.02, q.x, yy + k * 0.8, q.y, rot);   // rusticated joints
      b.box(red, 1.3, 0.25, 1.2, q.x, yy + PIER, q.y, rot);                  // their caps
      b.add(white, new THREE.SphereGeometry(0.22, 12, 8), trs(q.x, yy + PIER + 0.5, q.y));          // finials
      b.add(white, new THREE.CylinderGeometry(0.12, 0.18, 0.25, 10), trs(q.x, yy + PIER + 0.3, q.y));
      collide(q.x, yy + PIER / 2, q.y, 0.55, PIER / 2, 0.5, rot);
    }
    b.box(white, GATE.w, PANEL1 - PANEL0, 0.5, p.x, yy + PANEL0, p.y, rot);   // white panel over the doors
    b.box(red, GATE.w + 2.2, 0.3, 0.9, p.x, yy + PANEL1, p.y, rot);           // cornice
    b.box(red, GATE.w + 0.1, 0.16, 0.6, p.x, yy + PANEL0 - 0.08, p.y, rot);   // impost band
    // the red metal doors, two leaves swung open into the ground (the user, 4 Dec: walk in through the portal)
    const LW = (GATE.w - 0.1) / 2, OPEN = THREE.MathUtils.degToRad(96);
    for (const s of [-1, 1]) {
      const du = -s * Math.cos(OPEN), dv = -Math.sin(OPEN);              // from the hinge along the leaf, inward (-V)
      const hu = GATE.u + s * LW, hv = 58 - 0.06;
      const c = W(hu + du * LW / 2, hv + dv * LW / 2);
      const dx = U.x * du + V.x * dv, dz = U.y * du + V.y * dv, r = Math.atan2(-dz, dx);
      b.box(redMetal, LW, PANEL0 - 0.1, 0.08, c.x, yy, c.y, r);
      collide(c.x, yy + PANEL0 / 2, c.y, LW / 2, PANEL0 / 2, 0.05, r);
    }
    // the lettering and the arch (painted on the panel's street face, outward = +V)
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(GATE.w - 0.1, PANEL1 - PANEL0 - 0.04), new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.8 }));
    const out = W(GATE.u, 58.3);
    plane.position.set(out.x, yy + (PANEL0 + PANEL1) / 2, out.y);
    plane.rotation.y = Math.atan2(V.x, V.y);
    plane.name = 'lusitano-sign';
    groupExtras.push(plane);
  }

  // ---- red spectator railing round the main pitch ----
  const RU = HU + 2.6, RV = HV + 3.2, RAIL_H = 1.1;
  const ring: [number, number][] = [[-RU, -RV], [RU, -RV], [RU, RV], [-RU, RV]];
  for (let i = 0; i < 4; i++) {
    if (i === 1) continue;                          // east side: the small pitch's mesh fence, no railing
    const [u0, v0] = ring[i], [u1, v1] = ring[(i + 1) % 4];
    const a = W(u0, v0), c = W(u1, v1);
    const ya = y(a), yc = y(c);
    for (const h of [RAIL_H, 0.55]) b.add(red, beam(new THREE.Vector3(a.x, ya + h, a.y), new THREE.Vector3(c.x, yc + h, c.y), 0.06));
    const n = Math.round(a.distanceTo(c) / 2.4);
    for (let k = 0; k <= n; k++) {
      const p = a.clone().lerp(c, k / n);
      b.cyl(red, 0.03, 0.03, RAIL_H, p.x, y(p), p.y, 6);
    }
  }

  // ---- tall green mesh fence round the small pitch ----
  const FENCE_H = 5;
  const mesh = new THREE.MeshStandardMaterial({ color: '#25402c', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  const sm: [number, number][] = [[SMALL.u0 - 1, SMALL.v0 - 1.5], [SMALL.u1 + 1, SMALL.v0 - 1.5], [SMALL.u1 + 1, SMALL.v1 + 1.5], [SMALL.u0 - 1, SMALL.v1 + 1.5]];
  for (let i = 0; i < 4; i++) {
    const [u0, v0] = sm[i], [u1, v1] = sm[(i + 1) % 4];
    const a = W(u0, v0), c = W(u1, v1), mid = a.clone().add(c).multiplyScalar(0.5);
    const len = a.distanceTo(c), rot = Math.atan2(-(c.y - a.y), c.x - a.x);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, FENCE_H), mesh);
    panel.position.set(mid.x, y(mid) + FENCE_H / 2, mid.y); panel.rotation.y = rot;
    groupExtras.push(panel);
    const n = Math.round(len / 3);
    for (let k = 0; k <= n; k++) { const p = a.clone().lerp(c, k / n); b.cyl(green, 0.05, 0.05, FENCE_H, p.x, y(p), p.y, 6); }
    b.add(green, beam(new THREE.Vector3(a.x, y(a) + FENCE_H, a.y), new THREE.Vector3(c.x, y(c) + FENCE_H, c.y), 0.06));
  }

  // ---- floodlight masts ----
  const masts: [number, number, number][] = [[-38, -33, 1], [-38, 33, 1], [HU + 2.0, -33, -1], [HU + 2.0, 33, -1], [SMALL.u1 + 2.2, -30, -1], [SMALL.u1 + 2.2, 0, -1]];
  for (const [u, v, face] of masts) {
    const p = W(u, v), yy = y(p), H = u > SMALL.u0 ? 12 : 16;
    b.cyl(steel, 0.12, 0.2, H, p.x, yy, p.y, 10);
    // head frame + lamps, turned to the pitch
    const head = W(u + face * 0.35, v);
    b.box(steel, 2.4, 0.08, 0.3, head.x, yy + H - 0.2, head.y, ROT + Math.PI / 2);
    for (const s of [-0.6, 0.6]) {
      const q = W(u + face * 0.5, v + s);
      b.add(paintMat('#2a2d30', 0.5, 0.4), new THREE.BoxGeometry(0.55, 0.5, 0.35), trs(q.x, yy + H + 0.15, q.y, ROT + (face > 0 ? 0 : Math.PI), 1, 1, 1, -0.5));
    }
  }

  // ---- goals ----
  const goal = (u: number, v: number, w: number, h: number, dir: number) => {
    const l = W(u - w / 2, v), r = W(u + w / 2, v), yy = y(W(u, v));
    b.cyl(goalMat, 0.06, 0.06, h, l.x, yy, l.y, 8); b.cyl(goalMat, 0.06, 0.06, h, r.x, yy, r.y, 8);
    b.add(goalMat, beam(new THREE.Vector3(l.x, yy + h, l.y), new THREE.Vector3(r.x, yy + h, r.y), 0.12));
    const lb = W(u - w / 2, v + dir * 1.8), rb = W(u + w / 2, v + dir * 1.8);
    b.add(goalMat, beam(new THREE.Vector3(l.x, yy + h, l.y), new THREE.Vector3(lb.x, yy, lb.y), 0.04));
    b.add(goalMat, beam(new THREE.Vector3(r.x, yy + h, r.y), new THREE.Vector3(rb.x, yy, rb.y), 0.04));
  };
  goal(0, -HV, 7.32, 2.44, -1); goal(0, HV, 7.32, 2.44, 1);
  const smu = (SMALL.u0 + SMALL.u1) / 2;
  goal(smu, SMALL.v0, 5, 2, -1); goal(smu, SMALL.v1, 5, 2, 1);

  // ---- red benches (dugouts) on the west touchline ----
  for (const v of [-7, 7]) {
    const p = W(-HU - 4.2, v), yy = y(p);
    b.box(red, 0.12, 2.0, 4.4, W(-HU - 4.9, v).x, yy, W(-HU - 4.9, v).y, ROT);   // back
    b.box(red, 1.5, 0.1, 4.4, p.x, yy + 2.0, p.y, ROT);                         // roof
    for (const s of [-2.15, 2.15]) { const q = W(-HU - 4.2, v + s); b.box(red, 1.4, 2.0, 0.1, q.x, yy, q.y, ROT); }
    b.box(paintMat('#e9e7e2', 0.6, 0.1), 0.45, 0.45, 4.1, W(-HU - 4.55, v).x, yy, W(-HU - 4.55, v).y, ROT);
  }

  const g = b.build('lusitano');
  for (const e of groupExtras.splice(0)) { e.castShadow = false; e.receiveShadow = true; g.add(e); }
  return g;
}

const groupExtras: THREE.Object3D[] = [];

function signTexture(): THREE.CanvasTexture {
  // 4.5 x 2.0 m panel: two straight lines on top, the arch below reading the club's name round its opening.
  const c = document.createElement('canvas'); c.width = 1152; c.height = 512;
  const x = c.getContext('2d')!;
  x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#1c1c1c'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const fit = (t: string, y: number, maxW: number, px: number) => {
    x.font = `700 ${px}px "Arial Narrow", Arial, sans-serif`;
    const w = x.measureText(t).width; if (w > maxW) x.font = `700 ${Math.floor((px * maxW) / w)}px "Arial Narrow", Arial, sans-serif`;
    x.fillText(t, 576, y);
  };
  // the arch's opening (the sky and the pitch's mesh behind it), its moulding, and the name round it
  const cx = 576, cy = 512, rIn = 290;
  x.fillStyle = '#2d4f86'; x.beginPath(); x.arc(cx, cy, rIn, Math.PI, 0); x.fill();
  x.strokeStyle = 'rgba(220,230,240,0.35)'; x.lineWidth = 2;
  for (let k = -rIn; k <= rIn; k += 18) { x.beginPath(); x.moveTo(cx + k, cy); x.lineTo(cx + k, cy - rIn); x.stroke(); x.beginPath(); x.moveTo(cx - rIn, cy + k); x.lineTo(cx + rIn, cy + k); x.stroke(); }
  x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, cx - rIn, c.height); x.fillRect(cx + rIn, 0, c.width, c.height);
  x.fillRect(0, 0, c.width, cy - rIn);
  x.strokeStyle = '#d8d6d0'; x.lineWidth = 10; x.beginPath(); x.arc(cx, cy, rIn + 6, Math.PI, 0); x.stroke();
  x.fillStyle = '#1c1c1c'; x.font = '700 50px "Arial Narrow", Arial, sans-serif';
  const text = 'LUZITANO FOOT-BALL CLUB', r = rIn + 44, a0 = Math.PI * 1.06, a1 = Math.PI * 1.94;
  for (let i = 0; i < text.length; i++) {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / text.length;
    x.save(); x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.rotate(a + Math.PI / 2); x.fillText(text[i], 0, 0); x.restore();
  }
  x.fillStyle = '#1c1c1c';
  fit('CAMPO DE JOGOS', 44, 640, 58);
  fit('«FRANCISCO GOMES SOCORRO»', 106, 1000, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
