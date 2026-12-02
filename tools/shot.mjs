// Quick headless screenshot with optional JS to run in the page first.
// Usage: node tools/shot.mjs out.png "<js run after load>" [waitMs]
import { chromium } from 'playwright';
const [out = 'data/playtest/shot.png', js = '', wait = '1500'] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on('console', (m) => { if (!['log', 'info', 'debug'].includes(m.type())) logs.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await page.goto(process.env.URL ?? 'http://localhost:5199/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__vila, null, { timeout: 120000 }).catch(() => logs.push('never loaded'));
if (js) console.log('eval:', JSON.stringify(await page.evaluate(js).catch((e) => 'ERR ' + e.message)));
await page.waitForTimeout(Number(wait));
await page.screenshot({ path: out });
const shown = logs.filter((l) => !/warning X4000/.test(l)).map((l) => l.slice(0, 700)).slice(0, 20);
console.log(shown.length ? shown.join('\n') : 'no errors');
await browser.close();
