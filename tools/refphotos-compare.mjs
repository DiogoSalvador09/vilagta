// Side-by-side sheets: a reference photo (left) and the game rendered from the same camera spot, heading and lens
// (right), one sheet per building, for the photo-matching passes (index from tools/refphotos-index.py).
//   node tools/refphotos-compare.mjs <photoDir> <outDir> <url> [--street="Rua X"] [--ids=1,2] [--limit=30] [--skip=0]
// PC-friendly: ONE headless browser, 800x550, sequential; run it at low priority (start /low). Photos stay local.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';

const [DIR, OUT, URL] = process.argv.slice(2);
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const STREET = arg('street', ''), IDS = arg('ids', '') ? arg('ids', '').split(',') : null, LIMIT = +arg('limit', 30), SKIP = +arg('skip', 0);
const VFOV = +arg('vfov', 55), TILT = +arg('tilt', 10);   // the photos: ~1600x1100 crops, ~55 deg tall, looking a little up
const W = 800, H = 550;
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
fs.mkdirSync(OUT, { recursive: true });

// pick buildings: by id list, or by street (the photo's folder), skipping hand-built landmarks is the caller's job
let ids = IDS ?? Object.keys(idx).filter((id) => idx[id].some((p) => !STREET || p.file.includes(`/${STREET}/`)));
ids = ids.slice(SKIP, SKIP + LIMIT);
// best photo: newest Street View 8-30 m away, else newest of any
const best = (list) => list.filter((p) => p.dist >= 8 && p.dist <= 30 && p.src === 'Google Street View')[0] ?? list.filter((p) => p.dist >= 6 && p.dist <= 35)[0] ?? list[0];

const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(URL); await page.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await page.click('#game').catch(() => {}); await page.keyboard.press('Enter').catch(() => {}); await page.waitForTimeout(5000);
await page.addStyleTag({ content: 'body > *:not(canvas):not(#game) { display:none !important } #game > *:not(canvas) { display:none !important }' });
await page.evaluate(() => window.__vila.setSky(1));
const log = [];
for (const id of ids) {
  const ph = best(idx[id]);
  if (!ph) continue;
  // aim along the photo's own heading (the CSV distance is to the building's map pin, not to the wall: the photos
  // are close views across the street), lens ~55 deg vertical, tilted up ~10 deg like the photos
  const a = (ph.heading * Math.PI) / 180, dx = Math.sin(a), dz = -Math.cos(a);   // compass: 0 = north = -z
  const ok = await page.evaluate(([x, z, dx, dz, f, tilt]) => {
    const V = window.__vila, g = V.terrain.heightAt(x, z);
    V.view([x, g + 2.5, z], [x + dx * 20, g + 2.5 + 20 * Math.tan(tilt), z + dz * 20], f);
    return true;
  }, [ph.cx, ph.cz, dx, dz, VFOV, (TILT * Math.PI) / 180]);
  if (!ok) continue;
  await page.waitForTimeout(1600);
  const shot = await page.screenshot({ type: 'jpeg', quality: 82 });
  const photo = await sharp(path.join(DIR, ph.file)).resize(W, H, { fit: 'cover' }).jpeg({ quality: 82 }).toBuffer();
  const label = Buffer.from(`<svg width="${W * 2}" height="28"><rect width="100%" height="100%" fill="#111"/><text x="8" y="19" font-family="Arial" font-size="15" fill="#fff">${id}  ·  ${ph.site.replace(/[<&>]/g, '')}  ·  ${ph.src} ${ph.date}  ·  ${ph.dist} m  |  GAME →</text></svg>`);
  await sharp({ create: { width: W * 2, height: H + 28, channels: 3, background: '#111' } })
    .composite([{ input: label, top: 0, left: 0 }, { input: photo, top: 28, left: 0 }, { input: shot, top: 28, left: W }])
    .jpeg({ quality: 80 }).toFile(path.join(OUT, `${id}.jpg`));
  log.push({ id, photo: ph.file, site: ph.site });
}
fs.writeFileSync(path.join(OUT, 'sheets.json'), JSON.stringify(log, null, 1));
console.log(`${log.length} sheets -> ${OUT}; page errors: ${errs.length ? errs.join(' | ') : 'none'}`);
await browser.close();
