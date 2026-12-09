// 705776591 at the corner of Rua da Barquinha (audit round 28, 9 Dec 2026; Google Street View at the real pano
// (-1196.3, -135.6) looking 357, 2026-05, reference only; data/sv-look r28_16). The game drew a plain grey wall with one
// modern window. Street View: cream render over a dark grey marble base (~0.75 m); every opening sits in a salmon-pink
// panel running from the base up to the first-floor slab, whose edge is a pink band; barred windows, a barred glazed
// door with a small azulejo over it; the corner beyond striped in vertical pink bands. Two fronts, both facing south.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat } from './kit';

const RING: P[] = [[-1189.3, -140.6], [-1196.1, -139], [-1205, -140.4], [-1198, -174.6]];

function build(cb: CB) {
  const pink = paintMat('#e4907a', 0.85, 0), fr = { c: '#3a3d40', w: 0.05 }, eave = 6.2;
  const bars = (s: number, w: number): Opening => ({ kind: 'win', s, w, y0: 1.0, h: 1.25, col: '#5a5e62', fill: 'bars', frame: fr });
  const base = { y: 0.75, m: mats.stone('#4a4e52') };
  // west part (a at the west end)
  const P2 = (s0: number, s1: number) => ({ y0: 0.75, y1: 2.9, c: '#e4907a', s0, s1, p: 0.01 });
  const w = house(cb, { a: [-1205, -140.4], b: [-1196.1, -139], ring: RING, eave, wall: mats.plaster('#ece4cc'), base, bands: [P2(0.85, 1.95), P2(4.0, 5.2), P2(7.9, 8.9)],
    openings: [bars(1.4, 1.0), bars(4.6, 1.1), { kind: 'door', s: 8.4, w: 0.85, y0: 0.05, h: 2.3, col: '#c9ccce', fill: 'bars', frame: fr },
      { kind: 'win', s: 2.0, w: 1.2, y0: 4.0, h: 1.2, col: '#efefeb', frame: { c: '#f4f4f1', w: 0.08 }, shutter: 0.8 }, { kind: 'win', s: 6.5, w: 1.2, y0: 4.0, h: 1.2, col: '#efefeb', frame: { c: '#f4f4f1', w: 0.08 }, shutter: 0.8 }],
    balconies: [{ s0: 0.2, s1: 8.8, y: 2.9, d: 1.0, rail: '#2a2c2e', edge: '#e4907a' }] });
  cb.box(paintMat('#3a6ab0', 0.5, 0.1), w.F, 8.2, 8.6, 0.02, 0.03, w.g + 2.4, w.g + 2.8);
  // east part (a at the corner with the west part)
  const e = house(cb, { a: [-1196.1, -139], b: [-1189.3, -140.6], ring: RING, mass: false, roof: false, eave, wall: mats.plaster('#ece4cc'), base, bands: [P2(0.0, 1.2)],
    openings: [bars(0.6, 1.1)], balconies: [{ s0: 0.1, s1: 1.4, y: 2.9, d: 1.0, rail: '#2a2c2e', edge: '#e4907a' }] });
  for (let s = 1.8; s < 6.8; s += 0.55) cb.box(pink, e.F, s, s + 0.25, 0, 0.02, e.g + 0.75, e.g + eave);
}

const mod: RefModule = { name: 'audit-r28', ids: [705776591], build };
export default mod;
