// The Bombeiros' eagle monument (Rua dos Combatentes, by the roundabout; Street View 2026-05, Ricardo's photo 5 Dec):
// a white concrete pillar on a low base step, its sides sweeping out in two concave buttresses to the ground; on top a
// verdigris bronze panel with a heraldic eagle in high relief (wings raised, head turned to its right, a shield on the
// breast); a plain dark bronze plaque on the pillar below. ~2.15 m wide, the panel 2.3-4.9 m up, the base 4.2 m wide.
import * as THREE from 'three';
import { CB, Fr, paintMat, plasterMat } from './civicKit';

function eagleMaps(): { color: THREE.CanvasTexture; normal: THREE.CanvasTexture; height: THREE.CanvasTexture } {
  const W = 512, H = 620, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'lighten';
  const blob = (cx: number, cy: number, rx: number, ry: number, rot: number, v: number) => {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(1, ry / rx);
    const gr = x.createRadialGradient(0, 0, 0, 0, 0, rx); const s = Math.round(v * 255);
    gr.addColorStop(0, `rgb(${s},${s},${s})`); gr.addColorStop(0.7, `rgb(${Math.round(s * 0.8)},${Math.round(s * 0.8)},${Math.round(s * 0.8)})`); gr.addColorStop(1, `rgb(${Math.round(s * 0.35)},${Math.round(s * 0.35)},${Math.round(s * 0.35)})`);
    x.fillStyle = gr; x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
  };
  // a low raised rim round the panel
  x.strokeStyle = 'rgb(70,70,70)'; x.lineWidth = 14; x.strokeRect(7, 7, W - 14, H - 14);
  // wings: feathers fanning up and out from each shoulder, with coverts over their roots
  for (const sd of [-1, 1]) {
    const sx = 256 + sd * 58, sy = 260;
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI / 2 + sd * (0.05 + i * 0.15), len = 235 - Math.abs(i - 3) * 9;
      blob(sx + Math.cos(a) * len * 0.52, sy + Math.sin(a) * len * 0.52, len * 0.52, 22, a, 0.52 + (i % 2) * 0.06);
    }
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + sd * (0.15 + i * 0.18);
      blob(sx + Math.cos(a) * 78, sy + Math.sin(a) * 78, 72, 28, a, 0.68);
    }
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + sd * (0.3 + i * 0.22); blob(sx + Math.cos(a) * 40, sy + Math.sin(a) * 40, 44, 30, a, 0.76); }
    blob(sx + sd * 6, sy - 6, 58, 48, 0, 0.8);
    // legs and talons
    blob(256 + sd * 34, 470, 26, 40, sd * 0.3, 0.7);
    for (let k = 0; k < 3; k++) blob(256 + sd * (26 + k * 12), 515, 7, 18, sd * (0.2 + k * 0.3), 0.66);
  }
  // tail fan
  for (let i = -2; i <= 2; i++) blob(256 + i * 18, 520, 16, 70, i * 0.12, 0.6);
  // body, neck and head (turned to its right, the viewer's left), beak
  blob(256, 345, 88, 135, 0, 0.85);
  blob(244, 205, 44, 56, -0.2, 0.9);
  blob(222, 150, 46, 40, 0, 1.0);
  x.fillStyle = 'rgb(230,230,230)'; x.beginPath(); x.moveTo(184, 140); x.quadraticCurveTo(140, 150, 152, 186); x.lineTo(186, 168); x.closePath(); x.fill();
  // the shield on the breast: a raised border and a field
  x.globalCompositeOperation = 'source-over';
  const shield = (inset: number) => { x.beginPath(); x.moveTo(206 + inset, 300 + inset); x.lineTo(306 - inset, 300 + inset); x.lineTo(306 - inset, 380); x.quadraticCurveTo(306 - inset, 432 - inset, 256, 450 - inset); x.quadraticCurveTo(206 + inset, 432 - inset, 206 + inset, 380); x.closePath(); };
  shield(0); x.fillStyle = 'rgb(250,250,250)'; x.fill();
  shield(9); x.fillStyle = 'rgb(205,205,205)'; x.fill();
  // fine feather lines cut into the wings and body
  x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const sd = i % 2 ? 1 : -1, a = -Math.PI / 2 + sd * (0.2 + (i / 40) * 1.3); x.beginPath(); x.moveTo(256 + sd * 60 + Math.cos(a) * 30, 245 + Math.sin(a) * 30); x.lineTo(256 + sd * 60 + Math.cos(a) * 190, 245 + Math.sin(a) * 190); x.stroke(); }
  // soften
  const soft = document.createElement('canvas'); soft.width = W; soft.height = H;
  const sx2 = soft.getContext('2d')!; sx2.filter = 'blur(3px)'; sx2.drawImage(c, 0, 0);
  const hd = sx2.getImageData(0, 0, W, H).data;
  const h = (i: number, j: number) => hd[(Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))) * 4] / 255;
  const nc = document.createElement('canvas'); nc.width = W; nc.height = H;
  const cc = document.createElement('canvas'); cc.width = W; cc.height = H;
  const nimg = nc.getContext('2d')!.createImageData(W, H), cimg = cc.getContext('2d')!.createImageData(W, H);
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const dx = (h(i + 1, j) - h(i - 1, j)) * 6, dy = (h(i, j + 1) - h(i, j - 1)) * 6;
    const l = Math.hypot(dx, dy, 1), k = (j * W + i) * 4;
    nimg.data[k] = ((-dx / l) * 0.5 + 0.5) * 255; nimg.data[k + 1] = ((dy / l) * 0.5 + 0.5) * 255; nimg.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; nimg.data[k + 3] = 255;
    // verdigris: dark green-bronze in the hollows, paler patina on the raised parts, a little mottling
    const v = h(i, j), n = (rnd() - 0.5) * 0.08, t = Math.min(1, Math.max(0, v * 0.9 + n));
    cimg.data[k] = 38 + t * 58; cimg.data[k + 1] = 62 + t * 70; cimg.data[k + 2] = 52 + t * 50; cimg.data[k + 3] = 255;
  }
  nc.getContext('2d')!.putImageData(nimg, 0, 0); cc.getContext('2d')!.putImageData(cimg, 0, 0);
  const color = new THREE.CanvasTexture(cc); color.colorSpace = THREE.SRGBColorSpace;
  return { color, normal: new THREE.CanvasTexture(nc), height: new THREE.CanvasTexture(soft) };
}

