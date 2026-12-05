// The north region's box and grid, shared by tools/fetch-norte.mjs and tools/bake-norte.mjs (game metres: x east,
// z south, origin Praça Marquês de Pombal). From the near box's north edge (z -1573) up past the Ponte Internacional
// do Guadiana (z -4775); Castro Marim's junction on the A22 in the west; Ayamonte in the east, to its south end.
export const NORTE = { minx: -3600, minz: -5400, maxx: 2300, maxz: -150 };
/** The far ring's real heights round it (40 m): on the town far ring's grid lines (its box starts at -4131, -3873), from
 *  2 km west of Castro Marim to 1.5 km east of Ayamonte and 2.5 km north of the bridge, down to VRSA's latitude. */
export const NORTE_FAR = { minx: -6131, minz: -7913, maxx: 4826, maxz: 367, step: 40 };
/** Height grid spacing (m), the photo's and the class mask's metres per pixel. */
export const NORTE_STEP = 6, NORTE_PHOTO_MPP = 2, NORTE_MASK_MPP = 3;
export const O = { lat: 37.19463, lon: -7.41563 };
const phi = (O.lat * Math.PI) / 180;
export const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
export const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
export const lonOf = (x) => O.lon + x / M_LON, latOf = (z) => O.lat - z / M_LAT;
