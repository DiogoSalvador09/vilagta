// The Galp station and the Burger Ranch behind it (west of the old town, by the roundabout on the avenue).
// Positions and sizes: the OSM footprints (canopy 173661438, restaurant 263130015) and the 2023 DGT ortho;
// heights: the 2024 LiDAR (canopy 4.8 m, restaurant 6.9 m). Looks:
//  - Galp, from Mapillary street photos (2022-23, CC BY-SA): white canopy deck with the curved orange-red fascia,
//    white "G" roundels at the corners, a yellow "Desconto" banner, white columns, pump islands, the shop box,
//    and the white totem with the red G disc on top and the price panel, behind a hedge planter on the corner.
//  - Burger Ranch: no open photo shows its facade (trees and the station hide it); built from the ortho (flat roof,
//    terrace with tables on its west side) and the chain's usual look. To be corrected from Diogo's photos.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, paintMat, plasterMat, trs } from './kit';

/** OSM ways drawn here instead of by the generic building pass (data.ts adds them to LANDMARK_BUILDINGS). */
export const GALP_BUILDINGS = [173661438, 263130015, 263130016];

type P = [number, number];
const CANOPY: P[] = [[-503.9, 126.1], [-484.8, 120.6], [-482.3, 129.0], [-501.4, 134.5]];
const BURGER: P[] = [[-485.8, 152.7], [-472.3, 149.3], [-469.8, 159.1], [-483.4, 162.4]];
/** The station's shop + annex (the ML building map's footprint -321, which data.ts drops): built here instead. */
const SHOP: P[] = [[-512.9, 145.8], [-502.4, 144.4], [-500.8, 154.4], [-511.5, 155.8]];
const ANNEX: P[] = [[-502.9, 141.0], [-495.2, 140.0], [-492.8, 157.4], [-500.3, 158.4]];
/** Is (x, z) on the station's shop site? (data.ts drops machine-detected footprints lying there.) */
export function insideGalpSite(x: number, z: number): boolean { return x > -514 && x < -492 && z > 139 && z < 159; }

/** A local frame on a quad footprint: origin at its centre, u along the first edge, v along the second. */
function frame(q: P[]) {
  const c = new THREE.Vector2(), a = new THREE.Vector2(...q[0]), b = new THREE.Vector2(...q[1]), d = new THREE.Vector2(...q[3]);
  for (const p of q) c.add(new THREE.Vector2(...p)); c.multiplyScalar(0.25);
  const U = b.clone().sub(a), V = d.clone().sub(a);
  const lu = U.length(), lv = V.length(); U.normalize(); V.normalize();
  const W = (u: number, v: number) => new THREE.Vector2(c.x + U.x * u + V.x * v, c.y + U.y * u + V.y * v);
  return { W, hu: lu / 2, hv: lv / 2, rot: Math.atan2(-U.y, U.x), faceV: Math.atan2(V.x, V.y), U, V };
}

function textTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const galpLogo = () => textTex(256, 256, (x) => {
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#e8492a'; x.beginPath(); x.arc(128, 128, 104, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#ffffff'; x.font = '900 150px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('G', 128, 136);
});

