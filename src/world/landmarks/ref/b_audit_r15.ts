// Objects the random Street View audit found missing in round 15 (9 Dec 2026; the game camera at the real pano
// position), from Google Street View (2026-05, reference only; data/sv-look r15_2, r15_3, r15_15). No OSM ways:
//  - Rua Armando Luís Caleiro Lopes (pano (-635.9, -188.3) looking 233): a row of seven prefab huts along the back of
//    the pavement on the road's south side (the 2023 photo's bright roofs at z ~ -180): a white flat-topped site
//    container first, then clapboard huts in blue, grey-blue and sage, each with its gable, a door and a window to the
//    road.
//  - the roundabout on Av. Município de Playa (pano (-927.3, -90.9) looking 65): a pair of roadside billboards on posts
//    ~30 m out (a yellow-green "obra" board and a white one: drawn as generic posters), an empty dark steel billboard
//    frame ~9 m right of the road, a green weld-mesh fence on a low wall with tall reeds behind it along the right.
//  - Av. Fernando Salgueiro Maia (pano (-1598.9, 407.8) looking 165): the low white garden walls with a red gate behind
//    the paved car park (the car park is roadFixes.ts).
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat, textTex } from './kit';
import { gardenWall, lineFrame } from './en125Kit';

const rel = (pano: P, hdDeg: number) => { const h = hdDeg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), rx = -fz, rz = fx;
  return (fwd: number, right: number): P => [pano[0] + fx * fwd + rx * right, pano[1] + fz * fwd + rz * right]; };
/** a box centred on c (ground there), its local x along u = (ux, uz) */
function box(cb: CB, c: P, ux: number, uz: number, w: number, d: number, y0: number, h: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(c[0], cb.ground(c) + y0 + h / 2, c[1]); m.rotation.y = Math.atan2(-uz, ux); m.castShadow = true; cb.extras.push(m);
}

function huts(cb: CB) {
  const u: [number, number] = [-0.951, 0.309], v: [number, number] = [0.309, 0.951];   // along the row (west), away from the road
  const front0: P = [-638.5, -180.5], D = 6.0;
  const cols = ['#f2f1ec', '#4f6f9c', '#8fa8bf', '#9db8a6', '#4f6f9c', '#8fa8bf', '#5a7aa8'];
  const trim = paintMat('#f4f4f1', 0.7, 0), glass = paintMat('#3a4450', 0.2, 0.3), roofM = paintMat('#7d8084', 0.8, 0.2);
  for (let k = 0; k < cols.length; k++) {
    const w = k ? 3.2 : 3.0, s = k * 3.6 + w / 2, f: P = [front0[0] + u[0] * s, front0[1] + u[1] * s], c: P = [f[0] + v[0] * D / 2, f[1] + v[1] * D / 2];
    const wall = paintMat(cols[k], 0.85, 0), eave = k ? 2.4 : 2.6;
    box(cb, c, u[0], u[1], w, D, 0.15, eave - 0.15, wall); box(cb, c, u[0], u[1], w + 0.1, D + 0.1, 0, 0.2, paintMat('#9a9a96', 0.9, 0));
    { const { F } = lineFrame([c[0] - u[0] * w / 2, c[1] - u[1] * w / 2], [c[0] + u[0] * w / 2, c[1] + u[1] * w / 2]); cb.solid(F, 0, w, -D / 2, D / 2, cb.ground(c), cb.ground(c) + eave + 0.7); }
    // the gable (a prism over the hut, its ridge running away from the road) or the container's flat top
    if (k) {
      const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.15, 0), new THREE.Vector2(w / 2 + 0.15, 0), new THREE.Vector2(0, 0.75)]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: D + 0.3, bevelEnabled: false }), m = new THREE.Mesh(g, roofM);
      const back: P = [c[0] + v[0] * (D / 2 + 0.15), c[1] + v[1] * (D / 2 + 0.15)];
      m.position.set(back[0], cb.ground(c) + eave, back[1]); m.rotation.y = Math.atan2(-u[1], u[0]); m.castShadow = true; cb.extras.push(m);
      const tri = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, 0.7)])), wall);
      tri.position.set(f[0] - v[0] * 0.001, cb.ground(c) + eave, f[1] - v[1] * 0.001); tri.rotation.y = Math.atan2(-u[1], u[0]) + Math.PI; cb.extras.push(tri);
    } else box(cb, c, u[0], u[1], w + 0.1, D + 0.1, eave, 0.12, trim);
    // a door and a window on the road face
    const at = (ds: number): P => [f[0] + u[0] * ds - v[0] * 0.03, f[1] + u[1] * ds - v[1] * 0.03];
    box(cb, at(k ? -0.7 : -0.8), u[0], u[1], 0.85, 0.05, 0.2, 2.0, k ? paintMat('#f4f4f1', 0.6, 0) : paintMat('#e9e8e2', 0.6, 0));
    box(cb, at(0.7), u[0], u[1], 1.0, 0.05, 1.0, 1.1, trim); box(cb, at(0.7), u[0], u[1], 0.86, 0.07, 1.07, 0.96, glass);
  }
}

