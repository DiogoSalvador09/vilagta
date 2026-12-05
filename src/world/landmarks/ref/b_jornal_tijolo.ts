// Rua Jornal do Algarve, the newer blocks of flats round the courtyards (OSM 717580262..717580269), from Ricardo's
// photo folder (Street View 2026-05). Four storeys faced in salmon-orange brick; windows with white roller shutters and
// a white diamond grille over the lower panes; balconies on white slabs with white diamond-lattice rails, the bay
// behind rendered white, some with striped awnings or an orange woven privacy screen; a white coping.
import * as THREE from 'three';
import { paintMat, textTex, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

// (265, 266, 267, 269 across the courtyard are b_rota_casa's)
const IDS = [717580262, 717580263, 717580264, 717580268];
const FL = 2.9, NF = 4, EAVE = NF * FL + 0.4;

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const brickTex = () => rep(textTex(256, 256, (x) => {
  x.fillStyle = '#e9d8c6'; x.fillRect(0, 0, 256, 256);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let row = 0; row < 16; row++) for (let c = -1; c < 5; c++) {
    const v = r() * 18 - 9; x.fillStyle = `rgb(${228 + v},${160 + v * 0.8},${118 + v * 0.6})`;
    x.fillRect(c * 64 + (row % 2) * 32 + 1, row * 16 + 1, 62, 14);
  }
}));
const lattice = (bg: string | null) => rep(textTex(64, 64, (x) => {
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 64, 64); } else x.clearRect(0, 0, 64, 64);
  x.strokeStyle = '#f4f4f1'; x.lineWidth = 4;
  x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.moveTo(32, -32); x.lineTo(96, 32); x.moveTo(-32, 32); x.lineTo(32, 96); x.moveTo(32, 96); x.lineTo(96, 32); x.moveTo(-32, 32); x.lineTo(32, -32); x.stroke();
}));
const awningTex = () => rep(textTex(64, 16, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f1e4c4' : '#e0a04e'; x.fillRect(i * 8, 0, 8, 16); } }));

function build(cb: CB, rings: Map<number, P[]>) {
  const brick = new THREE.MeshStandardMaterial({ map: brickTex(), roughness: 0.85 }); cb.b.setUV(brick, 1.0);
  const white = paintMat('#f4f3ef', 0.85, 0), shut = paintMat('#f1f0ec', 0.55, 0), gl = glassMat();
  const rail = new THREE.MeshStandardMaterial({ map: lattice(null), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }); cb.b.setUV(rail, 1, true);
  const screen = new THREE.MeshStandardMaterial({ map: lattice('#d98c4a'), side: THREE.DoubleSide, roughness: 0.9 }); cb.b.setUV(screen, 1, true);
  const grille = new THREE.MeshStandardMaterial({ map: lattice(null), transparent: true, alphaTest: 0.4, roughness: 0.6 }); cb.b.setUV(grille, 1, true);
  const awn = new THREE.MeshStandardMaterial({ map: awningTex(), side: THREE.DoubleSide, roughness: 0.9 }); cb.b.setUV(awn, 1, true);
  const plane = (m: THREE.Material, F: ReturnType<typeof front>['F'], s0: number, s1: number, o: number, y0: number, y1: number, tile: number) => {
    const w = s1 - s0, h = y1 - y0, pg = new THREE.PlaneGeometry(w, h), uv = pg.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * w) / tile, (uv.getY(k) * h) / tile);
    const [x, z] = F.W((s0 + s1) / 2, o); cb.b.add(m, pg, new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, (y0 + y1) / 2, z));
  };
  let k = 0;
  for (const id of IDS) {
    const ring = rings.get(id); if (!ring) continue;
    const g = cb.base(ring), Y = (v: number) => g + v;
    cb.mass(brick, ring, Y(-0.5), Y(EAVE));
    for (let e = 0; e < ring.length; e++) {
      const a = ring[e], b = ring[(e + 1) % ring.length];
      let F: ReturnType<typeof front>['F'], L: number;
      try { ({ F, L } = front(a, b, ring)); } catch { try { ({ F, L } = front(b, a, ring)); } catch { continue; } }
      cb.box(brick, F, 0, L, -0.02, 0.02, Y(-0.3), Y(EAVE));
      cb.box(white, F, -0.05, L + 0.05, -0.05, 0.12, Y(EAVE), Y(EAVE + 0.15));
      if (L < 6) continue;
      const n = Math.max(1, Math.round(L / 4.3)), W = L / n;
      for (let i = 0; i < n; i++, k++) {
        const c = i * W + W / 2, balc = n > 1 && (k % 3 === 1) && L > 10;
        for (let f = 0; f < NF; f++) {
          const y0 = f * FL;
          if (balc && f > 0) {
            // a balcony bay: white render behind, a slab, the lattice rail, an awning or a screen
            cb.box(white, F, c - 1.6, c + 1.6, 0.025, 0.035, Y(y0), Y(y0 + FL));
            cb.box(gl, F, c - 0.9, c + 0.9, 0.035, 0.05, Y(y0 + 0.1), Y(y0 + 2.2));
            cb.box(shut, F, c - 0.9, c + 0.9, 0.035, 0.06, Y(y0 + 1.6), Y(y0 + 2.2));
            cb.box(white, F, c - 1.65, c + 1.65, 0, 1.2, Y(y0 - 0.15), Y(y0 + 0.05));
            const kind = (k * 7 + f * 3) % 5;
            plane(kind === 1 ? screen : rail, F, c - 1.6, c + 1.6, 1.15, Y(y0 + 0.05), Y(y0 + 1.05), 0.5);
            cb.box(white, F, c - 1.6, c + 1.6, 1.12, 1.2, Y(y0 + 1.03), Y(y0 + 1.08));
            if (kind === 0 || kind === 3) {
              const sh = new THREE.BufferGeometry(), P3 = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, Y(y), z]; };
              const q = [P3(c - 1.6, 0.05, y0 + FL - 0.1), P3(c + 1.6, 0.05, y0 + FL - 0.1), P3(c + 1.6, 1.1, y0 + FL - 1.0), P3(c - 1.6, 1.1, y0 + FL - 1.0)];
              sh.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((j) => q[j]), 3));
              sh.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 4, 0, 4, 1, 0, 0, 4, 1, 0, 1], 2)); sh.computeVertexNormals();
              cb.b.add(awn, sh);
            }
          } else {
            // a window: white frame and sill, roller shutter, the diamond grille on the lower panes
            const w = f === 0 ? 1.1 : 1.0;
            cb.box(white, F, c - w / 2 - 0.08, c + w / 2 + 0.08, 0.02, 0.05, Y(y0 + 0.85), Y(y0 + 2.25));
            cb.box(white, F, c - w / 2 - 0.12, c + w / 2 + 0.12, 0.0, 0.1, Y(y0 + 0.8), Y(y0 + 0.88));
            cb.box(gl, F, c - w / 2, c + w / 2, 0.02, 0.055, Y(y0 + 0.9), Y(y0 + 2.15));
            cb.box(shut, F, c - w / 2, c + w / 2, 0.02, 0.065, Y(y0 + 1.45), Y(y0 + 2.15));
            plane(grille, F, c - w / 2, c + w / 2, 0.07, Y(y0 + 0.9), Y(y0 + 1.45), 0.3);
          }
        }
      }
    }
  }
}

