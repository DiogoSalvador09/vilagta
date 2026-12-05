// Rua Doutor Teófilo Braga: the pastel apartment blocks with red pilaster strips, from Ricardo's photo folder (Street
// View 2026-05): OSM 1537677064 (peach), 1537677065 (cream over a pinkish ground floor), 1537677067 (yellow, with the
// Centro Médico Cidade Real and the "O Metro e Meia" haberdashery), 263129378, 263129379 and 263129380 (yellow). Each: a marble
// dado; a cream band over the ground floor; white-framed windows with white roller shutters in stone surrounds; a
// pair of narrow red pilaster strips running up the facade; small balconies with dark-green railings on cream slabs;
// an arched stair entrance with a glazed white door.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

type Blk = { id: number; a: P; b: P; ring: P[]; col: string; nf: number; ent: number; strips: number[]; shops?: 'med' };
const BLKS: Blk[] = [
  { id: 1537677064, a: [-411.1, 222.9], b: [-394.4, 217.7], ring: [[-408.2, 234.4], [-411.1, 222.9], [-394.4, 217.7], [-390.9, 229.7]], col: '#f0c0a4', nf: 4, ent: 0.68, strips: [0.08, 0.2] },
  { id: 1537677065, a: [-423.4, 225.9], b: [-417.4, 249.7], ring: [[-408.2, 234.4], [-407.6, 237.1], [-405.2, 246.6], [-407.8, 247.3], [-417.4, 249.7], [-423.4, 225.9], [-411.1, 222.9]], col: '#f2e6cc', nf: 3, ent: 0.45, strips: [] },
  { id: 1537677067, a: [-362.1, 235.7], b: [-357.1, 252.9], ring: [[-362.1, 235.7], [-357.1, 252.9], [-369.5, 256.0], [-372.9, 244.3], [-374.2, 238.2], [-374.2, 238.0]], col: '#f0d898', nf: 3, ent: 0.55, strips: [0.2, 0.88], shops: 'med' },
  { id: 263129378, a: [-432.5, 188.3], b: [-428.1, 205.5], ring: [[-420.5, 185.2], [-419.5, 189.0], [-416.1, 202.5], [-428.1, 205.5], [-432.5, 188.3]], col: '#f2e2b4', nf: 4, ent: 0.3, strips: [0.62, 0.86] },
  { id: 263129380, a: [-438.9, 164.0], b: [-426.4, 161.0], ring: [[-434.2, 182.7], [-438.9, 164.0], [-426.4, 161.0], [-422.9, 175.2], [-422.0, 179.7]], col: '#f2e2b4', nf: 4, ent: 0.22, strips: [0.0] },
  { id: 263129379, a: [-365.7, 222.7], b: [-362.1, 235.7], ring: [[-394.4, 217.7], [-378.2, 213.7], [-365.7, 222.7], [-362.1, 235.7], [-374.2, 238.0], [-374.9, 238.2], [-377.0, 231.3], [-382.3, 228.3], [-390.7, 230.2], [-390.9, 229.7]], col: '#f0d49a', nf: 3, ent: 0.5, strips: [0.6, 0.8] },
];
function fr(a: P, b: P, r: P[]) { try { return front(a, b, r); } catch { return front(b, a, r); } }

