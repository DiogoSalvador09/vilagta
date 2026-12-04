// The block on the north side of Rua Dr. Teófilo Braga between the side street (Rua Dr. José Colaço Fernandes, west)
// and Rua Eça de Queirós (east), plus the two houses behind it on the side street. Built from Diogo's photos (Street
// View 2026-05 / 2024-09 / 2023-08 / 2018-08, Look Around 2019-04) on the wall lines the 2024 LiDAR measures: the
// OSM/align outlines of 74 and Papoila sit ~1.9 m east of the real walls (74's front is 12.5 m, not 14), 76's west
// side and 561 are right.
//  - 376974491 "Teófilo Braga 74" (corner of Eça de Queirós): two tall storeys, yellow render over a ground floor clad in
//    small gold-olive mosaic tiles (patchy where tiles fell off) on a pale marble plinth, marble surrounds, a white
//    string course, a white cornice under a low terracotta hip roof. South front: the beauty-shop window and white
//    glazed door under two little fold-out awnings, the moviSan poster door, the moviSan window, all under the two
//    torn moviSan awning valances; upstairs a recessed bay (two green glazed doors either side of a green-tiled panel)
//    on a moulded balcony slab with two scroll corbels and a green iron railing, a small window, a window near the
//    corner. East front: a shop door, the moviSan box sign, the green glazed double door with its iron lattice; up-
//    stairs two green-railed balconies and a high window in a green-tiled panel; two AC units.
//  - 376977554 "Restaurante A Papoila" (Eça de Queirós): four storeys, pale yellow with blue pilaster strips at both
//    ends and a blue band over a beige stone ground floor; the stair door in a stone-lined recess with its white gate,
//    meter boxes, the restaurant front under its awning with the painted flamingo-and-poppies mural; three floors of
//    white-framed windows with grey roller shutters behind light-blue glass balconies (a narrow and a wide bay).
//  - 376974489 + 376974492 "Teófilo Braga 76" (corner of the side street): white, four storeys with the top one set back
//    behind a terrace; grey veined marble ground floor with the Germano de Sousa lab windows, its glass door and the
//    stair door; a white fascia with arched reliefs; long solid balcony bands with a dark-blue stripe on floors 1-2,
//    dark-blue mosaic half-round planters; box balconies on the side street front.
//  - 376977561 (side street, behind 76): two small two-storey houses: the dark speckled-green mosaic house (door,
//    garage, mosaic-clad balcony) and the white house with the sage-green panel and green-framed windows.
// Not in any photo: the backs and the roofs' far sides (plain, LiDAR heights).
import * as THREE from 'three';
import { CB, Fr, type P, ccw, door, front, glassMat, paintMat, plasterMat, textTex, tileMat } from './kit';
import type { RefModule } from './index';

// ---------------------------------------------------------------- the measured outline points (LiDAR 2024)
const A: P = [-312.3, 52.75];     // 74 / 76 party wall on the Teófilo Braga front
const B: P = [-300.1, 49.95];     // 74's corner with Eça de Queirós
const C: P = [-300.5, 42.4];      // 74 / Papoila on Eça de Queirós
const D: P = [-314.6, 44.9];      // back corner where 74, 76, Papoila and 561 meet
const NW76: P = [-327.8, 48.0];   // 76 / 561 on the side street
const W561: P = [-329.9, 39.7];   // 561 / 376977560 on the side street
const PB: P[] = [[-313.5, 35.4], [-317.5, 36.4], [-316.0, 42.2], [-314.6, 41.8]];   // Papoila's back (align)
// 76's SW corner: the Teófilo Braga front line (A, B) meets the side-street line (NW76 -> [-325.4, 57.2])
const SW: P = (() => {
  const ux = A[0] - B[0], uz = A[1] - B[1], wx = -325.4 - NW76[0], wz = 57.2 - NW76[1];
  const den = ux * wz - uz * wx, t = ((NW76[0] - A[0]) * wz - (NW76[1] - A[1]) * wx) / den;
  return [A[0] + ux * t, A[1] + uz * t];
})();
// Papoila's front stands 0.6 m behind 74's east front, parallel to it, 9.9 m long
const C2: P = [C[0] + (D[0] - C[0]) * 0.6 / 14.32, C[1] + (D[1] - C[1]) * 0.6 / 14.32];
const N1: P = [C2[0] + (C[0] - B[0]) / 7.56 * 9.9, C2[1] + (C[1] - B[1]) / 7.56 * 9.9];

const T = 0.14;     // facade skin: openings sit in a reveal this deep

/** Offset each edge i (r[i] -> r[i+1]) of a CCW ring inward by d[i] (mitred). */
function inset(r: P[], d: number[]): P[] {
  const n = r.length, out: P[] = [];
  const line = (i: number) => { const p = r[i], q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); const dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L; return { p: [p[0] - dz * d[i], p[1] + dx * d[i]] as P, dx, dz }; };
  for (let i = 0; i < n; i++) {
    const a = line((i - 1 + n) % n), b = line(i), den = a.dx * b.dz - a.dz * b.dx;
    if (Math.abs(den) < 1e-6) { out.push(b.p); continue; }
    const t = ((b.p[0] - a.p[0]) * b.dz - (b.p[1] - a.p[1]) * b.dx) / den;
    out.push([a.p[0] + a.dx * t, a.p[1] + a.dz * t]);
  }
  return out;
}
/** Inward offset for the edges of `ring` that run along one of the listed segments (both ends match). */
function insetOn(ring: P[], segs: [P, P][], d: number): P[] {
  const same = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01;
  const ds = ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return segs.some(([a, b]) => (same(a, p) && same(b, q)) || (same(a, q) && same(b, p))) ? d : 0; });
  return inset(ring, ds);
}

// ---------------------------------------------------------------- textures
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mats = new Map<string, THREE.MeshStandardMaterial>();
function texMat(key: string, make: () => THREE.CanvasTexture, opts: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  let m = mats.get(key);
  if (!m) { const t = make(); t.wrapS = t.wrapT = THREE.RepeatWrapping; m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0, ...opts }); mats.set(key, m); }
  return m;
}
/** 74's gold-olive mosaic (2 cm tiles), with pale patches where tiles came off. 512 px = 0.6 m. */
const mosaicM = () => texMat('mosaic74', () => textTex(512, 512, (x) => {
  seed = 3; x.fillStyle = '#b9ae86'; x.fillRect(0, 0, 512, 512);
  const n = 28, w = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = rnd(), v = 0.85 + rnd() * 0.3;
    const c = k < 0.12 ? [186, 170, 114] : k < 0.3 ? [128, 118, 74] : [160, 146, 92];
    x.fillStyle = `rgb(${c[0] * v | 0},${c[1] * v | 0},${c[2] * v | 0})`; x.fillRect(i * w + 1, j * w + 1, w - 2, w - 2);
  }
  for (let k = 0; k < 1; k++) {                 // a patch of bare white mortar
    const cx = rnd() * 512, cy = rnd() * 512, r = 10 + rnd() * 12;
    for (let q = 0; q < 14; q++) { x.fillStyle = 'rgba(236,232,220,0.95)'; const a = rnd() * 6.3, d = rnd() * r; x.fillRect(((cx + Math.cos(a) * d) / w | 0) * w, ((cy + Math.sin(a) * d) / w | 0) * w, w, w); }
  }
}), { roughness: 0.55, color: '#fffaf0' });
/** Dark-green glazed tiles laid like bricks (74's upstairs panels). 256 px = 0.6 m. */
const greenTileM = () => texMat('greenTile', () => textTex(256, 256, (x) => {
  seed = 11; x.fillStyle = '#cfd8cf'; x.fillRect(0, 0, 256, 256);
  const h = 256 / 8, w = 256 / 3;
  for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
    const v = 0.85 + rnd() * 0.3, X = i * w + (j % 2 ? w / 2 : 0);
    x.fillStyle = `rgb(${38 * v | 0},${104 * v | 0},${72 * v | 0})`; x.fillRect(X + 2, j * h + 2, w - 4, h - 4);
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(X + 4, j * h + 4, w - 8, 3);
  }
}), { roughness: 0.25, metalness: 0.05 });
/** Grey veined marble cladding (76), slabs 0.6 x 0.9 m: 512 px = 1.2 m (2 x 1.33 slabs). */
const greyMarbleM = () => texMat('greyMarble', () => textTex(512, 512, (x) => {
  seed = 21;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const ox = i * 256, oy = j * 256, v = 128 + rnd() * 22;
    x.fillStyle = `rgb(${v - 6},${v},${v + 4})`; x.fillRect(ox, oy, 256, 256);
    x.save(); x.beginPath(); x.rect(ox, oy, 256, 256); x.clip();
    for (let k = 0; k < 12; k++) { const g = v - 30 + rnd() * 60; x.fillStyle = `rgba(${g},${g + 3},${g + 6},0.25)`; x.beginPath(); x.ellipse(ox + rnd() * 256, oy + rnd() * 256, 20 + rnd() * 70, 6 + rnd() * 20, 0.4 + rnd() * 0.4, 0, 7); x.fill(); }
    for (let k = 0; k < 10; k++) {
      x.strokeStyle = rnd() < 0.75 ? `rgba(225,230,232,${0.35 + rnd() * 0.45})` : `rgba(60,66,72,${0.3 + rnd() * 0.3})`; x.lineWidth = 0.8 + rnd() * 3;
      const y0 = oy + rnd() * 256; x.beginPath(); x.moveTo(ox - 10, y0); x.bezierCurveTo(ox + 80, y0 - 30 + rnd() * 60, ox + 170, y0 - 90 + rnd() * 60, ox + 270, y0 - 140 + rnd() * 80); x.stroke();
    }
    x.restore();
  }
  x.fillStyle = 'rgba(70,74,78,0.9)'; for (const k of [0, 256]) { x.fillRect(k, 0, 2, 512); x.fillRect(0, k, 512, 2); }
}), { roughness: 0.3, metalness: 0.05 });
/** Dark-blue glass mosaic (76's planters), 2.5 cm tiles with pale grout. 256 px = 0.4 m. */
const blueMosaicM = () => texMat('blueMosaic', () => textTex(256, 256, (x) => {
  seed = 5; x.fillStyle = '#c9ccd0'; x.fillRect(0, 0, 256, 256);
  const n = 16, w = 256 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 0.7 + rnd() * 0.6; x.fillStyle = `rgb(${34 * v | 0},${44 * v | 0},${70 * v | 0})`; x.fillRect(i * w + 1.5, j * w + 1.5, w - 3, w - 3); }
}), { roughness: 0.3 });
/** Beige stone slabs (Papoila's ground floor), 0.95 x 0.62 m, joints staggered. 512 px = 1.9 m. */
const beigeStoneM = () => texMat('beigeStone', () => textTex(512, 512, (x) => {
  seed = 9; x.fillStyle = '#e9e0d2'; x.fillRect(0, 0, 512, 512);
  const rows = 3, h = 512 / rows, w = 256;
  for (let j = 0; j < rows; j++) for (let i = -1; i < 3; i++) {
    const X = i * w + (j % 2 ? w / 2 : 0), v = 228 + rnd() * 14;
    x.fillStyle = `rgb(${v},${v - 8},${v - 20})`; x.fillRect(X + 2, j * h + 2, w - 4, h - 4);
  }
}), { roughness: 0.6 });
/** The speckled dark-green mosaic of the small house on the side street. 256 px = 0.5 m. */
const speckleM = () => texMat('speckle', () => textTex(256, 256, (x) => {
  seed = 13; x.fillStyle = '#6f817a'; x.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2600; k++) { const v = rnd(); x.fillStyle = v < 0.3 ? '#34443e' : v < 0.55 ? '#8d9f97' : v < 0.8 ? '#c3cec8' : '#55665f'; x.fillRect(rnd() * 256, rnd() * 256, 3, 3); }
}), { roughness: 0.4 });