const mod: RefModule = {
  name: 'jornal-tijolo', ids: IDS,
  build: (cb: CB) => build(cb, RINGS),
};
export default mod;

// the plots, from the town plan (x, z in m)
const RINGS = new Map<number, P[]>([
  [717580262, [[147.2, 433.2], [132.2, 437.3], [128.7, 424.7], [143.8, 420.7]]],
  [717580263, [[132.2, 437.3], [115.5, 441.9], [111.8, 429.2], [128.7, 424.7]]],
  [717580264, [[115.5, 441.9], [98.4, 446.6], [95.0, 433.8], [111.8, 429.2]]],
  [717580265, [[124.4, 474.1], [107.3, 478.8], [103.9, 466.0], [120.8, 461.3]]],
  [717580266, [[141.1, 469.5], [124.4, 474.1], [120.8, 461.3], [137.7, 456.9]]],
  [717580267, [[156.1, 465.4], [141.1, 469.5], [137.7, 456.9], [152.7, 452.9]]],
  [717580268, [[98.4, 446.6], [101.0, 456.2], [87.8, 459.7], [81.8, 437.3], [95.0, 433.8]]],
  [717580269, [[101.0, 456.2], [103.9, 466.0], [107.3, 478.8], [94.3, 482.2], [87.8, 459.7]]],
]);
