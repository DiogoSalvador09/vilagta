// Rua Professor Egas Moniz 30: the yellow block with the Ibersul stationer's and the Escola de Condução VR on its ground
// floor (OSM 376049115, with the two little notches 376049121/122), from Ricardo's photo folder (Street View 2026-05).
// Front on the west; s from the north end. Four floors over the shops: pale yellow render with a deeper yellow band
// under each balcony slab, two stacked balconies per floor faced in grey mosaic, white roller-shuttered windows; the
// ground floor in dark grey tiles: Ibersul on the left under a dark awning, a white door to the stair, the driving
// school's window on the right with its sign above and the VR logo; low white planter walls on the pavement.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';

const RING: P[] = [[-500.6, -131.2], [-494.6, -132.7], [-491.9, -122.2], [-494.7, -121.6], [-508.3, -118.1], [-508.5, -118.8], [-505.4, -119.7], [-506.0, -121.7], [-509.0, -120.9], [-510.3, -125.9], [-507.0, -126.7], [-507.5, -128.6], [-510.7, -127.8], [-510.9, -128.6]];
const MASS: P[] = [[-500.6, -131.2], [-494.6, -132.7], [-491.9, -122.2], [-494.7, -121.6], [-508.3, -118.1], [-510.9, -128.6]];
const G = 3.3, FL = 2.8, NF = 4, EAVE = G + NF * FL + 0.4;

const KEEP: THREE.Material[] = [];
let CUR: CB | null = null;
function sign(w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) {
  const W = Math.round(w * 128), H = Math.round(h * 128);
  const m = new THREE.MeshStandardMaterial({ map: textTex(W, H, (x) => draw(x, W, H)), roughness: 0.6 });
  KEEP.push(m); CUR!.b.setUV(m, 1, true); return m;
}

const at = (F: { W: (s: number, o: number) => P }, s: number, o: number, y: number): [number, number, number] => { const [x, z] = F.W(s, o); return [x, y, z]; };

