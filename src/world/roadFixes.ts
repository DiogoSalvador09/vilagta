// Road shapes fixed from Diogo's photos where the map's polylines are wrong in a way the LiDAR pass can't fix
// (applied to the raw world at load, after align.ts, so kerbs, pavements, markings and traffic all follow).
//  - The corner of Rua Dr. Teófilo Braga (drivable part) into Av. Ministro Duarte Pacheco, by A Económica: OSM has two
//    sharp bends ((-277.2, 48.9) and (-267.8, 55.6)) and a width step from 4.2 m to 5.5 m at the second, which drew a
//    jagged notch. The real road sweeps round one smooth curve at a constant width (Street View 2024-09 / 2026-05).
import type { RawWorld } from './data';

type P = [number, number];

/** The corner's centreline, traced from the Street View car's own positions (2023-08, 2024-09, 2026-05 runs:
 *  (-279.9,48.3) (-276,47.8) (-272,49.3) (-269.7,50.8) (-267.5,53.7) (-266,54.6)): the road keeps straight along
 *  Teófilo Braga until x = -272 and then turns tightly into the avenue. Ends on the existing junction node. */
export const ECONOMICA_CORNER = (() => {
  const K: P[] = [[-277.2, 48.9], [-273.6, 48.9], [-271.0, 49.7], [-269.2, 51.3], [-268.2, 53.4], [-267.8, 55.6]];
  // Catmull-Rom through the traced points, 4 steps per span
  const pts: P[] = [K[0]];
  for (let i = 0; i < K.length - 1; i++) {
    const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)];
    for (let k = 1; k <= 4; k++) {
      const t = k / 4, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return { pts, width: 5.5 };
})();

/** Where the street is matched to photos: the generic bollard and invented-ecoponto passes leave these alone. */
const HAND_ZONES: [number, number, number][] = [
  [-268, 56, 15],     // the A Económica corner
  [-298, 62, 12],     // in front of Teófilo Braga 57 / 59 / WSZ (no bins or posts in any photo)
  [-259.5, 72, 8.5],  // Av. Ministro Duarte Pacheco's east kerb by MEO / Papelarte: parked cars there, no bollards
  [-257.5, 88, 8.5],
  [-22, 128, 10],      // Rua Dr. Sousa Martins' east pavement (c1 photo: cars parked along it, no bollards)
  [-16, 152, 10],
  [64.5, -158, 4],     // Av. da República in front of Casa Centenária's north half: parked cars, a loading bay (c2)
  [43, -163, 11],      // Manuel d'Arriaga along Casa Centenária's north wall: parked cars, no bollards (c2)
  [-215.8, 162.8, 4],     // Humberto Delgado along the arcade blocks: parked cars, no bollards (photos)
  [-208.0, 160.7, 4],
  [-200.3, 158.7, 4],
  [-192.6, 156.7, 4],
  [-184.8, 154.6, 4],
  [-177.1, 152.6, 4],
  [-169.3, 150.5, 4],
  [-161.6, 148.5, 4],
  [-182.0, 181.0, 4.5],   // João de Deus' west kerb by nº 59-63: cars parked along it, no bollards (photos 2026-05)
  [-179.6, 190.0, 4.5],
  [-177.2, 199.0, 4.5],
  [-166.8, 224.0, 4.5],   // and its east kerb by nº 86-92: no bollards in the photos
  [-164.8, 231.5, 4.5],
  [-163.6, 241.0, 6.0],   // João de Deus between nº 41-51 and 80-84: cars parked along both kerbs, no bollards (2026-05)
  [-162.0, 250.0, 6.0],
  [-160.0, 258.5, 6.0],
  [-158.6, 265.0, 5.0],
  [-147.0, 271.5, 5.5],   // Rua 25 de Abril between João de Deus and Jacinto: cars parked, no bollards (2026-05)
  [-138.0, 269.2, 5.5],
  [-129.0, 266.8, 5.5],
  [101.5, -7.5, 6.5],     // the river avenue in front of the Garrafeira / Casa da Alfândega: cars parked, no bollards
  [99.0, -17.5, 6.0],
  [25.0, -96.5, 5.5],     // Frederico Ramirez in front of Wells / nº 18: cars parked along it, no bollards
]; 

/** The kerb cars park along on narrow streets, as the photos show: [street name, box lo, box hi, outward direction of
 *  that kerb (x, z)]. The generic pass picks a random side otherwise (and lines the other with bollards). */
const PARK_SIDES: [RegExp, P, P, P][] = [
  [/C[aâ]ndido dos Reis/, [-140, -130], [-100, -50], [-0.967, 0.254]],   // the west side (nº 109-123), photos 2026-05
  [/Jo[aã]o de Deus/, [-183, 172], [-166, 206], [0.964, -0.267]],         // the east side by nº 96-102: van and cars on it (2026-05)
  [/Jo[aã]o de Deus/, [-180, 217], [-160, 242], [-0.964, 0.267]],         // the west side by nº 53-57: cars parked along it (2026-05)
];
export function parkSideFromPhotos(name: string, x: number, z: number, nx: number, nz: number): number {
  for (const [re, lo, hi, d] of PARK_SIDES) {
    if (!re.test(name) || x < lo[0] || x > hi[0] || z < lo[1] || z > hi[1]) continue;
    return nx * d[0] + nz * d[1] > 0 ? 1 : -1;
  }
  return 0;
}

/** Generic lamps the photos show aren't there (the generic pass skips spots within 3 m of these). */
const NO_LAMP: P[] = [[-261.5, 67.0], [-244.5, 41.5], [-247.5, 33.0], [-19.5, 139.2], [123.5, 63.4], [121.0, 60.1], [67.4, -145.3], [59.1, -166.8], [73.6, -121.9], [-3.95, -27.35]];   // (+ Av. da República by the Pombaline corner: a sign pole there, c4)   // MEO south end; in front of 53-A; the hotel school wall corner; on Sousa Martins nº 32's parapet; in the Igreja Matriz's doorway (the friend, 4 Dec)
export const noLampHere = (x: number, z: number) => NO_LAMP.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 3);

/** Kerbs the photos show lined with black cast-iron pilaretes outside the old-town grid, as kerb lines computed from
 *  the final road geometry in applyRoadFixes (filled at load, read by landmarks/ref/b_photo_street.ts). */
export const IRON_BOLLARD_RUNS: P[][] = [];

/** Teófilo Braga's north kerb in front of 74 and 76 (photos 2018-2026): the drivable way's segment from the
 *  Francisco Gomes junction (-327, 62.4) to (-292, 53), offset to its north edge, x -324.5 .. -297. */
