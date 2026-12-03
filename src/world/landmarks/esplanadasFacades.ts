// The riverfront Avenida da República between Pizzaria Honoratos and O Pescador. OpenStreetMap traces each house's
// front as a comb: the café terraces and shop porches drawn as part of the building, 7.5-9 m west of the avenida's
// centreline, with 3 m notches between them (where it also maps little "houses" that the 2024 LiDAR sees nothing
// standing in). The Google 3D tiles (heights sampled every 20 cm across the pavement at 27 places, see the README) put
// the real wall, flat and continuous as in the street photos, 11.35 m west of the centreline from z 17 to 72 and
// 11.05 m from z 78 to 131. These footprints are drawn with the comb straightened onto that line (the side walls run
// on to it, LiDAR heights unchanged) and the notch "houses" dropped, so the pavement is the real width again.

/** Real wall line, metres west of the avenida's centreline (horizontally, at the same z), per OSM way. */
const FRONT: Record<number, number> = { 285870772: 11.35, 285870771: 11.35, 285870784: 11.05, 285870783: 11.05 };

/** No fold-out shop awnings on these fronts (clutter.ts): the photos show plain white shopfronts, and the café
 *  terraces stand out on the pavement. */
export const PLAIN_FRONTS = new Set(Object.keys(FRONT).map(Number));

/** The little ways mapped in the comb's notches (terrace enclosures and porches): not drawn. */
export const ESPLANADA_DROPPED = [285902604, 285902606, 285902608, 285908038, 285908039, 285908040, 285908041, 285908042,
  285908043, 285908044, 285911502];

/** Metres west of the avenida's centreline at the same z (the frame the 3D tiles were measured in). */
const west = (x: number, z: number) => 116.5 + 0.2628 * (z - 20) - x;

/** The footprint with its front comb replaced by the real wall line (others unchanged). */
export function avenidaFront(id: number, p: Float32Array): Float32Array {
  const W = FRONT[id];
  if (W === undefined) return p;
  const n = p.length / 2;
  const front = (i: number) => west(p[2 * i], p[2 * i + 1]) < W + 1.5;
  let start = -1;
  for (let i = 0; i < n; i++) if (front(i) && !front((i - 1 + n) % n)) { if (start >= 0) return p; start = i; }
  if (start < 0) return p;
  let end = start;
  while (front((end + 1) % n) && (end + 1) % n !== start) end = (end + 1) % n;
  // the side walls run on (or stop) at the wall line: slide each end of the comb along its side wall
  const onto = (i: number, k: number): [number, number] => {
    const px = p[2 * i], pz = p[2 * i + 1], kx = p[2 * k], kz = p[2 * k + 1];
    const wk = west(kx, kz), l = (W - wk) / (west(px, pz) - wk);
    return [kx + (px - kx) * l, kz + (pz - kz) * l];
  };
  const out: number[] = [...onto(start, (start - 1 + n) % n), ...onto(end, (end + 1) % n)];
  for (let k = (end + 1) % n; k !== start; k = (k + 1) % n) out.push(p[2 * k], p[2 * k + 1]);
  return new Float32Array(out);
}
