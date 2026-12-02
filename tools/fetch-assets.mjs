// Downloads the CC0 art the renderer uses:
//  - Poly Haven "qwantani" pure-sky HDRIs (one location, dawn to night): 1k .hdr for lighting,
//    tone-mapped JPG resized to 4096x2048 for the visible sky.
//  - ambientCG 1K PBR materials: colour, normal (GL), roughness.
// Everything is CC0. Output under public/assets/.
import { mkdirSync, existsSync, writeFileSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import sharp from 'sharp';

const UA = { 'User-Agent': 'vila-game-assets/0.1' };
const SKIES = ['qwantani_morning', 'qwantani_noon', 'qwantani_afternoon', 'qwantani_late_afternoon', 'qwantani_sunset', 'qwantani_dusk_2', 'qwantani_night'];
const MATERIALS = { plaster: 'Plaster001', roof: 'RoofingTiles013A', roof2: 'RoofingTiles006', asphalt: 'Asphalt031', paving: 'PavingStones138', grass: 'Grass005', ground: 'Ground037', concrete: 'Concrete034' };

async function download(url, file) {
  if (existsSync(file)) return;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  console.log('  got', file);
}

mkdirSync('data/raw/assets', { recursive: true });
mkdirSync('public/assets/sky', { recursive: true });
for (const s of SKIES) {
  const id = `${s}_puresky`;
  await download(`https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/${id}_1k.hdr`, `public/assets/sky/${id}_1k.hdr`);
  const raw = `data/raw/assets/${id}.jpg`;
  await download(`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${id}.jpg`, raw);
  const out = `public/assets/sky/${id}.jpg`;
  if (!existsSync(out)) await sharp(raw, { limitInputPixels: false }).resize(4096, 2048).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
}

for (const [name, id] of Object.entries(MATERIALS)) {
  const dir = `public/assets/tex/${name}`;
  if (existsSync(`${dir}/color.jpg`)) continue;
  mkdirSync(dir, { recursive: true });
  const zip = `data/raw/assets/${id}_1K-JPG.zip`;
  await download(`https://ambientcg.com/get?file=${id}_1K-JPG.zip`, zip);
  const tmp = `data/raw/assets/${id}`;
  rmSync(tmp, { recursive: true, force: true });
  execSync(`unzip -q -o "${zip}" -d "${tmp}"`);
  const files = readdirSync(tmp);
  const pick = (suffix) => files.find((f) => f.endsWith(`_${suffix}.jpg`));
  for (const [suffix, out] of [['Color', 'color'], ['NormalGL', 'normal'], ['Roughness', 'rough']]) {
    const f = pick(suffix);
    if (f) await sharp(`${tmp}/${f}`).jpeg({ quality: 82, mozjpeg: true }).toFile(`${dir}/${out}.jpg`);
  }
  const prev = files.find((f) => f.endsWith('.png'));
  if (prev) copyFileSync(`${tmp}/${prev}`, `data/raw/assets/${name}_preview.png`);
  console.log(`  ${name} <- ${id}`);
}
console.log('assets done');