// pictures behind glass
const pic = (t: THREE.Texture, glow = 0.12) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow });
let clearG: THREE.Material | null = null;
const clearGlass = () => clearG ??= new THREE.MeshStandardMaterial({ color: '#c4d0d4', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.3, depthWrite: false });
/** A dim shop interior: walls, shelves with goods, a counter. */
const interiorTex = (k: number, tone: [number, number, number] = [150, 144, 136]) => textTex(512, 256, (x) => {
  seed = 31 + k;
  const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, `rgb(${tone[0] * 0.55},${tone[1] * 0.55},${tone[2] * 0.55})`); g.addColorStop(0.5, `rgb(${tone[0]},${tone[1]},${tone[2]})`); g.addColorStop(1, `rgb(${tone[0] * 0.55},${tone[1] * 0.55},${tone[2] * 0.55})`);
  x.fillStyle = g; x.fillRect(0, 0, 512, 256); x.fillStyle = 'rgba(40,36,32,0.6)'; x.fillRect(0, 210, 512, 46);
  for (let i = 0; i < 3; i++) for (let q = 0; q < 14; q++) { const v = 70 + rnd() * 120; x.fillStyle = `rgb(${v},${v - 10},${v - 20})`; x.fillRect(20 + q * 34, 50 + i * 50, 22, 24); }
  for (let q = 0; q < 6; q++) { x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(rnd() * 480, 0, 30 + rnd() * 30, 256); }
});
/** moviSan's window: electronics on glass shelves, the orange "SERVIÇO TÉCNICO" band across the bottom. */
const moviWindowTex = () => textTex(1024, 512, (x) => {
  seed = 41;
  const bg = x.createLinearGradient(0, 0, 0, 330); bg.addColorStop(0, '#3a3a3d'); bg.addColorStop(1, '#232325'); x.fillStyle = bg; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = 'rgba(200,200,205,0.25)'; x.font = '700 34px Arial'; x.fillText('SONY', 60, 40); x.fillText('PHILIPS', 560, 40);
  for (let i = 0; i < 3; i++) {
    const y = 125 + i * 100; x.fillStyle = 'rgba(190,200,205,0.55)'; x.fillRect(0, y, 1024, 3);
    for (let X = 6; X < 1010;) {
      const w = 14 + rnd() * 34, h = 16 + rnd() * 46, k = rnd();
      x.fillStyle = k < 0.25 ? '#e9e6e1' : k < 0.4 ? '#cf6b86' : k < 0.55 ? '#3567a8' : k < 0.7 ? '#121214' : k < 0.8 ? '#8fc4de' : k < 0.9 ? '#d7d4cf' : '#b04b3b';
      x.fillRect(X, y - h, w, h); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(X, y - h, w, 3);
      X += w + 2 + rnd() * 10;
    }
  }
  x.strokeStyle = '#8f9aa0'; x.lineWidth = 3; x.beginPath(); x.moveTo(512, 0); x.lineTo(512, 330); x.stroke();
  x.fillStyle = '#f29a2e'; x.fillRect(0, 330, 1024, 182);
  x.fillStyle = '#1d1d1d'; x.textAlign = 'center'; x.font = '700 50px "Bahnschrift", Arial, sans-serif'; x.fillText('SERVIÇO TÉCNICO', 512, 385);
  x.font = '600 30px "Bahnschrift", Arial, sans-serif'; x.fillText('- Venda e Reparação de', 512, 425); x.fillText('Telemóveis e Computadores', 512, 458); x.fillText('- Acessórios', 512, 490);
});
/** The poster on moviSan's side door: orange, a phone being repaired, laptops at the foot. */
const moviPosterTex = () => textTex(256, 640, (x) => {
  x.fillStyle = '#f08a2c'; x.fillRect(0, 0, 256, 640);
  x.fillStyle = '#fff'; x.font = '700 30px "Bahnschrift", Arial'; x.textAlign = 'center'; x.fillText('moviSan', 128, 70);
  x.fillStyle = '#2a2a2a'; x.save(); x.translate(128, 190); x.rotate(-0.35); x.fillRect(-90, -45, 180, 90); x.fillStyle = '#8a8f92'; x.fillRect(-80, -38, 160, 76); x.restore();
  x.fillStyle = '#3a2a1c'; x.font = '600 15px Arial'; x.textAlign = 'left'; for (let i = 0; i < 6; i++) x.fillText('✓ ' + ['O MELHOR PREÇO', 'O SERVIÇO MAIS RÁPIDO', 'PEÇAS DE ALTA QUALIDADE', 'ORÇAMENTOS SEM', 'COMPROMISSO', 'SATISFAÇÃO GARANTIDA'][i], 22, 320 + i * 30);
  x.fillStyle = '#1e2c4a'; x.fillRect(30, 520, 120, 80); x.fillRect(150, 540, 80, 60);
});
/** Germano de Sousa's window graphics: a dark-red header and footer, the logo ring, text lines, a photo. */
const germanoTex = (title: string, sub: string, k: number) => textTex(1024, 512, (x) => {
  seed = 50 + k; x.fillStyle = '#eceae6'; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = '#7d1d28'; x.fillRect(0, 0, 1024, 92); x.fillRect(0, 452, 1024, 60);
  x.strokeStyle = '#f2e9e6'; x.lineWidth = 6; x.beginPath(); x.arc(70, 46, 30, 0, 7); x.stroke();
  x.fillStyle = '#f6efec'; x.font = '600 44px "Sitka Text", Georgia, serif'; x.textAlign = 'left'; x.fillText(title, 120, 52);
  x.font = '400 22px Georgia, serif'; x.fillText(sub, 122, 80);
  x.fillStyle = '#7d1d28'; x.font = '600 20px Arial'; for (let i = 0; i < 8; i++) x.fillText('•  ' + ['Principais Acordos e Convenções', 'Atendimento Prioritário', 'Resultados de Urgência', 'Resultados também por E-mail', 'Colheitas no Domicílio', 'Genética Clínica e Laboratorial', 'Anatomia Patológica e Histológica', 'Todas as Análises Clínicas'][(i + k) % 8], 40, 140 + i * 38);
  x.fillStyle = '#d8c7bb'; x.beginPath(); x.ellipse(760, 280, 110, 150, 0, 0, 7); x.fill();
  x.fillStyle = '#3c2a24'; x.beginPath(); x.ellipse(760, 190, 50, 60, 0, 0, 7); x.fill();
  x.fillStyle = '#f4f4f4'; x.textAlign = 'center'; x.font = '700 24px Arial'; x.fillText('O LABORATÓRIO DE PORTUGAL', 512, 490);
});
/** Papoila's painted shutter: flamingos crossing a red-orange sky over reeds and poppies. */
const muralTex = () => textTex(1024, 384, (x) => {
  seed = 61;
  const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, '#5a6fa0'); g.addColorStop(0.3, '#c9705a'); g.addColorStop(0.65, '#e58466'); g.addColorStop(1, '#a3524a');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 384);
  for (let k = 0; k < 30; k++) {                    // birds
    const bx = rnd() * 1024, by = 30 + rnd() * 170, s = 10 + rnd() * 14;
    x.fillStyle = '#3b2622'; x.beginPath(); x.moveTo(bx - s * 2, by - s * 0.4); x.lineTo(bx, by); x.lineTo(bx + s * 2, by - s * 0.5); x.lineTo(bx, by + s * 0.35); x.closePath(); x.fill();
    x.strokeStyle = '#e8a08c'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + s * 1.6, by + s * 0.2); x.stroke();
  }
  for (let k = 0; k < 120; k++) { const rx = rnd() * 1024; x.strokeStyle = `rgba(40,30,25,${0.5 + rnd() * 0.4})`; x.lineWidth = 2; x.beginPath(); x.moveTo(rx, 384); x.lineTo(rx + (rnd() - 0.5) * 30, 230 + rnd() * 90); x.stroke(); }
  for (let k = 0; k < 26; k++) { x.fillStyle = '#d4232b'; x.beginPath(); x.arc(rnd() * 1024, 300 + rnd() * 80, 8 + rnd() * 8, 0, 7); x.fill(); }
  x.fillStyle = '#f7f1ea'; x.textAlign = 'right'; x.font = 'italic 400 26px Georgia, serif'; x.fillText('Restaurante', 1000, 250); x.font = '700 44px Georgia, serif'; x.fillText('A PAPOILA', 1000, 296);
});
/** A fold-out awning's valance with printed text (moviSan: logo + name in orange; Papoila: dark blue caps). */
const valanceTex = (text: string, col: string, px: number, logo: boolean, torn = false) => textTex(2048, 160, (x) => {
  x.fillStyle = '#f1efe9'; x.fillRect(0, 0, 2048, 160);
  for (let i = 0; i < 2048; i += 8) { x.fillStyle = 'rgba(0,0,0,0.03)'; x.fillRect(i, 0, 4, 160); }
  x.fillStyle = col; x.font = `600 ${px}px "Bahnschrift", Arial, sans-serif`; x.textAlign = 'left'; x.textBaseline = 'middle';
  const tw = x.measureText(text).width, x0 = 1024 - (tw + (logo ? 150 : 0)) / 2;
  if (logo) { x.strokeStyle = col; x.lineWidth = 12; x.strokeRect(x0 + 20, 30, 60, 100); x.beginPath(); x.ellipse(x0 + 50, 80, 70, 26, -0.3, 0, 7); x.stroke(); }
  x.fillText(text, x0 + (logo ? 150 : 0), 84);
  if (torn) { x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 9; k++) { const tx = 200 + k * 210 + (k * 37) % 60; x.beginPath(); x.moveTo(tx, 160); x.lineTo(tx + 30, 90 + (k % 3) * 20); x.lineTo(tx + 60, 160); x.fill(); } }
});

