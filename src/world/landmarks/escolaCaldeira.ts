// Escola Básica Prof. Caldeira Alexandre, the old school building on Av. Min. Duarte Pacheco (OSM 537765517), rebuilt
// from Street View (2026-05) and Apple Look Around (2019-04) in Ricardo's photo folder. It was a generic white box with
// a flat roof and a blue band; Ricardo: "toda torta e desproporcionada".
//
// A long one-storey school of the 1950s plan: white walls over a rough beige stone plinth, a hipped roof of clay tiles
// with the beirado round its eaves, a chimney on the south end. On the avenue front, windows in groups with stone
// surrounds (brown frames, small panes) and a little vent under each sill. In the middle, the entrance pavilion stands
// out and up: two pierced screens of white breeze blocks either side of a round-arched doorway (stone surround, the
// school number over it), the green iron gate open, the white glazed door behind, stone steps up to it.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { trs } from './kit';
import { CB, Fr, textTex, type P } from './civicKit';

const BASE = import.meta.env.BASE_URL;
export const CALDEIRA_OLD = 537765517;
const S_: P = [-185.6, 400.8], N_: P = [-193.3, 372];   // the avenue front, south -> north
const PITCH = 0.5, EAVE = 4.4, PEAVE = 5.1, FLOOR = 0.75;

