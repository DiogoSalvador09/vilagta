// Loading screen as a player sees it (not the headless auto-enter): gate -> click -> slideshow + real
// progress -> "Pronto · carrega em Enter" -> Enter -> game. Screenshots each stage.
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(process.env.URL ?? 'http://localhost:5199/', { waitUntil: 'commit', timeout: 120000 });
await p.waitForSelector('#ld-gate', { timeout: 60000 }); await p.waitForTimeout(2500); await p.screenshot({ path: 'data/playtest/ld_1_gate.png' });
await p.waitForTimeout(1500); await p.screenshot({ path: 'data/playtest/ld_1_gate.png' }); await p.click('#ld-gate');
await p.waitForTimeout(2500); await p.screenshot({ path: 'data/playtest/ld_2_loading.png' });
await p.waitForFunction(() => document.getElementById('ld-status')?.textContent.startsWith('Pronto'), null, { timeout: 240000 });
await p.waitForTimeout(1200); await p.screenshot({ path: 'data/playtest/ld_3_ready.png' });
const songPlaying = await p.evaluate(() => !document.getElementById('ld-song').paused);
await p.keyboard.press('Enter');
await p.waitForTimeout(1500); await p.screenshot({ path: 'data/playtest/ld_4_game.png' });
const gone = await p.evaluate(() => !document.getElementById('loading'));
console.log(JSON.stringify({ songPlaying, loadingGone: gone, errs }));
await b.close();
