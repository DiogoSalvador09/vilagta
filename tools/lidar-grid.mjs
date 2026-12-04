// Print the 2024 LiDAR height-above-ground (surface - bare earth) over a box of the game frame, 1 char per cell:
// '.' < 0.5 m, digits = metres rounded (9 = 9 m or more). Rows run north (z low) -> south (z high), x left -> right.
//   node tools/lidar-grid.mjs <x0> <x1> <z0> <z1> [cell=1]          (LiDAR tiles from ../vila/data/raw/lidar or data/raw/lidar)
// Use it to find a building's real wall lines (where the digits start) and its eave/ridge heights.
import fs from 'node:fs';
import { fromFile } from 'geotiff';
import proj4 from 'proj4';
const [x0, x1, z0, z1, cellA] = process.argv.slice(2).map(Number); const cell = cellA || 1;
proj4.defs('EPSG:3763', '+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const toTM = proj4('EPSG:4326', 'EPSG:3763');
const world = JSON.parse(fs.readFileSync('public/world/world.json', 'utf8'));
const O = world.origin, phi = (O.lat * Math.PI) / 180;
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi), M_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
const toEN = (x, z) => toTM.forward([O.lon + x / M_LON, O.lat - z / M_LAT]);
const L = fs.existsSync('data/raw/lidar') ? 'data/raw/lidar' : 'C:/Users/diogo/projects/vila/data/raw/lidar';
const [Ec, Nc] = toEN((x0 + x1) / 2, (z0 + z1) / 2), T = { MDS: new Map(), MDT: new Map() };
for (const f of fs.readdirSync(L).filter((f) => f.endsWith('.tiff'))) {
  const img = await (await fromFile(`${L}/${f}`)).getImage(); const [bx, by] = img.getBoundingBox();
  if (Math.abs(bx + 500 - Ec) > 700 || Math.abs(by + 500 - Nc) > 700) continue;
  T[f.slice(0, 3)].set(`${bx},${by}`, { bx, by, w: img.getWidth(), data: Float32Array.from(await img.readRasters({ interleave: true })) });
}
const at = (k, x, z) => { const [E, N] = toEN(x, z); const bx = Math.floor(E / 1000) * 1000, by = Math.floor(N / 1000) * 1000, t = T[k].get(`${bx},${by}`); return t ? t.data[Math.floor((by + 1000 - N) / 0.5) * t.w + Math.floor((E - bx) / 0.5)] : NaN; };
console.log(`x ${x0}..${x1}, z ${z0}..${z1}, cell ${cell} m; columns start at x=${x0}`);
for (let z = z0; z <= z1; z += cell) {
  let r = `${z.toFixed(1).padStart(7)} `;
  for (let x = x0; x <= x1; x += cell) { const h = at('MDS', x, z) - at('MDT', x, z); r += !(h > 0.5) ? '.' : String(Math.min(9, Math.round(h))); }
  console.log(r);
}
