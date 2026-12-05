// Mercado Municipal de Vila Real de Santo António (OSM 263130014), Rua António Vicente Campinas / Rua Prof. Egas
// Moniz, rebuilt from Street View 2026-05 and Apple Look Around 2019-04 in Ricardo's photo folder (it was a plain
// grey box). A long 1980s market hall: a white concrete frame, the ground floor of shop fronts between the columns
// (glazing, some blue and green panels, grilles), a band of steel-framed clerestory windows over it, a white fascia
// and a low metal roof. On each short end a tall white entrance tower with a clipped-gable top, a big gable-headed
// window over a terracotta band; on the north one the opening into the hall under "MERCADO MUNICIPAL / VILA REAL
// STO. ANTÓNIO". The long sides: plain white walls on a grey plinth under the clerestory band.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { trs } from './kit';
import { CB, Fr, textTex, type P } from './civicKit';

export const MERCADO_MUN_BUILDINGS = [263130014];
const RING: P[] = [[-543.8, 103.7], [-567.9, 15.4], [-520.7, 2.6], [-519.0, 8.8], [-526.9, 11.0], [-525.9, 14.6], [-524.9, 18.7], [-523.9, 22.4], [-523.0, 25.9], [-522.0, 29.5], [-521.0, 33.6], [-519.9, 37.9], [-518.9, 41.6], [-517.7, 45.7], [-516.4, 50.5], [-515.6, 53.8], [-514.5, 57.5], [-513.4, 61.5], [-512.3, 65.5], [-511.3, 69.4], [-510.1, 73.8], [-508.9, 78.4], [-507.6, 83.0], [-506.4, 87.4], [-505.4, 91.3], [-497.0, 89.0], [-496.5, 90.9]];
const H = 7.0, LOW = 3.5, CL0 = 4.1, CL1 = 6.2, TOWER = 11.2, BAY = 4.2;

const inPoly = (x: number, z: number, p: P[]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** Clerestory: steel frames, 3 x 2 panes per 1.4 m, some opaque, a few louvred. One bay = 4.2 m. */
function clerTex() {
  return rep(textTex(384, 192, (x) => {
    x.fillStyle = '#d9dcdc'; x.fillRect(0, 0, 384, 192);
    for (let c = 0; c < 9; c++) for (let r = 0; r < 3; r++) {
      const X = 6 + c * 42, Y = 8 + r * 60, k = (c * 7 + r * 3) % 11;
      const g = x.createLinearGradient(X, Y, X, Y + 54); g.addColorStop(0, '#5f7680'); g.addColorStop(1, '#33444c');
      x.fillStyle = k === 3 ? '#c9cfd1' : k === 7 ? '#2f5f9e' : g; x.fillRect(X, Y, 36, 54);
      if (k === 5) { x.fillStyle = '#9aa3a6'; for (let l = 0; l < 54; l += 7) x.fillRect(X, Y + l, 36, 3); }
    }
    x.fillStyle = '#8d9497'; for (let c = 0; c <= 3; c++) x.fillRect(c * 126 + 1, 0, 4, 192);
  }));
}
/** Ground floor shop fronts: aluminium glazing, blue / green panels, roller grilles; one bay. */
function shopTex(seed: number) {
  return rep(textTex(256, 224, (x) => {
    x.fillStyle = '#c8cbcb'; x.fillRect(0, 0, 256, 224);
    const kind = seed % 4;
    for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) {
      const X = 6 + c * 62, Y = 8 + r * 106;
      const g = x.createLinearGradient(X, Y, X + 50, Y + 100); g.addColorStop(0, '#4d5f68'); g.addColorStop(1, '#222d33');
      x.fillStyle = kind === 1 && r === 1 ? '#2152a8' : kind === 2 && c === 1 ? '#3b8a5a' : g;
      x.fillRect(X, Y, 56, 100);
      if (kind === 3) { x.fillStyle = 'rgba(210,214,214,0.85)'; for (let l = 0; l < 100; l += 9) x.fillRect(X, Y + l, 56, 2); for (let l = 0; l < 56; l += 9) x.fillRect(X + l, Y, 2, 100); }
    }
    x.fillStyle = '#9a9fa1'; x.fillRect(0, 108, 256, 6);
  }));
}
/** The tower's window: gable-headed, steel grid; an orange band and a row of louvres under it. */
function towerWinTex() {
  return textTex(256, 384, (x) => {
    x.clearRect(0, 0, 256, 384);
    x.fillStyle = '#5a6a72';
    x.beginPath(); x.moveTo(0, 60); x.lineTo(128, 0); x.lineTo(256, 60); x.lineTo(256, 250); x.lineTo(0, 250); x.closePath(); x.fill();
    x.save(); x.clip();
    for (let c = 0; c < 4; c++) for (let r = 0; r < 5; r++) { const g = x.createLinearGradient(0, r * 50, 0, r * 50 + 46); g.addColorStop(0, '#7f97a3'); g.addColorStop(1, '#3c4d56'); x.fillStyle = g; x.fillRect(6 + c * 63, r * 50 + 4, 56, 44); }
    x.restore();
    x.fillStyle = '#c47a5a'; x.fillRect(0, 250, 256, 50);
    x.fillStyle = '#4b5458'; x.fillRect(0, 300, 256, 84);
    for (let c = 0; c < 5; c++) { x.fillStyle = '#8e979b'; x.fillRect(4 + c * 50, 306, 46, 72); x.fillStyle = '#5d676b'; for (let l = 0; l < 72; l += 6) x.fillRect(4 + c * 50, 306 + l, 46, 2); }
  });
}
function signTex() {
  return textTex(512, 128, (x) => {
    x.fillStyle = '#b96b4c'; x.fillRect(0, 0, 512, 128);
    x.fillStyle = '#f4ece2'; x.textAlign = 'center'; x.font = 'bold 44px Arial, Helvetica, sans-serif';
    x.fillText('MERCADO MUNICIPAL', 256, 54); x.fillText('VILA REAL STO. ANTÓNIO', 256, 108);
  });
}

