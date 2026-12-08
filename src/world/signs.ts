// Street signs and street-name plates at their real places (public/world/signs.json, baked by tools/bake-signs.mjs
// from OpenStreetMap; the placement rules were checked against street-level views of VRSA, see the README).
//
// Sign faces follow the Portuguese Regulamento de Sinalização do Trânsito (Decreto Regulamentar 22-A/98) and are drawn
// here in code onto one canvas atlas: B1 cedência de passagem, B2 STOP, B7 aproximação de rotunda, C1 sentido
// proibido, C13 limite de velocidade (50), C16 paragem e estacionamento proibidos, D4 rotunda, H1 estacionamento, H7 passagem para peões, A14 crianças,
// N1/N2 início/fim de localidade, the "cais ou margem" warning, "zona" parking signs, an additional plate, the
// yellow chevron board of a central island and urban direction panels. The street-name
// plates are the municipal ones, as in Diogo's photos at corners all over town: small white enamel plaques with dark
// capitals inside a thin dark frame ("RUA / EÇA DE QUEIRÓS"), ~0.6 x 0.34 m.
//
// Three draw calls for all of it: galvanised poles and brackets, sign faces (their metal backs come from the same
// silhouettes, back faces of one double-sided quad), and the plates (a one-channel text atlas). At night the faces take
// the street-lamp light and a retroreflective glint when they face the camera, so they stay readable.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';
import { bindNight, LAMP_GLSL } from './lighting';
import { PLATE_MOVES, SIGN_ADDS, SIGN_DROPS, SIGN_SCALE } from './roadFixes';
import { REF_BUILDINGS } from './landmarks/ref';
import { REF_WALLS } from './landmarks/ref/kit';
import { nearestWall, type WallFinder } from './wallSnap';

interface Panel { t: string; a: 'L' | 'R'; c: 'w' | 'b'; i?: string }
interface SignsFile {
  v: number;
  posts: ([number, number, number, string] | [number, number, number, string, number])[];
  plates: [number, number, number, number, number][];
  names: string[];
  panels: Panel[];
}
type Rect = [number, number, number, number]; // atlas px: x, y, w, h
type G = CanvasRenderingContext2D;
interface Face { rect: Rect; w: number; h: number; panel?: Panel }

const AW = 2048, AH = 1024;
const RED = '#c3141f', BLUE = '#0a4f9e', WHITE = '#f8f8f5', BLACK = '#151515';
const SANS = 'Arial, Helvetica, "Liberation Sans", sans-serif';
const POLE_R = 0.03;