function build(cb: CB) {
  CUR = cb;
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-508.3, -118.1], [-510.9, -128.6], MASS)); } catch { ({ F, L } = front([-510.9, -128.6], [-508.3, -118.1], MASS)); }
  const g = cb.base(RING), Y = (v: number) => g + v;
  const yellow = mats.plaster('#f6e6ab'), band = paintMat('#f7d07a', 0.8, 0), white = paintMat('#f5f5f1', 0.7, 0), gl = glassMat();
  const shut = paintMat('#eeeee8', 0.55, 0), tile = paintMat('#a3a4a3', 0.6, 0);
  const mosT = textTex(64, 64, (x) => { x.fillStyle = '#b7b6b0'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 8) for (let j = 0; j < 64; j += 8) { x.fillStyle = ['#a9a8a2', '#c4c3bd', '#b0afa9', '#cbcac4'][(i * 7 + j * 3) % 4]; x.fillRect(i + 1, j + 1, 6, 6); } });
  mosT.wrapS = mosT.wrapT = THREE.RepeatWrapping;
  const mosaic = new THREE.MeshStandardMaterial({ map: mosT, roughness: 0.7 }); cb.b.setUV(mosaic, 0.4);
  cb.mass(paintMat('#f6e6ab', 0.9, 0), MASS, Y(-0.5), Y(EAVE));
  cb.box(yellow, F, 0, L, -0.02, 0.02, Y(-0.3), Y(EAVE));
  cb.box(white, F, -0.05, L + 0.05, 0, 0.2, Y(EAVE - 0.1), Y(EAVE + 0.15));
  // the ground floor
  cb.box(tile, F, 0, L, 0, 0.04, Y(-0.3), Y(G - 0.2));
  cb.box(band, F, 0, L, 0, 0.1, Y(G - 0.2), Y(G));
  // Ibersul: window and awning
  cb.box(gl, F, 1.3, 5.0, 0.04, 0.07, Y(0.3), Y(2.4));
  cb.box(white, F, 1.25, 5.05, 0.04, 0.1, Y(0.25), Y(0.32));
  for (const s of [1.3, 2.55, 3.8, 5.0]) cb.box(white, F, s - 0.04, s + 0.04, 0.04, 0.1, Y(0.3), Y(2.4));
  const ib = sign(3.9, 0.45, (x, W, H) => { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, W, H); x.fillStyle = '#2a2c33'; x.font = `bold ${H * 0.6}px Georgia, serif`; x.textBaseline = 'middle'; x.fillText('IBERSUL', W * 0.03, H * 0.55); });
  const awn = new THREE.BoxGeometry(3.9, 0.45, 0.03);
  cb.b.add(ib, awn, new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(-0.35)).setPosition(...at(F, 3.15, 0.75, Y(2.7))));
  
  // stair door
  cb.box(white, F, 5.3, 6.4, 0.04, 0.08, Y(0), Y(2.5));
  cb.box(gl, F, 5.45, 6.25, 0.08, 0.1, Y(0.9), Y(2.35));
  // the driving school
  cb.box(gl, F, 6.6, 9.6, 0.04, 0.07, Y(0.3), Y(2.4));
  for (const s of [6.6, 8.1, 9.6]) cb.box(white, F, s - 0.04, s + 0.04, 0.04, 0.1, Y(0.3), Y(2.4));
  const es = sign(3.0, 0.4, (x, W, H) => { x.fillStyle = '#f3c92e'; x.fillRect(0, 0, W, H); x.fillStyle = '#2b2b2b'; x.font = `bold ${H * 0.55}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ESCOLA DE CONDUÇÃO', W / 2, H * 0.55); });
  cb.b.add(es, new THREE.BoxGeometry(3.0, 0.4, 0.03), new THREE.Matrix4().makeRotationY(F.rot).setPosition(...at(F, 8.1, 0.12, Y(2.7))));
  const vr = sign(1.2, 0.6, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(0, 0, W, H); x.fillStyle = '#1b4fa0'; x.font = `italic bold ${H * 0.75}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VR', W * 0.58, H * 0.55); x.strokeStyle = '#e2a81c'; x.lineWidth = H * 0.08; x.beginPath(); x.arc(W * 0.3, H * 0.5, H * 0.3, 0, Math.PI * 2); x.stroke(); });
  cb.b.add(vr, new THREE.BoxGeometry(1.2, 0.6, 0.03), new THREE.Matrix4().makeRotationY(F.rot).setPosition(...at(F, 7.4, 0.09, Y(1.6))));
  const lp = sign(0.5, 0.5, (x, W, H) => { x.fillStyle = '#1b4fa0'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = `bold ${H * 0.8}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('L', W / 2, H * 0.55); });
  cb.b.add(lp, new THREE.BoxGeometry(0.45, 0.45, 0.03), new THREE.Matrix4().makeRotationY(F.rot).setPosition(...at(F, 8.9, 0.09, Y(1.4))));
  // the floors above: two balconies per floor, shuttered windows
  for (let f = 0; f < NF; f++) {
    const y0 = G + f * FL;
    for (const [s0, s1] of [[0.9, 5.2], [5.6, 9.9]]) {
      cb.box(band, F, s0, s1, 0, 1.15, Y(y0 - 0.05), Y(y0 + 0.15));
      cb.box(mosaic, F, s0, s1, 1.05, 1.15, Y(y0 + 0.15), Y(y0 + 1.05));
      cb.box(mosaic, F, s0, s0 + 0.1, 0, 1.15, Y(y0 + 0.15), Y(y0 + 1.05));
      cb.box(mosaic, F, s1 - 0.1, s1, 0, 1.15, Y(y0 + 0.15), Y(y0 + 1.05));
      cb.solid(F, s0, s1, 0, 1.15, Y(y0 - 0.05), Y(y0 + 1.05));
      for (const c of [s0 + (s1 - s0) * 0.28, s0 + (s1 - s0) * 0.72]) {
        cb.box(gl, F, c - 0.55, c + 0.55, 0.02, 0.05, Y(y0 + 0.3), Y(y0 + 2.2));
        cb.box(shut, F, c - 0.55, c + 0.55, 0.02, 0.06, Y(y0 + 1.3), Y(y0 + 2.2));
        cb.box(white, F, c - 0.62, c + 0.62, 0.0, 0.08, Y(y0 + 2.2), Y(y0 + 2.3));
      }
    }
    // the narrow strip windows at the ends
    for (const c of [0.45, L - 0.3]) if (c > 0.2) { cb.box(gl, F, c - 0.25, c + 0.25, 0.02, 0.05, Y(y0 + 1.0), Y(y0 + 2.0)); cb.box(shut, F, c - 0.25, c + 0.25, 0.02, 0.06, Y(y0 + 1.5), Y(y0 + 2.0)); }
  }
  // low white planter walls on the pavement, and the school's sign post
  for (const [s0, s1] of [[0.5, 3.6], [4.2, 7.3]]) cb.box(white, F, s0, s1, 2.4, 2.75, Y(-0.3), Y(0.6));
  const post = sign(0.5, 1.4, (x, W, H) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#1b4fa0'; x.font = `italic bold ${W * 0.4}px sans-serif`; x.textAlign = 'center'; x.fillText('VR', W / 2, H * 0.15); x.fillRect(W * 0.2, H * 0.25, W * 0.6, W * 0.6); x.fillStyle = '#fff'; x.font = `bold ${W * 0.5}px sans-serif`; x.fillText('L', W / 2, H * 0.25 + W * 0.48); x.fillStyle = '#333'; x.font = `${W * 0.11}px sans-serif`; x.fillText('Inscrições', W / 2, H * 0.62); x.fillText('abertas', W / 2, H * 0.7); x.fillText('281 511 ...', W / 2, H * 0.82); });
  cb.b.add(post, new THREE.BoxGeometry(0.5, 1.4, 0.08), new THREE.Matrix4().makeRotationY(F.rot).setPosition(...at(F, 10.2, 1.2, Y(1.0))));
  KEEP.length = 0;
}

const mod: RefModule = { name: 'egasmoniz-conducao', ids: [376049115, 376049121, 376049122], build };
export default mod;