function boards(cb: CB) {
  const r = rel([-927.3, -90.9], 65), h = 65 * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h);
  const steel = paintMat('#3a3c3e', 0.5, 0.6);
  const poster = (bg: string, a: string, b: string, fg: string) => textTex(512, 384, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 512, 384); x.fillStyle = fg; x.font = 'bold 64px Arial'; x.fillText(a, 28, 110); x.font = 'bold 34px Arial'; x.fillText(b, 28, 170); x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(28, 220, 456, 130); });
  const boardsAt: [number, number, THREE.Texture][] = [[1.6, 0, poster('#d8de3a', 'Obra', 'requalificação', '#1f2a20')], [5.4, 0, poster('#f2f2ee', 'Alojamento', 'temporário', '#1f3f7a')]];
  for (const [rt, , tex] of boardsAt) {
    const c = r(30, rt), g = cb.ground(c), face = Math.atan2(-fx, -fz);
    for (const e of [-1.2, 1.2]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.8, 8), steel); m.position.set(c[0] - fz * e, g + 1.9, c[1] + fx * e); cb.extras.push(m); }
    const fr = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.9, 0.15), steel); fr.position.set(c[0], g + 3.75, c[1]); fr.rotation.y = face; cb.extras.push(fr);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.7), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); pic.position.set(c[0] - fx * 0.09, g + 3.75, c[1] - fz * 0.09); pic.rotation.y = face; cb.extras.push(pic);
  }
  // the empty frame: two 7 m posts and a 4 m x 4.3 m rectangle, edge-on to the road ~9 m right
  const a = r(15.7, 9), b = r(19.8, 9), g = Math.min(cb.ground(a), cb.ground(b)), ux = fx, uz = fz;
  for (const p of [a, b]) box(cb, p, ux, uz, 0.12, 0.12, 0, 7.1, steel);
  for (const y of [2.8, 7.0]) box(cb, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ux, uz, 4.1, 0.1, y - (cb.ground([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) - g), 0.1, steel);
  // the mesh fence on a low wall with reeds behind, along the right of the pavement
  const f0 = r(6, 12.5), f1 = r(40, 12.5);
  gardenWall(cb, f0, f1, { h: 0.5, c: '#d9d6cc', rail: 1.7, railC: '#3f6a46', screen: '#4f7a54' });
  const reed = paintMat('#8a9a4a', 0.95, 0);
  for (let s = 7; s < 40; s += 1.3) { const p = r(s, 13.6 + (s * 7.3 % 1.4)); box(cb, p, ux, uz, 1.1, 1.0, 0, 2.2 + (s * 3.1 % 1.2), reed); }
}

function walls(cb: CB) {
  const r = rel([-1598.9, 407.8], 165);
  gardenWall(cb, r(17.5, -14), r(17.5, -3), { h: 1.0, c: '#f2f1ec', cap: '#e8e6e0', t: 0.3 });
  gardenWall(cb, r(17.5, -3), r(17.5, -0.8), { h: 0.1, c: '#f2f1ec', rail: 1.1, railC: '#9a3a2a' });
  gardenWall(cb, r(17.5, -0.8), r(17.5, 9), { h: 0.9, c: '#f2f1ec', cap: '#e8e6e0', t: 0.3 });
}

function build(cb: CB) { huts(cb); boards(cb); walls(cb); }

const mod: RefModule = { name: 'audit-r15', ids: [], build };
export default mod;
