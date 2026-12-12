// Buildings: real OSM footprints, real roof colour and kind from the 2023 aerial photo (roofs.json),
// optional LiDAR heights (heights.json), facades laid out per straight street front ("run"), party walls
// left blank, Algarve houses (whitewash + painted barra) and Pombaline blocks (stone surrounds with
// "ears", string courses, plinth, cornice), windows with an interior-mapped room behind the glass,
// terracotta roofs with overhanging eaves, flat terraces with parapets.
import * as THREE from 'three';
import { foodSignColours, NAME_BOARDS } from './landmarks/food';
import { hash01, type Building, type World } from './data';
import type { Terrain } from './ground';
import { nightUniforms, LAMP_GLSL, bindNight } from './lighting';
import { ReliefBuilder, type FacadeRelief } from './facadeRelief';
import { storeyGrid, bayGrid, hasBalcony, isShop, isParapet, isBlockStyle, BALC_AUTO, LAYOUT_GLSL, NO_SPEC, BALC_EXPLICIT, BALC_PARAPET, GROUND_SHOP, GROUND_HOUSE, GROUND_ARCADE, type WallSpec } from './facadeLayout';
import { ArcadeBuilder, ARCADE_BUILDINGS, isArcadeFront } from './landmarks/arcade';
import { facadeTex, loadFacadeTextures, FACADE_TEX_GLSL, INTERIOR_LAYER0 } from './facadeTextures';
import { interiorTile, buildShopMap } from './shopGlass';
const t0col = new THREE.Color();
const WHITE_C = new THREE.Color('#f2f0ea');

export const facadeUniforms = { uNight: nightUniforms.uNight };

const PARAPET = 0.6;
/** Rows of gabled sheds the OSM footprint draws as one box: way id -> number of sheds. 665223630 = the port
 *  warehouses on the commercial quay: 5 gabled sheds, ridges E-W, gable ends to the quay, counted on the DGT 2023
 *  ortho (ogcapi.dgterritorio.gov.pt ortos-rgb, x 87..114, z -469..-426); museum findings_river photos 491/542. */
const GABLE_ROWS: Record<number, number> = { 665223630: 5 };
const EAVE = 0.28; // overhang, metres
const PITCH = Math.tan((26 * Math.PI) / 180);

const WALLS: [string, number][] = [
  ['#f3efe6', 46], ['#ece5d5', 14], ['#efdaa4', 12], ['#e2bb72', 6], ['#ecc8b6', 5], ['#d5e0e4', 3], ['#d6d1c6', 6], ['#d9a483', 4], ['#c9d8c4', 2],
];
// Barra / corner / surround paint on whitewashed houses. VRSA's streets (Mapillary photos) are mostly a mid
// grey, some stone beige; ochre and blue exist but are the exception.
const TRIMS_FOR_WHITE = ['#8f9396', '#8f9396', '#8f9396', '#868b8f', '#9b9a95', '#a39d90', '#8f9396', '#c99a3a', '#3a6aa0', '#9a958a'];
const POMBALINE_WALL = ['#f0e6cc', '#ecdcb3', '#f3ebd8', '#e8d29f', '#f1e2c6', '#e9d6c0'];

// Facade styles (fac.w). Roof styles start at 10.
const S = { House: 0, Block: 1, Modern: 2, Industrial: 3, Canopy: 4, Pombaline: 5, Party: 6, RoofFlat: 10, RoofMetal: 12, RoofTile: 20, RoofCap: 21, Soffit: 22 } as const;

export interface RoofInfo { c: string; k: 'tile' | 'flat' | 'metal'; t: number; u: number }

interface Built { meshes: THREE.Mesh[]; colliderVerts: Float32Array; colliderIdx: Uint32Array; material: THREE.MeshStandardMaterial; relief: FacadeRelief }

async function json<T>(url: string): Promise<T | null> {
  try { const r = await fetch(url); return r.ok ? ((await r.json()) as T) : null; } catch { return null; }
}

/** `opts` (a second world, world/norte.ts): `minGround`, the lowest ground a footprint stands on (the town's -0.5
 *  keeps quay houses out of the river; the marsh up north is lower); `secondary`, leaves refShells' context alone. */
export async function buildBuildings(world: World, terrain: Terrain, opts: { minGround?: number; secondary?: boolean } = {}): Promise<Built> {
  const scans = loadFacadeTextures();   // the photo-scanned wall materials, in parallel with the data
  const [roofs, heights] = await Promise.all([
    json<Record<string, RoofInfo>>('/world/roofs.json'),
    json<Record<string, [number, number]>>('/world/heights.json'),
  ]);
  // Real wall colours from Mapillary street photos (only confident ones; blue-ish hues are often sky leaking in).
  const facades = await json<Record<string, { c: string; conf: number; trim?: string }>>('/world/facades.json');
  // What each reviewed building really looks like, read off the street photos (tools/facade-review.mjs).
  const specs = await json<Record<string, FacadeSpec>>('/world/facade-specs.json');
  // Every establishment of the town (Diogo's OSM-derived place list) on its shopfront: building, edge, position.
  const shopSigns = await json<{ signs: ShopSign[] }>('/world/shop-signs.json');
  const signsByBuilding = new Map<number, ShopSign[]>();
  for (const sg of shopSigns?.signs ?? []) { if (NO_FASCIA.has(sg.kind)) continue; let l = signsByBuilding.get(sg.id); if (!l) signsByBuilding.set(sg.id, (l = [])); l.push(sg); }
  const shopBuildings = assignShops(world);
  void buildShopMap(world, terrain);   // shop interiors behind the rebuilt and civic buildings' glass (shopGlass.ts)
  // Shop interiors behind the glass: atlas tiles per kind (tools/bake-shop-interiors.mjs, open-licence photos).
  const interiors = await json<{ tiles: Record<string, number[]> }>('/assets/textures/facade/interiors.json');
  const shopTileOf = (kind: string | undefined, h: number) => interiorTile(interiors?.tiles, kind, h);
  const index = new FootprintIndex(world.buildings);
  const material = facadeMaterial();
  const relief = new ReliefBuilder();
  const arcade = new ArcadeBuilder();
  const TILE = 400;
  const tiles = new Map<string, Acc>();
  const colV: number[] = [];
  const colI: number[] = [];
  const col = new THREE.Color(), trim = new THREE.Color(), roofCol = new THREE.Color();

  for (const b of world.buildings) {
    const n = b.pts.length / 2;
    if (n < 3 || b.landmark) continue;   // landmarks draw (and collide) themselves
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += b.pts[i * 2]; cz += b.pts[i * 2 + 1]; }
    cx /= n; cz /= n;
    if (cx < world.wide.minx || cx > world.wide.maxx || cz < world.wide.minz || cz > world.wide.maxz) continue;
    const key = `${Math.floor(cx / TILE)},${Math.floor(cz / TILE)}`;
    let acc = tiles.get(key);
    if (!acc) tiles.set(key, (acc = new Acc()));

    // on a 1/65536 grid: the facade shader rounds the interpolated seed back onto the same grid (buildings.ts shader top)
    const seed = Math.round(hash01(b.id) * 65536) / 65536;
    const shop = shopBuildings.has(b.id);
    const lidar = heights?.[b.id] ?? b.heights;
    const height = lidar && lidar[0] > 2 ? lidar[0] : b.height;
    const gRow = GABLE_ROWS[b.id] && n === 4 ? GABLE_ROWS[b.id] : 0;
    // a photo spec can name the building's type (the Pombaline grid has many 1960s-80s blocks rebuilt in it)
    const ps = specs?.[b.id], psStyle = ps && (ps.conf ?? 0) >= 0.5 && ps.style ? SPEC_STYLE[ps.style] : undefined;
    const style = gRow ? S.Industrial : psStyle ?? styleOf(b, cx, cz, height);
    pickColours(b, style, seed, col, trim);
    const fc = facades?.[b.id];
    if (fc && fc.conf >= 0.5) {
      const real = new THREE.Color(fc.c);
      const hsl = real.getHSL({ h: 0, s: 0, l: 0 });
      if (!(hsl.h > 0.45 && hsl.h < 0.7 && hsl.s > 0.15)) col.copy(real);
      if (fc.trim) trim.set(fc.trim);
    }

    // Roof: from the aerial photo when we have it.
    const spec = specs?.[b.id];
    const sure = (spec?.conf ?? 0) >= 0.5;
    if (spec && sure) { if (spec.wall_colour) col.set(spec.wall_colour); if (spec.trim_colour) trim.set(spec.trim_colour); }
    const r = roofs?.[b.id] ?? b.roof;
    let roofKind: RoofInfo['k'] = r ? r.k : style === S.House && seed < 0.6 ? 'tile' : 'flat';
    if (spec && (spec.conf ?? 0) >= 0.6 && (spec.roof === 'tile' || spec.roof === 'flat') && roofKind !== 'metal') roofKind = spec.roof;
    if (style === S.Industrial && roofKind === 'tile' && (r?.t ?? 0) < 0.6) roofKind = 'metal';
    if (r) setRoofColour(roofCol, r.c, roofKind);
    else roofCol.set(roofKind === 'tile' ? '#b4643f' : roofKind === 'metal' ? '#9ea4a6' : '#d8d2c6');
    const uneven = r?.u ?? 0.4;

    let ground = Infinity;
    for (let i = 0; i < n; i++) ground = Math.min(ground, terrain.heightAt(b.pts[i * 2], b.pts[i * 2 + 1]));
    const minGround = opts.minGround ?? -0.5;
    if (ground < minGround) ground = Math.max(ground, minGround);
    // LiDAR (eaves / terrace height and ridge) when measured; OSM floor counts otherwise.
    const ridgeRise = lidar ? lidar[1] - lidar[0] : NaN;
    const y0 = ground - 0.4 + b.minHeight;
    const roofY = ground + height;
    const tile = roofKind === 'tile' && style !== S.Canopy;
    const wallTop = style === S.Canopy || gRow ? roofY : tile ? roofY : roofY + PARAPET;
    // a row of gabled sheds: the two long walls (gable ends) are drawn by gableRow, one door per shed
    const gLong = gRow ? (Math.hypot(b.pts[2] - b.pts[0], b.pts[3] - b.pts[1]) >= Math.hypot(b.pts[4] - b.pts[2], b.pts[5] - b.pts[3]) ? 0 : 1) : -1;

    let a2 = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += b.pts[i * 2] * b.pts[j * 2 + 1] - b.pts[j * 2] * b.pts[i * 2 + 1]; }
    const sgn = a2 > 0 ? 1 : -1;
    const runs = computeRuns(b.pts);
    // the place list's signs on this building; the photo-read name only shows (and stands in for the list's sign of
    // the same name) when it has a wall, and not where the list's sign was checked by hand (shop-sign-fixes)
    const bSigns = signsByBuilding.get(b.id) ?? [];
    const photoSign = !!(spec?.sign?.text && sure && spec.edges?.length && !bSigns.some((s) => s.fix));
    // 1950s-80s blocks: solid-parapet balconies on every upper floor (up to the 5th) of most of them, on all bays or a
    // per-building pattern of bays (balcBay); modern blocks have them on all bays. Some blocks have none.
    let autoBalc = BALC_EXPLICIT;
    if (isBlockStyle(style)) {
      const nUp = storeyGrid(height, false, shop, spec && sure ? spec.floors ?? 0 : 0).nUp;
      if (style === S.Modern || hash01(b.id * 13 + 5) < 0.72) { autoBalc |= BALC_PARAPET | BALC_AUTO; for (let f = 1; f <= Math.min(nUp, 5); f++) autoBalc |= 1 << f; }
    }

    const arcaded = ARCADE_BUILDINGS.has(b.id);
    const party: boolean[] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ax = b.pts[i * 2], az = b.pts[i * 2 + 1], bx = b.pts[j * 2], bz = b.pts[j * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      party.push(len >= 0.05 && style !== S.Canopy && index.isParty(b.id, ax, az, bx, bz, (bz - az) / len * sgn, -(bx - ax) / len * sgn));
    }
    // Real relief (surrounds, sills, cornices, plinths) on the street walls of the playable town.
    const relieved = cx > world.play.minx && cx < world.play.maxx && cz > world.play.minz && cz < world.play.maxz && b.minHeight < 0.5;
    acc.az = spec && sure && spec.notes ? azulejoKind(spec.notes) : 0;
    for (let i = 0; i < n; i++) {
      if (b.shell) break;   // walls, relief and dormers come from the building's own module; the roof stays
      const j = (i + 1) % n;
      const ax = b.pts[i * 2], az = b.pts[i * 2 + 1], bx = b.pts[j * 2], bz = b.pts[j * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05 || (gRow && (i === gLong || i === gLong + 2))) continue;
      const tx = (bx - ax) / len, tz = (bz - az) / len;
      const nx = tz * sgn, nz = -tx * sgn;
      const st = style === S.Canopy ? S.Canopy : party[i] ? S.Party : style;
      const ya = style === S.Canopy ? roofY - 0.6 : y0;
      const main = !!(spec && sure && spec.edges?.includes(i));
      let ws = wallSpec(spec && sure ? spec : null, main);
      if (isBlockStyle(st) && !(ws[2] & BALC_EXPLICIT)) ws = [ws[0], ws[1], autoBalc, ws[3]];
      if (arcaded && !party[i] && isArcadeFront(nx, nz) && len >= 1.5) {
        ws = [ws[0], ws[1], ws[2], GROUND_ARCADE];
        arcade.wall(ax, az, bx, bz, nx, nz, ground, storeyGrid(height, st === S.Pombaline, true, ws[1]).gH);
      }
      acc.shopCode = shop ? shopCode(bSigns, i, runs.u0[i], len, hash01(b.id * 7 + i), shopTileOf) : 0;
      acc.wall(ax, az, bx, bz, ya, wallTop, ground, nx, nz, tx, tz, runs.u0[i], runs.len[i], height, seed, st, col, trim, shop, tile, colV, colI, ws);
      acc.shopCode = 0;
      if (relieved) relief.wall(ax, az, bx, bz, ground, nx, nz, tx, tz, runs.u0[i], runs.len[i], height, seed, st, trim, shop, tile, !party[(i + n - 1) % n], !party[j], ws);
      // establishments on this wall (from the place list): a fascia each, centred where the shop is along the wall;
      // a name the photos already gave this building isn't repeated
      for (const sg of NAME_BOARDS ? bSigns : []) {
        if (sg.edge !== i || len < 2.5 || (!sg.fix && photoSign && norm(spec!.sign!.text).includes(norm(sg.text).slice(0, 6)))) continue;
        const [bg, fg] = sg.bg && sg.fg ? [sg.bg, sg.fg] : foodSignColours(sg.kind, sg.text) ?? signColours(sg.kind);
        const text = sg.label ?? sg.text;
        const w = sg.w ?? Math.min(len - 0.3, Math.max(1.8, text.length * 0.27), 5.5);
        const tt = THREE.MathUtils.clamp(sg.t * len, w / 2 + 0.1, len - w / 2 - 0.1) / len;
        const yS = ground + (sg.y ?? Math.min(3.15, height - 0.6));
        signQueue.push({ x: ax + (bx - ax) * tt + nx * 0.09, y: yS, z: az + (bz - az) * tt + nz * 0.09, ry: Math.atan2(nx, nz), w, h: sg.h ?? THREE.MathUtils.clamp(w / 7.3, 0.32, 0.6), text, bg, fg });
      }
      // shop / bank / cafÃ© name read off the photos: a lettered fascia over the ground floor of the main wall
      if (NAME_BOARDS && photoSign && main && spec.sign && !signed.has(b.id) && len > 2.5 && st !== S.Party) {
        signed.add(b.id);
        const w = Math.min(len * 0.72, Math.max(2.2, spec.sign.text.length * 0.32));
        const yS = ground + Math.min(3.15, height - 0.6);
        const mx = (ax + bx) / 2 + nx * 0.09, mz = (az + bz) / 2 + nz * 0.09;
        signQueue.push({ x: mx, y: yS, z: mz, ry: Math.atan2(nx, nz), w, h: THREE.MathUtils.clamp(w / 7.3, 0.35, 0.7), text: spec.sign.text, bg: spec.sign.bg ?? '#1f2328', fg: spec.sign.fg ?? '#ffffff' });
      }
      const want = spec && sure ? (main ? spec.dormers ?? -1 : 0) : -1;
      if (st === S.Pombaline && tile && height >= 5.5 && want !== 0) placeDormers(ax, az, bx, bz, nx, nz, runs.u0[i], runs.len[i], roofY, seed, tileRoofPitch(b.pts, ridgeRise), b.pts, col, roofCol, ws[0], want);
    }

    acc.az = 0;
    if (gRow) {
      const rise = Number.isFinite(ridgeRise) && ridgeRise > 0.3 ? ridgeRise : 1.8;
      const q = (k: number) => [b.pts[((gLong + k) % 4) * 2], b.pts[((gLong + k) % 4) * 2 + 1]];
      acc.gableRow(q(0), q(1), q(3), q(2), gRow, ground, roofY, roofY + rise, sgn, seed, roofCol, uneven, col, trim, colV, colI);
    }
    else if (style === S.Canopy) {
      acc.flatRoof(b.pts, roofY, S.RoofFlat, seed, roofCol, uneven, colV, colI, roofY - 0.6);
      // A canopy stands on posts: one inside each corner, then every ~5 m along the edges.
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = b.pts[i * 2], az = b.pts[i * 2 + 1], bx = b.pts[j * 2], bz = b.pts[j * 2 + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.5) continue;
        const tx = (bx - ax) / len, tz = (bz - az) / len, ix = -tz * sgn, iz = tx * sgn; // inward
        const k = Math.max(1, Math.round(len / 5));
        for (let s = 0; s < k; s++) {
          const u = Math.min(len - 0.3, Math.max(0.3, (s / k) * len));
          const px = ax + tx * u + ix * 0.3, pz = az + tz * u + iz * 0.3;
          acc.post(px, pz, terrain.heightAt(px, pz) - 0.2, roofY - 0.6, 0.07, ground, POST, colV, colI);
        }
      }
    }
    else if (tile) acc.tileRoof(b.pts, sgn, roofY, seed, roofCol, uneven, col, colV, colI, ridgeRise);
    else {
      acc.flatRoof(b.pts, roofY + 0.02, roofKind === 'metal' ? S.RoofMetal : S.RoofFlat, seed, roofCol, uneven, colV, colI, null);
      if (roofKind === 'flat' && style !== S.Industrial) acc.roofHousing(b.pts, roofY, seed, col);
    }
  }

  const meshes: THREE.Mesh[] = [];
  if (balconies.length) {
    // Stone slab + iron railing, instanced.
    const slab = new THREE.BoxGeometry(1.9, 0.14, 0.42); slab.translate(0, 0.02, 0.21);
    const sm = new THREE.InstancedMesh(slab, new THREE.MeshStandardMaterial({ color: '#cfc7b6', roughness: 0.85 }), balconies.length);
    const railParts: THREE.BufferGeometry[] = [];
    const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); railParts.push(g); };
    bar(1.86, 0.05, 0.05, 0, 1.05, 0.4); bar(1.86, 0.03, 0.03, 0, 0.3, 0.4);
    bar(0.05, 0.05, 0.4, -0.92, 1.05, 0.2); bar(0.05, 0.05, 0.4, 0.92, 1.05, 0.2);
    for (let x = -0.9; x <= 0.9; x += 0.12) bar(0.022, 0.95, 0.022, x, 0.58, 0.4);
    for (const z of [0.12, 0.26]) for (const x of [-0.92, 0.92]) bar(0.022, 0.95, 0.022, x, 0.58, z);
    const rail = mergeGeos(railParts);
    const rm = new THREE.InstancedMesh(rail, new THREE.MeshStandardMaterial({ color: '#1f2e23', roughness: 0.55, metalness: 0.4 }), balconies.length);   // RAL 6007 bottle green
    balconies.forEach((m, i) => { sm.setMatrixAt(i, m); rm.setMatrixAt(i, m); });
    for (const m of [sm, rm]) { m.castShadow = true; m.receiveShadow = true; m.name = 'balconies'; meshes.push(m); }
    balconies.length = 0;
  }
  meshes.push(...dormerMeshes());
  meshes.push(...signMeshesFromQueue());
  signed.clear();
  if (parapets.length) {
    // slab (projecting 1.1 m), solid front parapet and short side returns; width 1 m, scaled per bay
    const parts: THREE.BufferGeometry[] = [];
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(g); };
    box(1, 0.16, 1.1, 0, -0.06, 0.55);          // slab
    box(1, 1.0, 0.1, 0, 0.5, 1.05);             // front parapet
    box(0.08, 1.0, 1.0, -0.46, 0.5, 0.55);      // side returns
    box(0.08, 1.0, 1.0, 0.46, 0.5, 0.55);
    box(1.04, 0.06, 0.16, 0, 1.03, 1.05);       // coping
    const pm = new THREE.InstancedMesh(mergeGeos(parts), new THREE.MeshStandardMaterial({ roughness: 0.9 }), parapets.length);
    parapets.forEach((p, i) => { pm.setMatrixAt(i, p.m); pm.setColorAt(i, p.c); });
    pm.castShadow = true; pm.receiveShadow = true; pm.name = 'balconies-parapet';
    meshes.push(pm);
    parapets.length = 0;
  }
  for (const acc of tiles.values()) {
    const m = new THREE.Mesh(acc.geometry(), material);
    m.castShadow = true; m.receiveShadow = true;
    m.name = 'buildings';
    meshes.push(m);
  }
  const arc = arcade.finish();
  if (arc) meshes.push(arc);
  if (!opts.secondary) SHELL_CTX = { material, roofs, heights, index };
  const rel = relief.finish();
  console.info('facade relief', rel.counts);
  await scans;
  return { meshes, colliderVerts: new Float32Array(colV), colliderIdx: new Uint32Array(colI), material, relief: rel };
}

