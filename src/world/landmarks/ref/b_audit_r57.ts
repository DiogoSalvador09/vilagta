// 173661423, the municipal swimming pool on Rua Francisco Sá Carneiro, its east side (audit round 57; Google Street
// View at the real pano (-368.8, 456.8) looking 235, 2026-05, reference only; data/sv-look r57_1). The game drew this
// side in the peach render with a grey stone base that facade-specs gives the brick-clad street wall on the far side.
// Street View: all white; the long front's roof line rises from ~4.8 m at the south end to ~9.6 m at the north end;
// a terracotta panel on the south corner; four groups of wide low windows; "PISCINAS MUNICIPAIS" in grey letters; a
// ramp with dark railings climbing along the front to the door at the north end; a brown recess where it meets the
// taller white north block (small high windows); an asphalt car park with kerbed islands in front (roadFixes.ts).
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import { paintMat, textTex } from './kit';
import { lineFrame, tilesAt } from './en125Kit';

const RING: P[] = [[-390.5, 503.7], [-448.2, 520], [-445.5, 529.5], [-450.3, 530.9], [-449.5, 534], [-458.4, 536.5], [-474.4, 480], [-472.3, 479.4], [-473.8, 473.9], [-469.1, 472.6], [-470.4, 468.1], [-464.5, 466.5], [-465.2, 464.2], [-433.9, 455.5], [-434.7, 452.7], [-432.6, 452.1], [-433.2, 450], [-418.3, 445.8], [-417.2, 449.7], [-391.6, 442.5], [-390.6, 446.1], [-392.5, 446.6], [-389.7, 456.6], [-393, 457.6], [-392.1, 460.7], [-394.5, 461.3], [-393.4, 465.3], [-400.8, 467.3]];
const LO = 4.8, HI = 9.6;

