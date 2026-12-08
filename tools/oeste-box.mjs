// The west region's box (game metres: x east, z south, origin Praça Marquês de Pombal), shared by tools/fetch-oeste.mjs
// and tools/bake-oeste.mjs: from just inside the town's near box (x -1631) west to Monte Gordo's two roundabouts (the
// EN125's eastern one at (-2367, 623), Estrada da Mata's at (-2540, 1710)), whole blocks between them, not Monte
// Gordo itself (Diogo, 8 Dec 2026).
export const OESTE = { minx: -2700, minz: 150, maxx: -1560, maxz: 1900 };
export const OESTE_STEP = 2;   // ground grid (m): the DGT LiDAR's bare earth is 0.5 m, so 2 m is real, not interpolated
export const O = { lat: 37.19463, lon: -7.41563 };
const phi = (O.lat * Math.PI) / 180;
export const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi);
export const M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
export const lonOf = (x) => O.lon + x / M_LON, latOf = (z) => O.lat - z / M_LAT;
/** [minLon, minLat, maxLon, maxLat] of a game box (+ margin m). */
export const llBox = (b, m = 0) => [lonOf(b.minx - m), latOf(b.maxz + m), lonOf(b.maxx + m), latOf(b.minz - m)];
