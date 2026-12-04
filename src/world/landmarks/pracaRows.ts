// The north, south and west sides of the Praça Marquês de Pombal: the 1770s "sobrados" (two storeys + attic
// dormers) that frame the square, modelled on their real footprints and measured heights.
//
// Where each wall, ridge, hip, dormer and fire wall stands comes from the 2024 DGT LiDAR sampled every 0.25 m in
// the praça frame (the OSM fronts of the north and west rows run 2-3 m into the square: they include the café
// terrace enclosures; the LiDAR puts the walls behind them). What each facade looks like comes from the photos:
//  - South (Commons c013, Mapillary 804414483512673): one long range in three houses split by two fire walls
//    that rise through the roof (LiDAR peaks 12.0/12.2 m at e = -6.6 / +5.9); 5 + 3 + 5 bays, two dormers per
//    house; the middle house deeper (13.3 m, ridge 10.7 m) is the Caixa Geral de Depósitos branch.
//  - North (c011, c006, c010): west of the church 7 bays and 3 dormers (ridge 10.2 m), shops under awnings and a
//    round-arched passage; east of the church a one-bay house with green joinery, then the balustraded house
//    (parapet top 8.4 m, 6 French windows with eared stone heads and iron balconies).
//  - West (c022, market day; LiDAR dormers at s = -20.7 -12.0 -3.6 5.4 14.3 22.8): 13 bays at 4.35 m, a dormer
//    on every other bay, French windows with small iron balconies, two roofs meeting at s = 3.2, a 2.3 m café
//    canopy along the whole front (the LiDAR's "2.2 m" band, the OSM terrace boxes).
import * as THREE from 'three';
import type { Batch } from './kit';
import {
  Face, Hole, Palette, RoofOpts, chimney, cornice, lit, pombDormer, rangeRoof, rnd, slopeAt, textTex,
} from './pombaline';

const BOT = -1.5, T = 0.3;

type Ground = 'shop' | 'door' | 'gdoor' | 'win' | 'arch' | 'big' | 'none';
interface Bay { u: number; g: Ground; up: 'win' | 'sacada' | 'none'; dorm?: boolean; awn?: 'cream' | 'green'; jn?: 'white' | 'green' | 'oxblood' }
interface Section {
  u0: number; u1: number; D: number; eave: number; ridge: number; roof: THREE.Material; caps: THREE.Material;
  hipL: boolean; hipR: boolean; parapet?: boolean; chimneys?: [number, number][]; endL?: boolean; endR?: boolean;
}
export interface RowSpec {
  F: Face; G: number; upW: number; upH: number; upY: number; sacH: number; plinth: number;
  sections: Section[]; bays: Bay[]; fire?: number[]; ears?: boolean; balconyBelly?: boolean;
  canopy?: { out: number; y: number }; quoins?: boolean;
}

export interface Collider { (e: number, s: number, y: number, he: number, hy: number, hs: number, rot?: number): void }

