// The facade's floor and bay grid, shared by everything that has to line up with it: the facade shader
// (buildings.ts, mirrored in GLSL there as `storeyGrid` / `bayGrid`), the stone relief (facadeRelief.ts), the
// balconies and the dormers. Change one, change the GLSL copy too.
//
// Floors are fitted to the building's real (LiDAR) height: a ground floor a little taller than the ones above,
// as many upper floors as fit, and storeys between 2.55 and 3.6 m. (Before, an upper floor only got windows if a
// full 3.1 m storey fitted after a fixed 3.8 m ground floor, so a real 2-floor house with 6.8 m eaves showed a
// blank upper wall.)
//
// A per-building spec from the street photos (public/world/facade-specs.json) can fix the number of floors, the
// number of bays on a wall, which floors have balconies and whether the ground floor is shops or a house.

/** Per wall: [bays (0 = from the seed), floors incl. ground (0 = from the height), balcony mask, ground]. */
export type WallSpec = [number, number, number, number];
export const NO_SPEC: WallSpec = [0, 0, 0, 0];
/** Balcony mask: bit 7 set = explicit; bit k = floor k (1 = first floor) has balconies. */
export const BALC_EXPLICIT = 128;
/** Bit 0 (with BALC_EXPLICIT): the balconies are solid-parapet ones (apartment blocks), not iron French ones. */
export const BALC_PARAPET = 1;
export const isParapet = (mask: number) => (mask & BALC_EXPLICIT) !== 0 && (mask & BALC_PARAPET) !== 0;
/** Bit 6 (with BALC_EXPLICIT): an apartment block's generated balconies, only on some bays (balcBay); floors 1-5. */
export const BALC_AUTO = 64;
/** Facade types (fac.w) the layout cares about: 1 = 1950s-80s block ("prédio"), 2 = modern (2000s+) block. */
export const isBlockStyle = (style: number) => style > 0.5 && style < 2.5;
/** Upper-floor window half width: Pombaline sashes, wide block windows, the rest. */
export const winHalf = (pomb: boolean, blk: boolean) => (pomb ? 0.6 : blk ? 0.72 : 0.55);

/** Which bays of an apartment block carry the generated balconies: all, every other one, or two of every three. */
export function balcBay(bay: number, seed: number, mask: number): boolean {
  if ((mask & BALC_EXPLICIT) === 0 || (mask & BALC_AUTO) === 0) return true;
  const p = Math.floor((seed * 3.7 - Math.floor(seed * 3.7)) * 3);
  return p === 0 ? true : p === 1 ? bay % 2 === 0 : bay % 3 !== 1;
}
/** Ground: 0 = procedural, 1 = shopfronts, 2 = a house (windows and doors), 3 = an arcade (galeria): shops set
 *  back behind arches, the wall's own ground floor is cut away and landmarks/arcade.ts draws the arches. */
export const GROUND_SHOP = 1, GROUND_HOUSE = 2, GROUND_ARCADE = 3;

export interface Storeys { gH: number; storey: number; nUp: number }

export function storeyGrid(height: number, pomb: boolean, shop: boolean, floors = 0): Storeys {
  const top = pomb ? 0.45 : 0.15;
  const total = height - top;
  const gMin = shop ? 3.55 : 2.8, gMax = shop || pomb ? 3.8 : 3.3;
  let nUp = floors > 0 ? floors - 1 : Math.max(0, Math.floor((total - gMax) / 3.1 + 0.35));
  for (; nUp > 0; nUp--) {
    let storey = total / (nUp + 1.2);
    let gH = Math.min(gMax, Math.max(gMin, storey * 1.2));
    storey = (total - gH) / nUp;
    if (storey >= 2.55) return { gH, storey: Math.min(storey, 3.6), nUp };
  }
  return { gH: Math.min(gMax, Math.max(2.8, height - 0.25)), storey: 3.1, nUp: 0 };
}

export interface Bays { sp: number; count: number; marg: number }

