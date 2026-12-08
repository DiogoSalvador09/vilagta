// The EN125's establishments where they really are (8 Dec 2026, Diogo: "make establishments where they are, like you
// did in centre vrsa"), each from its Google Street View picture (May 2026, reference only: the photos stay in data/)
// and OSM's shop / amenity nodes. Their buildings keep their generic walls and Street View facade specs
// (facade-specs.json); this adds what makes each one that business, on its real front wall:
//  - Café Chave d'Ouro (OSM cafe; 1300740769 + its terrace 1300740789): the terrace is an open flat canopy on white
//    posts, not the solid box the LiDAR made of it; cream fascia "CHAVE D'OURO" with the red Delta triangle; green
//    chairs at small tables under it.
//  - Café Pastelaria Andrade (OSM cafe; 990288575 + esplanade 990288576): the esplanade is glazed (dark brown timber
//    posts, a low timber dado, glass, a dark pitched canopy with a white valance), not a box; the cream fascia
//    "Café Pastelaria Andrade - Fabrico próprio" over it on the café's front.
//  - Morais Matt (375094301): the long pink corrugated canopy on white posts in front, "MORAISMATT" in white on its
//    fascia at the right-hand end, "materiais de construção" under it.
//  - McDonald's (826166617): the dark green fascia with white letters on the left half, the timber slat pergola over
//    the right half.
//  - Mariscos & Caracóis (375102314): the navy board right of the shuttered door.
//  - Centrauto (375102318, at the back of its car park): grey lettering on its white front, a red-tiled canopy.
//  - Frutaria (686629758): red letters along the shed's front band.
//  - Hortamar (990288577): the white vertical sign on its post at the guesthouse's west end.
import * as THREE from 'three';
import { Fr, paintMat, glassMat, textTex } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const inRing = ([x, z]: P, r: P[]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
/** Frame on ring edge i, n pointing out of the building; s runs to the right of someone facing the wall. */
function front(ring: P[], i: number): { F: Fr; L: number } {
  const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let F = Fr.on(a, b); if (inRing(F.W(L / 2, 0.3), ring)) F = Fr.on(b, a);
  return { F, L };
}
const ground = (cb: CB, ring: P[]) => Math.min(...ring.map((p) => cb.terrain.heightAt(p[0], p[1])));
/** A lettered panel: canvas w x h px, text lines with their size (fraction of h) and colours. */
function panel(bg: string, lines: { t: string; c: string; s: number; font?: string }[], w = 1024, h = 256): THREE.CanvasTexture {
  return textTex(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const tot = lines.reduce((s, l) => s + l.s, 0); let y = (1 - tot) * h / 2;
    for (const l of lines) {
      let px = Math.floor(l.s * h * 0.8);
      x.font = (l.font ?? '700 {px}px Arial, sans-serif').replace('{px}', String(px));
      const wd = x.measureText(l.t).width; if (wd > w * 0.94) { px = Math.floor(px * w * 0.94 / wd); x.font = (l.font ?? '700 {px}px Arial, sans-serif').replace('{px}', String(px)); }
      x.fillStyle = l.c; x.fillText(l.t, w / 2, y + l.s * h / 2); y += l.s * h;
    }
  });
}
const sign = (cb: CB, F: Fr, s: number, o: number, y: number, w: number, h: number, tex: THREE.Texture) => cb.plane(tex, F, s, o, y, w, h);

// ---- footprints (oeste-world.json, OSM / LiDAR)
const CHAVE_CAFE: P[] = [[-2770.3, 719.3], [-2767.1, 718.2], [-2768.8, 713.3], [-2766.6, 712.6], [-2765.9, 714.4], [-2763.3, 722.4], [-2768.6, 724]];
const CHAVE_TERRACE: P[] = [[-2765.9, 714.4], [-2761.7, 712.9], [-2759.2, 721.2], [-2763.3, 722.4]];
const ANDRADE: P[] = [[-2612.4, 705.3], [-2610.3, 712.2], [-2613.4, 713.1], [-2612.7, 715.5], [-2617.8, 717.1], [-2620.6, 707.8]];
const ANDRADE_ESP: P[] = [[-2620.6, 707.8], [-2621.9, 704.5], [-2613.2, 701.9], [-2612.4, 705.3]];
const MORAIS: P[] = [[-2194.6, 563.7], [-2204.6, 566.3], [-2207.5, 559.4], [-2196.8, 556.6]];
const MCD: P[] = [[-1797.7, 476.2], [-1794.1, 489.1], [-1822.7, 497.1], [-1826.3, 484.3]];
const MARISCOS: P[] = [[-2397.4, 623.4], [-2400.8, 611.9], [-2390.9, 609], [-2387.5, 620.5]];
const CENTRAUTO: P[] = [[-2435.7, 614.2], [-2446.8, 584.3], [-2431.4, 578.8], [-2419.9, 608.6], [-2420.5, 608.8], [-2423.1, 602.1], [-2429.4, 604.5], [-2426.9, 611.1]];
const FRUTARIA: P[] = [[-3086.4, 789.8], [-3078, 800.8], [-3088.5, 808.7], [-3096.9, 797.7]];
const HORTAMAR: P[] = [[-2605, 701.7], [-2604.4, 703.5], [-2598.4, 701.9], [-2598.9, 700.1], [-2591.5, 698], [-2589.9, 703.7], [-2603.9, 707.6], [-2604.4, 706.7], [-2607.7, 707.6], [-2609, 702.8]];

