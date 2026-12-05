// Bombeiros Voluntários: the engine garage on Rua dos Combatentes da Grande Guerra (OSM 686639718, the long block west of
// the HQ across its yard), from Ricardo's Street View shots (2020-08, nº 68) and his marks (5 Dec). North front; e from
// the east end (the viewer's left). A long flat-roofed block: a row of red sectional doors with two rows of small panes,
// between grey concrete pilasters edged with red lines; over the doors a white band, a recessed strip of red-framed
// clerestory glazing and a white fascia. The east bay's up-and-over door stands open as a canopy, the ambulance and a
// command car inside; fire engines and ambulances stand behind the other doors in the one long hall.
import * as THREE from 'three';
import { paintMat, glassMat, textTex, front } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { mats } from './facade';
import { phMat } from './phTex';

const RING: P[] = [[-555.2, 329.7], [-475.7, 309.5], [-470.9, 327.1], [-551.0, 345.7]];

function build(cb: CB) {
  let F: ReturnType<typeof front>['F'], L: number;
  try { ({ F, L } = front([-555.2, 329.7], [-475.7, 309.5], RING)); } catch { ({ F, L } = front([-475.7, 309.5], [-555.2, 329.7], RING)); }
  const g = cb.base(RING), Y = (v: number) => g + v, H = 10.2, DH = 4.9, D = 16.5;
  const n = [F.W(0, 1)[0] - F.W(0, 0)[0], F.W(0, 1)[1] - F.W(0, 0)[1]], t = [F.W(1, 0)[0] - F.W(0, 0)[0], F.W(1, 0)[1] - F.W(0, 0)[1]];
  const toLeft = t[0] * -n[1] + t[1] * n[0] > 0, S = (e: number) => (toLeft ? L - e : e);
  const box = (m: THREE.Material, e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.box(m, F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const solid = (e0: number, e1: number, o0: number, o1: number, y0: number, y1: number) => { const a = S(e0), b = S(e1); cb.solid(F, Math.min(a, b), Math.max(a, b), o0, o1, Y(y0), Y(y1)); };
  const panel = (m: THREE.Material, e: number, o: number, y: number, w: number, h: number) => { const [x, z] = F.W(S(e), o); cb.b.add(m, new THREE.BoxGeometry(w, h, 0.03), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeScale(toLeft ? -1 : 1, 1, 1)).setPosition(x, Y(y), z)); };
  const white = paintMat('#f2f1ec', 0.85, 0), conc = paintMat('#b9b8b3', 0.9, 0), red = paintMat('#c0282c', 0.55, 0.15);
  const redD = paintMat('#a52024', 0.55, 0.15), gl = glassMat(), floor = paintMat('#8f8d88', 0.9, 0);
  // the upper floors over the hall; the ground floor is one open hall behind the doors
  cb.mass(paintMat('#f2f1ec', 0.9, 0), RING, Y(DH), Y(H));
  box(mats.plaster('#f3f2ed'), 0, L, -0.02, 0.02, DH, H);
  box(white, 0, L, -D, 0, DH - 0.2, DH);                                  // the hall's ceiling
  box(floor, 0, L, -D, 0, -0.3, 0.03);
  box(white, 0, L, -D - 0.3, -D, -0.3, DH); solid(0, L, -D - 0.3, -D, -0.3, DH);   // back wall
  box(white, -0.3, 0, -D, 0, -0.3, DH); solid(-0.3, 0, -D, 0, -0.3, DH);
  box(white, L, L + 0.3, -D, 0, -0.3, DH); solid(L, L + 0.3, -D, 0, -0.3, DH);
  // over the doors: white band, recessed clerestory, white fascia
  const gy0 = DH + 2.0, gy1 = gy0 + 1.6;
  box(white, 0, L, -0.02, 0.12, DH - 0.1, gy0);
  box(gl, 0, L, -0.35, -0.3, gy0, gy1);
  box(white, 0, L, -0.02, 0.12, gy1, H);
  box(white, 0, L, -0.35, 0.12, gy0 - 0.05, gy0);
  for (let e = 0.7; e < L; e += 1.45) box(red, e - 0.04, e + 0.04, -0.33, -0.25, gy0, gy1);
  box(red, 0, L, -0.33, -0.25, gy0 + 0.75, gy0 + 0.8);
  // the bays: 12 doors between pilasters, numbered from the east end
  const NB = 12, PW = 0.9, BW = (L - PW) / NB;
  const truckBody = paintMat('#c2181f', 0.45, 0.2), wht = paintMat('#f4f4f2', 0.5, 0.1), tyre = paintMat('#1c1c1e', 0.9, 0);
  const blue = new THREE.MeshStandardMaterial({ color: '#3a6cff', emissive: '#1b3fd0', emissiveIntensity: 0.6 });
  const ambTxt = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(256, 64, (x) => { x.fillStyle = '#c2181f'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#ffffff'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.fillText('AMBULÂNCIA', 128, 30); x.font = 'bold 20px Arial'; x.fillText('EMERGÊNCIA', 128, 56); }) });
  cb.b.setUV(ambTxt, 1, true);
  const wheels = (e: number, oc: number, half: number, len: number) => {
    for (const o of [oc + len / 2 - 1.0, oc - len / 2 + 1.1]) for (const s of [-1, 1]) {
      const [x, z] = F.W(S(e + s * half), o);
      cb.b.add(tyre, new THREE.CylinderGeometry(0.45, 0.45, 0.3, 14).rotateZ(Math.PI / 2), new THREE.Matrix4().makeRotationY(F.rot).setPosition(x, Y(0.45), z));
    }
  };
  /** A vehicle facing out of its bay, nose at o = nose. */
  const vehicle = (kind: 'amb' | 'engine' | 'car', e: number, nose: number) => {
    if (kind === 'amb') {
      const len = 6.0, oc = nose - len / 2;
      box(truckBody, e - 1.05, e + 1.05, nose - len, nose - 1.3, 0.55, 2.8);              // the box body
      box(truckBody, e - 1.0, e + 1.0, nose - 1.3, nose, 0.55, 1.35);                      // bonnet
      box(truckBody, e - 1.0, e + 1.0, nose - 1.3, nose - 0.5, 1.35, 2.25);                // cab
      box(gl, e - 0.92, e + 0.92, nose - 0.55, nose - 0.48, 1.4, 2.15);
      box(wht, e - 1.06, e + 1.06, nose - len, nose - 1.3, 1.25, 1.45);                    // the white side band
      panel(ambTxt, e, nose - 1.29, 2.52, 1.9, 0.48);
      box(blue, e - 0.8, e + 0.8, nose - 1.6, nose - 1.35, 2.8, 2.95);
      wheels(e, oc, 0.9, len); solid(e - 1.05, e + 1.05, nose - len, nose, 0, 2.8);
    } else if (kind === 'engine') {
      const len = 8.0, oc = nose - len / 2;
      box(truckBody, e - 1.25, e + 1.25, nose - len, nose - 2.2, 0.6, 3.0);                // body with the lockers
      for (let o = nose - len + 0.3; o < nose - 2.4; o += 1.35) for (const s of [-1, 1]) box(redD, s > 0 ? e + 1.25 : e - 1.27, s > 0 ? e + 1.27 : e - 1.25, o, o + 1.2, 0.9, 2.6);
      box(truckBody, e - 1.25, e + 1.25, nose - 2.2, nose, 0.6, 2.9);                      // the crew cab
      box(gl, e - 1.15, e + 1.15, nose - 0.04, nose + 0.02, 1.75, 2.7);
      box(wht, e - 1.27, e + 1.27, nose - len, nose, 1.4, 1.55);
      box(paintMat('#c9cbcd', 0.4, 0.7), e - 1.2, e + 1.2, nose - len + 0.2, nose - 2.4, 3.0, 3.15);   // the ladder rack
      box(blue, e - 1.0, e + 1.0, nose - 0.6, nose - 0.3, 2.9, 3.05);
      box(tyre, e - 1.25, e + 1.25, nose - 0.08, nose + 0.05, 0.6, 0.95);                  // bumper
      wheels(e, oc, 1.1, len); solid(e - 1.27, e + 1.27, nose - len, nose, 0, 3.15);
    } else {
      const len = 4.8, oc = nose - len / 2;
      box(truckBody, e - 0.95, e + 0.95, nose - len, nose, 0.4, 1.3);
      box(truckBody, e - 0.9, e + 0.9, nose - len + 0.3, nose - 1.4, 1.3, 2.0);
      box(gl, e - 0.85, e + 0.85, nose - 1.45, nose - 1.38, 1.35, 1.95);
      box(blue, e - 0.6, e + 0.6, nose - 2.2, nose - 1.95, 2.0, 2.1);
      wheels(e, oc, 0.8, len); solid(e - 0.95, e + 0.95, nose - len, nose, 0, 2.1);
    }
  };
  const VEH: ('amb' | 'engine')[] = ['amb', 'engine', 'amb', 'engine', 'engine', 'amb', 'engine', 'amb', 'engine', 'engine', 'amb', 'engine'];
  for (let i = 0; i < NB; i++) {
    const e0 = PW + i * BW, e1 = e0 + BW - PW, c = (e0 + e1) / 2;
    // the pilaster to its left (east), grey with a red line down each edge
    const p0 = e0 - PW;
    box(conc, p0, e0, 0, 0.18, -0.3, H - 0.05); solid(p0, e0, -0.3, 0.18, -0.3, DH);
    for (const pe of [p0 + 0.08, e0 - 0.16]) box(red, pe, pe + 0.08, 0.18, 0.2, 0.3, H - 0.3);
    if (i === 1) {
      // open: the up-and-over door tilted out over the apron as a canopy; the ambulance and the command car inside
      const w = e1 - e0, [x, z] = F.W(S(c), 1.0);
      cb.b.add(red, new THREE.BoxGeometry(w, 0.06, 2.3), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(0.32)).setPosition(x, Y(DH - 0.75), z));
      for (let k = 0; k < 6; k++) { const [rx, rz] = F.W(S(e0 + 0.3 + k * (w - 0.6) / 5), 1.0); cb.b.add(redD, new THREE.BoxGeometry(0.05, 0.1, 2.3), new THREE.Matrix4().makeRotationY(F.rot).multiply(new THREE.Matrix4().makeRotationX(0.32)).setPosition(rx, Y(DH - 0.72), rz)); }
      vehicle('amb', c - 1.4, -0.8);
      vehicle('car', c + 1.5, -2.0);
      continue;
    }
    // a closed sectional door: vertical ribs, two rows of small panes
    box(red, e0, e1, -0.06, 0.0, 0, DH - 0.1); solid(e0, e1, -0.1, 0.0, 0, DH - 0.1);
    for (let e = e0 + 0.15; e < e1 - 0.1; e += 0.3) box(redD, e, e + 0.05, 0.0, 0.03, 0.05, DH - 0.15);
    const np = 7, pw = (e1 - e0 - 0.4) / np;
    for (const y of [2.45, 3.1]) for (let k = 0; k < np; k++) {
      box(gl, e0 + 0.2 + k * pw + 0.06, e0 + 0.2 + (k + 1) * pw - 0.06, 0.0, 0.04, y, y + 0.5);
    }
    vehicle(VEH[i === 0 ? 0 : i - 1], c, -0.6);
  }
  // the roof: a shallow corrugated-iron gable along the block, ridge mid-depth (Esri imagery), behind the fascia
  {
    const roof = phMat('corrugated_iron_02', 1, { color: '#ffffff' });
    const RD = 16.4, rise = 1.4, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const quad = (o0: number, y0: number, o1: number, y1: number) => {
      const b = pos.length / 3, sl = Math.hypot(o1 - o0, y1 - y0);
      for (const [e, o, y, u, v] of [[0, o0, y0, 0, 0], [L, o0, y0, L / 2, 0], [0, o1, y1, 0, sl / 2], [L, o1, y1, L / 2, sl / 2]]) { const [x, z] = F.W(S(e), o); pos.push(x, Y(y), z); uv.push(u, v); }
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b, b + 2, b + 1, b + 1, b + 2, b + 3);
    };
    quad(-0.3, H - 0.3, -RD / 2, H - 0.3 + rise);
    quad(-RD, H - 0.3, -RD / 2, H - 0.3 + rise);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    cb.b.add(roof, geo);
  }
  // the emergency sign on the east corner pilaster: red cross over EMERGÊNCIA, an arrow pointing in (2020-08)
  {
    const sg = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textTex(128, 192, (x) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 192); x.strokeStyle = '#c4161c'; x.lineWidth = 6; x.strokeRect(3, 3, 122, 122);
      x.fillStyle = '#c4161c'; x.fillRect(49, 18, 30, 92); x.fillRect(18, 49, 92, 30);
      x.fillRect(0, 128, 128, 26); x.fillStyle = '#ffffff'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.fillText('EMERGÊNCIA', 64, 147);
      x.fillStyle = '#c4161c'; x.beginPath(); x.moveTo(96, 160); x.lineTo(40, 186); x.lineTo(60, 166); x.closePath(); x.fill();
    }) });
    cb.b.setUV(sg, 1, true);
    panel(sg, 0.45, 0.28, 3.3, 0.75, 1.1);
  }
  // the west end pilaster
  box(conc, L - PW, L, 0, 0.18, -0.3, H - 0.05);
}

const mod: RefModule = { name: 'bombeiros-garage', ids: [686639718], build };
export default mod;
