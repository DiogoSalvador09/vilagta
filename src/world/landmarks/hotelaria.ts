// Escola de Hotelaria e Turismo de Vila Real de Santo António (Rua Dr. Teófilo Braga), rebuilt from Ricardo's
// Street View shots (May 2026): the front, the close-up of the porch sign, both sides and the back.
//
// The block is a U round a courtyard: a two-storey front range on Teófilo Braga (two wings with hipped tile roofs and
// Algarve chimneys either side of a recessed centre), single-storey wings down Eça de Queirós (west) and Camilo
// Castelo Branco (east), and a single-storey back range on Conselheiro Frederico Ramirez. White stucco; every window
// is a long band in sand-coloured stone (three three-light windows with stone panels between), a blind arch over each
// window and a small stone corbel under it; round "porthole" windows by the centre, TURISMO / Hotelaria lettered over
// the lower ones. The entrance is a flat-roofed porch: pierced white screens either side of a round arch, the
// Turismo de Portugal sign on its fascia, half-round steps up from the gate. A low white wall with pierced panels runs
// round the whole lot; two solid blocks with plaques flank the iron gate. Out on the plaza: the white litter bin,
// the MUPI poster stand, a bench and the bronze of a seated girl reading, on its corten-steel block.
//
// Wall, roof-tile and stone textures and the bench: Poly Haven (CC0): white_stucco, clay_roof_tiles_02,
// plastered_wall_03, modular_street_seating.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { trs } from './kit';
import { CB, Fr, type P, paintMat, letters, textTex } from './civicKit';

const BASE = import.meta.env.BASE_URL;

// ---------- the lot: s along the front wall from the Eça de Queirós corner east, d inward from the front wall ----------
const A: P = [-287.6, 46.3], B: P = [-247.9, 35.2];   // the OSM grounds' front edge (the wall on Teófilo Braga)
const L = Fr.on(A, B);                                  // o > 0 = out to the street, so d = -o
const W = (s: number, d: number): P => L.W(s, -d);
/** Frame on a wall from (s0, d0) to (s1, d1): its s runs that way, its o points to the right of the travel. */
const wf = (s0: number, d0: number, s1: number, d1: number) => Fr.on(W(s0, d0), W(s1, d1));
/** The lot's corners (s, d): the OSM grounds outline in lot coordinates. */
const LOT: [number, number][] = [[0, 0], [41.2, 0], [42.4, 50.6], [0.9, 51.0]];

// ---------- the building (s, d in metres) ----------
const S0 = 2.2, S1 = 36.2;            // outer walls west / east
const DF = 7, DR = 19, DB = 41;       // front of the wings, back of the front range, back wall
const CS0 = 15.4, CS1 = 22.9, DC = 8.5;   // the recessed centre
const WS1 = 11.2, ES0 = 27.2;         // inner walls of the side wings (courtyard between)
const DBW = 33;                       // the back range's courtyard wall
const FLOOR = 0.75;                   // ground floor over the street (the porch steps)
const EAVE2 = 8.1, EAVEC = 7.8, EAVE1 = 4.6, PITCH = 0.42;
const BAND0 = 1.85, STOREY = 3.6;     // sill of the ground-floor window band, floor to floor

