// Public buildings, part 3: the schools, the Centro de Saúde, Santa Casa's homes, the Escola de Hotelaria (data in
// civic3Data.ts, baked from OSM by tools/bake-civic3.mjs). Each block stands on its real footprint at its LiDAR
// height with the aerial photo's roof; the look is read off the street photos where there are some
// (data/refs/civic3: Escola Secundária = modern white blocks with grey bands, ribbon windows and fins; the
// Caldeira Alexandre blocks = white with the blue base band; Hotelaria = white with round windows and pierced
// screens), else the type as it's built in the Algarve (1980s municipal school: white, a coloured base and
// floor bands, long classroom windows; health centre: white with the SNS blue band, entrance canopy, ambulance
// bay). Schools and the health centre get their grounds: a low wall with a mesh fence along the real outline,
// the gate where the outline meets the street, the name over it and the three flags.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { hipRoof } from './kit';
import { CB, Fr, type P, glassMat, letters, flagpole, paintMat, plasterMat, stoneMat, tileMat, textTex } from './civicKit';
import { CIVIC3_SITES, type Civic3Site } from './civic3Data';
import { CALDEIRA_OLD } from './escolaCaldeira';
import { REF_BUILDINGS } from './ref';

/** OSM ways drawn here instead of by the generic building pass (via CIVIC_BUILDINGS). */
export const CIVIC3_BUILDINGS = CIVIC3_SITES.flatMap((s) => s.blocks.map((b) => b.id));
/** Machine-detected footprints drawn here instead (the Escola de Hotelaria's blocks). */
export const CIVIC3_DROPPED_EXTRAS = CIVIC3_SITES.flatMap((s) => s.extra.map((e) => e.id));

interface Style {
  wall: string; base: string; baseH: number; band?: string; trim: string;
  win: 'ribbon' | 'punched' | 'high'; frame: string;
  fins?: boolean; portholes?: boolean; screen?: boolean;
  /** A pitched roof edge on any footprint (this colour), instead of the parapet. */
  pitched?: string;
}
const STYLES: Record<string, Style> = {
  // Parque Escolar's renovation (construcaopublica.gov.pt photo): white blocks, long dark-framed window strips, grey concrete base
  modern: { wall: '#f1f1ee', base: '#8f9396', baseH: 0.6, trim: '#e9e9e6', win: 'ribbon', frame: '#3b4045' },
  classic: { wall: '#f1efe8', base: '#b8ab92', baseH: 0.7, trim: '#dcd3bc', win: 'punched', frame: '#f4f4f1' },
  school80: { wall: '#f2f0ea', base: '#b9573a', baseH: 0.9, band: '#b9573a', trim: '#e4dfd2', win: 'ribbon', frame: '#355a80' },
  // D. José I after the 2026 renovation (barlavento / algarveprimeiro photos): white, green window frames and trim
  domjose: { wall: '#f3f2ee', base: '#c9c7c0', baseH: 0.5, band: '#5d8a63', trim: '#e9e8e3', win: 'ribbon', frame: '#4f7d58' },
  santoant: { wall: '#c4c7c6', base: '#7f8384', baseH: 0.9, band: '#9a9e9f', trim: '#b5b9b9', win: 'ribbon', frame: '#33393c' },   // Escola Santo António's real greys (Street View 2026)
  school80y: { wall: '#f2f0ea', base: '#d9a21d', baseH: 0.9, band: '#d9a21d', trim: '#e4dfd2', win: 'ribbon', frame: '#2f5d8a' },
  caldeira: { wall: '#f2f0ea', base: '#2457b5', baseH: 0.8, trim: '#e3d7b8', win: 'punched', frame: '#f4f4f1', screen: true },
  // EB1/JI António Aleixo (Mapillary): two storeys, white, ochre-yellow trim round the central door, tiled hip roof
  aleixo: { wall: '#f4f3ef', base: '#d7a52f', baseH: 0.55, band: '#d7a52f', trim: '#e9e4d6', win: 'punched', frame: '#f4f4f1' },
  hall: { wall: '#f2f1ee', base: '#c6c3bc', baseH: 0.5, trim: '#e6e4df', win: 'high', frame: '#4b5156' },
  // single storey under salmon pitched roofs (the ARS / Câmara renderings of the 2026 extension)
  health: { wall: '#f5f5f3', base: '#1d5ea8', baseH: 0.6, band: '#1d5ea8', trim: '#e0e3e6', win: 'ribbon', frame: '#cfd4d9', pitched: '#c98a6e' },
  // the Misericórdia's home (scmvrsa.pt photos): white, blue frames / eaves / corners, red-brown base, tiled roof
  care: { wall: '#f4f3ee', base: '#8a4836', baseH: 0.55, trim: '#1f4f9c', win: 'punched', frame: '#1f4f9c', pitched: '#b5684a' },
  hotelaria: { wall: '#f4f3ef', base: '#e6e2d8', baseH: 0.6, trim: '#f4f3ef', win: 'punched', frame: '#f4f4f1', portholes: true, screen: true },
};