// ------------------------------------------------------------------------------------------------- drawing helpers
function roundedPoly(g: G, pts: number[][], r: number) {
  const n = pts.length;
  g.beginPath();
  g.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; g.arcTo(a[0], a[1], b[0], b[1], r); }
  g.closePath();
}
function disc(g: G, cx: number, cy: number, r: number, fill: string) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
function rrect(g: G, x: number, y: number, w: number, h: number, r: number, fill: string) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); }
/** Equilateral warning/give-way triangle with the thin white rim and red border; returns the inner centroid. */
function triangle(g: G, ox: number, oy: number, down: boolean): [number, number] {
  const cx = ox + 128, L = 238, H = (L * Math.sqrt(3)) / 2, top = oy + (256 - H) / 2;
  const pts = down ? [[cx - L / 2, top], [cx + L / 2, top], [cx, top + H]] : [[cx, top], [cx + L / 2, top + H], [cx - L / 2, top + H]];
  const ic: [number, number] = [cx, down ? top + H / 3 : top + (2 * H) / 3];
  const rin = L / (2 * Math.sqrt(3));
  const inset = (d: number) => pts.map(([x, y]) => [ic[0] + ((x - ic[0]) * (rin - d)) / rin, ic[1] + ((y - ic[1]) * (rin - d)) / rin]);
  roundedPoly(g, pts, 17); g.fillStyle = WHITE; g.fill();
  roundedPoly(g, inset(4), 15); g.fillStyle = RED; g.fill();
  roundedPoly(g, inset(30), 7); g.fillStyle = WHITE; g.fill();
  return ic;
}
/** The roundabout symbol: three arrows chasing each other anticlockwise (traffic keeps right). */
function roundabout(g: G, cx: number, cy: number, R: number, w: number, color: string) {
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = w; g.lineCap = 'butt';
  for (let k = 0; k < 3; k++) {
    const a0 = -Math.PI / 2 + (k * 2 * Math.PI) / 3 + 0.2, a1 = a0 + (2 * Math.PI) / 3 - 0.78;
    g.beginPath(); g.arc(cx, cy, R, -a0, -a1, true); g.stroke();
    const ang = -a1, px = cx + R * Math.cos(ang), py = cy + R * Math.sin(ang);
    const tx = Math.sin(ang), ty = -Math.cos(ang), nx = Math.cos(ang), ny = Math.sin(ang);
    const hl = w * 1.5, hw = w * 1.25;
    g.beginPath(); g.moveTo(px + tx * hl, py + ty * hl); g.lineTo(px + nx * hw, py + ny * hw); g.lineTo(px - nx * hw, py - ny * hw); g.closePath(); g.fill();
  }
}
function text(g: G, s: string, x: number, y: number, px: number, color: string, maxW: number, weight = 'bold', align: CanvasTextAlign = 'center') {
  g.font = `${weight} ${px}px ${SANS}`;
  const w = g.measureText(s).width;
  if (w > maxW) g.font = `${weight} ${Math.floor((px * maxW) / w)}px ${SANS}`;
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
/** Blue information square (H signs) with its white rim. */
function blueSquare(g: G, ox: number, oy: number) { rrect(g, ox + 5, oy + 5, 246, 246, 24, WHITE); rrect(g, ox + 12, oy + 12, 232, 232, 18, BLUE); }

// ------------------------------------------------------------------------------------------------- the signs
const DRAW: Record<string, (g: G, ox: number, oy: number) => void> = {
  B1: (g, ox, oy) => { triangle(g, ox, oy, true); },
  B7: (g, ox, oy) => { const [cx, cy] = triangle(g, ox, oy, false); roundabout(g, cx, cy + 3, 25, 8, BLACK); },
  A14: (g, ox, oy) => {
    const [cx, cy] = triangle(g, ox, oy, false);
    g.fillStyle = BLACK; g.strokeStyle = BLACK; g.lineCap = 'round'; g.lineJoin = 'round';
    // the older child (left, skirt) leading the younger one by the hand, both walking right
    const gx = cx - 15, by = cy + 30;
    disc(g, gx, cy - 30, 7.5, BLACK);
    g.beginPath(); g.moveTo(gx - 3, cy - 21); g.lineTo(gx + 5, cy - 21); g.lineTo(gx + 10, cy + 6); g.lineTo(gx - 10, cy + 6); g.closePath(); g.fill();
    g.lineWidth = 6; g.beginPath(); g.moveTo(gx - 4, cy + 5); g.lineTo(gx - 8, by); g.moveTo(gx + 4, cy + 5); g.lineTo(gx + 7, by); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(gx + 3, cy - 16); g.lineTo(gx + 17, cy - 4); g.stroke();
    const bx = cx + 17;
    disc(g, bx, cy - 17, 6.5, BLACK);
    g.lineWidth = 8; g.beginPath(); g.moveTo(bx, cy - 9); g.lineTo(bx - 1, cy + 8); g.stroke();
    g.lineWidth = 5.5; g.beginPath(); g.moveTo(bx - 1, cy + 8); g.lineTo(bx - 7, by); g.moveTo(bx - 1, cy + 8); g.lineTo(bx + 7, by); g.stroke();
    g.lineWidth = 4.5; g.beginPath(); g.moveTo(bx - 1, cy - 5); g.lineTo(gx + 17, cy - 4); g.stroke();
  },
  // "cais ou margem": a car going off the quay edge into the water
  CAIS: (g, ox, oy) => {
    const [cx, cy] = triangle(g, ox, oy, false);
    g.fillStyle = BLACK; g.strokeStyle = BLACK; g.lineCap = 'round';
    g.fillRect(cx - 50, cy - 2, 34, 40); // the quay
    g.lineWidth = 5;
    for (const dy of [21, 32]) {
      g.beginPath(); g.moveTo(cx - 12, cy + dy);
      for (let k = 1; k <= 6; k++) g.quadraticCurveTo(cx - 12 + k * 9 - 4.5, cy + dy + (k % 2 ? -5 : 5), cx - 12 + k * 9, cy + dy);
      g.stroke();
    }
    g.save(); g.translate(cx + 4, cy - 14); g.rotate(0.62);
    rrect(g, -22, -8, 44, 14, 4, BLACK); rrect(g, -12, -16, 22, 10, 3, BLACK); disc(g, -12, 7, 6, BLACK); disc(g, 13, 7, 6, BLACK);
    g.restore();
  },
  // yellow-and-black chevron board under the roundabout sign on a central island (traffic goes round to the right)
  CHV: (g, ox, oy) => {
    rrect(g, ox + 4, oy + 4, 248, 152, 10, BLACK); rrect(g, ox + 10, oy + 10, 236, 140, 7, '#f2c200');
    g.fillStyle = BLACK;
    g.beginPath(); g.moveTo(ox + 70, oy + 26); g.lineTo(ox + 132, oy + 26); g.lineTo(ox + 190, oy + 80); g.lineTo(ox + 132, oy + 134); g.lineTo(ox + 70, oy + 134); g.lineTo(ox + 128, oy + 80); g.closePath(); g.fill();
  },
  B2: (g, ox, oy) => {
    const cx = ox + 128, cy = oy + 128;
    const oct = (r: number) => Array.from({ length: 8 }, (_, k) => [cx + r * Math.cos(Math.PI / 8 + (k * Math.PI) / 4), cy + r * Math.sin(Math.PI / 8 + (k * Math.PI) / 4)]);
    roundedPoly(g, oct(124), 8); g.fillStyle = WHITE; g.fill();
    roundedPoly(g, oct(117), 7); g.fillStyle = RED; g.fill();
    text(g, 'STOP', cx, cy + 3, 78, WHITE, 196);
  },
  C1: (g, ox, oy) => { const cx = ox + 128, cy = oy + 128; disc(g, cx, cy, 122, WHITE); disc(g, cx, cy, 117, RED); g.fillStyle = WHITE; g.fillRect(cx - 84, cy - 21, 168, 42); },
  C13_50: (g, ox, oy) => { const cx = ox + 128, cy = oy + 128; disc(g, cx, cy, 122, WHITE); disc(g, cx, cy, 117, RED); disc(g, cx, cy, 92, WHITE); text(g, '50', cx, cy + 5, 116, BLACK, 140); },
  C16: (g, ox, oy) => {
    const cx = ox + 128, cy = oy + 128;
    disc(g, cx, cy, 122, WHITE); disc(g, cx, cy, 117, RED); disc(g, cx, cy, 90, BLUE);
    g.save(); g.beginPath(); g.arc(cx, cy, 91, 0, Math.PI * 2); g.clip();
    g.strokeStyle = RED; g.lineWidth = 25; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(cx - 92, cy - 92); g.lineTo(cx + 92, cy + 92); g.moveTo(cx + 92, cy - 92); g.lineTo(cx - 92, cy + 92); g.stroke();
    g.restore();
  },
  D4: (g, ox, oy) => { const cx = ox + 128, cy = oy + 128; disc(g, cx, cy, 122, WHITE); disc(g, cx, cy, 116, BLUE); roundabout(g, cx, cy, 60, 18, WHITE); },
  H1: (g, ox, oy) => { blueSquare(g, ox, oy); text(g, 'P', ox + 128, oy + 136, 200, WHITE, 200); },
  H7: (g, ox, oy) => {
    blueSquare(g, ox, oy);
    const cx = ox + 128;
    roundedPoly(g, [[cx, oy + 34], [cx + 98, oy + 214], [cx - 98, oy + 214]], 10); g.fillStyle = WHITE; g.fill();
    g.fillStyle = BLACK;
    for (let k = 0; k < 4; k++) { const x = cx - 58 + k * 32; g.beginPath(); g.moveTo(x, oy + 203); g.lineTo(x + 20, oy + 203); g.lineTo(x + 26, oy + 190); g.lineTo(x + 6, oy + 190); g.closePath(); g.fill(); }
    g.strokeStyle = BLACK; g.lineCap = 'round'; g.lineJoin = 'round';
    disc(g, cx + 4, oy + 92, 11, BLACK);
    g.lineWidth = 11; g.beginPath(); g.moveTo(cx + 1, oy + 108); g.lineTo(cx - 5, oy + 148); g.stroke();
    g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 5, oy + 148); g.lineTo(cx - 25, oy + 180); g.moveTo(cx - 5, oy + 148); g.lineTo(cx + 9, oy + 162); g.lineTo(cx + 15, oy + 182); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(cx, oy + 116); g.lineTo(cx - 20, oy + 138); g.moveTo(cx, oy + 116); g.lineTo(cx + 20, oy + 136); g.stroke();
  },
  H1Z: (g, ox, oy) => {
    rrect(g, ox + 38, oy + 3, 180, 250, 12, BLACK); rrect(g, ox + 43, oy + 8, 170, 240, 9, WHITE);
    text(g, 'zona', ox + 128, oy + 46, 50, BLACK, 150);
    rrect(g, ox + 53, oy + 84, 150, 152, 10, BLUE);
    text(g, 'P', ox + 128, oy + 166, 140, WHITE, 140);
  },
  XCD: (g, ox, oy) => {
    rrect(g, ox + 4, oy + 4, 248, 212, 10, BLACK); rrect(g, ox + 9, oy + 9, 238, 202, 7, WHITE);
    ['EXCEPTO CARGAS', 'E DESCARGAS', 'MÁX: 30 MIN.', '1 LUGAR'].forEach((s, k) => text(g, s, ox + 128, oy + 42 + k * 46, 34, BLACK, 222));
  },
  N1: (g, ox, oy) => { rrect(g, ox + 6, oy + 6, 756, 244, 18, BLACK); rrect(g, ox + 15, oy + 15, 738, 226, 12, WHITE); text(g, 'Vila Real de', ox + 384, oy + 84, 96, BLACK, 690); text(g, 'Santo António', ox + 384, oy + 176, 96, BLACK, 690); },
  N2: (g, ox, oy) => {
    DRAW.N1(g, ox, oy);
    g.save(); g.beginPath(); g.rect(ox + 15, oy + 15, 738, 226); g.clip();
    g.strokeStyle = RED; g.lineWidth = 24; g.beginPath(); g.moveTo(ox + 30, oy + 236); g.lineTo(ox + 738, oy + 20); g.stroke();
    g.restore();
  },
};

