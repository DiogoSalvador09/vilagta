// Four 1970s blocks of flats around Praceta Alves Redol and Praceta António Bandeira Cabrita, from Ricardo's photo
// folder (Street View 2026-05). Four storeys each.
//  - OSM 377158062 (south front): salmon-pink with white bands; balcony slabs edged in navy; a glazed entrance under a
//    blue canopy; the ground floor white with salmon panels round the windows.
//  - OSM 377158121 (east front): white, the balconies glazed in as white aluminium sun rooms; the ground floor in a pink
//    band over a navy base.
//  - OSM 377158122 (south front): grey render with white piers; white balconies with black railings; a base of buff tiles.
//  - OSM 377158066 (south front): white with balcony fronts of green patterned azulejos and chequered beige-and-grey
//    panels round the windows.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type FF = ReturnType<typeof front>['F'];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }
const FLR = 2.9, NF = 4, H = NF * FLR + 0.4;

function build(cb: CB) {
  const wp = paintMat('#f6f6f3', 0.6, 0), gl = glassMat(), shut = paintMat('#ecece8', 0.5, 0), navy = paintMat('#1f2e5a', 0.6, 0), black = paintMat('#26282a', 0.5, 0.4);
  const roll = (F: FF, s: number, w: number, y0: number, y1: number, Y: (v: number) => number) => {
    cb.box(gl, F, s - w / 2, s + w / 2, 0, 0.03, Y(y0), Y(y1));
    cb.box(shut, F, s - w / 2, s + w / 2, 0.02, 0.06, Y(y0 + (y1 - y0) * 0.4), Y(y1));
    cb.box(wp, F, s - w / 2 - 0.08, s + w / 2 + 0.08, 0, 0.1, Y(y0 - 0.08), Y(y0));
  };
  const tex = (draw: (x: CanvasRenderingContext2D) => void, sc: number) => { const t = textTex(64, 64, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }); cb.b.setUV(m, sc); return m; };
  const block = (ring: P[], a: P, b: P, wallC: string, fn: (F: FF, L: number, Y: (v: number) => number) => void) => {
    const { F, L } = fr(a, b, ring), g = cb.base(ring), Y = (v: number) => g + v;
    cb.mass(paintMat(wallC, 0.9, 0), ring, Y(-0.5), Y(H));
    cb.box(mats.plaster(wallC), F, 0, L, -0.02, 0.02, Y(-0.3), Y(H));
    cb.box(wp, F, -0.05, L + 0.05, 0, 0.2, Y(H - 0.25), Y(H));
    fn(F, L, Y);
  };
  const balcony = (F: FF, s0: number, s1: number, y0: number, Y: (v: number) => number, face: THREE.Material, edge: THREE.Material | null, depth = 1.1) => {
    cb.box(wp, F, s0, s1, 0, depth, Y(y0 - 0.15), Y(y0));
    if (edge) cb.box(edge, F, s0, s1, depth, depth + 0.02, Y(y0 - 0.15), Y(y0));
    cb.box(face, F, s0, s1, depth - 0.08, depth, Y(y0), Y(y0 + 1.0));
    cb.box(face, F, s0, s0 + 0.08, 0, depth, Y(y0), Y(y0 + 1.0)); cb.box(face, F, s1 - 0.08, s1, 0, depth, Y(y0), Y(y0 + 1.0));
    cb.solid(F, s0, s1, 0, depth, Y(y0 - 0.15), Y(y0 + 1.0));
  };
  // ---- 062 ----
  block([[-51.4, 606.6], [-36.8, 603.0], [-33.9, 614.1], [-48.7, 617.9]], [-48.7, 617.9], [-33.9, 614.1], '#eab0a0', (F, L, Y) => {
    cb.box(mats.plaster('#f4f2ee'), F, 0, L, 0, 0.03, Y(-0.3), Y(FLR));
    for (const s of [1.6, 5.0, L - 1.6]) { cb.box(paintMat('#e8a898', 0.8, 0), F, s - 1.0, s + 1.0, 0.03, 0.05, Y(0.7), Y(2.5)); roll(F, s, 1.3, 0.9, 2.3, (v) => Y(v) + 0.0); }
    const e = L * 0.55; cb.box(gl, F, e - 0.9, e + 0.9, 0, 0.05, Y(0), Y(2.4)); cb.box(paintMat('#3a6ac0', 0.5, 0.2), F, e - 1.2, e + 1.2, 0, 1.0, Y(2.5), Y(2.65));
    for (let f = 1; f < NF; f++) {
      const y0 = f * FLR;
      cb.box(wp, F, 0, L, 0, 0.05, Y(y0 - 0.2), Y(y0));
      for (const s of [1.6, 5.0, L - 1.6]) roll(F, s, 1.2, y0 + 0.9, y0 + 2.3, Y);
      balcony(F, 0.2, 3.6, y0, Y, wp, navy); balcony(F, L * 0.62, L - 0.2, y0, Y, wp, navy);
    }
  });
  // ---- 121 ----
  block([[-102.1, 605.5], [-99.0, 617.8], [-109.3, 620.4], [-112.4, 608.1]], [-102.1, 605.5], [-99.0, 617.8], '#f4f4f0', (F, L, Y) => {
    cb.box(paintMat('#e8c0b8', 0.8, 0), F, 0, L, 0, 0.03, Y(0.4), Y(FLR - 0.2)); cb.box(navy, F, 0, L, 0, 0.04, Y(-0.3), Y(0.4));
    for (let s = 1.2; s < L - 0.6; s += 1.9) roll(F, s, 1.1, 0.9, 2.2, Y);
    for (let f = 1; f < NF; f++) {
      const y0 = f * FLR;
      for (const [s0, s1] of [[0.3, L * 0.45], [L * 0.55, L - 0.3]]) {
        cb.box(wp, F, s0, s1, 0, 1.2, Y(y0 - 0.15), Y(y0 + 0.95));
        cb.box(gl, F, s0, s1, 1.15, 1.18, Y(y0 + 0.95), Y(y0 + 2.6));
        for (let s = s0; s <= s1 + 0.01; s += (s1 - s0) / 5) cb.box(wp, F, s - 0.04, s + 0.04, 1.15, 1.2, Y(y0 + 0.95), Y(y0 + 2.6));
        cb.box(wp, F, s0, s1, 1.15, 1.2, Y(y0 + 1.7), Y(y0 + 1.75));
        cb.box(paintMat('#e8e4dc', 0.7, 0), F, s0, s1, 1.13, 1.15, Y(y0 + 1.75), Y(y0 + 2.55));
        cb.box(wp, F, s0, s1, 0, 1.2, Y(y0 + 2.6), Y(y0 + 2.75));
        cb.solid(F, s0, s1, 0, 1.2, Y(y0 - 0.15), Y(y0 + 2.75));
      }
    }
  });
  // ---- 122 ----
  block([[-99.0, 617.8], [-95.7, 630.5], [-106.2, 633.1], [-109.3, 620.4]], [-106.2, 633.1], [-95.7, 630.5], '#a8a8a8', (F, L, Y) => {
    cb.box(mats.tiles('#e4d8bc', 0.5), F, 0, L, 0, 0.03, Y(-0.3), Y(0.7));
    const west = F.W(1, 0)[0] > F.W(0, 0)[0], W = (e: number) => (west ? e : L - e);
    for (const e of [L * 0.5]) { const s = W(e); cb.box(mats.plaster('#f4f4f0'), F, s - 0.3, s + 0.3, 0, 0.1, Y(-0.3), Y(H)); }
    for (const e of [L * 0.62, L * 0.92]) { const s = W(e), s0 = Math.min(W(e - 1.3), W(e + 1.3)), s1 = Math.max(W(e - 1.3), W(e + 1.3)); for (let f = 1; f < NF; f++) { const y0 = f * FLR; balcony(F, s0, s1, y0, Y, wp, null, 1.0); for (let r = s0 + 0.1; r < s1; r += 0.12) cb.box(black, F, r, r + 0.02, 0.95, 0.98, Y(y0 + 0.2), Y(y0 + 1.0)); cb.box(gl, F, s - 0.6, s + 0.6, 0, 0.03, Y(y0 + 0.1), Y(y0 + 2.3)); } }
    for (let f = 0; f < NF; f++) { const y0 = f * FLR; const s = W(L * 0.2); cb.box(gl, F, s - 0.6, s + 0.6, 0, 0.03, Y(y0 + 1.4), Y(y0 + 1.9)); cb.box(wp, F, s - 0.7, s + 0.7, 0, 0.06, Y(y0 + 1.35), Y(y0 + 1.4)); }
    roll(F, W(L * 0.75), 1.2, 0.9, 2.2, Y);
  });
  // ---- 066 ----
  const az = tex((x) => { x.fillStyle = '#e8eee4'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#2a7a4a'; x.lineWidth = 3; x.strokeRect(0, 0, 32, 32); x.strokeRect(32, 32, 32, 32); x.strokeRect(32, 0, 32, 32); x.strokeRect(0, 32, 32, 32); x.fillStyle = '#3a8a5a'; for (const [cx, cy] of [[16, 16], [48, 48], [48, 16], [16, 48]]) { x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill(); x.fillStyle = '#e8eee4'; x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill(); x.fillStyle = '#3a8a5a'; } }, 0.6);
  const cheq = tex((x) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#c8b894' : '#8a8a86'; x.fillRect(i * 32, j * 32, 32, 32); } }, 1.4);
  block([[-2.4, 594.2], [15.3, 589.6], [18.3, 600.6], [0.5, 605.4]], [0.5, 605.4], [18.3, 600.6], '#f6f6f3', (F, L, Y) => {
    for (const s of [L * 0.3, L * 0.7]) {
      for (let f = 0; f < NF; f++) {
        const y0 = f * FLR;
        cb.box(cheq, F, s - 1.4, s + 1.4, 0, 0.03, Y(y0 + 0.4), Y(y0 + 2.6));
        roll(F, s - 0.6, 0.9, y0 + 0.9, y0 + 2.2, Y); roll(F, s + 0.7, 0.9, y0 + 0.9, y0 + 2.2, Y);
        if (f > 0) balcony(F, s - 1.6, s + 1.6, y0 - 0.05, Y, az, null, 0.9);
      }
    }
    cb.box(gl, F, L * 0.5 - 0.8, L * 0.5 + 0.8, 0, 0.04, Y(0), Y(2.4));
  });
}

const mod: RefModule = { name: 'redol-blocks', ids: [377158062, 377158121, 377158122, 377158066], build };
export default mod;