/** What buildBuildings loaded, kept for refShells. */
let SHELL_CTX: { material: THREE.MeshStandardMaterial; roofs: Record<string, RoofInfo> | null; heights: Record<string, [number, number]> | null; index: FootprintIndex } | null = null;

/** A volume of a photo-rebuilt house (landmarks/ref) whose walls and roof the photos don't show. */
export interface RefShell {
  /** outline (world x, z), any winding */
  pts: [number, number][];
  ground: number; top: number;
  /** wall colour (the house's own render), else the town's palette */
  col?: THREE.Color;
  /** roof: 'aerial' = from the 2023 aerial photo (tile/flat/metal, colour, LiDAR pitch); 'flat' = only when the photo
   *  says flat (a module may draw its own tiles); false = none */
  roof: 'aerial' | 'flat' | false;
  /** edges on these lines are the photographed fronts, drawn by the module: no wall there */
  fronts: [number, number, number, number][];
  /** no walls at all (a roof over a front-only house) */
  noWalls?: boolean;
  /** edges (index i: pts[i] -> pts[i + 1]) the module drew on itself: plain walls there (ref/index.ts markDrawnWalls) */
  drawn?: Set<number>;
}

/** The photo-rebuilt houses (landmarks/ref) draw what the photos show: their fronts. Their other walls and their roofs
 *  come from here, built like every other building in town: windows in the town's style (plain where a neighbour
 *  stands against the wall), and the roof the 2023 aerial photo shows (roofs.json kind and colour, LiDAR pitch).
 *  Before, those sides were bare plaster boxes under flat grey decks (the friend, 4 Dec: "blocks with shitty
 *  textures, no roof"). */
export function refShells(items: RefShell[]): THREE.Mesh | null {
  const C = SHELL_CTX;
  if (!C || !items.length) return null;
  const acc = new Acc(), cv: number[] = [], ci: number[] = [];
  const b0 = balconies.length, p0 = parapets.length;
  const col = new THREE.Color(), trim = new THREE.Color(), roofCol = new THREE.Color();
  const onFront = (it: RefShell, ax: number, az: number, bx: number, bz: number) => it.fronts.some(([fx0, fz0, fx1, fz1]) => {
    const fl = Math.hypot(fx1 - fx0, fz1 - fz0), el = Math.hypot(bx - ax, bz - az);
    if (fl < 0.1 || el < 0.05) return false;
    const ux = (fx1 - fx0) / fl, uz = (fz1 - fz0) / fl;
    if (Math.abs((ux * (bx - ax) + uz * (bz - az)) / el) < 0.97) return false;   // not parallel
    const off = (x: number, z: number) => Math.abs((x - fx0) * uz - (z - fz0) * ux);
    if (off(ax, az) > 0.7 || off(bx, bz) > 0.7) return false;                    // not on the front's line
    const t0 = (ax - fx0) * ux + (az - fz0) * uz, t1 = (bx - fx0) * ux + (bz - fz0) * uz;
    return Math.min(Math.max(t0, t1), fl) - Math.max(Math.min(t0, t1), 0) > 0.5 * el;   // mostly along it
  });
  for (const it of items) {
    const n = it.pts.length;
    if (n < 3 || it.top - it.ground < 1) continue;
    let a2 = 0, cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += it.pts[i][0] * it.pts[j][1] - it.pts[j][0] * it.pts[i][1]; cx += it.pts[i][0]; cz += it.pts[i][1]; }
    cx /= n; cz /= n;
    const sgn = a2 > 0 ? 1 : -1;
    const pts = Float32Array.from(it.pts.flat());
    const b = C.index.at(cx, cz);   // the OSM building under it: its roof, LiDAR and type
    const id = b?.id ?? -1, height = it.top - it.ground;
    const seed = Math.round(hash01(b ? b.id : Math.floor(Math.abs(cx * 31 + cz * 17))) * 65536) / 65536;
    const style = b ? styleOf(b, cx, cz, height) : height >= 8.5 ? S.Block : S.House;
    if (b) pickColours(b, style, seed, col, trim); else { col.set('#f3efe6'); trim.set('#c9c0ad'); }
    if (it.col) col.copy(it.col);
    const r = b ? C.roofs?.[b.id] ?? b.roof : undefined;
    let kind: RoofInfo['k'] = r ? r.k : style === S.House ? 'tile' : 'flat';
    if (style === S.Industrial && kind === 'tile' && (r?.t ?? 0) < 0.6) kind = 'metal';
    if (r) setRoofColour(roofCol, r.c, kind); else roofCol.set(kind === 'tile' ? '#b4643f' : kind === 'metal' ? '#9ea4a6' : '#d8d2c6');
    const lidar = b ? C.heights?.[b.id] ?? b.heights : undefined;
    const ridgeRise = lidar ? lidar[1] - lidar[0] : NaN;
    const tile = kind === 'tile' && it.roof === 'aerial';
    if (!it.noWalls) {
      const runs = computeRuns(pts);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[j * 2], bz = pts[j * 2 + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.05 || onFront(it, ax, az, bx, bz)) continue;
        const tx = (bx - ax) / len, tz = (bz - az) / len, nx = tz * sgn, nz = -tx * sgn;
        // plain against a neighbour, and on a wall the module drew its own windows / doors on
        const st = it.drawn?.has(i) || C.index.isParty(id, ax, az, bx, bz, nx, nz) ? S.Party : style === S.Canopy ? S.House : style;
        acc.wall(ax, az, bx, bz, it.ground - 0.4, it.top, it.ground, nx, nz, tx, tz, runs.u0[i], runs.len[i], height, seed, st, col, trim, false, tile, cv, ci);
      }
    }
    if (tile) acc.tileRoof(pts, sgn, it.top, seed, roofCol, r?.u ?? 0.4, col, cv, ci, ridgeRise);
    else if (it.roof === 'aerial' || (it.roof === 'flat' && r && kind !== 'tile')) {
      acc.flatRoof(pts, it.top + 0.02, kind === 'metal' ? S.RoofMetal : S.RoofFlat, seed, roofCol, r?.u ?? 0.4, cv, ci, null);
      if (kind === 'flat' && style !== S.Industrial) acc.roofHousing(pts, it.top, seed, col);
    }
  }
  balconies.length = b0; parapets.length = p0;   // (the photographed fronts carry the real balconies)
  const m = new THREE.Mesh(acc.geometry(), C.material);
  m.castShadow = true; m.receiveShadow = true; m.name = 'ref-shells';
  return m;
}

const SPEC_STYLE: Record<string, number> = { pombaline: S.Pombaline, block: S.Block, modern: S.Modern, house: S.House };
function styleOf(b: Building, cx: number, cz: number, height: number): number {
  const t = b.type;
  if (t === 'roof' || t === 'carport') return S.Canopy;
  if (t === 'tomb' || t === 'storage_tank' || t === 'wall') return S.Party; // plain walls: no windows, doors or shopfronts
  if (['industrial', 'warehouse', 'hangar', 'service', 'garage', 'garages', 'shed', 'hut', 'stadium', 'sports_hall', 'grandstand', 'transportation'].includes(t)) return S.Industrial;
  // The Pombaline grid (1774): the planned town around the praÃ§a.
  if (Math.hypot(cx * 0.9, cz) < 470 && b.levels >= 1 && t !== 'detached') return S.Pombaline;
  // Outside the grid, the measured height decides the type before the OSM tag does: a 3+ storey building
  // (LiDAR eaves >= 8.5 m) is a "prÃ©dio" whatever OSM calls it, a low one a cottage / casa tÃ©rrea.
  const h = height;
  if (h >= 8.5 || b.levels >= 3) {
    // Modern (2000s+) condos and hotels: the marina / riverfront north and the hotel tags.
    if (t === 'hotel' || (cx > 120 && cz < -120 && h >= 9)) return S.Modern;
    return S.Block;
  }
  if (t === 'house' || t === 'detached' || t === 'semidetached_house' || t === 'terrace' || t === 'yes' || t === 'residential' || b.levels <= 2) return S.House;
  return S.Block;
}

/** 1950s-80s blocks: cream, off-white and pale yellow render (Buildings folder of the VRSA archive). */
const BLOCK_WALLS: [string, number][] = [
  ['#f4f1e8', 30], ['#efe6cf', 18], ['#f1e0a8', 14], ['#ece3c4', 10], ['#f3ede0', 10], ['#e9cfae', 6], ['#e4e6e0', 6], ['#ecd9a0', 6],
];
const MODERN_WALLS: [string, number][] = [['#f6f5f1', 60], ['#ecebe6', 25], ['#e6dfd2', 15]];
function pickW(pal: [string, number][], r: number, col: THREE.Color) {
  let total = 0; for (const [, w] of pal) total += w;
  let pick = r * total;
  for (const [c, w] of pal) { if ((pick -= w) <= 0) { col.set(c); return; } }
  col.set(pal[0][0]);
}

function pickColours(b: Building, style: number, seed: number, col: THREE.Color, trim: THREE.Color) {
  const r2 = hash01(b.id * 7 + 3);
  if (b.colour) { try { col.setStyle(/^[0-9a-f]{6}$/i.test(b.colour) ? `#${b.colour}` : b.colour); } catch { col.set(WALLS[0][0]); } }
  else if (style === S.Pombaline) col.set(r2 < 0.55 ? '#f3efe6' : POMBALINE_WALL[Math.floor(seed * POMBALINE_WALL.length)]);
  else if (style === S.Industrial) col.set(['#e6dcc4', '#d9cfb6', '#efe9dc', '#d8c39a', '#c9c6bd'][Math.floor(seed * 5)]);   // faded ochre and white (canneries)
  else if (style === S.Block) pickW(BLOCK_WALLS, seed, col);
  else if (style === S.Modern) pickW(MODERN_WALLS, seed, col);
  else {
    let total = 0; for (const [, w] of WALLS) total += w;
    let pick = seed * total;
    for (const [c, w] of WALLS) { if ((pick -= w) <= 0) { col.set(c); break; } }
  }
  const hsl = col.getHSL({ h: 0, s: 0, l: 0 });
  if (style === S.Pombaline) trim.set('#c9c0ad');
  // blocks: trim = the ground-floor cladding (stone, grey granite, brown or ochre tile, or a darker render)
  else if (style === S.Block) trim.set(['#c8bfae', '#9c9a94', '#8a6a52', '#b9925c', '#d9cdb2', '#a8a29a'][Math.floor(r2 * 6)]);
  else if (style === S.Modern) trim.set(r2 < 0.5 ? '#8a8d8f' : '#9a7656');   // grey or timber cladding
  else if (hsl.l > 0.86 && hsl.s < 0.45) trim.set(TRIMS_FOR_WHITE[Math.floor(r2 * TRIMS_FOR_WHITE.length)]);
  else trim.set(r2 < 0.7 ? '#f4f1ea' : '#c9c0ad');
}

/** Photo colours are lit and hazy; nudge toward albedo and keep tiles terracotta. */
function setRoofColour(c: THREE.Color, hex: string, kind: RoofInfo['k']) {
  c.set(hex);
  const hsl = c.getHSL({ h: 0, s: 0, l: 0 });
  if (kind === 'tile') c.setHSL(THREE.MathUtils.clamp(hsl.h, 0.0, 0.08), Math.min(0.75, hsl.s * 1.25 + 0.05), THREE.MathUtils.clamp(hsl.l * 1.05, 0.25, 0.55));
  else c.setHSL(hsl.h, hsl.s * 0.6, THREE.MathUtils.clamp(hsl.l * 1.08, 0.3, 0.9));
}

