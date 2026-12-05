// Tasquinha da Muralha (OSM 665223628), the riverside snack bar on the old wall north of the town, from Street View
// 2026-05 in Ricardo's photo folder (it was a 7 m two-storey box). A single-storey white shack with a blue base and a
// corrugated roof edged in blue; on the east wall the hand-painted "TASQUINHA DA MURALHA" with a fish skeleton and
// waves, gas bottles by it; on the north a glazed front room (white frames on a blue base) under the sign, and west of
// it the terrace under a blue-valanced white tent, wooden chairs (Poly Haven dining_chair_02) at tables with
// blue-and-white cloths, potted plants.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { trs } from './kit';
import { CB, Fr, textTex, type P } from './civicKit';

const BASE = import.meta.env.BASE_URL;
export const TASQUINHA_BUILDINGS = [665223628];
const RING: P[] = [[85.1, -610.3], [77.0, -609.4], [76.5, -613.6], [71.9, -613.1], [71.0, -621.2], [83.7, -622.6]];
const H = 3.0, BLUE = '#1d4fb0';

function muralTex() {
  return textTex(1024, 256, (x) => {
    x.clearRect(0, 0, 1024, 256);
    x.fillStyle = BLUE; x.strokeStyle = BLUE; x.font = 'bold 64px "Arial Black", Arial, sans-serif'; x.textAlign = 'left';
    x.fillText('TASQUINHA', 40, 70); x.fillText('DA', 520, 140); x.fillText('MURALHA', 640, 200);
    // fish skeleton
    x.lineWidth = 9; x.beginPath(); x.moveTo(90, 150); x.lineTo(440, 150); x.stroke();
    x.beginPath(); x.ellipse(110, 150, 30, 24, 0, 0, Math.PI * 2); x.fill();
    for (let i = 0; i < 9; i++) { const X = 160 + i * 30, l = 42 - Math.abs(i - 3) * 4; x.beginPath(); x.moveTo(X, 150 - l); x.quadraticCurveTo(X + 12, 150, X, 150 + l); x.stroke(); }
    x.beginPath(); x.moveTo(440, 150); x.lineTo(490, 112); x.lineTo(480, 150); x.lineTo(490, 190); x.closePath(); x.fill();
    // waves and splashes
    for (const [X, Y] of [[140, 215], [300, 215]]) { x.beginPath(); x.ellipse(X, Y, 50, 16, -0.2, 0, Math.PI * 2); x.fill(); }
    for (const [X, Y] of [[820, 95], [870, 85], [850, 120]]) { x.beginPath(); x.ellipse(X, Y, 18, 10, -0.6, 0, Math.PI * 2); x.fill(); }
  });
}
function signTex() {
  return textTex(512, 96, (x) => {
    x.fillStyle = '#f3f5f8'; x.fillRect(0, 0, 512, 96);
    x.strokeStyle = BLUE; x.lineWidth = 6; x.strokeRect(3, 3, 506, 90);
    x.fillStyle = BLUE; x.textAlign = 'center'; x.font = 'italic bold 46px Georgia, serif'; x.fillText('Tasquinha da Muralha', 256, 64);
  });
}
function clothTex() {
  return textTex(64, 64, (x) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = (r + c) % 2 ? '#f4f4f4' : '#3e64b8'; x.fillRect(c * 16, r * 16, 16, 16); } });
}