/** Builds one row: walls with real openings, stonework, joinery, balconies, roofs, dormers, fire walls. */
export function buildRow(b: Batch, pal: Palette, r: RowSpec, collide: Collider) {
  const F = r.F;
  const u0 = Math.min(...r.sections.map((s) => s.u0)), u1 = Math.max(...r.sections.map((s) => s.u1));
  const secAt = (u: number) => r.sections.find((s) => u >= s.u0 - 1e-3 && u <= s.u1 + 1e-3) ?? r.sections[0];
  const jn = (bay: Bay) => (bay.jn === 'green' ? pal.green : bay.jn === 'oxblood' ? pal.oxblood : pal.white);
  const spacing = (i: number) => {
    const a = r.bays[i - 1]?.u, c = r.bays[i + 1]?.u, u = r.bays[i].u;
    return Math.min(a !== undefined ? u - a : 9, c !== undefined ? c - u : 9);
  };

  // ---- openings ----
  const holes: Hole[] = [];
  const open: { bay: Bay; i: number; kind: Ground | 'up' | 'sac'; u: number; y0: number; w: number; h: number }[] = [];
  r.bays.forEach((bay, i) => {
    const sp = spacing(i), u = bay.u;
    let w = 0, y0 = 0, h = 0;
    switch (bay.g) {
      case 'shop': w = Math.min(2.1, sp - 1.1); y0 = 0.05; h = Math.min(2.85, r.G - 0.75); break;
      case 'big': w = Math.min(2.7, sp - 0.9); y0 = 0.05; h = Math.min(3.0, r.G - 0.6); break;
      case 'door': case 'gdoor': w = 1.2; y0 = 0.08; h = Math.min(3.05, r.G - 0.6); break;
      case 'arch': w = 1.6; y0 = 0.0; h = Math.min(3.2, r.G - 0.4); break;
      case 'win': w = 1.1; y0 = 0.95; h = Math.min(1.75, r.G - 1.6); break;
    }
    if (w > 0) { holes.push({ u0: u - w / 2, u1: u + w / 2, y0: bay.g === 'win' ? y0 : BOT, y1: y0 + h, arch: bay.g === 'arch' }); open.push({ bay, i, kind: bay.g, u, y0, w, h }); }
    if (bay.up === 'win') { holes.push({ u0: u - r.upW / 2, u1: u + r.upW / 2, y0: r.upY, y1: r.upY + r.upH }); open.push({ bay, i, kind: 'up', u, y0: r.upY, w: r.upW, h: r.upH }); }
    if (bay.up === 'sacada') { const y = r.G + 0.1; holes.push({ u0: u - r.upW / 2, u1: u + r.upW / 2, y0: y, y1: y + r.sacH }); open.push({ bay, i, kind: 'sac', u, y0: y, w: r.upW, h: r.sacH }); }
  });
  // skins and bodies per section (+ end skins with two windows a floor where the end faces a street)
  for (const s of r.sections) {
    const a = s.u0 + (s.endL ? T : 0), c = s.u1 - (s.endR ? T : 0);
    const top = s.parapet ? s.eave - 0.35 : s.eave;
    F.skin(pal.wall, s.u0, s.u1, BOT, top, T, holes.filter((h) => h.u0 >= s.u0 - 0.01 && h.u1 <= s.u1 + 0.01));
    F.span(pal.wall, a, c, BOT, top, -s.D, -T);
    if (s.parapet) F.span(pal.wall, a, c, top, s.eave + 0.12, -s.D, -0.6);
    for (const [isL, on] of [[true, s.endL], [false, s.endR]] as [boolean, boolean | undefined][]) {
      if (!on) continue;
      const u = isL ? s.u0 : s.u1;
      const o = F.p(u, 0, -s.D / 2);
      // end face: outward = -U on the left end, +U on the right; its own u runs across the depth
      const E = isL ? new Face(b, o.x, o.z, -F.uz, F.ux, F.y0) : new Face(b, o.x, o.z, F.uz, -F.ux, F.y0);
      const eh: Hole[] = [], bays = s.D > 7 ? [-s.D / 4 + 0.3, s.D / 4 - 0.3] : [0];
      for (const eu of bays) eh.push({ u0: eu - 0.55, u1: eu + 0.55, y0: r.upY, y1: r.upY + r.upH }, { u0: eu - 0.55, u1: eu + 0.55, y0: 0.95, y1: 0.95 + Math.min(1.75, r.G - 1.6) });
      E.skin(pal.wall, -s.D / 2, s.D / 2 - (isL ? 0 : 0), BOT, s.eave, T, eh);
      for (const eu of bays) {
        for (const [y0, h] of [[r.upY, r.upH], [0.95, Math.min(1.75, r.G - 1.6)]]) {
          E.surround(pal.stone, eu, y0, 1.1, h, 0.2, 0.05);
          E.window(pal.white, rnd(Math.round(eu * 7 + y0), 2) < 0.3 ? pal.glassLit : pal.glass, eu, y0, 1.1, h, { inset: 0.14, sashes: 2, cols: 3, rows: 2 });
        }
      }
      E.band(pal.stone, -s.D / 2, s.D / 2, BOT, r.plinth, 0.05);
      cornice(E, pal.stone, -s.D / 2 - 0.3, s.D / 2 + 0.3, s.eave);
      if (r.quoins !== false) for (const side of [-1, 1]) E.span(pal.quoin, side < 0 ? -s.D / 2 - 0.06 : s.D / 2 - 0.7, side < 0 ? -s.D / 2 + 0.7 : s.D / 2 + 0.06, r.plinth, s.eave - 0.5, -0.05, 0.06);
      if (r.quoins !== false) F.span(pal.quoin, isL ? s.u0 - 0.06 : s.u1 - 0.7, isL ? s.u0 + 0.7 : s.u1 + 0.06, r.plinth, s.eave - 0.5, -0.05, 0.06);
    }
    collide(...cen(F, (s.u0 + s.u1) / 2, -s.D / 2), s.eave / 2, (s.u1 - s.u0) / 2, s.eave / 2, s.D / 2, F.rot);
  }

  // ---- stonework: plinth, cornice ----
  // The plinth runs along the ranges, not across a gap between them: the north row's gap is the Igreja Matriz, and
  // the band went straight through its nave, a stone ledge 2 m inside the door (the friend, 4 Dec: "weird slab").
  const gaps = open.filter((o) => o.kind !== 'up' && o.kind !== 'sac' && o.kind !== 'win').map((o) => [o.u - o.w / 2 - 0.2, o.u + o.w / 2 + 0.2] as [number, number]);
  const runs: [number, number][] = [];
  for (const s of [...r.sections].sort((a, c) => a.u0 - c.u0)) {
    const last = runs[runs.length - 1];
    if (last && s.u0 <= last[1] + 0.01) last[1] = Math.max(last[1], s.u1); else runs.push([s.u0, s.u1]);
  }
  for (const [a, c] of runs) F.band(pal.stone, a, c, BOT, r.plinth, 0.05, gaps.filter(([g0, g1]) => g1 > a && g0 < c).map(([g0, g1]) => [Math.max(a, g0), Math.min(c, g1)] as [number, number]));
  for (const s of r.sections) {
    if (s.parapet) {
      cornice(F, pal.stone, s.u0 - (s.endL ? 0.3 : 0), s.u1 + (s.endR ? 0.3 : 0), s.eave - 0.35);
      balustrade(F, pal, s.u0 + 0.05, s.u1 - 0.05, s.eave - 0.35, r.bays.filter((x) => x.u > s.u0 && x.u < s.u1).map((x) => x.u));
    } else cornice(F, pal.stone, s.u0 - (s.endL ? 0.3 : 0), s.u1 + (s.endR ? 0.3 : 0), s.eave);
  }

  // ---- joinery ----
  for (const o of open) {
    const gr = rnd(o.i * 13 + (o.kind === 'up' || o.kind === 'sac' ? 1 : 0), 5);
    const bay = o.bay, j = jn(bay), glass = gr < 0.35 ? pal.glassLit : gr > 0.72 && (o.kind === 'up' || o.kind === 'sac') ? pal.glassAlt : pal.glass;
    switch (o.kind) {
      case 'up':
        F.surround(pal.stone, o.u, o.y0, o.w, o.h, 0.2, 0.05, { ears: r.ears, head: r.ears ? 0.12 : 0 });
        F.window(j, glass, o.u, o.y0, o.w, o.h, { inset: 0.13, sashes: 2, cols: 3, rows: 2 });
        break;
      case 'sac':
        F.surround(pal.stone, o.u, o.y0, o.w, o.h, 0.2, 0.05, { sill: false, ears: r.ears, head: r.ears ? 0.14 : 0 });
        F.window(j, glass, o.u, o.y0, o.w, o.h, { inset: 0.13, leaves: 2, cols: 2, rows: 4, transom: 0.5 });
        F.balcony(pal.stone, pal.iron, o.u, o.y0, o.w, 0.42, r.balconyBelly);
        break;
      case 'win':
        F.surround(pal.stone, o.u, o.y0, o.w, o.h, 0.2, 0.05);
        F.window(j, glass, o.u, o.y0, o.w, o.h, { inset: 0.13, sashes: 2, cols: 3, rows: 2 });
        for (let k = 0; k < 6; k++) F.box(pal.iron, 0.025, o.h - 0.1, 0.025, o.u - o.w / 2 + 0.12 + k * ((o.w - 0.24) / 5), o.y0 + 0.05, -0.04); // grille
        break;
      case 'door': case 'gdoor': {
        F.surround(pal.stone, o.u, o.y0, o.w, o.h, 0.22, 0.06, { sill: false });
        const leafMat = bay.g === 'gdoor' || bay.jn === 'green' ? pal.green : bay.jn === 'oxblood' ? pal.oxblood : pal.green;
        F.door(leafMat, leafMat, o.u, o.y0, o.w, o.h, 2, 0.16, 0.5, pal.glass);
        F.span(pal.stone, o.u - o.w / 2, o.u + o.w / 2, 0, o.y0, -T, 0.12);
        break;
      }
      case 'shop': case 'big':
        F.surround(pal.stone, o.u, o.y0, o.w, o.h, 0.22, 0.06, { sill: false });
        F.shopfront(bay.jn === 'white' ? pal.white : pal.green, glass, o.u, o.y0, o.w, o.h, 0.14, rnd(o.i, 9) < 0.5 ? -1 : 1);
        F.span(pal.stone, o.u - o.w / 2, o.u + o.w / 2, 0, o.y0, -T, 0.05);
        break;
      case 'arch': {
        const rr = o.w / 2, spring = o.y0 + o.h - rr;
        for (const s of [-1, 1]) F.box(pal.stone, 0.24, spring - o.y0, 0.1, o.u + s * (rr + 0.12), o.y0, 0.025);
        F.add(pal.stone, archRing(rr, 0.24, 0.1), o.u, spring, -0.025);
        F.box(pal.stone, 0.26, 0.32, 0.12, o.u, o.y0 + o.h - 0.08, 0.03);
        // a passage: dark depth with a gate of bars
        F.span(pal.interior, o.u - rr, o.u + rr, 0, spring + rr, -T + 0.004, -T + 0.02);
        for (let k = 0; k <= 8; k++) F.box(pal.iron, 0.025, spring - 0.1, 0.025, o.u - rr + 0.1 + (k * (o.w - 0.2)) / 8, 0.05, -0.12);
        F.add(pal.iron, new THREE.TorusGeometry(rr - 0.06, 0.02, 4, 18, Math.PI), o.u, spring, -0.12);
        break;
      }
    }
    if (bay.awn && (o.kind === 'shop' || o.kind === 'big' || o.kind === 'door' || o.kind === 'gdoor')) {
      F.awning(bay.awn === 'green' ? pal.awning : pal.awningCream, pal.iron, o.u, o.y0 + o.h + 0.42, o.w + 0.6, 1.5, 0.5);
    }
  }

  // ---- canopy along the whole front (west row café terraces) ----
  if (r.canopy) {
    const { out, y } = r.canopy;
    const a = F.p(0, y + 0.55, 0.02), c = F.p(0, y, out);
    const len = Math.hypot(out, 0.55), ang = Math.atan2(0.55, out);
    F.add(pal.awningCream, new THREE.BoxGeometry(u1 - u0 - 0.4, 0.03, len), (u0 + u1) / 2, (a.y + c.y) / 2 - F.y0, out / 2, 0, 1, 1, 1, ang);
    F.span(pal.awningCream, u0 + 0.2, u1 - 0.2, y - 0.32, y, out - 0.01, out + 0.01);
    for (let u = u0 + 0.6; u <= u1 - 0.5; u += (u1 - u0 - 1.1) / Math.round((u1 - u0) / 4.35)) {
      F.box(pal.iron, 0.07, y - 0.02, 0.07, u, 0, out - 0.04);
      F.beam(pal.iron, [u, y + 0.5, 0.03], [u, y - 0.02, out - 0.04], 0.04);
    }
    F.span(pal.iron, u0 + 0.2, u1 - 0.2, y - 0.08, y, out - 0.08, out);
  }

  // ---- roofs, dormers, chimneys ----
  for (const s of r.sections) {
    const ro: RoofOpts = { u0: s.u0, u1: s.u1, D: s.D, eave: s.eave, ridge: s.ridge, hipL: s.hipL, hipR: s.hipR, roof: s.roof, caps: s.caps, gable: pal.wall, over: s.parapet ? 0.0 : 0.42, beirado: !s.parapet };
    if (s.parapet) { // roof starts behind the balustrade's gutter
      const B = new Face(b, F.ox - F.nx * 0.6, F.oz - F.nz * 0.6, F.ux, F.uz, F.y0);
      rangeRoof(B, { ...ro, u0: s.u0 + 0.6, u1: s.u1 - 0.6, D: s.D - 0.6, eave: s.eave + 0.1, hipL: true, hipR: true });
    } else rangeRoof(F, ro);
    for (const bay of r.bays) if (bay.dorm && bay.u > s.u0 && bay.u < s.u1) pombDormer(F, pal, ro, s.roof, bay.u, { w: 1.55 });
    for (const [cu, cn] of s.chimneys ?? []) chimney(F, pal, cu, cn, slopeAt(ro, -cn) - 0.3, s.ridge + 0.85);
  }

  // ---- fire walls ("corta-fogos") rising through the roof between houses ----
  for (const fu of r.fire ?? []) {
    const L = secAt(fu - 0.5), Rr = secAt(fu + 0.5);
    const S = L.D >= Rr.D ? L : Rr, eave = Math.max(L.eave, Rr.eave), ridge = Math.max(L.ridge, Rr.ridge), d = S.D;
    const sh = new THREE.Shape([
      new THREE.Vector2(-d - 0.2, eave - 0.3), new THREE.Vector2(0.2, eave - 0.3), new THREE.Vector2(0.2, eave + 0.45),
      new THREE.Vector2(-d / 2 + 0.55, ridge + 0.45), new THREE.Vector2(-d / 2 + 0.3, ridge + 1.35), new THREE.Vector2(-d / 2 - 0.3, ridge + 1.35),
      new THREE.Vector2(-d / 2 - 0.55, ridge + 0.45), new THREE.Vector2(-d - 0.2, eave + 0.45),
    ]);
    F.add(pal.wall, new THREE.ExtrudeGeometry(sh, { depth: 0.46, bevelEnabled: false }), fu + 0.23, 0, 0, -Math.PI / 2);
    // stone coping on the raking tops
    F.beam(pal.stone, [fu, eave + 0.5, 0.25], [fu, ridge + 0.5, -d / 2 + 0.55], 0.56, 0.08);
    F.beam(pal.stone, [fu, eave + 0.5, -d - 0.25], [fu, ridge + 0.5, -d / 2 - 0.55], 0.56, 0.08);
    F.box(pal.stone, 0.62, 0.08, 0.7, fu, ridge + 1.35, -d / 2);
  }
}