function teofiloKerbAt74(r: RawWorld): void {
  for (const rd of r.roads) {
    if (!rd.d || rd.n < 0 || !/Te[oó]filo Braga/.test(r.names[rd.n])) continue;
    for (let k = 0; k + 3 < rd.p.length; k += 2) {
      const a: P = [rd.p[k] / 10, rd.p[k + 1] / 10], b: P = [rd.p[k + 2] / 10, rd.p[k + 3] / 10];
      const lo = a[0] < b[0] ? a : b, hi = a[0] < b[0] ? b : a;
      if (Math.hypot(lo[0] + 327, lo[1] - 62.4) > 2.5 || Math.hypot(hi[0] + 292, hi[1] - 53) > 2.5) continue;
      const L = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]), tx = (hi[0] - lo[0]) / L, tz = (hi[1] - lo[1]) / L;
      const nx = tz, nz = -tx, off = rd.w / 2 + 0.35;                     // left of an eastward run = north
      const at = (x: number): P => { const t = (x - lo[0]) / tx; return [lo[0] + tx * t + nx * off, lo[1] + tz * t + nz * off]; };
      IRON_BOLLARD_RUNS.push([at(-324.5), at(-297)]);
      return;
    }
  }
}
export const handPlaced = (x: number, z: number) => HAND_ZONES.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

/** Street-name plates that snapped onto a map outline a rebuilt building no longer has: [baked x, z] -> placed
 *  [x, z, facing yaw deg, height cm]. No. 74's corner (ref/b_teofilo_65_74_76_papoila.ts, corner B (-300.1, 49.95)):
 *  each plate 0.5 m from the corner on its own street's face, below the moviSan box sign (2.96 m up). */
export const PLATE_MOVES: [number, number, number, number, number, number][] = [
  [-297.1, 51.1, -300.58, 50.09, 12.9, 245],    // RUA DR. TEÓFILO BRAGA, on the south front
  [-296.7, 50.4, -300.07, 49.45, 93.0, 245],    // RUA EÇA DE QUEIRÓS, on the east front
];

/** Wall-bracket signs whose wall a rebuilt building no longer has, at a corner where the same sign stands on a pole
 *  anyway: [baked x, z]. No. 74's corner: the bracket C1 hung over the moviSan box sign. */
export const SIGN_DROPS: [number, number][] = [[-297.0, 51.4]];

/** Wall lamps seen in the photos: [x, z, height above ground, outward x, outward z, 1 = light only (the fixture is
 *  modelled by its building's ref module)]. Rua Dr. Sousa Martins' east
 *  side (c1 builder): on nº 30's north pilaster, on the Combatentes corner's south face, by the Humberto Delgado corner. */
export const PHOTO_WALL_LAMPS: ([number, number, number, number, number] | [number, number, number, number, number, 1])[] = [
  [-18.8, 141.9, 3.2, -0.964, 0.265],
  [-9.1, 167.0, 3.3, 0.251, 0.967],
  [-25.8, 116.6, 3.8, -0.964, 0.265],
  [95.7, 74.5, 3.0, 0.264, 0.965],      // Humberto Delgado nº 6's corner (c4)
  [69.6, 81.3, 3.3, 0.264, 0.965],      // Casa Pisa, between its first two windows (c4)
  [-136.9, -58.8, 3.2, -0.264, -0.965], // Frederico Ramirez 42's corner with José Guimarães (c3)
  [-20.0, 169.0, 3.4, 0.964, -0.265],   // Sousa Martins nº 19, the Combatentes corner house (west side)
  [87.6, 84.0, 3.2, -0.264, -0.965],    // Humberto Delgado nº 7, right of its door (south side)
  [-153.9, 164.3, 2.9, 0.965, -0.263],   // the Junta de Freguesia's side door, Jacinto José de Andrade
  [-141.9, 174.3, 5.4, -0.963, 0.27],   // the street lamp on top of Jacinto José de Andrade 86
  // Av. da República 199-213 (fixtures modelled in ref/b_c2_avenida_2.ts: light only here): F(s) = (57.95, -149.99)
  // + s (-0.2543, -0.9671), out (0.9671, -0.2543)
  [57.95 - 0.2543 * 48.95, -149.99 - 0.9671 * 48.95, 3.5, 0.9671, -0.2543, 1],
  [57.95 - 0.2543 * 60.6, -149.99 - 0.9671 * 60.6, 2.9, 0.9671, -0.2543, 1],
  [57.95 - 0.2543 * 63.7, -149.99 - 0.9671 * 63.7, 2.9, 0.9671, -0.2543, 1],
  [57.95 - 0.2543 * 32.6, -149.99 - 0.9671 * 32.6, 2.6, 0.9671, -0.2543, 1],
];

/** Street lamps seen in the photos, placed before the generic pass so they win its spacing: [x, z, toRoadX, toRoadZ].
 *  The white globe on a grey post on the east kerb by Pastelaria Nice, just north of its awning (photos 2018-2026; it's clear of the awning, which spans s 8.8-12.45 m of the Nice front). */
export const PHOTO_GLOBE_LAMPS: [number, number, number, number][] = [[-317.67, 89.21, -0.962, 0.272]];

/** Offset a polyline sideways (+ = to the left of travel), for kerb-side placements. */
export function offsetLine(pts: P[], d: number): P[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0], tz = b[1] - a[1], L = Math.hypot(tx, tz) || 1;
    return [p[0] + (tz / L) * d, p[1] - (tx / L) * d] as P;
  });
}

/** The Bombeiros roundabout (Combatentes da Grande Guerra x Francisco Sá Carneiro, built 2021-03): OSM draws its ring
 *  5.1 m round at 6.5 m wide, which left a 1.9 m island; the 2023 ortho and the Postal photos (2021-03-16) show a flat
 *  calçada island ~5.3 m round inside a ~5 m carriageway. The ring is redrawn round the ortho's centre, and the ends of
 *  the streets that met the old ring are carried out onto the new one. */
const BOMBEIROS_RA = { x: -421.0, z: 283.5, r: 7.75, w: 5.0 };
function bombeirosRoundabout(r: RawWorld): void {
  const C = BOMBEIROS_RA;
  const ring = r.roads.find((rd) => rd.ra === 1 && rd.p.length >= 12 && Math.hypot(rd.p[0] / 10 - C.x, rd.p[1] / 10 - C.z) < 8);
  if (!ring) return;
  const old: P[] = [];
  for (let k = 0; k < ring.p.length; k += 2) old.push([ring.p[k] / 10, ring.p[k + 1] / 10]);
  const out = (x: number, z: number): [number, number] => {
    const a = Math.atan2(z - C.z, x - C.x);
    return [Math.round((C.x + Math.cos(a) * C.r) * 10), Math.round((C.z + Math.sin(a) * C.r) * 10)];
  };
  for (let k = 0; k < ring.p.length; k += 2) [ring.p[k], ring.p[k + 1]] = out(ring.p[k] / 10, ring.p[k + 1] / 10);
  ring.w = C.w;
  for (const rd of r.roads) {
    if (rd === ring) continue;
    for (const k of [0, rd.p.length - 2]) {
      const x = rd.p[k] / 10, z = rd.p[k + 1] / 10;
      if (old.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 0.3)) [rd.p[k], rd.p[k + 1]] = out(x, z);
    }
  }
}

