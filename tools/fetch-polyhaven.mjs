// Downloads Poly Haven models (CC0) as glTF with their textures into data/polyhaven/<id>/ (raw, gitignored);
// the game's own processed copies go to public/assets/ (see tools/bake-vegetation.mjs and README credits).
//   node tools/fetch-polyhaven.mjs <resolution 1k|2k|4k> <id> [id...]
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

const [res, ...ids] = process.argv.slice(2);
if (!res || !ids.length) { console.error('usage: node tools/fetch-polyhaven.mjs 1k grass_bermuda_01 [...]'); process.exit(1); }
const UA = { headers: { 'User-Agent': 'vila-asset-fetch/1.0' } };
for (const id of ids) {
  const files = await (await fetch(`https://api.polyhaven.com/files/${id}`, UA)).json();
  const g = files.gltf?.[res]?.gltf;
  if (!g) { console.warn(`${id}: no ${res} glTF`); continue; }
  const dir = `data/polyhaven/${id}`;
  const get = async (url, to) => {
    if (existsSync(to)) return;
    mkdirSync(dirname(to), { recursive: true });
    const r = await fetch(url, UA);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    writeFileSync(to, Buffer.from(await r.arrayBuffer()));
  };
  await get(g.url, `${dir}/${id}.gltf`);
  for (const [name, f] of Object.entries(g.include ?? {})) await get(f.url, `${dir}/${name}`);
  console.log(`${id}: ${Object.keys(g.include ?? {}).length + 1} files -> ${dir}`);
}