/** Straight street fronts: consecutive edges within 12Â° become one run with continuous u. */
function computeRuns(p: Float32Array): { u0: number[]; len: number[] } {
  const n = p.length / 2;
  const ang: number[] = [], lens: number[] = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; ang.push(Math.atan2(p[j * 2 + 1] - p[i * 2 + 1], p[j * 2] - p[i * 2])); lens.push(Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1])); }
  const brk = ang.map((a, i) => { let d = a - ang[(i + n - 1) % n]; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) > 0.21; });
  const u0 = new Array(n).fill(0), len = new Array(n).fill(0);
  let start = brk.indexOf(true);
  if (start < 0) { let acc = 0; for (let i = 0; i < n; i++) { u0[i] = acc; acc += lens[i]; } return { u0, len: len.fill(acc) }; }
  let runStart = start, acc = 0;
  for (let k = 0; k <= n; k++) {
    const i = (start + k) % n;
    if (k > 0 && (brk[i] || k === n)) {
      for (let m = runStart; m !== i; m = (m + 1) % n) len[m] = acc;
      if (k === n) break;
      runStart = i; acc = 0;
    }
    u0[i] = acc; acc += lens[i];
  }
  return { u0, len };
}

/** Footprint lookup: is the space just outside a wall inside another building (a party wall)? */
class FootprintIndex {
  private cells = new Map<string, Building[]>();
  private static C = 40;
  constructor(bs: Building[]) {
    for (const b of bs) {
      let mnx = Infinity, mnz = Infinity, mxx = -Infinity, mxz = -Infinity;
      for (let i = 0; i < b.pts.length; i += 2) { mnx = Math.min(mnx, b.pts[i]); mxx = Math.max(mxx, b.pts[i]); mnz = Math.min(mnz, b.pts[i + 1]); mxz = Math.max(mxz, b.pts[i + 1]); }
      for (let gx = Math.floor(mnx / FootprintIndex.C); gx <= Math.floor(mxx / FootprintIndex.C); gx++)
        for (let gz = Math.floor(mnz / FootprintIndex.C); gz <= Math.floor(mxz / FootprintIndex.C); gz++) {
          const k = `${gx},${gz}`; let a = this.cells.get(k); if (!a) this.cells.set(k, (a = [])); a.push(b);
        }
    }
  }
  /** The building whose footprint holds the point. */
  at(x: number, z: number): Building | null {
    for (const b of this.cells.get(`${Math.floor(x / FootprintIndex.C)},${Math.floor(z / FootprintIndex.C)}`) ?? []) if (pip(x, z, b.pts)) return b;
    return null;
  }
  inside(self: number, x: number, z: number): boolean {
    for (const b of this.cells.get(`${Math.floor(x / FootprintIndex.C)},${Math.floor(z / FootprintIndex.C)}`) ?? []) {
      if (b.id !== self && pip(x, z, b.pts)) return true;
    }
    return false;
  }
  isParty(self: number, ax: number, az: number, bx: number, bz: number, nx: number, nz: number): boolean {
    let hits = 0;
    for (const t of [0.2, 0.5, 0.8]) if (this.inside(self, ax + (bx - ax) * t + nx * 0.7, az + (bz - az) * t + nz * 0.7)) hits++;
    return hits >= 2;
  }
}

function pip(x: number, z: number, p: Float32Array | number[]): boolean {
  let inside = false;
  const n = p.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function assignShops(world: World): Set<number> {
  const CELL = 50;
  const grid = new Map<string, Building[]>();
  for (const b of world.buildings) {
    const k = `${Math.floor(b.pts[0] / CELL)},${Math.floor(b.pts[1] / CELL)}`;
    let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(b);
  }
  const out = new Set<number>();
  for (const s of world.shops) {
    let best: Building | null = null, bestD = 18;
    const gx = Math.floor(s.x / CELL), gz = Math.floor(s.z / CELL);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const b of grid.get(`${gx + dx},${gz + dz}`) ?? []) {
        const d = distToPoly(s.x, s.z, b.pts);
        if (d < bestD) { bestD = d; best = b; }
      }
    }
    if (best) out.add(best.id);
  }
  return out;
}

function distToPoly(x: number, z: number, p: Float32Array): number {
  let best = Infinity;
  const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** Offset a polygon inward by d (negative = outward). Null if it folds over itself. */
function inset(p: Float32Array, sgn: number, d: number): number[] | null {
  const n = p.length / 2;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const h = (i + n - 1) % n, j = (i + 1) % n;
    let e1x = p[i * 2] - p[h * 2], e1z = p[i * 2 + 1] - p[h * 2 + 1];
    let e2x = p[j * 2] - p[i * 2], e2z = p[j * 2 + 1] - p[i * 2 + 1];
    const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1;
    e1x /= l1; e1z /= l1; e2x /= l2; e2z /= l2;
    // inward normal = -(outward) = -(ez, -ex)*sgn
    const n1x = -e1z * sgn, n1z = e1x * sgn, n2x = -e2z * sgn, n2z = e2x * sgn;
    const k = 1 + n1x * n2x + n1z * n2z;
    if (k < 0.25) return null; // spike sharper than ~120Â°: give up
    const ox = ((n1x + n2x) / k) * d, oz = ((n1z + n2z) / k) * d;
    if (Math.hypot(ox, oz) > Math.abs(d) * 2.6) return null; // sharp corner: offset would shoot away
    out.push(p[i * 2] + ox, p[i * 2 + 1] + oz);
  }
  // Every edge must keep its direction (no collapse) and the ring must not self-intersect.
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ox = p[j * 2] - p[i * 2], oz = p[j * 2 + 1] - p[i * 2 + 1];
    const qx = out[j * 2] - out[i * 2], qz = out[j * 2 + 1] - out[i * 2 + 1];
    if (ox * qx + oz * qz <= 0.05 * (ox * ox + oz * oz)) return null;
  }
  if (n <= 64) {
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segX(out, i, (i + 1) % n, j, (j + 1) % n)) return null;
    }
  }
  return out;
}
function segX(p: number[], a: number, b: number, c: number, d: number): boolean {
  const o = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number) => Math.sign((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
  const A = [p[a * 2], p[a * 2 + 1]], B = [p[b * 2], p[b * 2 + 1]], C = [p[c * 2], p[c * 2 + 1]], D = [p[d * 2], p[d * 2 + 1]];
  return o(A[0], A[1], B[0], B[1], C[0], C[1]) !== o(A[0], A[1], B[0], B[1], D[0], D[1]) && o(C[0], C[1], D[0], D[1], A[0], A[1]) !== o(C[0], C[1], D[0], D[1], B[0], B[1]);
}

function isRectish(p: Float32Array): boolean {
  if (p.length !== 8) return false;
  for (let i = 0; i < 4; i++) {
    const a = (i + 3) % 4, c = (i + 1) % 4;
    const ux = p[a * 2] - p[i * 2], uz = p[a * 2 + 1] - p[i * 2 + 1];
    const vx = p[c * 2] - p[i * 2], vz = p[c * 2 + 1] - p[i * 2 + 1];
    if (Math.abs((ux * vx + uz * vz) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) || 1)) > 0.2) return false;
  }
  return true;
}

const POST = new THREE.Color('#8e9294');

/** One building's facade as seen in the street photos (public/world/facade-specs.json). */
interface FacadeSpec {
  edges?: number[]; floors?: number; bays?: number; balc?: number[]; ground?: 'shop' | 'house' | 'mixed'; dormers?: number;
  roof?: 'tile' | 'flat' | 'unknown'; wall_colour?: string; trim_colour?: string; conf?: number;
  balcType?: 'french' | 'continuous' | 'none';
  style?: 'pombaline' | 'block' | 'modern' | 'house';   // the building's type when the photo shows it (overrides styleOf)
  sign?: { text: string; bg?: string; fg?: string };
  notes?: string;
}
/** Tile-clad fronts the photo notes describe ("clad in blue/white azulejos", "clad in dark-green glazed tiles"):
 *  1 blue and white pattern, 2 green, 3 dark green; 0 none (a tiled ground floor or band alone doesn't count). */
function azulejoKind(notes: string): number {
  const m = /clad in ([a-z\-\/ ]{0,40}?)\s*(azulejos|glazed tiles)/i.exec(notes);
  if (!m || /ground floor\s*$/i.test(notes.slice(Math.max(0, m.index - 14), m.index))) return 0;
  const c = m[1].toLowerCase();
  return /dark[- ]green/.test(c) ? 3 : /green/.test(c) ? 2 : /blue/.test(c) ? 1 : 0;
}
function wallSpec(s: FacadeSpec | null, main: boolean): WallSpec {
  if (!s) return NO_SPEC;
  let mask = 0;
  if (Array.isArray(s.balc)) { mask = BALC_EXPLICIT; for (const f of s.balc) if (f >= 1 && f <= 6) mask |= 1 << f; }
  if (mask && s.balcType === 'continuous') mask |= BALC_PARAPET;   // solid-parapet balconies (apartment blocks)
  const ground = !main ? 0 : s.ground === 'shop' ? GROUND_SHOP : s.ground === 'house' ? GROUND_HOUSE : 0;
  return [main && s.bays ? s.bays : 0, s.floors ?? 0, mask, ground];
}

/** Real balcony geometry for Pombaline French windows (same layout maths as the facade shader). */
const balconies: THREE.Matrix4[] = [];
/** Solid-parapet balconies (70s-90s apartment blocks): one per bay on the spec's balcony floors. */
const parapets: { m: THREE.Matrix4; c: THREE.Color }[] = [];

/** The tile roof's pitch, exactly as Acc.tileRoof works it out (LiDAR ridge rise over the footprint's half width). */
function tileRoofPitch(p: Float32Array, ridgeRise: number): number {
  let nA = 0, nP = 0; const nn = p.length / 2;
  for (let i = 0; i < nn; i++) { const j = (i + 1) % nn; nA += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; nP += Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); }
  const halfW = Math.abs(nA) / nP;
  return Number.isFinite(ridgeRise) && ridgeRise > 0.3 ? THREE.MathUtils.clamp(ridgeRise / Math.max(1.5, halfW * 1.6), 0.25, 0.7) : PITCH;
}

/**
 * Dormers ("trapeiras"): the row of small roof windows every Pombaline front in VRSA has on its tiled roof
 * (riverfront, praÃ§a, the grid). Placed on the facade's own bay grid, every other bay, centred on the front;
 * each one set back from the eave, its body running into the slope until it meets the tiles. Shallow roofs and
 * fronts too short for two bays get none (real low-pitch roofs don't have them).
 */
const dormers: { m: THREE.Matrix4; wall: THREE.Color; roof: THREE.Color }[] = [];
/** Shop signs (photo-read specs + the place list): lettered into shared atlases, merged into one mesh per atlas. */
interface SignQ { x: number; y: number; z: number; ry: number; w: number; h: number; text: string; bg: string; fg: string }
const signQueue: SignQ[] = [];
const signed = new Set<number>();
/** fix: checked on street-level views (tools/shop-sign-fixes.json) with its real size w x h (m), height y of its
 *  middle above the ground (m), colours and lettering (label) when they differ from the defaults. */
interface ShopSign { id: number; edge: number; t: number; text: string; kind: string; fix?: number; w?: number; h?: number; y?: number; bg?: string; fg?: string; label?: string }

/**
 * A shop wall's interiors packed into one exact float for wall2.z: 1 + A + 32 B + 1024 S, where A is the tile left of
 * the split, B right of it, S the split along the wall's u in decimetres (one shop: B = A, S = 0). The shader rounds
 * it back (shopTiles). Up to 2 shops a wall: the 1st and 2nd sign on this edge, split halfway between them.
 */
function shopCode(signs: ShopSign[], edge: number, u0: number, len: number, h: number, tileOf: (kind: string | undefined, h: number) => number): number {
  const here = signs.filter((s) => s.edge === edge).sort((a, b) => a.t - b.t);
  const A = tileOf(here[0]?.kind, h);
  if (here.length < 2) return 1 + A + 32 * A;
  const B = tileOf(here[1].kind, fractH(h * 7.13));
  const split = u0 + ((here[0].t + here[1].t) / 2) * len;
  return 1 + A + 32 * B + 1024 * Math.max(0, Math.min(16000, Math.round(split * 10)));
}
const fractH = (x: number) => x - Math.floor(x);
/** Place kinds that aren't a shopfront (no fascia). */
const NO_FASCIA = new Set(['building', 'house', 'yes', 'lighthouse', 'information', 'caravan site', 'park', 'garden', 'monument', 'artwork',
  'attraction', 'viewpoint', 'place of worship', 'memorial', 'fountain', 'playground', 'pitch', 'sports centre', 'stadium', 'school', 'townhall', 'courthouse', 'fire station', 'police']);
const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
/** Fascia colours by kind of establishment. */
function signColours(kind: string): [string, string] {
  const k = kind.toLowerCase();
  if (/cafe|restaurant|bar|pub|ice cream|bakery|pastry|fast food/.test(k)) return ['#26352a', '#f1e6c8'];
  if (/bank|atm|bureau/.test(k)) return ['#17294d', '#ffffff'];
  if (/pharmacy|chemist/.test(k)) return ['#1d7a3a', '#ffffff'];
  if (/supermarket|convenience|greengrocer|butcher/.test(k)) return ['#b3261e', '#ffffff'];
  if (/hotel|guest|motel|hostel|apartment/.test(k)) return ['#f3f1ec', '#1f3f8a'];
  if (/hairdresser|beauty|optician|dentist|doctor|clinic/.test(k)) return ['#f6f6f4', '#222222'];
  if (/clothes|shoes|jewel|gift|toys|boutique|fashion|bag/.test(k)) return ['#1c1c1e', '#ffffff'];
  return ['#2e3236', '#ffffff'];
}
/** All queued signs: lettering packed 4 x 32 per 2048 atlas (512 x 64 slots), one merged mesh per atlas. */
function signMeshesFromQueue(): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const PER = 128, SW = 512, SH = 64;
  for (let a0 = 0; a0 < signQueue.length; a0 += PER) {
    const part = signQueue.slice(a0, a0 + PER);
    const c = document.createElement('canvas'); c.width = 2048; c.height = 2048;
    const x = c.getContext('2d')!;
    const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
    part.forEach((q, k) => {
      const sx = (k % 4) * SW, sy = Math.floor(k / 4) * SH;
      x.fillStyle = q.bg; x.fillRect(sx, sy, SW, SH);
      x.fillStyle = q.fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      // a taller board than the slot's 8:1 (the big stores' signs) uses the middle of the slot, so letters keep shape
      const used = Math.min(SW, Math.round((q.w / q.h) * SH)), ux = sx + (SW - used) / 2;
      let px = 44; x.font = `800 ${px}px Arial, sans-serif`;
      while (x.measureText(q.text).width > used - 24 && px > 14) { px -= 2; x.font = `800 ${px}px Arial, sans-serif`; }
      x.fillText(q.text, sx + SW / 2, sy + SH / 2 + 2);
      const cs = Math.cos(q.ry), sn = Math.sin(q.ry);            // plane faces +z rotated by ry: right = (cos, 0, -sin)
      const base = pos.length / 3;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const lx = (u * q.w) / 2, ly = (v * q.h) / 2;
        pos.push(q.x + lx * cs, q.y + ly, q.z - lx * sn); nor.push(sn, 0, cs);
        uv.push((ux + (u < 0 ? 2 : used - 2)) / 2048, 1 - (sy + (v < 0 ? SH - 2 : 2)) / 2048);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.15 }));
    m.name = 'shop-signs'; m.receiveShadow = true; out.push(m);
  }
  signQueue.length = 0;
  return out;
}
const DORMER_H = 1.35, DORMER_SET = 0.45;
function placeDormers(ax: number, az: number, bx: number, bz: number, nx: number, nz: number, u0: number, runLen: number,
  roofY: number, seed: number, pitch: number, pts: Float32Array, wall: THREE.Color, roof: THREE.Color, bays = 0, want = -1) {
  if ((pitch < 0.32 && want < 0) || runLen < 4) return;
  const { sp, count, marg } = bayGrid(runLen, true, false, seed, bays);   // the facade's own bay grid
  if (count < 2 && want < 0) return;
  // explicit count (from the photos): spread evenly over the bays
  const chosen = new Set<number>();
  if (want > 0) for (let q = 0; q < want; q++) chosen.add(Math.min(count - 1, Math.round(((q + 0.5) * count) / want - 0.5)));
  const len = Math.hypot(bx - ax, bz - az);
  const depth = DORMER_H / Math.max(pitch, 0.32) + 0.35;                   // until the body meets the slope (plus a buried margin)
  const mid = (count - 1) / 2;
  const tmp = new THREE.Object3D();
  for (let k = 0; k < count; k++) {
    const riverfront = (ax + bx) / 2 > 85;                 // the 2019 rules: one dormer above each bay on the riverfront
    if (want > 0 ? !chosen.has(k) : !riverfront && Math.round(Math.abs(k - mid) * 2) % 4 !== (count % 2 ? 0 : 1)) continue; // every other bay, symmetric
    const uc = marg + (k + 0.5) * sp;
    if (uc < u0 + 0.8 || uc >= u0 + len - 0.8) continue;
    const t = (uc - u0) / len;
    const px = ax + (bx - ax) * t - nx * DORMER_SET, pz = az + (bz - az) * t - nz * DORMER_SET;
    // the whole body must stay over the footprint (narrow blocks: it would poke out of the far slope)
    if (!pip(px - nx * depth, pz - nz * depth, pts)) continue;
    tmp.position.set(px, roofY + DORMER_SET * pitch - 0.04, pz);
    tmp.rotation.set(0, Math.atan2(nx, nz), 0);
    tmp.scale.set(1, 1, depth);
    tmp.updateMatrix();
    dormers.push({ m: tmp.matrix.clone(), wall: wall.clone(), roof: roof.clone() });
  }
}

