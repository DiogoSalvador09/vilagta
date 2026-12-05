// Rua Professor Egas Moniz, east side north of the Rua do Exército slab (OSM 376049131, 376049132, 376049133), from
// Ricardo's photo folder (Street View 2026-05). Fronts on the east.
//  - 131: the IEFP job centre: faced in pale stone; on each floor a band of glazing in green frames under a projecting
//    ledge; on the ground floor the office's glass front under its sign "Mais próximos. Melhor serviço" and the logo.
//  - 132: white; a full-height breeze-block screen over the stair on its south side; balconies with pierced white
//    parapets and window boxes, blue panels under the windows; a white rail and steps to the door.
//  - 133: a white frame of floor slabs with olive-green walls behind continuous balconies with white rails.
import * as THREE from 'three';
import { paintMat, textTex, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const G0 = 0.9, FL = 2.85, NF = 4, EAVE = G0 + NF * FL + 0.3;
const fr = (a: P, b: P, ring: P[]) => { try { return front(a, b, ring); } catch { return front(b, a, ring); } };
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const white = paintMat('#f2f1ec', 0.85, 0), green = paintMat('#2f6d55', 0.5, 0.2), gl = glassMat(), shut = paintMat('#eceae3', 0.55, 0);
  const blue = paintMat('#2d6fc0', 0.6, 0), olive = paintMat('#8e8a5c', 0.9, 0);
  const plane = (m: THREE.Material, F: ReturnType<typeof front>['F'], s0: number, s1: number, o: number, y0: number, y1: number, tile = 0) => {
    const w = s1 - s0, h = y1 - y0, pg = new THREE.PlaneGeometry(w, h);
    if (tile) { const uv = pg.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * w) / tile, (uv.getY(k) * h) / tile); }
    const [x, z] = F.W((s0 + s1) / 2, o); cb.b.add(m, pg, new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, (y0 + y1) / 2, z));
  };
  const lot = (id: number, a: P, b: P, ring: P[]) => {
    const { F, L } = fr(a, b, ring), g = cb.base(ring);
    cb.mass(paintMat('#f2f1ec', 0.85, 0), ring, g - 0.5, g + EAVE); void id;
    return { F, L, g, Y: (v: number) => g + v };
  };

  // 131: the IEFP
  { const { F, L, Y } = lot(376049131, [-475.9, -195.5], [-473.0, -184.6], [[-484.6, -181.7], [-494.6, -179.1], [-495.8, -184.6], [-499.6, -183.8], [-501.1, -189.0], [-499.8, -189.3], [-491.0, -191.6], [-488.6, -192.2], [-475.9, -195.5], [-473.0, -184.6]]);
    const stone = mats.stone('#d8d1c2'); cb.b.setUV(stone, 1.2);
    cb.box(stone, F, 0, L, -0.02, 0.03, Y(-0.3), Y(EAVE + 0.3));
    for (let f = 1; f < NF; f++) {
      const y0 = G0 + f * FL;
      cb.box(paintMat('#cfc6b4', 0.8, 0), F, 1.6, L - 0.2, 0, 0.6, Y(y0 - 0.25), Y(y0 + 0.15));        // the ledge
      cb.box(gl, F, 1.7, L - 0.3, 0.03, 0.06, Y(y0 + 0.5), Y(y0 + 2.4));
      for (let m = 0; m <= 9; m++) { const s = 1.7 + ((L - 2.0) * m) / 9; cb.box(green, F, s - 0.04, s + 0.04, 0.03, 0.09, Y(y0 + 0.5), Y(y0 + 2.4)); }
      for (const y of [y0 + 0.5, y0 + 1.95, y0 + 2.4]) cb.box(green, F, 1.7, L - 0.3, 0.03, 0.09, Y(y - 0.04), Y(y + 0.04));
    }
    // the ground floor: glass front in green frames, the sign over it
    cb.box(gl, F, 1.8, L - 0.3, 0.03, 0.06, Y(0), Y(2.7));
    for (let m = 0; m <= 8; m++) { const s = 1.8 + ((L - 2.1) * m) / 8; cb.box(green, F, s - 0.04, s + 0.04, 0.03, 0.1, Y(0), Y(2.7)); }
    const sign = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(1024, 96, (x) => {
      const gr = x.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#f5f7f2'); gr.addColorStop(0.25, '#bfe2c8'); gr.addColorStop(1, '#8fd0a8');
      x.fillStyle = gr; x.fillRect(0, 0, 1024, 96);
      x.fillStyle = '#e9a23b'; x.beginPath(); x.arc(70, 48, 22, 0, 7); x.fill(); x.fillStyle = '#2e8a57'; x.beginPath(); x.arc(70, 48, 12, 0, 7); x.fill();
      x.fillStyle = '#ffffff'; x.font = '40px "Segoe UI", Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('Mais próximos. Melhor serviço', 300, 50);
      x.fillStyle = '#2e8a57'; x.font = 'bold 44px Arial, sans-serif'; x.fillText('✕ IEFP', 860, 50);
    }) });
    cb.b.setUV(sign, 1, true);
    cb.box(white, F, 1.6, L - 0.1, 0, 0.35, Y(2.7), Y(3.35));
    plane(sign, F, 1.65, L - 0.15, 0.36, Y(2.75), Y(3.3));
    cb.box(paintMat('#cfd2d0', 0.4, 0.5), F, 0.2, 1.5, 0.03, 0.06, Y(0), Y(2.4));          // the side door
  }

  // 132: white, the breeze-block stair screen, pierced parapets, blue panels
  { const { F, L, Y } = lot(376049132, [-478.4, -205.0], [-475.9, -195.5], [[-488.6, -192.2], [-491.0, -201.7], [-489.1, -202.2], [-478.4, -205.0], [-475.9, -195.5]]);
    cb.box(white, F, 0, L, -0.02, 0.03, Y(-0.3), Y(EAVE));
    cb.box(white, F, -0.05, L + 0.05, -0.05, 0.4, Y(EAVE - 0.1), Y(EAVE + 0.3));
    const bz = new THREE.MeshStandardMaterial({ roughness: 0.9, map: rep(textTex(64, 64, (x) => {
      x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#62676b';
      for (const [cx, cy] of [[16, 16], [48, 48]]) { x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx + 12, cy); x.lineTo(cx, cy + 12); x.lineTo(cx - 12, cy); x.closePath(); x.fill(); }
      for (const [cx, cy] of [[48, 16], [16, 48]]) { x.beginPath(); x.arc(cx, cy, 7, 0, 7); x.fill(); }
    })) });
    const pierced = new THREE.MeshStandardMaterial({ roughness: 0.85, map: rep(textTex(128, 32, (x) => {
      x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 128, 32); x.fillStyle = 'rgba(60,62,64,0.8)';
      for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(8 + k * 16, 9 + r * 14, 4, 0, 7); x.fill(); }
    })) });
    const T0 = 0.6, T1 = 3.2;   // the stair screen at the south end, next to the IEFP
    plane(bz, F, T0, T1, 0.45, Y(G0 + FL - 0.2), Y(EAVE + 0.2), 0.3);
    cb.box(white, F, T0 - 0.15, T0, 0, 0.5, Y(G0 + FL - 0.2), Y(EAVE + 0.2)); cb.box(white, F, T1, T1 + 0.15, 0, 0.5, Y(G0 + FL - 0.2), Y(EAVE + 0.2));
    for (let f = 0; f < NF; f++) {
      const y0 = G0 + f * FL;
      for (const c of [L - 1.6, L - 4.6]) {
        cb.box(gl, F, c - 0.6, c + 0.6, 0.03, 0.06, Y(y0 + 0.9), Y(y0 + 2.2));
        cb.box(shut, F, c - 0.6, c + 0.6, 0.03, 0.07, Y(y0 + 1.6), Y(y0 + 2.2));
        cb.box(blue, F, c - 0.6, c + 0.6, 0.03, 0.07, Y(y0 + (f ? 0.1 : 0.3)), Y(y0 + 0.9));
      }
      if (f > 0) {
        cb.box(white, F, T1 + 0.2, L - 0.2, 0, 1.0, Y(y0 - 0.15), Y(y0 + 0.05));
        plane(pierced, F, T1 + 0.2, L - 0.2, 1.0, Y(y0 + 0.05), Y(y0 + 0.95), 1.6);
        cb.box(white, F, T1 + 0.2, L - 0.2, 0.95, 1.05, Y(y0 + 0.95), Y(y0 + 1.02));
        for (const c of [L - 1.6, L - 4.6]) if ((f + Math.round(c)) % 2 < 1) cb.box(paintMat('#5f8a3c', 0.9, 0), F, c - 0.5, c + 0.5, 1.05, 1.3, Y(y0 + 0.9), Y(y0 + 1.15));
      }
    }
    // the stair door and the white rail along the steps
    cb.box(paintMat('#f4f4f0', 0.5, 0), F, T0 + 0.3, T1 - 0.3, 0.03, 0.08, Y(G0 - 0.4), Y(G0 + 2.2));
    for (let m = 0; m < 4; m++) cb.box(white, F, T0 - 0.3, T1 + 0.3, 0.3 + m * 0.3, 0.6 + m * 0.3, Y(0), Y(G0 - m * 0.22));
    cb.box(white, F, T1, L, 2.0, 2.06, Y(0.95), Y(1.0)); for (let s = T1; s <= L; s += 1.2) cb.box(white, F, s, s + 0.05, 2.0, 2.06, Y(0), Y(1.0));
  }

  // 133: white frame, olive walls, continuous balconies
  { const { F, L, Y } = lot(376049133, [-481.9, -219.3], [-478.4, -205.0], [[-489.1, -202.2], [-490.3, -207.1], [-494.0, -206.1], [-492.8, -200.8], [-495.3, -200.2], [-497.7, -199.5], [-501.5, -214.3], [-481.9, -219.3], [-478.4, -205.0]]);
    cb.box(white, F, 0, L, -0.02, 0.03, Y(-0.3), Y(EAVE));
    cb.box(white, F, -0.05, L + 0.05, -0.05, 1.3, Y(EAVE - 0.15), Y(EAVE + 0.2));
    const n = Math.round(L / 3.6), W = L / n;
    for (let f = 0; f < NF; f++) {
      const y0 = G0 + f * FL;
      for (let i = 0; i < n; i++) {
        const c = i * W + W / 2;
        cb.box(olive, F, i * W + 0.1, (i + 1) * W - 0.1, 0.03, 0.05, Y(y0 + 0.05), Y(y0 + FL - 0.2));
        cb.box(gl, F, c - 0.6, c + 0.6, 0.05, 0.07, Y(y0 + 0.9), Y(y0 + 2.2));
        cb.box(shut, F, c - 0.6, c + 0.6, 0.05, 0.08, Y(y0 + 1.5), Y(y0 + 2.2));
      }
      if (f > 0) {
        cb.box(white, F, 0, L, 0, 1.3, Y(y0 - 0.2), Y(y0 + 0.05));
        cb.box(white, F, 0, L, 1.25, 1.3, Y(y0 + 0.95), Y(y0 + 1.0));
        for (let s = 0.05; s < L; s += 0.12) cb.box(white, F, s, s + 0.02, 1.26, 1.29, Y(y0 + 0.05), Y(y0 + 0.95));
      }
    }
    for (const s of [0, L - 0.25]) cb.box(white, F, s, s + 0.25, 0, 1.3, Y(G0), Y(EAVE - 0.15));
    // the garden wall and rail in front
    cb.box(paintMat('#d9d2c2', 0.9, 0), F, 0, L, 2.6, 2.9, Y(-0.2), Y(0.9));
    for (let s = 0; s <= L; s += 0.15) cb.box(white, F, s, s + 0.02, 2.72, 2.76, Y(0.9), Y(1.7));
    cb.box(white, F, 0, L, 2.7, 2.78, Y(1.68), Y(1.73));
    cb.solid(F, 0, L, 2.6, 2.9, Y(0), Y(1.7));
  }
}

const mod: RefModule = { name: 'egasmoniz-iefp', ids: [376049131, 376049132, 376049133], build };
export default mod;