/** Urban direction panel: arrow-shaped plate, white (local services) or blue, arrow + optional pictogram + text. */
function drawPanel(g: G, ox: number, oy: number, p: Panel) {
  const bg = p.c === 'b' ? BLUE : WHITE, ink = p.c === 'b' ? WHITE : BLACK;
  const left = p.a !== 'R';
  const shape = (ins: number) => {
    const x0 = ox + 4 + ins, x1 = ox + 508 - ins, y0 = oy + 6 + ins, y1 = oy + 122 - ins, tip = 40 - ins * 0.4, cy = oy + 64;
    return left ? [[x0, cy], [x0 + tip, y0], [x1, y0], [x1, y1], [x0 + tip, y1]] : [[x1, cy], [x1 - tip, y1], [x0, y1], [x0, y0], [x1 - tip, y0]];
  };
  roundedPoly(g, shape(0), 9); g.fillStyle = ink; g.fill();
  roundedPoly(g, shape(6), 6); g.fillStyle = bg; g.fill();
  // arrow
  const cy = oy + 64, ax = left ? ox + 52 : ox + 460, dir = left ? 1 : -1;
  g.fillStyle = ink;
  g.beginPath(); g.moveTo(ax, cy); g.lineTo(ax + dir * 30, cy - 24); g.lineTo(ax + dir * 30, cy - 8); g.lineTo(ax + dir * 62, cy - 8); g.lineTo(ax + dir * 62, cy + 8); g.lineTo(ax + dir * 30, cy + 8); g.lineTo(ax + dir * 30, cy + 24); g.closePath(); g.fill();
  let tx = left ? ox + 128 : ox + 30;
  if (p.i) {
    const ix = left ? ox + 126 : ox + 322, iy = oy + 30;
    g.lineWidth = 4; g.strokeStyle = ink; g.strokeRect(ix, iy, 64, 64);
    g.fillStyle = ink;
    if (p.i === 'bus') {
      rrect(g, ix + 10, iy + 12, 44, 36, 6, ink); g.fillStyle = bg; g.fillRect(ix + 15, iy + 17, 15, 12); g.fillRect(ix + 34, iy + 17, 15, 12);
      disc(g, ix + 20, iy + 50, 6, ink); disc(g, ix + 44, iy + 50, 6, ink);
    } else if (p.i === 'bed') {
      g.fillRect(ix + 8, iy + 18, 6, 34); g.fillRect(ix + 8, iy + 38, 48, 8); g.fillRect(ix + 50, iy + 38, 6, 14);
      disc(g, ix + 22, iy + 32, 6, ink); rrect(g, ix + 30, iy + 28, 24, 9, 3, ink);
    } else if (p.i === 'crest') {
      g.beginPath(); g.moveTo(ix + 14, iy + 12); g.lineTo(ix + 50, iy + 12); g.lineTo(ix + 50, iy + 36); g.quadraticCurveTo(ix + 50, iy + 52, ix + 32, iy + 57); g.quadraticCurveTo(ix + 14, iy + 52, ix + 14, iy + 36); g.closePath();
      g.lineWidth = 4; g.stroke(); disc(g, ix + 32, iy + 30, 7, ink);
    }
    tx = left ? ix + 76 : ox + 30;
  }
  const lines = p.t.split('|'), maxW = (left ? ox + 496 : ox + (p.i ? 312 : 410)) - tx;
  if (lines.length === 1) text(g, lines[0], tx, cy + 2, 54, ink, maxW, 'bold', 'left');
  else lines.forEach((s, k) => text(g, s, tx, cy - 22 + k * 46, 38, ink, maxW, 'bold', 'left'));
}