/** Dormer meshes in unit depth (front at z = 0, running back to z = -1; scaled per instance): plaster body, tile cap, glass. */
function dormerMeshes(): THREE.InstancedMesh[] {
  if (!dormers.length) return [];
  const W = 0.62;
  const body = new THREE.BoxGeometry(W * 2, DORMER_H, 1); body.translate(0, DORMER_H / 2, -0.5);
  // the cap: a small gable, a triangular prism along the depth with a little overhang at the front
  const capShape = new THREE.Shape([new THREE.Vector2(-W - 0.1, 0), new THREE.Vector2(W + 0.1, 0), new THREE.Vector2(0, 0.42)]);
  const cap = new THREE.ExtrudeGeometry(capShape, { depth: 1.04, bevelEnabled: false });
  cap.translate(0, DORMER_H - 0.02, -1.0);
  const glass = new THREE.PlaneGeometry(0.62, 0.8); glass.translate(0, 0.3 + 0.4, 0.004);
  const frame = new THREE.BoxGeometry(0.78, 0.96, 0.02); frame.translate(0, 0.7, 0.012);
  const mk = (g: THREE.BufferGeometry, mat: THREE.Material, colour?: (d: typeof dormers[number]) => THREE.Color) => {
    const m = new THREE.InstancedMesh(g, mat, dormers.length);
    dormers.forEach((d, i) => { m.setMatrixAt(i, d.m); if (colour) m.setColorAt(i, colour(d)); });
    m.castShadow = true; m.receiveShadow = true; m.name = 'dormers';
    return m;
  };
  const out = [
    mk(body, new THREE.MeshStandardMaterial({ roughness: 0.92 }), (d) => d.wall),
    mk(cap, new THREE.MeshStandardMaterial({ roughness: 0.8 }), (d) => d.roof),
    mk(frame, new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.7 })),
    mk(glass, new THREE.MeshStandardMaterial({ color: '#1d2328', roughness: 0.12, metalness: 0.2 })),
  ];
  out[3].castShadow = false;
  dormers.length = 0;
  return out;
}

class Acc {
  pitch = PITCH;
  /** Azulejo cladding of the walls being added (azulejoKind), packed into spec.w as x10. */
  az = 0;
  /** The shop interiors of the wall being added (shopCode), packed into wall2.z (0: not a shop). */
  shopCode = 0;
  pos: number[] = []; nor: number[] = []; uv: number[] = []; colr: number[] = []; trim: number[] = []; fac: number[] = []; w2: number[] = []; spc: number[] = []; idx: number[] = [];

  private v(x: number, y: number, z: number, n: THREE.Vector3Like, u: number, vv: number, c: THREE.Color, t: THREE.Color | number[], f: number[], w: number[], sp: WallSpec = NO_SPEC) {
    this.pos.push(x, y, z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, vv);
    this.colr.push(c.r, c.g, c.b);
    if (Array.isArray(t)) this.trim.push(t[0], t[1], t[2]); else this.trim.push(t.r, t.g, t.b);
    this.fac.push(f[0], f[1], f[2], f[3]); this.w2.push(w[0], w[1], w[2], w[3]); this.spc.push(sp[0], sp[1], sp[2], sp[3] + 10 * this.az);
    return this.pos.length / 3 - 1;
  }

  /** Quad with its vertices in order a,b,c,d (counter-clockwise seen from the normal side). */
  private quad(i: number[], cv: number[] | null, ci: number[] | null) {
    this.idx.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    if (cv && ci) {
      const k = cv.length / 3;
      for (const q of i) cv.push(this.pos[q * 3], this.pos[q * 3 + 1], this.pos[q * 3 + 2]);
      ci.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }

  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, ground: number, nx: number, nz: number, tx: number, tz: number,
    u0: number, runLen: number, height: number, seed: number, style: number, c: THREE.Color, t: THREE.Color, shop: boolean, eave: boolean, cv: number[], ci: number[], spec: WallSpec = NO_SPEC) {
    if (style !== S.Party && style !== S.Industrial && style !== S.Canopy && isParapet(spec[2]) && runLen > 3) {
      const pomb = style === S.Pombaline;
      const { sp, count, marg } = bayGrid(runLen, pomb, false, seed, spec[0]);
      const { gH, storey, nUp } = storeyGrid(height, pomb, isShop(shop, spec[3]), spec[1]);
      const len = Math.hypot(bx - ax, bz - az);
      const tmp = new THREE.Object3D();
      for (let k = 0; k < count; k++) {
        const uc = marg + (k + 0.5) * sp;
        if (uc < u0 || uc >= u0 + len) continue;
        const f = (uc - u0) / len;
        for (let fl = 1; fl <= nUp; fl++) {
          if (!hasBalcony(fl, pomb, style, seed, spec[2], k)) continue;
          tmp.position.set(ax + (bx - ax) * f, ground + gH + (fl - 1) * storey, az + (bz - az) * f);
          tmp.rotation.set(0, Math.atan2(nx, nz), 0);
          tmp.scale.set(Math.max(1.2, sp - 0.35), 1, 1);
          tmp.updateMatrix();
          parapets.push({ m: tmp.matrix.clone(), c: (spec[2] & BALC_AUTO ? t0col.copy(c).lerp(WHITE_C, 0.35) : t0col.copy(t)).clone() });
        }
      }
    }
    if (style === S.Pombaline && runLen > 4) {
      const { sp, count, marg } = bayGrid(runLen, true, false, seed, spec[0]);
      const { gH, storey, nUp } = storeyGrid(height, true, isShop(shop, spec[3]), spec[1]);
      const len = Math.hypot(bx - ax, bz - az);
      const tmp = new THREE.Object3D();
      for (let k = 0; k < count; k++) {
        const uc = marg + (k + 0.5) * sp; // bay centre along the run
        if (uc < u0 || uc >= u0 + len) continue;
        const t = (uc - u0) / len;
        for (let fl = 1; fl <= nUp; fl++) {
          const floorBase = gH + (fl - 1) * storey;
          if (!hasBalcony(fl, true, style, seed, spec[2])) continue;
          tmp.position.set(ax + (bx - ax) * t + nx * 0.2, ground + floorBase, az + (bz - az) * t + nz * 0.2);
          tmp.rotation.set(0, Math.atan2(nx, nz), 0);
          tmp.updateMatrix();
          balconies.push(tmp.matrix.clone());
        }
      }
    }
    const len = Math.hypot(bx - ax, bz - az);
    const f = [runLen, height, seed, style];
    const w = [tx, tz, shop ? this.shopCode || 1 : 0, eave ? 1 : 0];
    const n = { x: nx, y: 0, z: nz };
    const v0 = y0 - ground, v1 = y1 - ground;
    const a = this.v(ax, y0, az, n, u0, v0, c, t, f, w, spec);
    const b = this.v(bx, y0, bz, n, u0 + len, v0, c, t, f, w, spec);
    const d = this.v(bx, y1, bz, n, u0 + len, v1, c, t, f, w, spec);
    const e = this.v(ax, y1, az, n, u0, v1, c, t, f, w, spec);
    // (a,b,d) faces (-tz, 0, tx); flip if that points inward.
    if (-tz * nx + tx * nz >= 0) this.quad([a, b, d, e], cv, ci); else this.quad([a, e, d, b], cv, ci);
  }

  /** A row of k gabled sheds side by side over the quad E0-E1 (one long wall) / W0-W1 (the opposite one, same
   *  direction): ridges run from E to W, each shed's gable end a wall of its own (so one door each). */
  gableRow(E0: number[], E1: number[], W0: number[], W1: number[], k: number, ground: number, eaveY: number, ridgeY: number, sgn: number,
    seed: number, roofC: THREE.Color, uneven: number, c: THREE.Color, t: THREE.Color, cv: number[], ci: number[]) {
    const L = (a: number[], b: number[], u: number) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const V = (q: number[], y: number) => new THREE.Vector3(q[0], y, q[1]);
    const height = eaveY - ground;
    for (let s = 0; s < k; s++) {
      const e0 = L(E0, E1, s / k), e1 = L(E0, E1, (s + 1) / k), w0 = L(W0, W1, s / k), w1 = L(W0, W1, (s + 1) / k);
      const em = L(e0, e1, 0.5), wm = L(w0, w1, 0.5);
      // roof planes, a little eave over the gable ends
      const ox = (em[0] - wm[0]), oz = (em[1] - wm[1]), ol = Math.hypot(ox, oz) || 1, ux = ox / ol * 0.3, uz = oz / ol * 0.3;
      const X = (q: number[], d: number) => [q[0] + ux * d, q[1] + uz * d];
      this.slope(V(X(e0, 1), eaveY), V(X(w0, -1), eaveY), V(X(wm, -1), ridgeY), V(X(em, 1), ridgeY), seed, roofC, uneven, cv, ci);
      this.slope(V(X(e1, 1), eaveY), V(X(w1, -1), eaveY), V(X(wm, -1), ridgeY), V(X(em, 1), ridgeY), seed, roofC, uneven, cv, ci);
      // gable-end walls (rectangle to the eave + the triangle up to the ridge), on both long sides
      for (const [a, b2, m] of [[e0, e1, em], [w1, w0, wm]] as number[][][]) {
        const len = Math.hypot(b2[0] - a[0], b2[1] - a[1]); if (len < 0.5) continue;
        const tx = (b2[0] - a[0]) / len, tz = (b2[1] - a[1]) / len;
        let nx = tz * sgn, nz = -tx * sgn;
        if (a === w1) { nx = -nx; nz = -nz; }
        // outward = away from the other long side
        const o = a === e0 ? wm : em; if ((m[0] - o[0]) * nx + (m[1] - o[1]) * nz < 0) { nx = -nx; nz = -nz; }
        this.wall(a[0], a[1], b2[0], b2[1], ground - 0.4, eaveY, ground, nx, nz, tx, tz, 0, len, height, seed, S.Industrial, c, t, false, true, cv, ci);
        const f = [len, height, seed, S.Industrial], w = [tx, tz, 0, 1], nn = { x: nx, y: 0, z: nz };
        const i0 = this.v(a[0], eaveY, a[1], nn, 0, height, c, t, f, w), i1 = this.v(b2[0], eaveY, b2[1], nn, len, height, c, t, f, w);
        const i2 = this.v(m[0], ridgeY, m[1], nn, len / 2, ridgeY - ground, c, t, f, w);
        if (-tz * nx + tx * nz >= 0) this.idx.push(i0, i1, i2); else this.idx.push(i0, i2, i1);
        const kk = cv.length / 3; cv.push(a[0], eaveY, a[1], b2[0], eaveY, b2[1], m[0], ridgeY, m[1]); ci.push(kk, kk + 1, kk + 2);
      }
    }
  }

  /** A square post (canopies), plain painted metal. */
  post(x: number, z: number, y0: number, y1: number, r: number, ground: number, c: THREE.Color, cv: number[], ci: number[]) {
    const f = [2 * r, y1 - ground, 0.5, S.Party], t = [c.r, c.g, c.b];
    const k4 = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
    for (let k = 0; k < 4; k++) {
      const [ax, az] = k4[k], [bx, bz] = k4[(k + 1) % 4];
      const tx = Math.sign(bx - ax), tz = Math.sign(bz - az), n = { x: tz, y: 0, z: -tx };
      const w = [tx, tz, 0, 0];
      const a = this.v(ax, y0, az, n, 0, y0 - ground, c, t, f, w), b = this.v(bx, y0, bz, n, 2 * r, y0 - ground, c, t, f, w);
      const d = this.v(bx, y1, bz, n, 2 * r, y1 - ground, c, t, f, w), e = this.v(ax, y1, az, n, 0, y1 - ground, c, t, f, w);
      if (-tz * n.x + tx * n.z >= 0) this.quad([a, b, d, e], cv, ci); else this.quad([a, e, d, b], cv, ci);
    }
  }

  flatRoof(p: Float32Array, y: number, style: number, seed: number, c: THREE.Color, uneven: number, cv: number[], ci: number[], underside: number | null) {
    const contour: THREE.Vector2[] = [];
    for (let i = 0; i < p.length; i += 2) contour.push(new THREE.Vector2(p[i], p[i + 1]));
    this.cap(contour, y, style, seed, c, uneven, cv, ci);
    if (underside !== null) this.cap(contour, underside, style, seed, c, uneven, null, null, true);
  }

  private cap(contour: THREE.Vector2[], y: number, style: number, seed: number, c: THREE.Color, uneven: number, cv: number[] | null, ci: number[] | null, down = false) {
    let tris: number[][];
    try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch { return; }
    const f = [0, 0, seed, style], w = [0, 0, 0, 0];
    const base = this.pos.length / 3;
    const n = { x: 0, y: down ? -1 : 1, z: 0 };
    for (const q of contour) this.v(q.x, y, q.y, n, q.x, q.y, c, [uneven, 0, 0], f, w);
    for (const t of tris) {
      const A = contour[t[0]], B = contour[t[1]], C = contour[t[2]];
      const up = (B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y) > 0;
      const tri = up !== down ? t : [t[0], t[2], t[1]];
      this.idx.push(base + tri[0], base + tri[1], base + tri[2]);
      if (cv && ci) { const k = cv.length / 3; for (const q of tri) cv.push(contour[q].x, y, contour[q].y); ci.push(k, k + 1, k + 2); }
    }
  }

