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
export const GALP_BUILDINGS = [173661438, 263130015];

type P = [number, number];
const CANOPY: P[] = [[-503.9, 126.1], [-484.8, 120.6], [-482.3, 129.0], [-501.4, 134.5]];
const BURGER: P[] = [[-485.8, 152.7], [-472.3, 149.3], [-469.8, 159.1], [-483.4, 162.4]];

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
    // the shop: glazed box under the back of the canopy, white with an orange band
    {
      const p = F.W(-F.hu + 3.2, F.hv - 1.2), w = 6.0, d = 4.4, h = 3.4;
      b.box(white, w, h, d, p.x, gy, p.y, F.rot);
      b.box(orange, w + 0.04, 0.35, d + 0.04, p.x, gy + h - 0.5, p.y, F.rot);
      const front = F.W(-F.hu + 3.2, F.hv - 1.2 - d / 2 - 0.02);
      b.box(glass, w - 0.8, 2.3, 0.06, front.x, gy + 0.3, front.y, F.rot);
      collide(p.x, gy + h / 2, p.y, w / 2, h / 2, d / 2, F.rot);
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
  {
    const F = frame(BURGER), c = F.W(0, 0), gy = terrain.heightAt(c.x, c.y);
    const H = 6.9;                                      // LiDAR roof
    const cream = plasterMat('#efe6d6');
    const red = paintMat('#c8102e', 0.5, 0.1);
    const brick = plasterMat('#a6553a');
    // body: cream walls on a brick-red base, glazed street front, red fascia with the name
    b.box(cream, F.hu * 2, H, F.hv * 2, c.x, gy, c.y, F.rot);
    b.box(brick, F.hu * 2 + 0.06, 0.9, F.hv * 2 + 0.06, c.x, gy, c.y, F.rot);
    b.box(red, F.hu * 2 + 0.3, 1.1, F.hv * 2 + 0.3, c.x, gy + H - 1.6, c.y, F.rot);
    b.box(paintMat('#e9e4da', 0.8, 0), F.hu * 2 + 0.4, 0.3, F.hv * 2 + 0.4, c.x, gy + H, c.y, F.rot);   // coping
    collide(c.x, gy + H / 2, c.y, F.hu, H / 2, F.hv, F.rot);
    // glazing on the north (street) and west (terrace) faces
    for (const [u, v, len, along] of [[0, -F.hv - 0.03, F.hu * 2 - 2, 'u'], [-F.hu - 0.03, 0, F.hv * 2 - 2, 'v']] as [number, number, number, string][]) {
      const p = F.W(u, v);
      b.box(glass, along === 'u' ? len : 0.06, 2.6, along === 'u' ? 0.06 : len, p.x, gy + 0.9, p.y, F.rot);
      for (let k = -len / 2; k <= len / 2 + 0.01; k += len / 5) {
        const q = along === 'u' ? F.W(k, v) : F.W(u, k);
        b.box(dark, along === 'u' ? 0.08 : 0.1, 2.6, along === 'u' ? 0.1 : 0.08, q.x, gy + 0.9, q.y, F.rot);
      }
    }
    const sign = textTex(1024, 160, (x) => {
      x.fillStyle = '#c8102e'; x.fillRect(0, 0, 1024, 160);
      x.fillStyle = '#ffd200'; x.font = 'italic 900 104px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('BURGER RANCH', 512, 86);
    });
    const smat = new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.25 });
    {
      const p = F.W(0, -F.hv - 0.18);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(F.hu * 2 - 1, 0.95), smat);
      m.position.set(p.x, gy + H - 1.05, p.y); m.rotation.y = F.faceV + Math.PI; extras.push(m);
      const q = F.W(-F.hu - 0.18, 0);
      const m2 = new THREE.Mesh(new THREE.PlaneGeometry(F.hv * 2 - 1, 0.95), smat);
      m2.position.set(q.x, gy + H - 1.05, q.y); m2.rotation.y = F.rot + Math.PI / 2; m2.rotation.y = Math.atan2(-F.U.x, -F.U.y); extras.push(m2);
    }
    // drive-through window on the east side with its canopy, and the DRIVE sign
    {
      const p = F.W(F.hu + 0.03, 1.5);
      b.box(glass, 0.06, 1.3, 1.6, p.x, gy + 1.0, p.y, F.rot);
      const cp = F.W(F.hu + 0.6, 1.5);
      b.box(red, 1.2, 0.18, 2.4, cp.x, gy + 2.7, cp.y, F.rot);
      const dp = new THREE.Vector2(-488.0, 140.0), dy = terrain.heightAt(dp.x, dp.y);
      b.cyl(grey, 0.05, 0.05, 2.2, dp.x, dy, dp.y, 8);
      const dt = textTex(256, 96, (x) => { x.fillStyle = '#1d4e9e'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#fff'; x.font = '800 58px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DRIVE', 128, 52); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshStandardMaterial({ map: dt, side: THREE.DoubleSide }));
      m.position.set(dp.x, dy + 2.3, dp.y); m.rotation.y = F.faceV; extras.push(m);
    }
    // the terrace on its west side: tables and parasols (from the ortho)
    const tableTop = paintMat('#e9e7e1', 0.6, 0.1), umb = new THREE.MeshStandardMaterial({ color: '#c8102e', roughness: 0.85, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const p = F.W(-F.hu - 3.2 - j * 3.2, -F.hv + 2 + i * 3.1), yy = terrain.heightAt(p.x, p.y);
      b.cyl(grey, 0.04, 0.04, 0.72, p.x, yy, p.y, 6);
      b.cyl(tableTop, 0.45, 0.45, 0.04, p.x, yy + 0.72, p.y, 16);
      b.cyl(grey, 0.025, 0.025, 2.4, p.x, yy, p.y, 6);
      b.add(umb, new THREE.ConeGeometry(1.35, 0.45, 8, 1, true), trs(p.x, yy + 2.45, p.y));
    }
  }

  // ---------------- Pastelaria Guaditor, across the road ----------------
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
    const name = textTex(1024, 96, (x) => { x.fillStyle = '#efe7d2'; x.fillRect(0, 0, 1024, 96); x.fillStyle = '#6b3b1e'; x.font = '700 58px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PASTELARIA GUADITOR', 512, 52); });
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