export function bayGrid(len: number, pomb: boolean, industrial: boolean, seed: number, bays = 0): Bays {
  const fract = (x: number) => x - Math.floor(x);
  const mg = pomb ? 1.4 : 0.7;
  let sp = industrial ? 6.0 : pomb ? 3.15 + fract(seed * 13.7) * 0.35 : 2.9 + fract(seed * 13.7) * 0.9;
  let count = Math.floor((len - mg) / sp);
  if (bays > 0 && !industrial && (len - mg) / bays >= 1.7) { count = bays; sp = (len - mg) / bays; }
  // A short piece of a jagged OSM front (2.4 m or more) still gets one centred window column: OSM often traces a
  // straight terrace as a sawtooth of 2-3 m pieces, which left whole streets of blank walls.
  if (count < 1 && !industrial && len >= 2.4) { count = 1; sp = Math.min(len - 0.6, 3.2); }
  return { sp, count, marg: (len - count * sp) * 0.5 };
}

/** Does floor `fl` (1 = first floor) of this wall have French balconies? */
export function hasBalcony(fl: number, pomb: boolean, style: number, seed: number, mask: number, bay = -1): boolean {
  if (mask & BALC_EXPLICIT) {
    if ((mask & BALC_AUTO) && (fl > 5 || (bay >= 0 && !balcBay(bay, seed, mask)))) return false;
    return ((mask >> fl) & 1) === 1;
  }
  const r = (seed * 7.1) - Math.floor(seed * 7.1);
  return pomb ? fl < 2 || r > 0.6 : style > 0.5 && r > 0.55;
}

/** The ground floor is shops? (spec first, then the OSM shop guess). */
export function isShop(shop: boolean, ground: number): boolean {
  return ground === GROUND_SHOP || ground === GROUND_ARCADE ? true : ground === GROUND_HOUSE ? false : shop;
}

/** GLSL twin of the functions above (keep in step). */
export const LAYOUT_GLSL = /* glsl */ `
vec3 storeyGrid(float height, bool pomb, bool shop, float floors) {
  float top = pomb ? 0.45 : 0.15;
  float total = height - top;
  float gMin = shop ? 3.55 : 2.8, gMax = (shop || pomb) ? 3.8 : 3.3;
  float nUp = floors > 0.5 ? floors - 1.0 : max(0.0, floor((total - gMax) / 3.1 + 0.35));
  for (int i = 0; i < 16; i++) {
    if (nUp < 0.5) break;
    float storey = total / (nUp + 1.2);
    float gH = min(gMax, max(gMin, storey * 1.2));
    storey = (total - gH) / nUp;
    if (storey >= 2.55) return vec3(gH, min(storey, 3.6), nUp);
    nUp -= 1.0;
  }
  return vec3(min(gMax, max(2.8, height - 0.25)), 3.1, 0.0);
}
vec3 bayGrid(float len, bool pomb, bool industrial, float seed, float bays) {
  float mg = pomb ? 1.4 : 0.7;
  float sp = industrial ? 6.0 : pomb ? 3.15 + fract(seed * 13.7) * 0.35 : 2.9 + fract(seed * 13.7) * 0.9;
  float count = floor((len - mg) / sp);
  if (bays > 0.5 && !industrial && (len - mg) / bays >= 1.7) { count = bays; sp = (len - mg) / bays; }
  if (count < 0.5 && !industrial && len >= 2.4) { count = 1.0; sp = min(len - 0.6, 3.2); }
  return vec3(sp, count, (len - count * sp) * 0.5);
}
// (branch-free on purpose: an early-return version of balcBay inside hasBalcony crashed ANGLE's D3D11 backend)
bool hasBalcony(float fl, bool pomb, float style, float seed, float mask, float bay) {
  if (mask >= 127.5) {
    float on = step(0.5, mod(floor(mask / exp2(fl)), 2.0));
    float autoF = step(0.5, mod(floor(mask / 64.0), 2.0));
    float p = floor(fract(seed * 3.7) * 3.0);
    float okBay = mix(mix(1.0, step(mod(bay, 2.0), 0.5), step(0.5, p)), step(0.5, abs(mod(bay, 3.0) - 1.0)), step(1.5, p));
    okBay = mix(okBay, 1.0, step(bay, -0.5)) * step(fl, 5.5);
    return on * mix(1.0, okBay, autoF) > 0.5;
  }
  return pomb ? (fl < 1.5 || fract(seed * 7.1) > 0.6) : (style > 0.5 && fract(seed * 7.1) > 0.55);
}
`;
