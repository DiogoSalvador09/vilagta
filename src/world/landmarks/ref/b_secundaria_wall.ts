// Escola Secundária de Vila Real de Santo António, its street side (Diogo's screenshot at (-430, -241), 9 Dec 2026;
// Google Street View est-school, 2026-05, reference only): not a fence in front of a white block, but a tall bare
// concrete boundary wall at the back of the pavement, the school's name along its top in metal letters, three grey
// louvred service doors in it, the block (civic3) standing behind. The school's own buildings stay civic3's; this
// module only adds the wall, so it replaces no OSM way.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { front, paintMat, textTex } from './kit';

/** The block's south face (civic3Data, w686637421), west end first so the outward side faces the street. */
const A: P = [-456.2, -248.7], B: P = [-425.0, -257.2];
const RING: P[] = [[-456.2, -337.5], [-442.9, -287.7], [-436.9, -265.5], [-441.9, -264.4], [-440.4, -257.7], [-426.3, -261.8], [-425, -257.2], [-456.2, -248.7], [-457.6, -254.4], [-453.8, -255.6], [-455.4, -262.3], [-482.9, -255.9], [-499.5, -314.3], [-480.6, -318.5], [-479.7, -315.8], [-467.9, -318.1], [-471.9, -333.7]];
const O = 3.5, H = 3.1, T = 0.25;

function build(cb: CB) {
  let F, L;
  try { ({ F, L } = front(A, B, RING)); } catch { ({ F, L } = front(B, A, RING)); }
  const g = cb.base([F.W(0, O), F.W(L, O), F.W(L, O + T), F.W(0, O + T)]);
  const concrete = paintMat('#bcb7ad', 0.92, 0), louvre = paintMat('#8e9396', 0.5, 0.4), slat = paintMat('#6f7477', 0.5, 0.4);
  cb.box(concrete, F, -0.5, L + 0.5, O, O + T, g - 0.3, g + H);
  cb.solid(F, -0.5, L + 0.5, O, O + T, g, g + H);
  // the louvred service doors
  for (const s of [L * 0.42, L * 0.55, L * 0.88]) {
    cb.box(louvre, F, s - 0.55, s + 0.55, O + T, O + T + 0.03, g + 0.05, g + 2.3);
    for (let y = 0.2; y < 2.25; y += 0.14) cb.box(slat, F, s - 0.5, s + 0.5, O + T + 0.03, O + T + 0.05, g + y, g + y + 0.05);
  }
  // the name, metal letters along the top
  const tex = textTex(2048, 96, (x) => { x.clearRect(0, 0, 2048, 96); x.fillStyle = '#7a6f5c'; x.textAlign = 'center'; x.font = '600 62px Bahnschrift, "Arial Narrow", Arial'; x.fillText('ESCOLA SECUNDÁRIA DE VILA REAL DE SANTO ANTÓNIO', 1024, 70); });
  const m = cb.plane(tex as THREE.Texture, F, L * 0.5, O + T + 0.02, g + H - 0.5, Math.min(L - 1, 21), 1.0, { transparent: true });
  void m;
}

const mod: RefModule = { name: 'secundaria-wall', ids: [], build };
export default mod;