/** Centre of a face point in praça coordinates (e, s). */
function cen(F: Face, u: number, n: number): [number, number] { const p = F.p(u, 0, n); return [p.x, p.z]; }

function archRing(r: number, k: number, depth: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.absarc(0, 0, r + k, 0, Math.PI, false);
  s.lineTo(-r, 0);
  s.absarc(0, 0, r, Math.PI, 0, true);
  s.lineTo(r + k, 0);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 18 });
}

/** Stone balustrade on a cornice: plinth, turned balusters, coping, pedestals over the piers and at the ends. */
function balustrade(F: Face, pal: Palette, u0: number, u1: number, y: number, bays: number[]) {
  const h = 0.95, n = -0.05;
  F.span(pal.stone, u0, u1, y, y + 0.16, n - 0.25, n + 0.18);
  F.span(pal.stone, u0, u1, y + h - 0.14, y + h, n - 0.27, n + 0.2);
  F.span(pal.stone, u0 - 0.04, u1 + 0.04, y + h - 0.05, y + h + 0.03, n - 0.3, n + 0.24);
  const ped = new Set<number>([u0 + 0.25, u1 - 0.25]);
  for (let i = 0; i < bays.length - 1; i++) ped.add((bays[i] + bays[i + 1]) / 2);
  const peds = [...ped].sort((a, c) => a - c);
  for (const p of peds) {
    F.box(pal.stone, 0.42, h + 0.02, 0.42, p, y, n - 0.03);
    F.box(pal.stone, 0.5, 0.08, 0.5, p, y + h + 0.02, n - 0.03);
    F.add(pal.stone, new THREE.SphereGeometry(0.13, 10, 8), p, y + h + 0.26, n - 0.03);
    F.box(pal.stone, 0.2, 0.08, 0.2, p, y + h + 0.1, n - 0.03);
  }
  const prof = new THREE.LatheGeometry([[0.0, 0], [0.055, 0], [0.055, 0.05], [0.04, 0.09], [0.075, 0.26], [0.085, 0.34], [0.05, 0.47], [0.035, 0.56], [0.055, 0.6], [0.055, 0.65], [0, 0.65]].map(([a, c]) => new THREE.Vector2(a, c)), 8);
  for (let i = 0; i < peds.length - 1; i++) {
    const a = peds[i] + 0.3, c = peds[i + 1] - 0.3, nb = Math.max(1, Math.round((c - a) / 0.2));
    for (let k = 0; k <= nb; k++) F.add(pal.stone, prof, a + (k * (c - a)) / nb, y + 0.16, n);
  }
}