const inPoly = ([x, y]: P, poly: P[]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
/** Frame on wall a -> b with its normal pointing out of the footprint (o > 0 = outside). */
function wallFrame(a: P, b: P, poly: P[]): Fr {
  const f = Fr.on(a, b), m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return inPoly([m[0] + f.nx * 0.3, m[1] + f.nz * 0.3], poly) ? Fr.on(b, a) : f;
}

export function buildCivic3(terrain: Terrain, phys: Physics): THREE.Group {
  const g = new THREE.Group(); g.name = 'civic3';
  const cb = new CB(terrain, phys);
  for (const s of CIVIC3_SITES) {
    if (s.key === 'hotelaria') continue;   // drawn in full by landmarks/hotelaria.ts (its blocks stay dropped from the generic pass)
    if (s.blocks.some((b) => REF_BUILDINGS.includes(b.id))) continue;   // rebuilt from Diogo's photos in landmarks/ref
    try { site(cb, s.key === 'caldeira' ? { ...s, blocks: s.blocks.filter((b) => b.id !== CALDEIRA_OLD) } : s); } catch (e) { console.error(`civic3 ${s.key} failed`, e); }
  }
  g.add(cb.build('civic3-buildings'));
  return g;
}

function site(cb: CB, s: Civic3Site) {
  const blocks = [
    ...s.blocks.map((b) => ({ pts: b.pts as P[], h: b.h, ridge: b.ridge, roof: b.roof, roofC: b.roofC, style: s.key === 'santoantonio' ? 'santoant' : b.style, door: b.door })),
    ...s.extra.map((e) => ({ pts: e.pts as P[], h: e.h, ridge: e.h, roof: 'tile', roofC: '#b07a5a', style: e.style, door: -1 })),
  ];
  // the main block: the biggest; its street wall gets the entrance and the name
  const area = (p: P[]) => Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
  let main = 0;
  blocks.forEach((b, i) => { if (area(b.pts) > area(blocks[main].pts)) main = i; });
  // with grounds, the entrance faces the gate: on the block nearest it
  const gateAt = gatePoint(s);
  if (gateAt) {
    const dist = (p: P[]) => Math.min(...p.map((q) => Math.hypot(q[0] - gateAt[0], q[1] - gateAt[1])));
    blocks.forEach((b, i) => { if (dist(b.pts) < dist(blocks[main].pts)) main = i; });
  }
  blocks.forEach((b, i) => block(cb, s, b, s.named && i === main, gateAt));
  if (s.grounds && s.gate) grounds(cb, s, blocks.map((b) => b.pts));
}

function gatePoint(s: Civic3Site): P | null {
  if (!s.grounds || !s.gate) return null;
  const a = s.grounds[s.gate.edge], b = s.grounds[(s.gate.edge + 1) % s.grounds.length];
  return [a[0] + (b[0] - a[0]) * s.gate.t, a[1] + (b[1] - a[1]) * s.gate.t];
}

function block(cb: CB, s: Civic3Site, b: { pts: P[]; h: number; ridge: number; roof: string; roofC: string; style: string; door: number }, isMain: boolean, gateAt: P | null) {
  const st = STYLES[b.style] ?? STYLES.classic;
  const pts = b.pts, n = pts.length;
  const g = cb.base(pts);
  const H = Math.max(3.2, b.h), top = g + H;
  const wall = plasterMat(st.wall), base = paintMat(st.base, 0.8, 0.02), trim = plasterMat(st.trim);
  const frame = paintMat(st.frame, 0.5, 0.15), glass = glassMat(), dark = paintMat('#2a2e31', 0.6, 0.1);
  cb.b.setUV(wall, 2.4);
  cb.mass(wall, pts, g - 0.6, top);
  const floors = Math.max(1, Math.round((H - 0.4) / 3.25)), fh = (H - 0.5) / floors;
  // which wall gets the door: facing the gate (school / health grounds), else the street one baked from the map
  let doorEdge = b.door;
  if (gateAt) {
    let bd = Infinity;
    for (let i = 0; i < n; i++) {
      const a = pts[i], c = pts[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L < 4) continue;
      const F = wallFrame(a, c, pts), m = F.W(L / 2, 3), d = Math.hypot(m[0] - gateAt[0], m[1] - gateAt[1]);
      if (d < bd) { bd = d; doorEdge = i; }
    }
  }
  for (let i = 0; i < n; i++) {
    const a = pts[i], c = pts[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L < 1.2) continue;
    const F = wallFrame(a, c, pts);
    // base band, floor bands, cornice
    cb.box(base, F, 0, L, 0, 0.04, g - 0.3, g + st.baseH);
    if (st.band) for (let k = 1; k < floors; k++) cb.box(paintMat(st.band, 0.8, 0.02), F, 0, L, 0, 0.05, g + 0.25 + k * fh - 0.12, g + 0.25 + k * fh + 0.12);
    cb.box(trim, F, -0.02, L + 0.02, 0, 0.12, top - 0.3, top + (b.roof === 'flat' || b.roof === 'metal' ? 0.55 : 0.05));
    if (L < 2.8) continue;
    const isDoor = i === doorEdge && L >= 4;
    const doorS = L / 2, doorW = isMain ? 2.6 : 1.6;
    // the canopy (main door) is as wide as its name needs; no windows behind its posts or the health plaque
    const label = s.sign ?? s.name.toUpperCase();
    const cw = isMain ? Math.min(Math.max(doorW + 3, label.length * 0.36 + 1), L - 1.5) : 0;
    const clear = isMain ? cw / 2 + (s.kind === 'health' ? 1.6 : 0.3) : doorW / 2 + 0.4;
    for (let k = 0; k < floors; k++) {
      const y0 = g + 0.25 + k * fh;
      const skip = (s0: number, s1: number) => isDoor && k === 0 && s1 > doorS - clear && s0 < doorS + clear;
      if (st.win === 'ribbon') {
        // classroom / office ribbon windows: runs of up to 12 m between solid piers
        const runs = Math.max(1, Math.ceil((L - 1.6) / 12)), rl = (L - 1.6) / runs;
        for (let r = 0; r < runs; r++) {
          let s0 = 0.8 + r * rl + 0.3, s1 = 0.8 + (r + 1) * rl - 0.3;
          if (skip(s0, s1)) { const d0 = doorS - clear - 0.1, d1 = doorS + clear + 0.1;
            if (d0 - s0 > 1.5) cb.win(F, (s0 + d0) / 2, y0 + 0.95, d0 - s0, Math.min(1.45, fh - 1.5), { frame, glass, cols: Math.max(1, Math.round((d0 - s0) / 1.4)), rows: 1 });
            if (s1 - d1 > 1.5) cb.win(F, (d1 + s1) / 2, y0 + 0.95, s1 - d1, Math.min(1.45, fh - 1.5), { frame, glass, cols: Math.max(1, Math.round((s1 - d1) / 1.4)), rows: 1 });
            continue; }
          if (s1 - s0 < 1.2) continue;
          cb.win(F, (s0 + s1) / 2, y0 + 0.95, s1 - s0, Math.min(1.45, fh - 1.5), { frame, glass, cols: Math.max(1, Math.round((s1 - s0) / 1.4)), rows: 1, sill: trim });
          if (st.fins) for (let f = s0; f <= s1 + 0.01; f += 1.2) cb.box(paintMat('#b6bbc0', 0.6, 0.2), F, f - 0.04, f + 0.04, 0.05, 0.45, y0 + 0.85, y0 + fh - 0.25);
        }
      } else if (st.win === 'high') {
        if (k === floors - 1) for (let s0 = 2; s0 + 4 <= L - 1.5; s0 += 6) cb.win(F, s0 + 2, top - 2.0, 4, 1.1, { frame, glass, cols: 4, rows: 1 });
      } else {
        const bays = Math.max(1, Math.floor((L - 1) / 3.3));
        for (let q = 0; q < bays; q++) {
          const sc = (L * (q + 0.5)) / bays;
          if (skip(sc - 0.8, sc + 0.8)) continue;
          if (st.portholes && k === floors - 1 && q % 3 === 1) {
            cb.geo(trim, new THREE.RingGeometry(0.32, 0.45, 24), F, sc, 0.06, y0 + 1.6);
            cb.geo(glass, new THREE.CircleGeometry(0.32, 24), F, sc, 0.04, y0 + 1.6);
            continue;
          }
          cb.win(F, sc, y0 + 0.9, 1.4, Math.min(1.55, fh - 1.3), { frame, glass, cols: 2, rows: 2, sill: trim, surround: trim, sw: 0.12, sp: 0.04 });
        }
      }
    }
    if (isDoor) entrance(cb, s, F, doorS, doorW, cw, g, isMain, st, floors > 1 ? g + 0.25 + fh : top);
  }
  roof(cb, b, pts, g, top, st);
  void dark;
}

function entrance(cb: CB, s: Civic3Site, F: Fr, sc: number, w: number, cw: number, g: number, isMain: boolean, st: Style, upper: number) {
  const frame = paintMat(st.frame, 0.5, 0.15), glass = glassMat('#1f2a31');
  // glazed double door in a dark reveal
  cb.box(paintMat('#1c1f22', 0.7, 0.1), F, sc - w / 2, sc + w / 2, -0.02, 0.01, g, g + 2.55);
  cb.win(F, sc, g + 0.02, w, 2.5, { frame, glass, cols: 2, rows: 1, ft: 0.08 });
  // step
  cb.box(stoneMat('#cfc8b8', true), F, sc - w / 2 - 0.6, sc + w / 2 + 0.6, 0, 1.2, g - 0.3, g + 0.12);
  if (!isMain) return;
  // canopy slab on two posts
  // canopy slab with a deep fascia (0.6 m) that carries the name, kept under the eaves
  const cd = 2.4, fh = 0.6, cy = Math.min(g + 2.9, upper - fh - 0.15);
  cb.box(plasterMat('#f2f2ef'), F, sc - cw / 2, sc + cw / 2, 0, cd, cy, cy + 0.22);
  // fascia in the building's strong colour (band, else base), darkened if it's too light for white letters
  const fc = new THREE.Color(st.band ?? st.base);
  { const lum = fc.r * 0.2126 + fc.g * 0.7152 + fc.b * 0.0722; if (lum > 0.07) fc.multiplyScalar(0.07 / lum); }   // linear luminance 0.07 (~sRGB 30%): white letters read on it
  cb.box(paintMat('#' + fc.getHexString(), 0.8, 0.02), F, sc - cw / 2, sc + cw / 2, cd - 0.06, cd + 0.02, cy - 0.05, cy + fh);
  cb.solid(F, sc - cw / 2, sc + cw / 2, 0, cd + 0.02, cy - 0.05, cy + fh);
  for (const sx of [sc - cw / 2 + 0.25, sc + cw / 2 - 0.25]) { cb.cyl(paintMat('#e9e9e6', 0.5, 0.1), F, sx, cd - 0.3, 0.1, 0.1, g, cy, 10); cb.solid(F, sx - 0.12, sx + 0.12, cd - 0.42, cd - 0.18, g, cy); }
  // the name in white on the fascia's front, sized to the fascia (the canvas keeps the same 10:1 shape: no stretch, no crop)
  const label = s.sign ?? s.name.toUpperCase();
  const th = Math.min(0.46, (cw - 0.4) / 10), tw = th * 10;
  const tex = letters(label, { color: '#ffffff', font: 'bold {px}px Bahnschrift, "Arial Narrow", Arial', w: 1600, h: 160 });
  cb.plane(tex, F, sc, cd + 0.035, cy + (fh - 0.05) / 2, tw, th, { transparent: true });
  if (s.kind === 'health') {
    // SNS plaque by the door, and the ambulance bay on the ground in front
    const sns = textTex(256, 256, (x) => { x.fillStyle = '#1d5ea8'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.font = 'bold 104px Bahnschrift, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SNS', 128, 120); x.font = '26px Arial'; x.fillText('Serviço Nacional de Saúde', 128, 200); });
    cb.plane(sns, F, sc + cw / 2 + 0.9, 0.05, g + 1.7, 0.9, 0.9);
    const yel = paintMat('#e3b51c', 0.8, 0);
    const bx0 = sc + cw / 2 + 1, bx1 = bx0 + 3.2, o0 = 3.5, o1 = 10;
    const yy = cb.ground(F.W((bx0 + bx1) / 2, (o0 + o1) / 2)) + 0.012;
    cb.box(yel, F, bx0, bx1, o0, o0 + 0.12, yy, yy + 0.01); cb.box(yel, F, bx0, bx1, o1 - 0.12, o1, yy, yy + 0.01);
    cb.box(yel, F, bx0, bx0 + 0.12, o0, o1, yy, yy + 0.01); cb.box(yel, F, bx1 - 0.12, bx1, o0, o1, yy, yy + 0.01);
    const amb = letters('AMBULÂNCIAS', { color: '#e3b51c', font: 'bold {px}px Arial', w: 1024, h: 140 });
    const m = cb.plane(amb, F, (bx0 + bx1) / 2, (o0 + o1) / 2, yy + 0.015, 2.8, 0.45, { transparent: true });
    m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, F.face, 0);   // flat on the ground, read from the street
  }
}