// ---------------------------------------------------------------- shared building helpers
type Hole = [number, number, number, number];   // s0, s1, y0, y1 (absolute y)
/** A wall skin from o=-T to 0 over [s0,s1]x[y0,y1] with rectangular holes cut out of it. */
function skin(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, y0: number, y1: number, holes: Hole[], o0 = -T, o1 = 0) {
  const xs = [...new Set([s0, s1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((v) => v >= s0 && v <= s1).sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1], mid = (a + b) / 2;
    const cut = holes.filter((h) => h[0] <= mid && h[1] >= mid).map((h) => [Math.max(y0, h[2]), Math.min(y1, h[3])]).filter(([p, q]) => q > p).sort((p, q) => p[0] - q[0]);
    let y = y0;
    for (const [p, q] of cut) { if (p > y + 0.001) cb.box(m, F, a, b, o0, o1, y, p); y = Math.max(y, q); }
    if (y1 > y + 0.001) cb.box(m, F, a, b, o0, o1, y, y1);
  }
}
/** Line a hole's reveal (jambs, head, sill) with a surround material that also stands `proud` of the face. */
function lining(cb: CB, m: THREE.Material, F: Fr, h: Hole, w: number, proud: number, sill = true) {
  const [s0, s1, y0, y1] = h;
  cb.box(m, F, s0 - w, s0, -T, proud, y0 - (sill ? 0 : w), y1 + w);
  cb.box(m, F, s1, s1 + w, -T, proud, y0 - (sill ? 0 : w), y1 + w);
  cb.box(m, F, s0 - w, s1 + w, -T, proud, y1, y1 + w);
  if (sill) cb.box(m, F, s0 - w - 0.03, s1 + w + 0.03, -T, proud + 0.04, y0 - 0.06, y0);
  else cb.box(m, F, s0 - w, s1 + w, -T, proud, y0 - w, y0);
}
/** A window set back in its hole: dark back, frame + glass on a sub-frame `back` behind the face. */
function winIn(cb: CB, F: Fr, h: Hole, frame: THREE.Material, glass: THREE.Material, cols = 2, rows = 1, back = 0.08, blind: THREE.Material | null = null, blindFrac = 0, ft = 0.06) {
  const [s0, s1, y0, y1] = h;
  cb.box(paintMat('#1c1d1f', 0.9, 0), F, s0, s1, -T, -T + 0.01, y0, y1);
  cb.win(F.sub(0, -back), (s0 + s1) / 2, y0, s1 - s0, y1 - y0, { frame, glass, cols, rows, ft, blind: blind ?? undefined, blindFrac });
}
/** A shop window: picture behind clear glass, a thin frame, set `back` into the hole. */
function shopIn(cb: CB, F: Fr, h: Hole, picM: THREE.Material, frame: THREE.Material, back = 0.1, mullions: number[] = [], pd = T) {
  const [s0, s1, y0, y1] = h, ft = 0.05;
  cb.plane(picM, F.sub(0, -pd + 0.012), (s0 + s1) / 2, 0, (y0 + y1) / 2, s1 - s0, y1 - y0);
  cb.plane(clearGlass(), F.sub(0, -back), (s0 + s1) / 2, 0, (y0 + y1) / 2, s1 - s0, y1 - y0, { transparent: true });
  const o0 = -back - 0.03, o1 = -back + 0.02;
  cb.box(frame, F, s0, s0 + ft, o0, o1, y0, y1); cb.box(frame, F, s1 - ft, s1, o0, o1, y0, y1);
  cb.box(frame, F, s0, s1, o0, o1, y0, y0 + ft); cb.box(frame, F, s0, s1, o0, o1, y1 - ft, y1);
  for (const m of mullions) cb.box(frame, F, m - ft / 2, m + ft / 2, o0, o1, y0, y1);
}
/** Railing bars along a polyline of frame points (s, o): rails, posts every ~0.5 m and diagonal crosses. */
function bars(cb: CB, iron: THREE.Material, F: Fr, pts: [number, number][], y: number, h: number) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [sa, oa] = pts[i], [sb, ob] = pts[i + 1];
    const L = Math.hypot(sb - sa, ob - oa); if (L < 0.05) continue;
    const ux = (sb - sa) / L, uo = (ob - oa) / L;
    // local frame running along this side
    const [x0, z0] = F.W(sa, oa), [x1, z1] = F.W(sb, ob);
    const Fs = Fr.on([x0, z0], [x1, z1]);
    void ux; void uo;
    cb.box(iron, Fs, 0, L, -0.02, 0.02, y + h - 0.04, y + h);           // handrail
    cb.box(iron, Fs, 0, L, -0.012, 0.012, y + 0.05, y + 0.08);           // bottom rail
    const n = Math.max(1, Math.round(L / 0.5)), st = L / n;
    for (let k = 0; k <= n; k++) cb.box(iron, Fs, k * st - 0.014, k * st + 0.014, -0.014, 0.014, y, y + h);
    // the X in each panel (two thin bars tilted in the side's plane)
    const hh = h - 0.12, len = Math.hypot(st, hh), ang = Math.atan2(hh, st);
    for (let k = 0; k < n; k++) for (const sg of [1, -1]) {
      const g = new THREE.BoxGeometry(len, 0.012, 0.012); g.rotateZ(sg * ang);
      cb.geo(iron, g, Fs, k * st + st / 2, 0, y + 0.06 + hh / 2);
    }
  }
}