function build(cb: CB) {
  const white = mats.plaster('#f4f4f1'), whiteM = paintMat('#f4f4f1', 0.85, 0), rail = paintMat('#3a3430', 0.6, 0.3), dark = paintMat('#2c3238', 0.2, 0.4);
  const win = (s: number, w: number) => ({ kind: 'win' as const, s, w, y0: 1.5, h: 1.15, col: '#f2f2ee', fill: 'glass' as const, cols: 3, rows: 1, frame: { c: '#f2f2ee', w: 0.08 } });
  // the long front, s from the south corner (the left of the photo)
  const h = house(cb, { a: [-390.5, 503.7], b: [-400.8, 467.3], ring: RING, mass: false, roof: false, eave: LO, wall: white,
    openings: [win(5.4, 2.2), win(7.8, 2.2), win(14.2, 2.2), win(16.6, 2.2), win(19, 2.2), win(22.6, 2.2), win(25, 2.2), win(28.4, 2.2), win(30.8, 2.2),
      { kind: 'door', s: 35.4, w: 1.8, y0: 1.0, h: 2.3, col: '#d8dcdc', fill: 'glass', cols: 2, rows: 2, frame: { c: '#d8dcdc', w: 0.08 } }] });
  const { F, L, g } = h;
  // the wall rising above the eave toward the north end, and the mono-pitch roof behind it
  const tri = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(L, 0), new THREE.Vector2(L, HI - LO)]);
  cb.geo(whiteM, new THREE.ExtrudeGeometry(tri, { depth: 0.25, bevelEnabled: false }), F, 0, -0.25, g + LO);
  // the hall itself: one volume at its LiDAR eave (7.5 m) under the one aerial-photo roof (10 Dec: a roof plane of mine
  // here sat over that roof)
  cb.mass(whiteM, RING, g - 0.5, g + 7.5);
  cb.box(whiteM, F, -0.05, L + 0.05, -0.05, 0.08, g + LO - 0.25, g + LO);
  // the terracotta panel on the south corner, the lettering
  cb.box(paintMat('#a8603e', 0.85, 0), F, 0, 2.6, 0, 0.03, g, g + 3.3);
  cb.plane(textTex(1024, 96, (x) => { x.clearRect(0, 0, 1024, 96); x.fillStyle = '#9aa0a4'; x.font = 'bold 64px Arial'; x.fillText('PISCINAS MUNICIPAIS', 150, 72); }), F, 17, 0.03, g + 3.6, 10, 0.95, { transparent: true });
  // the ramp: a white kerb-wall, the ramp deck rising north to a landing at the door, dark railings
  for (let s = 3; s < 34; s += 1.0) { const y = Math.min(1.0, (s - 3) / 26); cb.box(whiteM, F, s, s + 1.0, 0.2, 2.2, g, g + y + 0.05); }
  cb.box(whiteM, F, 34, 37.6, 0.2, 2.6, g, g + 1.0);
  for (let s = 3; s <= 37.6; s += 1.6) { const y = Math.min(1.0, (s - 3) / 26); cb.box(rail, F, s - 0.03, s + 0.03, 2.1, 2.16, g + y, g + y + 1.0); }
  for (let s = 3; s < 37.6; s += 1.0) { const y0 = Math.min(1.0, (s - 3) / 26), y1 = Math.min(1.0, (s - 2) / 26); cb.box(rail, F, s, s + 1.0, 2.1, 2.16, g + (y0 + y1) / 2 + 0.96, g + (y0 + y1) / 2 + 1.02); }
  cb.solid(F, 3, 37.6, 0.2, 2.6, g, g + 1.0);
  // the brown recess between the long front and the north block
  house(cb, { a: [-400.8, 467.3], b: [-393.4, 465.3], ring: RING, mass: false, roof: false, eave: HI, wall: mats.plaster('#8a5e44'), openings: [] });
  // the south street wall (facade-specs' Panoramax note, photo at the EV bays (-400, 508)): red-brown brick tile with
  // white pilasters every ~6 m, two large white-framed windows per bay high up (sill ~4 m) lighting the pool hall, small
  // horizontal windows low down; eave 7.5 m (LiDAR)
  const big = (s: number) => ({ kind: 'win' as const, s, w: 2.2, y0: 4.0, h: 2.4, col: '#f2f2ee', fill: 'glass' as const, cols: 3, rows: 3, frame: { c: '#f2f2ee', w: 0.1 } });
  const low = (s: number) => ({ kind: 'win' as const, s, w: 1.2, y0: 0.8, h: 0.45, col: '#f2f2ee', fill: 'glass' as const, cols: 2, rows: 1, frame: { c: '#f2f2ee', w: 0.06 } });
  const sw = house(cb, { a: [-448.2, 520], b: [-390.5, 503.7], ring: RING, mass: false, roof: false, eave: 7.5, wall: tilesAt('#a8583a', 0.25),
    openings: Array.from({ length: 9 }, (_, i) => 6 + i * 6).filter((m) => m < 58).flatMap((m) => [big(m - 1.5), big(m + 1.5), low(m)]) });
  for (let m = 3; m <= sw.L - 0.5; m += 6) cb.box(whiteM, sw.F, m - 0.2, m + 0.2, 0, 0.08, sw.g, sw.g + 7.5);
  cb.box(whiteM, sw.F, -0.05, sw.L + 0.05, -0.05, 0.12, sw.g + 7.3, sw.g + 7.6);
  // the side stair at the west end of the street wall (Street View 2026-05 at (-435.3, 531.2) looking 226, data/sv-look
  // stairs_st_pool_w; Diogo, 10 Dec: "missing stairs ... piscinas municipais"): a white concrete walkway ~1.9 m up and
  // ~1.6 m deep along the wall's first 14 m, reached by a straight flight (10 risers) up from the car park at its west end,
  // a red-brown tube railing along the walkway's edge and the flight
  { const rail = paintMat('#9a4a3a', 0.5, 0.4), up = 1.9, D = 1.6, n = 10, run = 3.4, G = cb.ground(sw.F.W(6, D + 1.5));   // (the car park's level here: the hall's base is the outline's lowest point, ~1.6 m down)
    cb.box(whiteM, sw.F, 1.6 + run, 14, 0, D, G + up - 0.3, G + up); cb.solid(sw.F, 1.6 + run, 14, 0, D, G + up - 0.3, G + up);
    for (let k = 0; k < n; k++) { const s0 = 1.6 + (run * k) / n, y = (up * (k + 1)) / n; cb.box(whiteM, sw.F, s0, 1.6 + run, 0, D, G, G + y); cb.solid(sw.F, s0, s0 + run / n, 0, D, G, G + y); }
    cb.box(whiteM, sw.F, 1.6 + run, 14, 0, D, G, G + up - 0.3);   // the walkway's front face down to the car park
    cb.box(whiteM, sw.F, 1.6, 1.6 + run, D - 0.05, D + 0.05, G, G + 0.2);
    for (let q = 5.0; q <= 14; q += 1.5) cb.box(rail, sw.F, q - 0.025, q + 0.025, D - 0.08, D - 0.03, G + up, G + up + 1.0);
    cb.box(rail, sw.F, 1.6 + run, 14, D - 0.08, D - 0.03, G + up + 0.95, G + up + 1.0);
    cb.box(rail, sw.F, 1.6 + run, 14, D - 0.08, D - 0.03, G + up + 0.45, G + up + 0.5);
    for (let k = 0; k <= n; k += 2) { const q = 1.6 + (run * k) / n, y = (up * k) / n; cb.box(rail, sw.F, q - 0.025, q + 0.025, D - 0.08, D - 0.03, G + y, G + y + 1.0); }
    const g2 = new THREE.CylinderGeometry(0.025, 0.025, Math.hypot(run, up), 6);   // the flight's handrail, sloping
    const hr = new THREE.Mesh(g2, rail); const [mx, mz] = sw.F.W(1.6 + run / 2, D - 0.055);
    hr.position.set(mx, G + up / 2 + 0.97, mz); hr.rotation.order = 'YXZ'; hr.rotation.y = -Math.atan2(sw.F.tz, sw.F.tx); hr.rotation.z = Math.PI / 2 - Math.atan2(up, run); cb.extras.push(hr); }
  // the north block: its first ~12 m tall (two small windows high up, a wider one lower), then a lower wing set back
  // ~1.5 m with a door and a strip window
  const n = lineFrame([-390.9, 467.3], [-388.6, 442.3]), Hn = 10.2, Hw = 6.4, S = 12;
  cb.box(whiteM, n.F, 0, S, -16, 0.3, g - 0.3, g + Hn);
  cb.mass(whiteM, [n.F.W(0, -16), n.F.W(S, -16), n.F.W(S, 0.3), n.F.W(0, 0.3)], g + Hn - 0.05, g + Hn + 0.02);
  cb.box(whiteM, n.F, S, n.L, -16, -1.2, g - 0.3, g + Hw);
  cb.mass(whiteM, [n.F.W(S, -16), n.F.W(n.L, -16), n.F.W(n.L, -1.2), n.F.W(S, -1.2)], g + Hw - 0.05, g + Hw + 0.02);
  for (const [s, y, w, hh] of [[3.6, 7.4, 0.7, 0.9], [5.6, 7.4, 0.7, 0.9], [8.6, 3.0, 1.8, 1.3]] as const) cb.box(dark, n.F, s - w / 2, s + w / 2, 0.3, 0.33, g + y, g + y + hh);
  cb.box(dark, n.F, 15, 17.2, -1.2, -1.17, g + 3.4, g + 4.1);
  cb.box(paintMat('#c9cdd0', 0.4, 0.3), n.F, 20.5, 22.1, -1.2, -1.17, g, g + 2.3);
  cb.solid(n.F, 0, S, -16, 0.3, g, g + Hn); cb.solid(n.F, S, n.L, -16, -1.2, g, g + Hw);
}

