// Avenida Doutor Álvaro Cunhal: the modern terraced houses whose blank side walls face the avenue (OSM 1030999084 /
// 085 / 090 / 091), from Ricardo's photo folder (Street View 2026-05). Smooth white render over a base of rough
// sandstone rubble about 1.3 m high with two low letterbox windows to the basement; on the upper floor a couple of
// small square windows; a flat roof behind a plain parapet; a beige stone-clad box at the top corner of the 084/085
// wall. Every side is treated the same, as the photos show only these walls.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const LOTS: { id: number; ring: P[]; h: number }[] = [
  { id: 1030999084, h: 7.0, ring: [[-604.2, -346.2], [-597.4, -349.2], [-591.0, -334.7], [-597.7, -331.7]] },
  { id: 1030999085, h: 7.0, ring: [[-597.4, -349.2], [-590.5, -352.2], [-584.1, -337.9], [-591.0, -334.7]] },
  { id: 1030999090, h: 7.0, ring: [[-527.9, -362.2], [-534.7, -358.9], [-541.4, -372.7], [-534.7, -376.0]] },
  { id: 1030999091, h: 6.6, ring: [[-534.7, -358.9], [-542.3, -355.9], [-548.4, -370.0], [-541.4, -372.7]] },
];

let rubble: THREE.Material | null = null;
function rubbleMat(cb: CB) {
  if (rubble) return rubble;
  const t = textTex(256, 256, (x) => {
    x.fillStyle = '#b89a6e'; x.fillRect(0, 0, 256, 256);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) {
      const cx = rnd() * 256, cy = rnd() * 256, r = 9 + rnd() * 14, n = 5 + Math.floor(rnd() * 3);
      x.fillStyle = ['#d9b98a', '#c9a676', '#e2c79c', '#bf9a6a', '#d4ae7e'][Math.floor(rnd() * 5)];
      x.beginPath();
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + rnd() * 0.5, rr = r * (0.7 + rnd() * 0.4); x.lineTo(cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr * 0.8); }
      x.closePath(); x.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  rubble = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  cb.b.setUV(rubble, 1.6);
  return rubble;
}

function build(cb: CB) {
  const white = mats.plaster('#f4f4f1'), cap = paintMat('#ecebe6', 0.8, 0), gl = glassMat(), frame = paintMat('#f6f6f3', 0.6, 0);
  const stone = rubbleMat(cb), beige = mats.stone('#d9cdb4');
  for (const lot of LOTS) {
    const g = cb.base(lot.ring), Y = (v: number) => g + v;
    cb.mass(paintMat('#f4f4f1', 0.9, 0), lot.ring, Y(-0.5), Y(lot.h));
    for (let i = 0; i < lot.ring.length; i++) {
      const a = lot.ring[i], b = lot.ring[(i + 1) % lot.ring.length];
      let F: ReturnType<typeof front>['F'], L: number;
      try { ({ F, L } = front(a, b, lot.ring)); } catch { try { ({ F, L } = front(b, a, lot.ring)); } catch { continue; } }
      cb.box(white, F, 0, L, -0.02, 0.02, Y(1.3), Y(lot.h));
      cb.box(stone, F, -0.06, L + 0.06, -0.02, 0.06, Y(-0.3), Y(1.3));
      cb.box(cap, F, -0.04, L + 0.04, -0.02, 0.06, Y(lot.h - 0.08), Y(lot.h + 0.05));
      if (L > 12) {                                       // the long side walls
        for (const s of [L * 0.3, L * 0.62]) { cb.box(paintMat('#8f9a9e', 0.3, 0.2), F, s - 0.75, s + 0.75, 0.05, 0.07, Y(0.35), Y(0.75)); cb.box(frame, F, s - 0.6, s + 0.6, 0.05, 0.08, Y(0.3), Y(0.35)); }
        for (const s of [L * 0.45, L * 0.55]) { cb.box(gl, F, s - 0.22, s + 0.22, 0.02, 0.04, Y(4.4), Y(5.0)); cb.box(frame, F, s - 0.28, s + 0.28, 0.02, 0.06, Y(4.34), Y(4.4)); }
        if (lot.id === 1030999084 || lot.id === 1030999085) cb.box(beige, F, L - 4.2, L, 0, 0.25, Y(lot.h - 2.4), Y(lot.h));
      }
    }
  }
}

const mod: RefModule = { name: 'cunhal-white-rows', ids: LOTS.map((l) => l.id), build };
export default mod;
