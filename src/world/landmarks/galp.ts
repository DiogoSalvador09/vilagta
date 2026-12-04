// The Galp station and the Burger Ranch behind it (west of the old town, by the roundabout on the avenue).
// Positions and sizes: the OSM footprints (canopy 173661438, restaurant 263130015) and the 2023 DGT ortho;
// heights: the 2024 LiDAR (canopy 4.8 m, restaurant 6.9 m). Looks:
//  - Galp, from Mapillary street photos (2022-23, CC BY-SA): white canopy deck with the curved orange-red fascia,
//    white "G" roundels at the corners, a yellow "Desconto" banner, white columns, pump islands, the shop box,
//    and the white totem with the red G disc on top and the price panel, behind a hedge planter on the corner.
//  - Burger Ranch: its own module, landmarks/burgerRanch.ts.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { Batch, paintMat, plasterMat, trs } from './kit';
import { buildBurgerRanch } from './burgerRanch';

/** OSM ways drawn here instead of by the generic building pass (data.ts adds them to LANDMARK_BUILDINGS). */
export const GALP_BUILDINGS = [173661438, 263130015, 263130016];

type P = [number, number];
const CANOPY: P[] = [[-503.9, 126.1], [-484.8, 120.6], [-482.3, 129.0], [-501.4, 134.5]];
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

  // ---------------- Burger Ranch (landmarks/burgerRanch.ts: rebuilt from Diogo's photos, walkable inside) ----------------
  buildBurgerRanch(b, extras, terrain, phys);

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