// ---------- Poly Haven textures ----------
const tl = new THREE.TextureLoader();
function phTex(id: string, kind: 'diff' | 'nor' | 'rough', aniso = 8): THREE.Texture {
  const t = tl.load(`${BASE}assets/tex/hotelaria/${id}_${kind}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
  if (kind === 'diff') t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function phMat(id: string, color: THREE.ColorRepresentation, nScale = 1, side: THREE.Side = THREE.FrontSide): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color, map: phTex(id, 'diff'), normalMap: phTex(id, 'nor'), roughnessMap: phTex(id, 'rough'),
    normalScale: new THREE.Vector2(nScale, nScale), roughness: 1, metalness: 0, side,
  });
}

// ---------- canvas textures ----------
/** The pierced panels of the yard wall: rows of pinwheels, four triangular holes round a solid cross (one per cell). */
function wallLatticeTex(): THREE.CanvasTexture {
  const t = textTex(256, 256, (x) => {
    x.clearRect(0, 0, 256, 256);
    x.fillStyle = '#f3f1ec'; x.fillRect(0, 0, 256, 256);
    x.globalCompositeOperation = 'destination-out';
    const c = 128, g = 9, r = 116;
    for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {   // a right triangle in each quadrant, turned round the centre
      x.beginPath();
      x.moveTo(c + sx * g, c + sy * g); x.lineTo(c + sx * r, c + sy * g); x.lineTo(c + sx * g, c + sy * r);
      x.closePath(); x.fill();
    }
    x.globalCompositeOperation = 'source-over';
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** The porch screens: a close grid of square openings turned 45 degrees, a small cross between them. */
function porchLatticeTex(): THREE.CanvasTexture {
  const t = textTex(128, 128, (x) => {
    x.fillStyle = '#f4f3ef'; x.fillRect(0, 0, 128, 128);
    x.globalCompositeOperation = 'destination-out';
    for (const [cx, cy] of [[32, 32], [96, 32], [32, 96], [96, 96]]) {
      x.beginPath(); x.moveTo(cx, cy - 22); x.lineTo(cx + 22, cy); x.lineTo(cx, cy + 22); x.lineTo(cx - 22, cy); x.closePath(); x.fill();
    }
    for (const [cx, cy] of [[0, 0], [64, 0], [128, 0], [0, 64], [64, 64], [128, 64], [0, 128], [64, 128], [128, 128]]) {
      x.fillRect(cx - 4, cy - 10, 8, 4); x.fillRect(cx - 4, cy + 6, 8, 4); x.fillRect(cx - 10, cy - 4, 4, 8); x.fillRect(cx + 6, cy - 4, 4, 8);
    }
    x.globalCompositeOperation = 'source-over';
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** The beirado: the eave's double row of tile ends over a white band (one texture = 8 tiles, 1.6 m). */
function beiradoTex(): THREE.CanvasTexture {
  const t = textTex(512, 96, (x) => {
    x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, 512, 96);
    for (const [y, off, col] of [[30, 0, '#a9523a'], [62, 32, '#b65f40']] as const) {
      for (let i = -1; i < 9; i++) {
        const cx = i * 64 + 32 + off;
        x.fillStyle = col; x.beginPath(); x.ellipse(cx, y, 30, 22, 0, 0, Math.PI); x.fill();
        x.fillStyle = 'rgba(40,10,0,0.35)'; x.beginPath(); x.ellipse(cx, y + 2, 18, 11, 0, 0, Math.PI); x.fill();
      }
    }
    x.fillStyle = '#a24a33'; x.fillRect(0, 0, 512, 10);
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
/** The porch sign, as in the close-up: TURISMO DE / PORTUGAL, the logo, Escola de / V.R. Sto. António. */
function signTex(): THREE.CanvasTexture {
  return textTex(2048, 400, (x) => {
    x.fillStyle = '#eef0f0'; x.fillRect(0, 0, 2048, 400);
    x.strokeStyle = '#222a33'; x.lineWidth = 14; x.strokeRect(10, 10, 2028, 380);
    x.fillStyle = '#1d1f22'; x.textBaseline = 'alphabetic'; x.textAlign = 'center';
    x.font = '96px Arial, Helvetica, sans-serif'; x.fillText('TURISMO DE', 410, 170);
    x.font = 'bold 128px Arial, Helvetica, sans-serif'; x.fillText('PORTUGAL', 410, 300);
    turismoLogo(x, 870, 40, 1.0);
    x.fillStyle = '#4a4f55'; x.fillRect(1100, 40, 5, 320);
    x.fillStyle = '#1d1f22'; x.textAlign = 'left';
    const fit = (t: string, px: number, bold: boolean, y: number) => {   // as big as fits between the divider and the border
      x.font = `${bold ? 'bold ' : ''}${px}px Arial, Helvetica, sans-serif`;
      const w = x.measureText(t).width; if (w > 850) x.font = `${bold ? 'bold ' : ''}${Math.floor((px * 850) / w)}px Arial, Helvetica, sans-serif`;
      x.fillText(t, 1150, y);
    };
    fit('Escola de', 104, false, 170); fit('V.R. Sto. António', 112, true, 305);
  });
}
/** Turismo de Portugal's mark: orange sun, a green and a red figure with raised arms, blue waves (320 x 320 at k=1). */
function turismoLogo(x: CanvasRenderingContext2D, ox: number, oy: number, k: number) {
  x.save(); x.translate(ox, oy); x.scale(k, k);
  x.fillStyle = '#e8a35c'; x.beginPath(); x.arc(160, 42, 38, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#1f5a3a';   // green figure (left)
  x.beginPath(); x.moveTo(20, 70); x.lineTo(70, 62); x.lineTo(95, 120); x.lineTo(110, 70); x.lineTo(140, 80); x.lineTo(130, 170);
  x.lineTo(150, 250); x.lineTo(70, 260); x.lineTo(80, 180); x.lineTo(40, 140); x.closePath(); x.fill();
  x.fillStyle = '#b3242c';   // red figure (right)
  x.beginPath(); x.moveTo(170, 80); x.lineTo(200, 100); x.lineTo(240, 40); x.lineTo(290, 50); x.lineTo(260, 120); x.lineTo(245, 170);
  x.lineTo(255, 250); x.lineTo(175, 255); x.lineTo(185, 170); x.closePath(); x.fill();
  x.strokeStyle = '#5b9bd5'; x.lineWidth = 12; x.lineCap = 'round';   // the waves
  x.beginPath(); x.moveTo(20, 290);
  for (let i = 0; i < 4; i++) { const a = 20 + i * 70; x.bezierCurveTo(a + 15, 265, a + 45, 265, a + 50, 290); x.bezierCurveTo(a + 55, 310, a + 70, 310, a + 70, 290); }
  x.stroke(); x.restore();
}

export function buildHotelaria(terrain: Terrain, phys: Physics | null): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'hotelaria';
  const cb = new CB(terrain, phys);
  const g = Math.min(...[[S0, DF], [S1, DF], [S1, DB], [S0, DB], [CS0, 5], [CS1, 5]].map(([s, d]) => cb.ground(W(s, d))));
  const fl = g + FLOOR;

  // materials
  const wall = phMat('white_stucco', '#ffffff', 0.6), stone = phMat('plastered_wall_03', '#ffffff', 0.5);
  wall.color.setRGB(1.22, 1.22, 1.2); stone.color.setRGB(2.4, 2.3, 1.85);   // the scans are mid-grey / brown: lift them to the photo's white and pale sand
  const roofM = phMat('clay_roof_tiles_02', '#f2e2d8', 1, THREE.DoubleSide);
  cb.b.setUV(wall, 2.5); cb.b.setUV(stone, 1.2); cb.b.setUV(roofM, 1, true);
  const white = paintMat('#f4f3ef', 0.8, 0), frameW = paintMat('#f6f6f3', 0.45, 0.05), iron = paintMat('#26292b', 0.5, 0.6);
  const glassC = new THREE.MeshStandardMaterial({ color: '#a9b8bf', roughness: 0.06, metalness: 0.4 });   // the panes, curtains behind
  const glassD = new THREE.MeshStandardMaterial({ color: '#3a464e', roughness: 0.06, metalness: 0.4 });
  const arcM = paintMat('#e7e4dc', 0.9, 0), dark = paintMat('#1d2023', 0.9, 0);
  const latW = new THREE.MeshStandardMaterial({ map: wallLatticeTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.92 });
  const latP = new THREE.MeshStandardMaterial({ map: porchLatticeTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.92 });
  const beir = new THREE.MeshStandardMaterial({ map: beiradoTex(), roughness: 0.85, side: THREE.DoubleSide });
  for (const m of [latW, latP, beir]) cb.b.setUV(m, 1, true);

  /** Box in lot coordinates. */
  const lbox = (m: THREE.Material, s0: number, s1: number, d0: number, d1: number, y0: number, y1: number, solid = false) => {
    cb.box(m, L, s0, s1, -d1, -d0, y0, y1);
    if (solid) cb.solid(L, s0, s1, -d1, -d0, y0, y1);
  };
  /** A flat panel with its own repeating UVs (texture cell `cell` m), facing +o of F, both faces drawn. */
  const panel = (m: THREE.Material, F: Fr, s0: number, s1: number, o: number, y0: number, y1: number, cell: number) => {
    const w = s1 - s0, h = y1 - y0, pg = new THREE.PlaneGeometry(w, h), uv = pg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / cell, uv.getY(i) * h / cell);
    const [x, z] = F.W((s0 + s1) / 2, o);
    cb.b.add(m, pg, trs(x, (y0 + y1) / 2, z, F.rot));
  };

  // ---------- masses (walls to just over the eaves; colliders) ----------
  const mass = (s0: number, s1: number, d0: number, d1: number, top: number) => cb.mass(wall, [W(s0, d0), W(s1, d0), W(s1, d1), W(s0, d1)], g - 0.6, top);
  mass(S0, CS0, DF, DR, g + EAVE2);
  mass(CS1, S1, DF, DR, g + EAVE2);
  mass(CS0, CS1, DC, DR, g + EAVEC);
  mass(S0, WS1, DR, DB, g + EAVE1);
  mass(ES0, S1, DR, DB, g + EAVE1);
  mass(WS1, ES0, DBW, DB, g + EAVE1);

  // ---------- roofs: hipped, clay tiles running up the slope, the beirado round the eaves, a white soffit ----------
  const roofH = (r: { a0: number; a1: number; b0: number; b1: number; ye: number }, s: number, d: number) => r.ye + PITCH * Math.min(s - r.a0, r.a1 - s, d - r.b0, r.b1 - d);
  const hip = (s0: number, s1: number, d0: number, d1: number, top: number, ov = 0.45) => {
    const a0 = s0 - ov, a1 = s1 + ov, b0 = d0 - ov, b1 = d1 + ov, ye = top - ov * PITCH;
    const h = Math.min(a1 - a0, b1 - b0) / 2, alongS = a1 - a0 >= b1 - b0;
    const r0: [number, number] = alongS ? [a0 + h, (b0 + b1) / 2] : [(a0 + a1) / 2, b0 + h];
    const r1: [number, number] = alongS ? [a1 - h, (b0 + b1) / 2] : [(a0 + a1) / 2, b1 - h];
    const c00: [number, number] = [a0, b0], c10: [number, number] = [a1, b0], c11: [number, number] = [a1, b1], c01: [number, number] = [a0, b1];
    // each face: its eave (e0 -> e1) and the ridge points over it
    const faces: [number, number][][] = alongS
      ? [[c00, c10, r1, r0], [c11, c01, r0, r1], [c01, c00, r0], [c10, c11, r1]]
      : [[c01, c00, r0, r1], [c10, c11, r1, r0], [c00, c10, r0], [c11, c01, r1]];
    const pos: number[] = [], uvs: number[] = [], k = Math.hypot(1, PITCH), TILE = 1.6;
    const R = { a0, a1, b0, b1, ye };
    for (const f of faces) {
      const [e0, e1] = f, ex = e1[0] - e0[0], ez = e1[1] - e0[1], el = Math.hypot(ex, ez), ux = ex / el, uz = ez / el;
      const pt = (p: [number, number]) => {
        const [x, z] = W(p[0], p[1]), y = roofH(R, p[0], p[1]);
        const along = (p[0] - e0[0]) * ux + (p[1] - e0[1]) * uz, across = Math.abs((p[0] - e0[0]) * uz - (p[1] - e0[1]) * ux);
        return { v: [x, y, z], uv: [along / TILE, (across * k) / TILE] };
      };
      for (let i = 1; i + 1 < f.length; i++) {
        let tri = [pt(f[0]), pt(f[i]), pt(f[i + 1])];
        const [p, q, r] = tri.map((t) => t.v);
        const ny = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
        if (ny < 0) tri = [tri[0], tri[2], tri[1]];
        for (const t of tri) { pos.push(...t.v); uvs.push(...t.uv); }
      }
      // the beirado on this eave, and the white soffit back to the wall
      const Fe = Fr.on(W(e0[0], e0[1]), W(e1[0], e1[1]));
      const out = (() => { const m = Fe.W(el / 2, 0.3), c = W((a0 + a1) / 2, (b0 + b1) / 2); return Math.hypot(m[0] - c[0], m[1] - c[1]) > Math.hypot(Fe.W(el / 2, -0.3)[0] - c[0], Fe.W(el / 2, -0.3)[1] - c[1]); })();
      const F2 = out ? Fe : Fr.on(W(e1[0], e1[1]), W(e0[0], e0[1]));
      panel(beir, F2, 0, el, 0.005, ye - 0.3, ye + 0.02, 1.6);
      cb.box(white, F2, 0, el, -ov, 0, ye - 0.32, ye - 0.26);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    cb.b.add(roofM, geo);
    return R;
  };
  const rL = hip(S0, CS0, DF, DR, g + EAVE2);
  const rR = hip(CS1, S1, DF, DR, g + EAVE2);
  hip(CS0, CS1, DC, DR, g + EAVEC, 0.3);
  hip(S0, WS1, DR, DB, g + EAVE1);
  const rE = hip(ES0, S1, DR, DB, g + EAVE1);
  hip(WS1, ES0, DBW, DB, g + EAVE1);

  // Algarve chimneys (white shaft, pierced lantern, little pyramid and finial) on the back slopes of the front wings
  for (const [s, d, r] of [[8.8, 15.6, rL], [29.4, 15.6, rR]] as const) {
    const y = roofH(r, s, d) - 0.2, F = L;
    cb.box(wall, F, s - 0.38, s + 0.38, -d - 0.3, -d + 0.3, y, y + 1.3);
    cb.box(white, F, s - 0.45, s + 0.45, -d - 0.37, -d + 0.37, y + 1.3, y + 1.38);
    cb.box(wall, F, s - 0.36, s + 0.36, -d - 0.28, -d + 0.28, y + 1.38, y + 1.9);
    for (const sx of [-0.18, 0, 0.18]) cb.box(dark, F, s + sx - 0.05, s + sx + 0.05, -d - 0.29, -d + 0.29, y + 1.48, y + 1.8);
    cb.geo(white, new THREE.ConeGeometry(0.42, 0.45, 4, 1).rotateY(Math.PI / 4), F, s, -d, y + 2.12);
    cb.geo(white, new THREE.SphereGeometry(0.07, 8, 6), F, s, -d, y + 2.4);
  }
  // the louvred roof vent on the east wing (Camilo Castelo Branco side)
  { const s = 31.7, d0 = 29.8, d1 = 32.2, y = roofH(rE, s, 31) - 0.15;
    cb.box(wall, L, s - 0.45, s + 0.45, -d1, -d0, y, y + 0.75);
    for (let d = d0 + 0.25; d < d1 - 0.1; d += 0.3) for (const side of [-1, 1]) cb.box(dark, L, s + side * 0.45 - 0.02, s + side * 0.45 + 0.02, -d - 0.08, -d + 0.08, y + 0.2, y + 0.62);
    cb.box(white, L, s - 0.6, s + 0.6, -d1 - 0.15, -d0 + 0.15, y + 0.75, y + 0.85); }

  // ---------- facade parts ----------
  const WW = 1.75, WH = 1.2, FW = 0.16, PW = 0.7;
  /** A window band: n three-light windows in one stone surround, stone panels between, a blind arch over and a
   *  corbel under each window. Returns the band's length. */
  const band = (F: Fr, s0: number, yb: number, n: number, arches: number[] | 'all' = 'all', glass = glassC): number => {
    const len = n * WW + (n - 1) * PW + 2 * FW, top = yb + 2 * FW + WH;
    cb.box(stone, F, s0, s0 + len, 0, 0.09, yb, yb + FW);
    cb.box(stone, F, s0, s0 + len, 0, 0.09, top - FW, top);
    cb.box(stone, F, s0, s0 + FW, 0, 0.09, yb + FW, top - FW);
    cb.box(stone, F, s0 + len - FW, s0 + len, 0, 0.09, yb + FW, top - FW);
    for (let i = 0; i < n; i++) {
      const c = s0 + FW + i * (WW + PW) + WW / 2;
      if (i < n - 1) cb.box(stone, F, c + WW / 2, c + WW / 2 + PW, 0, 0.07, yb + FW, top - FW);
      cb.box(dark, F, c - WW / 2, c + WW / 2, 0, 0.01, yb + FW, top - FW);
      cb.win(F, c, yb + FW, WW, WH, { frame: frameW, glass, cols: 3, rows: 1, ft: 0.06 });
      if (arches === 'all' || arches.includes(i)) cb.geo(arcM, new THREE.RingGeometry(0.76, 0.81, 28, 1, 0, Math.PI), F, c, 0.012, top);
      corbel(F, c, yb - 0.45);
    }
    return len;
  };
  const corbel = (F: Fr, s: number, y: number) => {
    const c = new THREE.CylinderGeometry(0.13, 0.04, 0.24, 4, 1).rotateY(Math.PI / 4);
    cb.geo(stone, c, F, s, 0.0, y + 0.12, 0, 1, 1, 0.7);
  };
  /** A small window in a stone surround (white frame, two lights). */
  const small = (F: Fr, s: number, y: number, w = 0.75, h = 0.85, frame: THREE.Material = frameW) => {
    const x0 = s - w / 2, x1 = s + w / 2, k = 0.13;   // the stone frame round it
    cb.box(stone, F, x0 - k, x1 + k, 0, 0.07, y - k, y); cb.box(stone, F, x0 - k, x1 + k, 0, 0.07, y + h, y + h + k);
    cb.box(stone, F, x0 - k, x0, 0, 0.07, y, y + h); cb.box(stone, F, x1, x1 + k, 0, 0.07, y, y + h);
    cb.box(dark, F, s - w / 2, s + w / 2, 0, 0.004, y, y + h);
    cb.win(F, s, y, w, h, { frame, glass: glassC, cols: 2, rows: 1, ft: 0.05 });
  };
  const porthole = (F: Fr, s: number, y: number) => {
    cb.geo(stone, new THREE.TorusGeometry(0.46, 0.085, 8, 36), F, s, 0.03, y, 0, 1, 1, 0.6);
    cb.geo(glassD, new THREE.CircleGeometry(0.42, 32), F, s, 0.012, y);
    cb.geo(frameW, new THREE.RingGeometry(0.34, 0.4, 32), F, s, 0.03, y);
    cb.box(frameW, F, s - 0.4, s + 0.4, 0.01, 0.045, y - 0.03, y + 0.03);
  };
  const word = (F: Fr, s: number, y: number, text: string, w: number, h: number, font = '{px}px Arial, Helvetica, sans-serif') => {
    cb.plane(letters(text, { color: '#2b2c2e', font, w: 512, h: Math.round((512 * h) / w) }), F, s, 0.02, y, w, h, { transparent: true });
  };
  const yb0 = g + BAND0, yb1 = yb0 + STOREY, bandMid = FW + WH / 2;

  // front, west wing: a three-window band on each floor, the portholes by the centre, TURISMO over the lower one
  { const F = wf(S0, DF, CS0, DF);
    band(F, 1.6, yb0, 3); band(F, 1.6, yb1, 3);
    porthole(F, 11.4, yb1 + bandMid - 0.3); porthole(F, 11.4, yb0 + bandMid);
    word(F, 11.4, yb0 + bandMid + 0.72, 'TURISMO', 1.1, 0.24, 'bold {px}px Arial, Helvetica, sans-serif'); }
  // front, east wing: porthole + Hotelaria, three windows upstairs, two down
  { const F = wf(CS1, DF, S1, DF);
    porthole(F, 2.0, yb1 + bandMid - 0.3); porthole(F, 2.0, yb0 + bandMid);
    word(F, 2.0, yb0 + bandMid + 0.72, 'Hotelaria', 1.2, 0.26, 'bold {px}px Arial, Helvetica, sans-serif');
    band(F, 4.5, yb1, 3); band(F, 4.6, yb0, 2); }
  // the centre: three small windows upstairs, two little round lamps, the flagpoles (the Eco-Escolas green flag)
  { const F = wf(CS0, DC, CS1, DC), c = (CS1 - CS0) / 2;
    for (const ds of [-1.15, 0, 1.15]) { cb.box(dark, F, c + ds - 0.36, c + ds + 0.36, 0, 0.01, g + 5.6, g + 6.4); cb.win(F, c + ds, g + 5.6, 0.72, 0.8, { frame: frameW, glass: glassC, cols: 2, rows: 1, ft: 0.06, sill: white }); }
    for (const ds of [-2.55, 2.55]) cb.geo(stone, new THREE.SphereGeometry(0.11, 10, 8), F, c + ds, 0.06, g + 7.15);
    for (const [ds, flag] of [[-0.75, false], [0.95, true]] as const) {
      const s = c + ds;
      for (const y of [g + 6.5, g + 7.3]) cb.box(iron, F, s - 0.03, s + 0.03, 0, 0.42, y - 0.03, y + 0.03);
      cb.cyl(paintMat('#e9e9e6', 0.4, 0.5), F, s, 0.42, 0.03, 0.025, g + 6.3, g + 9.6, 8);
      if (flag) {
        const ft = textTex(192, 128, (x) => { x.fillStyle = '#1f8a3c'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(96, 64, 26, 0, Math.PI * 2); x.fill(); x.fillStyle = '#1f8a3c'; x.beginPath(); x.ellipse(96, 64, 12, 20, 0.6, 0, Math.PI * 2); x.fill(); });
        const fg = new THREE.PlaneGeometry(0.75, 1.15, 6, 1), p = fg.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.375) * 5) * 0.07);   // hanging limp, a few folds
        const m = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: 0.9 }));
        const [x, z] = F.W(s + 0.05, 0.45 + 0.4);
        m.position.set(x, g + 8.85, z); m.rotation.y = F.face + Math.PI / 2;
        cb.extras.push(m);
      }
    }
    // the entrance door at the back of the porch: arched, dark glass
    cb.box(dark, F, c - 1.25, c + 1.25, 0, 0.02, fl, fl + 2.6);
    cb.win(F, c, fl, 1.9, 2.4, { frame: iron, glass: glassD, cols: 2, rows: 1, arch: true, ft: 0.07 });
  }
  // the short return walls of the wings beside the centre are plain

  // ---------- the porch ----------
  { const P0 = CS0 - 0.1, P1 = CS1 + 0.1, D0 = 5.4, pw = P1 - P0, c = pw / 2, top = g + 4.95, sb = g + 3.35;
    const F = wf(P0, D0, P1, D0);   // its front, o out to the street
    // floor, roof slab with a thin parapet, the side walls
    lbox(stone, P0, P1, D0, DC, g - 0.3, fl, true);
    lbox(wall, P0, P1, D0, DC, top - 0.35, top, true);
    lbox(white, P0 - 0.03, P1 + 0.03, D0 - 0.03, DC, top, top + 0.1);
    lbox(wall, P0, P0 + 0.22, D0, DC, fl, top, true); lbox(wall, P1 - 0.22, P1, D0, DC, fl, top, true);
    // the fascia with the sign
    cb.box(wall, F, 0, pw, -0.3, 0, sb, top - 0.35);
    cb.plane(signTex(), F, c, 0.012, (sb + top) / 2 - 0.02, pw - 0.5, 1.3);
    // corner posts, the pierced screens, the jambs and the arch
    const aw = 2.3, ar = aw / 2, spring = sb - ar;
    cb.box(wall, F, 0, 0.18, -0.3, 0, fl, sb); cb.box(wall, F, pw - 0.18, pw, -0.3, 0, fl, sb);
    cb.box(wall, F, c - ar - 0.2, c - ar, -0.3, 0, fl, spring); cb.box(wall, F, c + ar, c + ar + 0.2, -0.3, 0, fl, spring);
    for (const [s0, s1] of [[0.18, c - ar - 0.2], [c + ar + 0.2, pw - 0.18]]) {
      panel(latP, F, s0, s1, -0.04, fl + 0.05, sb, 0.42); panel(latP, F, s0, s1, -0.26, fl + 0.05, sb, 0.42);
      cb.box(wall, F, s0, s1, -0.3, 0, fl, fl + 0.05);
      cb.solid(F, s0, s1, -0.3, 0, fl, sb);
    }
    const sp = new THREE.Shape(); sp.moveTo(-ar, 0);
    for (let i = 0; i <= 24; i++) { const a = Math.PI - (Math.PI * i) / 24; sp.lineTo(Math.cos(a) * ar, Math.sin(a) * ar); }
    sp.lineTo(ar + 0.2, 0); sp.lineTo(ar + 0.2, ar + 0.06); sp.lineTo(-ar - 0.2, ar + 0.06); sp.lineTo(-ar - 0.2, 0); sp.closePath();
    cb.geo(wall, new THREE.ExtrudeGeometry(sp, { depth: 0.3, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.3), F, c, 0, spring);
    // the moulded arch surround
    cb.geo(white, new THREE.RingGeometry(ar - 0.02, ar + 0.16, 28, 1, 0, Math.PI), F, c, 0.03, spring);
    cb.box(white, F, c - ar - 0.16, c - ar + 0.02, 0, 0.03, fl, spring); cb.box(white, F, c + ar - 0.02, c + ar + 0.16, 0, 0.03, fl, spring);
    // INSCRIÇÕES ABERTAS on the east screen
    cb.plane(textTex(256, 128, (x) => { x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#222'; x.textAlign = 'center'; x.font = 'bold 34px Arial'; x.fillText('INSCRIÇÕES', 128, 55); x.fillText('ABERTAS', 128, 98); }),
      F, c + ar + 0.2 + (pw - 0.18 - c - ar - 0.2) / 2, 0.02, sb - 0.5, 1.2, 0.6);
    // the half-round steps down to the gate
    const n = 4, rise = FLOOR / n;
    for (let k = 0; k < n; k++) {
      const r = 1.6 + (n - 1 - k) * 0.42, y1 = g + rise * (k + 1);
      const st = new THREE.CylinderGeometry(r, r, y1 - g + 0.3, 28, 1, false, -Math.PI / 2, Math.PI);
      cb.geo(stone, st, F, c, 0, (y1 + g - 0.3) / 2);
      cb.solid(F, c - r * 0.85, c + r * 0.85, 0, r * 0.85, g - 0.3, y1);
    }
  }

  // ---------- the side and back walls ----------
  // east (Camilo Castelo Branco): upstairs two tall round-headed windows and two small ones, a door and small
  // windows below; the wing: a three-window band (arches over the outer two, an air-conditioner over the middle),
  // two small windows; the roof vent above
  { const F = wf(S1, DF, S1, DB), s = (d: number) => d - DF;
    for (const d of [14.5, 15.5]) {
      cb.box(stone, F, s(d) - 0.47, s(d) + 0.47, 0, 0.07, g + 4.15, g + 6.05);
      cb.geo(stone, new THREE.RingGeometry(0.35, 0.47, 20, 1, 0, Math.PI), F, s(d), 0.07, g + 6.05);
      cb.box(dark, F, s(d) - 0.35, s(d) + 0.35, 0, 0.075, g + 4.25, g + 6.05);
      cb.win(F, s(d), g + 4.25, 0.7, 1.8, { frame: frameW, glass: glassC, cols: 2, rows: 1, arch: true, ft: 0.05 });
    }
    for (const d of [16.9, 18.0]) small(F, s(d), g + 5.3, 0.7, 0.7);
    cb.box(white, F, s(14.1) - 0.45, s(14.1) + 0.45, 0, 0.06, g, g + 2.25);
    cb.box(paintMat('#dcdcd8', 0.6, 0.1), F, s(14.1) - 0.4, s(14.1) + 0.4, 0, 0.08, g + 0.05, g + 2.15);
    cb.box(white, F, s(14.1) - 0.6, s(14.1) + 0.6, 0, 0.4, g + 2.3, g + 2.4);
    for (const d of [15.4, 16.8, 18.0]) small(F, s(d), g + 1.55, 0.6, 0.62);
    cb.box(paintMat('#c62828', 0.5, 0.1), F, s(15.0) - 0.16, s(15.0) + 0.16, 0, 0.12, g + 3.0, g + 3.35);   // alarm box
    cb.box(paintMat('#c62828', 0.5, 0.1), F, s(17.4) - 0.3, s(17.4) + 0.3, 0, 0.1, g + 0.9, g + 1.5);     // hose cabinet
    const bl = band(F, s(20.0), g + 1.25, 3, [0, 2]);
    cb.box(paintMat('#d9d9d4', 0.6, 0.2), F, s(20.0) + bl / 2 - 0.42, s(20.0) + bl / 2 + 0.42, 0, 0.32, g + 3.05, g + 3.6);   // the air-conditioner
    for (const d of [31.8, 36.3]) small(F, s(d), g + 1.35, 0.72, 0.85); }
  // west (Eça de Queirós): the front range blank; the wing: tiny windows at the back, a three-window band, four small
  { const F = wf(S0, DB, S0, DF), s = (d: number) => DB - d;
    for (const d of [36.6, 35.4]) small(F, s(d), g + 1.9, 0.45, 0.55);
    band(F, s(30.6) - 3.55, g + 1.25, 3, [0, 2]);
    for (const d of [24.9, 23.5, 21.3, 19.8]) small(F, s(d), g + 1.45, 0.62, 0.72); }
  // back (Conselheiro Frederico Ramirez): seven tall glazed doors onto a raised terrace, a ramp up from the west,
  // small brown-framed windows either end
  { const F = wf(S1, DB, S0, DB), s = (sl: number) => S1 - sl, brown = paintMat('#5b4636', 0.6, 0.1);
    for (let i = 0; i < 7; i++) {
      const c = s(27.8) + 1.07 + i * 2.14;
      cb.box(dark, F, c - 0.85, c + 0.85, 0, 0.02, fl - 0.1, fl + 2.5);
      cb.win(F, c, fl - 0.1, 1.7, 2.6, { frame: brown, glass: i % 3 === 1 ? glassD : glassC, cols: 2, rows: 2, ft: 0.07 });
    }
    for (const sl of [32.1]) small(F, s(sl), g + 1.4, 0.6, 0.7, brown);
    for (const sl of [8.7, 4.6]) small(F, s(sl), g + 1.4, 0.8, 0.9, brown);
    // terrace and ramp, with railings
    lbox(stone, 9.5, 28.3, DB, DB + 1.8, g - 0.3, fl - 0.1, true);
    const rail = paintMat('#3a3d3f', 0.45, 0.6);
    for (let k = 0; k < 14; k++) {   // the ramp: 14 slices rising west -> east
      const a = 2.6 + k * 0.5, y = g + ((fl - 0.1 - g) * (k + 1)) / 14;
      lbox(stone, a, a + 0.5, DB, DB + 1.4, g - 0.3, y, true);
    }
    lbox(rail, 2.6, 28.3, DB + 1.75, DB + 1.8, g + 1.0, g + 1.05);
    for (let a = 2.6; a <= 28.3; a += 1.6) lbox(rail, a, a + 0.05, DB + 1.75, DB + 1.8, g, g + 1.05 + (a < 9.5 ? ((fl - g) * (a - 2.6)) / 7 : fl - g));
  }

  // ---------- the yard wall: pierced panels between short piers, all round the lot ----------
  const FRONT_GATE = [17.65, 20.65], BLOCKS: [number, number][] = [[14.05, 17.65], [20.65, 24.25]], BACK_GATE = [25.7, 29.5];
  for (let i = 0; i < 4; i++) {
    const a = LOT[i], c = LOT[(i + 1) % 4], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const F = Fr.on(W(a[0], a[1]), W(c[0], c[1]));   // o > 0 = out of the lot (the lot's corners run clockwise seen from above)
    const at = (t: number): [number, number] => [a[0] + ((c[0] - a[0]) * t) / len, a[1] + ((c[1] - a[1]) * t) / len];
    const skip = (t0: number, t1: number) => {
      const p0 = at(t0), p1 = at(t1);
      if (i === 0) return [...BLOCKS, FRONT_GATE].some(([u0, u1]) => p1[0] > u0 && p0[0] < u1);
      if (i === 2) return Math.max(p0[0], p1[0]) > BACK_GATE[0] && Math.min(p0[0], p1[0]) < BACK_GATE[1];
      return false;
    };
    const n = Math.max(1, Math.round(len / 3.4)), pl = len / n;
    for (let k = 0; k < n; k++) {
      // split each piece round any opening (gate, pier blocks) in 0.5 m steps
      let t0 = k * pl;
      const t1 = t0 + pl;
      while (t0 < t1 - 0.05 && skip(t0, t0 + 0.05)) t0 += 0.05;
      let te = t0;
      while (te < t1 - 0.01 && !skip(te, Math.min(t1, te + 0.05))) te += 0.05;
      te = Math.min(te, t1);
      if (te - t0 < 0.3) continue;
      const y = Math.min(cb.ground(F.W(t0, 0)), cb.ground(F.W(te, 0)));
      cb.box(wall, F, t0, te, -0.12, 0.12, y - 0.3, y + 0.3);
      cb.box(wall, F, t0, te, -0.12, 0.12, y + 0.92, y + 1.1);
      cb.box(white, F, t0 - 0.02, te + 0.02, -0.16, 0.16, y + 1.1, y + 1.2);
      cb.box(wall, F, t0, t0 + 0.35, -0.13, 0.13, y + 0.3, y + 0.92);
      cb.box(wall, F, te - 0.35, te, -0.13, 0.13, y + 0.3, y + 0.92);
      if (te - t0 > 1.0) { panel(latW, F, t0 + 0.35, te - 0.35, 0.1, y + 0.3, y + 0.92, 0.31); panel(latW, F, t0 + 0.35, te - 0.35, -0.1, y + 0.3, y + 0.92, 0.31); }
      cb.solid(F, t0, te, -0.15, 0.15, y - 0.3, y + 1.2);
    }
  }
  // the two solid blocks by the front gate, with their plaques; the iron gate (west leaf shut, east leaf open)
  { const y = cb.ground(W(19.15, 0));
    for (const [s0, s1] of BLOCKS) { lbox(wall, s0, s1, -0.05, 0.45, y - 0.3, y + 1.55, true); lbox(white, s0 - 0.04, s1 + 0.04, -0.09, 0.49, y + 1.55, y + 1.65); }
    const Fs = wf(0, 0.05, 41, 0.05);   // the street face of the blocks
    const plaque = (s: number, yc: number, w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
      cb.box(paintMat('#cfcfca', 0.6, 0.2), Fs, s - w / 2 - 0.02, s + w / 2 + 0.02, 0.1, 0.11, yc - h / 2 - 0.02, yc + h / 2 + 0.02);
      cb.plane(textTex(512, Math.round((512 * h) / w), draw), Fs, s, 0.115, yc, w, h);
    };
    plaque(14.85, y + 0.95, 0.66, 0.38, (x) => { x.fillStyle = '#8a6a4a'; x.fillRect(0, 0, 512, 295); x.strokeStyle = '#e8dcc6'; x.lineWidth = 8; x.strokeRect(14, 14, 484, 267); x.fillStyle = '#f3ead8'; x.textAlign = 'center'; x.font = 'bold 54px Georgia, serif'; x.fillText('RUA DR.', 256, 120); x.fillText('TEÓFILO BRAGA', 256, 200); });
    plaque(16.25, y + 0.92, 1.05, 0.62, (x) => { x.fillStyle = '#fafaf8'; x.fillRect(0, 0, 512, 302); x.fillStyle = '#333'; x.textAlign = 'center'; x.font = '30px Arial'; x.fillText('TURISMO DE', 170, 70); x.font = 'bold 36px Arial'; x.fillText('PORTUGAL', 170, 110); turismoLogo(x, 300, 30, 0.3); x.font = '26px Arial'; x.fillText('Escola de Hotelaria e Turismo', 256, 200); x.fillText('Vila Real de Santo António', 256, 240); });
    plaque(21.5, y + 1.05, 0.55, 0.4, (x) => { x.fillStyle = '#fafaf8'; x.fillRect(0, 0, 512, 372); x.fillStyle = '#333'; x.textAlign = 'center'; x.font = '50px Arial'; x.fillText('Rua', 256, 140); x.fillText('Dr. Teófilo Braga', 256, 220); });
    // gate leaves: vertical bars, top / mid / bottom rails, scrolls along the top
    const leaf = (F: Fr, w: number) => {
      for (let q = 0; q <= Math.round(w / 0.12); q++) { const s = (q * w) / Math.round(w / 0.12); cb.box(iron, F, s - 0.012, s + 0.012, -0.012, 0.012, y + 0.05, y + 1.5); }
      for (const yy of [y + 0.05, y + 0.25, y + 1.2, y + 1.45]) cb.box(iron, F, 0, w, -0.02, 0.02, yy, yy + 0.04);
      for (let s = 0.12; s < w - 0.1; s += 0.24) cb.geo(iron, new THREE.TorusGeometry(0.08, 0.012, 4, 12), F, s + 0.06, 0, y + 1.33);
    };
    leaf(wf(FRONT_GATE[0], 0.2, 19.15, 0.2), 1.5);
    const hinge = W(FRONT_GATE[1], 0.2), open = W(FRONT_GATE[1] - 0.45, 1.6);   // swung in toward the steps
    leaf(Fr.on(hinge, open), 1.5);
    // the back gate: tall white pillars, a closed double gate
    const yb = cb.ground(W(27.6, 50.8)), Fb = Fr.on(W(BACK_GATE[1], 50.8), W(BACK_GATE[0], 50.8));
    for (const sl of [BACK_GATE[0], BACK_GATE[1]]) lbox(wall, sl - 0.3, sl + 0.3, 50.5, 51.1, yb - 0.3, yb + 2.2, true);
    for (let s = 0; s < BACK_GATE[1] - BACK_GATE[0] - 0.6; s += 0.13) cb.box(iron, Fb, 0.3 + s - 0.012, 0.3 + s + 0.012, -0.012, 0.012, yb + 0.05, yb + 1.8);
    for (const yy of [yb + 0.05, yb + 1.55, yb + 1.78]) cb.box(iron, Fb, 0.3, BACK_GATE[1] - BACK_GATE[0] - 0.3, -0.02, 0.02, yy, yy + 0.04);
    cb.solid(Fb, 0.3, BACK_GATE[1] - BACK_GATE[0] - 0.3, -0.05, 0.05, yb, yb + 1.8);
  }

  // ---------- out on the plaza ----------
  const Fs = wf(0, 0, 41, 0);
  // the white litter bin by the east block
  { const [x, z] = W(24.0, -0.55), y = cb.ground([x, z]);
    const bin = new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.27, 0.15], [0.3, 0.88], [0.3, 0.95], [0.26, 0.97], [0, 0.97]].map(([r, h]) => new THREE.Vector2(r, h)), 20);
    cb.b.add(paintMat('#f2f2ee', 0.35, 0.05), bin, trs(x, y, z));
    cb.geo(dark, new THREE.CircleGeometry(0.2, 16).rotateX(-Math.PI / 2), Fs, 24.0, 0.55, y + 0.975);
    cb.solid(Fs, 23.7, 24.3, 0.25, 0.85, y, y + 1); }
  // the MUPI poster stand (a dark frame on a white stub post), turned a little to the west
  { const s = 31.0, o = 3.4, y = cb.ground(Fs.W(s, o)), [px, pz] = Fs.W(s, o), a = 0.3;
    const Ft = new Fr(px, pz, Math.cos(a) * Fs.tx - Math.sin(a) * Fs.tz, Math.sin(a) * Fs.tx + Math.cos(a) * Fs.tz);
    cb.box(white, Ft, -0.18, 0.18, -0.12, 0.12, y, y + 0.6);
    cb.box(paintMat('#9a9ea1', 0.35, 0.7), Ft, -0.72, 0.72, -0.12, 0.12, y + 0.6, y + 2.75);
    cb.solid(Ft, -0.72, 0.72, -0.13, 0.13, y, y + 2.75);
    const poster = textTex(512, 768, (x) => {
      const gr = x.createLinearGradient(0, 0, 0, 768); gr.addColorStop(0, '#1d2733'); gr.addColorStop(1, '#4b3a2a'); x.fillStyle = gr; x.fillRect(0, 0, 512, 768);
      x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = 'bold 44px Arial'; x.fillText('GANHA LENTES', 256, 70); x.fillText('PARA A VIDA.', 256, 120);
      x.fillStyle = '#9a9894'; x.beginPath(); x.ellipse(256, 300, 150, 120, 0, Math.PI, 0); x.fill();        // grey hair
      x.fillStyle = '#e2b08f'; x.beginPath(); x.ellipse(256, 380, 135, 165, 0, 0, Math.PI * 2); x.fill();   // face
      x.fillStyle = '#d29a78'; for (const sx of [150, 362]) { x.beginPath(); x.ellipse(sx, 360, 70, 120, sx < 256 ? -0.25 : 0.25, 0, Math.PI * 2); x.fill(); }   // hands over the face
      x.strokeStyle = '#7a3b22'; x.lineWidth = 9; for (const sx of [205, 307]) { x.beginPath(); x.arc(sx, 370, 42, 0, Math.PI * 2); x.stroke(); }
      x.fillStyle = '#9a9894'; x.beginPath(); x.ellipse(256, 500, 70, 60, 0, 0, Math.PI); x.fill();          // beard
      x.fillStyle = '#41658f'; x.fillRect(110, 560, 292, 208); x.fillStyle = '#e8b52b'; x.fillRect(40, 690, 432, 46);
    });
    for (const side of [1, -1]) {
      cb.plane(poster, Ft, 0, side * 0.125, y + 1.7, 1.2, 1.76, { back: side < 0 });
    }
  }
  // the bronze by the wall: a girl sitting with her knees up, a sheet of paper on them, on a corten-steel block
  { const F = Fs, sc = 40.4, oc = 1.0, y = cb.ground(F.W(sc, oc)), y0 = y + 0.42;
    const corten = paintMat('#8e4a2b', 0.75, 0.35), bronze = paintMat('#6b645b', 0.4, 0.8), paper = paintMat('#d8d6cf', 0.8, 0);
    cb.box(corten, F, sc - 0.75, sc + 0.75, oc - 0.38, oc + 0.38, y - 0.1, y0); cb.solid(F, sc - 0.75, sc + 0.75, oc - 0.38, oc + 0.38, y, y0 + 0.9);
    const up = new THREE.Vector3(0, 1, 0);
    const P = (s: number, o: number, yy: number) => { const [x, z] = F.W(s, o); return new THREE.Vector3(x, yy, z); };
    const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
      const d = b.clone().sub(a), len = d.length();
      const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1));
      cb.b.add(bronze, new THREE.CapsuleGeometry(r, len, 4, 10), m);
    };
    const s0 = sc - 0.35;   // she faces east (+s), seated at the block's west end
    limb(P(s0, oc, y0 + 0.12), P(s0 + 0.1, oc, y0 + 0.52), 0.13);                         // torso, leaning forward
    cb.b.add(bronze, new THREE.SphereGeometry(0.1, 14, 10), new THREE.Matrix4().setPosition(P(s0 + 0.2, oc, y0 + 0.75)));   // head, looking down
    limb(P(s0 + 0.14, oc, y0 + 0.66), P(s0 + 0.26, oc, y0 + 0.82), 0.06);                // hair gathered at the back... and neck
    for (const side of [-1, 1]) {
      limb(P(s0 + 0.02, oc + side * 0.08, y0 + 0.08), P(s0 + 0.42, oc + side * 0.08, y0 + 0.4), 0.065);   // thighs up to the knees
      limb(P(s0 + 0.42, oc + side * 0.08, y0 + 0.4), P(s0 + 0.66, oc + side * 0.08, y0 + 0.05), 0.05);    // shins down to the feet
      limb(P(s0 + 0.66, oc + side * 0.08, y0 + 0.04), P(s0 + 0.78, oc + side * 0.08, y0 + 0.03), 0.04);   // feet
    }
    limb(P(s0 + 0.08, oc + 0.16, y0 + 0.5), P(s0 + 0.42, oc + 0.1, y0 + 0.44), 0.04);    // arm resting on the knees
    limb(P(s0 + 0.06, oc - 0.16, y0 + 0.5), P(s0 + 0.36, oc - 0.14, y0 + 0.36), 0.04);   // the other holding the sheet
    cb.geo(paper, new THREE.BoxGeometry(0.3, 0.42, 0.01).rotateZ(-0.6), F, s0 + 0.55, oc - 0.2, y0 + 0.3, Math.PI / 2);
  }
  // the bench (Poly Haven's modular street seating: one seat with its back, legs and arms)
  { const s = 38.4, o = 0.75, y = cb.ground(Fs.W(s, o));
    cb.solid(Fs, s - 1.2, s + 1.2, o - 0.3, o + 0.3, y, y + 0.5);
    const keep = new Set(['legs_double', 'back_support_r', 'back_support_l', 'seat', 'seat_back']);
    new GLTFLoader().loadAsync(`${BASE}assets/props/modular_street_seating/modular_street_seating.gltf`).then((gl) => {
      const m = gl.scene;
      for (const c of [...m.children]) if (!keep.has(c.name)) m.remove(c);
      const box = new THREE.Box3().setFromObject(m), ctr = box.getCenter(new THREE.Vector3());
      m.position.set(-ctr.x, -box.min.y, -ctr.z);
      m.traverse((n) => { const mm = n as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
      const holder = new THREE.Group(); holder.add(m);
      const [x, z] = Fs.W(s, o);
      holder.position.set(x, y, z); holder.rotation.y = Fs.face + Math.PI;   // its seat faces the street (the model sits facing -z)
      grp.add(holder);
    }).catch((e) => console.warn('hotelaria bench', e));
  }

  grp.add(cb.build('hotelaria-building'));
  return grp;
}