function roof(cb: CB, b: { roof: string; roofC: string; ridge: number; h: number }, pts: P[], g: number, top: number, st: Style) {
  const rect = pts.length === 4 && (() => {   // a near-rectangle: corners within 8 deg of square
    for (let i = 0; i < 4; i++) {
      const a = pts[(i + 3) % 4], p = pts[i], c = pts[(i + 1) % 4];
      const ux = a[0] - p[0], uz = a[1] - p[1], vx = c[0] - p[0], vz = c[1] - p[1];
      if (Math.abs(ux * vx + uz * vz) / (Math.hypot(ux, uz) * Math.hypot(vx, vz)) > 0.14) return false;
    }
    return true;
  })();
  if ((b.roof === 'tile' || b.roof === 'metal') && rect) {
    const F = Fr.on(pts[0], pts[1]), w = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), d = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
    const inside = inPoly(F.W(w / 2, 0.5), pts) ? 1 : -1;
    const rise = THREE.MathUtils.clamp(b.ridge - b.h, 0.8, Math.min(w, d) * 0.35);
    const mat = b.roof === 'tile' ? tileMat(b.roofC) : paintMat(b.roofC, 0.7, 0.35);
    const geo = w >= d ? hipRoof(w, d, rise, 0.45) : hipRoof(d, w, rise, 0.45);
    cb.geo(mat, geo, F, w / 2, (inside * d) / 2, top, w >= d ? 0 : Math.PI / 2);
    return;
  }
  if (st.pitched && b.roof !== 'flat') { rimRoof(cb, pts, top, st.pitched); return; }
  // flat (or an odd shape): parapet already up (the cornice band), a roof surface in the aerial colour
  cb.mass(paintMat(b.roofC, 0.95, 0), pts, top + 0.02, top + 0.06, false);
}