// ---------------------------------------------------------------- 74
function build74(cb: CB, ring: P[]) {
  const { F, L } = front(A, B, ring);           // south front, s from the 76 party wall east to the corner
  const { F: E, L: LE } = front(B, C, ring);    // east front, s from the corner north to Papoila
  const g = Math.min(cb.ground(F.W(0.5, 0.5)), cb.ground(F.W(L / 2, 0.5)), cb.ground(F.W(L - 0.3, 0.5)), cb.ground(E.W(LE / 2, 0.5)), cb.ground(E.W(LE - 0.3, 0.5)));
  const gE = Math.min(cb.ground(E.W(0.3, 0.5)), cb.ground(E.W(LE - 0.3, 0.5)));
  const PL = 0.72, SC0 = 3.95, SC1 = 4.08, COR = 7.55, EAVE = 7.8, RIDGE = 9.9;

  const yellow = plasterMat('#f6da88'), marble = paintMat('#e8e1d4', 0.5, 0.02), mosaic = mosaicM();
  cb.b.setUV(mosaic, 0.6);
  const white = paintMat('#f1eee6', 0.7, 0), green = paintMat('#2f6a4c', 0.5, 0.15), iron = paintMat('#2c5a45', 0.5, 0.45);
  const glass = glassMat('#2b3a40'), tiles = greenTileM(); cb.b.setUV(tiles, 0.6);

  // ---- the mass (set back by the skin on both street fronts), the hip roof
  const inner = insetOn(ring, [[A, B], [B, C]], T);
  cb.mass(yellow, inner, g - 0.5, g + EAVE - 0.02);
  hipQuad(cb, tileMat('#b07a5c'), ring, g + EAVE - 0.02, g + RIDGE, 0.32);

  // ---- south front
  const sH: Hole[] = [
    [0.67, 1.68, g + 0.78, g + 2.62],     // beauty-shop window
    [8.61, 10.76, g + 0.86, g + 2.72],    // moviSan window
  ];
  const doorsS: Hole[] = [[3.28, 4.23, g, g + 2.62], [5.6, 6.62, g, g + 2.64]];
  const upS: Hole[] = [[1.32, 1.84, g + 4.95, g + 6.25], [9.4, 10.35, g + 5.6, g + 6.95]];
  const bay: Hole = [3.75, 6.55, g + SC1 + 0.2, g + 6.75];
  skin(cb, marble, F, 0, L, g - 0.4, g + PL, [...sH, ...doorsS]);
  skin(cb, mosaic, F, 0, L, g + PL, g + SC0, [...sH, ...doorsS]);
  cb.box(white, F, -0.0, L + T, -T, 0.05, g + SC0, g + SC1);                   // string course (wraps the corner)
  skin(cb, yellow, F, 0, L, g + SC1, g + COR, [...upS, bay]);
  cornice(cb, white, F, 0, L + T, g + COR);
  // marble plinth slabs and surrounds
  for (const h of sH) { lining(cb, marble, F, h, 0.13, 0.03, false); cb.box(marble, F, h[0] - 0.13, h[1] + 0.13, -T, 0.05, g - 0.1, h[2] - 0.13); }
  for (let y = 0.2; y < 0.8; y += 0.22) cb.box(paintMat('#cfc7b8', 0.6, 0), F, 8.48, 10.89, 0.05, 0.055, g + y, g + y + 0.012);   // grooves under the window
  shopIn(cb, F, sH[0], pic(interiorTex(1, [170, 166, 160])), white, 0.09);
  shopIn(cb, F, sH[1], pic(moviWindowTex(), 0.18), paintMat('#cfd1cf', 0.3, 0.6), 0.09, [9.68]);
  // the white glazed double door (beauty shop) and moviSan's poster door, in marble surrounds
  {
    const [a, b, y0, y1] = doorsS[0];
    lining(cb, marble, F, doorsS[0], 0.11, 0.03, false);
    cb.box(paintMat('#1c1d1f', 0.9, 0), F, a, b, -T, -T + 0.01, y0, y1);
    const m = (a + b) / 2, wf = paintMat('#f4f4f2', 0.45, 0.1);
    cb.plane(pic(interiorTex(2, [200, 196, 188])), F.sub(0, -T + 0.012), m, 0, (y0 + y1) / 2, b - a, y1 - y0);
    for (const [l0, l1] of [[a, m], [m, b]]) {
      cb.box(wf, F, l0, l0 + 0.07, -0.09, -0.05, y0, y1); cb.box(wf, F, l1 - 0.07, l1, -0.09, -0.05, y0, y1);
      cb.box(wf, F, l0, l1, -0.09, -0.05, y1 - 0.07, y1); cb.box(wf, F, l0, l1, -0.09, -0.05, y0, y0 + 0.12);
      cb.box(wf, F, l0, l1, -0.09, -0.05, y0 + 1.55, y0 + 1.6);
      cb.plane(clearGlass(), F.sub(0, -0.07), (l0 + l1) / 2, 0, (y0 + y1) / 2, l1 - l0 - 0.14, y1 - y0 - 0.2, { transparent: true });
    }
    cb.box(marble, F, a - 0.15, b + 0.15, 0, 0.22, g - 0.1, g + 0.05);
  }
  {
    const [a, b, y0, y1] = doorsS[1];
    lining(cb, marble, F, doorsS[1], 0.12, 0.03, false);
    cb.plane(pic(moviPosterTex(), 0.16), F.sub(0, -0.1), (a + b) / 2, 0, (y0 + y1) / 2, b - a, y1 - y0);
    const al = paintMat('#c9cbca', 0.3, 0.6);
    cb.box(al, F, a, a + 0.05, -0.12, -0.08, y0, y1); cb.box(al, F, b - 0.05, b, -0.12, -0.08, y0, y1); cb.box(al, F, a, b, -0.12, -0.08, y1 - 0.05, y1);
    cb.cyl(paintMat('#d9d9d6', 0.5, 0.2), F, b + 0.22, 0.05, 0.035, 0.035, g, g + SC0, 8);   // downpipe beside it
  }
  // upstairs: small window, the recessed balcony bay, the window near the corner
  for (const h of upS) { lining(cb, white, F, h, 0.08, 0.02); winIn(cb, F, h, green, glass, 2, 1, 0.09); }
  {
    const [a, b, y0, y1] = bay;
    lining(cb, yellow, F, bay, 0.14, 0.04, false);
    cb.box(paintMat('#1c1d1f', 0.9, 0), F, a, b, -T, -T + 0.01, y0, y1);
    const dl = 4.5, dr = 5.75;                                    // the two doors either side of the tiled panel
    cb.box(tiles, F, dl, dr, -T, -T + 0.04, y0, y1);
    for (const [l0, l1] of [[a, dl], [dr, b]] as [number, number][]) cb.win(F.sub(0, -T + 0.02), (l0 + l1) / 2, y0, l1 - l0, y1 - y0, { frame: green, glass, cols: 1, rows: 2, ft: 0.06 });
  }
  balcony74(cb, F, 3.45, 6.8, 0.72, g + SC1, white, iron, [3.85, 6.4]);
  // the chevron relief under the cornice at the west end
  {
    const rel = paintMat('#f4f1ea', 0.7, 0);
    for (let k = 0; k < 4; k++) { const gg = new THREE.BoxGeometry(0.05, 0.38, 0.03); gg.rotateZ(k % 2 ? 0.45 : -0.45); cb.geo(rel, gg, F, 0.55 + k * 0.16, 0.015, g + COR - 0.42); }
  }

  // awnings: two little fold-out ones (beauty shop), and moviSan's two cassettes with their torn valances
  foldAwning(cb, F, 0.4, 1.95, g + 3.3, 0.55, 0.75);
  foldAwning(cb, F, 3.0, 4.5, g + 3.3, 0.55, 0.75);
  cassette(cb, F, 5.1, 8.1, g + 3.78, valanceTex('moviSan', '#e8603a', 104, true, false));
  cassette(cb, F, 8.2, 11.6, g + 3.82, valanceTex('moviSan', '#e8603a', 118, true, true));

  // ---- east front
  const doorE: Hole = [0.5, 1.38, gE, gE + 2.58];
  skin(cb, marble, E, 0, LE, gE - 0.4, gE + PL, [doorE]);
  skin(cb, mosaic, E, 0, LE, gE + PL, g + SC0, [doorE]);
  cb.box(white, E, -T, LE, -T, 0.05, g + SC0, g + SC1);
  const upE: Hole[] = [[0.55, 1.3, g + SC1 + 0.17, g + 6.6], [2.35, 3.55, g + 5.85, g + 7.15], [4.88, 5.74, g + SC1 + 0.17, g + 6.6]];
  skin(cb, yellow, E, 0, LE, g + SC1, g + COR, upE);
  cornice(cb, white, E, -T - 0.16, LE, g + COR);
  // the shop door by the corner (dark glass in a marble surround)
  lining(cb, marble, E, doorE, 0.12, 0.03, false);
  shopIn(cb, E, doorE, pic(interiorTex(3, [120, 116, 110])), paintMat('#3a3c3d', 0.4, 0.5), 0.1);
  // the green glazed double door with its iron lattice
  {
    const s = 5.22, w = 1.16, h = 2.5;
    door(cb, E, s, gE, w, h, { kind: 'double-glazed', leaf: '#2e6b4d', surround: marble, sw: 0.15, depth: 0.14, threshold: marble });
    const lat = textTex(128, 256, (x) => { x.clearRect(0, 0, 128, 256); x.strokeStyle = '#24543c'; x.lineWidth = 7; for (let k = -2; k < 6; k++) { x.beginPath(); x.moveTo(0, k * 64); x.lineTo(128, k * 64 + 128); x.stroke(); x.beginPath(); x.moveTo(128, k * 64); x.lineTo(0, k * 64 + 128); x.stroke(); } x.fillStyle = '#24543c'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(64, 32 + k * 64, 9, 0, 7); x.fill(); } });
    const latM = new THREE.MeshStandardMaterial({ map: lat, transparent: true, alphaTest: 0.4, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
    for (const c of [s - w / 4, s + w / 4]) cb.plane(latM, E.sub(0, 0.035), c, 0, gE + 0.5 + (h - 0.57) / 2, w / 2 - 0.16, h - 0.6);
  }
  // upstairs: two french doors on balconies, the high window in its green-tiled panel
  skin(cb, tiles, E, 1.62, 4.42, g + 5.65, g + COR - 0.02, [upE[1]], -T + 0.02, 0.012);
  for (const h of upE) { lining(cb, white, E, h, 0.08, 0.02, h[2] > g + 5); winIn(cb, E, h, green, glass, 2, h[2] > g + 5 ? 1 : 2, 0.09); }
  balcony74(cb, E, 0.32, 1.52, 0.6, g + SC1, white, iron, [0.92]);
  balcony74(cb, E, 4.62, 6.02, 0.62, g + SC1, white, iron, [5.32]);
  // AC units, the moviSan box sign
  const acM = paintMat('#ecedeb', 0.5, 0.1), fan = paintMat('#3d4042', 0.6, 0.3);
  for (const y of [g + 3.75, g + 4.7]) { cb.box(acM, E, 3.72, 4.55, 0, 0.3, y, y + 0.58); cb.cyl(fan, E, 4.02, 0.305, 0.2, 0.2, y + 0.1, y + 0.48, 14); }
  cb.box(paintMat('#e9e8e4', 0.5, 0.1), E, 0.2, 4.45, 0, 0.12, g + 2.96, g + 3.54);
  cb.plane(textTex(1024, 140, (x) => {
    x.fillStyle = '#ea7a5e'; x.fillRect(0, 0, 1024, 140); x.strokeStyle = '#f6efe9'; x.lineWidth = 6; x.strokeRect(6, 6, 1012, 128);
    x.strokeStyle = '#f8f2ec'; x.lineWidth = 9; x.strokeRect(110, 22, 50, 92); x.beginPath(); x.ellipse(135, 68, 62, 24, -0.3, 0, 7); x.stroke();
    x.fillStyle = '#f8f2ec'; x.font = '500 96px "Bahnschrift", Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('moviSan', 240, 74);
  }), E, 2.32, 0.122, g + 3.25, 4.2, 0.54);
}

/** A white moulded cornice band along a front at height y (proud of the skin). */
function cornice(cb: CB, m: THREE.Material, F: Fr, s0: number, s1: number, y: number) {
  cb.box(m, F, s0, s1, -T, 0.06, y, y + 0.1);
  cb.box(m, F, s0, s1, -T, 0.16, y + 0.1, y + 0.18);
  cb.box(m, F, s0, s1, -T, 0.26, y + 0.18, y + 0.26);
}
/** 74's balconies: a moulded slab on scroll corbels, the green iron railing with its X panels and finials. */
function balcony74(cb: CB, F: Fr, s0: number, s1: number, d: number, y: number, slab: THREE.Material, iron: THREE.Material, corbels: number[]) {
  cb.box(slab, F, s0, s1, 0, d, y + 0.1, y + 0.2);
  cb.box(slab, F, s0 - 0.03, s1 + 0.03, 0, d + 0.03, y + 0.04, y + 0.1);
  cb.box(slab, F, s0 + 0.03, s1 - 0.03, 0, d - 0.03, y, y + 0.04);
  cb.solid(F, s0, s1, 0, d, y, y + 1.15);
  for (const c of corbels) {
    cb.box(slab, F, c - 0.1, c + 0.1, 0, d * 0.6, y - 0.16, y);
    cb.box(slab, F, c - 0.08, c + 0.08, 0, d * 0.4, y - 0.36, y - 0.16);
    cb.box(slab, F, c - 0.06, c + 0.06, 0, d * 0.22, y - 0.56, y - 0.36);
    cb.cyl(slab, F, c, d * 0.4, 0.07, 0.07, y - 0.46, y - 0.3, 8);
  }
  bars(cb, iron, F, [[s0 + 0.04, 0.02], [s0 + 0.04, d - 0.04], [s1 - 0.04, d - 0.04], [s1 - 0.04, 0.02]], y + 0.2, 0.95);
  for (const s of [s0 + 0.04, s1 - 0.04]) { cb.cyl(iron, F, s, d - 0.04, 0.02, 0.012, y + 1.15, y + 1.27, 6); cb.cyl(iron, F, s, d - 0.04, 0.045, 0.02, y + 1.27, y + 1.37, 6); }
}
/** A small fold-out awning: wall bar, cloth sloping down to the front bar, short valance, two arms. */
function foldAwning(cb: CB, F: Fr, s0: number, s1: number, y: number, drop: number, out: number) {
  const cloth = new THREE.MeshStandardMaterial({ color: '#efeee9', roughness: 0.9, side: THREE.DoubleSide });
  cb.box(paintMat('#e9e9e5', 0.5, 0.2), F, s0, s1, 0, 0.08, y - 0.06, y + 0.04);
  const p = (s: number, o: number, yy: number) => { const [x, z] = F.W(s, o); return [x, yy, z]; };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...p(s0, 0.08, y), ...p(s1, 0.08, y), ...p(s1, out, y - drop), ...p(s0, out, y - drop)], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals(); cb.b.add(cloth, geo);
  cb.box(paintMat('#e6e6e2', 0.4, 0.3), F, s0, s1, out - 0.02, out + 0.02, y - drop - 0.03, y - drop + 0.02);
  cb.box(cloth, F, s0, s1, out + 0.02, out + 0.025, y - drop - 0.18, y - drop);
  for (const s of [s0 + 0.08, s1 - 0.08]) { const L = Math.hypot(out, drop), gg = new THREE.BoxGeometry(0.025, 0.025, L); gg.rotateX(Math.atan2(drop, out)); cb.geo(paintMat('#dcdcd8', 0.4, 0.4), gg, F, s, out / 2, y - drop / 2 - 0.03); }
}
/** A retracted awning: the cassette box on the wall with its printed valance hanging off the front. */
function cassette(cb: CB, F: Fr, s0: number, s1: number, y: number, tex: THREE.Texture) {
  cb.box(paintMat('#eeeeea', 0.45, 0.25), F, s0, s1, 0, 0.26, y - 0.14, y + 0.06);
  cb.box(paintMat('#d7d7d3', 0.45, 0.25), F, s0, s1, 0.24, 0.29, y - 0.17, y - 0.1);
  const vm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  cb.plane(vm, F, (s0 + s1) / 2, 0.3, y - 0.34, s1 - s0, 0.4);
}
/** A low hip roof over a 4-point outline (sw, se, ne, nw), ridge parallel to sw->se, eaves pushed out by `over`. */
function hipQuad(cb: CB, m: THREE.Material, ring4: P[], yE: number, yR: number, over: number) {
  const [a, b, c, d] = inset(ccw(ring4), [-over, -over, -over, -over]).map((p) => p) as P[];
  // order so that a->b is the longest edge
  const pts = [a, b, c, d]; let k = 0, best = 0;
  for (let i = 0; i < 4; i++) { const p = pts[i], q = pts[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; k = i; } }
  const [p0, p1, p2, p3] = [pts[k], pts[(k + 1) % 4], pts[(k + 2) % 4], pts[(k + 3) % 4]];
  const mW: P = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2], mE: P = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  const len = Math.hypot(mE[0] - mW[0], mE[1] - mW[1]), ux = (mE[0] - mW[0]) / len, uz = (mE[1] - mW[1]) / len;
  const hw = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) / 2, he = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2;
  const r0: P = [mW[0] + ux * hw, mW[1] + uz * hw], r1: P = [mE[0] - ux * he, mE[1] - uz * he];
  const v = (p: P, y: number) => [p[0], y, p[1]];
  const tris: number[][] = [[...v(p0, yE), ...v(p1, yE), ...v(r1, yR)], [...v(p0, yE), ...v(r1, yR), ...v(r0, yR)], [...v(p2, yE), ...v(p3, yE), ...v(r0, yR)], [...v(p2, yE), ...v(r0, yR), ...v(r1, yR)], [...v(p1, yE), ...v(p2, yE), ...v(r1, yR)], [...v(p3, yE), ...v(p0, yE), ...v(r0, yR)]];
  const pos: number[] = [];
  for (const t of tris) {   // wind every face upward
    const e1 = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], e2 = [t[6] - t[0], t[7] - t[1], t[8] - t[2]];
    const ny = e1[2] * e2[0] - e1[0] * e2[2];
    pos.push(...(ny >= 0 ? t : [...t.slice(0, 3), ...t.slice(6, 9), ...t.slice(3, 6)]));
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  cb.b.add(m, geo);
  // the soffit under the overhang
  const ring = ccw(ring4), soff = paintMat('#efece4', 0.8, 0);
  for (let i = 0; i < 4; i++) { const p = ring[i], q = ring[(i + 1) % 4]; const Fq = Fr.on(p, q), L = Math.hypot(q[0] - p[0], q[1] - p[1]); cb.box(soff, Fq, -over, L + over, -over, 0.02, yE - 0.03, yE); }
}

