// From Ricardo's photo folder (Street View 2021/2026).
//  - OSM 1030999086 (Rua Alfredo Barreto, west front): a blank white gable wall over a base of rough stone.
//  - OSM 678442814 (Praceta António José D'Almeida, south front): a tyre workshop; pinkish render with a mauve band
//    along the top, a glass-block window behind a bulging grille, the big open bay with tyres racked up inside and a
//    Bridgestone sign on the back wall.
import * as THREE from 'three';
import { paintMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R086: P[] = [[-606.7, -371.8], [-600.9, -358.0], [-608.0, -354.9], [-614.1, -369.0]];
const R814: P[] = [[215.7, 1023.5], [246.5, 1017.1], [254.4, 1046.8], [210.1, 1056.8], [194.3, 1028.0]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }

function build(cb: CB) {
  const sign = (w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) => { const W = Math.round(w * 128), H = Math.round(h * 128); const m = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(W, H, (x) => draw(x, W, H)) }); cb.b.setUV(m, 1, true); return m; };
  // ---- 086 ----
  {
    const { F, L } = fr([-614.1, -369.0], [-608.0, -354.9], R086), g = cb.base(R086), Y = (v: number) => g + v, H = 7.2;
    cb.mass(paintMat('#f4f4f0', 0.9, 0), R086, Y(-0.5), Y(H));
    cb.box(mats.plaster('#f4f4f0'), F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    const stone = (() => { const t = textTex(64, 64, (x) => { x.fillStyle = '#9a8a6a'; x.fillRect(0, 0, 64, 64); const c = ['#d8c49a', '#c8b48a', '#e0d0a8', '#b8a07a']; for (let k = 0; k < 18; k++) { x.fillStyle = c[k % 4]; x.beginPath(); x.ellipse((k * 29) % 64, (k * 17) % 64, 8 + (k % 3) * 3, 5 + (k % 2) * 3, k, 0, 7); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); cb.b.setUV(m, 1.2); return m; })();
    cb.box(stone, F, 0, L, 0, 0.06, Y(-0.3), Y(1.1));
  }
  // ---- 814 ----
  {
    const { F, L } = fr([254.4, 1046.8], [210.1, 1056.8], R814), g = cb.base(R814), Y = (v: number) => g + v, H = 5.4;
    cb.mass(paintMat('#ecd8d0', 0.9, 0), R814, Y(-0.5), Y(H));
    cb.box(mats.plaster('#ecd8d0'), F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(paintMat('#c08a90', 0.8, 0), F, 0, L, 0, 0.1, Y(H - 1.1), Y(H - 0.7));
    cb.box(paintMat('#e8ccc4', 0.8, 0), F, -0.05, L + 0.05, 0, 0.25, Y(H - 0.7), Y(H - 0.5));
    // the bay facing the camera
    let mid = 0, best = 1e9; for (let s = 0; s <= L; s += 0.5) { const [x, z] = F.W(s, 0); const d = Math.hypot(x - 223.9, z - 1058.1); if (d < best) { best = d; mid = s; } }
    const b0 = mid - 0.5, b1 = mid + 3.5;
    cb.box(paintMat('#141414', 0.95, 0), F, b0, b1, -0.05, 0.03, Y(0), Y(3.6));
    cb.box(paintMat('#b0b4b8', 0.4, 0.5), F, b0 - 0.1, b0, 0, 0.1, Y(0), Y(3.7)); cb.box(paintMat('#b0b4b8', 0.4, 0.5), F, b1, b1 + 0.1, 0, 0.1, Y(0), Y(3.7));
    cb.box(paintMat('#b0b4b8', 0.4, 0.5), F, b0 - 0.1, b1 + 0.1, 0, 0.15, Y(3.6), Y(3.9));
    const tyre = paintMat('#1e1e1e', 0.8, 0);
    for (let k = 0; k < 6; k++) for (let j = 0; j < 4; j++) { const [x, z] = F.W(b0 + 0.5 + k * 0.55, 0.15); cb.b.add(tyre, new THREE.TorusGeometry(0.2, 0.08, 6, 12), new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, Y(0.4 + j * 0.65), z)); }
    const bs = sign(1.2, 0.3, (x, Wd, Hd) => { x.fillStyle = '#111'; x.fillRect(0, 0, Wd, Hd); x.fillStyle = '#fff'; x.font = `bold italic ${Hd * 0.6}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BRIDGESTONE', Wd / 2, Hd * 0.55); x.fillStyle = '#e02020'; x.fillRect(Wd * 0.05, Hd * 0.8, Wd * 0.25, Hd * 0.1); });
    const [qx, qz] = F.W(b0 + 2.6, 0.05); cb.b.add(bs, new THREE.BoxGeometry(1.2, 0.3, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(qx, Y(2.9), qz));
    const w0 = b0 - 3.2, w1 = b0 - 1.2;
    cb.box(paintMat('#c8d8d4', 0.2, 0.1), F, w0, w1, 0, 0.04, Y(2.0), Y(3.3));
    for (let s = w0; s <= w1 + 0.01; s += 0.33) cb.box(paintMat('#3a3c3e', 0.5, 0.5), F, s - 0.02, s + 0.02, 0.25, 0.3, Y(1.9), Y(3.4));
    for (let y = 1.95; y < 3.4; y += 0.3) cb.box(paintMat('#3a3c3e', 0.5, 0.5), F, w0 - 0.1, w1 + 0.1, 0.25, 0.3, Y(y), Y(y + 0.04));
  }
}

const mod: RefModule = { name: 'maio-faxina-pneus', ids: [1030999086, 678442814], build };
export default mod;
