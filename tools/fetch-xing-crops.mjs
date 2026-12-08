// High-resolution aerial crops (64 m square, 0.25 m/px) round every OSM crossing outside the DGT 2023 photo box
// (data/raw/ortho), for the zebra detector (tools/bake-crossings.mjs): Portugal's side from DGT OrtoSat 2023 (CC BY
// 4.0), Spain's (Ayamonte) from IGN PNOA (CC BY 4.0, scne.es); each crop keeps whichever service has imagery there.
// -> data/raw/ortho-xing/<n>.png + index.json [{ file, minLat, maxLat, minLon, maxLon, src }]. Gentle: one at a time.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import sharp from 'sharp';
import { toLL, coverage as C } from './lib-ortho.mjs';
const OUT = 'data/raw/ortho-xing'; mkdirSync(OUT, { recursive: true });
const N = readFileSync('src/world/ground/osmNodes.ts', 'utf8').match(/CROSSINGS: readonly number\[\] = \[([^\]]+)\]/)[1].split(',').map(Number);
const UA = { 'User-Agent': 'vila-game-bake/0.1' }, H = 32, PX = 256;
const index = [];
const score = async (buf) => { try { const { data } = await sharp(buf).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true }); let s = 0, s2 = 0, w = 0; for (const v of data) { s += v; s2 += v * v; if (v > 250) w++; } const m = s / data.length; return { sd: Math.sqrt(s2 / data.length - m * m), white: w / data.length }; } catch { return { sd: 0, white: 1 }; } };
for (let i = 0; i < N.length; i += 2) {
  const x = N[i], z = N[i + 1]; if (x > C.minx + 20 && x < C.maxx - 20 && z > C.minz + 20 && z < C.maxz - 20) continue;
  const [maxLat, minLon] = toLL(x - H, z - H), [minLat, maxLon] = toLL(x + H, z + H), file = `${OUT}/${i / 2}.png`;
  if (!existsSync(file)) {
    const urls = [['dgt', `https://ogcapi.dgterritorio.gov.pt/collections/ortos-rgb/map?bbox=${[minLon, minLat, maxLon, maxLat].join(',')}&width=${PX}&height=${PX}&f=png`],
      ['pnoa', `https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326&BBOX=${[minLat, minLon, maxLat, maxLon].join(',')}&WIDTH=${PX}&HEIGHT=${PX}&FORMAT=image/png`]];
    let best = null;
    for (const [src, url] of urls) { try { const r = await fetch(url, { headers: UA }); if (!r.ok) continue; const buf = Buffer.from(await r.arrayBuffer()); const q = await score(buf); if (q.white < 0.5 && q.sd > 8 && (!best || q.sd > best.q.sd)) best = { src, buf, q }; } catch { /* next */ } }
    if (!best) { console.log('no imagery', x, z); continue; }
    await sharp(best.buf).png().toFile(file);
    index.push({ file: `${i / 2}.png`, minLat, maxLat, minLon, maxLon, src: best.src, x, z });
  } else index.push({ file: `${i / 2}.png`, minLat, maxLat, minLon, maxLon, src: '?', x, z });
}
writeFileSync(`${OUT}/index.json`, JSON.stringify(index));
console.log(index.length, 'crops', JSON.stringify(index.reduce((m, q) => ((m[q.src] = (m[q.src] ?? 0) + 1), m), {})));
