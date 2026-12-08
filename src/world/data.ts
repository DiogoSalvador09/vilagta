// Loads public/world/world.json (baked by tools/bake.mjs) and decodes decimetre ints into metres.
// Axes: x = east, z = south. Origin = Praça Marquês de Pombal.
import { insideLusitano } from './landmarks/lusitano';
import { GALP_BUILDINGS, insideGalpSite } from './landmarks/galp';
import { insideComplexo } from './landmarks/complexo';
import { RIVERFRONT_BUILDINGS } from './landmarks/riverfront';
import { MERCADO_BUILDINGS } from './landmarks/mercado';
import { MERCADO_MUN_BUILDINGS } from './landmarks/mercadoMunicipal';
import { PESCADORES_BUILDINGS } from './landmarks/pescadores';
import { TASQUINHA_BUILDINGS } from './landmarks/tasquinha';
import { CIVIC_BUILDINGS, CIVIC_DROPPED_EXTRAS } from './landmarks/civic';
import { PRACA_BUILDINGS } from './landmarks/praca';
import { REINALDO_BUILDINGS, reinaldoAcross, reinaldoRoad } from './landmarks/reinaldo';
import { PHOTO_FRONT_BUILDINGS, PHOTO_DROPPED_EXTRAS } from './landmarks/photoFronts';
import { LIDAR_DROPPED_EXTRAS, SEEN_GONE } from './checkedGone';
import { MIRAMIRA_BUILDINGS } from './landmarks/miramira';
import { MONTEPIO_BUILDINGS } from './landmarks/montepio';
import { BLOCO_D_BUILDINGS } from './landmarks/blocoD';
import { REF_BUILDINGS, REF_DROPPED_EXTRAS } from './landmarks/ref';
import { ESPLANADA_DROPPED, avenidaFront } from './landmarks/esplanadasFacades';
import { applyAlign } from './align';

/** SULDRIVE's corner block and the next block west (OSM ways; hand-built in world/suldrive.ts). */
const SULDRIVE_BUILDINGS = [1537677045, 1537677046];

/** Sand car parks OSM doesn't map. The empty block between Rua Reinaldo, Rua Dr. Alberto Pereira and Av. da
 *  República, where Ricardo parks (drive video IMG_8671, 8:00-8:56): bare earth and sparse dry grass, cars round
 *  its edges and in rows across the middle. */
const EXTRA_LOTS: { kind: string; pts: Float32Array<ArrayBuffer>; holes: Float32Array<ArrayBuffer>[]; unpaved?: boolean }[] = [
  { kind: 'parking', unpaved: true, holes: [], pts: Float32Array.from([195.9, 544.6, 246.5, 531.0, 249.7, 542.8, 261.9, 585.4, 209.7, 599.1]) },
];

/** Land the OSM water polygons wrongly cover: the salinas outline runs right up to the Rotunda Norte, where Ricardo's
 *  drive video (IMG_8671, 1:50-2:20) shows fields, scrub and billboards on both sides of the N122. Painted back to land
 *  over the water mask (ground height and ground colour); [x, z] metres. */
export const WATER_CUTS: [number, number][][] = [
  [[-1140, -468], [-1090, -474], [-1040, -466], [-990, -472], [-930, -465], [-870, -470], [-860, -290], [-1150, -290]],
];

export interface Road {
  name: string | null;
  cls: string;
  width: number;
  lanes: number;
  oneway: number;
  drivable: boolean;
  roundabout: boolean;
  bridge: boolean;
  surface: string | null;
  pts: Float32Array; // x,z pairs in metres
  /** A bridge's deck height (world/norte.ts): the ribbon lies on it instead of the ground. */
  deck?: (x: number, z: number) => number;
  /** A road's bed out north (world/roadbed.ts), null where it has none: the ribbon lies no lower than it. */
  bed?: (x: number, z: number) => number | null;
  /** A motorway carriageway (world/motorway.ts): its cross-section at (x, z), metres across its points' line
   *  (+ = right of their direction): [ribbon's left edge, lanes' left edge, lanes' right edge, ribbon's right edge,
   *  lanes there (fractional where one tapers in or out)]. Drawn with edge lines along the lanes and dashed lines
   *  between them; shoulders beyond. */
  motorway?: (x: number, z: number) => [number, number, number, number, number];
  /** Roadblocks across it (the north: tools/norte-corridor.mjs, world/norte.ts), metres along its points. */
  blocks?: number[];
}

