// Loading screen as a player sees it (not the headless auto-enter): gate -> click -> slideshow + real
// progress -> "Pronto · carrega em Enter" -> Enter -> game. Screenshots each stage.
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(process.env.URL ?? 'http://localhost:5199/', { waitUntil: 'commit', timeout: 120000 });
await p.waitForSelector('#ld-gate', { timeout: 60000 }); await p.waitForTimeout(900); await p.screenshot({ path: 'data/playtest/ld_1_intro.png' });
await p.waitForTimeout(3500); await p.screenshot({ path: 'data/playtest/ld_2_loading.png' });
await p.mouse.click(5, 450);                                   // a stray click: must not enter early
const vol = await p.evaluate(() => { const s = document.getElementById('ld-volume'); s.value = '20'; s.dispatchEvent(new Event('input')); return localStorage.getItem('vila.loadVol'); });
await p.waitForFunction(() => document.getElementById('ld-status')?.textContent.startsWith('Pronto'), null, { timeout: 240000 });
await p.waitForTimeout(1200); await p.screenshot({ path: 'data/playtest/ld_3_ready.png' });
const songPlaying = await p.evaluate(() => !document.getElementById('ld-song').paused);
const gateGone = await p.evaluate(() => document.getElementById('ld-gate')?.hidden);
await p.keyboard.press('Enter');
await p.waitForTimeout(1500); await p.screenshot({ path: 'data/playtest/ld_4_game.png' });
const gone = await p.evaluate(() => !document.getElementById('loading'));
console.log(JSON.stringify({ vol, songPlaying, gateGone, loadingGone: gone, errs }));
await b.close();
