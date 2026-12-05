// Rua Doutor Teófilo Braga: the two white five-storey blocks OSM 1031040436 and 1031040437, from Ricardo's photo folder
// (Street View 2026-05). White render; balconies on white slabs with dark-green X-pattern railings; white roller
// shutters, some green louvred panels; striped awnings over a few balconies.
//  - 1031040436 (south front): shop windows with green frames on the left, the stair door, a café door with a little
//    terrace, and a shop behind a green ornamental grille on the right.
//  - 1031040437 (east front): two round bay towers with ribbon windows rise from the first floor; on the ground the
//    optician's window with its round logo on the left, two glazed doors, and on the right the pastelaria under its
//    white awning with the red "Casa" lettering, a terrace with a parasol.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R436: P[] = [[-477.5, 202.8], [-463.1, 199.0], [-459.3, 212.6], [-473.7, 216.4]];
const R437: P[] = [[-464.5, 194.0], [-451.5, 190.3], [-446.2, 208.9], [-459.3, 212.6], [-463.1, 199.0]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
function face(cb: CB, a: P, b: P, r: P[], g: number) {
  const { F, L } = fr(a, b, r);
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const p = S(e0), q = S(e1); cb.box(m, F, Math.min(p, q), Math.max(p, q), o0, o1, g + y0, g + y1); };
  const solid = (e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => cb.solid(F, Math.min(S(e0), S(e1)), Math.max(S(e0), S(e1)), o0, o1, g + y0, g + y1);
  return { F, L, S, box, solid };
}
const G = 3.3, FL = 2.8, NF = 4, H = G + NF * FL + 0.4;

function build(cb: CB) {
  const gl = glassMat(), wp = paintMat('#f6f6f3', 0.6, 0), shut = paintMat('#ecece8', 0.5, 0), green = paintMat('#2f5e4c', 0.5, 0.3);
  const awnT = textTex(64, 64, (x) => { for (let i = 0; i < 64; i += 16) { x.fillStyle = '#f2f0e8'; x.fillRect(i, 0, 8, 64); x.fillStyle = '#9a9c96'; x.fillRect(i + 8, 0, 8, 64); } });
  awnT.wrapS = awnT.wrapT = THREE.RepeatWrapping;
  const awn = new THREE.MeshStandardMaterial({ map: awnT, roughness: 0.8, side: THREE.DoubleSide }); cb.b.setUV(awn, 1);
  const balcony = (f: ReturnType<typeof face> & { g: number }, e0: number, e1: number, y0: number, awning: boolean) => {
    f.box(wp, e0, e1, 0, 1.1, y0 - 0.15, y0 + 0.08); f.solid(e0, e1, 0, 1.1, y0 - 0.15, y0 + 1.0);
    const n = Math.max(1, Math.round((e1 - e0) / 1.4)), w = (e1 - e0) / n;
    for (let k = 0; k < n; k++) {
      const m = f.S(e0 + (k + 0.5) * w), [x, z] = f.F.W(m, 1.05), d = Math.hypot(w, 0.8), a = Math.atan2(0.8, w);
      for (const sg of [1, -1]) cb.b.add(green, new THREE.BoxGeometry(d, 0.04, 0.03), new THREE.Matrix4().makeRotationY(f.F.rot).multiply(new THREE.Matrix4().makeRotationZ(sg * a)).setPosition(x, y0 + 0.52 + f.g, z));
      f.box(green, e0 + k * w, e0 + k * w + 0.04, 1.03, 1.07, y0 + 0.08, y0 + 0.95);
    }
    f.box(green, e0, e1, 1.03, 1.07, y0 + 0.08, y0 + 0.12);
    f.box(green, e0, e1, 1.03, 1.08, y0 + 0.92, y0 + 0.98);
    if (awning) { const m = f.S((e0 + e1) / 2), [x, z] = f.F.W(m, 0.75); cb.b.add(awn, new THREE.PlaneGeometry(e1 - e0, 1.6), new THREE.Matrix4().makeRotationY(f.F.rot).multiply(new THREE.Matrix4().makeRotationX(-1.0)).setPosition(x, y0 + FL - 0.7 + f.g, z)); }
  };
  const win = (f: ReturnType<typeof face> & { g: number }, c: number, w: number, y0: number, y1: number) => { f.box(gl, c - w / 2, c + w / 2, 0.02, 0.05, y0, y1); f.box(shut, c - w / 2, c + w / 2, 0.04, 0.07, y0 + (y1 - y0) * 0.45, y1); f.box(wp, c - w / 2 - 0.08, c + w / 2 + 0.08, 0, 0.1, y0 - 0.08, y0); };
  // ---- 436 ----
  {
    const g = cb.base(R436), f = { ...face(cb, [-473.7, 216.4], [-459.3, 212.6], R436, g), g }, { L, box } = f;
    cb.mass(paintMat('#f2f2ee', 0.9, 0), R436, g - 0.5, g + H);
    box(mats.plaster('#f4f4f0'), 0, L, -0.02, 0.02, -0.3, H);
    box(paintMat('#dcdcd6', 0.4, 0.05), 0, L, 0, 0.04, -0.3, G - 0.3);
    box(wp, -0.05, L + 0.05, 0, 0.2, H - 0.2, H);
    box(green, 0.4, 3.4, 0.04, 0.07, 0.2, 2.6); box(gl, 0.55, 3.25, 0.07, 0.09, 0.35, 2.45);
    box(wp, 4.0, 5.2, 0.04, 0.08, 0, 2.6); box(gl, 4.15, 5.05, 0.08, 0.1, 0.2, 2.4);
    box(paintMat('#3a2a22', 0.6, 0), 7.0, 8.2, 0.04, 0.08, 0, 2.5); box(gl, 8.4, 9.6, 0.04, 0.07, 0.6, 2.4);
    box(gl, 10.2, L - 0.5, 0.04, 0.07, 0.2, 2.5); for (let e = 10.3; e < L - 0.5; e += 0.3) box(green, e, e + 0.04, 0.08, 0.11, 0.2, 2.5);
    for (let k = 0; k < NF; k++) {
      const y0 = G + k * FL;
      balcony(f, 0.3, 4.6, y0, k === 1); balcony(f, 9.0, 13.6, y0, k === 2);
      win(f, 2.4, 1.6, y0 + 0.2, y0 + 2.2); win(f, 6.8, 1.0, y0 + 0.9, y0 + 2.1); win(f, 11.3, 1.6, y0 + 0.2, y0 + 2.2);
      box(green, 5.2, 5.9, 0.02, 0.06, y0 + 0.2, y0 + 2.2);
    }
  }
  // ---- 437 ----
  {
    const g = cb.base(R437), f = { ...face(cb, [-451.5, 190.3], [-446.2, 208.9], R437, g), g }, { F, L, S, box } = f;
    cb.mass(paintMat('#f2f2ee', 0.9, 0), R437, g - 0.5, g + H);
    box(mats.plaster('#f4f4f0'), 0, L, -0.02, 0.02, -0.3, H);
    box(paintMat('#dcdcd6', 0.4, 0.05), 0, L, 0, 0.04, -0.3, G - 0.3);
    box(wp, -0.05, L + 0.05, 0, 0.2, H - 0.2, H);
    // ground floor, from the viewer's left (south)
    box(gl, 0.4, 3.0, 0.04, 0.07, 0.3, 2.5);
    const logo = new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true, map: textTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.strokeStyle = '#2a6aa8'; x.lineWidth = 10; x.beginPath(); x.arc(64, 64, 48, 0.3, 5.6); x.stroke(); x.strokeStyle = '#e8a02a'; x.beginPath(); x.arc(64, 64, 30, 2.5, 7.5); x.stroke(); }) });
    { const [x, z] = F.W(S(1.7), 0.1); cb.b.add(logo, new THREE.PlaneGeometry(0.9, 0.9), new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, g + 2.9, z)); }
    for (const e of [3.8, 6.2]) { box(wp, e, e + 1.5, 0.04, 0.08, 0, 2.6); box(gl, e + 0.15, e + 1.35, 0.08, 0.1, 0.15, 2.45); }
    box(paintMat('#5a3a2a', 0.6, 0), 8.6, 9.6, 0.04, 0.08, 0, 2.4);
    const p0 = L - 6.4, p1 = L - 0.3;
    box(gl, p0, p1, 0.04, 0.07, 0.3, 2.4);
    const aw = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide, map: textTex(512, 96, (x) => { x.fillStyle = '#f4f0e6'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#b02a2a'; x.font = 'italic 22px Georgia, serif'; x.fillText('Pastelaria', 20, 40); x.font = 'bold italic 54px Georgia, serif'; x.fillText('Casa', 150, 70); }) });
    cb.b.setUV(aw, 1, true);
    { const [x, z] = F.W(S((p0 + p1) / 2), 0.7); cb.b.add(aw, new THREE.BoxGeometry(p1 - p0, 0.6, 0.03), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(-0.6)).setPosition(x, g + 2.75, z)); }
    box(paintMat('#3a3a3a', 0.5, 0.3), p0 - 2.0, p0 - 1.2, 1.6, 2.4, 0.7, 0.75);
    { const [x, z] = F.W(S(p0 - 1.6), 2.0); cb.b.add(paintMat('#f4f4f0', 0.8, 0), new THREE.ConeGeometry(1.2, 0.5, 12), new THREE.Matrix4().setPosition(x, g + 2.3, z)); }
    // two round bay towers and balconies between
    for (const c of [3.2, 12.4]) {
      const [x, z] = F.W(S(c), 0.2);
      cb.b.add(paintMat('#f6f6f2', 0.8, 0), new THREE.CylinderGeometry(1.5, 1.5, H - G - 0.2, 20), new THREE.Matrix4().setPosition(x, g + (H + G - 0.2) / 2, z));
      for (let k = 0; k < NF; k++) cb.b.add(gl, new THREE.CylinderGeometry(1.52, 1.52, 1.1, 20, 1, true, 0, Math.PI), new THREE.Matrix4().makeRotationY(F.rot + Math.PI / 2).setPosition(x, g + G + k * FL + 1.5, z));
    }
    for (let k = 0; k < NF; k++) {
      const y0 = G + k * FL;
      balcony(f, 5.0, 10.4, y0, false); balcony(f, 14.4, L - 0.3, y0, k === 1);
      win(f, 7.7, 1.6, y0 + 0.2, y0 + 2.2); win(f, 16.0, 1.4, y0 + 0.2, y0 + 2.2); win(f, 0.9, 0.8, y0 + 0.9, y0 + 2.1);
    }
  }
}

const mod: RefModule = { name: 'teofilo-white-blocks', ids: [1031040436, 1031040437], build };
export default mod;