export function buildMercadoMunicipal(terrain: Terrain, phys: Physics | null): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'mercado-municipal';
  const cb = new CB(terrain, phys);
  let g = 1e9; for (const p of RING) g = Math.min(g, cb.ground(p));
  const wall = new THREE.MeshStandardMaterial({ color: '#efeeea', roughness: 0.9 });
  const frame = new THREE.MeshStandardMaterial({ color: '#e6e6e2', roughness: 0.85 });
  const plinth = new THREE.MeshStandardMaterial({ color: '#8f9293', roughness: 0.9 });
  const roofM = new THREE.MeshStandardMaterial({ color: '#a9aeb0', roughness: 0.6, metalness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2f31', roughness: 0.9 });
  const clerM = new THREE.MeshStandardMaterial({ map: clerTex(), roughness: 0.35, metalness: 0.2 });
  const shopM = [0, 1, 2, 3].map((k) => new THREE.MeshStandardMaterial({ map: shopTex(k), roughness: 0.35, metalness: 0.2 }));
  const twM = new THREE.MeshStandardMaterial({ map: towerWinTex(), transparent: true, alphaTest: 0.3, roughness: 0.4 });
  const sgM = new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.6 });
  for (const m of [clerM, twM, sgM, ...shopM]) cb.b.setUV(m, 1, true);
  cb.b.setUV(wall, 3); cb.b.setUV(frame, 3);

  cb.mass(wall, RING, g - 0.6, g + H);
  cb.mass(roofM, RING, g + H, g + H + 0.12, false);

  const panel = (m: THREE.Material, F: Fr, s0: number, s1: number, o: number, y0: number, y1: number, cellW: number) => {
    const w = s1 - s0, h = y1 - y0, pg = new THREE.PlaneGeometry(w, h), uv = pg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / cellW, uv.getY(i));
    const [x, z] = F.W((s0 + s1) / 2, o);
    cb.b.add(m, pg, trs(x, g + (y0 + y1) / 2, z, F.rot));
  };
  const outFrame = (a: P, b: P) => {
    const f = Fr.on(a, b), m = [(a[0] + b[0]) / 2 + f.nx * 0.3, (a[1] + b[1]) / 2 + f.nz * 0.3] as const;
    return inPoly(m[0], m[1], RING) ? Fr.on(b, a) : f;
  };
  /** A tower on edge frame F centred at s: clipped gable, proud by 1.1 m. */
  const tower = (F: Fr, s: number, open: boolean) => {
    const TW = 7.2, D = 1.1, sh = new THREE.Shape();
    sh.moveTo(-TW / 2, 0); sh.lineTo(TW / 2, 0); sh.lineTo(TW / 2, TOWER - 1.6); sh.lineTo(1.4, TOWER); sh.lineTo(-1.4, TOWER); sh.lineTo(-TW / 2, TOWER - 1.6); sh.closePath();
    if (open) { const h = new THREE.Path(); h.moveTo(-1.7, 0); h.lineTo(1.7, 0); h.lineTo(1.7, LOW); h.lineTo(-1.7, LOW); h.closePath(); sh.holes.push(h); }
    const eg = new THREE.ExtrudeGeometry(sh, { depth: D + 0.3, bevelEnabled: false }); eg.translate(0, 0, -0.3);
    cb.geo(wall, eg, F, s, 0, g - 0.3);
    // window (with its orange band and louvres) and, on the open one, the sign and the dark passage
    const [x, z] = F.W(s, D + 0.01); const wm = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 6.3), twM);
    wm.position.set(x, g + LOW + 0.9 + 3.15 + (open ? 0.6 : 0), z); wm.rotation.y = F.face; cb.extras.push(wm);
    if (open) {
      panel(sgM, F, s - 1.9, s + 1.9, D + 0.02, LOW + 0.1, LOW + 1.05, 3.8);
      cb.box(dark, F, s - 1.7, s + 1.7, -0.6, -0.3, g, g + LOW);
      cb.box(frame, F, s - 1.7, s + 1.7, -0.6, D, g + LOW - 0.02, g + LOW);
      cb.box(plinth, F, s - 1.7, s + 1.7, -0.6, D, g - 0.3, g + 0.06);
    }
    cb.solid(F, s - TW / 2, s + TW / 2, -0.3, D, g, g + TOWER);
    if (open) { /* the passage stays walkable as far as the hall wall */ }
    cb.box(frame, F, s - TW / 2 - 0.05, s + TW / 2 + 0.05, -0.3, D + 0.05, g + TOWER - 1.6 - 0.15, g + TOWER - 1.6) ;
  };

  /** Café Snack Bar O Mestre Abílio: the beige canvas enclosure with clear plastic windows in front of the south
   *  end, near its west corner (Street View 2026-05). */
  const abilio = (F: Fr, L: number) => {
    // s of the point x = -540 on this edge
    const [x0] = F.W(0, 0), [x1] = F.W(L, 0), sc = ((-540 - x0) / (x1 - x0)) * L, W2 = 2.9, D = 3.6, HT = 2.7;
    const canvas = new THREE.MeshStandardMaterial({ color: '#e6dcc2', roughness: 0.95 });
    const pvc = new THREE.MeshStandardMaterial({ map: textTex(128, 128, (x) => {
      x.fillStyle = 'rgba(70,80,82,0.55)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(235,235,230,0.9)'; x.lineWidth = 2;
      for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32, 128); x.stroke(); x.beginPath(); x.moveTo(0, k * 32); x.lineTo(128, k * 32); x.stroke(); }
    }), transparent: true, roughness: 0.2, side: THREE.DoubleSide });
    cb.b.setUV(pvc, 1, true);
    const sign = new THREE.MeshStandardMaterial({ map: textTex(1024, 128, (x) => {
      x.fillStyle = '#e6dcc2'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#5a3b26'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = 'bold 66px Georgia, serif'; x.fillText('Café • Snack Bar O Mestre Abílio', 512, 68);
    }), roughness: 0.9 });
    cb.b.setUV(sign, 1, true);
    cb.box(canvas, F, sc - W2, sc + W2, 0.2, D, g + HT - 0.05, g + HT + 0.15);                  // roof
    cb.box(canvas, F, sc - W2, sc + W2, D - 0.05, D, g + HT - 0.65, g + HT);                    // front valance
    panel(sign, F, sc - W2 + 0.1, sc + W2 - 0.1, D + 0.01, HT - 0.6, HT - 0.05, 2 * W2 - 0.2);
    for (const s0 of [sc - W2, sc + W2 - 0.06]) cb.box(canvas, F, s0, s0 + 0.06, 0.2, D, g, g + HT);
    cb.box(canvas, F, sc - W2, sc + W2, D - 0.05, D, g, g + 0.55);                               // the canvas skirt
    for (let k = 0; k < 3; k++) { const a = sc - W2 + 0.1 + k * ((2 * W2 - 0.2) / 3); panel(pvc, F, a + 0.05, a + (2 * W2 - 0.2) / 3 - 0.05, D - 0.02, 0.55, HT - 0.65, 1); }
    for (const s0 of [sc - W2 + 0.03, sc + W2 - 0.03]) { const Fs = F.sub(s0, 0); void Fs; }
    cb.solid(F, sc - W2, sc + W2, 0.2, D, g, g + HT);
    // tables and chairs inside, dark
    const dk = new THREE.MeshStandardMaterial({ color: '#3a3532', roughness: 0.7 });
    for (const s1 of [sc - 1.5, sc + 1.5]) { cb.box(dk, F, s1 - 0.4, s1 + 0.4, 1.4, 2.2, g + 0.72, g + 0.76); cb.box(dk, F, s1 - 0.05, s1 + 0.05, 1.75, 1.85, g, g + 0.72); }
  };
  for (let i = 0; i < RING.length; i++) {
    const a = RING[i], b = RING[(i + 1) % RING.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1.5) continue;
    const F = outFrame(a, b);
    const main = i === 1, south = i === RING.length - 1, long = i === 0 || L > 30;
    // fascia, the clerestory band, the plinth
    cb.box(frame, F, -0.05, L + 0.05, 0, 0.12, g + CL1, g + H + 0.18);
    if (L > 3.5 && (main || south || long)) panel(clerM, F, 0.15, L - 0.15, 0.03, CL0, CL1, BAY);
    cb.box(frame, F, -0.05, L + 0.05, 0, 0.18, g + LOW, g + CL0);
    if (main || south) {
      const n = Math.max(1, Math.round(L / BAY)), bw = L / n;
      for (let k = 0; k < n; k++) panel(shopM[(k * 3) % 4], F, k * bw + 0.2, (k + 1) * bw - 0.2, 0.03, 0.15, LOW, bw - 0.4);
      for (let k = 0; k <= n; k++) cb.box(frame, F, k * bw - 0.2, k * bw + 0.2, 0, 0.3, g - 0.3, g + H);
      // the shop awnings by the corners (Snack Bar JB and the other cafe)
      cb.box(new THREE.MeshStandardMaterial({ color: '#d9d2c3', roughness: 0.8 }), F, 2 * bw + 0.3, 4 * bw - 0.3, 0.3, 2.0, g + 2.75, g + 2.85);
      if (main) tower(F, L / 2, true);
      else abilio(F, L);
    } else {
      cb.box(plinth, F, -0.05, L + 0.05, 0, 0.05, g - 0.3, g + 0.9);
      if (L > 8) { const n = Math.round(L / BAY); for (let k = 0; k <= n; k++) cb.box(frame, F, (k * L) / n - 0.18, (k * L) / n + 0.18, 0, 0.2, g - 0.3, g + H); }
    }
  }

  grp.add(cb.build('mercado-municipal'));
  return grp;
}
