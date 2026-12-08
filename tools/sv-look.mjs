// Google Street View at game spots, for reference only (Diogo, 5 Dec 2026; docs/NORTE_SOURCES.md): screenshots stay
// in data/sv-look (gitignored), never committed, shipped or used as textures. One headless browser, idle priority.
// Usage: node tools/sv-look.mjs '[[name, x, z, headingDeg, pitch?], ...]'   (x, z game metres; heading 0 = north)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { toLL } from './lib-ortho.mjs';
const spots = JSON.parse(process.argv[2]);
mkdirSync('data/sv-look', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
execFile('powershell', ['-NoProfile', '-Command', "Start-Sleep 3; Get-Process chrome-headless-shell -ErrorAction SilentlyContinue | ForEach-Object { try { $_.PriorityClass = 'Idle' } catch {} }"]);
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, locale: 'pt-PT', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' });
await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
let consent = false;
for (const [name, x, z, hd, pitch = -8] of spots) {
  const [lat, lon] = toLL(x, z);
  await p.goto(`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lon.toFixed(6)}&heading=${Math.round(hd)}&pitch=${pitch}&fov=80`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (!consent) { for (const t of ['Rejeitar tudo', 'Reject all', 'Aceitar tudo', 'Accept all']) { const btn = p.getByRole('button', { name: t }).first(); if (await btn.isVisible().catch(() => false)) { await btn.click(); consent = true; break; } } }
  await p.waitForTimeout(Number(process.env.SV_WAIT ?? 15000));
  // the panorama itself renders black in a headless browser; the page's address carries Street View's own picture
  // link for this pano (6s...thumbnail?panoid=...): fetched at 1280x720, aimed the same way
  const m = decodeURIComponent(p.url()).match(/!1s([^!]+)!2e0/);
  if (m) {
    const r = await fetch(`https://streetviewpixels-pa.googleapis.com/v1/thumbnail?cb_client=maps_sv.tactile&w=1280&h=720&pitch=${-pitch}&panoid=${m[1]}&yaw=${Math.round(hd)}`);
    if (r.ok) { const { writeFileSync } = await import('node:fs'); writeFileSync(`data/sv-look/${name}.jpg`, Buffer.from(await r.arrayBuffer())); }
    else await p.screenshot({ path: `data/sv-look/${name}.jpg`, quality: 80, type: 'jpeg' });
  } else await p.screenshot({ path: `data/sv-look/${name}.jpg`, quality: 80, type: 'jpeg' });
  console.log(name, lat.toFixed(6), lon.toFixed(6), p.url().slice(0, 110));
}
await b.close();