export function buildTasquinha(terrain: Terrain, phys: Physics | null): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'tasquinha';
  const cb = new CB(terrain, phys);
  const g = Math.min(...RING.map((p) => cb.ground(p)));
  const Y = (y: number) => g + y;
  const white = new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: 0.9 });
  const blue = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.65 });
  const roofM = new THREE.MeshStandardMaterial({ color: '#c9cbcb', roughness: 0.55, metalness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ color: '#33414a', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.55 });
  const frameW = new THREE.MeshStandardMaterial({ color: '#f6f6f4', roughness: 0.5 });
  const tent = new THREE.MeshStandardMaterial({ color: '#f2f2ef', roughness: 0.8, side: THREE.DoubleSide });
  const muralM = new THREE.MeshStandardMaterial({ map: muralTex(), transparent: true, alphaTest: 0.4, roughness: 0.9 });
  const signM = new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.6 });
  const clothM = new THREE.MeshStandardMaterial({ map: clothTex(), roughness: 0.9 });
  const wood = new THREE.MeshStandardMaterial({ color: '#b08455', roughness: 0.7 });
  for (const m of [muralM, signM, clothM]) cb.b.setUV(m, 1, true);

  const ctr: P = [79, -617];
  const inPoly = (x: number, z: number) => { let c = false; for (let i = 0, j = RING.length - 1; i < RING.length; j = i++) { const [xi, zi] = RING[i], [xj, zj] = RING[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const outF = (a: P, b: P) => { const f = Fr.on(a, b), m = [(a[0] + b[0]) / 2 + f.nx * 0.3, (a[1] + b[1]) / 2 + f.nz * 0.3]; return inPoly(m[0], m[1]) ? Fr.on(b, a) : f; };
  void ctr;
  cb.mass(white, RING, Y(-0.5), Y(H));
  cb.mass(roofM, RING, Y(H), Y(H + 0.08), false);
  const edges = RING.map((a, i) => { const b = RING[(i + 1) % RING.length]; return { F: outF(a, b), L: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
  for (const { F, L } of edges) {
    cb.box(blue, F, -0.02, L + 0.02, 0, 0.03, Y(-0.3), Y(0.9));
    cb.box(blue, F, -0.3, L + 0.3, 0, 0.3, Y(H), Y(H + 0.16));   // the blue roof edge
  }
  // the east wall (85.1,-610.3)-(83.7,-622.6): the mural, the gas bottles
  { const { F, L } = edges[5];
    const [x, z] = F.W(L / 2, 0.02); const pg = new THREE.PlaneGeometry(9.5, 2.3); cb.b.add(muralM, pg, trs(x, Y(1.75), z, F.rot));
    const gasM = new THREE.MeshStandardMaterial({ color: '#4f9e7a', roughness: 0.4, metalness: 0.3 });
    for (const s of [L - 1.6, L - 1.2]) cb.cyl(gasM, F, s, 0.3, 0.17, 0.17, Y(0), Y(1.15), 14);
    cb.box(new THREE.MeshStandardMaterial({ color: '#9aa1a3', metalness: 0.7, roughness: 0.4 }), F, L - 1.95, L - 0.85, 0.05, 0.6, Y(1.6), Y(1.65));
  }
  // the north wall (71,-621.2)-(83.7,-622.6): glazed front room on its east half, the sign, the door
  const N = edges[4];
  { const { F, L } = N;
    // which end is east? s from the end nearer x = 83.7
    const eastAtEnd = F.W(L, 0)[0] > F.W(0, 0)[0];
    const sE = (u: number) => (eastAtEnd ? L - u : u);
    const g0 = sE(6.6), g1 = sE(0.3), a = Math.min(g0, g1), b = Math.max(g0, g1);
    cb.box(white, F, a, b, 0, 2.2, Y(0), Y(0.9)); cb.box(blue, F, a - 0.02, b + 0.02, 2.2, 2.24, Y(0), Y(0.9));
    cb.box(white, F, a, b, 0, 2.3, Y(H - 0.35), Y(H));
    cb.box(blue, F, a - 0.1, b + 0.1, 0, 2.4, Y(H), Y(H + 0.14));
    cb.box(glass, F, a, b, 2.16, 2.18, Y(0.9), Y(H - 0.35));
    for (let k = 0; k <= 5; k++) { const s = a + ((b - a) * k) / 5; cb.box(frameW, F, s - 0.05, s + 0.05, 2.12, 2.22, Y(0.9), Y(H - 0.35)); }
    for (const sd of [a, b]) { cb.box(glass, F, sd - 0.01, sd + 0.01, 0, 2.2, Y(0.9), Y(H - 0.35)); cb.box(frameW, F, sd - 0.05, sd + 0.05, 0, 2.2, Y(0.9), Y(H - 0.35)); }
    const ds = (a + b) / 2;
    cb.box(frameW, F, ds - 0.5, ds + 0.5, 2.15, 2.25, Y(0), Y(2.3));
    cb.box(glass, F, ds - 0.42, ds + 0.42, 2.25, 2.27, Y(0.1), Y(2.2));
    { const [x, z] = F.W(ds, 2.32); const pg = new THREE.PlaneGeometry(3.0, 0.55); cb.b.add(signM, pg, trs(x, Y(H - 0.12), z, F.rot)); }
    cb.solid(F, a, b, 0, 2.2, Y(0), Y(H));
    // the tent terrace on the west half: 4 posts, a white roof with a blue valance
    const t0 = sE(L - 0.1), t1 = sE(6.8), ta = Math.min(t0, t1), tb = Math.max(t0, t1), D = 4.8;
    for (const s of [ta + 0.1, tb - 0.1]) for (const o of [0.15, D]) cb.cyl(frameW, F, s, o, 0.04, 0.04, Y(0), Y(2.45), 8);
    { const pos: number[] = []; const P3 = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return [x, Y(y), z]; };
      const q = (p1: number[], p2: number[], p3: number[], p4: number[]) => pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
      q(P3(ta, 0, 2.9), P3(tb, 0, 2.9), P3(tb, D + 0.1, 2.45), P3(ta, D + 0.1, 2.45));
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); cb.b.add(tent, geo); }
    cb.box(blue, F, ta, tb, D + 0.08, D + 0.12, Y(2.05), Y(2.45));
    for (const s of [ta, tb]) cb.box(blue, F, s - 0.02, s + 0.02, 0, D + 0.1, Y(2.15), Y(2.5));
    // tables (cloths) and chairs
    const loader = new GLTFLoader();
    const chair = loader.loadAsync(`${BASE}assets/props/dining_chair_02/dining_chair_02.gltf`).then((gl) => gl.scene);
    const plant = loader.loadAsync(`${BASE}assets/props/potted_plant_04/potted_plant_04.gltf`).then((gl) => gl.scene);
    const place = (pr: Promise<THREE.Group>, s: number, o: number, rot: number, h: number) => pr.then((sc) => {
      const m = sc.clone(true), bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3()), k = h / sz.y;
      m.scale.setScalar(k); m.position.set(-ct.x * k, -bb.min.y * k, -ct.z * k);
      m.traverse((n) => { const mm = n as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; const o = mm.material as THREE.MeshStandardMaterial; mm.material = new THREE.MeshStandardMaterial({ map: o.map ?? null, color: o.map ? '#ffffff' : o.color, roughness: 0.75, metalness: 0 }); } });
      const hgrp = new THREE.Group(); hgrp.add(m); const [x, z] = F.W(s, o); hgrp.position.set(x, Y(0), z); hgrp.rotation.y = F.rot + rot; grp.add(hgrp);
    }).catch((e) => console.warn('tasquinha prop', e));
    const nT = Math.max(1, Math.floor((tb - ta) / 1.9));
    for (let i = 0; i < nT; i++) for (const o of [1.4, 3.4]) {
      const s = ta + ((i + 0.5) * (tb - ta)) / nT;
      cb.box(clothM, F, s - 0.45, s + 0.45, o - 0.4, o + 0.4, Y(0.72), Y(0.76));
      for (const [dx, dy] of [[-0.38, -0.33], [0.38, -0.33], [-0.38, 0.33], [0.38, 0.33]]) cb.box(wood, F, s + dx - 0.02, s + dx + 0.02, o + dy - 0.02, o + dy + 0.02, Y(0), Y(0.72));
      place(chair, s, o - 0.65, 0, 0.92); place(chair, s, o + 0.65, Math.PI, 0.92);
    }
    place(plant, a - 0.5, 2.5, 0, 0.9); place(plant, b + 0.4, 2.5, 0, 0.9);
  }

  grp.add(cb.build('tasquinha'));
  return grp;
}