function build(cb: CB) {
  const gl = glassMat(), wp = paintMat('#f6f6f3', 0.6, 0), shut = paintMat('#ecece8', 0.5, 0), stone = paintMat('#e8e2d4', 0.6, 0);
  const red = paintMat('#c04a2c', 0.7, 0), green = paintMat('#2f5e4c', 0.5, 0.3), marble = paintMat('#e4e2dc', 0.3, 0.05), cream = paintMat('#f4ecd8', 0.8, 0);
  const G = 3.0, FL = 2.85;
  for (const k of BLKS) {
    const { F, L } = fr(k.a, k.b, k.ring), g = cb.base(k.ring), Y = (v: number) => g + v, H = G + k.nf * FL + 0.3;
    const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
    const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
    const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const p = S(e0), q = S(e1); cb.box(m, F, Math.min(p, q), Math.max(p, q), o0, o1, Y(y0), Y(y1)); };
    cb.mass(paintMat(k.col, 0.9, 0), k.ring, Y(-0.5), Y(H));
    box(mats.plaster(k.col), 0, L, -0.02, 0.02, -0.3, H);
    box(marble, 0, L, 0, 0.05, -0.3, 0.6);
    box(cream, 0, L, 0, 0.1, G - 0.15, G + 0.1);
    box(wp, -0.05, L + 0.05, 0, 0.18, H - 0.2, H);
    for (const f of k.strips) for (const d of [0, 0.32]) box(red, L * f + d, L * f + d + 0.2, 0, 0.06, 0.6, H - 0.2);
    const ec = L * k.ent, avoid = (e: number) => Math.abs(e - ec) < 1.4 || k.strips.some((f) => e > L * f - 0.9 && e < L * f + 1.4);
    const win = (c: number, w: number, y0: number, y1: number) => { box(stone, c - w / 2 - 0.12, c + w / 2 + 0.12, 0, 0.07, y0 - 0.12, y1 + 0.1); box(gl, c - w / 2, c + w / 2, 0.05, 0.08, y0, y1); box(shut, c - w / 2, c + w / 2, 0.07, 0.1, y0 + (y1 - y0) * 0.4, y1); };
    // the arched entrance
    box(marble, ec - 0.9, ec + 0.9, 0, 0.08, -0.3, 2.6);
    box(wp, ec - 0.6, ec + 0.6, 0.06, 0.1, 0, 2.3); box(gl, ec - 0.45, ec + 0.45, 0.1, 0.12, 0.2, 2.2);
    { const [x, z] = F.W(S(ec), 0.09); cb.b.add(marble, new THREE.CylinderGeometry(0.9, 0.9, 0.08, 16, 1, false, 0, Math.PI), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)).setPosition(x, Y(2.6), z)); }
    // ground floor
    if (k.shops === 'med') {
      const mk = (w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, Hh: number) => void) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.6, map: textTex(Math.round(w * 128), Math.round(h * 128), (x) => draw(x, Math.round(w * 128), Math.round(h * 128))) }); cb.b.setUV(m, 1, true); return m; };
      const put = (m: THREE.Material, c: number, y: number, w: number, h: number) => { const [x, z] = F.W(S(c), 0.11); cb.b.add(m, new THREE.BoxGeometry(w, h, 0.02), new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, Y(y), z)); };
      // left: the haberdashery's two display windows
      for (const [c, w] of [[1.4, 1.6], [4.2, 3.0]] as [number, number][]) { box(stone, c - w / 2 - 0.12, c + w / 2 + 0.12, 0, 0.07, 0.65, 2.55); put(mk(w, 1.7, (x, W, Hh) => { x.fillStyle = '#d8ccb4'; x.fillRect(0, 0, W, Hh); for (let i = 0; i < 40; i++) { x.fillStyle = ['#6a4a2a', '#2a2a2a', '#b88a4a', '#8a6a4a'][i % 4]; x.fillRect((i * 37) % W, (i * 53) % Hh, 6 + (i % 5) * 4, 20 + (i % 7) * 6); } if (w < 2) { x.fillStyle = '#3a2a1a'; x.font = `italic bold ${W * 0.16}px Georgia`; x.textAlign = 'center'; x.fillText('O Metro', W / 2, Hh * 0.45); x.fillText('e Meia', W / 2, Hh * 0.62); } }), c, 1.6, w, 1.7); }
      // right: the clinic
      const c0 = ec + 1.4, c1 = L - 0.6;
      put(mk(c1 - c0, 0.35, (x, W, Hh) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#1a4a9a'; x.font = `bold ${Hh * 0.6}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CENTRO MÉDICO CIDADE REAL', W / 2, Hh * 0.55); }), (c0 + c1) / 2, 2.75, c1 - c0, 0.35);
      for (const c of [c0 + 1.0, c1 - 1.2]) win(c, 1.6, 0.9, 2.4);
      // steps up to the entrance
      for (let s = 0; s < 4; s++) box(marble, ec - 0.8, ec + 0.8, 0, 1.2 - s * 0.3, -0.3, 0.15 * (s + 1) - 0.3);
    } else {
      for (let e = 1.2; e < L - 0.8; e += 2.6) if (!avoid(e)) win(e, 1.2, 1.0, 2.3);
      for (let e = 1.6; e < L - 0.8; e += 5.2) if (!avoid(e)) box(paintMat('#d8d8d4', 0.5, 0.2), e - 0.6, e + 0.6, 0.05, 0.08, 0.15, 0.45);
    }
    // upper floors
    for (let f = 0; f < k.nf; f++) {
      const y0 = G + f * FL;
      let i = 0;
      for (let e = 1.2; e < L - 0.8; e += 2.6, i++) {
        if (k.strips.some((s) => e > L * s - 0.9 && e < L * s + 0.9)) continue;
        win(e, 1.2, y0 + 0.8, y0 + 2.2);
        if ((i + f) % 3 === 0) {
          box(cream, e - 1.0, e + 1.0, 0, 0.75, y0 + 0.55, y0 + 0.7); cb.solid(F, Math.min(S(e - 1), S(e + 1)), Math.max(S(e - 1), S(e + 1)), 0, 0.75, Y(y0 + 0.55), Y(y0 + 1.6));
          box(green, e - 1.0, e + 1.0, 0.7, 0.74, y0 + 1.55, y0 + 1.6);
          for (let r = e - 0.98; r <= e + 0.98; r += 0.12) box(green, r, r + 0.02, 0.71, 0.73, y0 + 0.7, y0 + 1.55);
        }
      }
    }
  }
}

const mod: RefModule = { name: 'teofilo-pastel-blocks', ids: BLKS.map((b) => b.id), build };
export default mod;
