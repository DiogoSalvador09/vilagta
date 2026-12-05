// Quiosque O Farol (Av. Min. Duarte Pacheco, in the passage across from the Continente Bom Dia), rebuilt from
// Ricardo's photos: Street View from across the avenue and from the side (May 2026) and a close-up of the front.
//
// A white metal kiosk: the booth at the front under a flat roof with a dark-red edge that runs out as a canopy on two
// slim grey posts, QUIOSQUE O FAROL on the white board under it. Inside the front: a cream board (TABACO, GELO,
// GELADOS, PAYSHOP, JORNAIS, BEBIDAS, GOMAS, REVISTAS) over the counter, the Santa Casa results board, the drinks
// fridge, posters on the counter front, terminals, a till and a plant behind; brown louvres up in both corners, a CCTV
// camera in each. The two front leaves stand wide open: the west one glazed, the east one a wire grid full of
// magazines. Down the sides: a frosted glazed panel under a sign band at the front, then the store: a white base and
// white bars with goods behind (the barber's poster hung on the north side). Outside: the tilted magazine stand on
// castors, white wire racks, a grey swing bin, the TUDO A 1€ crate, a black bar table, the green Santa Casa bucket, the
// round JOGOS signs (one on the canopy corner, one high on a pipe by the building). The back and the south side
// were not photographed: drawn like the north side (Ricardo: "faz aproximado").
//
// Poly Haven (CC0): the air-conditioner on the roof (exterior_aircon_unit), the cameras (security_camera_02), the
// plant (potted_plant_04). Lettering: Righteous (SIL OFL 1.1), the nearest free face to the painted Art-Deco letters.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { trs } from './kit';
import { CB, Fr, paintMat, textTex } from './civicKit';

const BASE = import.meta.env.BASE_URL;
/** The kiosk's frame: origin at the booth's front centre, s to the right seen from the avenue (south), o out to the avenue. */
const ORIGIN: [number, number] = [-126.7, 564.8];
const ROAD_T: [number, number] = [0.248, 0.969];   // Av. Duarte Pacheco's direction here (north -> south)
/** The OSM kiosk this replaces (streetlife.ts skips it). */
export const FAROL_KIOSK_OSM: [number, number] = [-127.7, 565];

const DECO = '"VilaDeco", "Arial Black", Arial, sans-serif';
let fontReady: Promise<unknown> | null = null;
function loadDeco(): Promise<unknown> {
  return (fontReady ??= new FontFace('VilaDeco', `url(${BASE}assets/fonts/Righteous-Regular.ttf)`).load().then((f) => document.fonts.add(f)).catch(() => null));
}
/** A canvas texture drawn now and again once the lettering face is in. */
function decoTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const t = textTex(w, h, draw);
  loadDeco().then(() => { const c = t.image as HTMLCanvasElement; const x = c.getContext('2d')!; x.clearRect(0, 0, w, h); draw(x); t.needsUpdate = true; });
  return t;
}

