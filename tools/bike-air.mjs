import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/test.html';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(url); await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 120000 }); await p.waitForTimeout(1500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const st = () => p.evaluate(() => { const T = window.__test, bk = T.bikes[0]; return { v: bk.speed() * 3.6, z: bk.root.position.z, air: !!bk.air, riding: !!T.riding, down: !!bk.downed, h: bk.h, ap: (bk.airPitch || 0) * 57.3, y: bk.root.position.y }; });
const place = async (x, z, h) => { await p.waitForFunction(() => !window.__test.player.downed, null, { timeout: 20000 }).catch(() => {}); await p.evaluate(([x, z, h]) => { const T = window.__test, bk = T.bikes[0]; T.drop(); bk.place(new T.V3(x, 0, z), h); T.mount(bk, false); }, [x, z, h]); await sleep(600); };
const run = async (kmh, onAir, stopZ = 200) => { let w = false, airT = 0, t0 = 0, s, h0 = null, peakY = 0, out = {};
  for (let i = 0; i < 2000; i++) { s = await st(); if (!s.riding) break; if (s.air && !airT) { airT = 1; t0 = Date.now(); h0 = s.h; await onAir?.(); } if (s.air) peakY = Math.max(peakY, s.y); if (airT === 1 && !s.air) { airT = 2; out = { airS: (Date.now() - t0) / 1000, turnDeg: ((s.h - h0) * 57.3), peakY, apAtLand: s.ap }; }
    if (airT === 2 || s.z > stopZ) break; const want = !airT && s.v < kmh - 1.5; if (want !== w) { w = want; want ? await p.keyboard.down('KeyW') : await p.keyboard.up('KeyW'); } await sleep(10); }
  for (const k of ['KeyW', 'KeyA', 'ShiftLeft']) await p.keyboard.up(k); await sleep(1200); const s2 = await st(); return { ...out, crashed: s2.down || !s2.riding }; };
await place(120, -60, 0); console.log('hill crest @130:', JSON.stringify(await run(130)));
await place(0, -30, 0); console.log('medium @110 holding A in the air:', JSON.stringify(await run(110, async () => { await p.keyboard.down('KeyA'); })));
await place(30, -150, 0); console.log('big @150, Shift released at ~200 deg:', JSON.stringify(await run(150, async () => { await p.keyboard.down('ShiftLeft'); for (let i = 0; i < 300; i++) { const s = await st(); if (s.ap > 200 || !s.air) break; await sleep(10); } await p.keyboard.up('ShiftLeft'); })));
await place(30, -150, 0); console.log('big @150, Shift held to ~330 deg:', JSON.stringify(await run(150, async () => { await p.keyboard.down('ShiftLeft'); for (let i = 0; i < 400; i++) { const s = await st(); if (s.ap > 325 || !s.air) break; await sleep(10); } await p.keyboard.up('ShiftLeft'); })));
await b.close();