  /** Terracotta roof: exact hip on rectangles, otherwise a pitched skirt round an inset flat top. */
  tileRoof(p: Float32Array, sgn: number, roofY: number, seed: number, c: THREE.Color, uneven: number, wallCol: THREE.Color, cv: number[], ci: number[], ridgeRise = NaN) {
    // Pitch from the LiDAR ridge when we have it: rise over half the footprint's width.
    let nA = 0, nP = 0; const nn = p.length / 2;
    for (let i = 0; i < nn; i++) { const j = (i + 1) % nn; nA += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; nP += Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); }
    const halfW = Math.abs(nA) / nP; // â‰ˆ half the narrow width for long shapes
    const pitch = Number.isFinite(ridgeRise) && ridgeRise > 0.3 ? THREE.MathUtils.clamp(ridgeRise / Math.max(1.5, halfW * 1.6), 0.25, 0.7) : PITCH;
    this.pitch = pitch;
    const eaveRing = inset(p, sgn, -EAVE);
    const eaveY = roofY - EAVE * pitch;
    if (!eaveRing) { this.flatRoof(p, roofY + 0.02, S.RoofTile, seed, c, uneven, cv, ci, null); return; }
    const ring = new Float32Array(eaveRing);
    const n = p.length / 2;
    if (isRectish(p)) { this.hip(ring, eaveY, seed, c, uneven, cv, ci); return; }
    // Inset depth from the footprint's "width" (2A/P), kept to plausible roof depths.
    let area = 0, per = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; per += Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); }
    const width = Math.abs(area) / per; // = 2A/P / 2
    let d = THREE.MathUtils.clamp(width * 1.1, 0.8, 4.2);
    let inner: number[] | null = null;
    for (let k = 0; k < 4 && !inner; k++, d *= 0.6) inner = inset(ring, sgn, d);
    if (!inner) { this.flatRoof(p, roofY + 0.05, S.RoofTile, seed, c, uneven, cv, ci, null); return; }
    const topY = eaveY + d * this.pitch;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const A = new THREE.Vector3(ring[i * 2], eaveY, ring[i * 2 + 1]), B = new THREE.Vector3(ring[j * 2], eaveY, ring[j * 2 + 1]);
      const Cc = new THREE.Vector3(inner[j * 2], topY, inner[j * 2 + 1]), D = new THREE.Vector3(inner[i * 2], topY, inner[i * 2 + 1]);
      this.slope(A, B, Cc, D, seed, c, uneven, cv, ci);
    }
    const contour: THREE.Vector2[] = [];
    for (let i = 0; i < inner.length; i += 2) contour.push(new THREE.Vector2(inner[i], inner[i + 1]));
    this.cap(contour, topY, S.RoofCap, seed, c, uneven, cv, ci);
  }

  /** One roof plane from eave edge A-B up to C-D, uv = (along eave, up the slope). */
  private slope(A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3, D: THREE.Vector3, seed: number, c: THREE.Color, uneven: number, cv: number[], ci: number[]) {
    const along = B.clone().sub(A); const L = along.length(); if (L < 0.01) return; along.divideScalar(L);
    let nrm = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
    if (nrm.lengthSq() < 0.5) nrm = C.clone().sub(A).cross(D.clone().sub(A)).normalize();
    let pts = [A, B, C, D];
    if (nrm.y < 0) { nrm.negate(); pts = [A, D, C, B]; }
    const up = new THREE.Vector3().crossVectors(nrm, along).normalize();
    if (up.y < 0) up.negate();
    const f = [0, 0, seed, S.RoofTile], w = [along.x, along.z, 0, 0];
    const ids = pts.map((q) => {
      const rel = q.clone().sub(A);
      return this.v(q.x, q.y, q.z, nrm, rel.dot(along), rel.dot(up), c, [uneven, 0, 0], f, w);
    });
    this.quad(ids, cv, ci);
  }

  private hip(r: Float32Array, y: number, seed: number, c: THREE.Color, uneven: number, cv: number[], ci: number[]) {
    const P = [0, 1, 2, 3].map((i) => new THREE.Vector2(r[i * 2], r[i * 2 + 1]));
    const order = P[1].distanceTo(P[0]) >= P[2].distanceTo(P[1]) ? [0, 1, 2, 3] : [1, 2, 3, 0];
    const [A, B, C, D] = order.map((i) => P[i]);
    const longLen = B.distanceTo(A), shortLen = C.distanceTo(B);
    const rise = (shortLen / 2) * this.pitch;
    const mid = A.clone().add(B).add(C).add(D).multiplyScalar(0.25);
    const dir = B.clone().sub(A).normalize();
    const half = Math.max(0, longLen / 2 - shortLen / 2);
    const R1 = mid.clone().addScaledVector(dir, -half), R2 = mid.clone().addScaledVector(dir, half);
    const V = (q: THREE.Vector2, h: number) => new THREE.Vector3(q.x, h, q.y);
    const yr = y + rise;
    this.slope(V(A, y), V(B, y), V(R2, yr), V(R1, yr), seed, c, uneven, cv, ci);
    this.slope(V(C, y), V(D, y), V(R1, yr), V(R2, yr), seed, c, uneven, cv, ci);
    this.slope(V(B, y), V(C, y), V(R2, yr), V(R2, yr), seed, c, uneven, cv, ci);
    this.slope(V(D, y), V(A, y), V(R1, yr), V(R1, yr), seed, c, uneven, cv, ci);
  }

  /** Stair housing ("casota") on flat terraces, the kind every Algarve aÃ§oteia has. */
  roofHousing(p: Float32Array, roofY: number, seed: number, wallCol: THREE.Color) {
    let area = 0; const n = p.length / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
    if (Math.abs(area) / 2 < 70 || seed > 0.7) return;
    let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += p[i * 2]; cz += p[i * 2 + 1]; } cx /= n; cz /= n;
    const j = Math.floor(seed * n);
    const tx = p[((j + 1) % n) * 2] - p[j * 2], tz = p[((j + 1) % n) * 2 + 1] - p[j * 2 + 1];
    const tl = Math.hypot(tx, tz) || 1; const ux = tx / tl, uz = tz / tl, vx = -uz, vz = ux;
    const hw = 1.3, hd = 1.4, h = 2.3;
    const ox = cx + (p[j * 2] - cx) * 0.35, oz = cz + (p[j * 2 + 1] - cz) * 0.35;
    const corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [ox + ux * a + vx * b, oz + uz * a + vz * b]);
    if (!corners.every(([x, z]) => pip(x, z, p))) return;
    const trim = new THREE.Color('#f4f1ea');
    const sgnC = (corners[1][0] - corners[0][0]) * (corners[2][1] - corners[0][1]) - (corners[1][1] - corners[0][1]) * (corners[2][0] - corners[0][0]) > 0 ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
      const L = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / L, ez = (bz - az) / L;
      this.wall(ax, az, bx, bz, roofY, roofY + h, roofY, ez * sgnC, -ex * sgnC, ex, ez, 0, L, h, seed, i === 0 ? S.House : S.Party, wallCol, trim, false, false, [], []);
    }
    const ring = new Float32Array(corners.flat());
    this.flatRoof(ring, roofY + h, S.RoofFlat, seed, new THREE.Color('#d9d3c6'), 0.3, [], [], null);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colr, 3));
    g.setAttribute('trim', new THREE.Float32BufferAttribute(this.trim, 3));
    g.setAttribute('fac', new THREE.Float32BufferAttribute(this.fac, 4));
    g.setAttribute('wall2', new THREE.Float32BufferAttribute(this.w2, 4));
    g.setAttribute('spec', new THREE.Float32BufferAttribute(this.spc, 4));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

function mergeGeos(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const g of gs) {
    const base = pos.length / 3;
    pos.push(...(g.attributes.position.array as Float32Array));
    nor.push(...(g.attributes.normal.array as Float32Array));
    const ia = g.index!.array; for (let k = 0; k < ia.length; k++) idx.push(base + ia[k]);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}

