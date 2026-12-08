/**
 * Footprints with no building in real life (8 Dec 2026, Diogo's roadmap 11, "buildings that don't make sense").
 * tools/map-audit-lidar.mjs found every game building where the 2024 DGT LiDAR sees nothing 2 m+ up over 92% of its
 * footprint; each one was then looked at on the 2023 DGT photo (tools/footprint-sheet.mjs) and, for OSM ones, on
 * Google Street View (May 2026, reference only). Only those standing on open ground are here; anything showing a
 * roof stayed (low sheds, annexes, the fishing-port warehouse the LiDAR misses, a building site).
 */
/** Machine-detected footprints (extra-buildings.json) on quays, boatyards (boats read as roofs), beaches, a railway
 *  platform, a water tank's lid, car parks, pavements, dirt lots and scrub. */
export const LIDAR_DROPPED_EXTRAS = [
  -471, -576, -306, -194, -304, -282, -348, -88, -320, -600, -624, -164, -381, -454, -455, -42, -191, -562, -325, -344,
  -24, -46, -48, -353, -603, -460, -251, -98, -234, -99, -184, -529, -481, -54, -444, -109, -113, -483, -618,
];
/** OSM houses demolished: empty fenced lots on the photo and on Street View. */
export const SEEN_GONE = [374323374, 374538429];