export function buildGalp(terrain: Terrain, phys: Physics): THREE.Group {
  const g = new THREE.Group(); g.name = 'galp-burger';
  const b = new Batch();
  const extras: THREE.Object3D[] = [];
  const R_ = phys.R;
  const collide = (x: number, y: number, z: number, hx: number, hy: number, hz: number, rot: number) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0));
    phys.world.createCollider(R_.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };
  const white = paintMat('#f2f2ef', 0.5, 0.05);
  const orange = paintMat('#e8572a', 0.45, 0.1);
  const grey = paintMat('#8c9196', 0.5, 0.4);
  const dark = paintMat('#2b2f33', 0.5, 0.3);
  const glass = new THREE.MeshStandardMaterial({ color: '#25323b', roughness: 0.08, metalness: 0.3 });
  const concrete = plasterMat('#cfcbc2');
  const hedge = new THREE.MeshStandardMaterial({ color: '#2f4a22', roughness: 1 });

  // ---------------- Galp canopy ----------------
  {
    const F = frame(CANOPY), gy = terrain.heightAt(F.W(0, 0).x, F.W(0, 0).y);
    const H = 4.8;                                     // LiDAR: underside of the canopy
    const c = F.W(0, 0);
    b.box(white, F.hu * 2, 0.35, F.hv * 2, c.x, gy + H, c.y, F.rot);                 // deck (white underside)
    // fascia all round: orange band with a thin white lower edge
    const fas = (u0: number, v0: number, u1: number, v1: number) => {
      const a = F.W(u0, v0), e = F.W(u1, v1), m = a.clone().add(e).multiplyScalar(0.5), len = a.distanceTo(e);
      const rot = Math.atan2(-(e.y - a.y), e.x - a.x);
      b.box(orange, len + 0.3, 0.95, 0.3, m.x, gy + H + 0.1, m.y, rot);
      b.box(white, len + 0.32, 0.12, 0.32, m.x, gy + H - 0.02, m.y, rot);
    };
    fas(-F.hu, -F.hv, F.hu, -F.hv); fas(F.hu, -F.hv, F.hu, F.hv); fas(F.hu, F.hv, -F.hu, F.hv); fas(-F.hu, F.hv, -F.hu, -F.hv);
    // white G roundels near the corners of both long faces, and the "Desconto" banner on the street face
    const logo = new THREE.MeshStandardMaterial({ map: galpLogo(), transparent: true, alphaTest: 0.5, roughness: 0.5 });
    for (const [u, side] of [[-F.hu + 1.4, -1], [F.hu - 1.4, -1], [-F.hu + 1.4, 1], [F.hu - 1.4, 1]] as [number, number][]) {
      const p = F.W(u, side * (F.hv + 0.17));
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), logo);
      m.position.set(p.x, gy + H + 0.58, p.y); m.rotation.y = side < 0 ? F.faceV + Math.PI : F.faceV;
      extras.push(m);
    }
    const ban = textTex(512, 128, (x) => { x.fillStyle = '#f5c518'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#1d3d7a'; x.font = '800 78px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Desconto', 256, 68); });
    {
      const p = F.W(2.5, -F.hv - 0.2);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshStandardMaterial({ map: ban, roughness: 0.6 }));
      m.position.set(p.x, gy + H - 0.45, p.y); m.rotation.y = F.faceV + Math.PI; extras.push(m);
    }
    // "galp" lettering on the fascia's long faces (the G roundels sit near the corners)
    const word = textTex(512, 128, (x) => { x.clearRect(0, 0, 512, 128); x.fillStyle = '#ffffff'; x.font = '700 96px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('galp', 256, 60); });
    for (const side of [-1, 1]) {
      const p = F.W(F.hu * 0.45, side * (F.hv + 0.17));
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.5), new THREE.MeshStandardMaterial({ map: word, transparent: true, alphaTest: 0.4 }));
      m.position.set(p.x, gy + H + 0.55, p.y); m.rotation.y = side < 0 ? F.faceV + Math.PI : F.faceV; extras.push(m);
    }
    // yellow "Desconto" feather flags along the hedge on the street side
    const flagTex = textTex(128, 512, (x) => { x.fillStyle = '#f5c518'; x.fillRect(0, 0, 128, 512); x.fillStyle = '#1d1d1d'; x.fillRect(0, 380, 128, 132); x.save(); x.translate(64, 220); x.rotate(-Math.PI / 2); x.fillStyle = '#1d3d7a'; x.font = '800 60px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Desconto', 0, 0); x.restore(); });
    const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.8 });
    for (const u of [-F.hu + 2, -F.hu / 3, F.hu / 3]) {
      const p = F.W(u, -F.hv - 2.6), yy = terrain.heightAt(p.x, p.y);
      b.cyl(grey, 0.025, 0.025, 3.4, p.x, yy, p.y, 6);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.4), flagMat); m.position.set(p.x + F.U.x * 0.33, yy + 2.1, p.y + F.U.y * 0.33); m.rotation.y = F.faceV; extras.push(m);
    }
    // columns: two rows of three
    for (const u of [-F.hu + 3, 0, F.hu - 3]) for (const v of [-F.hv + 1.6, F.hv - 1.6]) {
      const p = F.W(u, v);
      b.box(white, 0.45, H, 0.45, p.x, gy, p.y, F.rot);
      collide(p.x, gy + H / 2, p.y, 0.23, H / 2, 0.23, F.rot);
    }
    // pump islands between the column rows, two pumps each
    for (const u of [-F.hu / 2 - 1.5, F.hu / 2 + 1.5, 0]) {
      if (u === 0) continue;
      for (const v of [-1.4, 1.4]) {
        const p = F.W(u, v);
        b.box(concrete, 4.2, 0.2, 1.1, p.x, gy, p.y, F.rot);
        for (const du of [-1.1, 1.1]) {
          const q = F.W(u + du, v);
          b.box(white, 0.75, 1.75, 0.45, q.x, gy + 0.2, q.y, F.rot);
          b.box(orange, 0.77, 0.32, 0.47, q.x, gy + 1.75, q.y, F.rot);
          b.box(dark, 0.4, 0.3, 0.48, q.x, gy + 1.2, q.y, F.rot);                     // display
        }
        collide(p.x, gy + 1, p.y, 2.1, 1, 0.55, F.rot);
      }
    }
    // the shop and the garage, the station's own buildings behind the canopy (Diogo's photo 30): the shop a white
    // single-storey box with an orange band and "galp" on it, glazed to the forecourt, a planted terrace with white
    // chairs; next to it the garage (OSM 263130016): white ribbed cladding, two roller shutters, orange band.
    {
      // shop: on the real footprint, front (north) glazed, orange band with "galp", flat roof, planted terrace
      const SF = frame(SHOP), sc = SF.W(0, 0), sy = terrain.heightAt(sc.x, sc.y), h = 3.6;
      const at = (u: number, o: number) => SF.W(u, -SF.hv - o);                                  // o = metres out of the north front
      const rot = SF.rot, face = SF.faceV + Math.PI, w = SF.hu * 2;
      b.box(white, w, h, SF.hv * 2, sc.x, sy, sc.y, rot);
      b.box(orange, w + 0.06, 0.6, SF.hv * 2 + 0.06, sc.x, sy + h - 0.6, sc.y, rot);
      b.box(paintMat('#dedcd6', 0.7, 0.05), w + 0.5, 0.14, SF.hv * 2 + 0.5, sc.x, sy + h, sc.y, rot);
      const gl = at(0, 0.03); b.box(glass, w - 1.2, 2.35, 0.06, gl.x, sy + 0.3, gl.y, rot);
      for (let k = 0; k <= 7; k++) { const q = at(-w / 2 + 0.6 + ((w - 1.2) * k) / 7, 0.06); b.box(paintMat('#bfc3c6', 0.4, 0.5), 0.07, 2.4, 0.08, q.x, sy + 0.25, q.y, rot); }
      const wd = textTex(512, 128, (x) => { x.clearRect(0, 0, 512, 128); x.fillStyle = '#fff'; x.font = '700 92px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('galp', 256, 62); });
      { const q = at(-w * 0.2, 0.05); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.42), new THREE.MeshStandardMaterial({ map: wd, transparent: true, alphaTest: 0.4 })); m.position.set(q.x, sy + h - 0.3, q.y); m.rotation.y = face; extras.push(m); }
      collide(sc.x, sy + h / 2, sc.y, SF.hu, h / 2, SF.hv, rot);
      // planted terrace in front: low white wall, shrubs, white chairs
      const tw = at(0, 1.9); b.box(white, w - 1.5, 0.55, 0.2, tw.x, sy, tw.y, rot);
      for (let k = 0; k < 4; k++) { const q = at(-w / 2 + 1.4 + k * 2.6, 2.0); b.add(hedge, new THREE.SphereGeometry(0.42, 10, 8), trs(q.x, sy + 0.8, q.y)); }
      const chair = paintMat('#f4f4f2', 0.6, 0.05);
      for (let k = 0; k < 5; k++) { const q = at(-w / 2 + 1.2 + k * 1.7, 1.0); b.box(chair, 0.45, 0.45, 0.45, q.x, sy, q.y, rot); const bk = at(-w / 2 + 1.2 + k * 1.7, 0.8); b.box(chair, 0.45, 0.5, 0.06, bk.x, sy + 0.45, bk.y, rot); }
      // annex to the east: white single-storey with the orange band
      const AF = frame(ANNEX), ac = AF.W(0, 0), ay = terrain.heightAt(ac.x, ac.y);
      b.box(white, AF.hu * 2, 3.4, AF.hv * 2, ac.x, ay, ac.y, AF.rot);
      b.box(orange, AF.hu * 2 + 0.06, 0.5, AF.hv * 2 + 0.06, ac.x, ay + 2.9, ac.y, AF.rot);
      b.box(paintMat('#dedcd6', 0.7, 0.05), AF.hu * 2 + 0.4, 0.12, AF.hv * 2 + 0.4, ac.x, ay + 3.4, ac.y, AF.rot);
      collide(ac.x, ay + 1.7, ac.y, AF.hu, 1.7, AF.hv, AF.rot);
      // the garage (OSM footprint), front on its north side
      const G4: P[] = [[-517.0, 163.0], [-510.0, 161.0], [-508.0, 168.0], [-515.0, 170.0]];
      const GF = frame(G4), gc = GF.W(0, 0), gyy = terrain.heightAt(gc.x, gc.y), GH = 4.4;
      const clad = plasterMat('#e3e5e4');
      b.box(clad, GF.hu * 2, GH, GF.hv * 2, gc.x, gyy, gc.y, GF.rot);
      for (let u = -GF.hu + 0.15; u < GF.hu; u += 0.3) { const q = GF.W(u, -GF.hv - 0.04); b.box(paintMat('#cfd3d3', 0.6, 0.3), 0.08, GH - 0.7, 0.08, q.x, gyy, q.y, GF.rot); }
      for (const u of [-GF.hu / 2, GF.hu / 2]) {
        const q = GF.W(u, -GF.hv - 0.07); b.box(paintMat('#9ea3a6', 0.5, 0.5), GF.hu - 0.5, 3.0, 0.06, q.x, gyy, q.y, GF.rot);
        for (let y = 0.15; y < 3.0; y += 0.15) { const r = GF.W(u, -GF.hv - 0.1); b.box(paintMat('#868b8f', 0.5, 0.5), GF.hu - 0.5, 0.02, 0.02, r.x, gyy + y, r.y, GF.rot); }
      }
      b.box(orange, GF.hu * 2 + 0.06, 0.65, GF.hv * 2 + 0.06, gc.x, gyy + GH - 0.65, gc.y, GF.rot);
      { const q = GF.W(0, -GF.hv - 0.05); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), new THREE.MeshStandardMaterial({ map: wd, transparent: true, alphaTest: 0.4 })); m.position.set(q.x, gyy + GH - 0.33, q.y); m.rotation.y = GF.faceV + Math.PI; extras.push(m); }
      collide(gc.x, gyy + GH / 2, gc.y, GF.hu, GH / 2, GF.hv, GF.rot);
    }
    // the totem on the corner by the crossing, behind its hedge planter
    {
      const t = new THREE.Vector2(-479.6, 117.8), ty = terrain.heightAt(t.x, t.y);
      b.box(white, 1.3, 6.4, 0.55, t.x, ty, t.y, F.rot);
      b.box(dark, 1.05, 2.4, 0.57, t.x, ty + 2.9, t.y, F.rot);                         // price panel
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.72, 40), new THREE.MeshStandardMaterial({ map: galpLogo(), transparent: true, alphaTest: 0.5, roughness: 0.4 }));
      for (const s of [1, -1]) {
        const o = F.V.clone().multiplyScalar(-0.3 * s);
        const m = disc.clone(); m.position.set(t.x + o.x, ty + 6.85, t.y + o.y); m.rotation.y = F.faceV + (s > 0 ? Math.PI : 0); extras.push(m);
      }
      b.add(white, new THREE.CylinderGeometry(0.78, 0.78, 0.55, 40), trs(t.x, ty + 6.85, t.y, F.rot, 1, 1, 1, Math.PI / 2));
      const prices = textTex(256, 512, (x) => {
        x.fillStyle = '#1e2226'; x.fillRect(0, 0, 256, 512); x.textBaseline = 'middle';
        const rows = [['Gasóleo', '1.649'], ['G 95', '1.789'], ['G 98', '1.919'], ['GPL', '0.989']];
        rows.forEach(([n, p], i) => { const y = 70 + i * 115; x.fillStyle = '#e8572a'; x.font = '700 30px Arial'; x.fillText(n, 14, y - 28); x.fillStyle = '#ffd34d'; x.font = '700 64px Consolas, monospace'; x.fillText(p, 14, y + 22); });
      });
      for (const s of [1, -1]) {
        const o = F.V.clone().multiplyScalar(-0.29 * s);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.25), new THREE.MeshStandardMaterial({ map: prices, roughness: 0.4, emissive: '#ffffff', emissiveMap: prices, emissiveIntensity: 0.35 }));
        m.position.set(t.x + o.x, ty + 4.1, t.y + o.y); m.rotation.y = F.faceV + (s > 0 ? Math.PI : 0); extras.push(m);
      }
      collide(t.x, ty + 3.2, t.y, 0.65, 3.2, 0.3, F.rot);
      const hp = F.W(F.hu + 2.5, -F.hv - 1.0);
      b.box(concrete, 5.0, 0.35, 0.9, hp.x, terrain.heightAt(hp.x, hp.y), hp.y, F.rot);
      b.add(hedge, new THREE.BoxGeometry(4.8, 0.6, 0.8), trs(hp.x, terrain.heightAt(hp.x, hp.y) + 0.62, hp.y, F.rot));
    }
  }

  // ---------------- Burger Ranch ----------------
  // From Diogo's photos (20-26, Dec 2026). The front faces EAST, onto the road and the park (photo 20 is the view
  // from its terrace). Ground floor: a dark grey box glazed full height in black frames, glass doors in the middle,
  // a deep canopy with a wood-slat soffit and LED strips. Upstairs: a terrace behind a glass balustrade under a black
  // pergola with alternating wood-slat and beige-fabric bays, white tables and yellow shell chairs, potted palms,
  // big white "BURGER RANCH" letters along the top, a wood-clad block with the lit round logo, the yellow
  // "100% MARCA PORTUGUESA" and "DRIVE THRU" signs. Indoor part at the back with black louvres. Outside: fixed bench
  // tables, black "#ILOVE" parasols, white planters, concrete bollards; the DRIVE totem by the garage.
  {
    const F = frame(BURGER), c = F.W(0, 0), gy = terrain.heightAt(c.x, c.y);
    const H = 6.9, G = 3.7, TER = 4.2;                       // LiDAR roof, ground floor, terrace depth
    // front frame: a = metres out of the east face (negative = inside), l = along the face
    const A = (a: number, l: number) => F.W(F.hu + a, l);
    const LEN = F.hv * 2, D = F.hu * 2;
    const char = paintMat('#2b2e32', 0.62, 0.12), char2 = paintMat('#33373c', 0.62, 0.12), black = paintMat('#121315', 0.45, 0.35);
    const seam = paintMat('#1d1f22', 0.6, 0.2);
    const wood = new THREE.MeshStandardMaterial({ color: '#b07a4a', roughness: 0.65 });
    const fabric = new THREE.MeshStandardMaterial({ color: '#e7dcc2', roughness: 0.9, side: THREE.DoubleSide });
    const led = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff1d6', emissiveIntensity: 2.2 });
    const lightBand = paintMat('#e4e2dd', 0.7, 0.05);
    const glassRail = new THREE.MeshStandardMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0.1, depthWrite: false });
    const warm = new THREE.MeshStandardMaterial({ color: '#3b2e23', emissive: '#ffcf8a', emissiveIntensity: 0.25, roughness: 0.2 });   // lit interior behind the glass
    const fb = (a0: number, a1: number, l0: number, l1: number, y0: number, y1: number, m: THREE.Material) => {
      const p = A((a0 + a1) / 2, (l0 + l1) / 2); b.box(m, a1 - a0, y1 - y0, l1 - l0, p.x, gy + y0, p.y, F.rot);
    };
    // ---- ground floor body ----
    fb(-D, -0.12, -F.hv, F.hv, 0, G, char);
    collide(c.x, gy + H / 2, c.y, F.hu, H / 2, F.hv, F.rot);
    // panel seams on the closed walls (west / south / north back half)
    for (let k = -D + 1.2; k < -0.5; k += 1.2) { for (const l of [-F.hv - 0.005, F.hv + 0.005]) { const p = A(k, l); b.box(seam, 0.03, G - 0.1, 0.02, p.x, gy + 0.05, p.y, F.rot); } }
    // east front: lit interior, full-height glass, black mullions + transom, glass double door in the middle
    fb(-0.5, -0.14, -F.hv + 0.4, F.hv - 0.4, 0.1, G - 0.25, warm);
    fb(-0.1, -0.06, -F.hv + 0.35, F.hv - 0.35, 0.05, G - 0.2, glass);
    const nm = 6;
    for (let k = 0; k <= nm; k++) { const l = -F.hv + 0.35 + ((LEN - 0.7) * k) / nm; fb(-0.08, 0.02, l - 0.05, l + 0.05, 0, G - 0.15, black); }
    fb(-0.08, 0.02, -F.hv + 0.35, F.hv - 0.35, G - 0.95, G - 0.85, black);                       // transom
    fb(-0.06, 0.0, -0.9, 0.9, 0, 2.5, glass); fb(-0.07, 0.03, -0.03, 0.03, 0, 2.5, black);         // doors + their meeting stile
    for (const s2 of [-1, 1]) fb(-0.04, 0.08, s2 * 0.45 - 0.02, s2 * 0.45 + 0.02, 1.0, 1.25, paintMat('#c9ccd0', 0.3, 0.8));   // pull handles
    // corner piers
    for (const l of [-F.hv, F.hv]) fb(-0.35, 0.05, l - 0.2, l + 0.2, 0, G + 0.6, black);
    // north side: glazed front half (photo 21), closed back
    { const p = A(-D / 4, -F.hv - 0.04); b.box(glass, D / 2 - 0.6, G - 0.4, 0.06, p.x, gy + 0.1, p.y, F.rot); }
    // ---- deep canopy over the east front ----
    fb(0, 1.9, -F.hv - 0.3, F.hv + 0.3, G - 0.15, G + 0.45, char);                               // fascia box
    for (let l = -F.hv - 0.2; l <= F.hv + 0.2; l += 0.16) fb(0.05, 1.85, l - 0.035, l + 0.035, G - 0.22, G - 0.15, wood);  // slat soffit
    fb(1.6, 1.75, -F.hv - 0.1, F.hv + 0.1, G - 0.26, G - 0.22, led);                             // LED line
    fb(0.4, 0.5, -F.hv - 0.1, F.hv + 0.1, G - 0.26, G - 0.22, led);
    // ---- upstairs ----
    fb(-D, -TER, -F.hv, F.hv, G, H, char2);                                                         // indoor part at the back
    for (let l = -F.hv + 0.3; l < F.hv; l += 0.3) { const p = A(-TER + 0.03, l); b.box(black, 0.08, H - G - 0.6, 0.12, p.x, gy + G + 0.3, p.y, F.rot); }   // louvres to the terrace
    for (let k = -D + 0.3; k < -TER; k += 0.3) for (const l of [-F.hv - 0.04, F.hv + 0.04]) { const p = A(k, l); b.box(black, 0.12, H - G - 0.6, 0.06, p.x, gy + G + 0.3, p.y, F.rot); }
    fb(-TER, 0.3, -F.hv - 0.1, F.hv + 0.1, G, G + 0.55, lightBand);                               // terrace slab edge, light grey
    fb(0.28, 0.32, -F.hv, F.hv, G + 0.05, G + 0.09, led);                                          // LED line under its edge
    // glass balustrade with a slim steel top rail and posts
    { const p = A(0.15, 0); b.add(glassRail, new THREE.BoxGeometry(0.04, 1.05, LEN - 0.3), trs(p.x, gy + G + 0.55 + 0.52, p.y, F.rot)); }
    fb(0.12, 0.18, -F.hv + 0.15, F.hv - 0.15, G + 1.6, G + 1.65, paintMat('#c9ccd0', 0.3, 0.8));
    for (const l of [-F.hv + 0.15, -F.hv / 3, F.hv / 3, F.hv - 0.15]) fb(0.12, 0.18, l - 0.03, l + 0.03, G + 0.55, G + 1.6, paintMat('#c9ccd0', 0.3, 0.8));
    // pergola: black posts and beams, bays alternating wood slats and beige fabric
    for (const l of [-F.hv + 0.15, F.hv - 0.15]) { fb(-0.05, 0.15, l - 0.1, l + 0.1, G + 0.55, H, black); }
    fb(-TER, 0.2, -F.hv, F.hv, H - 0.28, H, black);                                                 // top frame (front beam + sides)
    fb(-0.1, 0.2, -F.hv, F.hv, H - 0.75, H - 0.05, black);                                          // deep front fascia for the letters
    const bays = 4, bw = (LEN - 0.4) / bays;
    for (let k = 0; k < bays; k++) {
      const l0 = -F.hv + 0.2 + k * bw, l1 = l0 + bw;
      if (k % 2 === 0) for (let a = -TER + 0.2; a < 0; a += 0.22) fb(a, a + 0.08, l0 + 0.05, l1 - 0.05, H - 0.42, H - 0.3, wood);
      else { const p = A(-TER / 2, (l0 + l1) / 2); b.add(fabric, new THREE.PlaneGeometry(TER - 0.3, bw - 0.1).rotateX(-Math.PI / 2), trs(p.x, gy + H - 0.36, p.y, F.rot + Math.PI / 2)); }
      fb(-TER, 0.2, l1 - 0.05, l1 + 0.05, H - 0.4, H - 0.05, black);
    }
    // the letters along the pergola's front fascia and on the north band
    const word = textTex(1024, 128, (x) => { x.clearRect(0, 0, 1024, 128); x.fillStyle = '#ffffff'; x.font = '800 100px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BURGER RANCH', 512, 68); });
    const wm = new THREE.MeshStandardMaterial({ map: word, transparent: true, alphaTest: 0.4, emissive: '#ffffff', emissiveMap: word, emissiveIntensity: 1.1 });
    { const p = A(0.22, -0.3); const m = new THREE.Mesh(new THREE.PlaneGeometry(LEN - 1.6, 0.58), wm); m.position.set(p.x, gy + H - 0.4, p.y); m.rotation.y = Math.atan2(F.U.x, F.U.y); extras.push(m); }
    { const p = A(-D / 2 - 0.6, -F.hv - 0.07); const m = new THREE.Mesh(new THREE.PlaneGeometry(D - 3, 0.6), wm); m.position.set(p.x, gy + G + 1.4, p.y); m.rotation.y = F.faceV + Math.PI; extras.push(m); }
    // wood-clad block with the lit round logo at the terrace's north corner
    fb(-1.6, 0.25, F.hv - 2.2, F.hv, G + 0.55, G + 3.1, wood);
    for (let y = G + 0.75; y < G + 3.1; y += 0.3) fb(0.24, 0.27, F.hv - 2.2, F.hv, y, y + 0.03, paintMat('#8a5e38', 0.7, 0));
    const logo = textTex(256, 256, (x) => {
      x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
      x.strokeStyle = '#f2b01e'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
      x.fillStyle = '#f2b01e'; x.beginPath(); x.ellipse(128, 118, 50, 22, 0, Math.PI, 0); x.fill(); x.fillRect(78, 126, 100, 10); x.beginPath(); x.ellipse(128, 142, 50, 10, 0, 0, Math.PI); x.fill();
      x.font = '700 30px Arial'; x.textAlign = 'center'; x.fillText('BURGER', 128, 62); x.fillText('RANCH', 128, 214);
    });
    { const p = A(0.28, F.hv - 1.1); const m = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), new THREE.MeshStandardMaterial({ map: logo, emissive: '#ffffff', emissiveMap: logo, emissiveIntensity: 0.8 })); m.position.set(p.x, gy + G + 1.85, p.y); m.rotation.y = Math.atan2(F.U.x, F.U.y); extras.push(m); }
    // yellow "100% MARCA PORTUGUESA" and "DRIVE THRU" signs high on the corner
    const marca = textTex(256, 256, (x) => { x.fillStyle = '#ffe500'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#111'; x.lineWidth = 8; x.strokeRect(10, 10, 236, 236); x.fillStyle = '#111'; x.textAlign = 'center'; x.font = '900 70px Arial'; x.fillText('100%', 128, 120); x.font = '800 36px Arial'; x.fillText('MARCA', 128, 168); x.fillText('PORTUGUESA', 128, 210); });
    const drv = textTex(256, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#111'; x.lineWidth = 4; x.strokeRect(3, 3, 250, 58); x.fillStyle = '#111'; x.font = '800 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('◄ DRIVE THRU', 128, 34); });
    for (const [tex, y, w2, h2] of [[marca, H + 0.6, 0.95, 0.95], [drv, H - 0.05, 1.2, 0.3]] as [THREE.Texture, number, number, number][]) {
      const p = A(0.25, F.hv + 0.15); const m = new THREE.Mesh(new THREE.PlaneGeometry(w2, h2), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.3 }));
      m.position.set(p.x, gy + y, p.y); m.rotation.y = Math.atan2(F.U.x, F.U.y); extras.push(m);
    }
    fb(-0.2, 0.2, F.hv + 0.05, F.hv + 0.25, H - 0.3, H + 1.2, black);                              // their mast
    // terrace furniture: white tables, yellow shell chairs, potted palms
    const yellow = new THREE.MeshStandardMaterial({ color: '#f0b91c', roughness: 0.45, side: THREE.DoubleSide }), tableW = paintMat('#f1f0ec', 0.4, 0.05);
    // a moulded shell chair: a curved seat-and-back shell (part of a squashed cylinder) on four slim legs
    const shell = new THREE.CylinderGeometry(0.27, 0.24, 0.5, 20, 1, true, -Math.PI * 0.7, Math.PI * 1.4);
    shell.translate(0, 0.25, 0); shell.scale(1, 1, 0.9);
    const seatG = new THREE.CylinderGeometry(0.25, 0.23, 0.05, 20);
    const chairAt = (x: number, y: number, z: number, yaw: number) => {
      b.add(yellow, seatG, trs(x, y + 0.45, z, yaw));
      b.add(yellow, shell, trs(x, y + 0.45, z, yaw));
      for (const [dx, dz] of [[0.17, 0.17], [-0.17, 0.17], [0.17, -0.17], [-0.17, -0.17]]) b.add(black, new THREE.CylinderGeometry(0.012, 0.012, 0.45, 6), trs(x + dx, y + 0.225, z + dz));
    };
    for (const l of [-F.hv + 1.4, -0.4, F.hv - 3.2]) for (const a of [-1.2, -3.0]) {
      if (a === -1.2 && l > F.hv - 3.3) continue;
      const p = A(a, l);
      b.box(tableW, 0.8, 0.04, 1.2, p.x, gy + G + 0.55 + 0.74, p.y, F.rot);
      b.add(black, new THREE.CylinderGeometry(0.035, 0.035, 0.74, 8), trs(p.x, gy + G + 0.55 + 0.37, p.y));
      b.add(black, new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16), trs(p.x, gy + G + 0.565, p.y));
      for (const s2 of [-1, 1]) for (const dl of [-0.3, 0.3]) {
        const q = A(a + s2 * 0.68, l + dl);
        chairAt(q.x, gy + G + 0.55, q.y, F.rot + (s2 > 0 ? -Math.PI / 2 : Math.PI / 2));
      }
    }
    const pot = paintMat('#f3f2ee', 0.5, 0.05);
    const frond = new THREE.MeshStandardMaterial({ color: '#4a7a2e', roughness: 0.85, side: THREE.DoubleSide });
    const trunkM = new THREE.MeshStandardMaterial({ color: '#7a5f43', roughness: 0.95 });
    // a frond: a long thin leaf shape, arched by bending its vertices downward along its length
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
    for (const l of [-F.hv + 0.5, F.hv - 2.6]) { const p = A(-0.4, l); palm(p.x, gy + G + 0.55, p.y, 1); }
    // ---- outside: fixed bench tables, black parasols, white planters, bollards ----
    for (const l of [-F.hv + 1.0, -F.hv + 4.2, F.hv - 2.2]) {
      const p = A(3.2, l), yy = terrain.heightAt(p.x, p.y);
      b.box(black, 0.8, 0.06, 1.7, p.x, yy + 0.74, p.y, F.rot);
      for (const s2 of [-1, 1]) { const q = A(3.2 + s2 * 0.75, l); b.box(black, 0.3, 0.05, 1.7, q.x, yy + 0.45, q.y, F.rot); }
      b.box(black, 0.1, 0.74, 0.1, p.x, yy, p.y, F.rot);
    }
    const umbr = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.85, side: THREE.DoubleSide });
    for (const l of [-F.hv + 2.6, 0.9]) {
      const p = A(4.6, l), yy = terrain.heightAt(p.x, p.y);
      b.cyl(black, 0.04, 0.04, 2.5, p.x, yy, p.y, 8);
      b.add(umbr, new THREE.ConeGeometry(1.9, 0.45, 4, 1, true), trs(p.x, yy + 2.55, p.y, F.rot + Math.PI / 4));
      b.add(umbr, new THREE.CylinderGeometry(1.34, 1.34, 0.22, 4, 1, true), trs(p.x, yy + 2.25, p.y, F.rot + Math.PI / 4));
    }
    for (const l of [-F.hv - 0.6, F.hv + 0.5]) { const p = A(2.0, l), yy = terrain.heightAt(p.x, p.y); palm(p.x, yy, p.y, 1.15); }
    const bol = plasterMat('#b9b6ae');
    for (let l = -F.hv; l <= F.hv + 0.1; l += 1.7) { const p = A(6.2, l), yy = terrain.heightAt(p.x, p.y); b.box(bol, 0.22, 0.9, 0.22, p.x, yy, p.y, F.rot); }
    // drive-through window on the south side, with its little canopy
    { const p = A(-D / 2, F.hv + 0.03); b.box(glass, 1.6, 1.3, 0.06, p.x, gy + 1.0, p.y, F.rot); const cp = A(-D / 2, F.hv + 0.6); b.box(char, 2.4, 0.18, 1.2, cp.x, gy + 2.7, cp.y, F.rot); }
    // the DRIVE totem by the garage: black pylon, round logo on top, vertical lettering
    {
      const t = new THREE.Vector2(-505.5, 141.5), ty = terrain.heightAt(t.x, t.y);
      b.box(paintMat('#141516', 0.5, 0.2), 0.9, 4.4, 0.5, t.x, ty, t.y, F.rot);
      const dt = textTex(128, 512, (x) => { x.fillStyle = '#141516'; x.fillRect(0, 0, 128, 512); x.fillStyle = '#fff'; x.font = '800 86px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(64, 256); x.rotate(-Math.PI / 2); x.fillText('DRIVE', 0, 4); x.restore(); });
      const roundel = textTex(256, 256, (x) => { x.fillStyle = '#d4202c'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 98, 0, 7); x.fill(); x.fillStyle = '#f4c21b'; x.beginPath(); x.arc(128, 128, 84, 0, 7); x.fill(); x.fillStyle = '#1a1a1a'; x.fillRect(44, 116, 168, 24); x.fillStyle = '#ffffff'; x.font = '700 26px Arial'; x.textAlign = 'center'; x.fillText('BURGER', 128, 30); x.fillText('RANCH', 128, 244); });
      for (const s2 of [1, -1]) {
        const o = F.V.clone().multiplyScalar(-0.26 * s2), face = F.faceV + (s2 > 0 ? Math.PI : 0);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 3.0), new THREE.MeshStandardMaterial({ map: dt })); m.position.set(t.x + o.x, ty + 1.75, t.y + o.y); m.rotation.y = face; extras.push(m);
        const r = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshStandardMaterial({ map: roundel, transparent: true, alphaTest: 0.5 })); r.position.set(t.x + o.x * 1.1, ty + 4.25, t.y + o.y * 1.1); r.rotation.y = face; extras.push(r);
      }
      collide(t.x, ty + 2.2, t.y, 0.45, 2.2, 0.25, F.rot);
    }
  }

  // ---------------- the apartment block behind Burger Ranch (OSM 263130017) ----------------
  // White, tile roof, green iron balconies (drawn by the facade pass with its spec); here the roof towers
  // ("torreões") that rise over its north front (Diogo's photos 26 and 30): small white towers with hip roofs.
  {
    const a0 = new THREE.Vector2(-510.0, 179.9), a1 = new THREE.Vector2(-456.6, 165.1);
    const t = a1.clone().sub(a0), L = t.length(); t.normalize();
    const inw = new THREE.Vector2(-t.y, t.x); if (inw.y < 0) inw.negate();                       // into the block (south)
    const rot = Math.atan2(-t.y, t.x), eave = 12.8;
    const tileM = new THREE.MeshStandardMaterial({ color: '#b85d3c', roughness: 0.85 });
    const towerW = plasterMat('#f3f1ec');
    for (const f of [0.08, 0.5, 0.9]) {
      const p = new THREE.Vector2(a0.x + t.x * L * f + inw.x * 2.2, a0.y + t.y * L * f + inw.y * 2.2), ty = terrain.heightAt(p.x, p.y) + eave - 0.3;
      b.box(towerW, 3.4, 2.9, 3.4, p.x, ty, p.y, rot);
      b.box(paintMat('#e2ded5', 0.7, 0.05), 3.6, 0.2, 3.6, p.x, ty + 2.9, p.y, rot);
      b.add(tileM, new THREE.ConeGeometry(2.6, 1.3, 4, 1), trs(p.x, ty + 3.1 + 0.65, p.y, rot + Math.PI / 4));
      for (const s2 of [-0.8, 0.8]) { const q = new THREE.Vector2(p.x + t.x * s2 - inw.x * 1.71, p.y + t.y * s2 - inw.y * 1.71); b.box(glass, 0.6, 1.0, 0.05, q.x, ty + 1.1, q.y, rot); }
    }
  }

  // ---------------- Pastelaria Guadiflor, across the road ----------------
  // A single-storey shop row (machine-detected footprint, 5.5 m) with a deep flat arcade on slim white posts along
  // the pavement, a cream fascia with the name, glazed shopfronts and a blue parking sign (Mapillary 2022).
  {
    const a = new THREE.Vector2(-517.6, 104.9), e = new THREE.Vector2(-505.8, 101.2);
    const t = e.clone().sub(a), len = t.length(); t.normalize();
    const n = new THREE.Vector2(t.y, -t.x); if (n.y < 0) n.negate();          // out, toward the road (south)
    const rot = Math.atan2(-t.y, t.x), face = Math.atan2(n.x, n.y);
    const gy = terrain.heightAt((a.x + e.x) / 2, (a.y + e.y) / 2);
    const DEEP = 2.9, H = 3.1;
    const at = (s: number, o: number) => new THREE.Vector2(a.x + t.x * s + n.x * o, a.y + t.y * s + n.y * o);
    const mid = at(len / 2, DEEP / 2);
    b.box(white, len + 0.4, 0.22, DEEP, mid.x, gy + H, mid.y, rot);                                     // arcade roof
    const fp = at(len / 2, DEEP + 0.02);
    b.box(paintMat('#efe7d2', 0.7, 0), len + 0.4, 0.55, 0.12, fp.x, gy + H - 0.33, fp.y, rot);           // fascia
    for (let k = 0; k <= Math.round(len / 3.3); k++) {
      const p = at((k * len) / Math.round(len / 3.3), DEEP - 0.15);
      b.box(white, 0.16, H, 0.16, p.x, gy, p.y, rot);
      collide(p.x, gy + H / 2, p.y, 0.08, H / 2, 0.08, rot);
    }
    const sf = at(len / 2, 0.03);
    b.box(glass, len - 1.2, 2.4, 0.05, sf.x, gy + 0.25, sf.y, rot);                                      // shopfronts
    const name = textTex(1024, 96, (x) => { x.fillStyle = '#efe7d2'; x.fillRect(0, 0, 1024, 96); x.fillStyle = '#6b3b1e'; x.font = '700 58px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PASTELARIA GUADIFLOR', 512, 52); });
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.62, 0.42), new THREE.MeshStandardMaterial({ map: name, roughness: 0.7 }));
    const np = at(len / 2, DEEP + 0.09); nm.position.set(np.x, gy + H - 0.33, np.y); nm.rotation.y = face; extras.push(nm);
    // blue P sign on its post at the kerb
    const pp = at(1.0, DEEP + 0.8), py = terrain.heightAt(pp.x, pp.y);
    b.cyl(grey, 0.04, 0.04, 2.6, pp.x, py, pp.y, 8);
    const pt = textTex(128, 128, (x) => { x.fillStyle = '#1d5fb5'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(6, 6, 116, 116); x.fillStyle = '#fff'; x.font = '900 92px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', 64, 70); });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshStandardMaterial({ map: pt, side: THREE.DoubleSide }));
    pm.position.set(pp.x, py + 2.35, pp.y); pm.rotation.y = rot; extras.push(pm);
  }

  const grp = b.build('galp-burger');
  for (const e of extras) { e.castShadow = false; e.receiveShadow = true; grp.add(e); }
  g.add(grp);
  return g;
}
