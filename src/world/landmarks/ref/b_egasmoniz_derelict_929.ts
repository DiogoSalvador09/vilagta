// Rua Professor Egas Moniz: OSM 377956929, the derelict single-storey shed, from Ricardo's photo folder (Street View
// 2026-05). A long grey-white rendered wall streaked black with damp and mould, a darker plinth, a blue-grey steel door
// with a small plate above it, a long dark slot high up towards the east end and a small vent towards the west; a flat
// roof behind a thin concrete coping.
import * as THREE from 'three';
import { paintMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';

const RING: P[] = [[-433.1, 22.2], [-444.8, 15.6], [-445.4, 13.1], [-440.5, 12.0], [-440.8, 10.3], [-436.4, 9.2]];
const H = 3.4;

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-444.8, 15.6], [-433.1, 22.2], RING)); } catch { ({ F, L } = front([-433.1, 22.2], [-444.8, 15.6], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v;
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  // grimy render: vertical damp streaks from the coping, darker towards the ground
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const dirtT = textTex(512, 256, (x) => {
    x.fillStyle = '#d6d4cd'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 45; i++) { const px = rnd() * 512, w = 2 + rnd() * 14, h = 20 + rnd() * 160; const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(55,58,52,0.32)'); gr.addColorStop(1, 'rgba(40,40,38,0)'); x.fillStyle = gr; x.fillRect(px, 0, w, h); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${90 + rnd() * 40},${88 + rnd() * 30},80,0.25)`; x.fillRect(rnd() * 512, 150 + rnd() * 100, 10 + rnd() * 40, 6 + rnd() * 30); }
    const gr = x.createLinearGradient(0, 200, 0, 256); gr.addColorStop(0, 'rgba(70,68,62,0)'); gr.addColorStop(1, 'rgba(70,68,62,0.6)'); x.fillStyle = gr; x.fillRect(0, 200, 512, 56);
  });
  const dirt = new THREE.MeshStandardMaterial({ map: dirtT, roughness: 0.95 }); cb.b.setUV(dirt, 1, true);
  cb.mass(paintMat('#c4c2bb', 0.95, 0), RING, Y(-0.5), Y(H));
  const [cx, cz] = F.W(L / 2, 0.03);
  cb.b.add(dirt, new THREE.BoxGeometry(L, H + 0.3, 0.04), new THREE.Matrix4().makeRotationY(F.rot).setPosition(cx, Y((H - 0.3) / 2), cz));
  box(paintMat('#9b9890', 0.95, 0), -0.05, L + 0.05, 0, 0.15, H - 0.12, H + 0.05);
  box(paintMat('#8a8984', 0.95, 0), 0, L, 0, 0.1, -0.3, 0.25);
  // the steel door, its plate, the slot and the vent
  const door = paintMat('#8a959b', 0.75, 0.25);
  box(door, 5.4, 7.3, 0.04, 0.1, 0.05, 2.45);
  box(paintMat('#5d6d78', 0.6, 0.35), 6.33, 6.37, 0.1, 0.11, 0.05, 2.45);
  box(paintMat('#4f5a62', 0.7, 0.2), 5.3, 7.4, 0.04, 0.12, 2.45, 2.55);
  box(paintMat('#d9d8d2', 0.7, 0), 6.9, 7.6, 0.04, 0.08, 2.6, 2.95);
  box(paintMat('#4a4b4a', 0.9, 0), 9.0, 11.6, 0.0, 0.06, 2.35, 2.65); box(paintMat('#c9c6bd', 0.9, 0), 8.85, 11.75, 0.0, 0.05, 2.65, 2.78);
  box(paintMat('#b7b4ac', 0.9, 0), 8.9, 11.7, 0.0, 0.14, 2.3, 2.35);
  box(paintMat('#2a2b2c', 0.9, 0), 1.8, 2.3, 0.0, 0.06, 2.2, 2.5);
}

const mod: RefModule = { name: 'egasmoniz-derelict-929', ids: [377956929], build };
export default mod;
