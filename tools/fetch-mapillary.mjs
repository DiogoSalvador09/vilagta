// Fetch Mapillary image metadata (+ thumbnails) for the VILA play area.
//
//   node tools/fetch-mapillary.mjs meta      -> data/raw/mapillary/meta.json
//   node tools/fetch-mapillary.mjs thumbs    -> data/raw/mapillary/img/<id>.jpg
//
// The access token is read from C:\Users\diogo\.mapillary and is NEVER printed.
// Images are CC BY-SA 4.0 (Mapillary). Everything here is a local cache (gitignored).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const OUT = path.join(ROOT, 'data/raw/mapillary');
const IMG = path.join(OUT, 'img');
fs.mkdirSync(IMG, { recursive: true });

const TOKEN = fs.readFileSync(path.join(os.homedir(), '.mapillary'), 'utf8').trim();
const API = 'https://graph.mapillary.com/images';
const FIELDS = [
  'id', 'computed_geometry', 'computed_compass_angle', 'computed_rotation', 'camera_type',
  'camera_parameters', 'width', 'height', 'captured_at', 'sequence', 'computed_altitude',
  'thumb_1024_url', 'thumb_2048_url', 'is_pano',
].join(',');

// Play area (lon/lat).
const BOX = { minLon: -7.434, minLat: 37.181, maxLon: -7.407, maxLat: 37.207 };
const CELL = 0.0025; // ~220 m lon x 280 m lat

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const redact = (s) => String(s).split(TOKEN).join('<token>');

async function getJson(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
      const body = await res.text();
      if (res.status === 429 || res.status >= 500) { await sleep(2000 * (i + 1)); continue; }
      throw new Error(`HTTP ${res.status}: ${redact(body).slice(0, 300)}`);
    } catch (e) {
      if (i === tries - 1) throw new Error(redact(e.message));
      await sleep(1500 * (i + 1));
    }
  }
}

async function fetchCell(minLon, minLat, maxLon, maxLat, depth = 0) {
  const url = `${API}?access_token=${TOKEN}&fields=${FIELDS}&bbox=${minLon},${minLat},${maxLon},${maxLat}&limit=2000`;
  const j = await getJson(url);
  const data = j.data || [];
  // Saturated cell: split in 4 and retry (API caps at 2000).
  if (data.length >= 1900 && depth < 4) {
    const mx = (minLon + maxLon) / 2, my = (minLat + maxLat) / 2;
    const out = [];
    for (const [a, b, c, d] of [[minLon, minLat, mx, my], [mx, minLat, maxLon, my], [minLon, my, mx, maxLat], [mx, my, maxLon, maxLat]]) {
      out.push(...(await fetchCell(a, b, c, d, depth + 1)));
    }
    return out;
  }
  return data;
}

async function meta() {
  const all = new Map();
  for (let lon = BOX.minLon; lon < BOX.maxLon - 1e-9; lon += CELL) {
    for (let lat = BOX.minLat; lat < BOX.maxLat - 1e-9; lat += CELL) {
      const c = [lon, lat, Math.min(lon + CELL, BOX.maxLon), Math.min(lat + CELL, BOX.maxLat)].map((v) => +v.toFixed(6));
      const rows = await fetchCell(...c);
      for (const r of rows) all.set(r.id, r);
      process.stdout.write(`cell ${c.join(',')} -> ${rows.length} (total ${all.size})\n`);
      await sleep(150);
    }
  }
  const arr = [...all.values()];
  // Thumb URLs are signed and expire; we keep them only to download soon after.
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(arr));
  const byType = {};
  for (const r of arr) byType[r.camera_type] = (byType[r.camera_type] || 0) + 1;
  console.log('images:', arr.length, byType);
}

// Which images are worth downloading: inside the town, recent, with a rotation.
// Consecutive frames of one sequence overlap ~90%, so thin each sequence to one
// frame every `spacing` metres (frames 3 m apart add little but download cost).
export function selectImages(arr, opts = {}) {
  const { minYear = 2019, spacing = 10 } = opts;
  const ok = arr.filter((r) => {
    if (!r.computed_geometry || !r.computed_rotation) return false;
    const [lon, lat] = r.computed_geometry.coordinates;
    if (lon < -7.4265 || lon > -7.4075 || lat < 37.183 || lat > 37.205) return false;
    return new Date(r.captured_at).getUTCFullYear() >= minYear;
  });
  const bySeq = new Map();
  for (const r of ok) { if (!bySeq.has(r.sequence)) bySeq.set(r.sequence, []); bySeq.get(r.sequence).push(r); }
  const out = [];
  for (const list of bySeq.values()) {
    list.sort((a, b) => a.captured_at - b.captured_at);
    let last = null;
    for (const r of list) {
      const [lon, lat] = r.computed_geometry.coordinates;
      const x = lon * 88708, y = lat * 110985;
      if (last && Math.hypot(x - last[0], y - last[1]) < spacing) continue;
      out.push(r); last = [x, y];
    }
  }
  return out;
}

async function thumbs() {
  const arr = JSON.parse(fs.readFileSync(path.join(OUT, 'meta.json'), 'utf8'));
  // --spacing=0 keeps every frame (more angles per wall); default thins sequences to one frame per 10 m.
  const sp = process.argv.find((a) => a.startsWith('--spacing='));
  const sel = selectImages(arr, sp ? { spacing: Number(sp.split('=')[1]) } : {});
  const todo = sel.filter((r) => !fs.existsSync(path.join(IMG, `${r.id}.jpg`)));
  console.log(`selected ${sel.length}, to download ${todo.length}`);
  let done = 0, fail = 0, refreshed = 0;
  async function one(r) {
    const want = r.camera_type === 'spherical' ? 'thumb_2048_url' : 'thumb_1024_url';
    let url = r[want];
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        if (!url) throw new Error('no url');
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(path.join(IMG, `${r.id}.jpg`), buf);
        done++;
        return;
      } catch (e) {
        // Signed URL may have expired: ask the API for a fresh one.
        if (attempt === 0) {
          try {
            const j = await getJson(`https://graph.mapillary.com/${r.id}?access_token=${TOKEN}&fields=${want}`);
            url = j[want]; refreshed++;
          } catch { /* fall through */ }
        }
      }
    }
    fail++;
  }
  const queue = todo.slice();
  const workers = Array.from({ length: 4 }, async () => {
    while (queue.length) {
      await one(queue.shift());
      if ((done + fail) % 100 === 0) process.stdout.write(`  ${done} ok, ${fail} fail, ${refreshed} refreshed\n`);
      await sleep(50);
    }
  });
  await Promise.all(workers);
  console.log(`done: ${done} ok, ${fail} failed, ${refreshed} url refreshes`);
}

const cmd = process.argv[2];
if (cmd === 'meta') await meta();
else if (cmd === 'thumbs') await thumbs();
else if (cmd) console.log('usage: node tools/fetch-mapillary.mjs meta|thumbs');