export interface Building {
  id: number;
  type: string;
  levels: number;
  height: number;
  minHeight: number;
  roofShape: string | null;
  colour: string | null;
  roofColour: string | null;
  name: string | null;
  pts: Float32Array; // outer ring, counter-clockwise in x/z (positive shoelace), not closed
  /** Buildings OSM doesn't have (extra-buildings.json): roof from the aerial photo, [wall, ridge] heights. */
  roof?: { c: string; k: 'tile' | 'flat' | 'metal'; t: number; u: number };
  heights?: [number, number];
  /** Drawn by a hand-made landmark instead of the generic extrusion (still on the map, masks and occlusion). */
  landmark?: boolean;
  /** Walls drawn by their own module (set at load, e.g. src/world/suldrive.ts): buildings.ts draws only the roof. */
  shell?: boolean;
}

/** OSM ways a landmark module draws itself: the Estádio Municipal's main stand and curved south stand
 *  (with the Centro Médico in its west end), see src/world/landmarks/stadium.ts. */
const LANDMARK_BUILDINGS = new Set([292210648, 686641189, 473305055]);
/** Igreja Matriz (src/world/landmarks/church.ts). */
LANDMARK_BUILDINGS.add(285873597);
/** Grande Hotel Guadiana with the Santander corner, and the pieces mapped along its front (landmarks/hotel.ts). */
for (const id of [286064032, 286064038, 286064039, 286064040, 286064041, 287027066, 287027069]) LANDMARK_BUILDINGS.add(id);
for (const id of GALP_BUILDINGS) LANDMARK_BUILDINGS.add(id);   // Galp canopy + Burger Ranch (landmarks/galp.ts)
for (const id of RIVERFRONT_BUILDINGS) LANDMARK_BUILDINGS.add(id); // riverfront one-offs (landmarks/riverfront.ts)
for (const id of MERCADO_BUILDINGS) LANDMARK_BUILDINGS.add(id);   // the old market, Centro Cultural António Aleixo (landmarks/mercado.ts)
for (const id of MERCADO_MUN_BUILDINGS) LANDMARK_BUILDINGS.add(id);   // the municipal market hall (landmarks/mercadoMunicipal.ts)
for (const id of PESCADORES_BUILDINGS) LANDMARK_BUILDINGS.add(id);   // Associação de Pescadores (landmarks/pescadores.ts)
for (const id of TASQUINHA_BUILDINGS) LANDMARK_BUILDINGS.add(id);   // Tasquinha da Muralha (landmarks/tasquinha.ts)
for (const id of CIVIC_BUILDINGS) LANDMARK_BUILDINGS.add(id);  // station, Tribunal, Bombeiros, Hotel Apolo... (landmarks/civic*.ts)
for (const id of PRACA_BUILDINGS) LANDMARK_BUILDINGS.add(id);
for (const id of MIRAMIRA_BUILDINGS) LANDMARK_BUILDINGS.add(id);  // the MIRAMIRA corner, Av. da República x Teófilo Braga (landmarks/miramira.ts)  // Câmara + the praça's four sides (landmarks/praca.ts)
for (const id of REF_BUILDINGS) LANDMARK_BUILDINGS.add(id);  // buildings rebuilt one by one from Diogo's photos (landmarks/refBuilds.ts)
for (const id of REINALDO_BUILDINGS) LANDMARK_BUILDINGS.add(id);
for (const id of BLOCO_D_BUILDINGS) LANDMARK_BUILDINGS.add(id);  // Bairro da Caixa de Previdência, Bloco D, walkable (landmarks/blocoD.ts)
for (const id of MONTEPIO_BUILDINGS) LANDMARK_BUILDINGS.add(id);  // Banco Montepio, Duarte Pacheco x São Gonçalo (landmarks/montepio.ts)  // Rua Reinaldo Manuel dos Santos 15 + 17 (landmarks/reinaldo.ts)

/** The 818 Centro Náutico's hangar, restaurant and cabins: src/world/landmarks/nautico.ts. */
for (const id of [678375760, 1348052533, 1348052534, 1348052535, 1348052536, 1348052537, 1348052538, 1348052539, 1348052540,
  1348052541, 1348052542, 1348052543, 1348052545, 1348052546]) LANDMARK_BUILDINGS.add(id);
/** The Complexo Desportivo's Pavilhão João Ilídio Setúbal and the tennis clubhouse: src/world/landmarks/complexo.ts. */
LANDMARK_BUILDINGS.add(473361657);
LANDMARK_BUILDINGS.add(1348052524);

export interface Area {
  kind: string;
  pts: Float32Array;
  holes: Float32Array[];
  /** A car park of bare earth / sand, not asphalt (unpaved-parking.json, checked on real imagery). */
  unpaved?: boolean;
}

export interface Poi { name: string; kind: string; x: number; z: number; height?: number }
export interface Shop { name: string | null; kind: string; x: number; z: number }
export interface Prop { kind: string; x: number; z: number }

