// Sketchfab: search downloadable CC0 / CC-BY models, or download one (glb, else zipped glTF) into data/sketchfab/<uid>/.
// The API token comes from the SKETCHFAB_API_TOKEN environment variable (never printed, never written anywhere).
//   node tools/fetch-sketchfab.mjs search "pistol" [maxFaces]
//   node tools/fetch-sketchfab.mjs get <uid>
// Every download writes data/sketchfab/<uid>/source.json (name, author, licence, url) for the README credits.
import { mkdirSync, writeFileSync } from 'node:fs';

const TOKEN = process.env.SKETCHFAB_API_TOKEN;
const API = 'https://api.sketchfab.com/v3';
const [cmd, arg, maxFacesArg] = process.argv.slice(2);
const get = async (url, auth = true) => {
  const r = await fetch(url, { headers: auth && TOKEN ? { Authorization: `Token ${TOKEN}` } : {} });
  if (!r.ok) throw new Error(`${r.status} ${url.replace(/\?.*/, '')}`);
  return r;
};

if (cmd === 'search') {
  const maxFaces = Number(maxFacesArg) || 60000;
  const seen = new Set();
  for (const license of ['cc0', 'by']) {
    const url = `${API}/search?type=models&downloadable=true&count=24&sort_by=-likeCount&license=${license}&q=${encodeURIComponent(arg)}`;
    const j = await (await get(url, false)).json();
    for (const m of j.results ?? []) {
      if (seen.has(m.uid) || m.faceCount > maxFaces) continue;
      seen.add(m.uid);
      const glb = m.archives?.glb, gltf = m.archives?.gltf;
      console.log([m.uid, `${m.faceCount} faces`, m.license?.label ?? license, `likes ${m.likeCount}`,
        glb ? `glb ${(glb.size / 1e6).toFixed(1)}MB tex ${glb.textureCount}` : gltf ? `gltf ${(gltf.size / 1e6).toFixed(1)}MB` : '-', `"${m.name}" by ${m.user?.username}`].join(' | '));
    }
  }
} else if (cmd === 'get') {
  if (!TOKEN) throw new Error('SKETCHFAB_API_TOKEN is not set');
  const info = await (await get(`${API}/models/${arg}`, false)).json();
  const lic = info.license?.label ?? info.license?.slug ?? '?';
  if (!/CC0|Attribution(?!.*(NonCommercial|NoDerivs))|Public Domain/i.test(lic)) throw new Error(`licence not allowed: ${lic}`);
  const dl = await (await get(`${API}/models/${arg}/download`)).json();
  const pick = dl.glb ?? dl.gltf;
  if (!pick) throw new Error('no glb/gltf archive');
  const dir = `data/sketchfab/${arg}`;
  mkdirSync(dir, { recursive: true });
  const buf = Buffer.from(await (await get(pick.url, false)).arrayBuffer());
  const file = dl.glb ? 'model.glb' : 'model.zip';
  writeFileSync(`${dir}/${file}`, buf);
  writeFileSync(`${dir}/source.json`, JSON.stringify({ uid: arg, name: info.name, author: info.user?.username, authorUrl: info.user?.profileUrl, license: lic, url: info.viewerUrl, faces: info.faceCount }, null, 2));
  console.log(`${dir}/${file} ${(buf.length / 1e6).toFixed(2)} MB  "${info.name}" by ${info.user?.username} (${lic})`);
} else {
  console.log('usage: node tools/fetch-sketchfab.mjs search <query> [maxFaces] | get <uid>');
}
