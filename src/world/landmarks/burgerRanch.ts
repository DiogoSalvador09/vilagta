// Burger Ranch (OSM 263130015, R. Prof. Egas Moniz by the Galp), rebuilt from Diogo's reference photos of Dec 2026
// (Street View May 2026 from the east and north-east, the 2022-25 photos of the front at dusk, the terrace, the
// counter, the kiosks and the stairs). Footprint OSM, roof height LiDAR (6.9 m). Walkable: ground floor, stairs, the
// upstairs room and the roof terrace.
//
// What the photos show (front = EAST face, onto the road; Galp to the NORTH):
//  - Ground floor: charcoal box, glazed full height in black frames on the east front and the north side, sliding
//    doors in the middle. Inside: grey large-format floor tiles, white ceiling with downlights; the counter across the
//    back (striped white-and-wood front, black top), a wall of menu screens over it under a wood-slat bulkhead, the
//    white "Ranch Café" counter end with its round logo, a grey-and-white patterned tile (azulejo) wall, a mustard
//    tufted bench with white and black shell chairs, two yellow EXPRESS self-order kiosks by the door, and a black
//    steel stair with wood treads rising along the north glass.
//  - The terrace slab: a thick light band with an LED line under it, glass balustrade on top.
//  - Upstairs, north corner: an indoor room (glass on the east and north, black louvres at the back), a wood-clad
//    block with the lit round logo at its front corner, the yellow "100% MARCA PORTUGUESA" sign and the "DRIVE THRU"
//    arrow on its top corner; "BURGER RANCH" in white letters on a black band over the north canopy.
//  - Upstairs, the rest: the terrace under a black pergola (bays of wood slats and beige fabric), big white
//    "BURGER RANCH" letters STANDING ON its front beam, white tables and yellow shell chairs, white planters with
//    palms; the room's wall to the terrace is wood-panelled with the lit logo.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, beam, paintMat, plasterMat, trs } from './kit';
import { nightUniforms } from '../lighting';

type P = [number, number];
export const BURGER: P[] = [[-485.8, 152.7], [-472.3, 149.3], [-469.8, 159.1], [-483.4, 162.4]];

/** The counter (game/burgerRanch/shop.ts): where the customer stands, the worker behind the till, the tray. */
export interface BurgerSite { order: THREE.Vector3; worker: THREE.Vector3; workerYaw: number; tray: THREE.Vector3; trayYaw: number }
export let BURGER_SITE: BurgerSite | null = null;

function textTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const logoTex = (ring = '#f2b01e') => textTex(512, 512, (x) => {
  x.fillStyle = '#17181a'; x.beginPath(); x.arc(256, 256, 252, 0, 7); x.fill();
  x.strokeStyle = ring; x.lineWidth = 16; x.beginPath(); x.arc(256, 256, 228, 0, 7); x.stroke();
  x.fillStyle = ring;
  x.beginPath(); x.ellipse(256, 236, 92, 48, 0, Math.PI, 0); x.fill();          // bun top
  x.fillRect(164, 250, 184, 18);                                                 // patty
  x.beginPath(); x.ellipse(256, 282, 92, 22, 0, 0, Math.PI); x.fill();           // bun bottom
  x.font = '800 62px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const arc = (word: string, r: number, mid: number, dir: 1 | -1) => {
    const step = 0.24 * dir;
    for (let i = 0; i < word.length; i++) {
      const ang = mid + (i - (word.length - 1) / 2) * step;
      x.save(); x.translate(256 + Math.cos(ang) * r, 256 + Math.sin(ang) * r); x.rotate(ang + (dir > 0 ? Math.PI / 2 : -Math.PI / 2)); x.fillText(word[i], 0, 0); x.restore();
    }
  };
  arc('BURGER', 170, -Math.PI / 2, 1); arc('RANCH', 170, Math.PI / 2, -1);
});

