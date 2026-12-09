// The "DIANA, LDA." industrial unit on Rua Dâmaso Nascimento (700297471), from Google Street View at the real pano
// (-260.6, -503.2) looking 75 (2026-05, reference only; data/sv-look r27_8; random audit round 27, 9 Dec 2026). The
// game drew a grey wall with two tall arched windows. Street View: cream split-face block below, the top ~2.3 m clad
// in blue corrugated sheet carrying the name in dark blue capitals at its north end; blue pilaster strips; two rows of
// small dark windows; an open loading bay in the middle; in front, low white walls with blue vertical-bar railings
// and a white single-storey annex with a grey double steel door at the south end.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats, type Opening } from './facade';
import { paintMat, textTex } from './kit';
import { gardenWall, tilesAt } from './en125Kit';

const RING: P[] = [[-229.7, -535.5], [-221.8, -508.1], [-233.7, -504.7], [-247.6, -500.7], [-255.7, -528.6]];

function build(cb: CB) {
  const stripes = textTex(64, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3a68a6' : '#4a7cba'; x.fillRect(0, i * 8, 64, 8); } });
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping;
  const dk = { c: '#5a5e62', w: 0.06 }, win = (s0: number, s1: number, y0: number, h: number): Opening => ({ kind: 'win', s: (s0 + s1) / 2, w: s1 - s0, y0, h, col: '#2c3136', fill: 'glass', cols: Math.max(1, Math.round((s1 - s0) / 0.9)), rows: 1, frame: dk });
  const h = house(cb, { a: [-255.7, -528.6], b: [-247.6, -500.7], ring: RING, eave: 7.8, wall: tilesAt('#e8e0cc', 0.3),
    bands: [{ y0: 5.5, y1: 7.8, c: '#3f6fae', mat: new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.5, metalness: 0.4 }) }],
    openings: [win(13.1, 14.3, 4.2, 0.7), win(16.6, 18.4, 4.2, 0.7), win(20.5, 22.3, 4.2, 0.7), win(22.9, 23.3, 4.2, 0.7), win(24.0, 25.8, 4.2, 0.7),
      win(13.1, 14.3, 1.3, 1.0), win(16.6, 18.4, 1.3, 1.0), win(24.0, 25.7, 1.3, 1.0),
      { kind: 'door2', s: 21.45, w: 3.9, y0: 0.05, h: 3.6, col: '#2a2c2e', fill: 'plain', frame: { c: '#3f6fae', w: 0.12 }, depth: 4 }] });
  for (const s of [15.5, 19.5, 23.4, 27.5, 31.7]) cb.box(paintMat('#3f6fae', 0.6, 0.2), h.F, s - 0.08, s + 0.08, 0, 0.03, h.g, h.g + 5.5);
  cb.plane(textTex(512, 72, (x) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, 512, 72); x.fillStyle = '#1f3f8a'; x.font = 'bold 56px Arial'; x.fillText('DIANA, LDA.', 16, 56); }), h.F, 15.8, 0.06, h.g + 7.1, 5.0, 0.7);
  // the yard's low walls with blue bar railings, and the annex
  const F = h.F, out = (s: number, o: number): P => { const [x, z] = F.W(s, o); return [x, z]; };
  gardenWall(cb, out(12, 4.5), out(19.3, 4.5), { h: 1.0, c: '#f2f1ec', rail: 1.9, railC: '#3a5aa8' });
  gardenWall(cb, out(23.7, 4.5), out(26.2, 4.5), { h: 1.0, c: '#f2f1ec', rail: 1.9, railC: '#3a5aa8' });
  cb.box(mats.plaster('#f2f1ec'), F, 26.3, 31.0, 0.2, 3.7, h.g, h.g + 3.0); cb.solid(F, 26.3, 31.0, 0.2, 3.7, h.g, h.g + 3.0);
  cb.box(paintMat('#8a8e90', 0.6, 0.2), F, 26.25, 31.05, 0.15, 3.75, h.g + 3.0, h.g + 3.15);
  cb.box(paintMat('#a9acae', 0.5, 0.4), F, 28.3, 30.0, 3.7, 3.73, h.g + 0.05, h.g + 2.3);
}

const mod: RefModule = { name: 'audit-r27', ids: [700297471], build };
export default mod;
