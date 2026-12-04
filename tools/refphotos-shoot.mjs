// Build the game, serve it, render it from reference-photo camera spots and pair each render with its photo.
// ONE render at a time on this PC: a global lock (mkdir of LOCK) serialises every caller (several agents can share
// it); the whole run should be started at low priority:  cmd /c "start /low /wait /b node tools/refphotos-shoot.mjs ..."
//   --name=<tag>          unique per caller (build dir ../vila-shoot-<tag>, output prefix)
//   --shots='<json>'      [[label, buildingId, photoIndex, vfov, tilt], ...]  (camera/heading/file from the index)
//                          or [[label, null, null, vfov, tilt, x, z, heading, eyeHeight?]] for a free view (no photo)
//   --out=<dir>           where <label>.jpg pairs go (photo left, game right)
//   --nobuild             reuse the last build of this tag
// Refuses to render while a game is running (WoW, Fortnite, League, Valorant, Roblox, CS2): it waits up to 30 min.
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';

const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const NAME = arg('name', 'x'), OUT = arg('out', 'data/shoot/' + NAME), SHOTS = JSON.parse(arg('shots', '[]'));
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const SV = 'C:/Users/diogo/projects/vila/data/refs/sv/';
const LOCK = path.join(process.env.TEMP || 'C:/Windows/Temp', 'vila-render.lock');
const DIST = path.resolve(ROOT, '..', `vila-shoot-${NAME}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- the lock (stale after 15 min) ----
const t0 = Date.now();
for (;;) {
  try { fs.mkdirSync(LOCK); fs.writeFileSync(path.join(LOCK, 'owner'), `${NAME} ${process.pid} ${new Date().toISOString()}`); break; }
  catch {
    try { if (Date.now() - fs.statSync(LOCK).mtimeMs > 15 * 60e3) { fs.rmSync(LOCK, { recursive: true, force: true }); continue; } } catch { /* gone */ }
    if (Date.now() - t0 > 40 * 60e3) { console.error('lock: gave up after 40 min'); process.exit(2); }
    await sleep(4000);
  }
}
const release = () => { try { fs.rmSync(LOCK, { recursive: true, force: true }); } catch { /* */ } };
process.on('exit', release); process.on('SIGINT', () => { release(); process.exit(1); });

try {
  // ---- never while he's playing ----
  for (let i = 0; ; i++) {
    const ps = spawnSync('powershell', ['-NoProfile', '-Command', "Get-Process | Where-Object { $_.ProcessName -match 'Wow|Fortnite|League|Valorant|RobloxPlayer|cs2' -and $_.MainWindowTitle } | Select-Object -First 1 -ExpandProperty ProcessName"], { encoding: 'utf8' }).stdout.trim();
    if (!ps) break;
    if (i === 0) console.log(`a game is running (${ps}): waiting`);
    if (i > 360) { console.error('game still running after 30 min: no render'); process.exit(3); }
    release(); await sleep(5000);
    for (;;) { try { fs.mkdirSync(LOCK); break; } catch { await sleep(4000); } }
  }
  // ---- build ----
  if (!process.argv.includes('--nobuild')) {
    execSync(`node node_modules/vite/bin/vite.js build --outDir "${DIST}" --emptyOutDir`, { cwd: ROOT, stdio: 'pipe' });
  }
  // ---- serve (in-process) ----
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.bin': 'application/octet-stream', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.wasm': 'application/wasm' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent((req.url || '/').split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    fs.readFile(f, (e, buf) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(buf); });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  // ---- render ----
  const IDX = JSON.parse(fs.readFileSync(SV + 'index.json', 'utf8'));
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 800, height: 550 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { const t = m.text(); if (/ref build|failed/i.test(t) && !/attempt \d failed/.test(t)) errs.push(t); });
  await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
  await p.click('#game').catch(() => {}); await p.keyboard.press('Enter').catch(() => {}); await p.waitForTimeout(5000);
  await p.addStyleTag({ content: 'body > *:not(canvas):not(#game) { display:none !important } #game > *:not(canvas) { display:none !important }' });
  await p.evaluate(() => window.__vila.setSky(1));
  for (const s of SHOTS) {
    const [label, bid, k, fov, tilt] = s;
    let x, z, hd, file = null; const eye = s[8] ?? 2.5;   // optional 9th value: camera height above ground
    if (bid != null) { const q = IDX[bid][k]; x = q.cx; z = q.cz; hd = q.heading; file = q.file; } else { [x, z, hd] = s.slice(5, 8); }
    const a = (hd * Math.PI) / 180, dx = Math.sin(a), dz = -Math.cos(a);
    await p.evaluate(([x, z, dx, dz, f, t, e]) => { const V = window.__vila, g = V.terrain.heightAt(x, z); V.view([x, g + e, z], [x + dx * 20, g + e + 20 * Math.tan(t), z + dz * 20], f); }, [x, z, dx, dz, fov, (tilt * Math.PI) / 180, eye]);
    await p.waitForTimeout(1800);
    const shot = await p.screenshot({ type: 'jpeg', quality: 85 });
    const left = file ? await sharp(SV + file).resize(800, 550, { fit: 'cover' }).toBuffer() : await sharp({ create: { width: 800, height: 550, channels: 3, background: '#222' } }).jpeg().toBuffer();
    await sharp({ create: { width: 1600, height: 550, channels: 3, background: '#000' } }).composite([{ input: left, left: 0, top: 0 }, { input: shot, left: 800, top: 0 }]).jpeg({ quality: 82 }).toFile(path.join(OUT, `${label}.jpg`));
  }
  await b.close(); server.close();
  console.log(`${SHOTS.length} pairs -> ${OUT}; page errors: ${errs.length ? errs.join(' | ') : 'none'}`);
} finally { release(); }