function chaveDOuro(cb: CB) {
  const white = paintMat('#f2f1ec', 0.7, 0), cream = paintMat('#efebe0', 0.7, 0), green = paintMat('#1f5a36', 0.6, 0.1), wood = paintMat('#6b5a48', 0.7, 0);
  const g = ground(cb, CHAVE_TERRACE), Y = (v: number) => g + v;
  // the terrace's road front is its edge 2; the canopy spans the whole footprint, open on the road side
  const { F, L } = front(CHAVE_TERRACE, 2);
  const D = 8.4;   // depth back to the café
  const H = 2.75;
  for (const s of [0.15, L - 0.15]) { cb.box(white, F, s - 0.09, s + 0.09, -0.28, -0.1, Y(-0.1), Y(H)); cb.solid(F, s - 0.09, s + 0.09, -0.28, -0.1, Y(-0.1), Y(H)); }
  cb.box(white, F, -0.05, L + 0.05, -D, 0, Y(H), Y(H + 0.14));   // flat roof slab (inward: o < 0)
  cb.box(cream, F, -0.05, L + 0.05, -0.04, 0.06, Y(H - 0.1), Y(H + 0.62));   // fascia
  // fascia lettering and the Delta logo (a red triangle on its cream tile)
  sign(cb, F, L * 0.58, 0.075, Y(H + 0.26), L * 0.72, 0.5, panel('#efebe0', [{ t: "CHAVE  D'OURO", c: '#2b2b2b', s: 0.62, font: '700 {px}px Arial Narrow, Arial, sans-serif' }], 1024, 160));
  sign(cb, F, 0.45, 0.075, Y(H + 0.26), 0.55, 0.5, textTex(128, 128, (x) => { x.fillStyle = '#efebe0'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#c8302a'; x.beginPath(); x.moveTo(64, 14); x.lineTo(118, 112); x.lineTo(10, 112); x.closePath(); x.fill(); x.fillStyle = '#efebe0'; x.font = '700 22px Arial'; x.textAlign = 'center'; x.fillText('Delta', 64, 98); }));
  // a few small tables with green chairs under it
  for (const [s, o] of [[L * 0.3, -1.8], [L * 0.72, -2.0], [L * 0.45, -4.4]]) {
    cb.box(wood, F, s - 0.35, s + 0.35, o - 0.35, o + 0.35, Y(0.7), Y(0.74)); cb.box(wood, F, s - 0.03, s + 0.03, o - 0.03, o + 0.03, Y(0), Y(0.7));
    for (const [ds, dz] of [[-0.6, 0], [0.6, 0]]) { cb.box(green, F, s + ds - 0.21, s + ds + 0.21, o + dz - 0.21, o + dz + 0.21, Y(0.42), Y(0.46)); cb.box(green, F, s + ds + (ds < 0 ? -0.21 : 0.17), s + ds + (ds < 0 ? -0.17 : 0.21), o - 0.21, o + 0.21, Y(0.46), Y(0.88)); }
  }
  // the café's own front behind (edge facing the terrace road side): dark brown doors stay the spec's; nothing more
  void CHAVE_CAFE;
}

function andrade(cb: CB) {
  const brown = paintMat('#4a3324', 0.6, 0.05), dark = paintMat('#3a3a3c', 0.7, 0.1), white = paintMat('#f2f1ec', 0.7, 0);
  const glass = glassMat('#8fa2a8');   // (clear: the photo sees the tables and curtains inside)
  const g = ground(cb, ANDRADE_ESP), Y = (v: number) => g + v;
  const { F, L } = front(ANDRADE_ESP, 1);
  const D = 3.6, H = 2.45;
  // the three open sides: timber dado, glass above, posts every ~1.5 m
  const posts = Math.max(2, Math.round(L / 1.5));
  for (let i = 0; i <= posts; i++) { const s = (L * i) / posts; cb.box(brown, F, s - 0.07, s + 0.07, -0.07, 0.07, Y(0), Y(H)); }
  cb.box(brown, F, 0, L, -0.05, 0.05, Y(0), Y(0.85)); cb.solid(F, 0, L, -0.05, 0.05, Y(0), Y(1.1));
  cb.box(glass, F, 0.05, L - 0.05, -0.02, 0.02, Y(0.85), Y(H - 0.05));
  for (const s of [0, L]) { cb.box(brown, F, s - 0.05, s + 0.05, -D, 0, Y(0), Y(0.85)); cb.box(glass, F, s - 0.02, s + 0.02, -D, -0.05, Y(0.85), Y(H - 0.05)); cb.box(brown, F, s - 0.07, s + 0.07, -D, -D + 0.07, Y(0), Y(H)); cb.solid(F, s - 0.05, s + 0.05, -D, 0, Y(0), Y(1.1)); }
  // the pitched canopy, falling to the road, and its white valance
  const roof = new THREE.BufferGeometry(); const o0 = 0.35, o1 = -D, y0 = H + 0.05, y1 = H + 0.75;   // front overhang low, back high
  roof.setAttribute('position', new THREE.Float32BufferAttribute([-0.3, y0, o0, L + 0.3, y0, o0, L + 0.3, y1, o1, -0.3, y0, o0, L + 0.3, y1, o1, -0.3, y1, o1].map((v, i) => (i % 3 === 1 ? v - H : v)), 3));
  roof.computeVertexNormals();
  // (built in the frame: x along s, z along o; cb.geo places it at s 0, o 0)
  cb.geo(dark, roof, F, 0, 0, Y(H));
  cb.box(white, F, -0.3, L + 0.3, o0 - 0.01, o0 + 0.03, Y(H - 0.22), Y(H + 0.06));
  // the café's cream fascia over it, on the café's front (its edge 5 = the esplanade's back)
  const C = front(ANDRADE, 5);
  sign(cb, C.F, C.L / 2, 0.06, Y(H + 1.35), C.L * 0.96, 0.62, panel('#e8d39a', [{ t: 'Café Pastelaria Andrade - Fabrico próprio', c: '#6b4a2a', s: 0.6, font: 'italic 700 {px}px Georgia, serif' }], 1536, 160));
}

function morais(cb: CB) {
  const pink = paintMat('#c46b84', 0.55, 0.2), white = paintMat('#f2f1ec', 0.6, 0.1);
  const g = ground(cb, MORAIS), Y = (v: number) => g + v;
  const { F, L } = front(MORAIS, 0);
  const D = 4.6, H = 3.0, s0 = -2.5, s1 = L + 0.4;
  for (const s of [s0 + 0.2, (s0 + s1) / 2, s1 - 0.2]) { cb.box(white, F, s - 0.06, s + 0.06, D - 0.12, D, Y(0), Y(H)); cb.solid(F, s - 0.06, s + 0.06, D - 0.12, D, Y(0), Y(H)); }
  cb.box(pink, F, s0, s1, 0, D, Y(H), Y(H + 0.08));
  // the corrugated front: vertical ribs on the deep pink fascia
  cb.box(pink, F, s0, s1, D, D + 0.06, Y(H - 0.55), Y(H + 0.35));
  const ribs = Math.round((s1 - s0) / 0.25); for (let i = 0; i < ribs; i++) { const s = s0 + (i + 0.5) * (s1 - s0) / ribs; cb.box(pink, F, s - 0.04, s + 0.04, D + 0.06, D + 0.1, Y(H - 0.55), Y(H + 0.35)); }
  sign(cb, F, s1 - 2.6, D + 0.11, Y(H - 0.02), 4.6, 0.7, panel('#c46b84', [{ t: 'MORAISMATT', c: '#ffffff', s: 0.62 }, { t: 'materiais de construção', c: '#ffffff', s: 0.26, font: '400 {px}px Arial, sans-serif' }], 1024, 160));
}

function mcdonalds(cb: CB) {
  const green = paintMat('#1e3a2c', 0.6, 0.1), slat = paintMat('#8a5634', 0.7, 0);
  const g = ground(cb, MCD), Y = (v: number) => g + v;
  const { F, L } = front(MCD, 3);
  const mid = L * 0.5;
  cb.box(green, F, 0, mid, 0, 0.18, Y(3.2), Y(4.35));
  sign(cb, F, mid * 0.5, 0.19, Y(3.78), Math.min(mid * 0.8, 9), 0.75, panel('#1e3a2c', [{ t: "McDonald's", c: '#ffffff', s: 0.7, font: '700 {px}px Arial, sans-serif' }], 1024, 128));
  // the pergola over the right half: beams out from the wall, slats across them
  const D = 3.0;
  for (let s = mid; s <= L; s += 3.0) cb.box(slat, F, s - 0.08, s + 0.08, 0, D, Y(3.55), Y(3.75));
  for (let o = 0.2; o <= D; o += 0.32) cb.box(slat, F, mid, L, o - 0.05, o + 0.05, Y(3.75), Y(3.85));
  for (const s of [mid + 0.2, L - 0.2]) cb.box(slat, F, s - 0.1, s + 0.1, D - 0.2, D, Y(0), Y(3.55));
}

function smallSigns(cb: CB) {
  { // Mariscos & Caracóis: navy board, right of the door
    const g = ground(cb, MARISCOS), { F, L } = front(MARISCOS, 3);
    cb.box(paintMat('#1e2433', 0.6, 0.1), F, L * 0.62 - 1.35, L * 0.62 + 1.35, 0, 0.04, g + 2.2, g + 2.95);
    sign(cb, F, L * 0.62, 0.045, g + 2.575, 2.66, 0.71, panel('#1e2433', [{ t: 'MARISCOS & CARACÓIS', c: '#e0392b', s: 0.34 }, { t: 'VENDA DIRECTA AO PÚBLICO, VIVOS OU COZINHADOS', c: '#ffffff', s: 0.16, font: '400 {px}px Arial, sans-serif' }, { t: 'TAKE AWAY', c: '#f2c94c', s: 0.3 }], 1024, 272));
  }
  { // Centrauto: the white workshop at the back of its car park (375102318; matched on the 2023 photo from the Street
    // View camera's spot: 375102319 is only its south-east corner block): grey lettering high on its front, a red-tiled
    // pent canopy over the entrance
    const g = ground(cb, CENTRAUTO), { F, L } = front(CENTRAUTO, 7);
    sign(cb, F, L * 0.45, 0.05, g + 4.45, Math.min(L * 0.7, 5), 0.6, panel('#ecebe6', [{ t: 'centrauto', c: '#4a4a4a', s: 0.7, font: '700 {px}px Arial, sans-serif' }], 1024, 140));
    const tile = paintMat('#b4553a', 0.8, 0), post = paintMat('#f2f1ec', 0.7, 0);
    const s0 = L * 0.45 - 1.6, s1 = L * 0.45 + 1.6;
    cb.box(tile, F, s0, s1, 0, 1.2, g + 2.75, g + 2.9); cb.box(tile, F, s0, s1, 1.1, 1.25, g + 2.6, g + 2.9);
    for (const s of [s0 + 0.1, s1 - 0.1]) cb.box(post, F, s - 0.06, s + 0.06, 1.05, 1.17, g, g + 2.75);
  }
  { // Frutaria: red letters along the front band
    const g = ground(cb, FRUTARIA), { F, L } = front(FRUTARIA, 1);
    sign(cb, F, L / 2, 0.05, g + 2.45, Math.min(L * 0.7, 8), 0.6, panel('#e6e6e2', [{ t: 'F R U T A R I A', c: '#c8302a', s: 0.75, font: '900 {px}px Arial Black, Arial, sans-serif' }], 1024, 110));
  }
  { // Hortamar: the vertical sign on its post at the west end
    const g = ground(cb, HORTAMAR), { F } = front(HORTAMAR, 9);
    const white = paintMat('#f2f2f0', 0.5, 0.1), grey = paintMat('#8a8d90', 0.5, 0.4);
    cb.box(grey, F, 0.3, 0.42, 1.2, 1.32, g, g + 5.2); cb.solid(F, 0.3, 0.42, 1.2, 1.32, g, g + 2);
    cb.box(white, F, 0.08, 0.64, 1.32, 1.4, g + 2.6, g + 5.0);   // facing the road, as in the photo
    const t = textTex(128, 512, (x) => { x.fillStyle = '#f2f2f0'; x.fillRect(0, 0, 128, 512); x.fillStyle = '#4a5060'; x.font = '700 50px Arial'; x.textAlign = 'center'; 'HORTAMAR'.split('').forEach((ch, i) => x.fillText(ch, 64, 58 + i * 58)); });
    cb.plane(t, F, 0.36, 1.41, g + 3.8, 0.5, 2.3);
  }
}

function build(cb: CB) { chaveDOuro(cb); andrade(cb); morais(cb); mcdonalds(cb); smallSigns(cb); }

const mod: RefModule = { name: 'en125-shops', ids: [1300740789, 990288576], build };
export default mod;