// ---------------------------------------------------------------- Papoila
function buildPapoila(cb: CB, ring: P[]) {
  const { F, L } = front(C2, N1, ring);           // Eça de Queirós front, s from the 74 junction north
  const g = Math.min(cb.ground(F.W(0.3, 0.5)), cb.ground(F.W(L - 0.3, 0.5)));
  const STONE = 3.1, BAND = 3.42, FL = [3.65, 6.4, 9.15], TOP = 12.3;
  const cream = plasterMat('#f3e6b2'), blue = paintMat('#3f86d6', 0.7, 0), stone = beigeStoneM(), white = paintMat('#f5f5f2', 0.6, 0.05);
  cb.b.setUV(stone, 1.9);
  const shutter = paintMat('#b3b6b8', 0.6, 0.2), frame = paintMat('#f2f2f0', 0.45, 0.1), glass = glassMat('#33424a');
  const balGlass = new THREE.MeshStandardMaterial({ color: '#93bad8', transparent: true, opacity: 0.88, roughness: 0.15, metalness: 0.2 });

  const DEEP = 1.0;   // the ground floor's openings are real: the recess and the restaurant go 1 m in
  cb.mass(stone, insetOn(ring, [[C2, N1]], DEEP), g - 0.5, g + BAND);
  cb.mass(cream, insetOn(ring, [[C2, N1]], T), g + BAND, g + TOP);
  cb.mass(paintMat('#bdb6aa', 0.95, 0), inset(ccw(ring), ring.map(() => 0.25)), g + TOP - 0.02, g + TOP + 0.005, false);
  cb.mass(white, ccw([[-309.6, 37.4], [-306.4, 36.6], [-305.6, 39.8], [-308.8, 40.6]]), g + TOP - 0.1, g + 14.7);   // stair housing (LiDAR)
  // parapet coping along the front and the 74 side
  cb.box(white, F, -0.6, L, -T, 0.06, g + TOP - 0.12, g + TOP + 0.05);

  // ---- ground floor: stone, the recessed stair door, meter boxes, the restaurant front
  const rec: Hole = [1.17, 2.34, g, g + 2.4], shop: Hole = [4.5, 9.3, g, g + 2.78];
  skin(cb, stone, F, 0, L, g - 0.3, g + STONE, [rec, shop], -DEEP, 0);
  cb.box(stone, F, 0, L, -DEEP, -T, g + STONE, g + BAND);
  cb.box(blue, F, -0.6, L, -T, 0.03, g + STONE, g + BAND);                 // the blue band (wraps into the step to 74)
  // the 0.6 m return beside 74 (its side wall up to Papoila's roof, blue like the strip)
  {
    const Fr2 = Fr.on(C, C2);
    cb.box(blue, Fr2, 0, 0.6, -0.3, 0, g + STONE, g + 7.75);
    cb.box(stone, Fr2, 0, 0.6, -0.3, 0, g - 0.3, g + STONE);
  }
  // recess: stone-lined, white door at the back, a louvred cabinet, the low white gate at the front
  {
    const [a, b, y0, y1] = rec, Dp = 0.8;
    cb.box(stone, F, a, b, -T - Dp, -T - Dp + 0.02, y0, y1);
    cb.box(stone, F, a - 0.02, a, -T - Dp, 0, y0, y1); cb.box(stone, F, b, b + 0.02, -T - Dp, 0, y0, y1);
    cb.box(stone, F, a, b, -T - Dp, 0, y1, y1 + 0.04);
    cb.box(paintMat('#d8d1c4', 0.8, 0), F, a, b, -T - Dp, 0, y0 - 0.1, y0 + 0.03);
    const Fb = F.sub(0, -T - Dp + 0.02);
    door(cb, Fb, a + 0.75, y0 + 0.03, 0.62, 2.05, { kind: 'glazed', leaf: '#f3f3f1', surround: white, sw: 0.06, depth: 0.05, threshold: null });
    cb.box(white, Fb, a + 0.06, a + 0.38, 0, 0.32, y0, y0 + 1.7);
    for (let yy = 0.12; yy < 1.6; yy += 0.08) cb.box(paintMat('#dcdcd8', 0.6, 0), Fb, a + 0.08, a + 0.36, 0.32, 0.335, y0 + yy, y0 + yy + 0.02);
    cb.box(white, F, a + 0.03, b - 0.03, -0.1, -0.06, y0 + 0.02, y0 + 0.06); cb.box(white, F, a + 0.03, b - 0.03, -0.1, -0.06, y0 + 0.92, y0 + 1.0);
    for (let s = a + 0.08; s < b - 0.05; s += 0.11) cb.box(white, F, s, s + 0.035, -0.1, -0.06, y0 + 0.06, y0 + 0.92);
  }
  const box = paintMat('#f2f2ef', 0.5, 0.05);
  for (const [s0, s1, y0, y1] of [[2.62, 3.02, 1.45, 1.95], [2.62, 3.02, 0.95, 1.3], [2.9, 3.35, 0.35, 0.75], [3.35, 3.65, 0.25, 0.6]]) cb.box(box, F, s0, s1, 0, 0.08, g + y0, g + y1);
  cb.cyl(paintMat('#c85e3e', 0.6, 0), F, 3.95, 0.02, 0.17, 0.17, g + 0.55, g + 0.57, 14);   // the round gas box lid
  // restaurant: dark frames, the painted mural panel on the lower part, interior seen above it, the awning
  {
    const [a, b, y0, y1] = shop;
    lining(cb, stone, F, shop, 0.02, 0, false);
    shopIn(cb, F, [a, b, y0 + 1.98, y1], pic(interiorTex(4, [176, 168, 150])), paintMat('#2f3133', 0.4, 0.4), 0.12, [], DEEP);
    cb.box(paintMat('#cfc6b6', 0.8, 0), F, a, b, -DEEP, -0.12, y1 - 0.02, y1);
    cb.box(paintMat('#2f3133', 0.4, 0.4), F, a, b, -T, -0.04, y0, y0 + 0.08);
    cb.plane(pic(muralTex(), 0.1), F.sub(0, -0.06), (a + b) / 2, 0, y0 + 1.03, b - a - 0.04, 1.9);
    cb.box(paintMat('#3b3d3f', 0.5, 0.4), F, a, b, -0.09, -0.06, y0 + 1.96, y0 + 2.02);
    // the awning, half out: cassette, short cloth slope and the valance with the restaurant's name
    cassette(cb, F, a - 0.05, b + 0.3, g + 3.05, valanceTex('SNACK-BAR  RESTAURANTE  PAPOILA', '#26344f', 92, false));
  }

  // ---- upper floors: cream wall, blue strips at both ends, windows with surrounds and roller shutters, glass balconies
  for (const [s0, s1] of [[0, 0.38], [L - 0.4, L]]) cb.box(blue, F, s0, s1, -T, 0.02, g + BAND, g + TOP - 0.12);
  const wins: [number, number, number][] = [[1.12, 2.46, 0.9], [4.55, 5.9, 0.75], [7.45, 8.8, 0.8]];
  const holes: Hole[] = [];
  for (const fl of FL) for (const [a, b] of wins) holes.push([a, b, g + fl, g + fl + 2.15]);
  skin(cb, cream, F, 0.38, L - 0.4, g + BAND, g + TOP - 0.12, holes);
  FL.forEach((fl, i) => {
    for (const [a, b, sh] of wins) {
      const h: Hole = [a, b, g + fl, g + fl + 2.15];
      lining(cb, frame, F, h, 0.13, 0.03, false);
      winIn(cb, F, h, frame, glass, 2, 1, 0.08, shutter, (sh + i * 0.07) % 1);
      cb.box(paintMat('#e8e8e5', 0.5, 0.1), F, a, b, -T, -0.02, g + fl + 1.98, g + fl + 2.15);   // shutter box
    }
    glassBalcony(cb, F, 0.92, 2.78, 0.85, g + fl, white, balGlass);
    glassBalcony(cb, F, 4.27, 9.35, 0.85, g + fl, white, balGlass);
  });
  // the little Algarve chimney on the first-floor balcony
  { const y = g + FL[0] + 0.98; cb.box(white, F, 4.55, 4.75, 0.62, 0.8, y, y + 0.22); cb.box(white, F, 4.52, 4.78, 0.6, 0.82, y + 0.22, y + 0.26); cb.cyl(white, F, 4.65, 0.71, 0.03, 0.05, y + 0.26, y + 0.4, 8); }
}
/** Papoila's balconies: white slab, light-blue glass panels in a thin white frame, a round white top rail on posts. */
function glassBalcony(cb: CB, F: Fr, s0: number, s1: number, d: number, y: number, white: THREE.Material, gl: THREE.Material) {
  cb.box(white, F, s0, s1, 0, d, y - 0.22, y);
  cb.solid(F, s0, s1, 0, d, y - 0.22, y + 1.0);
  const yb = y + 0.08, yt = y + 0.86;
  cb.box(gl, F, s0 + 0.04, s1 - 0.04, d - 0.06, d - 0.045, yb, yt);
  for (const s of [s0 + 0.04, s1 - 0.04]) cb.box(gl, F.sub(s, 0, 0), -0.0075, 0.0075, 0, d - 0.06, yb, yt);   // side panels (thin boxes along o)
  cb.box(white, F, s0 + 0.02, s1 - 0.02, d - 0.07, d - 0.03, yb - 0.04, yb);
  cb.box(white, F, s0 + 0.02, s1 - 0.02, d - 0.075, d - 0.025, y + 0.95, y + 0.99);
  const n = Math.max(2, Math.round((s1 - s0) / 1.2));
  for (let k = 0; k <= n; k++) { const s = s0 + 0.04 + ((s1 - s0 - 0.08) * k) / n; cb.box(white, F, s - 0.015, s + 0.015, d - 0.07, d - 0.04, yt, y + 0.95); }
  for (const s of [s0 + 0.03, s1 - 0.03]) cb.box(white, F, s - 0.015, s + 0.015, 0, d - 0.04, y + 0.95, y + 0.99);
}