/** A pitched roof on any footprint: from the eaves (0.45 m out) a slope rises 1.6 m over 3 m inward on every side,
 *  then a flat top over what's left (unseen from the street). Reads as a hipped tile roof from below. */
function rimRoof(cb: CB, pts: P[], top: number, colour: string) {
  const n = pts.length;
  let sa = 0; for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n]; sa += a[0] * c[1] - c[0] * a[1]; }
  const sgn = sa > 0 ? 1 : -1;   // inward normal of edge a->b is sgn * (-tz, tx)
  const offset = (d: number): P[] => pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n];
    const t1 = [p[0] - a[0], p[1] - a[1]], l1 = Math.hypot(t1[0], t1[1]) || 1, t2 = [c[0] - p[0], c[1] - p[1]], l2 = Math.hypot(t2[0], t2[1]) || 1;
    const n1 = [sgn * -t1[1] / l1, sgn * t1[0] / l1], n2 = [sgn * -t2[1] / l2, sgn * t2[0] / l2];
    const bx = n1[0] + n2[0], bz = n1[1] + n2[1], bl = Math.hypot(bx, bz) || 1, cos = (bx / bl) * n1[0] + (bz / bl) * n1[1];
    const k = d / Math.max(0.35, cos);   // mitre, capped on sharp corners
    return [p[0] + (bx / bl) * k, p[1] + (bz / bl) * k];
  });
  const eave = offset(-0.45), inner = offset(3.0), rise = 1.6;
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, b0 = pos.length / 3;
    pos.push(eave[i][0], top, eave[i][1], eave[j][0], top, eave[j][1], inner[j][0], top + rise, inner[j][1], inner[i][0], top + rise, inner[i][1]);
    idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
  }
  const tri = THREE.ShapeUtils.triangulateShape(inner.map((p) => new THREE.Vector2(p[0], p[1])), []);
  const b0 = pos.length / 3;
  for (const p of inner) pos.push(p[0], top + rise, p[1]);
  for (const t of tri) idx.push(b0 + t[0], b0 + t[1], b0 + t[2]);
  // every face turned to look up (the footprint can wind either way)
  for (let t = 0; t < idx.length; t += 3) {
    const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3;
    const ux = pos[B] - pos[A], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vz = pos[C + 2] - pos[A + 2];
    if (uz * vx - ux * vz < 0) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  cb.b.add(tileMat(colour), geo);
}