// Rua do Celeiro (audit round 57, pano (-531, -384) looking 66, data/sv-look r57_8): the game had two two-storey houses
// with windows round a paved yard; Street View: a vacant dry-grass lot between single-storey blind walls (OSM: one level,
// 3.8 m; heights.json's ~6.4 m is the houses behind). 701529613's south wall is white over a ~2.2 m rough stone base,
// 701533113's west wall plain white. The lot is scrub in roadFixes.ts.
function celeiro(cb: CB) {
  const r613: P[] = [[-524, -408.5], [-516.4, -392], [-523, -389], [-530.6, -405.5]], r113: P[] = [[-509.5, -395.2], [-501.5, -377.4], [-508.4, -374.2], [-516.4, -392]];
  house(cb, { a: [-523, -389], b: [-516.4, -392], ring: r613, eave: 3.8, wall: mats.plaster('#f2f1ec'), base: { y: 2.2, m: tilesAt('#c8a878', 0.4) }, openings: [] });
  house(cb, { a: [-516.4, -392], b: [-508.4, -374.2], ring: r113, eave: 3.8, wall: mats.plaster('#f2f1ec'), openings: [] });
}

const mod: RefModule = { name: 'audit-r57', ids: [173661423, 701529613, 701533113], build: (cb) => { build(cb); celeiro(cb); } };
export default mod;
