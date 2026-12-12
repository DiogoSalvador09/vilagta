// Candidate shop-interior photos from Wikimedia Commons (open licences only), for the shopfront interiors.
// Usage: node tools/fetch-shop-interiors.mjs [perKind=8]
// Writes data/shop-interiors/<kind>/<n>.jpg (800 px wide thumbs) + data/shop-interiors/candidates.json
// (file page, author, licence, licence url, size). Nothing here is shipped: the picks are baked later
// (tools/bake-shop-interiors.mjs) and credited in README.
import fs from 'node:fs';
import path from 'node:path';

const PER = Number(process.argv[2] ?? 8);
const ONLY = process.argv[3] ? new Set(process.argv[3].split(',')) : null;   // e.g. phone,toys (resume)
const OUT = 'data/shop-interiors';
const UA = { 'User-Agent': 'VILA-game-asset-fetch/1.0 (open-licence reference images)' };
const API = 'https://commons.wikimedia.org/w/api.php';

/** Kind -> search phrases (Commons full-text search over file pages). */
const KINDS = {
  cafe: ['cafe interior counter', 'pastelaria interior', 'coffee shop interior counter Portugal'],
  restaurant: ['restaurant interior tables', 'restaurante interior Portugal'],
  clothes: ['clothing store interior', 'boutique interior clothes rack', 'loja de roupa interior'],
  supermarket: ['supermarket aisle interior', 'grocery store interior shelves', 'minimercado interior'],
  hairdresser: ['hair salon interior', 'barbershop interior', 'cabeleireiro interior'],
  jewelry: ['jewelry store interior', 'optician shop interior', 'ourivesaria interior'],
  bank: ['bank branch interior', 'office interior reception', 'real estate agency interior'],
  pharmacy: ['pharmacy interior Portugal', 'farmacia interior', 'pharmacy interior shelves'],
  phone: ['mobile phone store interior', 'electronics store interior'],
  toys: ['toy store interior', 'gift shop interior shelves', 'bazar loja interior'],
  furniture: ['furniture store interior', 'household goods store interior'],
  bar: ['bar interior counter bottles', 'tasca interior Portugal'],
};
const OK_LICENCE = /^(cc0|cc[- ]by(-sa)?[- ]?[0-9.]*|public domain|pd)/i;

async function api(params) {
  const u = new URL(API);
  for (const [k, v] of Object.entries({ format: 'json', origin: '*', ...params })) u.searchParams.set(k, String(v));
  for (let i = 0; i < 4; i++) {
    const r = await fetch(u, { headers: UA });
    if (r.ok) return r.json();
    await new Promise((res) => setTimeout(res, 5000 * (i + 1)));
  }
  throw new Error('api failed ' + u);
}

const strip = (s) => String(s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const CAND = 'data/shop-interiors/candidates.json';
const all = fs.existsSync(CAND) ? JSON.parse(fs.readFileSync(CAND, 'utf8')).filter((r) => ONLY && !ONLY.has(r.kind)) : [];
fs.mkdirSync(OUT, { recursive: true });

for (const [kind, phrases] of Object.entries(KINDS)) {
  if (ONLY && !ONLY.has(kind)) continue;
  const seen = new Set(), picked = [];
  for (const q of phrases) {
    if (picked.length >= PER) break;
    const j = await api({
      action: 'query', generator: 'search', gsrsearch: `${q} filetype:bitmap`, gsrnamespace: 6, gsrlimit: 25,
      prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: 800,
    });
    const pages = Object.values(j.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    for (const p of pages) {
      if (picked.length >= PER || seen.has(p.title)) continue;
      seen.add(p.title);
      const ii = p.imageinfo?.[0]; if (!ii) continue;
      const md = ii.extmetadata ?? {};
      const lic = strip(md.LicenseShortName?.value);
      if (!OK_LICENCE.test(lic) || /nc|nd/i.test(lic.replace(/^cc[- ]by(-sa)?/i, ''))) continue;
      if (ii.width < 1000 || ii.height < 600 || ii.width / ii.height > 2.2 || ii.width / ii.height < 0.9) continue;   // landscape-ish, big enough
      const n = picked.length + 1;
      const file = path.join(OUT, kind, `${n}.jpg`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const img = await fetch(ii.thumburl, { headers: UA });
      if (!img.ok) continue;
      fs.writeFileSync(file, Buffer.from(await img.arrayBuffer()));
      const rec = {
        kind, n, file: file.replace(/\\/g, '/'), title: p.title, page: ii.descriptionurl, original: ii.url,
        width: ii.width, height: ii.height, licence: lic, licenceUrl: strip(md.LicenseUrl?.value),
        author: strip(md.Artist?.value), credit: strip(md.Credit?.value),
      };
      picked.push(rec); all.push(rec);
      await new Promise((res) => setTimeout(res, 400));
    }
  }
  console.log(`${kind}: ${picked.length}`);
}
fs.writeFileSync(path.join(OUT, 'candidates.json'), JSON.stringify(all, null, 1));
console.log('total', all.length);