export function buildBurgerRanch(b: Batch, extras: THREE.Object3D[], terrain: Terrain, phys: Physics): void {
  const gb = new Batch();   // glass: no shadows, so daylight reaches the inside
  // ---- frame: a = metres out of the east face (negative = inside), l = along it (negative = north) ----
  const c0 = new THREE.Vector2(), qa = new THREE.Vector2(...BURGER[0]), qb = new THREE.Vector2(...BURGER[1]), qd = new THREE.Vector2(...BURGER[3]);
  for (const p of BURGER) c0.add(new THREE.Vector2(...p)); c0.multiplyScalar(0.25);
  const U = qb.clone().sub(qa), V = qd.clone().sub(qa);
  const D = U.length(), LEN = V.length(); U.normalize(); V.normalize();
  const hu = D / 2, hv = LEN / 2;
  const A = (a: number, l: number) => new THREE.Vector2(c0.x + U.x * (hu + a) + V.x * l, c0.y + U.y * (hu + a) + V.y * l);
  const ROT = Math.atan2(-U.y, U.x);                    // box rotation: local x -> U, local z -> V
  const FACE = { E: ROT + Math.PI / 2, W: ROT - Math.PI / 2, S: ROT, N: ROT + Math.PI };
  let FL = -Infinity; for (const p of BURGER) FL = Math.max(FL, terrain.heightAt(p[0], p[1]));
  FL += 0.06;                                           // finished floor, just above the highest pavement corner
  let lo = Infinity; for (const p of BURGER) lo = Math.min(lo, terrain.heightAt(p[0], p[1]));

  const G = 3.6, F2 = 3.95, H = 6.9;                    // slab underside, upstairs floor, roof / pergola top (LiDAR)
  const RL = -hv + 3.6;                                 // the upstairs room: l from -hv (north) to RL
  const RA = -0.9;                                      // ...and its east wall (set back behind the wood block)

  const R_ = phys.R;
  const col = (a0: number, a1: number, l0: number, l1: number, y0: number, y1: number) => {
    const p = A((a0 + a1) / 2, (l0 + l1) / 2), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ROT, 0));
    phys.world.createCollider(R_.ColliderDesc.cuboid(Math.abs(a1 - a0) / 2, Math.abs(y1 - y0) / 2, Math.abs(l1 - l0) / 2)
      .setTranslation(p.x, FL + (y0 + y1) / 2, p.y).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };
  const fb = (a0: number, a1: number, l0: number, l1: number, y0: number, y1: number, m: THREE.Material, into = b) => {
    const p = A((a0 + a1) / 2, (l0 + l1) / 2); into.box(m, Math.abs(a1 - a0), y1 - y0, Math.abs(l1 - l0), p.x, FL + y0, p.y, ROT);
  };
  const solid = (a0: number, a1: number, l0: number, l1: number, y0: number, y1: number, m: THREE.Material) => { fb(a0, a1, l0, l1, y0, y1, m); col(a0, a1, l0, l1, y0, y1); };
  const plane = (mat: THREE.Material, a: number, l: number, y: number, w: number, h: number, face: keyof typeof FACE) => {
    const p = A(a, l), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(p.x, FL + y, p.y); m.rotation.y = FACE[face]; extras.push(m); return m;
  };
  const W3 = (a: number, l: number, y: number) => { const p = A(a, l); return new THREE.Vector3(p.x, FL + y, p.y); };

  // ---- materials ----
  const char = paintMat('#2a2d31', 0.62, 0.12), black = paintMat('#121315', 0.45, 0.35), steel = paintMat('#c9ccd0', 0.3, 0.8);
  // the inside's own materials: they glow warm after dusk (synced below), like the lit restaurant in the night photos
  const WARM = '#ffe0b0';
  const inner = new THREE.MeshStandardMaterial({ color: '#efeeea', roughness: 0.85, emissive: WARM, emissiveIntensity: 0 });
  const ceil = new THREE.MeshStandardMaterial({ color: '#f4f3ef', roughness: 0.85, emissive: WARM, emissiveIntensity: 0 });
  const lightBand = paintMat('#e6e4df', 0.7, 0.05);
  const wood = new THREE.MeshStandardMaterial({ color: '#b98652', roughness: 0.62 });
  const woodDark = paintMat('#8a5e38', 0.7, 0);
  const fabric = new THREE.MeshStandardMaterial({ color: '#e7dcc2', roughness: 0.9, side: THREE.DoubleSide });
  const led = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff1d6', emissiveIntensity: 2.2 });
  const down = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e8', emissiveIntensity: 1.6 });
  const glass = new THREE.MeshStandardMaterial({ color: '#a9c3cc', transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.2, depthWrite: false });
  const yellow = new THREE.MeshStandardMaterial({ color: '#f0b91c', roughness: 0.45, side: THREE.DoubleSide });
  const mustard = paintMat('#d39a2c', 0.75, 0);
  const whiteP = new THREE.MeshStandardMaterial({ color: '#f1f0ec', roughness: 0.45, side: THREE.DoubleSide });
  const blackP = new THREE.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.45, side: THREE.DoubleSide });
  const tableW = paintMat('#f1f0ec', 0.4, 0.05);
  const tile = new THREE.MeshStandardMaterial({
    map: textTex(256, 256, (x) => {
      x.fillStyle = '#5a5b5d'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.05)`; x.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 10, 2); }
      x.fillStyle = '#4e4f51'; x.fillRect(0, 0, 256, 3); x.fillRect(0, 128, 256, 3); x.fillRect(0, 0, 3, 256);
    }, true), roughness: 0.5, emissive: WARM, emissiveIntensity: 0,
  });
  tile.emissiveMap = tile.map;
  b.setUV(tile, 1.2);
  const azul = new THREE.MeshStandardMaterial({
    map: textTex(256, 256, (x) => {   // grey-and-white patterned tiles, 4 x 4 per texture
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const X = i * 64, Y = j * 64, k = (i * 3 + j * 5) % 4;
        x.fillStyle = '#f2f1ec'; x.fillRect(X, Y, 64, 64);
        x.fillStyle = k === 0 ? '#5d6166' : k === 1 ? '#8b8f94' : '#3d4146';
        if (k === 0) { x.beginPath(); x.arc(X + 32, Y + 32, 22, 0, 7); x.fill(); x.fillStyle = '#f2f1ec'; x.beginPath(); x.arc(X + 32, Y + 32, 12, 0, 7); x.fill(); }
        else if (k === 1) { for (const [dx, dy] of [[0, 0], [64, 0], [0, 64], [64, 64]]) { x.beginPath(); x.arc(X + dx, Y + dy, 26, 0, 7); x.fill(); } }
        else if (k === 2) { x.beginPath(); x.moveTo(X + 32, Y + 4); x.lineTo(X + 60, Y + 32); x.lineTo(X + 32, Y + 60); x.lineTo(X + 4, Y + 32); x.fill(); }
        else { x.fillRect(X + 8, Y + 8, 20, 20); x.fillRect(X + 36, Y + 36, 20, 20); }
        x.strokeStyle = '#c9c7c0'; x.lineWidth = 2; x.strokeRect(X, Y, 64, 64);
      }
    }, true), roughness: 0.3, emissive: WARM, emissiveIntensity: 0,
  });
  azul.emissiveMap = azul.map;
  b.setUV(azul, 0.8);

  // =================================================================== ground floor
  // floor slab (down to the lowest pavement corner) with the grey tiles on top
  fb(-D, 0, -hv, hv, lo - FL - 0.3, -0.02, char); col(-D, 0, -hv, hv, lo - FL - 0.3, 0);
  fb(-D + 0.12, -0.05, -hv + 0.12, hv - 0.12, -0.02, 0, tile);
  // the closed walls: charcoal outside, white inside. West wall, south wall, north wall's back part.
  solid(-D, -D + 0.12, -hv, hv, 0, G, char);  fb(-D + 0.12, -D + 0.14, -hv + 0.1, hv - 0.1, 0, G - 0.3, inner);
  solid(-D, 0, hv - 0.12, hv, 0, G, char);    fb(-D + 0.1, -0.1, hv - 0.14, hv - 0.12, 0, G - 0.3, inner);
  solid(-D, -6.6, -hv, -hv + 0.12, 0, G, char); fb(-D + 0.1, -6.6, -hv + 0.12, -hv + 0.14, 0, G - 0.3, inner);
  for (let k = -D + 1.2; k < -0.5; k += 1.2) fb(k - 0.015, k + 0.015, hv, hv + 0.02, 0.05, G, black);   // panel seams (south)
  // glazed east front: black piers at the corners, mullions, a transom; the sliding doors open in the middle
  for (const l of [-hv, hv - 0.4]) solid(-0.35, 0.05, l, l + 0.4, 0, G, black);
  const dw = 0.95;
  for (const [l0, l1] of [[-hv + 0.4, -dw], [dw, hv - 0.4]]) {
    fb(-0.08, -0.04, l0, l1, 0.05, G - 0.55, glass, gb); col(-0.1, 0, l0, l1, 0, G - 0.55);
    const n = Math.max(1, Math.round((l1 - l0) / 1.35));
    for (let k = 0; k <= n; k++) { const l = l0 + ((l1 - l0) * k) / n; fb(-0.1, 0.02, l - 0.045, l + 0.045, 0, G - 0.5, black); }
  }
  fb(-0.1, 0.02, -hv + 0.4, hv - 0.4, G - 0.6, G - 0.5, black);                        // transom over glass and doors
  fb(-0.1, 0.02, -hv + 0.4, hv - 0.4, 0, 0.06, black);                                // sill
  fb(-0.08, -0.04, -hv + 0.4, hv - 0.4, G - 0.5, G - 0.05, glass, gb);                 // fanlights
  for (const s of [-1, 1]) {                                                            // door leaves slid open behind the fixed glass
    fb(-0.16, -0.12, s * dw - (s > 0 ? -0.05 : 0.9) , s * dw + (s > 0 ? 0.9 : 0.05), 0.02, G - 0.62, glass, gb);
    fb(-0.17, -0.11, s * (dw + 0.88) - 0.02, s * (dw + 0.88) + 0.02, 0.02, G - 0.62, black);
  }
  col(-0.1, 0, -hv + 0.4, hv - 0.4, G - 0.6, G);                                        // over the door
  // north side: glazed front part (photo 6/8) with mullions
  {
    const a0 = -6.6, a1 = -0.35;
    fb(a0, a1, -hv + 0.04, -hv + 0.08, 0.05, G - 0.05, glass, gb); col(a0, a1, -hv, -hv + 0.1, 0, G);
    for (let a = a0; a <= a1 + 0.01; a += (a1 - a0) / 5) fb(a - 0.045, a + 0.045, -hv - 0.02, -hv + 0.1, 0, G, black);
    fb(a0, a1, -hv - 0.02, -hv + 0.1, G - 0.6, G - 0.5, black);
  }
  // ceiling = the slab's underside, with round downlights and an LED panel line
  for (let a = -D + 1.6; a < -0.6; a += 2.0) for (let l = -hv + 1.8; l < hv - 0.6; l += 2.0) {
    if (l < -hv + 1.4 && a > -8.1 && a < -3.0) continue;   // not over the stair well
    const p = W3(a, l, G - 0.305); b.add(down, new THREE.CircleGeometry(0.09, 14).rotateX(Math.PI / 2), trs(p.x, p.y, p.z));
  }

  // ---- the open kitchen behind the counter (as in the real one: fryers and the grill under a steel hood, seen over
  // the heated pass under the menu screens). Kitchen: a in [-D, KP], l in [-1.0, hv]; a doorway at its south end.
  function buildKitchen() {
    const ss = paintMat('#b9bdc1', 0.32, 0.75), ssDark = paintMat('#6e7277', 0.4, 0.7), blackTop = paintMat('#1c1d1f', 0.35, 0.6);
    const oil = new THREE.MeshStandardMaterial({ color: '#c9902a', roughness: 0.15, metalness: 0.1 });
    const heat = new THREE.MeshStandardMaterial({ color: '#ffb46b', emissive: '#ff8a2a', emissiveIntensity: 1.4 });
    const pt = (a: number, l: number, y: number) => W3(a, l, y);
    // partition: a post at the north end, the low pass wall, the header that carries the menu screens; open above
    // the pass and fully open (a doorway) at the south end
    const PS = 3.4;                                                                       // pass from l=-0.7 to PS
    solid(KP - 0.12, KP, -1.0, -0.7, 0, G - 0.3, inner);
    solid(KP - 0.5, KP, -0.7, PS, 0, 0.95, ssDark); fb(KP - 0.52, KP + 0.02, -0.7, PS, 0.95, 0.99, ss);
    solid(KP - 0.12, KP, -0.7, hv - 0.12, 1.95, G - 0.3, inner);
    fb(KP - 0.13, KP + 0.01, -0.7, hv - 0.12, 1.93, 1.95, black);
    // the kitchen's north wall (behind the azulejo wall)
    solid(-D + 0.12, KP - 0.12, -1.04, -1.0, 0, G - 0.3, inner);
    // heat-lamp gantry over the pass, wrapped burgers in the chute
    fb(KP - 0.34, KP - 0.18, -0.55, PS - 0.15, 1.55, 1.6, ss);
    for (const l of [-0.6, PS - 0.2]) fb(KP - 0.3, KP - 0.22, l - 0.03, l + 0.03, 0.99, 1.55, ss);
    for (let l = -0.2; l < PS - 0.3; l += 0.7) { const p = pt(KP - 0.26, l, 1.52); b.add(heat, new THREE.CylinderGeometry(0.06, 0.09, 0.06, 14, 1, true), trs(p.x, p.y, p.z)); b.add(heat, new THREE.CircleGeometry(0.06, 14).rotateX(Math.PI / 2), trs(p.x, p.y - 0.01, p.z)); }
    const wrapM = [paintMat('#f2b01e', 0.7, 0), paintMat('#c8102e', 0.7, 0), paintMat('#f1ece0', 0.7, 0)];
    for (let i = 0; i < 9; i++) { const p = pt(KP - 0.25 + (i % 2) * 0.08, 0.3 + i * 0.17, 0.99); b.box(wrapM[i % 3], 0.11, 0.05, 0.11, p.x, p.y, p.z, ROT + i * 0.3); }
    // soft-serve machine at the north end of the pass, the drinks fountain at the south end
    fb(KP - 0.48, KP - 0.05, -0.68, -0.3, 0.99, 1.75, ss);
    for (const l of [-0.6, -0.38]) fb(KP - 0.02, KP + 0.04, l - 0.02, l + 0.02, 1.25, 1.42, black);
    fb(KP - 0.48, KP - 0.04, PS - 0.75, PS - 0.05, 0.99, 1.85, paintMat('#1d4fa3', 0.4, 0.2));
    fb(KP - 0.04, KP - 0.02, PS - 0.7, PS - 0.1, 1.5, 1.8, new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#4a8ad6', emissiveIntensity: 0.6 }));
    for (let k = 0; k < 4; k++) { const l = PS - 0.65 + k * 0.15; fb(KP - 0.03, KP + 0.03, l - 0.02, l + 0.02, 1.3, 1.4, black); }
    fb(KP - 0.04, KP + 0.06, PS - 0.72, PS - 0.08, 1.08, 1.1, ssDark);                     // drip tray
    // along the west wall: fridge, prep table, griddle, two fryers, fries station, sink; a steel splashback
    const WA = -D + 0.14, EA = -D + 0.9;
    fb(WA, WA + 0.02, -0.98, hv - 0.14, 0.9, 2.05, ss);
    solid(WA, EA, -0.98, -0.15, 0, 2.0, ss); fb(EA, EA + 0.01, -0.95, -0.18, 0.1, 1.95, ssDark);
    fb(EA + 0.01, EA + 0.04, -0.3, -0.25, 0.8, 1.6, black);                               // fridge handle
    solid(WA, EA, -0.15, hv - 0.14, 0, 0.86, ssDark);                                      // the run of steel cabinets
    fb(WA, EA + 0.02, -0.15, 1.0, 0.86, 0.9, ss);                                          // prep table top
    for (let i = 0; i < 4; i++) { const p = pt(WA + 0.45, 0.05 + i * 0.25, 0.9); b.add(paintMat('#c98a3e', 0.6, 0), new THREE.SphereGeometry(0.055, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1), trs(p.x, p.y, p.z)); }
    fb(WA, EA + 0.02, 1.0, 2.0, 0.86, 0.9, blackTop);                                      // the griddle
    for (let i = 0; i < 6; i++) { const p = pt(WA + 0.3 + (i % 2) * 0.25, 1.15 + Math.floor(i / 2) * 0.3, 0.9); b.cyl(paintMat('#5a3018', 0.85, 0), 0.055, 0.055, 0.014, p.x, p.y, p.z, 14); }
    for (const l0 of [2.0, 2.5]) {                                                         // fryers: oil wells and baskets
      fb(WA, EA + 0.02, l0, l0 + 0.5, 0.86, 0.94, ss);
      fb(WA + 0.25, EA - 0.1, l0 + 0.06, l0 + 0.44, 0.9, 0.941, oil);
      fb(WA + 0.3, EA - 0.15, l0 + 0.1, l0 + 0.4, 0.95, 1.08, paintMat('#9aa0a6', 0.5, 0.8));
      fb(EA - 0.12, EA + 0.1, l0 + 0.23, l0 + 0.27, 1.06, 1.08, black);
    }
    fb(WA, EA + 0.02, 3.0, 3.8, 0.86, 0.9, ss);                                            // fries station
    for (let i = 0; i < 20; i++) { const p = pt(WA + 0.3 + (i % 5) * 0.08, 3.15 + Math.floor(i / 5) * 0.14, 0.9); b.box(paintMat('#f2c14a', 0.7, 0), 0.012, 0.03 + (i % 3) * 0.01, 0.1, p.x, p.y, p.z, ROT + i); }
    fb(WA, EA + 0.02, 3.8, hv - 0.14, 0.86, 0.9, ss);                                      // sink
    fb(WA + 0.2, EA - 0.1, 4.0, hv - 0.4, 0.75, 0.901, ssDark);
    fb(WA + 0.05, WA + 0.1, 4.3, 4.34, 0.9, 1.2, ss); fb(WA + 0.05, WA + 0.3, 4.3, 4.34, 1.16, 1.2, ss);
    // the hood over the griddle and fryers, its duct up into the ceiling
    fb(WA, EA + 0.15, 0.9, 3.1, 2.05, 2.55, ss); fb(WA, EA + 0.15, 0.9, 3.1, 2.04, 2.05, paintMat('#d9dcdf', 0.6, 0.3));
    fb(WA, WA + 0.5, 1.7, 2.3, 2.55, G - 0.3, ss);
    for (let l = 1.1; l < 3.0; l += 0.6) fb(WA + 0.2, WA + 0.5, l, l + 0.3, 2.035, 2.04, down);
    // shelves on the wall above the prep table: boxes, cups
    fb(WA, WA + 0.3, -0.1, 0.95, 1.6, 1.63, ss);
    for (let i = 0; i < 4; i++) fb(WA + 0.03, WA + 0.27, -0.05 + i * 0.25, 0.15 + i * 0.25, 1.63, 1.83, wrapM[i % 3]);
  }

  // ---- the counter across the back: kitchen partition, back counter, menu screens, wood-slat bulkhead ----
  const KP = -D + 2.6;                                                                  // kitchen partition (its east face)
  const CA = KP + 0.9;                                                                  // front counter, its back edge
  buildKitchen();
  {
    const l0 = -0.7, l1 = hv - 1.1;
    const stripe = new THREE.MeshStandardMaterial({
      map: textTex(64, 256, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f3f1ea' : '#c79a62'; x.fillRect(0, i * 32, 64, 32); } }), roughness: 0.5,
    });
    solid(CA, CA + 0.75, l0, l1, 0, 1.0, inner);
    plane(stripe, CA + 0.751, (l0 + l1) / 2, 0.55, l1 - l0, 0.9, 'E');
    fb(CA - 0.02, CA + 0.8, l0 - 0.02, l1 + 0.02, 1.0, 1.06, black);                    // black top
    fb(CA + 0.74, CA + 0.78, l0, l1, 0.0, 0.12, black);                                 // kick
    fb(CA + 0.76, CA + 0.77, l0, l1, 1.0, 1.01, led);
    for (const l of [0.4, 1.9]) { fb(CA + 0.1, CA + 0.4, l, l + 0.35, 1.06, 1.42, black); fb(CA + 0.38, CA + 0.4, l + 0.03, l + 0.32, 1.12, 1.38, new THREE.MeshStandardMaterial({ color: '#1e2c3a', emissive: '#4a7fb0', emissiveIntensity: 0.6 })); }   // tills
    BURGER_SITE = {
      order: W3(CA + 1.3, 1.2, 0), worker: W3(KP + 0.45, 1.2, 0), workerYaw: FACE.E,
      tray: W3(CA + 0.52, 1.35, 1.06), trayYaw: ROT + Math.PI / 2,
    };
    // the white "Ranch Café" end, with its round logo
    solid(CA, CA + 0.75, -1.65, l0, 0, 1.1, inner);
    const cafe = textTex(256, 256, (x) => {
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
      x.strokeStyle = '#b0472a'; x.lineWidth = 12; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.stroke();
      x.fillStyle = '#6b3a22'; x.font = '800 34px Arial'; x.textAlign = 'center'; x.fillText('RANCH', 128, 72); x.fillText('CAFÉ', 128, 206);
      x.beginPath(); x.ellipse(128, 132, 44, 26, 0, 0, Math.PI); x.fill(); x.fillRect(84, 124, 88, 8);
    });
    plane(new THREE.MeshStandardMaterial({ map: cafe, transparent: true, alphaTest: 0.5 }), CA + 0.752, (-1.65 + l0) / 2, 0.6, 0.62, 0.62, 'E');
    // menu screens on the partition, under the wood-slat bulkhead
    const menu = textTex(2048, 256, (x) => {
      const cols = ['#f4f1e8', '#f4f1e8', '#2f8f3f', '#f2c21c', '#2a8fd0', '#f4f1e8', '#e9e2cf'];
      const w = 2048 / cols.length;
      for (let i = 0; i < cols.length; i++) {
        const X = i * w; x.fillStyle = '#111'; x.fillRect(X, 0, w, 256); x.fillStyle = cols[i]; x.fillRect(X + 6, 6, w - 12, 244);
        for (let k = 0; k < 4; k++) {
          const cy = 40 + k * 56, cx = X + 60 + (k % 2) * 140;
          x.fillStyle = '#d08a3c'; x.beginPath(); x.ellipse(cx, cy, 40, 18, 0, Math.PI, 0); x.fill();
          x.fillStyle = '#5a2e17'; x.fillRect(cx - 40, cy, 80, 8); x.fillStyle = '#7bb342'; x.fillRect(cx - 42, cy + 8, 84, 4);
          x.fillStyle = '#d08a3c'; x.fillRect(cx - 38, cy + 12, 76, 10);
        }
        x.fillStyle = i === 2 || i === 4 ? '#ffffff' : '#c62828'; x.font = '800 30px Arial'; x.textAlign = 'right';
        x.fillText(i === 2 ? 'MENU Nº5' : i === 3 ? '€ 5,95' : i === 4 ? 'GELADOS' : '€ ' + (6 + i) + ',50', X + w - 14, 236);
      }
    });
    const menuM = plane(new THREE.MeshStandardMaterial({ map: menu, emissive: '#ffffff', emissiveMap: menu, emissiveIntensity: 0.75, roughness: 0.3 }), KP + 0.01, (l0 + l1) / 2 - 0.2, 2.35, l1 - l0 + 0.6, 0.82, 'E');
    let lastN = -1;
    menuM.onBeforeRender = () => {
      const n = nightUniforms.uNight.value;
      if (Math.abs(n - lastN) < 0.002) return;
      lastN = n;
      inner.emissiveIntensity = ceil.emissiveIntensity = 0.04 + n * 0.42;
      tile.emissiveIntensity = azul.emissiveIntensity = n * 0.3;
    };
    for (let a = KP; a < CA + 0.9; a += 0.14) fb(a, a + 0.06, l0 - 0.3, l1 + 0.2, G - 0.62, G - 0.3, wood);   // slat bulkhead
    fb(KP, CA + 0.9, l0 - 0.3, l1 + 0.2, G - 0.32, G - 0.3, black);
  }
  // azulejo wall north of the counter, with the mustard tufted bench and shell chairs
  fb(KP - 0.12, KP + 0.005, -hv + 0.12, -1.0, 0, G - 0.3, azul);
  col(KP - 0.12, KP, -hv, -1.0, 0, G);
  {
    const l0 = -hv + 1.35, l1 = -1.1;
    solid(KP, KP + 0.6, l0, l1, 0, 0.45, mustard);
    fb(KP, KP + 0.2, l0, l1, 0.45, 1.15, mustard);
    for (let l = l0 + 0.3; l < l1; l += 0.45) for (const y of [0.65, 0.95]) fb(KP + 0.2, KP + 0.21, l - 0.01, l + 0.01, y - 0.01, y + 0.01, paintMat('#8a5f1c', 0.8, 0));   // tufting
  }

  // ---- seating: wood-top tables with white and black shell chairs ----
  const shellG = new THREE.CylinderGeometry(0.29, 0.24, 0.34, 20, 1, true, -Math.PI * 0.62, Math.PI * 1.24); shellG.translate(0, 0.17, 0); shellG.scale(1, 1, 0.9);
  const seatG = new THREE.CylinderGeometry(0.25, 0.23, 0.05, 20);
  const legG = new THREE.CylinderGeometry(0.012, 0.012, 0.45, 6);
  const chair = (m: THREE.Material, legs: THREE.Material, p: THREE.Vector3, yaw: number) => {
    b.add(m, seatG, trs(p.x, p.y + 0.45, p.z, yaw)); b.add(m, shellG, trs(p.x, p.y + 0.45, p.z, yaw));
    for (const [dx, dz] of [[0.17, 0.17], [-0.17, 0.17], [0.17, -0.17], [-0.17, -0.17]]) b.add(legs, legG, trs(p.x + dx, p.y + 0.225, p.z + dz));
  };
  const table = (top: THREE.Material, a: number, l: number, y: number, chairs: THREE.Material[], legs: THREE.Material, w = 0.8, d = 1.2) => {
    const p = W3(a, l, y);
    b.box(top, w, 0.04, d, p.x, p.y + 0.74, p.z, ROT);
    b.add(black, new THREE.CylinderGeometry(0.035, 0.035, 0.74, 8), trs(p.x, p.y + 0.37, p.z));
    b.add(black, new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16), trs(p.x, p.y + 0.015, p.z));
    let i = 0;
    for (const s of [-1, 1]) for (const dl of [-d / 4, d / 4]) {
      const q = W3(a + s * (w / 2 + 0.28), l + dl, y);
      chair(chairs[i++ % chairs.length], legs, q, ROT + (s > 0 ? Math.PI / 2 : -Math.PI / 2));   // the shell's back away from the table
    }
  };
  // along the north and south walls: the aisle from the door to the counter stays clear
  for (const [a, l] of [[-5.0, -2.5], [-7.5, -2.5], [-5.2, 3.3], [-7.6, 3.3]] as P[]) table(wood, a, l, 0, [whiteP, blackP, whiteP, whiteP], woodDark);
  { const t = W3(KP + 1.2, -hv + 2.2, 0); b.box(wood, 0.7, 0.04, 0.7, t.x, t.y + 0.74, t.z, ROT); b.add(black, new THREE.CylinderGeometry(0.035, 0.035, 0.74, 8), trs(t.x, t.y + 0.37, t.z)); chair(whiteP, woodDark, W3(KP + 1.75, -hv + 2.2, 0), ROT + Math.PI / 2); }

  // ---- two yellow EXPRESS self-order kiosks by the door ----
  const kiosk = textTex(256, 512, (x) => {
    x.fillStyle = '#f5c400'; x.fillRect(0, 0, 256, 512);
    x.fillStyle = '#1a1a1a'; x.font = '900 46px Arial'; x.textAlign = 'center'; x.fillText('EXPRESS', 128, 62); x.font = '600 20px Arial'; x.fillText('PEDIDO · ORDER', 128, 92);
    x.fillStyle = '#ffffff'; x.fillRect(22, 112, 212, 300);
    const g2 = x.createLinearGradient(0, 120, 0, 400); g2.addColorStop(0, '#c4342b'); g2.addColorStop(1, '#f2b01e'); x.fillStyle = g2; x.fillRect(30, 120, 196, 284);
    x.fillStyle = '#ffffff'; x.font = '700 22px Arial'; x.fillText('TOCA PARA', 128, 330); x.fillText('COMEÇAR', 128, 356);
    x.fillStyle = '#f2f2f2'; x.fillRect(22, 424, 212, 70); x.fillStyle = '#333'; x.fillRect(60, 440, 60, 26); x.beginPath(); x.arc(186, 458, 18, 0, 7); x.fill();
  });
  const kioskM = new THREE.MeshStandardMaterial({ map: kiosk, emissive: '#ffffff', emissiveMap: kiosk, emissiveIntensity: 0.25, roughness: 0.4 });
  for (const l of [2.1, 3.3]) {
    solid(-3.1, -2.95, l - 0.33, l + 0.33, 0, 1.75, paintMat('#f5c400', 0.4, 0.05));
    fb(-3.15, -2.9, l - 0.12, l + 0.12, 0, 0.05, black);
    plane(kioskM, -2.949, l, 0.95, 0.62, 1.55, 'E');
  }

  // ---- the stair: black steel stringers, wood treads, a black railing; rises west along the north glass ----
  {
    const s0 = -2.4, s1 = -7.9, n = 22, run = (s0 - s1) / n, rise = F2 / n;
    const l0 = -hv + 0.15, l1 = -hv + 1.3;
    for (let i = 0; i < n; i++) {
      const a = s0 - (i + 0.5) * run;
      fb(a - run / 2 - 0.02, a + run / 2, l0, l1, (i + 1) * rise - 0.045, (i + 1) * rise, wood);
    }
    for (const l of [l0 + 0.03, l1 - 0.03]) b.add(black, beam(W3(s0 + 0.1, l, -0.05), W3(s1, l, F2 - 0.1), 0.05, 0.28));
    for (let i = 0; i <= n; i += 2) { const a = s0 - i * run; fb(a - 0.012, a + 0.012, l1 - 0.03, l1 - 0.01, i * rise, i * rise + 0.95, black); }
    b.add(black, beam(W3(s0, l1 - 0.02, 0.95), W3(s1, l1 - 0.02, F2 + 0.95), 0.05, 0.04));
    // ramp collider under the nosings (the player walks it like a slope)
    const p0 = W3(s0 + 0.15, (l0 + l1) / 2, 0.0), p1 = W3(s1 - 0.1, (l0 + l1) / 2, F2), mid = p0.clone().add(p1).multiplyScalar(0.5);
    const len = p0.distanceTo(p1), ang = Math.atan2(F2, s0 - s1 + 0.25);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ROT, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -ang));
    phys.world.createCollider(R_.ColliderDesc.cuboid(len / 2, 0.05, (l1 - l0) / 2).setTranslation(mid.x, mid.y - 0.06, mid.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  }

  // =================================================================== the slab (ceiling below, terrace floor above)
  const W0 = -8.05, W1 = -3.1, WL = -hv + 1.4;            // the stair well: a in [W0, W1], l in [-hv, WL]
  const slab = (a0: number, a1: number, l0: number, l1: number) => { fb(a0, a1, l0, l1, G - 0.3, F2 - 0.02, ceil); col(a0, a1, l0, l1, G - 0.3, F2); fb(a0, a1, l0, l1, F2 - 0.02, F2, tile); };
  slab(-D, 0, WL, hv); slab(-D, W0, -hv, WL); slab(W1, 0, -hv, WL);
  // the well's railing upstairs: glass on a steel edge
  fb(W0, W1, WL - 0.04, WL, F2, F2 + 1.05, glass, gb); col(W0 + 0.2, W1, WL - 0.05, WL, F2, F2 + 1.05);
  fb(W0, W1, WL - 0.05, WL + 0.01, F2 + 1.0, F2 + 1.05, steel);
  fb(W1, W1 + 0.04, -hv, WL, F2, F2 + 1.05, glass, gb); col(W1, W1 + 0.05, -hv, WL, F2, F2 + 1.05);
  // the light band round the terrace edge (east and south), with the LED line under it
  fb(0, 0.5, -hv, hv + 0.5, G - 0.2, F2 + 0.3, lightBand); col(0, 0.5, -hv, hv + 0.5, G - 0.2, F2 + 0.3);
  fb(-D, 0, hv, hv + 0.5, G - 0.2, F2 + 0.3, lightBand); col(-D, 0, hv, hv + 0.5, G - 0.2, F2 + 0.3);
  fb(0.42, 0.46, -hv, hv + 0.45, G - 0.24, G - 0.2, led); fb(-D, 0.46, hv + 0.42, hv + 0.46, G - 0.24, G - 0.2, led);
  fb(-0.02, 0.0, -hv + 0.4, hv - 0.4, G - 0.2, G, char);                                // fascia over the glazing

  // =================================================================== upstairs: the room in the north corner
  // north wall: a black band with the letters over a canopy; glass at the front, black louvres at the back
  fb(-D, RA, -hv - 0.02, -hv + 0.12, F2, F2 + 1.05, black); col(-D, RA, -hv, -hv + 0.12, F2, H);
  {
    fb(-D + 0.4, -0.2, -hv - 1.1, -hv, G - 0.1, G + 0.2, char);                         // canopy over the ground-floor glass
    fb(-D + 0.4, -0.2, -hv - 1.12, -hv - 1.08, G - 0.14, G - 0.1, led);
    const g0 = -6.6;                                                                    // glass from here to the front
    fb(g0, RA, -hv + 0.04, -hv + 0.08, F2 + 1.05, H - 0.35, glass, gb);
    for (let a = g0; a <= RA + 0.01; a += (RA - g0) / 4) fb(a - 0.04, a + 0.04, -hv - 0.02, -hv + 0.1, F2 + 1.05, H - 0.35, black);
    fb(-D, g0, -hv + 0.02, -hv + 0.12, F2 + 1.05, H - 0.35, char);
    for (let a = -D + 0.2; a < g0; a += 0.28) fb(a - 0.04, a + 0.04, -hv - 0.1, -hv + 0.02, F2 + 1.15, H - 0.45, black);   // louvres
  }
  // west wall, south wall to the terrace (wood panelled, the lit logo, a glass door), east wall (glass)
  solid(-D, -D + 0.15, -hv, RL, F2, H, char); fb(-D + 0.15, -D + 0.17, -hv + 0.15, RL - 0.15, F2, H - 0.3, azul);
  {
    const d0 = -12.6, d1 = -6.6;                                                        // wide open onto the terrace (no door)
    solid(-D, d0, RL - 0.15, RL, F2, H - 0.3, inner);
    solid(d1, RA, RL - 0.15, RL, F2, H - 0.3, inner);
    solid(d0, d1, RL - 0.15, RL, F2 + 2.6, H - 0.3, inner);                              // header over the opening
    // terrace side: wood panels with dark joints, the backlit logo, two little speakers
    const p0 = -6.6, p1 = RA;
    fb(p0, p1, RL, RL + 0.06, F2, H - 0.3, wood);
    for (const y of [F2 + 0.9, F2 + 1.8]) fb(p0, p1, RL + 0.06, RL + 0.065, y - 0.01, y + 0.01, woodDark);
    for (let a = p0 + 1.4; a < p1; a += 1.4) fb(a - 0.01, a + 0.01, RL + 0.06, RL + 0.065, F2, H - 0.3, woodDark);
    const lg = logoTex();
    plane(new THREE.MeshStandardMaterial({ map: lg, transparent: true, alphaTest: 0.5, emissive: '#ffffff', emissiveMap: lg, emissiveIntensity: 0.55 }), (p0 + p1) / 2, RL + 0.1, F2 + 1.45, 1.6, 1.6, 'S');
    const halo = new THREE.MeshBasicMaterial({ color: '#ffcc55', transparent: true, opacity: 0.35, depthWrite: false });
    { const hm = plane(halo, (p0 + p1) / 2, RL + 0.08, F2 + 1.45, 1.85, 1.85, 'S'); hm.geometry.dispose(); (hm as THREE.Mesh<THREE.BufferGeometry>).geometry = new THREE.CircleGeometry(0.92, 40); }
    for (const a of [p0 + 0.4, p1 - 0.4]) fb(a - 0.1, a + 0.1, RL + 0.06, RL + 0.2, H - 0.75, H - 0.5, inner);
    fb(-D, d0, RL, RL + 0.02, F2, H - 0.3, inner); fb(d0, p0, RL, RL + 0.02, F2 + 2.6, H - 0.3, inner);
  }
  fb(RA - 0.04, RA, -hv + 0.12, RL - 0.15, F2, H - 0.35, glass, gb); col(RA - 0.05, RA, -hv, RL, F2, H);
  for (let l = -hv; l <= RL + 0.01; l += (RL + hv) / 3) fb(RA - 0.06, RA + 0.02, l - 0.04, l + 0.04, F2, H - 0.3, black);
  // the room's roof with a white fascia all round
  solid(-D, RA, -hv, RL, H - 0.3, H, lightBand);
  fb(-D + 0.15, RA, -hv + 0.12, RL - 0.15, H - 0.31, H - 0.3, ceil);                   // its ceiling inside
  fb(-D + 0.15, RA - 0.05, -hv + 0.12, -hv + 0.14, F2, F2 + 1.05, inner);              // inner lining of the north wall
  fb(-D + 0.15, -6.6, -hv + 0.12, -hv + 0.14, F2 + 1.05, H - 0.3, inner);
  fb(RA, RA + 0.06, -hv - 0.04, RL, H - 0.45, H + 0.02, lightBand);
  fb(-D, RA + 0.06, -hv - 0.1, -hv - 0.04, H - 0.45, H + 0.02, lightBand);
  for (let a = -D + 1.5; a < RA - 0.5; a += 2.2) for (const l of [-hv + 1.0, RL - 1.0]) { const p = W3(a, l, H - 0.305); b.add(down, new THREE.CircleGeometry(0.09, 14).rotateX(Math.PI / 2), trs(p.x, p.y, p.z)); }
  // inside: a few tables, a round clock on the east end of the azulejo wall
  for (const [a, l] of [[-12.6, -3.3], [-10.3, -3.3], [-4.6, -2.4], [-2.1, -2.7]] as P[]) table(tableW, a, l, F2, [yellow, whiteP], black);
  {
    const clock = textTex(256, 256, (x) => {
      x.fillStyle = '#fbfbf8'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 6; x.stroke();
      x.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; x.fillRect(128 + Math.cos(t) * 100 - 3, 128 + Math.sin(t) * 100 - 3, 6, 6); }
      x.lineWidth = 7; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 60); x.moveTo(128, 128); x.lineTo(178, 140); x.stroke();
    });
    plane(new THREE.MeshStandardMaterial({ map: clock, transparent: true, alphaTest: 0.5 }), -D + 0.18, -hv + 1.6, F2 + 1.9, 0.6, 0.6, 'E');
  }

  // ---- the wood-clad block with the lit logo at the front corner ----
  solid(RA, 0.45, -hv, -hv + 2.6, F2 + 0.3, F2 + 2.35, wood);
  for (let y = F2 + 0.55; y < F2 + 2.35; y += 0.3) fb(0.45, 0.47, -hv, -hv + 2.6, y, y + 0.02, woodDark);
  fb(RA, 0.47, -hv, -hv + 2.6, F2 + 2.35, F2 + 2.45, black);
  {
    const lg = logoTex();
    plane(new THREE.MeshStandardMaterial({ map: lg, transparent: true, alphaTest: 0.5, emissive: '#ffffff', emissiveMap: lg, emissiveIntensity: 0.8 }), 0.475, -hv + 1.3, F2 + 1.35, 1.6, 1.6, 'E');
    plane(new THREE.MeshStandardMaterial({ map: lg, transparent: true, alphaTest: 0.5, emissive: '#ffffff', emissiveMap: lg, emissiveIntensity: 0.8 }), (RA + 0.45) / 2, -hv - 0.005, F2 + 1.35, 1.1, 1.1, 'N');
  }

  // ---- the yellow "100% MARCA PORTUGUESA" and "DRIVE THRU" signs on the room's top corner ----
  {
    const marca = textTex(256, 320, (x) => {
      x.fillStyle = '#ffd400'; x.fillRect(0, 0, 256, 320); x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(8, 8, 240, 304);
      x.fillStyle = '#111'; x.textAlign = 'center';
      x.beginPath(); x.moveTo(98, 30); x.lineTo(158, 30); x.lineTo(158, 80); x.quadraticCurveTo(128, 104, 98, 80); x.closePath(); x.fill();
      x.fillStyle = '#ffd400'; x.fillRect(118, 44, 20, 30); x.fillStyle = '#111';
      x.font = '900 78px Arial'; x.fillText('100%', 128, 180); x.font = '800 46px Arial'; x.fillText('MARCA', 128, 236); x.font = '700 30px Arial'; x.fillText('PORTUGUESA', 128, 280);
    });
    const drv = textTex(256, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#111'; x.lineWidth = 4; x.strokeRect(3, 3, 250, 58); x.fillStyle = '#111'; x.font = '800 32px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('◄ DRIVE THRU', 128, 34); });
    fb(RA + 0.05, RA + 0.2, -hv + 0.2, -hv + 1.2, H - 0.9, H + 1.0, black);           // backing post
    plane(new THREE.MeshStandardMaterial({ map: marca, emissive: '#ffffff', emissiveMap: marca, emissiveIntensity: 0.35 }), RA + 0.21, -hv + 0.7, H + 0.35, 0.95, 1.2, 'E');
    plane(new THREE.MeshStandardMaterial({ map: drv, emissive: '#ffffff', emissiveMap: drv, emissiveIntensity: 0.2 }), RA + 0.21, -hv + 0.7, H - 0.55, 1.2, 0.3, 'E');
  }

  // =================================================================== the terrace and its pergola
  // glass balustrade on the white upstand, east (from the wood block on), south and west
  const rail = (a0: number, a1: number, l0: number, l1: number) => { fb(a0, a1, l0, l1, F2 + 0.3, F2 + 1.15, glass, gb); col(a0, a1, l0, l1, F2, F2 + 1.15); fb(a0, a1, l0, l1, F2 + 1.12, F2 + 1.16, steel); };
  rail(0.38, 0.42, -hv + 2.6, hv + 0.45); rail(-D, 0.42, hv + 0.38, hv + 0.42);
  fb(-D, -D + 0.25, RL, hv + 0.5, F2, F2 + 0.3, lightBand); rail(-D + 0.1, -D + 0.14, RL, hv + 0.4);
  // pergola: black posts and beams; bays of wood slats and beige fabric
  const PA = -6.6, PH = H;                                                              // back beam, pergola top
  for (const [a, l] of [[0.25, hv + 0.25], [PA, hv + 0.25]] as P[]) solid(a - 0.1, a + 0.1, l - 0.1, l + 0.1, F2 + 0.3, PH, black);
  fb(0.05, 0.45, -hv - 0.1, hv + 0.35, PH - 0.42, PH, black);                         // front beam (also carries the letters)
  fb(PA - 0.1, 0.45, hv + 0.15, hv + 0.35, PH - 0.42, PH, black);                     // south beam
  fb(PA - 0.1, PA + 0.1, RL, hv + 0.35, PH - 0.42, PH, black);                        // back beam
  const bays = 4, bw = (hv + 0.15 - RL) / bays;
  for (let k = 0; k < bays; k++) {
    const l0 = RL + k * bw, l1 = l0 + bw;
    if (k % 2 === 0) for (let a = PA + 0.15; a < 0.05; a += 0.2) fb(a, a + 0.08, l0 + 0.05, l1 - 0.05, PH - 0.38, PH - 0.28, wood);
    else { const p = W3((PA + 0.05) / 2, (l0 + l1) / 2, PH - 0.33); b.add(fabric, new THREE.PlaneGeometry(-PA - 0.2, bw - 0.1).rotateX(-Math.PI / 2), trs(p.x, p.y, p.z, ROT)); }
    fb(PA, 0.45, l1 - 0.05, l1 + 0.05, PH - 0.42, PH - 0.05, black);
    { const p = W3(-2.2, (l0 + l1) / 2, PH - 0.43); b.box(led, 0.06, 0.03, 1.2, p.x, p.y, p.z, ROT + Math.PI / 2); }   // the tube lights
  }
  // the letters STANDING on the front beam: a stack of cut-outs (solid from any angle) on a black raceway
  {
    let tw = 0;
    const word = textTex(2048, 256, (x) => {
      x.clearRect(0, 0, 2048, 256); x.fillStyle = '#ffffff'; let px = 230;
      x.font = `900 ${px}px "Arial Black", Arial, sans-serif`; tw = x.measureText('BURGER RANCH').width;
      if (tw > 2000) { px = Math.floor((px * 2000) / tw); x.font = `900 ${px}px "Arial Black", Arial, sans-serif`; tw = x.measureText('BURGER RANCH').width; }
      x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('BURGER RANCH', 1024, 250);
    });
    const face = new THREE.MeshStandardMaterial({ map: word, transparent: true, alphaTest: 0.45, emissive: '#ffffff', emissiveMap: word, emissiveIntensity: 0.9, side: THREE.DoubleSide });
    const sideM = new THREE.MeshStandardMaterial({ map: word, transparent: true, alphaTest: 0.45, color: '#b9bcc0', roughness: 0.5, side: THREE.DoubleSide });
    b.setUV(face, 1, true); b.setUV(sideM, 1, true);   // keep the plane's own UVs (the batch would re-project them)
    const Hl = 1.05, Wl = (2048 / 256) * Hl;           // the texture's 8:1 box
    const lc = hv + 0.25 - (Wl * tw) / 2048 / 2;       // the word starts ("B") over the south post and runs north
    const geo = new THREE.PlaneGeometry(Wl, Hl);
    for (let k = 0; k <= 8; k++) {
      const p = W3(0.36 - k * 0.0125, lc, PH + Hl / 2 + 0.03);
      b.add(k === 0 || k === 8 ? face : sideM, geo, trs(p.x, p.y, p.z, FACE.E));
    }
    fb(0.18, 0.32, lc - (Wl * tw) / 2048 / 2, lc + (Wl * tw) / 2048 / 2, PH, PH + 0.06, black);   // raceway the letters sit on
  }
  // north face letters on the black band, same build
  {
    const word = textTex(2048, 256, (x) => { x.clearRect(0, 0, 2048, 256); x.fillStyle = '#ffffff'; x.font = '900 200px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BURGER RANCH', 1024, 134); });
    const face = new THREE.MeshStandardMaterial({ map: word, transparent: true, alphaTest: 0.45, emissive: '#ffffff', emissiveMap: word, emissiveIntensity: 1.0, side: THREE.DoubleSide });
    const sideM = new THREE.MeshStandardMaterial({ map: word, transparent: true, alphaTest: 0.45, color: '#9a9da1', roughness: 0.5, side: THREE.DoubleSide });
    b.setUV(face, 1, true); b.setUV(sideM, 1, true);
    const geo = new THREE.PlaneGeometry(7.2, 0.9);
    for (let k = 0; k <= 4; k++) { const p = W3((-D + RA) / 2 - 0.4, -hv - 0.03 - (4 - k) * 0.012, F2 + 0.55); b.add(k === 0 ? face : sideM, geo, trs(p.x, p.y, p.z, FACE.N)); }
  }
  // terrace furniture: white tables (pairs pushed together), yellow shell chairs, white planters with palms
  // two rows with an aisle between; the north row leaves the way out of the room's opening clear
  for (const [a, l] of [[-1.9, RL + 1.8], [-4.5, RL + 1.8], [-11.4, RL + 1.8], [-1.9, hv - 1.3], [-4.5, hv - 1.3], [-7.4, hv - 1.3], [-10.3, hv - 1.3]] as P[]) table(tableW, a, l, F2, [yellow, yellow, whiteP, yellow], yellow);
  const pot = paintMat('#f3f2ee', 0.5, 0.05);
  const frond = new THREE.MeshStandardMaterial({ color: '#4a7a2e', roughness: 0.85, side: THREE.DoubleSide });
  const trunkM = new THREE.MeshStandardMaterial({ color: '#7a5f43', roughness: 0.95 });
  const leafG = (() => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.09, 0.5, 0.0, 1.0); sh.quadraticCurveTo(-0.09, 0.5, 0, 0);
    const g = new THREE.ShapeGeometry(sh, 6); const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const yv = pa.getY(i); pa.setZ(i, -0.35 * yv * yv); }
    g.computeVertexNormals(); return g;
  })();
  const palm = (x: number, y: number, z: number, s2: number) => {
    b.add(pot, new THREE.CylinderGeometry(0.34 * s2, 0.25 * s2, 0.6 * s2, 20), trs(x, y + 0.3 * s2, z));
    b.add(trunkM, new THREE.CylinderGeometry(0.05 * s2, 0.07 * s2, 0.9 * s2, 8), trs(x, y + 1.0 * s2, z));
    for (let k = 0; k < 11; k++) {
      const ang = (k / 11) * Math.PI * 2 + (k % 2) * 0.2, tilt = 0.5 + (k % 3) * 0.25;
      b.add(frond, leafG, trs(x, y + 1.42 * s2, z, -ang, s2 * 1.1, s2 * 1.25, s2 * 1.1, -tilt, 0));
    }
  };
  for (const [a, l] of [[-0.3, hv - 0.2], [-0.3, RL + 0.2], [-5.9, hv - 0.2], [-12.8, hv - 0.3]] as P[]) { const p = W3(a, l, F2); palm(p.x, p.y, p.z, 1); }

  // =================================================================== outside
  // fixed bench tables, the black "#ILOVE" parasols, white planters with palms, bollards
  for (const l of [-hv + 1.0, -hv + 4.2, hv - 2.2]) {
    const p = A(3.2, l), yy = terrain.heightAt(p.x, p.y);
    b.box(black, 0.8, 0.06, 1.7, p.x, yy + 0.74, p.y, ROT);
    for (const s2 of [-1, 1]) { const q = A(3.2 + s2 * 0.75, l); b.box(black, 0.3, 0.05, 1.7, q.x, yy + 0.45, q.y, ROT); }
    b.box(black, 0.1, 0.74, 0.1, p.x, yy, p.y, ROT);
  }
  const umbr = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.85, side: THREE.DoubleSide });
  const valance = textTex(1024, 64, (x) => { x.fillStyle = '#17181a'; x.fillRect(0, 0, 1024, 64); x.fillStyle = '#fff'; x.font = '700 34px Arial'; x.textBaseline = 'middle'; x.textAlign = 'center'; for (let i = 0; i < 4; i++) x.fillText(i % 2 ? '#ILOVE' : 'DESDE 1993 | SINCE 1993', 128 + i * 256, 34); });
  const valM = new THREE.MeshStandardMaterial({ map: valance, roughness: 0.85, side: THREE.DoubleSide });
  for (const l of [-hv + 2.6, 0.9]) {
    const p = A(4.6, l), yy = terrain.heightAt(p.x, p.y);
    b.cyl(black, 0.04, 0.04, 2.5, p.x, yy, p.y, 8);
    b.add(umbr, new THREE.ConeGeometry(1.9, 0.45, 4, 1, true), trs(p.x, yy + 2.55, p.y, ROT + Math.PI / 4));
    b.add(valM, new THREE.CylinderGeometry(1.34, 1.34, 0.22, 4, 1, true), trs(p.x, yy + 2.25, p.y, ROT + Math.PI / 4));
  }
  for (const l of [-hv - 0.6, hv + 0.5]) { const p = A(2.0, l), yy = terrain.heightAt(p.x, p.y); palm(p.x, yy, p.y, 1.15); }
  const bol = plasterMat('#b9b6ae'), bolBand = paintMat('#e2a21a', 0.5, 0.1);
  for (let l = -hv; l <= hv + 0.1; l += 1.7) { const p = A(6.2, l), yy = terrain.heightAt(p.x, p.y); b.box(bol, 0.22, 0.9, 0.22, p.x, yy, p.y, ROT); b.box(bolBand, 0.23, 0.08, 0.23, p.x, yy + 0.7, p.y, ROT); }
  // drive-through window on the south side, with its little canopy
  { const p = A(-D / 2, hv + 0.03); b.box(char, 1.8, 1.5, 0.08, p.x, FL + 0.9, p.y, ROT); gb.box(glass, 1.6, 1.3, 0.1, p.x, FL + 1.0, p.y, ROT); }
  // the DRIVE totem by the garage: black pylon, round logo on top, vertical lettering
  {
    const t = new THREE.Vector2(-505.5, 141.5), ty = terrain.heightAt(t.x, t.y);
    b.box(paintMat('#141516', 0.5, 0.2), 0.9, 4.4, 0.5, t.x, ty, t.y, ROT);
    const dt = textTex(128, 512, (x) => { x.fillStyle = '#141516'; x.fillRect(0, 0, 128, 512); x.fillStyle = '#fff'; x.font = '800 86px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(64, 256); x.rotate(-Math.PI / 2); x.fillText('DRIVE', 0, 4); x.restore(); });
    const lg = logoTex();
    for (const s2 of [1, -1]) {
      const o = V.clone().multiplyScalar(-0.26 * s2), face = s2 > 0 ? FACE.N : FACE.S;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 3.0), new THREE.MeshStandardMaterial({ map: dt })); m.position.set(t.x + o.x, ty + 1.75, t.y + o.y); m.rotation.y = face; extras.push(m);
      const r = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshStandardMaterial({ map: lg, transparent: true, alphaTest: 0.5 })); r.position.set(t.x + o.x * 1.1, ty + 4.25, t.y + o.y * 1.1); r.rotation.y = face; extras.push(r);
    }
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ROT, 0));
    phys.world.createCollider(R_.ColliderDesc.cuboid(0.45, 2.2, 0.25).setTranslation(t.x, ty + 2.2, t.y).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  }

  const glassGrp = gb.build('burger-glass', false);
  for (const m of glassGrp.children) (m as THREE.Mesh).renderOrder = 2;
  extras.push(glassGrp);
}