const tl = new THREE.TextureLoader();
function phTex(id: string, kind: 'diff' | 'nor' | 'rough'): THREE.Texture {
  const t = tl.load(`${BASE}assets/tex/hotelaria/${id}_${kind}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (kind === 'diff') t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function phMat(id: string, r: number, g: number, b: number, nScale = 0.6, side: THREE.Side = THREE.FrontSide): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map: phTex(id, 'diff'), normalMap: phTex(id, 'nor'), roughnessMap: phTex(id, 'rough'), normalScale: new THREE.Vector2(nScale, nScale), roughness: 1, metalness: 0, side });
  m.color.setRGB(r, g, b); return m;
}
const mat = (c: THREE.ColorRepresentation, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

/** The breeze blocks: each a square with a four-pointed star pierced through it (as in the photos). */
function screenTex(): THREE.CanvasTexture {
  const t = textTex(128, 128, (x) => {
    x.fillStyle = '#f5f4f0'; x.fillRect(0, 0, 128, 128);
    x.globalCompositeOperation = 'destination-out';
    const c = 64;
    for (let k = 0; k < 4; k++) {   // four kite-shaped holes round the centre, a thin cross of solid between them
      x.save(); x.translate(c, c); x.rotate((k * Math.PI) / 2);
      x.beginPath(); x.moveTo(9, 9); x.lineTo(46, 14); x.lineTo(34, 34); x.lineTo(14, 46); x.closePath(); x.fill();
      x.restore();
    }
    x.globalCompositeOperation = 'source-over';
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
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
/** The iron gate's ornament: rows of rings between bars (alpha). */
function gateTex(): THREE.CanvasTexture {
  const t = textTex(128, 256, (x) => {
    x.clearRect(0, 0, 128, 256);
    x.strokeStyle = '#2f5a3c'; x.lineWidth = 7;
    x.strokeRect(4, 4, 120, 248);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) { x.beginPath(); x.ellipse(24 + c * 40, 26 + r * 41, 16, 18, 0, 0, Math.PI * 2); x.stroke(); }
    x.lineWidth = 4; for (let c = 1; c < 3; c++) { x.beginPath(); x.moveTo(4 + c * 40, 4); x.lineTo(4 + c * 40, 252); x.stroke(); }
  });
  return t;
}
/** A window: dark-brown frame, 3 x 4 small panes, curtains half drawn behind. */
function windowTex(): THREE.CanvasTexture {
  return textTex(128, 192, (x) => {
    x.fillStyle = '#3a2a20'; x.fillRect(0, 0, 128, 192);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      const X = 8 + c * 39, Y = 8 + r * 45;
      const g = x.createLinearGradient(X, Y, X + 34, Y + 40); g.addColorStop(0, '#34424a'); g.addColorStop(1, '#1c2429');
      x.fillStyle = g; x.fillRect(X, Y, 34, 40);
      x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(X, Y, 34, 14);
    }
    x.fillStyle = '#4a3528'; x.fillRect(0, 92, 128, 8);
  });
}

export function buildEscolaCaldeira(terrain: Terrain, phys: Physics | null): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'escola-caldeira';
  const cb = new CB(terrain, phys);
  const F = Fr.on(S_, N_);   // s north along the front, n out (east, to the avenue)
  const W = (s: number, d: number): P => F.W(s, -d);
  let g = 1e9; for (let s = 0; s <= 30; s += 2) g = Math.min(g, cb.ground(W(s, -0.5)));
  const Y = (y: number) => g + y;
  const panel = (m: THREE.Material, Fx: Fr, s0: number, s1: number, o: number, y0: number, y1: number, cell: number) => {
    const w = s1 - s0, h = y1 - y0, pg = new THREE.PlaneGeometry(w, h), uv = pg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / cell, (uv.getY(i) * h) / cell);
    const [x, z] = Fx.W((s0 + s1) / 2, o);
    cb.b.add(m, pg, trs(x, Y((y0 + y1) / 2), z, Fx.rot));
  };

  const wall = phMat('white_stucco', 1.25, 1.25, 1.22, 0.5);
  const stone = phMat('plastered_wall_03', 2.15, 2.0, 1.6, 0.9);
  const sill = phMat('plastered_wall_03', 2.5, 2.4, 2.0, 0.5);
  const roofM = phMat('clay_roof_tiles_02', 1.0, 0.88, 0.82, 1, THREE.DoubleSide);
  cb.b.setUV(wall, 2.5); cb.b.setUV(stone, 1.3); cb.b.setUV(sill, 1.0); cb.b.setUV(roofM, 1, true);
  const white = mat('#f4f3ef', 0.8), green = mat('#2f5a3c', 0.5, 0.5);
  const beir = new THREE.MeshStandardMaterial({ map: beiradoTex(), roughness: 0.85, side: THREE.DoubleSide });
  const scr = new THREE.MeshStandardMaterial({ map: screenTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
  const winM = new THREE.MeshStandardMaterial({ map: windowTex(), roughness: 0.3, metalness: 0.2 });
  for (const m of [beir, scr, winM]) cb.b.setUV(m, 1, true);

  // ---------- masses ----------
  const mass = (s0: number, s1: number, d0: number, d1: number, top: number) => {
    const ring = [W(s0, d0), W(s1, d0), W(s1, d1), W(s0, d1)];
    cb.mass(wall, ring, Y(-0.8), Y(top));
    // the stone plinth all round
    for (let i = 0; i < 4; i++) { const a = ring[i], b = ring[(i + 1) % 4], Fe = Fr.out(a, b, W((s0 + s1) / 2, (d0 + d1) / 2)); cb.box(stone, Fe, -0.06, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.06, 0, 0.06, Y(-0.5), Y(0.9)); cb.box(sill, Fe, -0.08, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.08, 0, 0.09, Y(0.9), Y(0.98)); }
  };
  mass(0, 29.8, 0, 9.0, EAVE);
  mass(12.7, 20.7, 8.9, 11.7, EAVE - 0.4);
  const PS0 = 12.6, PS1 = 19.8, PD = -1.4;   // the entrance pavilion
  // ---------- roofs ----------
  const roofH = (r: { a0: number; a1: number; b0: number; b1: number; ye: number }, s: number, d: number) => r.ye + PITCH * Math.min(s - r.a0, r.a1 - s, d - r.b0, r.b1 - d);
  const hip = (s0: number, s1: number, d0: number, d1: number, top: number, ov = 0.45) => {
    const a0 = s0 - ov, a1 = s1 + ov, b0 = d0 - ov, b1 = d1 + ov, ye = Y(top) - ov * PITCH;
    const h = Math.min(a1 - a0, b1 - b0) / 2, alongS = a1 - a0 >= b1 - b0;
    const r0: [number, number] = alongS ? [a0 + h, (b0 + b1) / 2] : [(a0 + a1) / 2, b0 + h];
    const r1: [number, number] = alongS ? [a1 - h, (b0 + b1) / 2] : [(a0 + a1) / 2, b1 - h];
    const c00: [number, number] = [a0, b0], c10: [number, number] = [a1, b0], c11: [number, number] = [a1, b1], c01: [number, number] = [a0, b1];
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
      const Fe0 = Fr.on(W(e0[0], e0[1]), W(e1[0], e1[1]));
      const c = W((a0 + a1) / 2, (b0 + b1) / 2), m1 = Fe0.W(el / 2, 0.3), m2 = Fe0.W(el / 2, -0.3);
      const F2 = Math.hypot(m1[0] - c[0], m1[1] - c[1]) > Math.hypot(m2[0] - c[0], m2[1] - c[1]) ? Fe0 : Fr.on(W(e1[0], e1[1]), W(e0[0], e0[1]));
      const [px, pz] = F2.W(el / 2, 0.005);
      const pg = new THREE.PlaneGeometry(el, 0.32), uv = pg.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * el) / 1.6, uv.getY(i));
      cb.b.add(beir, pg, trs(px, ye - 0.14, pz, F2.rot));
      cb.box(white, F2, 0, el, -ov, 0, ye - 0.32, ye - 0.26);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    cb.b.add(roofM, geo);
    return R;
  };
  const rMain = hip(0, 29.8, 0, 9.0, EAVE);
  hip(12.7, 20.7, 8.9, 11.7, EAVE - 0.4, 0.35);
  // the pavilion: its own taller hipped roof (its back runs into the main roof)
  cb.mass(wall, [W(PS0, PD), W(PS1, PD), W(PS1, 3.0), W(PS0, 3.0)], Y(4.1), Y(PEAVE));
  hip(PS0, PS1, PD, 3.2, PEAVE, 0.4);
  // chimney on the south end
  { const s = 3.2, d = 4.5, y = roofH(rMain, s, d) - 0.3;
    cb.box(wall, F, s - 0.35, s + 0.35, -d - 0.3, -d + 0.3, y, y + 1.5);
    cb.box(white, F, s - 0.42, s + 0.42, -d - 0.37, -d + 0.37, y + 1.5, y + 1.58);
    cb.geo(white, new THREE.ConeGeometry(0.4, 0.45, 4).rotateY(Math.PI / 4), F, s, -d, y + 1.8); }

  // ---------- windows ----------
  /** A window on frame Fx at s: stone surround, sill, the brown sash (texture), the vent under the sill. */
  const win = (Fx: Fr, s: number, w = 1.32, y0 = 1.45, h = 1.5, vent = true) => {
    const f = 0.16;
    cb.box(sill, Fx, s - w / 2 - f, s + w / 2 + f, -0.02, 0.07, Y(y0 + h), Y(y0 + h + f));
    cb.box(sill, Fx, s - w / 2 - f, s - w / 2, -0.02, 0.07, Y(y0), Y(y0 + h)); cb.box(sill, Fx, s + w / 2, s + w / 2 + f, -0.02, 0.07, Y(y0), Y(y0 + h));
    cb.box(sill, Fx, s - w / 2 - f - 0.05, s + w / 2 + f + 0.05, -0.02, 0.12, Y(y0 - 0.12), Y(y0));
    const pg = new THREE.PlaneGeometry(w, h); const [x, z] = Fx.W(s, 0.004); cb.b.add(winM, pg, trs(x, Y(y0 + h / 2), z, Fx.rot));
    if (vent) cb.geo(sill, new THREE.CylinderGeometry(0.11, 0.05, 0.03, 3).rotateX(Math.PI / 2), Fx, s, 0.02, Y(y0 - 0.38));
  };
  const front = F;   // o > 0 is the avenue
  for (const s of [1.6, 3.15, 4.7, 8.3, 9.85, 11.4, 21.6, 23.15, 26.9, 28.45]) win(front, s);
  const back = Fr.on(W(29.8, 9.0), W(0, 9.0));
  for (const s of [1.5, 3.0, 4.5, 6.3, 21.0, 24.5, 26.0, 27.5]) win(back, s);
  const south = Fr.on(W(0, 9.0), W(0, 0));
  for (const s of [2.6, 6.4]) win(south, s);
  const north = Fr.on(W(29.8, 0), W(29.8, 9.0));
  for (const s of [2.6, 6.4]) win(north, s);
  // gutter downpipes at the corners of the front
  for (const s of [0.15, 29.65, PS0 - 0.15, PS1 + 0.15]) cb.cyl(mat('#c9c7c2', 0.6), F, s, 0.08, 0.04, 0.04, Y(0), Y(EAVE - 0.1), 8);

  // ---------- the entrance pavilion ----------
  const PF = Fr.on(W(PS0, PD), W(PS1, PD));   // its front: s from the south, o... (Fr.on: n = right of S->N = east)
  const PW = PS1 - PS0, AC = PW / 2, AW = 1.9, AS = 2.55;   // arch: centre, width, springing height
  // stone base with the steps cut into it
  cb.box(stone, PF, -0.05, AC - 1.4, 0, 0.08, Y(-0.5), Y(1.05)); cb.box(stone, PF, AC + 1.4, PW + 0.05, 0, 0.08, Y(-0.5), Y(1.05));
  cb.box(sill, PF, -0.07, AC - 1.4, 0, 0.11, Y(1.0), Y(1.08)); cb.box(sill, PF, AC + 1.4, PW + 0.07, 0, 0.11, Y(1.0), Y(1.08));
  for (let k = 0; k < 4; k++) cb.box(sill, PF, AC - 1.4, AC + 1.4, 0, 1.25 - k * 0.3, Y(-0.3), Y(FLOOR * ((k + 1) / 4)));
  cb.solid(PF, AC - 1.4, AC + 1.4, 0, 1.25, Y(-0.3), Y(FLOOR * 0.5));
  // the porch behind the screens: recessed 0.8 m, its floor, back wall, the glazed door
  const RD = -1.36;   // the porch's back (just in front of the main wall)
  // white margins and top band of the front (the screens sit in openings in it)
  const scrL0 = 0.45, scrL1 = AC - AW / 2 - 0.3, scrR0 = AC + AW / 2 + 0.3, scrR1 = PW - 0.45, SY0 = 1.08, SY1 = 4.15;
  cb.box(wall, PF, -0.02, scrL0, RD, 0.0, Y(1.0), Y(PEAVE)); cb.box(wall, PF, scrR1, PW + 0.02, RD, 0.0, Y(1.0), Y(PEAVE));
  cb.box(wall, PF, scrL0, scrR1, RD, 0.0, Y(SY1), Y(PEAVE));
  // the screens (two faces 0.1 apart), the piers either side of the arch
  for (const [a, b] of [[scrL0, scrL1], [scrR0, scrR1]] as const) for (const o of [-0.02, -0.12]) panel(scr, PF, a, b, o, SY0, SY1, 0.4);
  for (const [a, b] of [[scrL1, AC - AW / 2], [AC + AW / 2, scrR0]] as const) cb.box(wall, PF, a, b, -0.3, 0.0, Y(1.0), Y(SY1));
  // the arch: the wall over it with the round head cut out (an extruded shape), the stone surround
  { const sh = new THREE.Shape();
    sh.moveTo(-AW / 2 - 0.0, 0); sh.lineTo(-AW / 2, AS); sh.absarc(0, AS, AW / 2, Math.PI, 0, true); sh.lineTo(AW / 2, 0); sh.lineTo(AW / 2 + 0.01, SY1 - FLOOR); sh.lineTo(-AW / 2 - 0.01, SY1 - FLOOR); sh.closePath();
    const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 24 });
    eg.translate(0, 0, -0.3);
    cb.geo(wall, eg, PF, AC, 0, Y(FLOOR));
    const ring = new THREE.Shape(); ring.absarc(0, 0, AW / 2 + 0.2, Math.PI, 0, true); ring.lineTo(AW / 2, 0); ring.absarc(0, 0, AW / 2, 0, Math.PI, false); ring.closePath();
    cb.geo(sill, new THREE.ExtrudeGeometry(ring, { depth: 0.06, bevelEnabled: false, curveSegments: 24 }), PF, AC, 0, Y(FLOOR + AS));
    for (const sx of [-1, 1]) cb.box(sill, PF, AC + sx * (AW / 2 + 0.1) - 0.1, AC + sx * (AW / 2 + 0.1) + 0.1, 0, 0.06, Y(FLOOR), Y(FLOOR + AS));
    // keystone plaque with the number
    const pl = textTex(64, 64, (x) => { x.fillStyle = '#e9e2cf'; x.beginPath(); x.ellipse(32, 32, 30, 22, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#333'; x.font = 'bold 30px Georgia'; x.textAlign = 'center'; x.fillText('1', 32, 43); });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: pl, transparent: true, alphaTest: 0.4 }));
    const [x, z] = PF.W(AC, 0.07); pm.position.set(x, Y(FLOOR + AS + AW / 2 + 0.38), z); pm.rotation.y = PF.face; cb.extras.push(pm); }
  // the porch: its floor, ceiling, the back wall with the glazed white door, the shadowy cavity behind the screens
  cb.box(sill, PF, scrL0, scrR1, RD, 0, Y(0), Y(FLOOR));
  cb.box(white, PF, scrL0, scrR1, RD, 0, Y(SY1 - 0.02), Y(SY1));
  cb.box(mat('#d9d6ce', 0.9), PF, scrL0, scrR1, RD - 0.05, RD, Y(FLOOR), Y(SY1));
  { const dw = 1.4, dh = 2.6, s0 = AC - dw / 2, o = RD + 0.01, fr = mat('#f2f2ee', 0.4);
    cb.box(fr, PF, s0 - 0.08, s0 + dw + 0.08, o, o + 0.06, Y(FLOOR + dh), Y(FLOOR + dh + 0.12));
    for (const sx of [s0 - 0.08, s0 + dw / 2 - 0.04, s0 + dw]) cb.box(fr, PF, sx, sx + 0.08, o, o + 0.06, Y(FLOOR), Y(FLOOR + dh));
    for (const yy of [0.9, 1.75]) cb.box(fr, PF, s0, s0 + dw, o, o + 0.06, Y(FLOOR + yy), Y(FLOOR + yy + 0.07));
    cb.box(mat('#2b3439', 0.1, 0.5), PF, s0, s0 + dw, o - 0.01, o + 0.02, Y(FLOOR), Y(FLOOR + dh)); }
  for (const [a, b] of [[scrL0, scrL1], [scrR0, scrR1]] as const) cb.solid(PF, a, b, -0.15, 0, Y(0), Y(SY1));
  cb.solid(PF, AC - AW / 2 - 0.1, AC + AW / 2 + 0.1, RD - 0.05, RD + 0.05, Y(0), Y(SY1));   // the shut door
  // the green iron gate: two leaves swung open against the screens
  { const gm = new THREE.MeshStandardMaterial({ map: gateTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
    for (const sx of [-1, 1]) {
      const hx = AC + sx * (AW / 2), G = PF.sub(hx, 0.02, 1), [x, z] = G.W(AW / 4, sx * 0.02);   // swung right out, square to the front
      const m = new THREE.Mesh(new THREE.PlaneGeometry(AW / 2 - 0.02, AS + 0.1), gm);
      m.position.set(x, Y(FLOOR + (AS + 0.1) / 2), z); m.rotation.y = G.rot;
      cb.extras.push(m);
      cb.cyl(green, PF, hx, 0.03, 0.025, 0.025, Y(FLOOR), Y(FLOOR + AS + 0.1), 8);
    } }
  // colliders: the main block, the pavilion, the back wing
  cb.solid(F, 0, 29.8, -9.0, 0, Y(-0.5), Y(EAVE));
  cb.solid(F, 12.7, 20.7, -11.7, -9, Y(-0.5), Y(EAVE));

  grp.add(cb.build('escola-caldeira'));
  return grp;
}