/** Signs the bake misses: [x*10, z*10, facing yaw deg, codes]. The Bombeiros roundabout's centre: four small posts
 *  close together on the raised disc, each with a small D4 disc over a small chevron board facing one of the four arms
 *  (Postal 2021-03, Street View 2024-09 / 2026-05, Ricardo 5 Dec). SIGN_SCALE shrinks these faces. */
export const SIGN_ADDS: [number, number, number, string][] = [
  [-4206.6, 2834.3, 102, 'D4+CHV'],    // east arm (Combatentes)
  [-4213.4, 2835.7, -71, 'D4+CHV'],    // west arm (Combatentes)
  [-4210.6, 2831.6, -170, 'D4+CHV'],   // north arm (Sá Carneiro)
  [-4209.4, 2838.4, 11, 'D4+CHV'],     // south arm (Sá Carneiro)
];
export const SIGN_SCALE = new Map<string, number>(SIGN_ADDS.map((p) => [p[0] + ',' + p[1], 0.6]));

/** Kerbs with no parked cars: [ax, az, bx, bz, reach]: a car within `reach` m in front of the wall line a->b (on its
 *  left, looking from a to b) isn't parked. The Bombeiros garage (OSM 686639718) and HQ fronts on Combatentes: the engines need the
 *  street clear (Ricardo, 5 Dec). */
const NO_PARK: [number, number, number, number, number][] = [[-556.0, 330.0, -428.8, 299.1, 10.5]];
export function noParkHere(x: number, z: number): boolean {
  for (const [ax, az, bx, bz, reach] of NO_PARK) {
    const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
    const u = (x - ax) * tx + (z - az) * tz, v = (x - ax) * tz - (z - az) * tx;
    if (u > -2 && u < L + 2 && v > 0 && v < reach) return true;
  }
  return false;
}

/** Streets (and a car park) OSM doesn't have, that Street View and the 2023 photo show (9 Dec 2026, random Street View audit): the
 *  asphalt street from Rua João de Deus east across Jacinto José de Andrade to Padre Jorge Leiria (z ~572 .. 594): the
 *  game paved it all as calçada, with a lamp standing where its carriageway is (pano rs13, aerial mid-grey asphalt
 *  4-6 m south of the pano's line, crossing at Jacinto). Split at the crossing so the junction is a junction. */
