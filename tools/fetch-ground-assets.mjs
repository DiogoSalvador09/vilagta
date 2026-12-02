// Extra CC0 ambientCG ground materials for the terrain shader (dry Algarve earth, beach sand, pine floor).
// Same layout as fetch-assets.mjs: public/assets/tex/<name>/{color,normal,rough}.jpg at 1K.
import { mkdirSync, existsSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import sharp from 'sharp';

const UA = { 'User-Agent': 'vila-game-assets/0.1' };
const MATERIALS = { dirt: 'Ground109', sand: 'Ground093A', forestfloor: 'Ground082S' };

mkdirSync('data/raw/assets', { recursive: true });
for (const [name, id] of Object.entries(MATERIALS)) {
  const dir = `public/assets/tex/${name}`;
  if (existsSync(`${dir}/color.jpg`)) continue;
  mkdirSync(dir, { recursive: true });
  const zip = `data/raw/assets/${id}_1K-JPG.zip`;
  if (!existsSync(zip)) {
    const r = await fetch(`https://ambientcg.com/get?file=${id}_1K-JPG.zip`, { headers: UA });
    if (!r.ok) throw new Error(`${r.status} ${id}`);
    writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
  }
  const tmp = `data/raw/assets/${id}`;
  rmSync(tmp, { recursive: true, force: true });
  execSync(`unzip -q -o "${zip}" -d "${tmp}"`);
  const files = readdirSync(tmp);
  const pick = (suffix) => files.find((f) => f.endsWith(`_${suffix}.jpg`));
  for (const [suffix, out] of [['Color', 'color'], ['NormalGL', 'normal'], ['Roughness', 'rough']]) {
    const f = pick(suffix);
    if (f) await sharp(`${tmp}/${f}`).resize(1024, 1024).jpeg({ quality: 82, mozjpeg: true }).toFile(`${dir}/${out}.jpg`);
  }
  console.log(`  ${name} <- ${id}`);
}
console.log('ground assets done');
