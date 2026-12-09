// From the random Street View audit, round 10 (9 Dec 2026; Google Street View at the real pano, 2026-05, reference
// only; data/sv-look r10_4): 377012092 at the end of the block on Av. Eng. Sebastião Ramirez (pano (-15, 795.8) looking
// 345): its gable end faces the avenue: white, three storeys under a low pitched roof, almost blank, three small windows
// stacked in the middle. The game had two storeys and four windows.
// Also (r10_7, pano (-1018.8, -291.5) looking 71): the roadside billboards at the north roundabout, a big one on two
// legs ~12 m out and two more along the road further on (generic posters, not the adverts); (r10_16, pano (-251.3,
// 877.1) looking 340): the teal-and-white car-park totem ~12 m out at the sports hall.
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';
import * as THREE from 'three';
import { paintMat, textTex } from './kit';
import { specFront, tilesAt } from './en125Kit';
type D = { a: P; b: P; L: number; h: number[]; ring: P[] };
const E: D = { a: [-30.5,784.2], b: [-19.9,781.6], L: 10.9, h: [8.4,9.4], ring: [[-30.5,784.2],[-33.7,771.7],[-33.2,771.5],[-34.5,766.2],[-24.6,763.9],[-19.9,781.6]] };
const M = { plaster: mats.plaster, tiles: (c: string, sz?: number) => tilesAt(c, sz ?? 0.4) };

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return { at: (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right], face: Math.atan2(-fx, -fz) }; };
/** a board w x h on two legs, its bottom y0 up, facing the pano's direction */
function board(cb: CB, c: P, face: number, w: number, h: number, y0: number, col: string) {
  const g = cb.base([c]), steel = paintMat('#5a5e62', 0.5, 0.6), rx = Math.cos(face), rz = -Math.sin(face);
  for (const s of [-w * 0.3, w * 0.3]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, y0 + h * 0.5, 8), steel); m.position.set(c[0] + rx * s, g + (y0 + h * 0.5) / 2, c[1] + rz * s); cb.extras.push(m); }
  const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.2), paintMat('#e6e6e2', 0.6, 0.2)); fr.position.set(c[0], g + y0 + h / 2, c[1]); fr.rotation.y = face; cb.extras.push(fr);
  const tex = textTex(256, 192, (x) => { const gr = x.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, col); gr.addColorStop(1, '#f2f2ee'); x.fillStyle = gr; x.fillRect(0, 0, 256, 192); x.fillStyle = '#ffffff'; x.fillRect(20, 120, 140, 22); x.fillRect(20, 150, 100, 14); });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); pic.position.set(c[0] + Math.sin(face) * 0.11, g + y0 + h / 2, c[1] + Math.cos(face) * 0.11); pic.rotation.y = face; cb.extras.push(pic);
}

function build(cb: CB) {
  const n = rel([-1018.8, -291.5], 71);
  board(cb, n.at(13, 5.0), n.face, 4.0, 3.0, 3.0, '#4a9a3a');
  board(cb, n.at(45, -9), n.face, 3.6, 2.4, 2.0, '#2f6a9a'); board(cb, n.at(55, -11), n.face, 3.6, 2.4, 2.0, '#9a3a2f');
  const s = rel([-251.3, 877.1], 340), tc = s.at(12, 4), g = cb.base([tc]);
  const tot = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.0, 0.35), paintMat('#f4f4f2', 0.6, 0.1)); tot.position.set(tc[0], g + 2.0, tc[1]); tot.rotation.y = s.face; cb.extras.push(tot);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.9, 0.37), paintMat('#2f9a9a', 0.6, 0.1)); band.position.set(tc[0], g + 3.4, tc[1]); band.rotation.y = s.face; cb.extras.push(band);
  specFront(cb, E, { wall: '#f6f6f3', dado: [0.4, '#d9d7d0'], row: '- c -', up: '- c -', floors: 2, eaveH: 8.4, eave: true }, house, M);
}

const mod: RefModule = { name: 'audit-r10', ids: [377012092], build };
export default mod;