// ---------------------------------------------------------------- 76
function build76(cb: CB, ring: P[]) {
  const { F, L } = front(SW, A, ring);            // Teófilo Braga front, s from the corner east to 74
  const { F: W, L: LW } = front(NW76, SW, ring);  // side-street front, s from 561 south to the corner
  const g = Math.min(cb.ground(F.W(0.3, 0.5)), cb.ground(F.W(L - 0.3, 0.5)), cb.ground(W.W(0.4, 0.5)));
  const GF = 2.97, F1 = 3.45, F2 = 6.3, F3 = 9.15, TOP = 12.2, SET = 2.2;
  const white = plasterMat('#f6f6f3'), marble = greyMarbleM(), blue = paintMat('#2d4c86', 0.6, 0);
  cb.b.setUV(marble, 1.2);
  const planterM = blueMosaicM(); cb.b.setUV(planterM, 0.4);
  const brown = paintMat('#4b3b30', 0.5, 0.2), glass = glassMat('#2e3a42'), roller = paintMat('#d9d9d4', 0.6, 0.1);

  // masses: ground floor and floors 1-2 on the outline (fronts set back by the skin), the top floor set back
  const inner = insetOn(ring, [[SW, A], [NW76, SW]], T);
  cb.mass(white, inner, g - 0.5, g + F3);
  const top = insetOn(ring, [[SW, A], [NW76, SW]], SET);
  cb.mass(white, top, g + F3, g + TOP);
  cb.mass(paintMat('#c3bdb2', 0.95, 0), inset(ccw(ring), ring.map(() => 0.05)), g + F3 - 0.02, g + F3 + 0.01, false);
  for (const [Fx, Lx] of [[F, L], [W, LW]] as [Fr, number][]) cb.box(white, Fx, 0, Lx, -SET - 0.2, -SET + 0.02, g + TOP, g + TOP + 0.35);   // top parapet

  // ---- Teófilo Braga front, ground floor (marble, the lab's windows and doors)
  const W1: Hole = [0.4, 4.2, g + 0.4, g + 2.82], W23: Hole = [4.85, 9.95, g + 0.4, g + 2.82];
  const G: Hole = [10.45, 11.45, g, g + 2.82], Dd: Hole = [11.9, 12.95, g, g + 2.82];
  skin(cb, marble, F, 0, L, g - 0.3, g + GF, [W1, W23, G, Dd]);
  skin(cb, white, F, 0, L, g + GF, g + F3, upperHoles76(g, F2, F1));
  upperHoles76(g, F2, F1).forEach((h, i) => { lining(cb, white, F, h, 0.04, 0.0, false); winIn(cb, F, h, brown, glass, 2, 1, 0.08, roller, [0.35, 0.55, 0.2, 0.45][i % 4]); });
  shopIn(cb, F, W1, pic(germanoTex('ANÁLISES CLÍNICAS', 'CLINICAL ANALYSIS', 1), 0.14), paintMat('#2b2c2e', 0.4, 0.4), 0.1);
  shopIn(cb, F, W23, pic(textTex(2048, 512, (x) => { x.drawImage(germanoTex('GERMANO DE SOUSA', 'CENTRO DE MEDICINA LABORATORIAL', 0).image as HTMLCanvasElement, 0, 0, 1280, 512); x.drawImage(germanoTex('ANÁLISES CLÍNICAS', 'Todas as Análises Clínicas', 3).image as HTMLCanvasElement, 1280, 0, 768, 512); }), 0.14), paintMat('#2b2c2e', 0.4, 0.4), 0.1, [7.43]);
  // the glazed lab door (aluminium, transom) and the stair door (dark wood, sidelight, transom)
  {
    const [a, b, y0, y1] = G, al = paintMat('#55585a', 0.4, 0.5);
    cb.box(paintMat('#1c1d1f', 0.9, 0), F, a, b, -T, -T + 0.01, y0, y1);
    cb.plane(pic(interiorTex(5, [205, 202, 196])), F.sub(0, -T + 0.012), (a + b) / 2, 0, (y0 + y1) / 2, b - a, y1 - y0);
    cb.plane(clearGlass(), F.sub(0, -0.09), (a + b) / 2, 0, (y0 + y1) / 2, b - a, y1 - y0, { transparent: true });
    for (const s of [a, (a + b) / 2 - 0.025, b - 0.05]) cb.box(al, F, s, s + 0.05, -0.12, -0.07, y0, y1);
    for (const y of [y0, y0 + 2.2, y1 - 0.05]) cb.box(al, F, a, b, -0.12, -0.07, y, y + 0.05);
    cb.box(paintMat('#d5d3ce', 0.7, 0), F, a - 0.05, b + 0.05, -T, 0.15, g - 0.15, g + 0.03);
  }
  {
    const [a, b, y0] = Dd;
    door(cb, F.sub(0, -0.06), a + 0.42, y0, 0.76, 2.15, { kind: 'panels', leaf: '#4a3626', surround: marble, sw: 0.08, depth: 0.08, threshold: paintMat('#d5d3ce', 0.7, 0) });
    cb.box(brown, F, a + 0.86, b, -0.12, -0.07, y0, y0 + 2.26);
    cb.box(glass, F, a + 0.9, b - 0.04, -0.13, -0.11, y0 + 0.1, y0 + 2.2);
    cb.box(brown, F, a, b, -0.12, -0.07, y0 + 2.26, y0 + 2.72);
    cb.box(glass, F, a + 0.05, b - 0.05, -0.13, -0.11, y0 + 2.31, y0 + 2.67);
  }
  // the white fascia over the shop, with its arched reliefs; a plain band over the doors
  cb.box(white, F, 0, L, -T, 0.04, g + GF - 0.05, g + F1);

  // floors 1 and 2: long solid balcony bands with the dark-blue stripe; flush wall and planters at both ends
  for (const [y, i] of [[F1, 0], [F2, 1]] as [number, number][]) {
    band76(cb, F, 4.4, 10.1, 1.0, g + y - 0.48, g + y + 0.95, white, blue, i === 0 ? [5.0] : []);
    for (const [s, k] of [[0.45, 0], [10.5, 1], [13.2, 2]] as [number, number][]) if ((k === 0) || (k === 1 && i === 0) || (k === 2 && i === 1)) planter76(cb, F, s, g + y - (k === 1 ? 0.45 : 0.05), planterM, white, k === 1 ? 0.6 : 0);
  }
  // the terrace parapet in front of the set-back top floor, and the top floor's windows
  cb.box(white, F, 0, L, -T, 0.08, g + F3, g + F3 + 1.0);
  cb.box(blue, F, 0, L, 0.08, 0.09, g + F3 + 0.68, g + F3 + 0.8);
  for (const s of [2.5, 6.0, 9.4]) cb.win(F.sub(0, -SET), s, g + F3 + 0.35, 1.5, 2.0, { frame: brown, glass, cols: 2, ft: 0.06, blind: roller, blindFrac: 0.4 });

  // ---- side-street front: marble ground floor (a shop window, the north door), box balconies, terrace
  const sw1: Hole = [3.2, 6.6, g + 0.5, g + 2.72], sdoor: Hole = [0.3, 1.75, g, g + 2.72];
  skin(cb, marble, W, 0, LW, g - 0.3, g + GF, [sw1, sdoor]);
  skin(cb, white, W, 0, LW, g + GF, g + F3, [[2.6, 3.8, g + F1 + 0.45, g + F1 + 2.4], [6.2, 7.4, g + F1 + 0.45, g + F1 + 2.4], [2.6, 3.8, g + F2 + 0.45, g + F2 + 2.4], [6.2, 7.4, g + F2 + 0.45, g + F2 + 2.4]]);
  shopIn(cb, W, sw1, pic(germanoTex('GERMANO DE SOUSA', 'CENTRO DE MEDICINA LABORATORIAL', 5), 0.12), paintMat('#2b2c2e', 0.4, 0.4), 0.1, [4.9]);
  {
    const [a, b, y0] = sdoor;
    door(cb, W.sub(0, -0.06), (a + b) / 2, y0, b - a - 0.1, 2.15, { kind: 'double-glazed', leaf: '#4a3626', surround: marble, sw: 0.06, depth: 0.08, threshold: paintMat('#d5d3ce', 0.7, 0) });
    cb.box(brown, W, a, b, -0.12, -0.07, y0 + 2.2, y0 + 2.72); cb.box(glass, W, a + 0.05, b - 0.05, -0.13, -0.11, y0 + 2.26, y0 + 2.66);
  }
  for (const [s0, s1] of [[2.6, 3.8], [6.2, 7.4]]) for (const fl of [F1, F2]) cb.win(W.sub(0, -T + 0.04), (s0 + s1) / 2, g + fl + 0.45, s1 - s0, 1.95, { frame: brown, glass, cols: 2, ft: 0.06, blind: roller, blindFrac: 0.5 });
  cb.box(white, W, 0, LW, -T, 0.04, g + GF - 0.05, g + F1);
  // the closed white box balcony at the north end of floor 1 (stripe near its foot), open boxes by the corner
  band76(cb, W, 0.1, 2.3, 0.9, g + F1 - 0.8, g + F1 + 0.49, white, blue, [], 0.58);
  for (const y of [F1, F2]) band76(cb, W, 4.9, LW - 0.05, 0.95, g + y - 0.48, g + y + 0.95, white, blue, []);
  planter76(cb, W, 4.5, g + F2 + 0.05, planterM, white);
  cb.box(white, W, 0, LW, -T, 0.08, g + F3, g + F3 + 1.0);
  cb.box(blue, W, 0, LW, 0.08, 0.09, g + F3 + 0.68, g + F3 + 0.8);
  // palms on the roof terrace at the corner
  const frond = paintMat('#4f7a3a', 0.8, 0), trunk = paintMat('#7a6a55', 0.9, 0);
  for (const [s, o] of [[1.2, -1.0], [3.0, -1.4]]) {
    cb.cyl(paintMat('#cfcac0', 0.8, 0), F, s, o, 0.3, 0.25, g + F3, g + F3 + 0.5, 10);
    cb.cyl(trunk, F, s, o, 0.06, 0.08, g + F3 + 0.5, g + F3 + 1.4, 6);
    for (let k = 0; k < 7; k++) { const gg = new THREE.BoxGeometry(0.9, 0.03, 0.14); gg.translate(0.42, 0, 0); gg.rotateZ(0.55); gg.rotateY((k / 7) * Math.PI * 2); cb.geo(frond, gg, F, s, o, g + F3 + 1.4); }
  }
}
function upperHoles76(g: number, F2: number, F1: number): Hole[] {
  const h: Hole[] = [];
  for (const fl of [F1, F2]) for (const [a, b] of [[1.45, 2.05], [6.9, 8.3], [9.1, 10.3], [11.6, 12.8]]) h.push([a, b, g + fl + 0.3, g + fl + 2.3]);
  return h;
}
/** 76's solid balcony band: a white box from y0 to y1 standing d out, a dark-blue stripe near the top (or `stripe`
 *  up from the foot), windows behind it come from the skin holes; arched reliefs on the fascia at `arches`. */