// ------------------------------------------------------------------------------------------------- atlas layout
const SIGN_CELLS: Record<string, { at: [number, number]; size?: [number, number]; w: number; h?: number }> = {
  B1: { at: [0, 0], w: 0.72 }, B2: { at: [256, 0], w: 0.64 }, B7: { at: [512, 0], w: 0.72 }, C1: { at: [768, 0], w: 0.64 },
  C16: { at: [1024, 0], w: 0.64 }, D4: { at: [1280, 0], w: 0.64 }, H1: { at: [1536, 0], w: 0.62 }, H7: { at: [1792, 0], w: 0.62 },
  A14: { at: [0, 256], w: 0.72 }, H1Z: { at: [256, 256], w: 0.7 }, XCD: { at: [512, 256], size: [256, 220], w: 0.46 },
  C13_50: { at: [768, 256], w: 0.64 }, CAIS: { at: [1024, 256], w: 0.72 }, CHV: { at: [1280, 256], size: [256, 160], w: 0.5 },
  N1: { at: [0, 768], size: [768, 256], w: 1.5 }, N2: { at: [768, 768], size: [768, 256], w: 1.5 },
};
/** Direction panels: two rows of four, then two beside the town-name plates (10 in all). */
const PANEL_AT = (i: number): [number, number] => (i < 8 ? [(i % 4) * 512, 512 + Math.floor(i / 4) * 128] : [1536, 768 + (i - 8) * 128]);