/** Shop / bank lettering painted or fixed on the wall: a transparent plane with canvas text. */
export function wallSign(b: Batch, F: Face, text: string, u: number, y: number, w: number, h: number, colour: string, font = '600 120px Arial, sans-serif') {
  const t = textTex(1024, Math.round((1024 * h) / w), (x) => {
    x.clearRect(0, 0, x.canvas.width, x.canvas.height);
    x.fillStyle = colour; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = font;
    const m = x.measureText(text).width, sc = Math.min(1, 980 / m);
    x.save(); x.translate(512, x.canvas.height / 2); x.scale(sc, 1); x.fillText(text, 0, 4); x.restore();
  });
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: 0.5, metalness: 0.2 });
  b.setUV(m, 1, true);
  F.add(m, new THREE.PlaneGeometry(w, h), u, y, 0.03, 0);
}

/** Roof material set for one house: tiles in its aerial-photo colour + matching ridge/eave tiles. */
export function roofSet(b: Batch, tile: (c: THREE.Color) => THREE.MeshStandardMaterial, colour: THREE.Color) {
  const roof = lit(tile(colour));
  b.setUV(roof, 2, true);
  const caps = lit(new THREE.MeshStandardMaterial({ color: colour.clone().multiplyScalar(0.92), roughness: 0.85 }));
  return { roof, caps };
}

export type { Bay, Section };
