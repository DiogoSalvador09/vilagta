// Rua das Marinhas, the housing estate of fifteen identical three-storey blocks (OSM 1030995879..1030995893), from
// Ricardo's photo folder (Street View 2026-05). Ochre-yellow render, worn; ground-floor windows with white roller
// shutters under a plain string course; on the long fronts, the two upper floors push out in a deep box across the
// middle whose windows are bands of dark-framed glazing (balconies glazed in by their owners), roller-shuttered
// windows either side; on the short ends a tall stair window screened by a concrete grid.
import * as THREE from 'three';
import { paintMat, glassMat, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const IDS = [1030995879, 1030995880, 1030995881, 1030995882, 1030995883, 1030995884, 1030995885, 1030995886, 1030995887, 1030995888, 1030995889, 1030995890, 1030995891, 1030995892, 1030995893];
const FL = 2.9, EAVE = 3 * FL + 0.4;

function build(cb: CB) {
  const yellow = mats.plaster('#ead08a'), trim = paintMat('#e3c67a', 0.9, 0), shut = paintMat('#efeee8', 0.55, 0), gl = glassMat();
  const frame = paintMat('#d9d9d4', 0.5, 0.3), grid = paintMat('#e6cd88', 0.9, 0), dark = paintMat('#3d3f40', 0.6, 0);
  for (const ring of RINGS) {
    const g = cb.base(ring), Y = (v: number) => g + v;
    cb.mass(paintMat('#e9cf86', 0.9, 0), ring, Y(-0.5), Y(EAVE));
    for (let e = 0; e < ring.length; e++) {
      const a = ring[e], b = ring[(e + 1) % ring.length];
      let F: ReturnType<typeof front>['F'], L: number;
      try { ({ F, L } = front(a, b, ring)); } catch { try { ({ F, L } = front(b, a, ring)); } catch { continue; } }
      if (L < 2.5) continue;
      cb.box(yellow, F, 0, L, -0.02, 0.02, Y(-0.3), Y(EAVE));
      cb.box(trim, F, -0.03, L + 0.03, -0.03, 0.12, Y(EAVE - 0.05), Y(EAVE + 0.25));
      cb.box(trim, F, 0, L, 0, 0.08, Y(FL - 0.1), Y(FL + 0.05));
      const win = (c: number, y0: number, ww: number) => {
        cb.box(gl, F, c - ww / 2, c + ww / 2, 0.02, 0.04, Y(y0 + 0.8), Y(y0 + 2.3));
        cb.box(shut, F, c - ww / 2, c + ww / 2, 0.02, 0.05, Y(y0 + 1.2), Y(y0 + 2.3));
        cb.box(trim, F, c - ww / 2 - 0.1, c + ww / 2 + 0.1, 0.0, 0.1, Y(y0 + 0.72), Y(y0 + 0.8));
        cb.box(paintMat('#cfcfca', 0.6, 0), F, c - ww / 2 - 0.05, c + ww / 2 + 0.05, 0.0, 0.06, Y(y0 + 2.3), Y(y0 + 2.42));
      };
      if (L < 6) {
        // a short end: the stair window behind its concrete grid
        const c = L / 2;
        cb.box(dark, F, c - 0.7, c + 0.7, 0.02, 0.04, Y(FL), Y(EAVE - 0.6));
        for (let i = 0; i <= 4; i++) cb.box(grid, F, c - 0.75 + i * 0.375 - 0.04, c - 0.75 + i * 0.375 + 0.04, 0.02, 0.18, Y(FL), Y(EAVE - 0.6));
        for (let j = 0; j <= 10; j++) { const y = FL + j * ((EAVE - 0.6 - FL) / 10); cb.box(grid, F, c - 0.75, c + 0.75, 0.02, 0.18, Y(y - 0.04), Y(y + 0.04)); }
        win(c, 0, 0.8);
        continue;
      }
      // ground floor: shuttered windows evenly
      const n = Math.max(2, Math.round(L / 3.6));
      for (let i = 0; i < n; i++) win((i + 0.5) * (L / n), 0, 1.5);
      // the upper floors: a deep box across the middle with glazed bands, a shuttered window either side
      const b0 = L * 0.28, b1 = L * 0.86;
      cb.box(yellow, F, b0, b1, 0, 0.9, Y(FL - 0.1), Y(EAVE - 0.3));
      cb.solid(F, b0, b1, 0, 0.9, Y(FL - 0.1), Y(EAVE - 0.3));
      for (let f = 1; f < 3; f++) {
        const y0 = f * FL;
        cb.box(gl, F, b0 + 0.25, b1 - 0.25, 0.9, 0.93, Y(y0 + 0.75), Y(y0 + 2.3));
        const m = Math.max(3, Math.round((b1 - b0) / 0.75));
        for (let i = 0; i <= m; i++) { const s = b0 + 0.25 + i * ((b1 - b0 - 0.5) / m); cb.box(frame, F, s - 0.03, s + 0.03, 0.9, 0.95, Y(y0 + 0.75), Y(y0 + 2.3)); }
        for (const y of [y0 + 0.75, y0 + 1.5, y0 + 2.3]) cb.box(frame, F, b0 + 0.25, b1 - 0.25, 0.9, 0.95, Y(y - 0.03), Y(y + 0.03));
        cb.box(trim, F, b0, b1, 0.85, 0.98, Y(y0 + 0.82), Y(y0 + 0.9));
        win(b0 / 2, y0, Math.min(1.3, b0 - 0.6));
        if (L - b1 > 1.6) win((b1 + L) / 2, y0, Math.min(1.1, L - b1 - 0.5));
      }
    }
  }
}

const mod: RefModule = { name: 'marinhas-bairro', ids: IDS, build };
export default mod;

const RINGS: P[][] = [
  [[-829.2, -196.9], [-822.2, -198.7], [-821.4, -195.4], [-812.6, -197.6], [-808.1, -180.6], [-817.9, -178.2], [-820.7, -188.4], [-826.7, -186.9]],
  [[-818.9, -155.7], [-825.9, -153.9], [-826.7, -157.2], [-835.5, -155.0], [-840.0, -172.0], [-830.4, -174.7], [-827.4, -164.2], [-821.4, -165.7]],
  [[-821.4, -165.7], [-815.2, -167.5], [-817.9, -178.2], [-808.1, -180.6], [-803.7, -163.2], [-812.4, -161.0], [-811.6, -157.7], [-818.9, -155.7]],
  [[-879.3, -184.4], [-872.3, -186.2], [-871.4, -182.9], [-862.7, -185.1], [-858.2, -168.1], [-867.9, -165.6], [-870.7, -175.9], [-876.7, -174.4]],
  [[-876.7, -174.4], [-883.0, -172.6], [-880.4, -162.2], [-890.0, -159.5], [-894.5, -176.9], [-885.7, -179.1], [-886.6, -182.4], [-879.3, -184.4]],
  [[-868.9, -143.2], [-876.0, -141.4], [-876.8, -144.7], [-885.5, -142.5], [-890.0, -159.5], [-880.4, -162.2], [-877.5, -151.7], [-871.5, -153.2]],
  [[-871.5, -153.2], [-865.2, -155.0], [-867.9, -165.6], [-858.2, -168.1], [-853.8, -150.7], [-862.5, -148.5], [-861.7, -145.2], [-868.9, -143.2]],
  [[-892.4, -234.0], [-885.4, -235.7], [-884.5, -232.5], [-875.8, -234.7], [-871.3, -217.7], [-881.1, -215.2], [-883.8, -225.5], [-889.9, -223.9]],
  [[-889.9, -223.9], [-896.1, -222.2], [-893.6, -211.8], [-903.2, -209.1], [-907.6, -226.5], [-898.9, -228.7], [-899.7, -232.0], [-892.4, -234.0]],
  [[-882.1, -192.7], [-889.1, -191.0], [-889.9, -194.2], [-898.7, -192.0], [-903.2, -209.1], [-893.6, -211.8], [-890.6, -201.3], [-884.6, -202.8]],
  [[-884.6, -202.8], [-878.4, -204.5], [-881.1, -215.2], [-871.3, -217.7], [-866.9, -200.2], [-875.6, -198.0], [-874.8, -194.7], [-882.1, -192.7]],
  [[-841.9, -247.2], [-834.9, -249.0], [-834.1, -245.7], [-825.4, -247.9], [-820.9, -230.9], [-830.6, -228.4], [-833.4, -238.7], [-839.4, -237.2]],
  [[-839.4, -237.2], [-845.7, -235.4], [-843.1, -225.0], [-852.7, -222.3], [-857.1, -239.7], [-848.4, -241.9], [-849.2, -245.2], [-841.9, -247.2]],
  [[-831.6, -205.9], [-838.6, -204.2], [-839.5, -207.4], [-848.2, -205.2], [-852.7, -222.3], [-843.1, -225.0], [-840.2, -214.5], [-834.1, -216.0]],
  [[-834.1, -216.0], [-827.9, -217.7], [-830.6, -228.4], [-820.9, -230.9], [-816.4, -213.4], [-825.2, -211.2], [-824.3, -208.0], [-831.6, -205.9]],
];
void THREE;
