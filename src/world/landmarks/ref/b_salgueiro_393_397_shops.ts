// Three fronts from Ricardo's photo folder (Street View 2026-05).
//  - OSM 1300296393 (east front): a single-storey peach house with a tall parapet pierced by panels of white star-pattern
//    breeze blocks; a roller-shuttered window either side of a grilled door, a dark marble dado, a white door on the
//    right; in front a low peach wall of triangle-cut blocks with a picket gate between ball-topped piers.
//  - OSM 1300296397 (west front): white with a grey band at the top, a dado of grey brick slips, a white door with
//    half-moon glazing and the number 96, a white roller-shuttered window.
//  - OSM 374530445 (the long shop row, its sawtooth south fronts): pink piers, shop windows in red frames under cream
//    awnings, mannequins behind the glass, a grey band, and an upper floor of red-framed tinted windows.
import * as THREE from 'three';
import { paintMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R393: P[] = [[-1412.4, 207.1], [-1410.7, 215.3], [-1424.6, 218.2], [-1426.3, 210.0]];
const R397: P[] = [[-1399.3, 221.0], [-1401.4, 211.0], [-1392.9, 209.1], [-1390.8, 219.2]];
const RS: P[] = [[-958.8, 195.0], [-953.0, 215.7], [-958.8, 217.3], [-960.8, 210.4], [-969.0, 212.5], [-967.3, 219.5], [-993.7, 226.7], [-995.5, 219.8], [-1002.6, 221.7], [-1000.7, 228.6], [-1007.3, 230.4], [-1009.2, 223.6], [-1015.9, 225.3], [-1014.1, 232.1], [-1022.7, 234.5], [-1024.6, 227.6], [-1029.9, 229.0], [-1028.1, 236.0], [-1031.1, 236.8], [-1037.0, 215.6]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];

function build(cb: CB) {
  const wp = paintMat('#f6f6f3', 0.6, 0), shut = paintMat('#ecece8', 0.5, 0);
  const tex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, sc: number, sign = false) => { const t = textTex(w, h, draw); if (!sign) t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }); cb.b.setUV(m, sc, sign); return m; };
  const roll = (F: FF, s: number, w: number, y0: number, y1: number, Y: (v: number) => number, frame: THREE.Material) => {
    cb.box(frame, F, s - w / 2 - 0.08, s + w / 2 + 0.08, 0, 0.05, Y(y0 - 0.08), Y(y1 + 0.08));
    cb.box(shut, F, s - w / 2, s + w / 2, 0.04, 0.07, Y(y0), Y(y1));
    for (let y = y0 + 0.08; y < y1; y += 0.09) cb.box(paintMat('#d6d6d0', 0.6, 0), F, s - w / 2, s + w / 2, 0.07, 0.08, Y(y), Y(y + 0.02));
  };
  // ---- 393 ----
  {
    const { F, L } = fr([-1410.7, 215.3], [-1412.4, 207.1], R393), g = cb.base(R393), Y = (v: number) => g + v, H = 3.2, P2 = 4.4;
    const peach = mats.plaster('#f6c690'), pm = paintMat('#f6c690', 0.8, 0), grey = paintMat('#5a5e64', 0.35, 0.1);
    cb.mass(pm, R393, Y(-0.5), Y(H));
    cb.box(peach, F, 0, L, -0.02, 0.02, Y(-0.3), Y(P2));
    cb.solid(F, 0, L, -0.2, 0, Y(H), Y(P2));
    cb.box(grey, F, 0, L * 0.8, 0, 0.03, Y(-0.3), Y(0.5));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.12, Y(H - 0.1), Y(H + 0.05));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.15, Y(P2 - 0.1), Y(P2));
    const star = tex(32, 32, (x) => { x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#5a5048'; x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 12, a = k * Math.PI / 5; x.lineTo(16 + r * Math.sin(a), 16 - r * Math.cos(a)); } x.fill(); }, 0.35);
    for (const [a, b] of [[L * 0.05, L * 0.3], [L * 0.42, L * 0.52], [L * 0.62, L * 0.82]]) cb.box(star, F, a, b, 0.01, 0.04, Y(H + 0.35), Y(P2 - 0.3));
    roll(F, L * 0.13, 1.0, 1.0, 2.0, Y, wp); roll(F, L * 0.55, 1.3, 1.0, 2.0, Y, wp);
    cb.box(paintMat('#c0b8a8', 0.5, 0.3), F, L * 0.3, L * 0.3 + 0.9, 0, 0.05, Y(0), Y(2.2));
    for (let e = L * 0.3 + 0.08; e < L * 0.3 + 0.85; e += 0.1) cb.box(paintMat('#6a6c6e', 0.5, 0.4), F, e, e + 0.02, 0.05, 0.08, Y(1.0), Y(2.1));
    cb.box(wp, F, L * 0.85, L * 0.85 + 0.9, 0, 0.05, Y(0), Y(2.2));
    // the triangle-block wall
    const tri = tex(64, 32, (x) => { x.fillStyle = '#f2c898'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#7a6050'; for (let i = 0; i < 64; i += 16) { x.beginPath(); x.moveTo(i + 2, 4); x.lineTo(i + 14, 4); x.lineTo(i + 8, 28); x.fill(); } }, 0.5);
    const O = 1.6;
    cb.box(pm, F, -0.5, L + 0.3, O, O + 0.25, Y(-0.3), Y(0.4));
    cb.box(tri, F, -0.5, L + 0.3, O + 0.02, O + 0.23, Y(0.4), Y(0.85));
    cb.box(pm, F, -0.5, L + 0.3, O, O + 0.25, Y(0.85), Y(0.95));
    for (const e of [L * 0.27, L * 0.27 + 1.1]) { cb.box(pm, F, e - 0.15, e + 0.15, O - 0.03, O + 0.28, Y(-0.3), Y(1.1)); cb.geo(wp, new THREE.SphereGeometry(0.14, 10, 8), F, e, O + 0.12, Y(1.25)); }
    cb.solid(F, -0.5, L + 0.3, O, O + 0.25, Y(0), Y(1.0));
  }
  // ---- 397 ----
  {
    const { F, L } = fr([-1399.3, 221.0], [-1401.4, 211.0], R397), g = cb.base(R397), Y = (v: number) => g + v, H = 3.6;
    cb.mass(paintMat('#f4f2ec', 0.9, 0), R397, Y(-0.5), Y(H));
    cb.box(mats.plaster('#f4f2ec'), F, 0, L, -0.02, 0.02, Y(-0.3), Y(H - 0.6));
    cb.box(paintMat('#8a8e94', 0.8, 0), F, 0, L, 0, 0.04, Y(H - 0.6), Y(H));
    const brick = tex(64, 32, (x) => { const c = ['#5a5c60', '#7a7c80', '#4a4c50', '#8a8a8a', '#6a6a6e']; for (let j = 0; j < 32; j += 8) for (let i = -(j / 8 % 2) * 8; i < 64; i += 16) { x.fillStyle = c[((i + 16) * 3 + j) % 5]; x.fillRect(i, j, 15, 7); } }, 0.5);
    cb.box(brick, F, 0, L, 0, 0.03, Y(-0.3), Y(0.5));
    const d = L * 0.2;
    cb.box(paintMat('#b0b4b8', 0.4, 0.2), F, d - 0.55, d + 0.55, 0, 0.05, Y(0), Y(2.35));
    const door = tex(128, 256, (x) => { x.fillStyle = '#f8f8f6'; x.fillRect(0, 0, 128, 256); x.fillStyle = '#7a8088'; x.beginPath(); x.arc(70, 128, 60, Math.PI * 0.55, Math.PI * 1.45); x.arc(70, 128, 44, Math.PI * 1.45, Math.PI * 0.55, true); x.fill(); x.fillStyle = '#9a9ea2'; x.fillRect(18, 120, 6, 40); }, 1, true);
    const [dx, dz] = F.W(d, 0.07);
    cb.b.add(door, new THREE.BoxGeometry(0.9, 2.2, 0.03), new THREE.Matrix4().makeRotationY(F.rot).setPosition(dx, Y(1.1), dz));
    const num = tex(64, 32, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 32); x.strokeStyle = '#333'; x.strokeRect(1, 1, 62, 30); x.fillStyle = '#222'; x.font = 'bold 22px Arial'; x.textAlign = 'center'; x.fillText('96', 32, 24); }, 1, true);
    const [nx, nz] = F.W(d, 0.06);
    cb.b.add(num, new THREE.BoxGeometry(0.25, 0.12, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(nx, Y(2.5), nz));
    roll(F, L * 0.65, 1.5, 0.9, 2.0, Y, paintMat('#b0b4b8', 0.4, 0.2));
  }
  // ---- 374530445: the shop row ----
  {
    const g = cb.base(RS), Y = (v: number) => g + v, G = 3.4, H = 6.6;
    cb.mass(paintMat('#f2d8d0', 0.9, 0), RS, Y(-0.5), Y(H));
    const pink = paintMat('#f4cfc6', 0.8, 0), red = paintMat('#c8202a', 0.45, 0.2), band = paintMat('#a8aaae', 0.8, 0), tint = paintMat('#2a50a8', 0.15, 0.4);
    // the shop window as a picture of what shows through it: pale floor, the green wave backdrop, mannequins and chairs
    const sg = tex(512, 256, (x) => {
      x.fillStyle = '#dfe6e8'; x.fillRect(0, 0, 512, 256);
      x.fillStyle = '#3aa04a'; x.beginPath(); x.moveTo(0, 70); for (let i = 0; i <= 512; i += 16) x.lineTo(i, 80 + 18 * Math.sin(i / 60)); x.lineTo(512, 150); for (let i = 512; i >= 0; i -= 16) x.lineTo(i, 140 + 14 * Math.sin(i / 50 + 1)); x.fill();
      x.fillStyle = '#f4f6f4'; x.beginPath(); x.moveTo(0, 105); for (let i = 0; i <= 512; i += 16) x.lineTo(i, 110 + 10 * Math.sin(i / 45)); x.lineTo(512, 118); x.lineTo(0, 118); x.fill();
      for (const [cx, c] of [[70, '#3a5a8a'], [150, '#a04030'], [330, '#202428'], [400, '#e8e8e8']] as [number, string][]) { x.fillStyle = '#e8d8c8'; x.beginPath(); x.arc(cx, 52, 10, 0, 7); x.fill(); x.fillStyle = c; x.fillRect(cx - 14, 64, 28, 70); x.fillStyle = '#e8d8c8'; x.fillRect(cx - 10, 134, 8, 70); x.fillRect(cx + 2, 134, 8, 70); }
      x.strokeStyle = '#4a6a9a'; x.lineWidth = 4; for (const cx of [230, 470]) { x.strokeRect(cx - 20, 170, 40, 30); x.beginPath(); x.moveTo(cx - 20, 200); x.lineTo(cx - 24, 240); x.moveTo(cx + 20, 200); x.lineTo(cx + 24, 240); x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, 0, 512, 256);
    }, 1, true);
    const awn = new THREE.MeshStandardMaterial({ color: '#f2ead8', roughness: 0.85, side: THREE.DoubleSide });
    const fronts: [P, P][] = [[[-967.3, 219.5], [-993.7, 226.7]], [[-1000.7, 228.6], [-1007.3, 230.4]], [[-1014.1, 232.1], [-1022.7, 234.5]]];
    for (const [a, b] of fronts) {
      const { F, L } = fr(a, b, RS);
      cb.box(pink, F, 0, L, -0.02, 0.03, Y(-0.3), Y(H));
      cb.box(band, F, 0, L, 0, 0.06, Y(G), Y(G + 1.15));
      cb.box(pink, F, -0.03, L + 0.03, 0, 0.2, Y(H - 0.25), Y(H));
      const n = Math.max(1, Math.round(L / 3.6)), w = L / n;
      for (let i = 0; i < n; i++) {
        const s0 = i * w + 0.35, s1 = (i + 1) * w - 0.35;
        { const [gx, gz] = F.W((s0 + s1) / 2, 0.04); cb.b.add(sg, new THREE.BoxGeometry(s1 - s0, G - 0.4, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(gx, Y((G - 0.2) / 2), gz)); }
        for (const s of [s0, (s0 + s1) / 2, s1]) cb.box(red, F, s - 0.05, s + 0.05, 0.03, 0.09, Y(0.1), Y(G - 0.3));
        cb.box(red, F, s0, s1, 0.03, 0.09, Y(0.1), Y(0.2)); cb.box(red, F, s0, s1, 0.03, 0.09, Y(G - 0.4), Y(G - 0.3));
        // the awning, sloping out
        const [ax, az] = F.W((s0 + s1) / 2, 0.5);
        cb.b.add(awn, new THREE.BoxGeometry(s1 - s0 + 0.2, 0.03, 1.1), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(0.35)).setPosition(ax, Y(G - 0.1), az));
        cb.box(awn, F, s0 - 0.1, s1 + 0.1, 1.0, 1.02, Y(G - 0.6), Y(G - 0.3));
        // upper windows
        cb.box(tint, F, s0, s1, 0.02, 0.05, Y(G + 1.2), Y(H - 0.5));
        for (const s of [s0, (s0 + s1) / 3 + s0 * 2 / 3, (s0 + s1) * 2 / 3 - s0 / 3 + s0 / 3 * 0, s1]) cb.box(red, F, s - 0.05, s + 0.05, 0.03, 0.08, Y(G + 1.2), Y(H - 0.5));
        cb.box(red, F, s0, s1, 0.03, 0.08, Y(G + 1.15), Y(G + 1.25)); cb.box(red, F, s0, s1, 0.03, 0.08, Y(H - 0.55), Y(H - 0.45));
      }
    }
  }
}

const mod: RefModule = { name: 'salgueiro-393-397-shops', ids: [1300296393, 1300296397, 374530445], build };
export default mod;