// ---------- textures ----------
const COVER_W = 128, COVER_H = 170, COLS = 8, ROWS = 6;
const TITLES = ['MOTO', 'TV GUIA', 'CASA', 'FAMA', 'BOLA', 'SAÚDE', 'AUTO', 'MODA', 'CROCHET', 'COZINHA', 'JOGOS', 'MAXI', 'TÉNIS', 'CLÁSSICOS', 'VIP', 'LUX', 'MAIS', 'CARAS', 'TURBO', 'ZOOM', 'PESCA', 'JARDIM', 'HISTÓRIA', 'GEO'];
/** Magazine covers (5 rows) and folded newspapers (last row), one atlas. */
function coversTex(): THREE.CanvasTexture {
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const bg = ['#d6262b', '#1c4fa0', '#f2c21b', '#20201f', '#e86aa6', '#2f8a46', '#f4f2ec', '#f08a24', '#6b2fa0', '#1aa0c8'];
  return textTex(COLS * COVER_W, ROWS * COVER_H, (x) => {
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const X = i * COVER_W, Y = j * COVER_H;
      x.save(); x.beginPath(); x.rect(X, Y, COVER_W, COVER_H); x.clip();
      if (j === ROWS - 1) {   // a newspaper: masthead, headline, columns, a photo
        x.fillStyle = '#ecebe4'; x.fillRect(X, Y, COVER_W, COVER_H);
        x.fillStyle = i % 3 === 0 ? '#c8202a' : '#1b2a6b'; x.fillRect(X + 6, Y + 8, COVER_W - 12, 22);
        x.fillStyle = '#fff'; x.font = 'bold 15px Georgia, serif'; x.textAlign = 'center'; x.fillText(['CORREIO', 'DIÁRIO', 'RECORD', 'A BOLA', 'PÚBLICO', 'EXPRESSO', 'JORNAL', 'O JOGO'][i], X + COVER_W / 2, Y + 25);
        x.fillStyle = '#111'; x.font = 'bold 13px Arial'; x.textAlign = 'left'; x.fillText('Última hora', X + 8, Y + 48);
        x.fillStyle = `hsl(${r() * 360},35%,45%)`; x.fillRect(X + 8, Y + 56, 62, 44);
        x.fillStyle = '#777'; for (let k = 0; k < 9; k++) { x.fillRect(X + 76, Y + 58 + k * 5, 44, 2); x.fillRect(X + 8, Y + 108 + k * 6, COVER_W - 16, 2); }
      } else {
        const c = bg[Math.floor(r() * bg.length)];
        x.fillStyle = c; x.fillRect(X, Y, COVER_W, COVER_H);
        const g = x.createRadialGradient(X + 64, Y + 100, 5, X + 64, Y + 100, 90); g.addColorStop(0, 'rgba(255,230,200,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(X, Y + 30, COVER_W, COVER_H - 30);
        if (r() < 0.6) {   // a face
          x.fillStyle = `hsl(${20 + r() * 15},45%,${55 + r() * 20}%)`; x.beginPath(); x.ellipse(X + 40 + r() * 50, Y + 100, 26, 33, 0, 0, Math.PI * 2); x.fill();
          x.fillStyle = `hsl(${r() * 40},40%,${15 + r() * 40}%)`; x.beginPath(); x.ellipse(X + 64, Y + 70, 34, 18, 0, Math.PI, 0); x.fill();
        } else {   // a car, a bike, a dish: a bold shape
          x.fillStyle = `hsl(${r() * 360},70%,45%)`; x.beginPath(); x.ellipse(X + 64, Y + 118, 50, 22, 0, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#222'; for (const dx of [-30, 30]) { x.beginPath(); x.arc(X + 64 + dx, Y + 138, 11, 0, Math.PI * 2); x.fill(); }
        }
        x.fillStyle = c === '#f4f2ec' || c === '#f2c21b' ? '#c8202a' : '#ffffff';
        x.font = 'bold 30px "Arial Black", Arial'; x.textAlign = 'center';
        const t = TITLES[Math.floor(r() * TITLES.length)];
        const w = x.measureText(t).width; if (w > 118) x.font = `bold ${Math.floor((30 * 118) / w)}px "Arial Black", Arial`;
        x.fillText(t, X + 64, Y + 32);
        x.fillStyle = '#fff'; x.font = 'bold 11px Arial'; x.textAlign = 'left'; x.fillText('EXCLUSIVO', X + 6, Y + 156);
        x.fillStyle = '#fff'; x.fillRect(X + 98, Y + 140, 24, 24); x.fillStyle = '#000'; for (let k = 0; k < 9; k++) x.fillRect(X + 100 + k * 2.4, Y + 142, 1.2, 18);
      }
      x.restore();
    }
  });
}
/** The drinks in the fridge: shelves of cans and bottles, lit from inside. */
function fridgeTex(): THREE.CanvasTexture {
  return textTex(256, 640, (x) => {
    x.fillStyle = '#dfe7ea'; x.fillRect(0, 0, 256, 640);
    const cols = ['#c8102e', '#1d4fa3', '#e5e5e5', '#f2b705', '#111', '#2b9a4a', '#e8562a', '#6cc3e8'];
    for (let sh = 0; sh < 6; sh++) {
      const y0 = 20 + sh * 100;
      x.fillStyle = '#b8c2c6'; x.fillRect(0, y0 + 88, 256, 6);
      for (let i = 0; i < 9; i++) {
        const c = cols[(sh * 3 + i * 5) % cols.length], bx = 8 + i * 27, tall = sh < 2 ? 44 : 78;
        x.fillStyle = c; x.fillRect(bx, y0 + 88 - tall, 22, tall);
        x.fillStyle = 'rgba(255,255,255,0.45)'; x.fillRect(bx + 3, y0 + 88 - tall + 4, 4, tall - 8);
        if (tall > 50) { x.fillStyle = c; x.fillRect(bx + 7, y0 + 88 - tall - 12, 8, 12); }
      }
    }
  });
}
/** The cigarette packs and sweets on the shelves behind the counter. */
function shelfTex(): THREE.CanvasTexture {
  return textTex(512, 256, (x) => {
    x.fillStyle = '#2a2622'; x.fillRect(0, 0, 512, 256);
    const cols = ['#e9e6df', '#c8202a', '#1d3d8a', '#d4a017', '#111', '#7a7a7a', '#2d7a3e', '#e0e0e0'];
    for (let row = 0; row < 5; row++) for (let i = 0; i < 24; i++) {
      x.fillStyle = cols[(row * 7 + i * 3) % cols.length]; x.fillRect(4 + i * 21, 8 + row * 50, 17, 38);
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(4 + i * 21, 30 + row * 50, 17, 8);
    }
  });
}
/** The round Jogos Santa Casa sign: red heart and green clover, grey JOGOS SANTACASA. */
function jogosTex(): THREE.CanvasTexture {
  return textTex(256, 256, (x) => {
    x.fillStyle = '#2f9e44'; x.beginPath(); x.arc(128, 128, 128, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#f7f7f4'; x.beginPath(); x.arc(128, 128, 116, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#e1251b';
    x.beginPath(); x.arc(110, 62, 18, 0, Math.PI * 2); x.arc(140, 62, 18, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.moveTo(93, 68); x.lineTo(125, 100); x.lineTo(157, 68); x.fill();
    x.fillStyle = '#3cb54a';
    for (const [cx, cy] of [[108, 120], [148, 120], [128, 150]]) { x.beginPath(); x.arc(cx, cy, 22, 0, Math.PI * 2); x.fill(); }
    x.fillRect(125, 140, 6, 40);
    x.fillStyle = '#9a9a96'; x.textAlign = 'center'; x.font = 'bold 34px Arial'; x.fillText('JOGOS', 128, 210); x.font = '15px Arial'; x.fillText('SANTACASA', 128, 230);
  });
}

export function buildQuiosqueFarol(terrain: Terrain, phys: Physics | null): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'quiosque-farol';
  const cb = new CB(terrain, phys);
  const F = new Fr(ORIGIN[0], ORIGIN[1], ROAD_T[0], ROAD_T[1]);   // n = (-tz, tx): out to the avenue
  const g = Math.min(cb.ground(F.W(0, 1)), cb.ground(F.W(0, -6)), cb.ground(F.W(-1.8, -3)), cb.ground(F.W(1.8, -3)));
  const Y = (y: number) => g + y;
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number, F2: Fr = F) => cb.box(m, F2, s0, s1, o0, o1, Y(y0), Y(y1));

  // materials
  const white = paintMat('#efeee9', 0.45, 0.25), whiteM = paintMat('#e4e4e0', 0.35, 0.5), grey = paintMat('#8b9196', 0.35, 0.7);
  const red = paintMat('#8e2620', 0.5, 0.25), dark = paintMat('#1c1d1f', 0.85, 0.1), interior = paintMat('#c9c4ba', 0.9, 0);
  const brown = paintMat('#6a3f2a', 0.6, 0.2), cream = paintMat('#f1ece0', 0.6, 0), black = paintMat('#121212', 0.4, 0.4);
  const frost = new THREE.MeshStandardMaterial({ color: '#b7c1c5', roughness: 0.22, metalness: 0.45 });
  const perspex = new THREE.MeshStandardMaterial({ color: '#dfe8ec', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const covers = new THREE.MeshStandardMaterial({ map: coversTex(), roughness: 0.55 });
  cb.b.setUV(covers, 1, true);
  /** A magazine (cell < 40) or newspaper (cell >= 40) flat on frame G at (s, o), facing +o, bottom at y. */
  const mag = (G: Fr, s: number, o: number, y: number, cell: number, w = 0.21, h = 0.28) => {
    const c = cell % (COLS * ROWS), i = c % COLS, j = Math.floor(c / COLS), pg = new THREE.PlaneGeometry(w, h), uv = pg.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + uv.getX(k)) / COLS, 1 - (j + 1 - uv.getY(k)) / ROWS);
    const [x, z] = G.W(s, o); cb.b.add(covers, pg, trs(x, Y(y) + h / 2, z, G.rot));
  };
  let cellN = 3; const next = () => (cellN = (cellN * 13 + 5) % 40);
  const paper = () => 40 + ((cellN = (cellN + 3) % 8));
  /** A sub-frame at (s, o) of F turned by `a` radians (positive turns its face from +o toward -s). */
  const turned = (s: number, o: number, a: number) => { const [x, z] = F.W(s, o), c = Math.cos(a), si = Math.sin(a); return new Fr(x, z, c * F.tx - si * F.tz, si * F.tx + c * F.tz); };

  // ---------- the body ----------
  const W2 = 1.75, BD = 2.6, DEEP = 6.0, H = 2.75;
  box(paintMat('#cfcbc2', 0.8, 0), -W2 - 0.05, W2 + 0.05, -DEEP - 0.05, 0.05, -0.3, 0.12);   // the plinth / step
  // the store at the back: white base, white bars in bays, white top band; dark goods behind
  for (const side of [-1, 1]) {
    const S = side * W2;
    box(white, S - 0.04, S + 0.04, -DEEP, -BD, 0.12, 1.0);
    box(white, S - 0.04, S + 0.04, -DEEP, -BD, 2.35, 2.6);
    for (let o = -DEEP; o <= -BD + 0.01; o += (DEEP - BD) / 7) box(white, S - 0.05, S + 0.05, o - 0.04, o + 0.04, 1.0, 2.35);
    for (let o = -DEEP + 0.1; o < -BD; o += 0.1) box(whiteM, S - 0.012, S + 0.012, o - 0.009, o + 0.009, 1.0, 2.35);
    box(paintMat('#3d3833', 0.9, 0), side * (W2 - 0.35), side * (W2 - 0.3), -DEEP + 0.1, -BD - 0.1, 0.12, 2.3);   // the dark store behind the bars
    // boxes and stock on shelves behind the bars
    for (let k = 0; k < 6; k++) { const o = -DEEP + 0.35 + k * 0.55; box(paintMat(['#c89a5c', '#a8763f', '#d4b483'][k % 3], 0.9, 0), side * (W2 - 0.3) - 0.2 * side, side * (W2 - 0.3), o - 0.22, o + 0.22, 1.05 + (k % 2) * 0.45, 1.45 + (k % 2) * 0.45); }
  }
  box(white, -W2, W2, -DEEP - 0.04, -DEEP + 0.04, 0.12, 2.6);   // the back (not photographed: plain panels and a door)
  { const Fb = new Fr(...F.W(W2, -DEEP), -F.tx, -F.tz);
    cb.box(grey, Fb, 1.2, 2.1, 0.04, 0.07, Y(0.12), Y(2.15)); cb.box(dark, Fb, 1.95, 2.0, 0.07, 0.1, Y(1.0), Y(1.15));
    for (const s of [0.5, 3.0]) cb.box(whiteM, Fb, s - 0.02, s + 0.02, 0.04, 0.07, Y(0.12), Y(2.6)); }
  box(white, -W2 - 0.05, W2 + 0.05, -DEEP - 0.05, -BD, 2.6, 2.68);   // the store's flat top
  cb.solid(F, -W2, W2, -DEEP, -BD, Y(0), Y(2.68));
  // the booth's sides: white base, the frosted glazed panel, the sign band (JOGOS square + the list)
  const band = decoTex(1024, 128, (x) => {
    x.fillStyle = '#f0efe9'; x.fillRect(0, 0, 1024, 128);
    x.fillStyle = '#2f9e44'; x.fillRect(8, 8, 150, 112); x.fillStyle = '#e1251b'; x.beginPath(); x.arc(70, 40, 13, 0, Math.PI * 2); x.arc(92, 40, 13, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#7fd36b'; for (const [cx, cy] of [[70, 70], [94, 70], [82, 88]]) { x.beginPath(); x.arc(cx, cy, 14, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#fff'; x.font = 'bold 24px Arial'; x.textAlign = 'center'; x.fillText('JOGOS', 83, 115);
    x.fillStyle = '#2b2b2b'; x.font = `44px ${DECO}`; x.textAlign = 'left';
    x.fillText('JORNAIS   GOMAS   TABACO', 200, 56); x.fillText('REVISTAS   GELADOS   BEBIDAS', 200, 112);
  });
  for (const side of [-1, 1]) {
    const S = side * W2, Fs = side < 0 ? new Fr(...F.W(-W2, -BD), F.nx, F.nz) : new Fr(...F.W(W2, 0), -F.nx, -F.nz);
    // (Fs: s runs from the back to the front on the north side, front to back on the south; o out of the side)
    box(white, S - 0.04, S + 0.04, -BD, 0, 0.12, 0.85);
    box(whiteM, S - 0.05, S + 0.05, -BD, 0, 0.85, 0.92); box(whiteM, S - 0.05, S + 0.05, -BD, 0, 2.32, 2.4);
    box(frost, S - 0.03, S + 0.03, -BD + 0.08, -0.08, 0.92, 2.32);
    box(whiteM, S - 0.05, S + 0.05, -BD, -BD + 0.08, 0.85, 2.4); box(whiteM, S - 0.05, S + 0.05, -0.08, 0, 0.85, 2.4);
    box(white, S - 0.04, S + 0.04, -BD, 0, 2.4, H);
    cb.plane(band, Fs, BD / 2, 0.05, Y(2.57), BD - 0.1, 0.32);   // (both frames run so that it reads left to right from outside)
  }
  cb.solid(F, -W2, W2, -BD, -0.3, Y(0), Y(H));

  // ---------- roof and canopy: flat, dark-red edge, the name board under the front ----------
  const CS = 2.05, CO = 1.5;
  box(white, -CS, CS, -BD - 0.1, CO, H, H + 0.12);
  box(red, -CS - 0.03, CS + 0.03, CO - 0.03, CO + 0.03, H - 0.05, H + 0.16);
  for (const side of [-1, 1]) box(red, side * CS - 0.03, side * CS + 0.03, -BD - 0.1, CO, H - 0.05, H + 0.16);
  box(red, -CS, CS, -BD - 0.13, -BD - 0.07, H - 0.05, H + 0.16);
  box(paintMat('#d9d6cf', 0.7, 0.1), -CS + 0.05, CS - 0.05, -BD, CO - 0.05, H - 0.01, H);   // soffit
  for (const side of [-1, 1]) { box(grey, side * 2.0 - 0.04, side * 2.0 + 0.04, CO - 0.1, CO - 0.02, 0, H); cb.solid(F, side * 2.0 - 0.05, side * 2.0 + 0.05, CO - 0.11, CO - 0.01, Y(0), Y(H)); }
  const name = decoTex(2048, 304, (x) => {
    x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, 2048, 304);
    x.fillStyle = '#121212'; x.textBaseline = 'middle'; x.textAlign = 'center';
    const fit = (t: string, cx: number, maxW: number) => { let px = 200; x.font = `${px}px ${DECO}`; const w = x.measureText(t).width; if (w > maxW) { px = Math.floor((px * maxW) / w); x.font = `${px}px ${DECO}`; } x.fillText(t, cx, 166); };
    fit('QUIOSQUE', 600, 900); fit('O FAROL', 1520, 760);   // as on the board: a wide gap between the two
    x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 3; x.strokeRect(2, 2, 2044, 300);
  });
  box(whiteM, -1.97, 1.97, CO - 0.07, CO - 0.04, 2.12, H - 0.05);
  cb.plane(name, F, 0, CO - 0.035, Y((2.12 + H - 0.05) / 2), 3.92, (H - 0.05 - 2.12));

  // ---------- the booth front ----------
  // the frame round the opening, the brown louvres up in the corners, the cream board over the counter
  box(white, -W2, W2, -0.06, 0, 2.38, H);
  for (const side of [-1, 1]) {
    box(white, side * W2 - 0.08, side * W2 + 0.08, -0.08, 0, 0.12, H);
    box(brown, side * 1.6 - 0.15, side * 1.6 + 0.15, -0.05, 0.0, 1.98, 2.32);
    for (let y = 2.0; y < 2.3; y += 0.045) box(paintMat('#4b2c1d', 0.6, 0.2), side * 1.6 - 0.15, side * 1.6 + 0.15, 0, 0.02, y, y + 0.02);
  }
  const board = decoTex(1024, 160, (x) => {
    x.fillStyle = '#f1ece0'; x.fillRect(0, 0, 1024, 160); x.fillStyle = '#151515'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const t = (s: string, cx: number, cy: number, px: number) => { x.font = `${px}px ${DECO}`; x.fillText(s, cx, cy); };
    t('TABACO', 130, 48, 52); t('GELO', 330, 26, 42); t('GELADOS', 640, 28, 48); t('PAYSHOP', 890, 50, 44);
    t('JORNAIS', 470, 82, 62); t('BEBIDAS', 200, 124, 46); t('GOMAS', 500, 136, 42); t('REVISTAS', 840, 122, 58);
  });
  box(cream, -1.45, 1.45, -0.07, -0.04, 1.92, 2.38);
  cb.plane(board, F, 0, -0.035, Y(2.15), 2.88, 0.45);
  // CCTV cameras up in the corners, under the canopy (Poly Haven, loaded later)
  const loader = new GLTFLoader(), props = new Map<string, Promise<THREE.Group>>();
  const prop = (id: string, at: [number, number, number], faceA: number, size: { w?: number; h?: number }, keep?: (n: string) => boolean) => {
    let p = props.get(id);
    if (!p) { p = loader.loadAsync(`${BASE}assets/props/${id}/${id}.gltf`).then((gl) => gl.scene); props.set(id, p); }
    p.then((sc) => {
      const m = sc.clone(true);
      if (keep) for (const c of [...m.children]) if (!keep(c.name)) m.remove(c);
      const bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3());
      const k = size.w ? size.w / Math.max(sz.x, sz.z) : size.h ? size.h / sz.y : 1;
      m.scale.setScalar(k); m.position.set(-ct.x * k, -bb.min.y * k, -ct.z * k);
      m.traverse((n) => { const mm = n as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
      const h = new THREE.Group(); h.add(m);
      const [x, z] = F.W(at[0], at[1]); h.position.set(x, Y(at[2]), z); h.rotation.y = F.face + faceA;
      grp.add(h);
    }).catch((e) => console.warn('quiosque prop', id, e));
  };
  prop('security_camera_02', [-1.55, -0.12, 2.42], -0.5, { w: 0.3 });
  prop('security_camera_02', [1.55, -0.12, 2.42], 0.5, { w: 0.3 });
  prop('exterior_aircon_unit', [0.6, -1.7, H + 0.12], 0, { w: 0.85 });

  // the service opening: counter, interior, terminals, shelves, the plant
  box(interior, -1.67, 1.67, -BD + 0.15, -BD + 0.2, 0.12, H - 0.05);   // back wall inside
  box(paintMat('#e8e6e0', 0.9, 0), -1.67, 1.67, -BD + 0.2, 0, H - 0.1, H - 0.05);   // ceiling
  box(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fffaf0', emissiveIntensity: 1.2 }), -0.8, 0.4, -1.4, -1.1, H - 0.12, H - 0.1);   // the ceiling light
  box(paintMat('#efeee9', 0.4, 0.1), -1.2, 0.58, -0.75, 0.14, 1.2, 1.25);   // the counter top
  box(white, -1.2, 0.58, -0.08, 0, 0.12, 1.2);   // the counter front
  box(perspex, -1.15, 0.55, -0.02, 0.0, 1.25, 1.42);
  cb.plane(shelfTex(), F, -0.35, -BD + 0.21, Y(1.75), 2.0, 0.85);
  for (const [s, w] of [[-0.65, 0.42], [-0.12, 0.45]] as const) {   // two screens and their stands
    box(dark, s - w / 2, s + w / 2, -0.95, -0.9, 1.55, 1.85);
    const scr = new THREE.MeshStandardMaterial({ color: '#0d1418', emissive: '#29424f', emissiveIntensity: 0.6, roughness: 0.2 });
    box(scr, s - w / 2 + 0.02, s + w / 2 - 0.02, -0.9, -0.89, 1.57, 1.83);
    box(dark, s - 0.03, s + 0.03, -0.95, -0.9, 1.25, 1.55);
  }
  box(paintMat('#2b2d30', 0.6, 0.3), -1.0, -0.75, -0.55, -0.3, 1.25, 1.42);   // the till
  box(paintMat('#d7d7d2', 0.5, 0.2), 0.05, 0.35, -0.6, -0.35, 1.25, 1.33);    // receipt printer
  prop('potted_plant_04', [0.3, -0.75, 1.25], 0, { h: 0.55 });
  cb.plane(textTex(256, 128, (x) => { x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#2f9e44'; x.fillRect(0, 0, 256, 34); x.fillStyle = '#fff'; x.font = 'bold 24px Arial'; x.textAlign = 'center'; x.fillText('JOGOS Santa Casa', 128, 25); x.fillStyle = '#333'; x.font = '18px Arial'; x.fillText('Totoloto · Euromilhões', 128, 72); x.fillText('Placard · Raspadinha', 128, 104); }), F, -0.2, -0.88, Y(1.97), 0.45, 0.22);
  // the results board left of the opening, the AQUI notice and posters on the counter front
  cb.plane(textTex(256, 384, (x) => {
    x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, 256, 384); x.fillStyle = '#2f9e44'; x.fillRect(0, 0, 256, 44); x.fillStyle = '#fff'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.fillText('JOGOS', 128, 32);
    x.textAlign = 'left'; for (let k = 0; k < 9; k++) { x.fillStyle = '#d8efd8'; x.fillRect(12, 60 + k * 34, 120, 24); x.fillStyle = '#222'; x.font = '18px Arial'; x.fillText(`€ ${[2, 1, 5, 2, 7, 6, 3, 4, 1][k]}${k}0 000`, 18, 78 + k * 34); }
    x.fillStyle = '#7fd36b'; x.fillRect(150, 60, 90, 300); x.fillStyle = '#fff'; x.fillRect(160, 75, 70, 260);
  }), F, -1.45, 0.012, Y(1.35), 0.5, 0.75);
  const poster = (s: number, y: number, w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => cb.plane(textTex(256, Math.round((256 * h) / w), draw), F, s, 0.012, Y(y), w, h);
  poster(-0.75, 0.62, 0.45, 0.62, (x) => { x.fillStyle = '#f2d21c'; x.fillRect(0, 0, 256, 353); x.fillStyle = '#1d3d8a'; x.font = 'bold 40px "Arial Black", Arial'; x.textAlign = 'center'; x.fillText('FUTEBOL', 128, 60); x.fillStyle = '#2b9a4a'; x.fillRect(30, 90, 196, 170); x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 175, 50, 0, Math.PI * 2); x.fill(); x.fillStyle = '#c8202a'; x.font = 'bold 26px Arial'; x.fillText('CADERNETA', 128, 300); x.fillText('+ CROMOS', 128, 335); });
  poster(-0.2, 0.62, 0.45, 0.62, (x) => { x.fillStyle = '#f7c7dc'; x.fillRect(0, 0, 256, 353); x.fillStyle = '#e0217a'; x.font = 'italic bold 52px Georgia, serif'; x.textAlign = 'center'; x.fillText('Bonecas', 128, 62); x.fillStyle = '#fff'; x.fillRect(30, 90, 196, 170); x.fillStyle = '#f3a8c8'; x.beginPath(); x.ellipse(128, 175, 50, 70, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#e0217a'; x.font = 'bold 26px Arial'; x.fillText('CADERNETA', 128, 300); x.fillText('& SAQUETAS', 128, 335); });
  cb.plane(jogosTex(), F, -0.48, 0.013, Y(1.05), 0.3, 0.3);
  poster(-1.0, 1.05, 0.22, 0.26, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 303); x.fillStyle = '#222'; x.font = 'bold 54px Arial'; x.textAlign = 'center'; x.fillText('AQUI', 128, 90); x.font = '26px Arial'; x.fillText('↓', 128, 150); x.fillText('Cartões', 128, 210); x.fillText('Santa Casa', 128, 250); });
  // the drinks fridge (lit), BEBIDAS desde 0,50€ over it, the grille at the bottom
  { const s0 = 0.62, s1 = 1.22, ft = fridgeTex();
    box(paintMat('#f4f4f2', 0.35, 0.2), s0, s1, -0.7, -0.04, 0.12, 2.0);
    const lit = new THREE.MeshStandardMaterial({ map: ft, emissive: '#ffffff', emissiveMap: ft, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1 });
    cb.plane(lit, F, (s0 + s1) / 2, -0.03, Y(1.12), s1 - s0 - 0.08, 1.38);
    box(perspex, s0 + 0.03, s1 - 0.03, -0.03, -0.02, 0.42, 1.82);
    box(paintMat('#cfd2d4', 0.3, 0.7), s1 - 0.08, s1 - 0.05, -0.02, 0.03, 0.9, 1.4);   // handle
    cb.plane(textTex(256, 48, (x) => { x.fillStyle = '#111'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#fff'; x.font = 'bold 22px Arial'; x.textAlign = 'left'; x.fillText('BEBIDAS', 12, 32); x.font = '13px Arial'; x.fillText('DESDE', 118, 32); x.font = 'bold 22px Arial'; x.fillText('0,50€', 172, 32); }), F, (s0 + s1) / 2, -0.03, Y(1.91), s1 - s0 - 0.04, 0.11);
    for (let y = 0.17; y < 0.4; y += 0.04) box(paintMat('#a9adb0', 0.5, 0.5), s0 + 0.05, s1 - 0.05, -0.04, -0.02, y, y + 0.015); }
  box(dark, 1.25, 1.6, -0.3, -0.05, 0.12, 2.3);   // the dark gap by the fridge (the way in)

  // ---------- the two leaves, wide open ----------
  const LW = 1.68, LH = 2.32;
  { // west leaf: grey frame, solid grey lower panel, clear perspex above
    const G = turned(-W2, 0.02, 2.18);   // swung out ~125 degrees: from the hinge to the west and the street
    cb.box(grey, G, 0, LW, -0.03, 0.03, Y(0.15), Y(0.2)); cb.box(grey, G, 0, LW, -0.03, 0.03, Y(LH + 0.1), Y(LH + 0.15));
    cb.box(grey, G, 0, 0.05, -0.03, 0.03, Y(0.15), Y(LH + 0.15)); cb.box(grey, G, LW - 0.05, LW, -0.03, 0.03, Y(0.15), Y(LH + 0.15));
    cb.box(paintMat('#7d848a', 0.45, 0.55), G, 0.05, LW - 0.05, -0.015, 0.015, Y(0.2), Y(0.78));
    cb.box(grey, G, 0, LW, -0.03, 0.03, Y(0.78), Y(0.82));
    cb.box(perspex, G, 0.05, LW - 0.05, -0.005, 0.005, Y(0.82), Y(LH + 0.1));
    cb.solid(G, 0, LW, -0.04, 0.04, Y(0.15), Y(LH + 0.15));
  }
  { // east leaf: a wire grid hung with magazines on its inner face (toward the street once open)
    const G = turned(W2, 0.02, 0.96);   // runs from the hinge out to the east and the street; o = its inner face, now toward the street
    cb.box(grey, G, 0, LW, -0.03, 0.03, Y(0.15), Y(0.2)); cb.box(grey, G, 0, LW, -0.03, 0.03, Y(LH + 0.1), Y(LH + 0.15));
    cb.box(grey, G, 0, 0.05, -0.03, 0.03, Y(0.15), Y(LH + 0.15)); cb.box(grey, G, LW - 0.05, LW, -0.03, 0.03, Y(0.15), Y(LH + 0.15));
    for (let s = 0.12; s < LW - 0.05; s += 0.12) cb.box(grey, G, s - 0.006, s + 0.006, -0.006, 0.006, Y(0.2), Y(LH + 0.1));
    for (let y = 0.3; y < LH; y += 0.18) cb.box(grey, G, 0, LW, -0.006, 0.006, Y(y), Y(y + 0.012));
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { if ((r + c) % 7 === 3) continue; mag(G, 0.17 + c * 0.26, 0.02, 0.5 + r * 0.3, next()); }
    cb.solid(G, 0, LW, -0.04, 0.04, Y(0.15), Y(LH + 0.15));
  }

  // ---------- outside ----------
  // the tilted magazine stand on castors (west), its two faces full
  { const G = turned(-1.25, 0.95, -0.45);
    cb.box(grey, G, -0.42, 0.42, -0.35, 0.35, Y(0.08), Y(0.13));
    for (const [s, o] of [[-0.38, -0.3], [0.38, -0.3], [-0.38, 0.3], [0.38, 0.3]]) cb.cyl(dark, G, s, o, 0.04, 0.04, Y(0), Y(0.08), 8);
    for (let k = 0; k < 7; k++) {   // the board, leaning back ~12 degrees: built in steps up the slope
      const y0 = 0.15 + k * 0.27, o0 = -0.05 - k * 0.055;
      cb.box(grey, G, -0.32, 0.32, o0 - 0.02, o0 + 0.02, Y(y0), Y(y0 + 0.27));
      mag(G, -0.12, o0 + 0.025, y0 + 0.01, next(), 0.22, 0.26); mag(G, 0.13, o0 + 0.025, y0 + 0.01, next(), 0.22, 0.26);
      cb.box(grey, G, -0.32, 0.32, o0 + 0.02, o0 + 0.07, Y(y0 - 0.005), Y(y0 + 0.015));   // ledge
    }
    cb.solid(G, -0.42, 0.42, -0.45, 0.35, Y(0), Y(2.0));
  }
  // white wire racks: a small one by the bin (west), a tall leaning one (east)
  const wireRack = (s: number, o: number, a: number, w: number, h: number, shelves: number, lean: number) => {
    const G = turned(s, o, a), wm = paintMat('#f1f1ee', 0.4, 0.4);
    for (const sx of [-w / 2, w / 2]) cb.box(wm, G, sx - 0.012, sx + 0.012, -0.012 - lean * h, 0.012, Y(0), Y(h));
    for (let k = 0; k < shelves; k++) {
      const y = 0.15 + (k * (h - 0.35)) / Math.max(1, shelves - 1), oo = -lean * y;
      cb.box(wm, G, -w / 2, w / 2, oo - 0.01, oo + 0.08, Y(y), Y(y + 0.012));
      for (let q = -w / 2 + 0.03; q < w / 2; q += 0.05) cb.box(wm, G, q - 0.004, q + 0.004, oo + 0.06, oo + 0.07, Y(y), Y(y + 0.12));
      for (let c = 0; c < Math.floor(w / 0.24); c++) mag(G, -w / 2 + 0.13 + c * 0.24, oo + 0.02, y + 0.012, k % 3 === 2 ? paper() : next(), 0.22, 0.29);
    }
    cb.solid(G, -w / 2, w / 2, -0.25, 0.1, Y(0), Y(h));
  };
  wireRack(-0.85, 0.42, -0.25, 0.48, 1.25, 4, 0.0);
  wireRack(2.15, 0.95, 0.55, 0.52, 2.05, 6, 0.12);
  // the grey swing bin and the TUDO A 1€ crate
  box(paintMat('#8c9196', 0.45, 0.4), -0.6, -0.25, 0.25, 0.6, 0.12, 0.9); box(paintMat('#7a8086', 0.45, 0.4), -0.62, -0.23, 0.23, 0.62, 0.9, 1.0);
  cb.solid(F, -0.62, -0.23, 0.23, 0.62, Y(0), Y(1));
  box(paintMat('#cfd3d4', 0.4, 0.5), -0.15, 0.3, 0.2, 0.55, 0.12, 0.45);
  box(perspex, -0.15, 0.3, 0.2, 0.55, 0.45, 0.78);
  cb.plane(textTex(128, 160, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 160); x.fillStyle = '#111'; x.font = 'bold 34px Arial'; x.textAlign = 'center'; x.fillText('TUDO', 64, 48); x.fillText('A', 64, 92); x.fillText('1€', 64, 136); }), F, 0.07, 0.56, Y(0.6), 0.22, 0.27);
  // the black bar table, the small JOGOS stand on it, the green Santa Casa bucket
  { const [x, z] = F.W(1.15, 0.85);
    cb.cyl(black, F, 1.15, 0.85, 0.26, 0.26, Y(0), Y(0.04), 20); cb.cyl(black, F, 1.15, 0.85, 0.035, 0.035, Y(0.04), Y(1.06), 10);
    cb.cyl(black, F, 1.15, 0.85, 0.32, 0.32, Y(1.06), Y(1.09), 24); cb.solid(F, 0.85, 1.45, 0.55, 1.15, Y(0), Y(1.1));
    const tri = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.18), new THREE.MeshStandardMaterial({ map: jogosTex(), roughness: 0.6 }));
    tri.position.set(x, Y(1.19), z); tri.rotation.y = F.face; cb.extras.push(tri); }
  cb.cyl(paintMat('#2fa043', 0.5, 0.1), F, 1.45, 0.4, 0.16, 0.19, Y(0.12), Y(0.55), 16);
  // round JOGOS signs: on the canopy's east corner (read up and down the avenue), and high on a pipe by the building
  { const jt = jogosTex(), jm = new THREE.MeshStandardMaterial({ map: jt, roughness: 0.5, emissive: '#ffffff', emissiveMap: jt, emissiveIntensity: 0.25 });
    const roundSign = (s: number, o: number, y: number, r: number, a: number) => {
      const G = turned(s, o, a), drum = new THREE.CylinderGeometry(r, r, 0.14, 32).rotateX(Math.PI / 2);
      cb.geo(paintMat('#2f9e44', 0.4, 0.3), drum, G, 0, 0, Y(y));
      for (const side of [1, -1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r * 0.97, 32), jm); const [x, z] = G.W(0, side * 0.075); m.position.set(x, Y(y), z); m.rotation.y = G.face + (side < 0 ? Math.PI : 0); cb.extras.push(m); }
    };
    roundSign(CS + 0.02, CO - 0.15, H + 0.32, 0.36, Math.PI / 2);   // edge-on to the front: its faces look up and down the avenue
    // the big one on its pipe, west of the kiosk
    box(grey, -3.05, -2.95, -0.45, -0.35, 0, 4.0); cb.solid(F, -3.06, -2.94, -0.46, -0.34, Y(0), Y(4));
    box(grey, -3.0, -2.5, -0.43, -0.37, 3.95, 4.02);
    roundSign(-2.45, -0.4, 4.2, 0.55, -0.6);
  }
  // the barber's poster on the store's north side
  { const Fn = new Fr(...F.W(-W2, -DEEP), F.nx, F.nz);
    cb.plane(textTex(256, 320, (x) => { x.fillStyle = '#f6f6f3'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#222'; x.font = 'bold 40px Arial'; x.textAlign = 'center'; x.fillText('BARBEARIA', 128, 60); x.font = 'bold italic 170px Georgia, serif'; x.fillText('R', 128, 245); x.font = '18px Arial'; x.fillText('cortes · barba', 128, 300); }), Fn, DEEP - BD - 0.55, 0.05, Y(0.62), 0.5, 0.62);
  }

  grp.add(cb.build('quiosque-farol-body'));
  return grp;
}
