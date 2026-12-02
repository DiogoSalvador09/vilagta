// Headless playtest: loads the game in a hidden Chromium (never on screen), drives a scripted route,
// saves screenshots and prints load time, FPS, speed and any page errors.
// Usage: node tools/playtest.mjs [url] [outDir]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:5199/';
const out = process.argv[3] ?? 'data/playtest';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });

const t0 = Date.now();
await page.goto(url, { waitUntil: 'domcontentloaded' });
try {
  await page.waitForFunction(() => window.__vila, null, { timeout: 120000 });
} catch {
  console.log('NEVER LOADED. label:', await page.textContent('#load-label').catch(() => '?'));
  console.log(errors.join('\n'));
  await page.screenshot({ path: `${out}/00_fail.png` });
  await browser.close();
  process.exit(1);
}
const info = () => page.evaluate(() => window.__vila.info());
console.log(`loaded in ${((Date.now() - t0) / 1000).toFixed(1)}s (game says ${await page.evaluate(() => window.__vila.loadSeconds.toFixed(1))}s)`);
await page.click('#game');
await page.waitForTimeout(1500);
const shot = async (name) => { await page.screenshot({ path: `${out}/${name}.png` }); console.log(name, JSON.stringify(await info())); };
await shot('01_start');

const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of keys) await page.keyboard.up(k); };
await hold(['KeyW'], 4000); await shot('02_accel4s');
await hold(['KeyW'], 3000); await shot('03_accel7s');
await hold(['KeyS'], 2500); await shot('04_braked');
await hold(['KeyW', 'KeyA'], 2500); await shot('05_left');
await hold(['KeyW', 'KeyD'], 2500); await shot('06_right');
await page.keyboard.down('KeyQ'); await page.mouse.move(640, 360); await page.mouse.move(900, 200, { steps: 5 }); await page.waitForTimeout(400); await shot('07_wheel'); await page.keyboard.up('KeyQ');
await page.keyboard.press('KeyV'); await page.waitForTimeout(600); await shot('08_farcam');
await page.keyboard.press('KeyV'); await page.keyboard.press('KeyV');
// Presets cycle from afternoon: golden, sunset, night, morning, midday, afternoon.
const t = async () => { await page.keyboard.press('KeyT'); await page.waitForTimeout(900); };
await t(); await shot('09_golden');
await t(); await t(); await shot('10_night');
await t(); await shot('10b_morning'); await t(); await shot('10c_midday'); await t();
await page.keyboard.press('KeyM'); await page.waitForTimeout(600); await shot('11_map'); await page.keyboard.press('KeyM');
console.log('errors:', errors.length ? '\n' + errors.join('\n') : 'none');
await browser.close();