function loadTex(url: string, srgb: boolean): THREE.Texture {
  const t = new THREE.TextureLoader().load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function facadeMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  // Walls: photo-scanned render, weathered whitewash, peeling paint and dressed stone (Poly Haven, CC0), all in one
  // texture array (facadeTextures.ts): this shader is at the 16 texture-unit limit.
  // VRSA clay roof tiles (Poly Haven, CC0), tinted per building by the aerial-photo colour (roofs.json).
  const tRoof = loadTex('/assets/tex/vrsa/roof_diff.jpg', true);
  const tRoofN = loadTex('/assets/tex/vrsa/roof_nor.jpg', false);
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.uniforms.tFacade = facadeTex;
    s.uniforms.tRoof = { value: tRoof };
    s.uniforms.tRoofN = { value: tRoofN };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 trim; attribute vec4 fac; attribute vec4 wall2; attribute vec4 spec;
varying vec3 vTrim; varying vec4 vFacRaw; varying vec2 vF; varying vec3 vWn; varying vec3 vBwp; varying vec4 vW2; varying vec4 vSpecRaw;`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTrim = trim; vFacRaw = fac; vF = uv; vW2 = wall2; vSpecRaw = spec; vWn = normalize(mat3(modelMatrix) * normal);')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvBwp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
${LAMP_GLSL}
uniform sampler2D tRoof; uniform sampler2D tRoofN;
${FACADE_TEX_GLSL}
varying vec3 vTrim; varying vec4 vFacRaw; varying vec2 vF; varying vec3 vWn; varying vec3 vBwp; varying vec4 vW2; varying vec4 vSpecRaw;
// Per-wall constants arrive as interpolated varyings, a few float steps off and differently on every pixel: the
// balcony bitmask (mod(floor(mask / 2^fl), 2)) and the seed hashes (x 43758) then flipped from pixel to pixel:
// streaked French windows, dashed glazing bars, speckled rooms and purple blotches (3 Dec). Rounded back onto
// their exact values once, at the top of main (the CPU stores the seed on the same 1/65536 grid).
vec4 vFac; vec4 vSpec;
${LAYOUT_GLSL}
float gRoofN = 0.0; vec2 gRoofUv = vec2(0.0);
// Wall relief from the scans: normal xy in the wall's frame (x along the wall, y up), strength (0 on glass),
// roughness.
float gWallN = 0.0; vec2 gWallNrm = vec2(0.0); float gWallNs = 1.0; float gWallR = -1.0;
// The scanned surface over everything painted or dressed: render (pd / pn / pr, already blended with the weathered,
// patched and peeling scans), the stone scan where stoneM says the wall is cantaria, none on sheet metal or glazed
// tile; then the broad weathering (wf) over all of it, paint bands included. Returns the detail it applied.
float fxSurface(inout vec3 col, float pd, vec2 pn, float pr, float stoneM, float metalM, float azM, vec3 wf, vec2 wq, vec2 wgx, vec2 wgy, float seed) {
  float d = pd; vec2 n = pn; float r = pr;
  if (stoneM > 0.003) {
    Fx s = fxSample(wq / 1.25 + vec2(seed * 5.3, 0.77), 3.0, wgx / 1.25, wgy / 1.25);
    d = mix(d, mix(1.0, s.d, 0.45), stoneM); n = mix(n, s.n, stoneM); r = mix(r, s.r, stoneM);
  }
  float k = (1.0 - metalM) * (1.0 - azM);
  d = mix(1.0, d, k);
  col *= d * mix(wf, mix(vec3(1.0), wf, 0.3), azM);
  gWallNrm = n * k; gWallR = mix(0.6, clamp(r, 0.74, 1.0), k);   // lime and old paint stay matte
  return d;
}
// Tangent frame from screen-space derivatives (no tangent attribute needed).
mat3 roofTBN(vec3 N, vec3 p, vec2 uv) {
  vec3 dp1 = dFdx(p), dp2 = dFdy(p); vec2 du1 = dFdx(uv), du2 = dFdy(uv);
  vec3 dp2p = cross(dp2, N), dp1p = cross(N, dp1);
  vec3 T = dp2p * du1.x + dp1p * du2.x, B = dp2p * du1.y + dp1p * du2.y;
  float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  return mat3(T * im, B * im, N);
}
float bh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float bn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(bh(i), bh(i+vec2(1,0)), f.x), mix(bh(i+vec2(0,1)), bh(i+vec2(1,1)), f.x), f.y); }
float aab(vec2 p, vec2 lo, vec2 hi, vec2 w){ vec2 a = smoothstep(lo - w, lo + w, p) * (1.0 - smoothstep(hi - w, hi + w, p)); return a.x * a.y; }
// A thin bar (half-width h) at distance d from its centre line, box-filtered over the pixel's footprint p: a bar
// thinner than a pixel stays a 1-pixel line at its true weight instead of breaking into dashes; once the bars of a
// grid sp apart close up on screen it settles on their average cover (no moire).
vec2 barF(vec2 d, vec2 h, vec2 p, vec2 sp) {
  p = max(p, vec2(1e-4));
  vec2 c = clamp((min(d + 0.5 * p, h) - max(d - 0.5 * p, -h)) / p, 0.0, 1.0);
  return mix(c, clamp(2.0 * h / sp, 0.0, 1.0), smoothstep(0.3, 0.65, p / sp));
}
float gGlass = 0.0; vec3 gEmit = vec3(0.0); float gHeight = 0.0; float gBump = 0.0; float gRough = -1.0;
// Recessed openings: coverage, sun visibility through the opening, ambient occlusion, face hit (0 back,
// 1 jamb, 2 head/sill) and its world normal.
float gRecess = 0.0, gRecessVis = 1.0, gRecessAO = 1.0, gRecessFace = 0.0; vec3 gRecessN = vec3(0.0, 1.0, 0.0);
// A room seen through a window (interior mapping). q: metres from the window's centre line / above the room
// floor, on the glass plane; d: view direction in wall space (x along the wall, y up, z into the room).
vec3 room(vec2 q, vec3 d, float hw, float rs) {
  float depth = 3.2 + rs * 2.5, ceil_ = 2.85;
  d.z = max(d.z, 0.05);
  float tx = ((d.x > 0.0 ? hw : -hw) - q.x) / d.x;
  float ty = ((d.y > 0.0 ? ceil_ : 0.0) - q.y) / d.y;
  float tz = depth / d.z;
  float t = min(min(tx, ty), tz);
  vec3 h = vec3(q, 0.0) + d * t;
  vec3 wallC = mix(vec3(0.82, 0.78, 0.7), vec3(0.62 + 0.3 * fract(rs * 7.1), 0.6 + 0.25 * fract(rs * 3.7), 0.55 + 0.3 * fract(rs * 5.3)), 0.5);
  vec3 c;
  if (t == tz) {
    c = wallC;
    // a picture on the back wall, a dark piece of furniture below it
    float pic = step(abs(h.x - (fract(rs * 9.0) - 0.5) * hw), 0.45) * step(abs(h.y - 1.6), 0.32);
    c = mix(c, mix(wallC * 0.55, vec3(0.3 + 0.25 * fract(rs * 11.0), 0.3 + 0.15 * fract(rs * 17.0), 0.28 + 0.2 * fract(rs * 13.0)), 0.5), pic);   // muted framed print (bright purples read as glitches)
    float furn = step(h.y, 0.85 + 0.9 * step(0.6, fract(rs * 5.0))) * step(abs(h.x - (fract(rs * 3.0) - 0.5) * hw * 0.6), hw * 0.55);
    c = mix(c, vec3(0.28, 0.21, 0.16), furn);
  } else if (t == ty) {
    c = d.y > 0.0 ? vec3(0.85) : vec3(0.42, 0.3, 0.2) * (0.85 + 0.15 * step(0.5, fract(h.x * 5.0)));
  } else {
    c = wallC * 0.82;
  }
  return c * exp(-h.z * 0.22);
}
// The interior tiles of a shop wall (Acc.shopCode): A left of the split, B right of it (u in metres).
float shopTile(float code, float u) {
  float c = floor(code + 0.5) - 1.0;
  float A = mod(c, 32.0), B = mod(floor(c / 32.0), 32.0), S = floor(c / 1024.0) * 0.1;
  return (S > 0.0 && u > S) ? B : A;
}
// A real shop behind the glass (interior mapping on an open-licence photo, tools/bake-shop-interiors.mjs): the back
// wall is the photo, the side walls and floor its own average colour shaded, a bright ceiling with light strips.
// q, d as room(); tile: atlas index; mpp: metres per pixel on the glass (picks the photo's mip).
vec3 shopRoom(vec2 q, vec3 d, float hw, float tile, float mpp) {
  float depth = 3.0, ceil_ = 2.9;
  d.z = max(d.z, 0.05);
  float tx = ((d.x > 0.0 ? hw : -hw) - q.x) / d.x;
  float ty = ((d.y > 0.0 ? ceil_ : 0.0) - q.y) / d.y;
  float tz = depth / d.z;
  float t = min(min(tx, ty), tz);
  vec3 h = vec3(q, 0.0) + d * t;
  float layer = ${INTERIOR_LAYER0}.0 + floor(tile / 16.0), k = mod(tile, 16.0);
  vec2 cell = vec2(mod(k, 4.0), floor(k / 4.0));
  // tile centre at the coarsest mip that is still this tile alone: its average colour
  vec3 avg = pow(textureLod(tFacade, vec3((cell + 0.5) / 4.0, layer), 8.0).rgb, vec3(2.2));
  vec3 c;
  if (t == tz) {
    vec2 uv = vec2(h.x / (2.0 * hw) + 0.5, 1.0 - clamp(h.y / ceil_, 0.0, 1.0));
    uv = clamp(uv, 0.0, 1.0);
    vec2 auv = (cell + (8.0 + uv * 240.0) / 256.0) / 4.0;
    float lod = clamp(log2(max(mpp * (1.0 + depth * 0.4) * 240.0 / (2.0 * hw), 1e-3)), 0.0, 5.0);
    c = pow(textureLod(tFacade, vec3(auv, layer), lod).rgb, vec3(2.2));
  } else if (t == ty) {
    // ceiling: white with two light strips; floor: the shop's own tone, darker
    c = d.y > 0.0 ? vec3(0.42) + vec3(0.45) * (1.0 - smoothstep(0.08, 0.14, abs(fract(h.z * 0.5) - 0.5))) : avg * 0.5;
  } else {
    c = mix(avg, vec3(0.6), 0.2) * 0.6;
  }
  return c * exp(-h.z * 0.12);
}`)
      .replace('#include <clipping_planes_fragment>', `vSpec = floor(vSpecRaw + 0.5); vFac = vec4(vFacRaw.xy, floor(vFacRaw.z * 65536.0 + 0.5) / 65536.0, floor(vFacRaw.w + 0.5));
#include <clipping_planes_fragment>`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 dF = fwidth(vF) * 0.75 + 0.0015;
vec2 gFx = dFdx(vF), gFy = dFdy(vF);   // (taken here, in uniform flow: the scans are sampled with explicit gradients)
{
  float style = vFac.w;
  bool isWall = abs(vWn.y) < 0.5 && style < 9.5;
  if (isWall) {
    float len = vFac.x, height = vFac.y, seed = vFac.z;
    float u = vF.x, v = vF.y;
    bool party = style > 5.5 && style < 6.5;
    bool industrial = style > 2.5 && style < 3.5;
    bool canopy = style > 3.5 && style < 4.5;
    bool pomb = style > 4.5 && style < 5.5;
    bool blk = style > 0.5 && style < 2.5;        // 1950s-80s "prédio" (1) or modern block (2)
    bool modern = style > 1.5 && style < 2.5;
    bool shed = industrial && (height < 6.5 || len < 12.0);   // sheet-metal shed; else a cannery hall
    float gk = mod(vSpec.w + 0.01, 10.0) - 0.01, azK = floor((vSpec.w + 0.01) / 10.0);   // ground kind; azulejo cladding (x10)
    bool arcadeW = gk > 2.5;
    bool shop = arcadeW ? true : gk > 1.5 ? false : gk > 0.5 ? true : vW2.z > 0.5;
    bool eave = vW2.w > 0.5;
    vec3 sg = storeyGrid(height, pomb, shop, vSpec.y);
    if (arcadeW && v < sg.x) discard;   // ground floor = the arcade (landmarks/arcade.ts), set back behind its arches
    vec3 wall = diffuseColor.rgb;
    // ---- the surface: photo-scanned render (Poly Haven), as light/shade around each building's own colour ----
    // Wall metres -> scan tiles at the scan's real size, mirrored / offset / scaled a little per building, image up =
    // wall up (drips run down). Explicit gradients: no sparkle where the wall turns away or recedes.
    float fl0 = fract(seed * 5.77) < 0.5 ? -1.0 : 1.0;
    float sc0 = 1.0 + 0.14 * (fract(seed * 3.1) - 0.5);
    vec2 wq = vec2(u * fl0, -v) / sc0, wgx = vec2(gFx.x * fl0, -gFx.y) / sc0, wgy = vec2(gFy.x * fl0, -gFy.y) / sc0;
    // lime render on the old houses and the Pombaline fronts (2 m scan); smoother cement render on the blocks
    Fx fxA = fxSample(wq / 2.0 + vec2(seed * 7.31, seed * 3.7), blk ? 4.0 : 0.0, wgx / 2.0, wgy / 2.0);
    float pd = mix(1.0, fxA.d, blk ? 1.6 : 1.5);
    vec2 pn = fxA.n * (blk ? 1.0 : 1.6);
    float pr = fxA.r;
    // Old whitewash in slow patches (the weathered scan: mould, rust-yellow runs, cracks), more on the old fronts.
    float age = modern ? 0.1 : blk ? 0.35 : industrial ? 0.9 : 0.5 + 0.5 * fract(seed * 11.3);
    float wmN = bn(vec2(u, v) * 0.16 + seed * 23.0) * 0.65 + bn(vec2(u, v) * 0.55 + seed * 7.0) * 0.35;
    float wmK = smoothstep(0.36, 0.74, wmN) * age;
    if (wmK > 0.003) {
      // read a couple of mips softer: the stains and runs without the scan's fine speckle (which reads as stipple)
      Fx fxW = fxSample(wq / 3.0 + vec2(seed * 3.17, seed * 9.1), 1.0, wgx * 0.9, wgy * 0.9);
      pd = mix(pd, mix(1.0, fxW.d, 0.6), wmK); pn = mix(pn, fxW.n * 0.8, wmK); pr = mix(pr, fxW.r, wmK);
    }
    gWallN = 1.0;
    // Weathering (all of it broad and soft: nothing here is fine enough to alias). Patches: repainted, sun-bleached
    // or yellowed whitewash (two scales, per building). Applied over the paint bands too, further down.
    float mac = bn(vBwp.xz * 0.045 + v * 0.06 + seed * 13.0) * 0.6 + bn(vec2(u, v) * 0.32 + seed * 5.0) * 0.4;
    vec3 wf = vec3(0.92 + 0.14 * mac) * mix(vec3(1.0), vec3(1.0, 0.97, 0.89), smoothstep(0.55, 0.85, mac) * 0.55);
    // Rising damp: a darker, slightly green-brown band at the foot of the wall with a ragged top edge.
    float dampTop = 0.45 + 0.6 * bn(vec2(u * 1.3 + seed * 40.0, 1.0)) + 0.2 * bn(vec2(u * 7.0, seed * 9.0));
    float damp = 1.0 - smoothstep(dampTop - 0.3, dampTop + 0.04, v);
    wf *= mix(vec3(1.0), vec3(0.7, 0.69, 0.62), damp * 0.75 * (0.5 + 0.5 * age));
    wf *= 0.8 + 0.2 * smoothstep(0.0, 1.0, v);                           // splash grime right at the pavement
    float streak = bn(vec2(u * 2.3 + seed * 31.0, 0.5)) * smoothstep(height - 4.0, height - 0.5, v);
    wf *= 1.0 - 0.2 * smoothstep(0.55, 0.9, streak);                     // rain streaks under the cornice
    float nearK = 1.0 - smoothstep(0.006, 0.03, max(dF.x, dF.y));        // hairline cracks: only near (they'd shimmer)
    // Rain-washed streaks down the whole front on the older walls (darker where water runs, from the top down).
    if (style > 4.5 || style < 0.5) {
      float wash = smoothstep(0.58, 0.9, bn(vec2(u * 2.6 + seed * 17.0, v * 0.07 + seed))) * (0.35 + 0.65 * smoothstep(0.0, height, v));
      wf *= 1.0 - 0.15 * wash;
    }
    // Old repairs: a patch of newer render a shade off, its own piece of the scan (the texture breaks at its edge
    // like a real patch) and a hair proud of the wall.
    float gPlH = 0.0, rpM = 0.0, rpK = 0.0;
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      if (bh(vec2(seed * 13.0, fk + 0.5)) < 0.4) continue;
      vec2 c0 = vec2(bh(vec2(seed * 31.0, fk)) * len, 0.4 + bh(vec2(fk, seed * 17.0)) * max(height - 1.2, 0.5));
      vec2 hs = vec2(0.25 + 0.8 * bh(vec2(seed * 7.0 + fk, 3.0)), 0.18 + 0.5 * bh(vec2(fk * 5.0, seed * 3.0)));
      vec2 pq = abs(vec2(u, v) - c0) - hs;
      float ew = max(0.015, max(dF.x, dF.y));
      float pm = 1.0 - smoothstep(-ew, ew, max(pq.x, pq.y) + (bn(vec2(u, v) * 2.7 + fk * 7.0) - 0.5) * 0.16);
      wf *= mix(1.0, bh(vec2(seed * 3.3, fk * 9.1)) < 0.5 ? 1.04 : 0.95, pm);
      if (pm > rpM) { rpM = pm; rpK = fk; }
      gPlH += pm * 0.0025;
    }
    if (rpM > 0.003) {
      Fx fxR = fxSample(wq / 2.0 + vec2(0.37 + rpK * 0.29, 0.61 + seed), blk ? 4.0 : 0.0, wgx / 2.0, wgy / 2.0);
      pd = mix(pd, mix(1.0, fxR.d, 0.7), rpM); pn = mix(pn, fxR.n * 0.8, rpM);
    }
    // Paint flaking off at the foot (the peeling scan): the grey render shows through where the paint has gone,
    // in ragged stretches along the older walls. Its mask comes from the (mip-filtered) scan: nothing to alias.
    float flW = (1.0 - smoothstep(0.2, 0.75 + 0.8 * bn(vec2(u * 0.9 + seed * 9.0, 2.0)), v)) * smoothstep(0.4, 0.72, bn(vec2(u * 0.4 + seed * 31.0, 0.5))) * smoothstep(0.3, 0.7, age);
    float flake = 0.0, flD = 1.0;
    if (flW > 0.003) {
      Fx fxP = fxSample(wq / 1.1 + vec2(seed * 1.7, 0.31), 2.0, wgx / 1.1, wgy / 1.1);
      flake = flW * (1.0 - smoothstep(0.5, 0.95, fxP.d));
      flD = fxP.d;
      pn = mix(pn, fxP.n * 1.2, flW); pr = mix(pr, fxP.r, flW);
    }
    // Glazed tile cladding (azulejos) where the street photos show it: 14 cm tiles, pale grout, a glossy face.
    float azM = 0.0, azR = 0.2;
    if (azK > 0.5) {
      vec2 tq = vec2(u, v) / 0.14, ti = floor(tq), tf = fract(tq);
      float ed = min(min(tf.x, 1.0 - tf.x), min(tf.y, 1.0 - tf.y));
      float gw = max(dF.x, dF.y) / 0.14;
      float grout = mix(1.0 - smoothstep(0.02 - gw, 0.02 + gw, ed), 0.08, smoothstep(0.08, 0.25, gw));   // far: its average
      float tv = bh(ti + seed * 13.0);
      vec3 az;
      if (azK < 1.5) {
        // blue and white pattern tiles: a four-petal rosette over 2 x 2 tiles, quarter rosettes and a ring at the corners
        vec2 m2 = fract(tq * 0.5) * 2.0 - 1.0;
        float r = length(m2), an = atan(m2.y, m2.x);
        float aw = max(dF.x, dF.y) / 0.14 * 2.0 + 0.02;
        float petal = 1.0 - smoothstep(0.07, 0.07 + aw, abs(r - 0.5 - 0.2 * cos(an * 4.0)));
        float ctr = 1.0 - smoothstep(0.14, 0.14 + aw, r);
        float cd = length(abs(m2) - 1.0);
        float cor = 1.0 - smoothstep(0.28, 0.28 + aw, cd);
        float ring = 1.0 - smoothstep(0.03, 0.03 + aw, abs(cd - 0.42));
        az = mix(vec3(0.8, 0.79, 0.74), vec3(0.018, 0.055, 0.3), clamp(max(max(petal, ctr), max(cor, ring)), 0.0, 1.0));   // cobalt on white (linear)
      } else if (azK < 2.5) az = vec3(0.016, 0.2, 0.09);  // green, ~#227c55
      else az = vec3(0.014, 0.1, 0.036);                    // dark bottle green, the photo's ~#1f5a35
      az *= 0.9 + 0.16 * tv;
      azM = 1.0;
      wall = mix(az, vec3(0.6, 0.59, 0.56), grout);
      gPlH = (1.0 - grout) * 0.003 + (azK > 1.5 ? smoothstep(0.0, 0.2, ed) * 0.004 : 0.0);   // relief tiles: domed faces
      azR = mix(0.1 + 0.12 * tv, 0.9, grout);
      flake = 0.0;
    }
    vec3 col = wall;
    // dressed stone (cantaria): its own scan, applied with the render's further down; stoneM = how much is stone
    vec3 stone = vec3(0.79, 0.76, 0.69);
    float stoneM = 0.0, metalM = 0.0;
    float surfD = 1.0; bool surfDone = false;
    float frameMask = 0.0;
    if (canopy) {
      col *= 0.9 + 0.1 * bn(vec2(u, v) * 0.6 + seed * 9.0);
    } else if (party) {
      // A blank gable / party wall ("empena"): plain whitewash like the rest of the house, the painted barra
      // at the foot and a coping band at the top, as on VRSA's real side walls (not bare grey concrete).
      col *= 1.04 + 0.06 * bn(vec2(u, v) * 0.6 + seed * 9.0);
      col = mix(col, pomb ? vec3(0.4, 0.41, 0.4) : vTrim, aab(vec2(0.5, v), vec2(0.0, -1.0), vec2(1.0, 0.85), dF));
      col = mix(col, vec3(0.9, 0.89, 0.85), aab(vec2(0.5, v), vec2(0.0, height - 0.12), vec2(1.0, height + 1.0), dF));
      col *= 1.0 - 0.25 * aab(vec2(0.5, v), vec2(0.0, height - 0.2), vec2(1.0, height - 0.12), dF);
    } else if (shed) {
      // Sheet-metal shed: corrugated fibre-cement / steel panels over a block plinth, one roller door per front.
      // The 20 cm ribs (and the door's 14 cm slats) fade to their average once a few pixels wide: drawn sharp they
      // were a moire / stipple over the whole wall from any distance.
      float rib = abs(fract(u * 5.0) - 0.5);
      float ribK = 1.0 - smoothstep(0.012, 0.04, dF.x);
      vec3 sheet = mix(diffuseColor.rgb, vec3(0.74, 0.76, 0.76), 0.55) * (0.9 + 0.1 * bn(vec2(u * 0.3, v * 0.2) + seed * 7.0));
      sheet *= mix(0.94, 0.86 + 0.14 * smoothstep(0.1, 0.3, rib), ribK);
      sheet *= 1.0 - 0.18 * smoothstep(0.6, 0.95, bn(vec2(u * 0.7 + seed * 3.0, v * 0.08)));   // rust / dirt runs
      float plinth = aab(vec2(0.5, v), vec2(0.0, -1.0), vec2(1.0, 1.1), dF);
      col = mix(sheet, col * 0.85, plinth);
      metalM = 1.0 - plinth;
      gHeight = step(1.1, v) * rib * 0.02 * ribK;
      gWallNs = 0.25;
      if (len > 7.0) {
        float dw = min(4.0, len * 0.3) * 0.5, dh = min(4.2, height - 0.9);
        float door = aab(vec2(u, v), vec2(len * 0.5 - dw, 0.0), vec2(len * 0.5 + dw, dh), dF);
        vec3 dc = vec3(0.58, 0.6, 0.6) * mix(0.94, 0.88 + 0.12 * step(0.5, fract(v * 7.0)), 1.0 - smoothstep(0.01, 0.03, dF.y));
        metalM = max(metalM, door);
        col = mix(col, dc, door);
        col *= 1.0 - 0.4 * aab(vec2(u, v), vec2(len * 0.5 - dw - 0.08, 0.0), vec2(len * 0.5 + dw + 0.08, dh + 0.1), dF) * (1.0 - door);
      }
    } else {
      // ---- bands: plinth, corners, string courses, cornice/coping ----
      float top = height;
      if (pomb) {
        float soco = 0.0;
        if (sg.z > 0.5) { soco = aab(vec2(0.5, v), vec2(0.0, -1.0), vec2(1.0, 1.0), dF); col = mix(col, stone, soco); }   // stone plinth (soco)
        else col = mix(col, vec3(0.4, 0.41, 0.4), aab(vec2(0.5, v), vec2(0.0, -1.0), vec2(1.0, 0.85), dF));   // single-storey: grey barra RAL 7005
        float pil = 1.0 - smoothstep(0.55 - dF.x, 0.55 + dF.x, min(u, len - u));
        col = mix(col, stone, pil);                                                                // pilasters at the ends
        float sc = 0.0;
        for (int k = 1; k < 16; k++) { if (float(k) > sg.z + 0.5) break; float y = sg.x + float(k - 1) * sg.y - 0.08; if (y < top - 0.6) sc = max(sc, aab(vec2(0.5, v), vec2(0.0, y), vec2(1.0, y + 0.18), dF)); }
        col = mix(col, stone, sc);                                                                 // string courses
        float cor = aab(vec2(0.5, v), vec2(0.0, top - 0.5), vec2(1.0, top + 1.0), dF);
        col = mix(col, stone * 1.03, cor);                                                         // cornice
        stoneM = max(max(soco, pil), max(sc, cor));
        col *= 1.0 - 0.35 * aab(vec2(0.5, v), vec2(0.0, top - 0.62), vec2(1.0, top - 0.5), dF);         // its shadow line
      } else if (blk) {
        // Apartment block: a clad ground floor (stone, granite, glazed tile or a darker render), the concrete
        // floor slabs showing as pale bands, a plain white coping. No stone frames, no pilasters.
        if (sg.z > 0.5) {
          float clad = aab(vec2(0.5, v), vec2(0.0, -1.0), vec2(1.0, sg.x - 0.05), dF);
          float kind = fract(seed * 5.3);
          vec2 tsz = kind < 0.4 ? vec2(0.3, 0.15) : vec2(0.6, 0.4);
          vec2 tq = vec2(u, v) / tsz;
          vec2 tg = abs(fract(tq) - 0.5);
          // joints and the slab-to-slab shade, antialiased and faded to their average once the slabs get small
          vec2 jw = dF / tsz;
          float far = smoothstep(0.04, 0.12, max(jw.x, jw.y));
          float joint = max(smoothstep(0.475 - jw.x, 0.49 + jw.x, tg.x), smoothstep(0.475 - jw.y, 0.49 + jw.y, tg.y));
          float grout = kind < 0.75 ? 1.0 - 0.14 * mix(joint, 0.06, far) : 1.0;
          vec3 cl = vTrim * grout * (0.94 + 0.08 * mix(bh(floor(tq) + seed * 17.0), 0.5, far));
          col = mix(col, cl, clad);
          stoneM = clad * 0.8;
          col = mix(col, vec3(0.93, 0.92, 0.88), aab(vec2(0.5, v), vec2(0.0, sg.x - 0.05), vec2(1.0, sg.x + 0.22), dF));
          if (modern || fract(seed * 6.1) < 0.45) {
            float kS = clamp(floor((v - sg.x + 0.1) / sg.y + 0.5), 1.0, sg.z);
            float yS = sg.x + kS * sg.y - 0.1;
            float slab = yS < top - 0.4 ? aab(vec2(0.5, v), vec2(0.0, yS), vec2(1.0, yS + 0.22), dF) : 0.0;
            col = mix(col, modern ? vTrim : vec3(0.94, 0.93, 0.9), slab);
          }
        } else {
          col = mix(col, vTrim, aab(vec2(0.5, v), vec2(0.0, -1.0), vec2(1.0, 0.85), dF));
        }
        col = mix(col, vec3(0.94, 0.93, 0.9), aab(vec2(0.5, v), vec2(0.0, top - 0.05), vec2(1.0, top + 0.12), dF));
      } else if (industrial) {
        // Cannery hall: faded ochre barra and a white cornice band.
        col = mix(col, vec3(0.78, 0.6, 0.36), aab(vec2(0.5, v), vec2(0.0, -1.0), vec2(1.0, 1.0), dF));
        col = mix(col, vec3(0.93, 0.91, 0.86), aab(vec2(0.5, v), vec2(0.0, top - 0.45), vec2(1.0, top + 1.0), dF));
        col *= 1.0 - 0.3 * aab(vec2(0.5, v), vec2(0.0, top - 0.55), vec2(1.0, top - 0.45), dF);
      } else if (!industrial) {
        col = mix(col, vTrim, aab(vec2(0.5, v), vec2(0.0, -1.0), vec2(1.0, 0.85), dF));          // painted barra
        float corner = 1.0 - smoothstep(0.32 - dF.x, 0.32 + dF.x, min(u, len - u));
        col = mix(col, vTrim, corner * step(len, 80.0));
        if (eave) col = mix(col, vec3(0.95, 0.94, 0.9), aab(vec2(0.5, v), vec2(0.0, top - 0.3), vec2(1.0, top + 1.0), dF));
        else col = mix(col, vTrim, aab(vec2(0.5, v), vec2(0.0, top - 0.05), vec2(1.0, top + 0.12), dF)); // platibanda band
      }
      if (!eave) col = mix(col, vec3(0.9, 0.89, 0.85), aab(vec2(0.5, v), vec2(0.0, top + 0.48), vec2(1.0, top + 1.0), dF)); // parapet coping
      // where the paint has flaked off: the grey render underneath, with the peeling scan's own light and shade
      col = mix(col, vec3(0.55, 0.53, 0.5) * clamp(0.55 + 0.6 * flD, 0.55, 1.15), flake * 0.85 * (1.0 - stoneM));
      gPlH -= flake * 0.0025;

      // ---- window grid along the run ----
      vec3 bg = bayGrid(len, pomb, industrial, seed, vSpec.x);
      float sp = bg.x, count = bg.y, marg = bg.z;
      float uu = u - marg;
      float colI = floor(uu / sp);
      float fu = uu - colI * sp;
      bool inRange = count >= 1.0 && uu > 0.0 && uu < count * sp;
      float gH = sg.x, storey = sg.y;
      float fl = v < gH ? 0.0 : 1.0 + floor((v - gH) / storey);
      float floorBase = v < gH ? 0.0 : gH + (fl - 1.0) * storey;
      float fv = v - floorBase;
      bool below = fl < 0.5 ? gH <= height - 0.15 : fl < sg.z + 0.5;
      float cxw = sp * 0.5;
      float frame = 0.0, rail = 0.0, sign = 0.0, slab = 0.0;
      float hw = 0.55, sill = 1.0, wtop = 2.35;
      // The opening this fragment can look into: rect (u0, v0, u1, v1) in bay coordinates, recess depth and
      // kind (1 window, 2 door, 3 shop window). A shop's door is a deeper recess inside its shopfront.
      vec4 opR = vec4(0.0); float opD = 0.0, opK = 0.0; vec4 drR = vec4(0.0); bool french = false;
      if (inRange && below) {
        if (industrial) {
          // cannery rhythm: one tall window per 6 m bay, from 1.4 m up to under the cornice (absolute heights,
          // so one opening spans the hall's notional floors), with a round head painted in below
          hw = 1.05; sill = 1.4 - floorBase; wtop = min(height - 0.9, 7.5) - floorBase;
          if (!shed && wtop - sill > 1.5) {
            opR = vec4(cxw - hw, sill, cxw + hw, wtop); opD = 0.22; opK = 1.0;
            frame = aab(vec2(fu, fv), vec2(cxw - hw - 0.14, sill - 0.12), vec2(cxw + hw + 0.14, wtop + 0.14), dF);
          }
        } else if (fl < 0.5) {
          float isDoor = step(fract(seed * 91.3 + colI * 0.37), shop ? 0.4 : pomb ? 0.3 : 0.22);
          if (pomb && sg.z < 0.5 && !shop) isDoor = 1.0 - step(0.5, mod(colI, 2.0));   // single-storey plots: door + window
          if (shop) {
            hw = cxw - 0.3; sill = 0.45; wtop = 2.75;
            opR = vec4(0.3, 0.45, sp - 0.3, 2.75); opD = 0.2; opK = 3.0;
            if (isDoor > 0.5) drR = vec4(cxw - 0.55, 0.0, cxw + 0.55, 2.55);
            frame = aab(vec2(fu, fv), vec2(0.18, 0.0), vec2(sp - 0.18, 2.88), dF);
            // (no painted sign band over every shopfront: the dark strip with coloured 'lettering' squares matched no real
            //  shop; Diogo, 4 Dec 2026. Real signs are built per shop from photos.)
          } else if (isDoor > 0.5) {
            opR = vec4(cxw - 0.55, 0.0, cxw + 0.55, 2.5); opD = pomb ? 0.32 : 0.24; opK = 2.0;
            frame = aab(vec2(fu, fv), vec2(cxw - 0.72, 0.0), vec2(cxw + 0.72, 2.68), dF);
          } else {
            hw = pomb ? 0.6 : 0.55; sill = pomb ? 1.05 : 1.0; wtop = 2.45;
            opR = vec4(cxw - hw, sill, cxw + hw, wtop); opD = pomb ? 0.24 : 0.16; opK = 1.0;
            frame = aab(vec2(fu, fv), vec2(cxw - hw - 0.15, sill - 0.12), vec2(cxw + hw + 0.15, wtop + 0.15), dF);
          }
        } else {
          french = hasBalcony(fl, pomb, style, seed, vSpec.z, colI);
          hw = pomb ? 0.6 : blk ? 0.72 : 0.55; sill = french ? 0.12 : 0.95; wtop = min(pomb ? 2.55 : 2.4, storey - 0.4);
          if (modern) { hw = min(cxw - 0.3, 1.3); sill = 0.12; }
          opR = vec4(cxw - hw, sill, cxw + hw, wtop); opD = pomb ? 0.24 : 0.16; opK = 1.0;
          float fw = pomb ? 0.17 : 0.12;
          frame = aab(vec2(fu, fv), vec2(cxw - hw - fw, sill - fw), vec2(cxw + hw + fw, wtop + fw), dF);
          if (blk) {
            // apartment windows: a projecting concrete sill only, and the roller-shutter box ("caixa de estore")
            // across the head; a glazed balcony ("marquise") on some balcony bays: aluminium frames across the bay
            frame = aab(vec2(fu, fv), vec2(cxw - hw - 0.1, sill - 0.08), vec2(cxw + hw + 0.1, sill), dF) * step(0.5, sill);
            if (!modern) {
              float box = aab(vec2(fu, fv), vec2(cxw - hw - 0.04, wtop), vec2(cxw + hw + 0.04, wtop + 0.24), dF);
              col = mix(col, mix(col, vec3(0.95, 0.94, 0.91), 0.6) * (1.0 - 0.25 * aab(vec2(fu, fv), vec2(cxw - hw, wtop), vec2(cxw + hw, wtop + 0.03), dF)), box);
            }
            float marqR = fract(sin(colI * 3.3 + fl * 7.9 + seed * 51.0) * 2711.7);
            if (french && !modern && marqR < 0.4 + 0.3 * fract(seed * 8.3)) {
              opR = vec4(0.22, 1.0, sp - 0.22, storey - 0.3); opD = 0.9; opK = 4.0; hw = cxw - 0.22;
            }
          }
          // "orelhas": the Pombaline surround's ears at the top corners, and a projecting cap
          if (pomb) frame = max(frame, aab(vec2(fu, fv), vec2(cxw - hw - fw - 0.1, wtop - 0.05), vec2(cxw + hw + fw + 0.1, wtop + fw + 0.08), dF));
          if (french && !(vSpec.z > 127.5 && mod(vSpec.z, 2.0) > 0.5)) {
            float y1 = 1.05;
            slab = aab(vec2(fu, fv), vec2(cxw - hw - 0.35, -0.05), vec2(cxw + hw + 0.35, 0.12), dF);
            // balusters, 8 a metre, ~2.7 cm: antialiased by their size on screen and faded to their average cover once
            // thinner than a pixel (un-filtered they broke up into white / dark sparkle a few metres off: Diogo's clip, 3 Dec)
            float bw = dF.x * 16.0, bx = abs(fract(fu * 8.0) - 0.5) * 2.0;
            float bars = mix(1.0 - smoothstep(0.11 - bw, 0.11 + bw, bx), 0.22, smoothstep(0.06, 0.25, bw)) * aab(vec2(fu, fv), vec2(cxw - hw - 0.3, 0.12), vec2(cxw + hw + 0.3, y1), dF);
            float rails = aab(vec2(fu, fv), vec2(cxw - hw - 0.3, y1 - 0.06), vec2(cxw + hw + 0.3, y1), dF) + aab(vec2(fu, fv), vec2(cxw - hw - 0.3, 0.3), vec2(cxw + hw + 0.3, 0.34), dF);
            rail = clamp(bars + rails, 0.0, 1.0);
          }
        }
      }
      float opM = opK > 0.5 ? aab(vec2(fu, fv), opR.xy, opR.zw, dF) : 0.0;
      if (drR.z > drR.x) opM = max(opM, aab(vec2(fu, fv), drR.xy, drR.zw, dF));
      if (industrial && opK > 0.5) {
        // the round head, antialiased by its size on screen (a fixed 2 cm edge broke up into noise from afar)
        vec2 ac = vec2(cxw, opR.w - hw); float aw = max(0.02, max(dF.x, dF.y)), ra = length(vec2(fu, fv) - ac), up = smoothstep(ac.y - dF.y, ac.y + dF.y, fv);
        opM *= 1.0 - up * smoothstep(hw - aw, hw + aw, ra);
        frame *= 1.0 - up * smoothstep(hw + 0.14 - aw, hw + 0.14 + aw, ra);
      }
      frameMask = clamp(frame - opM, 0.0, 1.0);
      vec3 frameCol = pomb ? stone : industrial ? vec3(0.93, 0.91, 0.86) : blk ? vec3(0.9, 0.89, 0.85) : mix(vec3(0.95, 0.94, 0.9), vTrim, step(0.5, fract(seed * 4.3)));
      col = mix(col, frameCol, frameMask);
      if (pomb) stoneM = max(stoneM * (1.0 - opM), frameMask);
      // Hairline cracks running off a corner of some openings' heads into the plaster (seen only near).
      if (inRange && below && opK > 0.5 && nearK > 0.0 && azM < 0.5) {
        float cr = fract(sin(colI * 7.7 + fl * 3.3 + seed * 63.0) * 4271.3);
        if (cr < 0.35) {
          float sx = cr < 0.175 ? -1.0 : 1.0;
          vec2 o = vec2(cxw + sx * (hw + 0.2), opR.w + 0.2);
          vec2 dir = normalize(vec2(sx * 0.55, 1.0));
          vec2 q = vec2(fu, fv) - o;
          float s = dot(q, dir), dd = dot(q, vec2(-dir.y, dir.x));
          float Lc = 0.35 + 0.6 * fract(cr * 37.0);
          float jag = (bn(vec2(s * 9.0, cr * 50.0)) - 0.5) * 0.07 + (bn(vec2(s * 31.0, cr * 20.0)) - 0.5) * 0.02;
          float wdt = 0.0025 * (1.0 - s / Lc) + 0.001, aa = max(dF.x, dF.y);
          float cl = (1.0 - smoothstep(wdt, wdt + aa, abs(dd - jag))) * step(0.0, s) * step(s, Lc) * min(1.0, 2.0 * wdt / aa + 0.2) * nearK;
          col *= 1.0 - 0.45 * cl * (1.0 - frameMask);
        }
      }
      gWallNs = 1.0 - 0.5 * frameMask;                                         // dressed surrounds are smoother
      // Dirt washed down from the sills: streaks under upper-floor windows.
      if (inRange && below && !industrial && fl > 0.5) {
        float under = (1.0 - smoothstep(hw + 0.02, hw + 0.24, abs(fu - cxw))) * step(fv, sill - 0.1) * (1.0 - smoothstep(0.0, 1.7, sill - 0.1 - fv));
        float st = smoothstep(0.35, 0.85, bn(vec2(fu * 11.0 + colI * 3.1 + seed * 17.0, fv * 0.15)));
        col *= mix(vec3(1.0), vec3(0.66, 0.64, 0.6), under * st * (1.0 - frameMask));
      }
      col = mix(col, stone * 0.85, slab);
      stoneM = max(stoneM, slab);
      if (french) col *= 1.0 - 0.3 * aab(vec2(fu, fv), vec2(cxw - hw - 0.35, -0.45), vec2(cxw + hw + 0.35, -0.05), dF); // slab shadow
      col = mix(col, vec3(0.12, 0.13, 0.14), clamp(sign, 0.0, 1.0) * 0.9);
      gWallNs *= 1.0 - 0.75 * clamp(sign, 0.0, 1.0);
      // Shop signs light up after dark: lettering-like bands in one of a few sign colours.
      if (sign > 0.01) {
        float hue = fract(seed * 7.31 + colI * 0.13);
        vec3 signCol = hue < 0.25 ? vec3(1.0, 0.25, 0.3) : hue < 0.5 ? vec3(0.2, 0.75, 1.0) : hue < 0.75 ? vec3(1.0, 0.78, 0.35) : vec3(0.45, 1.0, 0.55);
        float lw = dF.x * 2.7;
        float letters = mix(smoothstep(0.35 - lw, 0.35 + lw, fract(fu * 2.7 + seed * 5.0)), 0.65, smoothstep(0.1, 0.3, lw)) * (1.0 - smoothstep(0.15 - dF.y, 0.15 + dF.y, abs(fv - 3.22)));
        gEmit += signCol * clamp(sign, 0.0, 1.0) * (0.25 + 2.6 * letters) * uNight;
        col = mix(col, signCol * 0.5, clamp(sign, 0.0, 1.0) * letters * 0.6);
      }

      surfD = fxSurface(col, pd, pn, pr, stoneM, metalM, azM, wf, wq, wgx, wgy, seed);
      surfDone = true;

      // ---- the opening: a real recess in the thick wall, seen in parallax ----
      // March the view ray from the wall plane into the box behind the opening: it lands on the back (glass,
      // door leaf, blind) or on a reveal (jamb, head, sill). Then trace the sun back out through the opening,
      // so heads and jambs cast exact shadows into it; deep corners get less sky (lighting hooks below).
      if (opM > 0.001) {
        vec4 R = opR; float D = opD, K = opK;
        if (drR.z > drR.x && fu > drR.x && fu < drR.z && fv < drR.w) { R = drR; D = 0.26; K = 2.0; }
        vec3 Tw = vec3(vW2.x, 0.0, vW2.y), Nw = normalize(vWn);
        vec3 Vw = normalize(vBwp - cameraPosition);
        vec3 d = vec3(dot(Vw, Tw), Vw.y, -dot(Vw, Nw));
        d.z = max(d.z, 0.03);
        vec2 p0 = clamp(vec2(fu, fv), R.xy, R.zw);
        float tb = D / d.z;
        float tx = abs(d.x) > 1e-4 ? ((d.x > 0.0 ? R.z : R.x) - p0.x) / d.x : 1e9;
        float ty = abs(d.y) > 1e-4 ? ((d.y > 0.0 ? R.w : R.y) - p0.y) / d.y : 1e9;
        float far = smoothstep(0.03, 0.12, max(dF.x, dF.y));               // far off: no parallax, rooms melt
        float th = max(min(min(tx, ty), tb), 0.0);
        float face = (th >= tb - 1e-4 || far > 0.5) ? 0.0 : (tx < ty ? 1.0 : 2.0);   // 0 back, 1 jamb, 2 head/sill
        vec3 H = face < 0.5 ? (far > 0.5 ? vec3(p0, D) : vec3(p0 + d.xy * tb, D)) : vec3(p0 + d.xy * th, d.z * th);
        H.xy = clamp(H.xy, R.xy, R.zw);
        vec3 hn = face < 0.5 ? Nw : face < 1.5 ? Tw * (d.x > 0.0 ? -1.0 : 1.0) : vec3(0.0, d.y > 0.0 ? -1.0 : 1.0, 0.0);
        vec3 Lw = normalize(uSunDir);
        vec3 L = vec3(dot(Lw, Tw), Lw.y, dot(Lw, Nw));
        float vis = 0.0;
        if (L.z > 0.02) {
          float s = H.z / L.z;
          vis = aab(H.xy + L.xy * s, R.xy, R.zw, vec2(0.004 + 0.02 * s));
        }
        float edge = min(min(H.x - R.x, R.z - H.x), min(H.y - R.y, R.w - H.y));
        float ao = mix(1.0, 0.55, clamp(H.z / max(D, 1e-3), 0.0, 1.0)) * (face < 0.5 ? 0.72 + 0.28 * smoothstep(0.0, 0.2, edge) : 1.0);
        gRecess = opM; gRecessVis = vis; gRecessAO = ao; gRecessN = hn; gRecessFace = face;
        float rs = fract(sin(colI * 4.1 + fl * 17.7 + seed * 91.0) * 1753.3);
        vec3 rc;
        if (face > 0.5) {
          // reveals: dressed stone on Pombaline fronts and round doors, plaster otherwise; sills are stone
          rc = (pomb || K > 1.5) ? stone * 0.95 : wall * 0.98;
          if (face > 1.5 && d.y < 0.0) rc = K > 2.5 ? vec3(0.55) : stone * 1.02;
          rc *= surfD * wf;
        } else if (K > 1.5 && K < 2.5) {
          // door leaf: framed panels in painted wood; a shop's door is glass in a dark metal frame
          vec2 q = H.xy - R.xy, sz = R.zw - R.xy;
          vec3 doorCol = mix(vec3(0.3, 0.2, 0.13), mix(vec3(0.16, 0.27, 0.4), vec3(0.2, 0.32, 0.22), step(0.5, fract(seed * 23.0))), step(0.55, fract(seed * 17.3)));
          // Pombaline zone (2019 rules): doors bottle green RAL 6007; the 2008 rules also allowed red-brown RAL 3009
          if (pomb) doorCol = fract(seed * 17.3) < 0.8 ? vec3(0.1, 0.17, 0.11) : vec3(0.3, 0.12, 0.1);
          float leafs = sz.x > 1.0 ? 2.0 : 1.0;
          float lx = fract(q.x / sz.x * leafs);
          float pnl = aab(vec2(lx, q.y), vec2(0.18, 0.22), vec2(0.82, sz.y * 0.48), vec2(0.01)) + aab(vec2(lx, q.y), vec2(0.18, sz.y * 0.56), vec2(0.82, sz.y - 0.25), vec2(0.01));
          float split = 1.0 - (1.0 - smoothstep(0.004, 0.012, abs(q.x - sz.x * 0.5))) * step(1.5, leafs) * 0.7;
          // (the wood grain fades to its average before it is fine enough to stipple)
          rc = doorCol * (0.86 + 0.16 * pnl) * split * (0.92 + 0.08 * mix(bn(q * vec2(2.0, 30.0) + seed), 0.5, smoothstep(0.004, 0.015, dF.y)));
          if (shop) {
            float gl = aab(q, vec2(0.08), sz - vec2(0.08, 0.1), vec2(0.004));
            rc = mix(vec3(0.18, 0.18, 0.19), vec3(0.02), gl);
            gGlass = gl * opM;
            gEmit += mix(vec3(0.75, 0.7, 0.62) * 0.25 * uDay, vec3(1.0, 0.85, 0.65) * 1.8, uNight) * gl * opM;
          }
        } else {
          // glass in its sash, glazing bars (many small panes on the Pombaline sashes), a blind, a room behind
          vec2 q = H.xy;
          bool shopFloor = K > 2.5 && K < 3.5;
          bool marq = K > 3.5;
          float sw = shopFloor ? 0.05 : 0.065;
          float gl = aab(q, R.xy + sw, R.zw - sw, vec2(0.003));
          float bars = 0.0;
          if ((marq || (industrial && !shed))) {
            // aluminium marquise panels / the cannery's small iron panes
            vec2 sz = R.zw - R.xy, rq = (q - R.xy) / sz;
            vec2 cr = marq ? vec2(max(2.0, floor(sz.x / 0.75)), 1.0) : vec2(3.0, floor(sz.y / 0.6));
            vec2 g2 = abs(fract(rq * cr + 0.5) - 0.5) * sz / cr;
            // box-filtered by their size on screen (drawn with fixed edges, the cannery's iron panes broke up into
            // noise blobs from any distance)
            vec2 b2 = barF(g2, vec2(0.0275, 0.017), dF, sz / cr);
            bars = b2.x + (cr.y > 1.5 ? b2.y : 0.0);
            if (marq) bars += barF(vec2(abs(q.y - (R.y + 0.45))), vec2(0.0275), dF.yy, sz.yy).x;
            // round head on the cannery windows: wall above the arch
            bars = clamp(bars, 0.0, 1.0);
          } else if (!shopFloor && !industrial) {
            vec2 sz = R.zw - R.xy, rq = (q - R.xy) / sz;
            vec2 cr = pomb ? vec2(4.0, french ? 5.0 : 4.0) : vec2(2.0, 1.0);
            vec2 g2 = abs(fract(rq * cr + 0.5) - 0.5) * sz / cr;
            // glazing bars (~3 cm), box-filtered by their on-screen size (they came out as broken dashes at a distance)
            vec2 gb = barF(g2, vec2(0.016), dF, sz / cr);
            bars = gb.x + (cr.y > 1.5 ? gb.y : 0.0);
            if (!pomb) bars += barF(vec2(abs(q.y - (R.y + sz.y * 0.72))), vec2(0.02), dF.yy, sz.yy).x;
            bars = clamp(bars, 0.0, 1.0);
          }
          vec3 sashCol = shopFloor ? vec3(0.22, 0.22, 0.23) : pomb ? mix(vec3(0.93, 0.92, 0.88), vec3(0.11, 0.19, 0.13), step(0.2, fract(seed * 5.1)))
            : industrial ? vec3(0.2, 0.24, 0.22) : modern ? vec3(0.22, 0.23, 0.24) : mix(vec3(0.92), vec3(0.36, 0.27, 0.2), step(0.6, fract(seed * 2.7)));
          float blind = 0.0;   // roller blinds ("persianas") on the modern ones
          if (!pomb && !shopFloor && !industrial) {
            float drop = fract(sin(colI * 12.9898 + fl * 78.233 + seed * 437.0) * 43758.5);
            blind = step(R.w - drop * drop * (R.w - R.y), q.y) * (modern ? 0.0 : blk ? 1.0 : step(0.35, fract(seed * 3.3 + 0.2)));
          }
          vec3 blindCol = mix(vec3(0.8, 0.76, 0.68), vec3(0.56, 0.46, 0.36), step(0.6, fract(seed * 5.7)));
          vec3 rcol = shopFloor && vW2.z > 0.5
            ? shopRoom(vec2(q.x - cxw, q.y), d, max(hw + 0.4, 1.2), shopTile(vW2.z, u), max(dF.x, dF.y))
            : room(vec2(q.x - cxw, q.y), d, max(hw + 0.4, 1.2), rs);
          if (shopFloor && vW2.z < 0.5) rcol = mix(rcol, vec3(0.9, 0.85, 0.75), 0.35);
          float curtain = step(0.45, fract(rs * 5.3)) * (1.0 - smoothstep(hw * 0.45, hw * 0.55, hw - abs(q.x - cxw))) * (shopFloor ? 0.0 : 1.0);
          float lit = step(rs, shopFloor ? 0.75 : 0.38) * uNight;
          vec3 lamp = mix(vec3(1.0, 0.72, 0.45), vec3(1.0, 0.92, 0.8), fract(rs * 7.0));
          vec3 inside = mix(mix(rcol, vec3(0.86, 0.82, 0.74), curtain), vec3(0.18, 0.17, 0.16), far);
          float g = gl * (1.0 - bars) * (1.0 - blind);
          gEmit += inside * ((shopFloor && vW2.z > 0.5 ? 0.62 : 0.32) * uDay * mix(0.6, 1.0, vis) + lit * (shopFloor ? 2.6 : 1.7) * lamp) * g * opM;   // shops keep their lights on by day
          rc = mix(sashCol, vec3(0.015), g);
          // 4.5 cm slats: antialiased, then their average (they made a moire across the blocks' windows)
          float slw = dF.y * 22.0, sl = fract(q.y * 22.0);
          float slat = mix(smoothstep(0.5 - slw, 0.5 + slw, sl) * (1.0 - smoothstep(1.0 - slw, 1.0, sl)), 0.5, smoothstep(0.15, 0.4, slw));
          rc = mix(rc, blindCol * (0.86 + 0.14 * slat), blind * gl);
          gGlass = g * opM;
        }
        col = mix(col, rc, opM);
        gWallNs *= 1.0 - 0.8 * opM * step(face, 0.5);    // painted wood, metal, glass: no plaster relief
      }
      col = mix(col, pomb ? vec3(0.06, 0.1, 0.07) : vec3(0.06, 0.065, 0.07), rail);
      gWallNs *= 1.0 - 0.75 * rail;
      // ---- downpipes from the eaves at the ends (where the bays leave room). (The painted cables are gone: flat lines.)
      float pipeH = 0.0;
      if (!blk && !industrial && azM < 0.5 && len > 4.0) {
        float clear0 = count < 0.5 ? len : marg + (shop ? 0.18 : sp * 0.5 - 0.95);
        float pick = fract(seed * 19.7);
        if (clear0 > 0.56 && (eave || fract(seed * 29.1) < 0.4)) for (int e = 0; e < 2; e++) {
          bool want = e == 0 ? pick < 0.55 : (pick >= 0.55 || (len > 10.0 && fract(seed * 23.3) < 0.5));
          if (!want) continue;
          float pu = e == 0 ? 0.42 : len - 0.42, pw = 0.052;
          float x = (u - pu) / pw, aw = dF.x / pw;
          float span = step(0.1, v) * step(v, top - 0.12);
          float inP = (1.0 - smoothstep(1.0 - aw, 1.0 + aw, abs(x))) * span;
          float band = 1.0 - smoothstep(0.025, 0.025 + dF.y, abs(mod(v, 1.9) - 0.95));
          float bkt = (1.0 - smoothstep(1.3 - aw, 1.3 + aw, abs(x))) * band * step(0.3, v) * step(v, top - 0.3);
          float pmk = max(inP, bkt);
          col *= 1.0 - 0.18 * (1.0 - smoothstep(1.0, 2.2, abs(x))) * step(1.0, abs(x)) * span;   // its shade on the wall
          if (pmk > 0.0) {
            float sh = sqrt(max(1.0 - x * x, 0.0));
            float kind = fract(seed * 41.3);
            vec3 pc = kind < 0.45 ? wall * 0.92 : kind < 0.8 ? vec3(0.6, 0.61, 0.61) : pomb ? vec3(0.06, 0.1, 0.07) : vec3(0.52, 0.27, 0.17);
            pc = mix(pc, vec3(0.16), bkt);
            col = mix(col, pc * (0.5 + 0.55 * sh), pmk);
            pipeH = max(pipeH, inP * sh * 0.05 + bkt * 0.01);
            gWallNs *= 1.0 - pmk;
          }
        }
      }
      if (azM > 0.5) { gRough = mix(azR, 0.85, max(frameMask, opM)); gWallR = -1.0; gWallNs = 0.0; }
      gHeight = frameMask * 0.04 + rail * 0.02 + gPlH * (1.0 - opM) * (1.0 - frameMask) + pipeH;
    }
    if (!surfDone) surfD = fxSurface(col, pd, pn, pr, stoneM, metalM, azM, wf, wq, wgx, wgy, seed);
    diffuseColor.rgb = col;
    gBump = 1.0;
  } else if (style > 9.5 && style < 19.5) {
    // Flat terraces: membrane / concrete with repair patches and dirt along the edges.
    float uneven = vTrim.r;
    float n = bn(vF * 0.35 + vFac.z * 30.0);
    diffuseColor.rgb *= 0.86 + 0.22 * n;
    diffuseColor.rgb *= 1.0 - 0.15 * uneven * step(0.7, bn(vF * 0.12 + 5.0));
    if (style > 11.5) {
      // 25 cm ribs: antialiased, and their average once they get to a few pixels (sharp, they made a moire from the air)
      float rib = abs(fract(vBwp.x * 4.0) - 0.5), rw = max(dF.x, dF.y) * 4.0, ribK = 1.0 - smoothstep(0.08, 0.25, rw);
      diffuseColor.rgb *= mix(0.95, 0.9 + 0.1 * smoothstep(0.25 - rw, 0.25 + rw, rib), ribK);
      gHeight = rib * 0.02 * ribK; gBump = 1.0;
    }
  } else if (style > 19.5 && style < 21.5) {
    // VRSA clay tiles (ported): the photographed tile texture (channels across the eave, courses up the slope),
    // keeping each roof's own colour from the aerial photo: photo colour x the texture's detail around its mean.
    float uneven = vTrim.r;
    vec2 t = style < 20.5 ? vF : vBwp.xz;
    vec2 ruv = t / 3.4 + vec2(vFac.z * 7.31, vFac.z * 3.17);            // ~14 cm channels; offset per building
    vec3 tc = texture2D(tRoof, ruv).rgb;
    vec3 tm = textureLod(tRoof, vec2(0.5), 12.0).rgb;                  // texture mean (smallest mip)
    float lum = dot(tc, vec3(0.2126, 0.7152, 0.0722)) / max(dot(tm, vec3(0.2126, 0.7152, 0.0722)), 1e-3);
    vec3 det = mix(vec3(lum), tc / max(tm, vec3(1e-3)), 0.45);         // mostly light/shade, some per-tile hue
    vec3 c = diffuseColor.rgb * clamp(det, 0.0, 2.2);
    float lichen = smoothstep(0.6, 0.9, bn(t * 0.6 + vFac.z * 20.0)) * (0.25 + uneven);
    c = mix(c, vec3(0.42, 0.4, 0.33) * lum, lichen * 0.35);
    diffuseColor.rgb = c;
    gRoofN = 1.0; gRoofUv = ruv; gRough = 0.72;
  } else if (style > 21.5) {
    diffuseColor.rgb *= 0.9;
  }
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (gWallN > 0.5) {
  // Scanned relief in the wall's own frame: x along the wall (vW2.xy, mirrored per building like the scan), y up.
  float ks = gWallNs * (1.0 - gGlass);
  vec3 Nw = normalize(vWn), Tw = normalize(vec3(vW2.x, 0.0, vW2.y)) * (fract(vFac.z * 5.77) < 0.5 ? -1.0 : 1.0);
  vec3 nw = normalize(Tw * (gWallNrm.x * ks) + vec3(0.0, gWallNrm.y * ks, 0.0) + Nw);
  normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);
}
if (gRoofN > 0.5) {
  vec3 mapN = texture2D(tRoofN, gRoofUv).xyz * 2.0 - 1.0;
  mapN.xy *= 1.3;
  normal = normalize(roofTBN(normal, -vViewPosition, gRoofUv) * mapN);
}
if (gBump > 0.5) {
  // Bump from the procedural height (surface gradient), in view space.
  vec3 sp = -vViewPosition;
  vec3 dpx = dFdx(sp), dpy = dFdy(sp);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
  float det = dot(dpx, r1);
  vec3 grad = sign(det) * (dFdx(gHeight) * r1 + dFdy(gHeight) * r2);
  // Eased off as the features shrink to a pixel or two: a bump taken from screen-space differences of something that
  // small is a per-quad coin toss, the glittery stipple on far and grazing walls (and the dotted bright lines along
  // the top of the door and window surrounds, whose 4 cm step the relief meshes model anyway): close range only.
  grad *= 1.0 - smoothstep(0.004, 0.016, max(dF.x, dF.y));
  vec3 nn = abs(det) * normal - grad;
  if (dot(nn, nn) > 1e-12) normal = normalize(nn);
}
if (gRecess > 0.001 && gRecessFace > 0.5) normal = normalize(mix(normal, normalize((viewMatrix * vec4(gRecessN, 0.0)).xyz), gRecess));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if (gRecess > 0.001) {
  float sv = mix(1.0, gRecessVis, gRecess), ao2 = mix(1.0, gRecessAO, gRecess);
  reflectedLight.directDiffuse *= sv; reflectedLight.directSpecular *= sv;
  reflectedLight.indirectDiffuse *= ao2; reflectedLight.indirectSpecular *= ao2;
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (gRough > 0.0) roughnessFactor = gRough;\nif (gWallR > 0.0) roughnessFactor = mix(0.7, gWallR, gWallNs);\nroughnessFactor = mix(roughnessFactor, 0.04, gGlass);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gEmit + lampLight(vBwp) * diffuseColor.rgb;');
  };
  return m;
}