export interface Box { minx: number; minz: number; maxx: number; maxz: number }

export interface World {
  origin: { lat: number; lon: number };
  attribution: string;
  play: Box;
  wide: Box;
  roads: Road[];
  buildings: Building[];
  areas: Area[];
  pois: Poi[];
  shops: Shop[];
  props: Prop[];
}

export interface RawWorld {
  origin: { lat: number; lon: number };
  attribution: string;
  play: number[];
  wide: number[];
  names: string[];
  roads: { n: number; c: string; w: number; l: number; o: number; d: number; ra: number; br: number; s: string | null; p: number[]; bk?: number[] }[];
  buildings: { id: number; t: string; lv: number; h: number; mh: number; rs: string | null; c: string | null; rc: string | null; n: number; p: number[] }[];
  areas: { k: string; p: number[]; h: number[][] }[];
  pois: { name: string; k: string; x: number; z: number; h?: number }[];
  shops: { name: string | null; k: string; x: number; z: number }[];
  props: [string, number, number][];
}

const dm = (a: number[]) => {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] / 10;
  return out;
};
const box = (b: number[]): Box => ({ minx: b[0], minz: b[1], maxx: b[2], maxz: b[3] });

export async function loadWorld(onProgress?: (f: number) => void): Promise<World> {
  const [res, extraRes, shopsRes, ghostsRes, unpavedRes, lidarRes] = await Promise.all([
    fetch('/world/world.json'),
    fetch('/world/extra-buildings.json').catch(() => null),
    fetch('/world/shop-signs.json').catch(() => null),
    fetch('/world/ghosts.json').catch(() => null),
    fetch('/world/unpaved-parking.json').catch(() => null),
    fetch('/world/lidar-buildings.json').catch(() => null),
  ]);
  if (!res.ok) throw new Error(`world.json: ${res.status}`);
  onProgress?.(0.5);
  const [r, extraJson0, shopsJson, ghostsJson, unpavedJson, lidarJson] = await Promise.all([
    res.json() as Promise<RawWorld>,
    extraRes?.ok ? extraRes.json().catch(() => null) : Promise.resolve(null),
    shopsRes?.ok ? shopsRes.json().catch(() => null) : Promise.resolve(null),
    ghostsRes?.ok ? ghostsRes.json().catch(() => null) : Promise.resolve(null),
    unpavedRes?.ok ? unpavedRes.json().catch(() => null) : Promise.resolve(null),
    lidarRes?.ok ? lidarRes.json().catch(() => null) : Promise.resolve(null),
  ]);
  // + the buildings no layer had, measured from the LiDAR (tools/bake-lidar-buildings.mjs, same format)
  const extraJson = extraJson0 || lidarJson ? { buildings: [...((extraJson0 as { buildings?: unknown[] } | null)?.buildings ?? []), ...((lidarJson as { buildings?: unknown[] } | null)?.buildings ?? [])] } : null;
  // OSM registered to the 2024 LiDAR: buildings slid onto the survey, roads onto their measured kerbs (src/world/align.ts)
  // (SULDRIVE's two blocks stay too: world/suldrive.ts builds them against their OSM corners)
  await applyAlign(r, (id, p) => LANDMARK_BUILDINGS.has(id) || REINALDO_BUILDINGS.includes(id) || id === 264634672 || SULDRIVE_BUILDINGS.includes(id) || avenidaFront(id, p) !== p);
  const name = (i: number) => (i >= 0 ? r.names[i] : null);
  // Buildings OpenStreetMap doesn't have yet (tools/bake-extra-buildings.mjs). Optional.
  let extra: Building[] = [];
  if (extraJson) {
    const x = extraJson as { buildings: { id: number; t: string; h: number; rr: number; r: Building['roof'] | null; p: number[] }[] };
    extra = x.buildings.map((b) => ({
      id: b.id, type: b.t, levels: Math.max(1, Math.round(b.h / 3)), height: b.h, minHeight: 0, roofShape: null,
      colour: null, roofColour: null, name: null, pts: dm(b.p), roof: b.r ?? undefined, heights: [b.h, b.h + b.rr] as [number, number],
    }));
    extra = extra.flatMap((b) => reinaldoAcross(b));   // the sheds behind the enlarged Rua Reinaldo 15
    // drop machine-detected footprints lying mostly inside a hand-built landmark's walls (or on the courts)
    const owned = (x: number, z: number) => insideLusitano(x, z) || insideGalpSite(x, z) || insideComplexo(x, z);
    extra = extra.filter((b) => { let k = 0; const n = b.pts.length / 2; for (let i = 0; i < n; i++) if (owned(b.pts[i * 2], b.pts[i * 2 + 1])) k++; return k < n / 3 && !CIVIC_DROPPED_EXTRAS.includes(b.id) && !PHOTO_DROPPED_EXTRAS.includes(b.id) && !REF_DROPPED_EXTRAS.includes(b.id) && !LIDAR_DROPPED_EXTRAS.includes(b.id); });
    // and footprints on a roundabout's island (spatial grid instead of O(N*M))
    const ringGrid = new Map<number, number[]>();
    const rkey = (cx: number, cz: number) => (cx + 32768) * 65536 + (cz + 32768);
    for (const rd of r.roads) if (rd.ra) for (let i = 0; i + 3 < rd.p.length; i += 2) {
      const ax = rd.p[i] / 10, az = rd.p[i + 1] / 10, bx = rd.p[i + 2] / 10, bz = rd.p[i + 3] / 10, L = Math.hypot(bx - ax, bz - az);
      for (let s = 0; s <= L; s += 1) {
        const px = ax + ((bx - ax) * s) / (L || 1), pz = az + ((bz - az) * s) / (L || 1);
        const k = rkey(Math.floor(px / 40), Math.floor(pz / 40));
        let arr = ringGrid.get(k); if (!arr) ringGrid.set(k, (arr = []));
        arr.push(px, pz);
      }
    }
    extra = extra.filter((b) => {
      const n = b.pts.length / 2; let cx = 0, cz = 0;
      for (let i = 0; i < n; i++) { cx += b.pts[i * 2]; cz += b.pts[i * 2 + 1]; }
      cx /= n; cz /= n;
      const gx = Math.floor(cx / 40), gz = Math.floor(cz / 40);
      const sides = new Set<number>();
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const pts = ringGrid.get(rkey(gx + ox, gz + oz));
        if (!pts) continue;
        for (let i = 0; i < pts.length; i += 2) {
          const dx = pts[i] - cx, dz = pts[i + 1] - cz, d2 = dx * dx + dz * dz;
          if (d2 > 1 && d2 < 1225) sides.add(Math.floor((Math.atan2(dz, dx) + Math.PI) / (Math.PI / 18)));
        }
      }
      return sides.size < 30;
    });
  }
  const extraShops: RawWorld['shops'] = (shopsJson as { extraShops?: RawWorld['shops'] } | null)?.extraShops ?? [];
  const ghosts = new Set<number>((ghostsJson as number[] | null) ?? []);
  const unpaved = new Set<string>();
  if (unpavedJson) for (const l of ((unpavedJson as { lots: { key: number[] }[] }).lots ?? [])) unpaved.add(l.key.join(','));
  return {
    origin: r.origin,
    attribution: r.attribution,
    play: box(r.play),
    wide: box(r.wide),
    roads: r.roads.map((x) => ({
      name: name(x.n), cls: x.c, width: x.w, lanes: x.l, oneway: x.o, drivable: x.d === 1,
      roundabout: x.ra === 1, bridge: x.br === 1, surface: x.s, pts: dm(x.p),
    })).map(reinaldoRoad),
    // (the riverfront Av. da República fronts on their real wall line: landmarks/esplanadasFacades.ts)
    buildings: (r.buildings.filter((b) => !ghosts.has(b.id) && !ESPLANADA_DROPPED.includes(b.id) && !SEEN_GONE.includes(b.id)).flatMap((b) => reinaldoAcross<Building>({
      id: b.id, type: b.t, levels: b.lv, height: b.h, minHeight: b.mh, roofShape: b.rs,
      colour: b.c, roofColour: b.rc, name: name(b.n), pts: avenidaFront(b.id, dm(b.p)),
      ...(LANDMARK_BUILDINGS.has(b.id) ? { landmark: true } : {}),
      ...(PHOTO_FRONT_BUILDINGS.has(b.id) ? { shell: true } : {}),   // walls from Diogo's photos (landmarks/photoFronts.ts), roof generic
    }))).concat(extra),
    areas: r.areas.map((a) => ({ kind: a.k, pts: dm(a.p), holes: a.h.map(dm), ...(a.k === 'parking' && unpaved.has(a.p.slice(0, 4).join(',')) ? { unpaved: true } : {}) })).concat(EXTRA_LOTS),
    pois: r.pois.map((p) => ({ name: p.name, kind: p.k, x: p.x / 10, z: p.z / 10, height: p.h })),
    shops: r.shops.concat(extraShops).map((s) => ({ name: s.name, kind: s.k, x: s.x / 10, z: s.z / 10 })),
    props: r.props.map(([kind, x, z]) => ({ kind, x: x / 10, z: z / 10 })),
  };
}

/** Deterministic 0..1 hash of an integer (stable per building id etc). */
export function hash01(n: number): number {
  let h = n | 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