/** Sites whose baked gate (the outline's edge nearest a street) is not where the real one is: their fence runs on
 *  unbroken there, no portal. Escola Básica António Aleixo: Street View on Av. Eng. Sebastião Ramirez at (102.5, 765.1)
 *  (9 Dec 2026) shows only the green mesh fence where the portal and flags stood. */
const NO_PORTAL = new Set(['aleixo']);

/** The grounds: a low wall with a mesh fence along the outline (not where a building stands on it), the gate. */
function grounds(cb: CB, s: Civic3Site, blocks: P[][]) {
  const G = s.grounds as P[], gate = s.gate!;
  const wallM = plasterMat('#f2f0ea'), baseM = paintMat(s.kind === 'health' ? '#1d5ea8' : '#2457b5', 0.8, 0.02);
  const post = paintMat('#2f3a36', 0.5, 0.5), mesh = new THREE.MeshStandardMaterial({ color: '#2f3a36', roughness: 0.6, metalness: 0.4, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
  const inBlock = (p: P) => blocks.some((b) => inPoly(p, b));
  const lowWall = s.key === 'hotelaria';
  const latticeM = lowWall ? new THREE.MeshStandardMaterial({ roughness: 0.9, map: textTex(256, 256, (x) => {
    x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#3b3a37';                                     // the openings: four diamonds round a cross
    for (const [cx, cy] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { x.beginPath(); x.moveTo(cx, cy - 46); x.lineTo(cx + 46, cy); x.lineTo(cx, cy + 46); x.lineTo(cx - 46, cy); x.closePath(); x.fill(); }
    x.strokeStyle = '#e2dfd6'; x.lineWidth = 10; x.strokeRect(5, 5, 246, 246);
  }) }) : null;
  for (let i = 0; i < G.length; i++) {
    const a = G[i], c = G[(i + 1) % G.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L < 0.5) continue;
    const F = Fr.on(a, c);
    const gs = i === gate.edge && !NO_PORTAL.has(s.key) ? L * gate.t : -99, gw = 6;
    // in 2.5 m pieces, each on its own ground (the wall follows the slope)
    const nP = Math.max(1, Math.round(L / 2.5)), pl = L / nP;
    for (let k = 0; k < nP; k++) {
      const s0 = k * pl, s1 = s0 + pl, m = F.W((s0 + s1) / 2, 0);
      if (inBlock(m)) continue;
      if (s1 > gs - gw / 2 && s0 < gs + gw / 2) continue;
      const y = Math.min(cb.ground(F.W(s0, 0)), cb.ground(F.W(s1, 0)));
      if (lowWall) {
        // Escola de Hotelaria (Diogo's photo at the plaza corner, 2026): a low white wall, thick coping, pierced
        // lattice panels; no blue band, no fence on top
        cb.box(wallM, F, s0, s1, -0.14, 0.14, y - 0.3, y + 1.08);
        cb.box(plasterMat('#f4f2ec'), F, s0 - 0.02, s1 + 0.02, -0.19, 0.19, y + 1.08, y + 1.2);
        if (pl > 1.6) for (const side of [1, -1]) cb.plane(latticeM!, F, (s0 + s1) / 2, side * 0.145, y + 0.62, 0.62, 0.62, { transparent: false, back: side < 0 });
        cb.solid(F, s0, s1, -0.15, 0.15, y - 0.3, y + 1.2);
        continue;
      }
      cb.box(wallM, F, s0, s1, -0.12, 0.12, y - 0.3, y + 0.9);
      cb.box(baseM, F, s0, s1, -0.13, 0.13, y - 0.3, y + 0.25);
      cb.box(plasterMat('#e4e0d6'), F, s0 - 0.01, s1 + 0.01, -0.15, 0.15, y + 0.9, y + 0.97);
      cb.box(post, F, s0 - 0.03, s0 + 0.03, -0.03, 0.03, y + 0.97, y + 2.1);
      cb.box(post, F, s0, s1, -0.025, 0.025, y + 2.06, y + 2.11);
      cb.panel(mesh, F, s0, s1, y + 0.97, y + 2.08);
      cb.solid(F, s0, s1, -0.14, 0.14, y - 0.3, y + 2.1);
    }
  }
  if (NO_PORTAL.has(s.key)) return;
  // the gate: two pillars, a portal beam with the school's name, the gate leaves pushed open, three flags inside
  const a = G[gate.edge], c = G[(gate.edge + 1) % G.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  // frame with o > 0 on the street side (outside the grounds)
  let F = Fr.on(a, c), s0 = L * gate.t;
  if (inPoly(F.W(s0, 1), G)) { F = Fr.on(c, a); s0 = L - s0; }
  const y = cb.ground(F.W(s0, 0));
  const pil = plasterMat('#f2f0ea'), cap = stoneMat('#cfc8b8', true);
  for (const sx of [s0 - 3.25, s0 + 3.25]) {
    cb.box(pil, F, sx - 0.3, sx + 0.3, -0.3, 0.3, y - 0.3, y + 2.6); cb.box(cap, F, sx - 0.36, sx + 0.36, -0.36, 0.36, y + 2.6, y + 2.72);
    cb.solid(F, sx - 0.3, sx + 0.3, -0.3, 0.3, y - 0.3, y + 2.7);
  }
  if (s.kind === 'school') {
    cb.box(paintMat('#2457b5', 0.6, 0.1), F, s0 - 3.0, s0 + 3.0, -0.12, 0.12, y + 3.0, y + 3.7);
    for (const sx of [s0 - 2.9, s0 + 2.9]) cb.box(post, F, sx - 0.05, sx + 0.05, -0.05, 0.05, y + 2.7, y + 3.0);
    const t = letters(s.sign ?? s.name.toUpperCase(), { color: '#ffffff', font: 'bold {px}px Bahnschrift, "Arial Narrow", Arial', w: 1536, h: 160 });
    cb.plane(t, F, s0, 0.13, y + 3.35, 5.8, 0.6, { transparent: true });
    cb.plane(t, F, s0, -0.13, y + 3.35, 5.8, 0.6, { transparent: true, back: true });
  }
  // gate leaves swung open against the inside of the wall
  const bars = paintMat('#2f3a36', 0.5, 0.5);
  for (const [sx, dir] of [[s0 - 3.0, -1], [s0 + 3.0, 1]] as const) {
    for (let q = 0; q <= 12; q++) cb.box(bars, F, sx + dir * (q * 0.22) - 0.015, sx + dir * (q * 0.22) + 0.015, -0.6, -0.57, y + 0.05, y + 1.9);
    cb.box(bars, F, Math.min(sx, sx + dir * 2.7), Math.max(sx, sx + dir * 2.7), -0.62, -0.55, y + 1.85, y + 1.92);
    cb.box(bars, F, Math.min(sx, sx + dir * 2.7), Math.max(sx, sx + dir * 2.7), -0.62, -0.55, y + 0.05, y + 0.12);
  }
  // flags: Portugal, the municipality (red and white), the school / health service (white)
  const pole = paintMat('#dfe2e4', 0.4, 0.6);
  (['pt', 'red-white', 'white'] as const).forEach((k, i) => flagpole(cb, pole, F, s0 + 5 + i * 1.6, -4, cb.ground(F.W(s0 + 5 + i * 1.6, -4)), 7, k));
}