/** The monument in frame M (s along the front, o out of it), standing on ground height y. */
export function eagleMonument(cb: CB, M: Fr, y: number): void {
  const white = plasterMat('#eeece6'), white2 = new THREE.MeshStandardMaterial({ color: '#eeece6', roughness: 0.9, side: THREE.DoubleSide }), bronzeDark = paintMat('#3b3a30', 0.55, 0.5);
  // base step and pillar (the pillar runs up behind the bronze panel)
  cb.box(white, M, -2.2, 2.2, -0.75, 0.75, y - 0.3, y + 0.18);
  cb.box(white, M, -1.12, 1.12, -0.45, 0.45, y + 0.18, y + 4.95);
  // the concave buttresses sweeping down to the base
  for (const sd of [-1, 1]) {
    const sh = new THREE.Shape(), q = (u: number) => sd * u;
    sh.moveTo(q(1.1), 0); sh.lineTo(q(2.05), 0); sh.quadraticCurveTo(q(1.22), 0.35, q(1.1), 2.15); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: false, curveSegments: 16 });
    geo.translate(0, 0, -0.45);
    // (ExtrudeGeometry orders the mirrored outline itself, so both sides face out)
    cb.geo(white2, geo, M, 0, 0, y + 0.18);
  }
  // the bronze panel with the eagle in relief
  const { color, normal, height } = eagleMaps();
  const bronze = new THREE.MeshStandardMaterial({ map: color, normalMap: normal, displacementMap: height, displacementScale: 0.12, roughness: 0.55, metalness: 0.55 });
  cb.box(paintMat('#2c4337', 0.55, 0.5), M, -1.08, 1.08, 0.45, 0.5, y + 2.3, y + 4.9);
  const relief = new THREE.PlaneGeometry(2.12, 2.56, 170, 205);
  const [rx, rz] = M.W(0, 0.51);
  const rm = new THREE.Mesh(relief, bronze);
  rm.position.set(rx, y + 3.6, rz); rm.rotation.y = M.face; rm.castShadow = true;
  cb.extras.push(rm);
  // the plaque
  cb.box(bronzeDark, M, -0.65, 0.65, 0.45, 0.49, y + 1.35, y + 2.05);
  cb.box(paintMat('#4a4838', 0.5, 0.5), M, -0.6, 0.6, 0.49, 0.5, y + 1.4, y + 2.0);
  cb.solid(M, -2.2, 2.2, -0.75, 0.75, y, y + 4.95);
}