function band76(cb: CB, F: Fr, s0: number, s1: number, d: number, y0: number, y1: number, white: THREE.Material, blue: THREE.Material, arches: number[], stripe = -1) {
  cb.box(white, F, s0, s1, 0, d, y0, y0 + 0.5);                  // the slab and its deep fascia
  cb.box(white, F, s0, s1, d - 0.12, d, y0 + 0.5, y1);           // the parapet front
  cb.box(white, F, s0, s0 + 0.12, 0, d, y0 + 0.5, y1); cb.box(white, F, s1 - 0.12, s1, 0, d, y0 + 0.5, y1);
  cb.box(white, F, s0 - 0.01, s1 + 0.01, d - 0.13, d + 0.01, y1, y1 + 0.04);
  cb.solid(F, s0, s1, 0, d, y0, y1);
  const ys = stripe >= 0 ? y0 + stripe : y0 + (y1 - y0) * 0.72;
  cb.box(blue, F, s0 - 0.005, s1 + 0.005, d, d + 0.006, ys, ys + 0.12);
  for (const sx of [s0 - 0.006, s1]) cb.box(blue, F, sx, sx + 0.006, 0, d, ys, ys + 0.12);
  const shadow = paintMat('#d9d8d2', 0.9, 0);
  for (const a of arches) {                                       // a half-round niche cut into the fascia's underside
    const geo = new THREE.CircleGeometry(0.42, 20, 0, Math.PI);
    cb.geo(shadow, geo, F, a, d + 0.003, y0);
  }
}
/** A dark-blue mosaic half-round planter on the wall (76), with a white lip; greenery on top. */
function planter76(cb: CB, F: Fr, s: number, y: number, mosaic: THREE.Material, white: THREE.Material, o = 0) {
  const geo = new THREE.CylinderGeometry(0.38, 0.38, 1.05, 16, 1, false, -Math.PI / 2, Math.PI);
  if (o > 0) cb.box(mosaic, F, s - 0.38, s + 0.38, 0, o, y, y + 1.05);
  cb.geo(mosaic, geo, F, s, o, y + 0.52);
  cb.geo(white, new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16, 1, false, -Math.PI / 2, Math.PI), F, s, o, y + 1.07);
  cb.cyl(paintMat('#6c7d52', 0.9, 0), F, s, o + 0.18, 0.3, 0.2, y + 1.08, y + 1.35, 8);
}

