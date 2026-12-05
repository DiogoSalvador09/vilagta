// Praceta António José D'Almeida, by the river: the café-restaurant "António Ribeirinha" and its neighbours, from
// Ricardo's photo folder (Street View 2026-05, Apple Look Around 2019-04).
//  - OSM 1348052548: the restaurant, glazed on its west and south sides above a low white wall; slim green frames, a
//    green strip blind along the top, the name painted on the glass ("ANTONIO" in red, "RIBEIRINHA" in green, "CAFÉ
//    RESTAURANTE" in red below), a white door with an ABERTO/OPEN card, a bright green step and a hand-written menu
//    board; green posts carrying the low roof, the roof under green shade netting.
//  - OSM 1348052547: the white back part of the restaurant under the same low roof.
//  - OSM 1348052549: a rough whitewashed store with a green door, beside a whitewashed yard wall.
//  - OSM 678442811 (west front): a long low warehouse, white below and pink-washed above a red line, a tiled eave; the
//    "HEMPEL" and "International" signs on the pink band; small barred windows.
import * as THREE from 'three';
import { paintMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const R547: P[] = [[470.5, 1491.4], [467.5, 1484.6], [467.4, 1484.4], [468.3, 1484.0], [473.2, 1481.8], [476.4, 1488.8]];
const R548: P[] = [[459.7, 1490.5], [465.0, 1488.5], [467.2, 1494.0], [461.8, 1496.0]];
const R549: P[] = [[468.3, 1484.0], [467.4, 1484.4], [467.5, 1484.6], [457.5, 1488.8], [455.8, 1485.1], [456.8, 1484.7], [456.3, 1484.0], [466.2, 1479.6]];
const R811: P[] = [[377.0, 1335.0], [389.9, 1332.8], [396.1, 1364.3], [383.6, 1366.5], [376.2, 1352.7], [380.8, 1351.1]];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
type FF = ReturnType<typeof front>['F'];

function build(cb: CB) {
  const white = mats.plaster('#f4f4f0'), wp = paintMat('#f6f6f3', 0.6, 0), green = paintMat('#3ec83a', 0.5, 0.1), dgreen = paintMat('#1a8a3a', 0.5, 0.1);
  const sign = (w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void, transparent = false) => { const W = Math.round(w * 128), H = Math.round(h * 128); const m = new THREE.MeshStandardMaterial({ roughness: 0.3, transparent, map: textTex(W, H, (x) => draw(x, W, H)) }); cb.b.setUV(m, 1, true); return m; };
  const at = (F: FF, s: number, o: number) => F.W(s, o);
  const net = new THREE.MeshStandardMaterial({ color: '#4a7a5a', roughness: 0.9, side: THREE.DoubleSide });
  // the glazed front: one sheet of painted glass per side
  const glazing = (F: FF, L: number, Y: (v: number) => number, words: [string, string, string][], name: string) => {
    cb.box(white, F, 0, L, -0.02, 0.06, Y(-0.3), Y(1.0));
    const gm = sign(L, 1.35, (x, W, H) => {
      const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5a6a64'); gr.addColorStop(1, '#2a3430'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < W; i += 90) x.fillRect(i, 0, 30, H);
      x.textBaseline = 'middle'; x.lineWidth = 4;
      for (const [t, c, pos] of words) { const [px, py, sz] = pos.split(',').map(Number); x.font = `bold ${H * sz}px Impact, Arial Black, sans-serif`; x.strokeStyle = c === '#e02020' ? '#1a8a3a' : '#e02020'; x.strokeText(t, W * px, H * py); x.fillStyle = c; x.fillText(t, W * px, H * py); }
      void name;
    });
    const [cx, cz] = at(F, L / 2, 0.04); cb.b.add(gm, new THREE.BoxGeometry(L, 1.35, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(cx, Y(1.7), cz));
    for (let s = 0; s <= L + 0.01; s += L / Math.max(1, Math.round(L / 1.0))) cb.box(dgreen, F, s - 0.03, s + 0.03, 0.03, 0.08, Y(1.0), Y(2.6));
    cb.box(dgreen, F, 0, L, 0.03, 0.08, Y(0.98), Y(1.03));
    const blind = sign(L, 0.25, (x, W, H) => { for (let i = 0; i < W; i += 40) { x.fillStyle = (i / 40) % 2 ? '#2aa84a' : '#1a8a3a'; x.fillRect(i, 0, 40, H); } });
    const [bx, bz] = at(F, L / 2, 0.1); cb.b.add(blind, new THREE.BoxGeometry(L, 0.25, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(bx, Y(2.5), bz));
  };
  // ---- 548: the restaurant ----
  {
    const g = cb.base(R548), Y = (v: number) => g + v, H = 2.8;
    cb.mass(paintMat('#f4f4f0', 0.9, 0), R548, Y(-0.5), Y(H));
    const Wf = fr([459.7, 1490.5], [461.8, 1496.0], R548), Sf = fr([461.8, 1496.0], [467.2, 1494.0], R548);
    glazing(Sf.F, Sf.L, Y, [['ANTONIO', '#e02020', '0.04,0.3,0.28'], ['RIBEIRINHA', '#2ac83a', '0.5,0.3,0.28'], ['CAFÉ  RESTAURANTE', '#e02020', '0.12,0.68,0.26']], 's');
    glazing(Wf.F, Wf.L, Y, [['ANTONIO', '#e02020', '0.04,0.3,0.28'], ['RIBEIRINHA', '#2ac83a', '0.52,0.3,0.28'], ['CAFÉ RESTAURANTE', '#e02020', '0.1,0.68,0.26']], 'w');
    // the door at the corner of the south side, the step, the menu board
    const F = Sf.F, d = 0.9;
    cb.box(wp, F, d - 0.45, d + 0.45, 0, 0.1, Y(0), Y(2.3));
    cb.box(paintMat('#2a2c2e', 0.5, 0), F, d - 0.3, d + 0.3, 0.1, 0.11, Y(1.0), Y(2.1));
    const card = sign(0.25, 0.2, (x, W, H) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#c02020'; x.font = `bold ${H * 0.3}px Arial`; x.textAlign = 'center'; x.fillText('ABERTO', W / 2, H * 0.4); x.fillText('OPEN', W / 2, H * 0.8); });
    const [kx, kz] = at(F, d, 0.12); cb.b.add(card, new THREE.BoxGeometry(0.25, 0.2, 0.01), new THREE.Matrix4().makeRotationY(F.rot).setPosition(kx, Y(1.6), kz));
    cb.box(green, F, d - 0.7, d + 0.7, 0, 0.8, Y(-0.3), Y(0.15));
    const menu = sign(0.6, 0.8, (x, W, H) => { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, W, H); x.strokeStyle = '#333'; x.lineWidth = 3; x.strokeRect(2, 2, W - 4, H - 4); x.fillStyle = '#222'; x.font = `${H * 0.05}px Arial`; ['ENTRADAS', 'SARDINHAS', 'CHOCOS', 'LULAS', 'CARAPAU', 'DOURADA', 'ROBALO', 'BIFANAS', 'PREGO', 'SOBREMESAS'].forEach((t, i) => x.fillText(t, W * 0.12, H * (0.1 + i * 0.085))); });
    const [mx, mz] = at(F, d + 1.4, 0.6); cb.b.add(menu, new THREE.BoxGeometry(0.6, 0.8, 0.03), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(-0.15)).setPosition(mx, Y(0.55), mz));
    // green posts and the netted roof running out over the pavement
    for (const s of [0.2, Sf.L / 2 + 0.5, Sf.L - 0.2]) cb.box(green, F, s - 0.04, s + 0.04, 0.9, 0.98, Y(0), Y(H));
    for (const s of [Wf.L / 2, Wf.L - 0.3]) cb.box(green, Wf.F, s - 0.04, s + 0.04, 0.9, 0.98, Y(0), Y(H));
    const roof: P[] = [Wf.F.W(-1.0, 1.0), Wf.F.W(Wf.L + 1.0, 1.0), Sf.F.W(Sf.L + 1.0, 1.0)];
    const [a, b2, c] = roof; const pos = [a[0], Y(H + 0.1), a[1], b2[0], Y(H + 0.1), b2[1], c[0], Y(H + 0.1), c[1]];
    const [p4x, p4z] = Sf.F.W(Sf.L + 1.0, -6.0), [p5x, p5z] = Wf.F.W(-1.0, -6.0);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([...pos, p4x, Y(H + 0.4), p4z, p5x, Y(H + 0.4), p5z], 3)); geo.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]); geo.computeVertexNormals(); cb.b.add(net, geo);
  }
  // ---- 547: the back part ----
  {
    const g = cb.base(R547), Y = (v: number) => g + v;
    cb.mass(paintMat('#f4f4f0', 0.9, 0), R547, Y(-0.5), Y(3.0));
    const { F, L } = fr([470.5, 1491.4], [467.5, 1484.6], R547);
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(3.0));
    cb.box(net, F, -0.2, L + 0.2, -6.0, 0.3, Y(3.05), Y(3.15));
  }
  // ---- 549: the whitewashed store ----
  {
    const g = cb.base(R549), Y = (v: number) => g + v;
    const rough = (() => { const t = textTex(64, 64, (x) => { x.fillStyle = '#f2f0e8'; x.fillRect(0, 0, 64, 64); for (let k = 0; k < 60; k++) { x.fillStyle = k % 3 ? '#e2e0d8' : '#d0ccc0'; x.fillRect((k * 23) % 64, (k * 41) % 64, 3, 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); cb.b.setUV(m, 1); return m; })();
    cb.mass(paintMat('#f2f0e8', 0.95, 0), R549, Y(-0.5), Y(2.8));
    const { F, L } = fr([457.5, 1488.8], [455.8, 1485.1], R549);
    cb.box(rough, F, 0, L, -0.02, 0.04, Y(-0.3), Y(2.9));
    const s = L / 2;
    cb.box(paintMat('#2a3a32', 0.8, 0), F, s - 0.6, s + 0.6, 0.02, 0.05, Y(0), Y(2.2));
    cb.box(green, F, s - 0.55, s + 0.55, 0.05, 0.08, Y(0), Y(1.15));
    cb.box(rough, F, -6.0, 0, -0.1, 0.2, Y(-0.3), Y(2.3));
  }
  // ---- 811: the HEMPEL / International warehouse ----
  {
    const { F, L } = fr([376.2, 1352.7], [383.6, 1366.5], R811), g = cb.base(R811), Y = (v: number) => g + v, H = 5.2;
    cb.mass(paintMat('#f2f0ec', 0.9, 0), R811, Y(-0.5), Y(H));
    cb.box(white, F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(paintMat('#f0c8c4', 0.85, 0), F, 0, L, 0, 0.03, Y(2.9), Y(H));
    cb.box(paintMat('#d84040', 0.7, 0), F, 0, L, 0, 0.12, Y(2.8), Y(2.95));
    cb.box(paintMat('#c8603a', 0.7, 0), F, -0.1, L + 0.1, 0, 0.5, Y(H - 0.1), Y(H + 0.05));
    for (const s of [L * 0.35, L * 0.65]) { cb.box(wp, F, s - 0.7, s + 0.7, 0, 0.05, Y(1.2), Y(2.2)); for (let e = s - 0.6; e < s + 0.65; e += 0.12) cb.box(paintMat('#5a5c5e', 0.5, 0.4), F, e, e + 0.02, 0.05, 0.08, Y(1.25), Y(2.15)); }
    const nem = sign(1.4, 0.35, (x, W, H2) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H2); x.fillStyle = '#c02a2a'; x.font = `bold ${H2 * 0.55}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HEMPEL', W / 2, H2 * 0.55); });
    const intl = sign(1.8, 0.45, (x, W, H2) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H2); x.fillStyle = '#1a3a8a'; x.font = `italic bold ${H2 * 0.5}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('International', W / 2, H2 * 0.45); x.font = `${H2 * 0.16}px Arial`; x.fillText('Protective Coatings', W / 2, H2 * 0.82); });
    const north = F.W(1, 0)[1] < F.W(0, 0)[1];
    for (const [m, e, w] of [[nem, 0.3, 1.4], [intl, 0.6, 1.8]] as [THREE.Material, number, number][]) { const s = north ? L * (1 - e) : L * e; const [x, z] = at(F, s, 0.05); cb.b.add(m, new THREE.BoxGeometry(w, w / 4, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, Y(3.9), z)); }
  }
}

const mod: RefModule = { name: 'ribeirinha', ids: [1348052547, 1348052548, 1348052549, 678442811], build };
export default mod;
