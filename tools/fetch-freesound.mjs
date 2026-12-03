// Freesound: search CC0 / CC-BY sounds, or download the high-quality MP3 preview of one into public/assets/sfx/.
// The API key comes from the FREESOUND_API_KEY environment variable (never printed, never written anywhere).
//   node tools/fetch-freesound.mjs search "pistol shot" [maxSeconds]
//   node tools/fetch-freesound.mjs get <id> <name>          -> public/assets/sfx/<name>.mp3 (+ credits.json entry)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const KEY = process.env.FREESOUND_API_KEY;
if (!KEY) throw new Error('FREESOUND_API_KEY is not set');
const API = 'https://freesound.org/apiv2';
const [cmd, a, b] = process.argv.slice(2);
const OK = /Creative Commons 0|creativecommons\.org\/publicdomain\/zero|creativecommons\.org\/licenses\/by\/[0-9.]+\/?$/;

if (cmd === 'search') {
  const maxDur = Number(b) || 6;
  const fields = 'id,name,username,license,duration,avg_rating,num_ratings,num_downloads,tags';
  const url = `${API}/search/text/?query=${encodeURIComponent(a)}&filter=${encodeURIComponent(`duration:[0 TO ${maxDur}]`)}&sort=downloads_desc&page_size=40&fields=${fields}&token=${KEY}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`search ${r.status}`);
  const j = await r.json();
  for (const s of j.results ?? []) {
    if (!OK.test(s.license)) continue;
    const lic = /zero/.test(s.license) ? 'CC0' : 'CC-BY';
    console.log(`${s.id} | ${lic} | ${s.duration.toFixed(2)}s | dl ${s.num_downloads} | ★${(s.avg_rating ?? 0).toFixed(1)}(${s.num_ratings}) | "${s.name}" by ${s.username}`);
  }
} else if (cmd === 'get') {
  const r = await fetch(`${API}/sounds/${a}/?fields=id,name,username,license,url,previews,duration&token=${KEY}`);
  if (!r.ok) throw new Error(`sound ${r.status}`);
  const s = await r.json();
  if (!OK.test(s.license)) throw new Error(`licence not allowed: ${s.license}`);
  const mp3 = await fetch(s.previews['preview-hq-mp3']);
  if (!mp3.ok) throw new Error(`preview ${mp3.status}`);
  mkdirSync('public/assets/sfx', { recursive: true });
  const buf = Buffer.from(await mp3.arrayBuffer());
  writeFileSync(`public/assets/sfx/${b}.mp3`, buf);
  const credFile = 'public/assets/sfx/credits.json';
  const cred = existsSync(credFile) ? JSON.parse(readFileSync(credFile, 'utf8')) : {};
  cred[b] = { id: s.id, name: s.name, author: s.username, license: /zero/.test(s.license) ? 'CC0' : 'CC-BY', url: s.url, seconds: +s.duration.toFixed(2) };
  writeFileSync(credFile, JSON.stringify(cred, null, 2));
  console.log(`public/assets/sfx/${b}.mp3 ${(buf.length / 1024).toFixed(0)} KB  "${s.name}" by ${s.username}`);
} else console.log('usage: search <query> [maxSeconds] | get <id> <name>');