// ---------------------------------------------------------------- 561: the two small houses on the side street
function build561(cb: CB, ring: P[]) {
  const { F, L } = front(W561, NW76, ring);       // side-street front, s from the north end south to 76
  const g = Math.min(cb.ground(F.W(0.3, 0.5)), cb.ground(F.W(L - 0.3, 0.5)));
  const SPLIT = 3.4, TOP = 7.0;
  const white = plasterMat('#f5f5f1'), sage = plasterMat('#b2c09f'), speck = speckleM(), marble = paintMat('#dedad2', 0.45, 0.05);
  cb.b.setUV(speck, 0.5);
  const green = paintMat('#2f5e48', 0.5, 0.15), glass = glassMat('#38464c'), ribbed = paintMat('#a8b1ae', 0.3, 0.2);
  const inner = insetOn(ring, [[W561, NW76]], T);
  cb.mass(white, inner, g - 0.5, g + TOP);
  cb.mass(paintMat('#c6c0b5', 0.95, 0), inset(ccw(ring), ring.map(() => 0.2)), g + TOP - 0.25, g + TOP - 0.22, false);
  cb.box(white, F, 0, L, -T, 0.05, g + TOP - 0.25, g + TOP);

  // -- the mosaic house (north): green glazed door, white garage door, a mosaic-clad balcony, a roof terrace rail
  const md: Hole = [0.12, 0.78, g, g + 2.55], gar: Hole = [1.25, 3.25, g, g + 2.5], mw: Hole = [0.97, 2.06, g + 3.95, g + 5.8];
  skin(cb, marble, F, 0, SPLIT, g - 0.3, g + 0.35, [md, gar]);
  skin(cb, speck, F, 0, SPLIT, g + 0.35, g + 6.4, [md, gar, mw]);
  cb.box(white, F, 0, SPLIT, -T, 0.04, g + 6.4, g + TOP - 0.25);
  door(cb, F, (md[0] + md[1]) / 2, g, md[1] - md[0], 2.15, { kind: 'glazed', leaf: '#2c5e45', surround: marble, sw: 0.1, depth: 0.12, fanlight: 0 });
  cb.box(green, F, md[0], md[1], -0.02, 0.02, g + 2.15, g + 2.55); cb.box(glass, F, md[0] + 0.05, md[1] - 0.05, 0.02, 0.025, g + 2.2, g + 2.5);
  lining(cb, marble, F, gar, 0.1, 0.03, false);
  cb.box(paintMat('#efefec', 0.5, 0.1), F, gar[0], gar[1], -0.1, -0.06, g, g + 2.25);
  for (let y = 0.55; y < 2.2; y += 0.55) cb.box(paintMat('#d6d6d2', 0.5, 0.1), F, gar[0], gar[1], -0.06, -0.055, g + y, g + y + 0.02);
  cb.box(paintMat('#9a8f7c', 0.6, 0.2), F, gar[0], gar[1], -0.1, -0.06, g + 2.25, g + 2.5);   // the vent strip
  lining(cb, white, F, mw, 0.1, 0.02); winIn(cb, F, mw, white, glass, 2, 1, 0.08, paintMat('#efefec', 0.6, 0.1), 0.45);
  {   // balcony: slab, grey-mosaic solid parapet with a planter box at the north end, a thin green rail above
    const s0 = -0.15, s1 = 2.95, d = 0.9, y = g + 3.6;
    cb.box(marble, F, s0, s1, 0, d, y - 0.2, y);
    cb.box(paintMat('#c7cac6', 0.5, 0), F, s0 + 0.95, s1, d - 0.1, d, y, y + 0.95);
    cb.box(paintMat('#c7cac6', 0.5, 0), F, s1 - 0.1, s1, 0, d, y, y + 0.95);
    cb.box(white, F, s0, s0 + 0.95, 0, d, y, y + 0.45);
    cb.cyl(paintMat('#5d8a46', 0.9, 0), F, s0 + 0.45, d / 2, 0.3, 0.2, y + 0.45, y + 0.7, 8);
    cb.box(green, F, s0, s1, d - 0.03, d, y + 1.15, y + 1.18);
    for (let s = s0; s <= s1; s += 0.55) cb.box(green, F, s, s + 0.02, d - 0.03, d, y + 0.95, y + 1.15);
    cb.solid(F, s0, s1, 0, d, y - 0.2, y + 1.15);
  }
  bars(cb, green, F, [[0.05, -0.6], [SPLIT - 0.05, -0.6]], g + TOP, 0.8);

  // -- the white house with the sage panel (south)
  const gw1: Hole = [3.81, 4.91, g + 1.75, g + 2.7], gw2: Hole = [6.55, 7.79, g + 1.75, g + 2.7];
  const uw1: Hole = [3.92, 5.05, g + 4.62, g + 5.95], uw2: Hole = [6.7, 7.84, g + 4.62, g + 5.95];
  skin(cb, paintMat('#d9d3c6', 0.6, 0), F, SPLIT, L, g - 0.3, g + 1.0, []);
  skin(cb, white, F, SPLIT, L, g + 1.0, g + TOP - 0.25, [gw1, gw2, uw1, uw2]);
  skin(cb, sage, F, 5.8, 8.24, g + 1.45, g + 4.45, [gw2], 0, 0.012);              // the sage panel (round the right-hand windows)
  cb.box(white, F, SPLIT, L, -T, 0.05, g + 3.38, g + 3.48);               // string course
  cb.box(white, F, SPLIT, L, -T, 0.06, g + 4.45, g + 4.56);               // the upstairs sill band
  for (const h of [gw1, gw2]) { lining(cb, white, F, h, 0.09, 0.03, false); winIn(cb, F, h, green, ribbed, 1, 2, 0.07); }
  winIn(cb, F, uw1, white, glass, 2, 1, 0.07, paintMat('#eeeeea', 0.6, 0.1), 0.85);
  winIn(cb, F, uw2, white, glass, 2, 2, 0.07);
  cb.plane(textTex(128, 160, (x) => { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, 128, 160); x.strokeStyle = '#2f5aa0'; x.lineWidth = 8; x.strokeRect(6, 6, 116, 148); x.fillStyle = '#c99a3a'; x.beginPath(); x.ellipse(64, 70, 26, 40, 0, 0, 7); x.fill(); x.fillStyle = '#2f5aa0'; x.fillRect(30, 118, 68, 16); }), F, 5.93, 0.005, g + 5.45, 0.24, 0.3);
}

function build(cb: CB) {
  const r74 = ccw([A, B, C, D]);
  const rPap = ccw([C2, N1, ...PB, D]);
  const r76 = ccw([NW76, D, A, SW]);
  const r561 = ccw([W561, PB[1], PB[2], PB[3], D, NW76]);
  build74(cb, r74);
  buildPapoila(cb, rPap);
  build76(cb, r76);
  build561(cb, r561);
}

const mod: RefModule = {
  name: 'teofilo-74-76-papoila',
  ids: [376974491, 376974489, 376974492, 376977554, 376977561],
  build,
};
export default mod;