function buildAtlas(panels: Panel[]): { tex: THREE.CanvasTexture; faces: Record<string, Face> } {
  const c = document.createElement('canvas');
  c.width = AW; c.height = AH;
  const g = c.getContext('2d')!;
  const faces: Record<string, Face> = {};
  for (const [code, d] of Object.entries(SIGN_CELLS)) {
    const [x, y] = d.at, [pw, ph] = d.size ?? [256, 256];
    g.save(); DRAW[code](g, x, y); g.restore();
    faces[code] = { rect: [x, y, pw, ph], w: d.w, h: (d.w * ph) / pw };
  }
  panels.slice(0, 10).forEach((p, i) => {
    const [x, y] = PANEL_AT(i);
    g.save(); drawPanel(g, x, y, p); g.restore();
    faces['DIR' + i] = { rect: [x, y, 512, 128], w: 1.25, h: 0.3125, panel: p };
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex, faces };
}

/** One-channel atlas of the street names and the plaque's frame (white = ink), cells of 256x144 px = 0.6x0.34 m plates. */
function buildPlateAtlas(names: string[]) {
  const cw = 256, ch = 144, cols = 8, rows = Math.max(1, Math.ceil(names.length / cols));
  const W = cw * cols, H = ch * rows;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = (px: number) => `600 ${px.toFixed(1)}px Arial, "Helvetica Neue", "Liberation Sans", sans-serif`;
  const spacing = (px: number) => { (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${(px * 0.12).toFixed(1)}px`; };
  names.forEach((t, i) => {
    const x0 = (i % cols) * cw, y0 = Math.floor(i / cols) * ch;
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(x0 + 9, y0 + 9, cw - 18, ch - 18);   // the thin dark frame
    const lines = t.split('|');
    let px = Math.min(28, ((ch * 0.62) / lines.length) * 0.84);
    g.font = font(px); spacing(px);
    const widest = Math.max(...lines.map((l) => g.measureText(l).width));
    if (widest > cw * 0.76) { px *= (cw * 0.76) / widest; g.font = font(px); spacing(px); }
    const lh = px * 1.2, top = y0 + ch / 2 - (lh * (lines.length - 1)) / 2;
    lines.forEach((l, k) => g.fillText(l, x0 + cw / 2, top + k * lh + px * 0.04));
  });
  const img = g.getImageData(0, 0, W, H).data;
  const data = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) { const src = (H - 1 - y) * W * 4, dst = y * W; for (let x = 0; x < W; x++) data[dst + x] = img[src + x * 4]; }
  const tex = new THREE.DataTexture(data, W, H, THREE.RedFormat, THREE.UnsignedByteType);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return { tex, cols, rows, cw, ch, W, H };
}

// ------------------------------------------------------------------------------------------------- materials
const VERT_HEAD = 'attribute vec4 aRect; varying vec2 vAtlasUv; varying vec3 vPw;';
const VERT_WORLD = '{ vec4 pw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n pw = instanceMatrix * pw;\n#endif\n vPw = (modelMatrix * pw).xyz; }';

function signMaterial(atlas: THREE.Texture): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.uniforms.tAtlas = { value: atlas };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvAtlasUv = aRect.xy + uv * aRect.zw;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${VERT_WORLD}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nuniform sampler2D tAtlas; varying vec2 vAtlasUv; varying vec3 vPw;`)
      // Front: the sign; back: bare galvanised sheet with the same outline.
      .replace('#include <map_fragment>', 'vec4 sTex = texture2D(tAtlas, vAtlasUv);\ndiffuseColor *= sTex;\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.36, 0.37, 0.38);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ // Night: lamp light plus retroreflection (the sheeting sends light back toward the viewer's own headlights).
  float fr = gl_FrontFacing ? 1.0 : 0.3;
  vec3 vd = normalize(vViewPosition);
  float face = max(dot(normal, vd), 0.0);
  float retro = uNight * fr * pow(face, 6.0) * exp(-length(vViewPosition) / 55.0);
  totalEmissiveRadiance += diffuseColor.rgb * (lampLight(vPw) * 1.4 * fr + vec3(0.035 * uNight * fr + 0.5 * retro));
}`);
  };
  m.customProgramCacheKey = () => 'vila-signs';
  return m;
}

function plateMaterial(atlas: THREE.Texture): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.1 });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.uniforms.tPlate = { value: atlas };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvAtlasUv = aRect.xy + uv * aRect.zw;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${VERT_WORLD}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nuniform sampler2D tPlate; varying vec2 vAtlasUv; varying vec3 vPw;`)
      // White enamel, dark capitals and frame.
      .replace('#include <map_fragment>', `float paint = smoothstep(0.22, 0.78, texture2D(tPlate, vAtlasUv).r);
diffuseColor.rgb = mix(vec3(0.86, 0.86, 0.83), vec3(0.06, 0.065, 0.08), paint);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.62, 0.5, paint);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vPw) * diffuseColor.rgb * 1.2;');
  };
  m.customProgramCacheKey = () => 'vila-plates';
  return m;
}

function poleMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0x9a9fa3, roughness: 0.46, metalness: 0.55 });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPw;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${VERT_WORLD}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nvarying vec3 vPw;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vPw) * diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'vila-sign-poles';
  return m;
}

// ------------------------------------------------------------------------------------------------- build
export interface Signs { group: THREE.Group; stats: { posts: number; faces: number; plates: number; poles: number } }

/**
 * Wall-mounted plates were baked against the raw OSM outlines; the buildings now stand where the LiDAR puts them
 * (align.json slides blocks up to ~3 m), which left plates hanging in the air. Snap each one onto the nearest
 * wall that runs parallel to it (within 4 m), just proud of the plaster, facing out of that wall.
 */
function wallSnapper(world: World) {
  const C = 8, grid = new Map<string, number[]>(), segs: number[] = [];
  // the walls: map outlines, except the buildings rebuilt from photos, whose real walls (REF_WALLS) stand in for them
  const replaced = new Set(REF_BUILDINGS);
  const walls: number[][] = [];
  for (const b of world.buildings) if (!replaced.has(b.id)) walls.push(b.pts as unknown as number[]);
  for (let k = 0; k + 3 < REF_WALLS.length; k += 4) walls.push([REF_WALLS[k], REF_WALLS[k + 1], REF_WALLS[k + 2], REF_WALLS[k + 3]]);
  for (const p of walls) {
    const n = p.length / 2;
    if (n < 2) continue;
    for (let i = 0; i < (n === 2 ? 1 : n); i++) {
      const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
      if (Math.hypot(bx - ax, bz - az) < 0.6) continue;
      const s = segs.length; segs.push(ax, az, bx, bz);
      for (let gx = Math.floor((Math.min(ax, bx) - 4) / C); gx <= Math.floor((Math.max(ax, bx) + 4) / C); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - 4) / C); gz <= Math.floor((Math.max(az, bz) + 4) / C); gz++) {
          const k = gx + ',' + gz; let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(s);
        }
    }
  }
  /** (x, z) and facing yaw (rad) of a plate -> snapped [x, z, yaw], or null when no wall is near. */
  return (x: number, z: number, yaw: number, out = 0.03): [number, number, number] | null => {
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    let best: [number, number, number] | null = null, bd = 4;
    for (const s of grid.get(Math.floor(x / C) + ',' + Math.floor(z / C)) ?? []) {
      const ax = segs[s], az = segs[s + 1], dx = segs[s + 2] - ax, dz = segs[s + 3] - az, L = Math.hypot(dx, dz);
      const tx = dx / L, tz = dz / L;
      let wx = tz, wz = -tx;                                   // a normal of the wall...
      const par = wx * nx + wz * nz;
      if (Math.abs(par) < 0.85) continue;                      // ...parallel to the plate
      if (par < 0) { wx = -wx; wz = -wz; }                     // the side the plate faces
      const u = Math.min(L - 0.3, Math.max(0.3, (x - ax) * tx + (z - az) * tz));
      const px = ax + tx * u, pz = az + tz * u, d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; best = [px + wx * out, pz + wz * out, Math.atan2(wx, wz)]; }
    }
    return best;
  };
}

/** `url`: another region's baked signs (the west strip's oeste-signs.json, with its own world). */
export async function buildSigns(world: World, terrain: Terrain, wall?: WallFinder, url = '/world/signs.json'): Promise<Signs> {
  const snap = wallSnapper(world);
  const group = new THREE.Group();
  group.name = 'signs';
  const stats = { posts: 0, faces: 0, plates: 0, poles: 0 };
  let data: SignsFile;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    data = (await r.json()) as SignsFile;
  } catch (e) {
    console.warn('[signs] no signs.json', e);
    return { group, stats };
  }
  const { tex, faces: FACES } = buildAtlas(data.panels ?? []);

  // Posts stand on the pavement: the signs were baked from map points against the raw roads, and the roads have since
  // moved onto their real kerbs (align.json, roadFixes.ts), which left some posts on the asphalt (Diogo saw stop signs
  // in the middle of the road). A post inside a drivable ribbon moves out across the nearest edge to 0.45 m behind it.
  const C = 16, rgrid = new Map<string, number[]>(), rsegs: number[] = [];
  for (const r of world.roads) {
    if (!r.drivable) continue;
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3], k = rsegs.length;
      rsegs.push(ax, az, bx, bz, r.width / 2);
      for (let gx = Math.floor((Math.min(ax, bx) - 8) / C); gx <= Math.floor((Math.max(ax, bx) + 8) / C); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - 8) / C); gz <= Math.floor((Math.max(az, bz) + 8) / C); gz++) {
          const key = gx + ',' + gz; let l = rgrid.get(key); if (!l) rgrid.set(key, (l = [])); l.push(k);
        }
    }
  }
  const offRoad = (x: number, z: number): [number, number] => {
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const k of rgrid.get(Math.floor(x / C) + ',' + Math.floor(z / C)) ?? []) {
        const ax = rsegs[k], az = rsegs[k + 1], dx = rsegs[k + 2] - ax, dz = rsegs[k + 3] - az, hw = rsegs[k + 4];
        const L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
        if (d >= hw + 0.3) continue;
        let nx = (x - px) / (d || 1), nz = (z - pz) / (d || 1);
        if (d < 1e-3) { const L = Math.sqrt(L2); nx = -dz / L; nz = dx / L; }
        x = px + nx * (hw + 0.45); z = pz + nz * (hw + 0.45); moved = true;
      }
      if (!moved) break;
    }
    return [x, z];
  };

  // ---- sign faces + poles
  interface Inst { x: number; y: number; z: number; yaw: number; w: number; h: number; rect: Rect }
  const faces: Inst[] = [];
  const poles: { x: number; y0: number; z: number; top: number }[] = [];
  const poleAt = new Map<string, number>();
  const brackets: { x: number; y: number; z: number; dx: number; dz: number; len: number }[] = [];
  for (const p of [...data.posts, ...SIGN_ADDS]) {
    const [xd, zd, yawDeg0, codes] = p;
    const wall = p.length > 4 ? (p[4] as number) : null;
    let x = xd / 10, z = zd / 10, yawDeg = yawDeg0;
    if (SIGN_DROPS.some(([dx, dz]) => Math.hypot(dx - x, dz - z) < 0.6)) continue;
    if (wall === null) [x, z] = offRoad(x, z);
    if (wall !== null) {
      // the bracket's wall moved with its building: carry the sign with it
      const wy = (wall * Math.PI) / 180, ox = x - Math.sin(wy) * 0.48, oz = z - Math.cos(wy) * 0.48;
      const s = snap(ox, oz, wy, 0);
      if (s) { x += s[0] - ox; z += s[1] - oz; }
    }
    if (terrain.isWater(x, z)) continue;
    const y0 = terrain.heightAt(x, z);
    const yaw = (yawDeg * Math.PI) / 180;
    const nx = Math.sin(yaw), nz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const [front, back] = codes.split('/');
    const sc = SIGN_SCALE.get(xd + ',' + zd) ?? 1;
    const list = front.split('+').map((c) => FACES[c]).filter((f): f is Face => !!f).map((f) => (sc === 1 ? f : { ...f, w: f.w * sc, h: f.h * sc }));
    if (!list.length) continue;
    stats.posts++;
    const gap = 0.035;
    const k = xd + ',' + zd;
    const shared = wall === null ? poleAt.get(k) : undefined;
    // A second stack on the same pole (facing another street) goes above the first one.
    const base = shared !== undefined ? poles[shared].top - y0 + 0.05
      : wall !== null ? 2.35 : list[0].panel ? 2.15 : front.includes('N1') ? 1.2 // town-name plate: low, as seen
      : front.includes('CHV') ? 0.6 * sc + 0.15 * (sc < 1 ? 1 : 0) : 2.0; // central-island sign + chevron board: low, at the drivers' eye line
    const total = list.reduce((s, f) => s + f.h, 0) + gap * (list.length - 1);
    const off = wall !== null ? 0 : POLE_R + 0.012;
    const yTop = base + total;
    let y = yTop;
    for (const f of list) {
      const side = f.panel ? (f.panel.a === 'R' ? 1 : -1) * (f.w / 2 - 0.22) : 0;
      faces.push({ x: x + nx * off + rx * side, y: y0 + y - f.h / 2, z: z + nz * off + rz * side, yaw, w: f.w, h: f.h, rect: f.rect });
      y -= f.h + gap;
    }
    if (back && FACES[back]) {
      // On the back of the bottom sign (the end-of-town plate behind the town-name plate).
      const f = FACES[back];
      faces.push({ x: x - nx * off, y: y0 + base + f.h / 2, z: z - nz * off, yaw: yaw + Math.PI, w: f.w, h: f.h, rect: f.rect });
    }
    if (wall !== null) {
      // Bracket from the facade to the sign, just behind its face.
      const wy = (wall * Math.PI) / 180;
      brackets.push({ x: x - nx * 0.04, y: y0 + base + total * 0.5, z: z - nz * 0.04, dx: Math.sin(wy), dz: Math.cos(wy), len: 0.44 });
      continue;
    }
    if (shared !== undefined) poles[shared].top = Math.max(poles[shared].top, y0 + yTop + 0.03);
    else { poleAt.set(k, poles.length); poles.push({ x, y0, z, top: y0 + yTop + 0.03 }); }
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dirV = new THREE.Vector3();
  if (faces.length) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const rect = new Float32Array(faces.length * 4);
    const mesh = new THREE.InstancedMesh(geo, signMaterial(tex), faces.length);
    faces.forEach((f, i) => {
      pos.set(f.x, f.y, f.z); q.setFromAxisAngle(up, f.yaw); scl.set(f.w, f.h, 1);
      mesh.setMatrixAt(i, m4.compose(pos, q, scl));
      rect[i * 4] = f.rect[0] / AW; rect[i * 4 + 1] = 1 - (f.rect[1] + f.rect[3]) / AH; rect[i * 4 + 2] = f.rect[2] / AW; rect[i * 4 + 3] = f.rect[3] / AH;
    });
    geo.setAttribute('aRect', new THREE.InstancedBufferAttribute(rect, 4));
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.name = 'sign-faces';
    mesh.computeBoundingSphere();
    group.add(mesh);
    stats.faces = faces.length;
  }
  const nPole = poles.length + brackets.length;
  if (nPole) {
    const geo = new THREE.CylinderGeometry(POLE_R, POLE_R, 1, 8, 1);
    geo.translate(0, 0.5, 0);
    const mesh = new THREE.InstancedMesh(geo, poleMaterial(), nPole);
    let i = 0;
    for (const p of poles) {
      pos.set(p.x, p.y0 - 0.25, p.z); q.identity(); scl.set(1, p.top - p.y0 + 0.25, 1);
      mesh.setMatrixAt(i++, m4.compose(pos, q, scl));
    }
    for (const b of brackets) {
      dirV.set(b.dx, 0, b.dz);
      q.setFromUnitVectors(up, dirV);
      pos.set(b.x, b.y, b.z); scl.set(0.8, b.len, 0.8);
      mesh.setMatrixAt(i++, m4.compose(pos, q, scl));
    }
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.name = 'sign-poles';
    mesh.computeBoundingSphere();
    group.add(mesh);
    stats.poles = nPole;
  }

  // ---- street-name plates
  if (data.plates.length && data.names.length) {
    const pa = buildPlateAtlas(data.names);
    const geo = new THREE.PlaneGeometry(0.6, 0.34);
    const rect = new Float32Array(data.plates.length * 4);
    const mesh = new THREE.InstancedMesh(geo, plateMaterial(pa.tex), data.plates.length);
    let onWall = 0, turned = 0, dropped = 0;
    data.plates.forEach(([xd, zd, ycm, yawDeg, ni], i) => {
      let x = xd / 10, z = zd / 10, yaw = (yawDeg * Math.PI) / 180, h = ycm, keep = 1;
      const mv = PLATE_MOVES.find(([bx, bz]) => Math.hypot(bx - x, bz - z) < 0.6);
      if (mv) { x = mv[2]; z = mv[3]; yaw = (mv[4] * Math.PI) / 180; h = mv[5]; }
      else {
        const s = snap(x, z, yaw); if (s) [x, z, yaw] = s;
        // then onto the wall as built (wallSnap.ts): the outlines aren't always where the walls stand. ~70 plates
        // had no wall behind them at all: in the air past a corner, over the praça's canopy, baked facing the wrong
        // way. They go on the nearest wall facing out of it; with none near, they go.
        if (wall) {
          let nx = Math.sin(yaw), nz = Math.cos(yaw);
          const y = terrain.heightAt(x, z) + h / 100;
          const w = wall(x, y, z, nx, nz, 2.0) ?? nearestWall(wall, x, y, z, nx, nz);
          if (w) {
            if (w.nx * nx + w.nz * nz < 0.995) { if (w.nx * nx + w.nz * nz < 0.7) turned++; nx = w.nx; nz = w.nz; yaw = Math.atan2(nx, nz); }
            if (Math.abs(w.gap) > 0.04) onWall++;
            x = w.x + nx * 0.03; z = w.z + nz * 0.03;
          } else { keep = 0; dropped++; }
        }
      }
      pos.set(x, terrain.heightAt(x, z) + h / 100, z); q.setFromAxisAngle(up, yaw); scl.setScalar(keep);
      mesh.setMatrixAt(i, m4.compose(pos, q, scl));
      const cx = (ni % pa.cols) * pa.cw, cy = Math.floor(ni / pa.cols) * pa.ch;
      // DataTexture rows run bottom-up (flipped on upload above).
      rect[i * 4] = cx / pa.W; rect[i * 4 + 1] = 1 - (cy + pa.ch) / pa.H; rect[i * 4 + 2] = pa.cw / pa.W; rect[i * 4 + 3] = pa.ch / pa.H;
    });
    geo.setAttribute('aRect', new THREE.InstancedBufferAttribute(rect, 4));
    mesh.receiveShadow = true;
    mesh.name = 'street-plates';
    mesh.computeBoundingSphere();
    group.add(mesh);
    stats.plates = data.plates.length;
    if (wall) console.info('street plates onto their walls', { moved: onWall, turned, dropped });
  }
  group.userData.stats = stats;
  return { group, stats };
}