function missingStreets(r: RawWorld): void {
  const tpl = r.roads.find((w) => w.c === 'residential' && w.d === 1);
  if (!tpl) return;
  const dm = (x: number, z: number) => [Math.round(x * 10), Math.round(z * 10)];
  for (const pts of [[[-66.7, 594.4], [-33.7, 585.6]], [[-33.7, 585.6], [17.0, 572.0]]])
    r.roads.push({ ...tpl, n: -1, c: 'residential', w: 6.5, d: 1, ra: 0, br: 0, s: null, o: 0, p: pts.flatMap(([x, z]) => dm(x, z)) });
  // ...and the asphalt car park in front of the school on Rua de Santo António de Arenilha (pano rs1 at (-246, 434):
  // painted bays; the 2023 photo's dark block x -262 .. -222, z 439 .. 457); the game had a sand plaza
  r.areas.push({ k: 'parking', p: [[-262, 439], [-222, 439], [-222, 456.5], [-262, 456.5]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // the bays along Av. Doutor Álvaro Cunhal's north side under the flats' grey-tiled podium (pano rs8 at (-840, -256)):
  // asphalt, 5 m deep, 3.3 m off the way's line, x -868 .. -821; the game had calçada
  // the calçada square by the pines on Av. Engenheiro Sebastião Ramirez with its billboards (pano rs12 at (63, 775); the
  // billboards are b_ramirez_billboards.ts): the game had sand and scrub
  r.areas.push({ k: 'plaza', p: [[77.5, 774.7], [50.5, 781.9], [54.1, 795.4], [81.1, 788.2]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // ...and further east, x -653 .. -622 (pano rt13 at (-629, -314): bays on asphalt under a blank cream side wall)
  r.areas.push({ k: 'parking', p: [[-651.9, -308.2], [-621.9, -316.5], [-623.4, -321.8], [-653.4, -313.5]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'parking', p: [[-866.9, -248.3], [-820.9, -261.5], [-822.3, -266.3], [-868.3, -253.1]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 14 of the Street View audit: the nose-in bays on asphalt in front of the shops' raised pavement on Rua Dr.
  // José Sequeira Colaço Fernandes (pano (-335.2, 160.8)), the car park along the left of Rua das Marinhas past the
  // white single-storey building (pano (-899.2, -181.5)), and the yellow-paved pavement in front of the hedge on Av.
  // Fernando Salgueiro Maia (pano (-1519.1, 389.2)); the game had calçada, sand and sand
  r.areas.push({ k: 'parking', p: [[-341.3, 150.9], [-351.5, 166.9], [-345.7, 170.6], [-335.5, 154.6]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'parking', p: [[-905.2, -189.2], [-911.9, -214.3], [-917.9, -212.7], [-911.2, -187.6]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'plaza', p: [[-1504.5, 393.6], [-1532.5, 401.1], [-1531.4, 405.1], [-1503.4, 397.6]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 15: the paved car park in front of the garden walls further west on the same avenue (pano (-1598.9, 407.8));
  // the game had sand with a bench
  r.areas.push({ k: 'plaza', p: [[-1570.8, 412.3], [-1617.1, 424.7], [-1615.7, 430.1], [-1569.3, 417.7]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 19: asphalt bays off Rua do Esteiro (pano (-891.4, -152.2)) and along the west side of Rua das Marinhas south
  // of the white single-storey building (pano (-899.2, -181.5)); the game had dirt with shrubs
  r.areas.push({ k: 'parking', p: [[-893, -143.4], [-903.6, -140.4], [-906.4, -150], [-895.8, -153]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'parking', p: [[-900.8, -172.8], [-897.7, -161.2], [-903.7, -159.6], [-906.8, -171.2]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 23: the asphalt car park with painted bays off Rua Barão do Rio Zêzere towards the Intermarché (pano
  // (-328.8, -521.6) looking 344; the 2023 photo's dark block x -347 .. -334, z -537 .. -522); the game had sand
  r.areas.push({ k: 'parking', p: [[-347, -522], [-334, -522], [-334, -537], [-347, -537]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // ...and its bays continue east up to the store front: the pano itself stands in a bay (round 28, same pano)
  r.areas.push({ k: 'parking', p: [[-338.1, -517.9], [-341.4, -529.4], [-327, -533.6], [-323.7, -522]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 29: the bays in front of 1030999083 on Rua dos Pombais, the pano standing in one (pano (-609.3, -343) looking 247)
  r.areas.push({ k: 'parking', p: [[-604.5, -334.2], [-611.8, -331.1], [-619.7, -349.5], [-612.3, -352.6]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 32: the vacant lot on Rua Montemor-o-Novo (pano (117.7, 590.8) looking 75): dry earth and rubble, not paving
  // (the 7 m paved halo round the neighbours had covered it); its tarp fence and ruined wall are b_audit_r30.ts
  r.areas.push({ k: 'scrub', p: [[118.3, 581.3], [125, 579.5], [128.8, 593.5], [122, 595.3]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 33: the bays with the yellow kerb and the P sign in front of 1030999076/77 on Rua dos Eucaliptos (pano
  // (-749.3, -307.7) looking 255); the nose-in strip along Rua do Celeiro and the bare earth lot under the trees behind it
  // (pano (-515.3, -475.9) looking 145; the lot behind is already bare earth); the car park in front of the shops on Av. Fernando Salgueiro Maia (pano
  // (-1254.1, 317.4) looking 165) and the paved one further east (pano (-842.7, 206.9) looking 165); the game had calçada,
  // calçada, sand and sand
  r.areas.push({ k: 'parking', p: [[-750.1, -299.2], [-755.9, -297.6], [-760.1, -313.1], [-754.3, -314.7]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'parking', p: [[-508.7, -476.9], [-505.8, -472.8], [-518.9, -463.6], [-521.8, -467.7]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'parking', p: [[-1242.4, 322.5], [-1240.3, 330.3], [-1259.6, 335.4], [-1261.7, 327.7]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'plaza', p: [[-826.1, 210.7], [-822.5, 224.3], [-846.7, 230.7], [-850.3, 217.2]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 34: the paved car park with angled bays in front of the pink block on Rua Domiciliano Cavêm (pano
  // (-1008.7, 140.8) looking 74; up to the blocks 374435966/67); the game had bare sand
  r.areas.push({ k: 'parking', p: [[-1006.8, 125.7], [-993.3, 121.8], [-986.7, 144.9], [-1000.2, 148.8]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 35: the bays in front of 375948996 on Praceta Zeca Afonso (pano (-562.9, -40.3) looking 254) and the block-paved
  // bays on Rua António Vicente Campinas (pano (-656.9, 26.6) looking 344); the game had pavement and sand
  r.areas.push({ k: 'parking', p: [[-562.1, -30.1], [-566.9, -28.8], [-572.4, -48], [-567.6, -49.4]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'plaza', p: [[-662.4, 21.9], [-664.6, 14.2], [-651.1, 10.4], [-648.9, 18.1]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 39: the paved podium deck of the courtyard off Rua Jornal do Algarve (pano (177.5, 502.7) looking 255; its street
  // wall is b_audit_r38.ts); the game had sand
  r.areas.push({ k: 'plaza', p: [[174.2, 522.2], [139.7, 531.5], [130.9, 498.6], [165.4, 489.4]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // ...and the António Aleixo school yard behind its mesh fence (pano (69.5, 750.7) looking 74): sand under the
  // eucalyptus, not calçada
  r.areas.push({ k: 'sand', p: [[74.4, 746.2], [97.5, 739.5], [103.9, 761.7], [80.8, 768.3]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 39: the bays across the foreground on Rua do Campo das Jorra (pano (-672.1, -330.8) looking 74); the game had sand
  r.areas.push({ k: 'parking', p: [[-672.9, -341], [-665.2, -343.2], [-659.7, -323.9], [-667.4, -321.7]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 40: nose-in bays against the block on Rua Padre Jorge Leiria (pano (69.5, 750.7) looking 254), the cobbled car
  // park on the open lot of Rua da Angola (pano (-609.1, -199.7) looking 353; also r25_2), the painted bays on Av. Dr.
  // Álvaro Cunhal (pano (-780.3, -272.2) looking 345); the game had calçada, sand and sand
  r.areas.push({ k: 'parking', p: [[68.4, 761.4], [62.6, 763.1], [57.1, 743.8], [62.9, 742.2]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'parking', p: [[-615.5, -202.9], [-617, -214.8], [-605.1, -216.3], [-603.6, -204.4]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'parking', p: [[-790.7, -272.5], [-792.3, -278.3], [-778.8, -281.9], [-777.2, -276.1]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 43: the asphalt bays in front of the yellow/pink block on Rua Dr. José Sequeira Colaço Fernandes (pano
  // (-400.8, 207.5) looking 346); the game had calçada
  r.areas.push({ k: 'parking', p: [[-408.8, 208.5], [-411, 199.7], [-395.5, 195.9], [-393.3, 204.6]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 45: the long paved car park under the tree row on Rua Domiciliano Cavêm (pano (-977.1, 184.9) looking 346; the
  // 2023 photo's dark trunk line x ~ -997); the game had sand and shrubs
  r.areas.push({ k: 'parking', p: [[-998.2, 174.7], [-1004.2, 150.4], [-992.6, 147.5], [-986.6, 171.8]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 47: the overgrown garden on Rua do Marmeleiro behind its railing (pano (-1306.3, 413.5) looking 171); the game
  // had calçada
  r.areas.push({ k: 'scrub', p: [[-1307, 419], [-1315.5, 420.4], [-1314.5, 431], [-1305.5, 430]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 48: the calçada parking strip on Rua Combatentes da Grande Guerra before the pines (pano (-594, 326.2) looking
  // 166); the game had sand and shrubs. Its mesh fence is b_audit_r38.ts
  r.areas.push({ k: 'plaza', p: [[-583.3, 327.7], [-581.4, 335.4], [-600.8, 340.3], [-602.7, 332.5]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 50: the DIANA LDA unit's paved concrete yard on Rua Dâmaso Nascimento (pano (-260.6, -503.2) looking 75); the
  // game had sand
  r.areas.push({ k: 'plaza', p: [[-260.8, -515.6], [-252.9, -517.7], [-246.2, -492.6], [-254.1, -490.5]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 52: the perpendicular bays in front of 374435964 on Rua Manuel Caldeira (pano (-987.2, 75.6) looking 158), and
  // the dry grass verge in front of the old shed on Rua dos Pombais (pano (-700.6, -365.7) looking 344); the game had
  // calçada and calçada
  r.areas.push({ k: 'parking', p: [[-977.2, 73.7], [-975.1, 78.8], [-993.7, 86.3], [-995.7, 81.2]].flatMap(([x, z]) => dm(x, z)), h: [] });
  r.areas.push({ k: 'scrub', p: [[-725, -360.3], [-726.1, -364.1], [-678.1, -377.9], [-677, -374]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 55: the dry grass lot in front of the old goods shed by the Rotunda Norte, behind its fence
  r.areas.push({ k: 'scrub', p: [[-1006.3, -286.5], [-1002.5, -288.4], [-991.8, -270.3], [-992.1, -263.1]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 57: the asphalt car park in front of the municipal pool's east front on Rua Francisco Sá Carneiro (pano
  // (-368.8, 456.8) looking 235); the game had calçada with sand patches
  r.areas.push({ k: 'parking', p: [[-386.6, 504.7], [-398, 464.2], [-382.1, 459.7], [-370.7, 500.2]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // and the vacant dry-grass lot on Rua do Celeiro between 701529613 and 701533113 (pano (-531, -384) looking 66); the
  // game had a paved yard
  r.areas.push({ k: 'scrub', p: [[-526.5, -388], [-516.4, -392], [-508.4, -374.2], [-522.5, -370.5]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 60: the concrete yard of the water pumping station's huts on Av. das Comunidades Portuguesas (2023 aerial; pano
  // (-742.6, 405.8) looking 69); the game had sand
  r.areas.push({ k: 'plaza', p: [[-741.8, 398], [-736.4, 412], [-727.6, 409.7], [-733.4, 394.7]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // and the dry grass field round the ruin on Rua da Palmeira (2023 aerial; pano (-1519.4, -148.6) looking 351); the game
  // had sand
  r.areas.push({ k: 'scrub', p: [[-1532, -156], [-1498, -156], [-1498, -185], [-1532, -185]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // round 64: the dry grass field west of Rua da Garça Real round the umbrella pine (2023 aerial; pano (-1185.3, -116.3)
  // looking 207); the game had sand
  r.areas.push({ k: 'scrub', p: [[-1236, -123], [-1200, -123], [-1192, -110], [-1191.5, -66], [-1236, -66]].flatMap(([x, z]) => dm(x, z)), h: [] });
  // rounds 49 / 52: the Rotunda da Mata's island is sand and gravel with shrubs (pano (-539.6, 980.7) looking 128); the
  // game paved it (the verge halo)
  r.areas.push({ k: 'scrub', p: [[-509.7, 982.2], [-510.8, 987.8], [-514.0, 992.5], [-518.7, 995.7], [-524.3, 996.8], [-529.9, 995.7], [-534.6, 992.5], [-537.8, 987.8], [-538.9, 982.2], [-537.8, 976.6], [-534.6, 971.9], [-529.9, 968.7], [-524.3, 967.6], [-518.7, 968.7], [-514.0, 971.9], [-510.8, 976.6]].flatMap(([x, z]) => dm(x, z)), h: [] });
}

export function applyRoadFixes(r: RawWorld): void {
  missingStreets(r);
  pavementsFromWalls(r);
  bombeirosRoundabout(r);   // first: the photo fixes below then work on the right widths
  ramirezFactoryCorner(r);
  aleixoSchoolLoop(r);
  // Teófilo Braga's drivable way that ends at the avenue: cut it where the curve starts, add the curve as its own way
  const near = (x: number, z: number, p: P, tol = 1.6) => Math.hypot(x / 10 - p[0], z / 10 - p[1]) < tol;
  const C = ECONOMICA_CORNER;
  const i = r.roads.findIndex((rd) => rd.d && rd.n >= 0 && /Te[oó]filo Braga/.test(r.names[rd.n]) && near(rd.p[rd.p.length - 2], rd.p[rd.p.length - 1], C.pts[C.pts.length - 1]));
  if (i < 0) return;
  const rd = r.roads[i];
  // the vertex nearest the curve's start becomes the cut
  let cut = -1, best = 1e9;
  for (let k = 0; k < rd.p.length; k += 2) { const d = Math.hypot(rd.p[k] / 10 - C.pts[0][0], rd.p[k + 1] / 10 - C.pts[0][1]); if (d < best) { best = d; cut = k; } }
  if (best > 1 || cut <= 0) return;
  const head = rd.p.slice(0, cut + 2);
  const end: [number, number] = [rd.p[rd.p.length - 2], rd.p[rd.p.length - 1]];   // keep the exact junction node
  const curve: [number, number][] = [[head[head.length - 2], head[head.length - 1]]];
  for (let k = 1; k < C.pts.length - 1; k++) curve.push([Math.round(C.pts[k][0] * 10), Math.round(C.pts[k][1] * 10)]);
  curve.push(end);
  // one way at one width for the whole bend, starting back at the previous junction (Camilo Castelo Branco): a width
  // change mid-street draws a notch in the kerb, and splitting the bend into pieces draws a sawtooth (both tried)
  const flat = curve.flat();
  const prev = head.slice(0, head.length - 2);          // the straight up to the vertex before the bend
  const last = [prev[prev.length - 2], prev[prev.length - 1], ...flat];
  r.roads.splice(i, 1, ...(prev.length >= 4 ? [{ ...rd, p: prev }] : []), { ...rd, p: last, w: C.width });
  // and the avenue starts at the same width (no step at the junction)
  const av = r.roads.find((q) => q.d && q.n >= 0 && /Duarte Pacheco/.test(r.names[q.n]) && q.p[0] === end[0] && q.p[1] === end[1]);
  if (av) av.w = Math.max(av.w, C.width);

  colacoFernandesAtNice(r);
  franciscoGomesPavement(r);
  carParkAt1537677038(r);
  teofiloKerbAt74(r);
  sousaMartinsSetts(r);
  combatentesSetts(r);
  // streets the builders' photos show in granite setts (no markings), by name and a box round the stretch seen
  settsWhere(r, /Cândido dos Reis|Candido dos Reis/, [-123, -124], [-108, -56]);
  settsWhere(r, /Frederico Ramirez/, [-140, -62], [-108, -54]);
  settsWhere(r, /Humberto Delgado/, [62, 62], [120, 98]);
  settsWhere(r, /Jos[eé] Guimar[aã]es/, [-162, -114], [-128, -54]);
  settsWhere(r, /Princesa/, [78, 82], [106, 128]);
  arriagaPavement(r);
}

/** In front of the EB António Aleixo gate, OSM maps the street from the slip-road junction (101.6, 802.2) up to Av. Eng.
 *  Sebastião Ramirez (92.5, 771.5) as ONE closed one-way way: up one side and back down the other, 6 m apart. Stroked at
 *  its measured 10 m width, the hairpin's tip drew a dark asphalt spike into the school yard, the overlap a black star
 *  in the middle of the junction, and its kerbs and pavements ran as grey strips down the road (Diogo, 4 Dec). It is one
 *  street: the loop becomes a two-way way down the middle of the two sides, both junction nodes kept exactly. */
function aleixoSchoolLoop(r: RawWorld): void {
  const A: P = [101.6, 802.2], T: P = [92.5, 771.5];
  const at = (p: number[], k: number, q: P) => Math.hypot(p[k * 2] / 10 - q[0], p[k * 2 + 1] / 10 - q[1]) < 1;
  const i = r.roads.findIndex((q) => q.d && !q.ra && q.p.length === 10 && q.p[0] === q.p[8] && q.p[1] === q.p[9] && at(q.p, 0, A) && at(q.p, 2, T));
  if (i < 0) return;
  const rd = r.roads[i], p = rd.p;
  const mid = [Math.round((p[2] + p[6]) / 2), Math.round((p[3] + p[7]) / 2)];
  r.roads[i] = { ...rd, o: 0, p: [p[0], p[1], ...mid, p[4], p[5]] };
}

/** The link from the slip road along the pine wood up to Av. Eng. Sebastião Ramirez, past the white factory's NW corner
 *  (ref/b_ramirez_fabrica.ts, corner (105.4, 780.6)). OSM runs it straight from (103, 782.3) to the avenue node, its
 *  asphalt 2 m into the building (the friend, 4 Dec: "still corner in the road"). In the Google 3D tiles the kerb sweeps
 *  round the corner about 2 m off it: the link now goes north from the slip road junction, round the corner with its
 *  centreline 5 m away, and on along the tangent to the same avenue node (both junction nodes kept exactly). */
function ramirezFactoryCorner(r: RawWorld): void {
  const A: P = [101.6, 802.2], F: P = [114.3, 766.3], C: P = [105.4, 780.6], R = 5.0;
  const at = (rd: RawWorld['roads'][number], k: number, p: P) => Math.hypot(rd.p[k * 2] / 10 - p[0], rd.p[k * 2 + 1] / 10 - p[1]) < 1;
  const rd = r.roads.find((q) => q.d && q.p.length === 6 && ((at(q, 0, A) && at(q, 2, F)) || (at(q, 0, F) && at(q, 2, A))));
  if (!rd) return;
  const back = at(rd, 0, F);
  // where the line from F touches the circle round the corner, on its west side (angles: x east, z south)
  const T = Math.atan2(F[1] - C[1], F[0] - C[0]) - Math.acos(R / Math.hypot(F[0] - C[0], F[1] - C[1]));
  const t1 = ((T % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (t1 <= Math.PI) return;
  const mid: P[] = [[C[0] - R, C[1] + 6]];
  for (let k = 0; k <= 4; k++) { const a = Math.PI + ((t1 - Math.PI) * k) / 4; mid.push([C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)]); }
  const dm = mid.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]);
  const a0 = rd.p.slice(back ? 4 : 0, back ? 6 : 2), f0 = rd.p.slice(back ? 0 : 4, back ? 2 : 6);
  const fwd = [...a0, ...dm, ...f0];
  if (back) { const rev: number[] = []; for (let k = fwd.length - 2; k >= 0; k -= 2) rev.push(fwd[k], fwd[k + 1]); rd.p = rev; } else rd.p = fwd;
}

/** Move a stretch of a way sideways: insert vertices at the given distances along a segment, shifted by `d` m
 *  (+ = left of the way's direction), easing in and out over `ease` m so the kerb bends gently. */
function shiftStretch(rd: RawWorld['roads'][number], seg: number, from: number, to: number, d: number, ease = 6): void {
  const ax = rd.p[seg * 2] / 10, az = rd.p[seg * 2 + 1] / 10, bx = rd.p[seg * 2 + 2] / 10, bz = rd.p[seg * 2 + 3] / 10;
  const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, lx = tz, lz = -tx;
  const at = (t: number, k: number) => [Math.round((ax + tx * t + lx * d * k) * 10), Math.round((az + tz * t + lz * d * k) * 10)];
  const ins = [...at(Math.max(1, from - ease), 0), ...at(from, 1), ...at(to, 1), ...at(Math.min(L - 1, to + ease), 0)];
  rd.p.splice(seg * 2 + 2, 0, ...ins);
}

const findWay = (r: RawWorld, name: RegExp, a: P) => r.roads.find((rd) => rd.n >= 0 && name.test(r.names[rd.n]) && Array.from({ length: rd.p.length / 2 }, (_, i) => Math.hypot(rd.p[i * 2] / 10 - a[0], rd.p[i * 2 + 1] / 10 - a[1])).some((d) => d < 1.5));

/** Rua Dr. José Sequeira Colaço Fernandes past Pastelaria Nice (photos 2018-2026): one traffic lane plus a row of
 *  cars along the west kerb, no centre line; the east kerb 2.8 m off the Nice front, i.e. ~1.8 m west of the map's.
 *  Its last segment (from the Teófilo Braga junction (-327, 62.4) north-east) becomes its own way, single-lane, 7.5 m
 *  kerb to kerb, and shifts west over z 78-100. */
function colacoFernandesAtNice(r: RawWorld): void {
  const rd = findWay(r, /Cola[cç]o Fernandes/, [-327.0, 62.4]);
  if (!rd) return;
  const n = rd.p.length / 2, k = Array.from({ length: n }, (_, i) => i).find((i) => Math.hypot(rd.p[i * 2] / 10 + 327.0, rd.p[i * 2 + 1] / 10 - 62.4) < 1.5)!;
  if (k !== n - 1 || n < 2) return;                                  // expected: the junction is the way's last vertex
  const head = rd.p.slice(0, (n - 1) * 2), tail = rd.p.slice((n - 2) * 2);
  const seg = { ...rd, p: tail, w: 7.5, l: 1 };
  // the segment runs from (-310.5, 126.5) south-west to the junction: west is to the left of travel (+ offset)
  const L = Math.hypot((tail[2] - tail[0]) / 10, (tail[3] - tail[1]) / 10);
  const tAt = (z: number) => L * ((tail[1] / 10 - z) / ((tail[1] - tail[3]) / 10));
  shiftStretch(seg, 0, tAt(100), tAt(78), 1.8);
  r.roads.splice(r.roads.indexOf(rd), 1, ...(head.length >= 4 ? [{ ...rd, p: head }] : []), seg);
}

/** Rua Dr. Francisco Gomes beside Teófilo Braga 376977560 (photos): a 1.4 m calçada pavement with a kerb along the
 *  building's west front, where the map's asphalt ran up to the wall: shift the way ~1.3 m west over z 28-44. */
function franciscoGomesPavement(r: RawWorld): void {
  const rd = findWay(r, /Francisco Gomes|Fransico Gomes/, [-327.0, 62.4]);
  if (!rd || Math.hypot(rd.p[0] / 10 + 327.0, rd.p[1] / 10 - 62.4) > 1.5) return;   // first vertex = the junction
  const L = Math.hypot((rd.p[2] - rd.p[0]) / 10, (rd.p[3] - rd.p[1]) / 10);
  const tAt = (z: number) => L * ((rd.p[1] / 10 - z) / ((rd.p[1] - rd.p[3]) / 10));
  // the way runs from the junction toward -z (north): west is to the left of travel (+ offset)
  shiftStretch(rd, 0, tAt(44), tAt(28), 1.3, 5);
}

/** The asphalt car park in front of 1537677038's east face (photo: cars parked nose-in against the wall), where the
 *  map had calçada: an 8 m deep parking area along the face. */
function carParkAt1537677038(r: RawWorld): void {
  const A: P = [-313.2, 172.9], B: P = [-304.2, 158.9];
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (B[1] - A[1]) / L * -1, nz = (B[0] - A[0]) / L;   // east-pointing normal
  const o = 8, q = (p: P, k: number) => [Math.round((p[0] + nx * k) * 10), Math.round((p[1] + nz * k) * 10)];
  r.areas.push({ k: 'parking', p: [...q(A, 0.2), ...q(B, 0.2), ...q(B, o), ...q(A, o)], h: [] });
}

/** Split segment k (vertex k -> k+1) of a way off as its own way (same attributes; the rest stays as up to two ways). */
function splitSegment(r: RawWorld, rd: RawWorld['roads'][number], k: number): RawWorld['roads'][number] {
  const n = rd.p.length / 2, seg = { ...rd, p: rd.p.slice(k * 2, k * 2 + 4) };
  const parts = [...(k >= 1 ? [{ ...rd, p: rd.p.slice(0, k * 2 + 2) }] : []), seg, ...(k + 2 < n ? [{ ...rd, p: rd.p.slice(k * 2 + 2) }] : [])];
  r.roads.splice(r.roads.indexOf(rd), 1, ...parts);
  return seg;
}

/** Split a way's last segment off as its own way (same attributes), returning it. */
function splitLast(r: RawWorld, rd: RawWorld['roads'][number]): RawWorld['roads'][number] {
  const n = rd.p.length / 2;
  const last = { ...rd, p: rd.p.slice((n - 2) * 2) };
  r.roads.splice(r.roads.indexOf(rd), 1, ...(n > 2 ? [{ ...rd, p: rd.p.slice(0, (n - 1) * 2) }] : []), last);
  return last;
}

/** Rua Dr. Sousa Martins between Humberto Delgado and Combatentes (c1 builder, every photo): granite setts, no
 *  markings, and a ~1.2 m calçada pavement along the east fronts, where the map's 5.5 m ribbon ran into the walls
 *  (its centreline sat 2.7 m off them): the segment narrows to 5 m and moves 1 m west over z 120-166. */
function sousaMartinsSetts(r: RawWorld): void {
  const rd = r.roads.find((q) => q.d && q.n >= 0 && /Sousa Martins/.test(r.names[q.n]) && q.p.length >= 4
    && Math.hypot(q.p[q.p.length - 2] / 10 + 28.9, q.p[q.p.length - 1] / 10 - 113.7) < 2
    && Math.hypot(q.p[q.p.length - 4] / 10 + 13.5, q.p[q.p.length - 3] / 10 - 173.2) < 2);
  if (!rd) return;
  const seg = splitLast(r, rd);
  seg.s = 'sett'; seg.w = 5.0; seg.l = 1;
  const L = Math.hypot((seg.p[2] - seg.p[0]) / 10, (seg.p[3] - seg.p[1]) / 10);
  const tAt = (z: number) => L * ((seg.p[1] / 10 - z) / ((seg.p[1] - seg.p[3]) / 10));
  shiftStretch(seg, 0, tAt(166), tAt(120), 1.0, 4);         // runs north: west is to the left (+)
}

/** Rua dos Combatentes da Grande Guerra east of the Sousa Martins corner (c1 photo): granite setts, no markings, and
 *  black iron pilaretes along the north kerb. */
function combatentesSetts(r: RawWorld): void {
  // the way runs on west through the corner: find the segment (16.2, 165.5) -> (-13.5, 173.2) inside it
  const near = (q: number[], k: number, x: number, z: number) => Math.hypot(q[k * 2] / 10 - x, q[k * 2 + 1] / 10 - z) < 2;
  let rd: RawWorld['roads'][number] | undefined, k = -1;
  for (const q of r.roads) {
    if (!q.d || q.n < 0 || !/Combatentes/.test(r.names[q.n])) continue;
    for (let i = 0; i + 1 < q.p.length / 2; i++) if (near(q.p, i, 16.2, 165.5) && near(q.p, i + 1, -13.5, 173.2)) { rd = q; k = i; }
  }
  if (!rd) return;
  const seg = splitSegment(r, rd, k);
  seg.s = 'sett'; seg.l = 1;
  const a: P = [seg.p[0] / 10, seg.p[1] / 10], b: P = [seg.p[2] / 10, seg.p[3] / 10];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
  const nx = -tz, nz = tx, off = seg.w / 2 + 0.35;                 // runs west: north is to the right (-left)
  const at = (t: number): P => [a[0] + tx * t + nx * off, a[1] + tz * t + nz * off];
  IRON_BOLLARD_RUNS.push([at(2.5), at(L - 3.5)]);
}

/** Granite setts (and no markings) on the segments of a named street whose midpoints fall inside a box [lo, hi]
 *  (x, z): ways that run on past the box are split at their vertices (same width, so no kerb step). */
function settsWhere(r: RawWorld, name: RegExp, lo: P, hi: P): void {
  const inBox = (x: number, z: number) => x >= lo[0] && x <= hi[0] && z >= lo[1] && z <= hi[1];
  for (const rd of [...r.roads]) {
    if (!rd.d || rd.n < 0 || !name.test(r.names[rd.n])) continue;
    const n = rd.p.length / 2, inSeg: boolean[] = [];
    for (let i = 0; i + 1 < n; i++) inSeg.push(inBox((rd.p[i * 2] + rd.p[i * 2 + 2]) / 20, (rd.p[i * 2 + 1] + rd.p[i * 2 + 3]) / 20));
    if (!inSeg.some(Boolean)) continue;
    const parts: RawWorld['roads'] = [];
    let a = 0;
    for (let i = 1; i <= inSeg.length; i++) {
      if (i < inSeg.length && inSeg[i] === inSeg[a]) continue;
      const piece = { ...rd, p: rd.p.slice(a * 2, i * 2 + 2) };
      if (inSeg[a]) { piece.s = 'sett'; piece.l = 1; }
      parts.push(piece); a = i;
    }
    r.roads.splice(r.roads.indexOf(rd), 1, ...parts);
  }
}

/** Rua Dr. Manuel d'Arriaga along Casa Centenária's north wall (c2 photos): a ~1.3 m calçada pavement and kerb, where
 *  the ribbon ran up to the wall: the stretch between x 33 and 54 moves 1.3 m north. */
function arriagaPavement(r: RawWorld): void {
  const near = (q: number[], k: number, x: number, z: number) => Math.hypot(q[k * 2] / 10 - x, q[k * 2 + 1] / 10 - z) < 2.5;
  for (const q of r.roads) {
    if (!q.d || q.n < 0 || !/Arriaga/.test(r.names[q.n])) continue;
    for (let i = 0; i + 1 < q.p.length / 2; i++) {
      if (!near(q.p, i, 28.8, -161.7) || !near(q.p, i + 1, 56.4, -169.1)) continue;
      const L = Math.hypot((q.p[i * 2 + 2] - q.p[i * 2]) / 10, (q.p[i * 2 + 3] - q.p[i * 2 + 1]) / 10);
      const tAt = (x: number) => L * ((x - q.p[i * 2] / 10) / ((q.p[i * 2 + 2] - q.p[i * 2]) / 10));
      shiftStretch(q, i, tAt(33), tAt(53), 1.3, 3);           // runs east: north is to the left (+)
      return;
    }
  }
}

/** Pavements as wide as the photos show (Diogo, 4 Dec: "the sidewalk needs to be wider, like in real life"): most
 *  old-grid streets are ~7 m from wall to wall (LiDAR profile at Cândido dos Reis 113), but every street whose kerbs
 *  the LiDAR couldn't read kept the 6.5 m default ribbon, leaving ~0.3 m of pavement. For each town street, per
 *  segment: the distance from its centreline to the nearest wall on each side (map outlines, sampled every 3 m), and
 *  the road narrows so the closer side keeps PAVE m of pavement (never wider than it was, never under MIN). Ways are
 *  split only where the width changes by more than 0.4 m, at their vertices (the grid's junctions), so no kerb notches.
 */
function pavementsFromWalls(r: RawWorld): void {
  const PAVE = 1.35, MIN = 3.2, CORE = 760;
  const CLS = new Set(['residential', 'unclassified', 'living_street', 'tertiary']);
  // building edges in a 10 m grid
  const C = 10, grid = new Map<string, number[]>(), E: number[] = [];
  for (const b of r.buildings) {
    const p = b.p, n = p.length / 2;
    if (n < 3) continue;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, bx = p[j * 2] / 10, bz = p[j * 2 + 1] / 10;
      if (Math.hypot(ax, az) > CORE + 50) continue;
      const k = E.length; E.push(ax, az, bx, bz);
      for (let gx = Math.floor(Math.min(ax, bx) / C); gx <= Math.floor(Math.max(ax, bx) / C); gx++)
        for (let gz = Math.floor(Math.min(az, bz) / C); gz <= Math.floor(Math.max(az, bz) / C); gz++) {
          const key = gx + ',' + gz; let l = grid.get(key); if (!l) grid.set(key, (l = [])); l.push(k);
        }
    }
  }
  // distance along a ray (ox, oz) + t (dx, dz) to the first building edge, up to 12 m
  const ray = (ox: number, oz: number, dx: number, dz: number): number => {
    let best = 12;
    const seen = new Set<number>();
    for (let t = 0; t <= 12; t += C / 2) {
      const cx = ox + dx * t, cz = oz + dz * t;
      for (let gx = Math.floor(cx / C) - 1; gx <= Math.floor(cx / C) + 1; gx++)
        for (let gz = Math.floor(cz / C) - 1; gz <= Math.floor(cz / C) + 1; gz++)
          for (const k of grid.get(gx + ',' + gz) ?? []) {
            if (seen.has(k)) continue; seen.add(k);
            const ax = E[k], az = E[k + 1], ex = E[k + 2] - ax, ez = E[k + 3] - az;
            const den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
            const tt = ((ax - ox) * ez - (az - oz) * ex) / den, u = ((ax - ox) * dz - (az - oz) * dx) / den;
            if (tt > 0.05 && u >= 0 && u <= 1 && tt < best) best = tt;
          }
    }
    return best;
  };
  const out: RawWorld['roads'] = [];
  for (const rd of r.roads) {
    const name = rd.n >= 0 ? r.names[rd.n] : '';
    const n = rd.p.length / 2;
    if (!rd.d || !CLS.has(rd.c) || rd.ra || rd.br || /^Avenida/i.test(name) || n < 2) { out.push(rd); continue; }
    const want: number[] = [];
    for (let i = 0; i + 1 < n; i++) {
      const ax = rd.p[i * 2] / 10, az = rd.p[i * 2 + 1] / 10, bx = rd.p[i * 2 + 2] / 10, bz = rd.p[i * 2 + 3] / 10;
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 4 || Math.hypot((ax + bx) / 2, (az + bz) / 2) > CORE) { want.push(rd.w); continue; }
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx;
      const near: number[] = [];
      for (let s = 2; s < L - 2; s += 3) {
        const cx = ax + tx * s, cz = az + tz * s;
        const dl = ray(cx, cz, nx, nz), dr = ray(cx, cz, -nx, -nz);
        const m = Math.min(dl, dr);
        if (m < 12) near.push(m);
      }
      if (near.length < 2) { want.push(rd.w); continue; }
      near.sort((p, q) => p - q);
      const m = near[Math.floor(near.length * 0.3)];          // a low quantile: the tight stretches decide
      want.push(Math.min(rd.w, Math.max(MIN, 2 * (m - PAVE))));
    }
    // runs of equal width (within 0.4 m), each as its own way
    let a = 0;
    for (let i = 1; i <= want.length; i++) {
      if (i < want.length && Math.abs(want[i] - want[a]) <= 0.4) continue;
      const w = Math.round(Math.min(...want.slice(a, i)) * 10) / 10;
      out.push({ ...rd, p: rd.p.slice(a * 2, i * 2 + 2), w });
      a = i;
    }
  }
  r.roads.splice(0, r.roads.length, ...out);
}
