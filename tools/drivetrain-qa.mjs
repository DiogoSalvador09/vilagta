// Drivetrain QA (docs/MOTORCYCLE_RESEARCH.md §1): on a flat slab 200 m up, logs every frame (rpm, gear, km/h,
// limiter cut, shift timer) through: W+S at a standstill (rev in place, limiter bounce), full throttle from rest
// through the gears (0-100, speed at each upshift, shift cut length), then S to a stop and S held (reverse).
// Usage: node tools/drivetrain-qa.mjs [sport|dirt] [url]
import { chromium } from 'playwright';
const kind = process.argv[2] ?? 'sport', url = process.argv[3] ?? 'http://localhost:5391/';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 320, height: 240 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(2500);
await p.evaluate((kind) => { const V = window.__vila, R = V.phys.R, W = V.phys.world, bk = V.bikes[kind === 'dirt' ? 1 : 0], T = bk.pos.constructor;
  W.createCollider(R.ColliderDesc.cuboid(3000, 0.5, 3000).setTranslation(0, 199.5, 0).setFriction(1)); bk.place(new T(0, 200, -1500), 0); V.player.spawnAt(new T(1.0, 200.1, -1500), 0); window.__bk = bk; }, kind);
await p.waitForTimeout(700); await p.keyboard.press('KeyF'); await p.waitForTimeout(3500);
await p.evaluate(() => { const bk = window.__bk; window.__log = []; const t0 = performance.now(); const f = () => { window.__log.push([+((performance.now() - t0) / 1000).toFixed(3), Math.round(bk.rpm), bk.gear, +(bk.speed() * 3.6).toFixed(1), bk.limCut ? 1 : 0, bk.shiftT > 0 ? 1 : 0]); requestAnimationFrame(f); }; requestAnimationFrame(f); });
const hold = async (keys, ms) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); for (const k of keys) await p.keyboard.up(k); };
const mark = (n) => p.evaluate((n) => window.__log.push(['#' + n]), n);
await mark('standrev'); await hold(['KeyS', 'KeyW'], 2500); await p.waitForTimeout(1200);
await mark('pull'); await hold(['KeyW'], 14000);
await mark('stop'); await hold(['KeyS'], 7000);
await mark('reverse'); await hold(['KeyS'], 2500);
const L = await p.evaluate(() => window.__log); await b.close();
const seg = (n) => { const i = L.findIndex((r) => r[0] === '#' + n); const j = L.findIndex((r, k) => k > i && typeof r[0] === 'string'); return L.slice(i + 1, j < 0 ? undefined : j); };
const sr = seg('standrev'); const cuts = sr.filter((r, i) => r[4] && !sr[i - 1]?.[4]).length;
console.log(`[${kind}] standstill rev: max rpm ${Math.max(...sr.map((r) => r[1]))}, max km/h ${Math.max(...sr.map((r) => r[3]))}, limiter cuts ${cuts} in ${(sr.at(-1)[0] - sr[0][0]).toFixed(1)} s, rpm at +0.3s ${sr.find((r) => r[0] - sr[0][0] > 0.3)?.[1]}, +1s ${sr.find((r) => r[0] - sr[0][0] > 1)?.[1]}`);
const pu = seg('pull'); const t0 = pu[0][0];
const t100 = pu.find((r) => r[3] >= 100); console.log(`0-100 km/h: ${t100 ? (t100[0] - t0).toFixed(2) + ' s' : 'not reached'}; top ${Math.max(...pu.map((r) => r[3]))} km/h`);
let shifts = []; for (let i = 1; i < pu.length; i++) if (pu[i][2] !== pu[i - 1][2]) { let j = i; while (j < pu.length && pu[j][5]) j++; shifts.push(`${pu[i - 1][2]}->${pu[i][2]} at ${pu[i - 1][3]} km/h ${pu[i - 1][1]}->${pu[Math.min(pu.length - 1, i + 2)][1]} rpm, cut ${((pu[j - 1]?.[0] ?? pu[i][0]) - pu[i][0] + 0.016).toFixed(3)} s`); }
console.log(shifts.join('\n'));
const lc = pu.filter((r, i) => r[4] && !pu[i - 1]?.[4]).length; console.log(`limiter cuts while pulling: ${lc}`);
const st = seg('stop'); console.log(`braked to ${st.at(-1)[3]} km/h, gear ${st.at(-1)[2]}, rpm ${st.at(-1)[1]}`);
const rv = seg('reverse'); console.log(`reverse: min speed ${Math.min(...rv.map((r) => r[3]))} km/h (bike.speed sign), end ${rv.at(-1)[3]}`);
console.log('errors:', errs.length ? errs.slice(0, 3) : 'none');
