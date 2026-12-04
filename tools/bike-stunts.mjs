import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5393/test.html';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(url); await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 120000 }); await p.waitForTimeout(1500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const st = (bi) => p.evaluate((bi) => { const T = window.__test, bk = T.bikes[bi]; return { v: bk.speed() * 3.6, z: bk.root.position.z, y: bk.root.position.y, air: !!bk.air, down: !!bk.downed, riding: !!T.riding, pitch: (bk.pitch || 0) * 57.3, airPitch: (bk.airPitch || 0) * 57.3, heat: bk.tyreHeat || 0, land: bk.landDbg, pdown: T.player.downed, ppy: T.player.position().y }; }, bi);
const place = async (bi, x, z, h) => { await sleep(500); await p.waitForFunction(() => !window.__test.player.downed && !window.__test.rider?.busy, null, { timeout: 20000 }).catch(() => {}); await sleep(300); await p.evaluate(([bi, x, z, h]) => { const T = window.__test, bk = T.bikes[bi]; T.drop(); bk.place(new T.V3(x, 0, z), h); T.mount(bk, false); }, [bi, x, z, h]); await sleep(700); };
for (const bi of [0, 1]) {
  const name = bi ? 'dirt' : 'sport';
  // 1. backflip off the big ramp at 150: Shift held in the air until ~one turn
  await place(bi, 30, -150, 0);
  let w = true; await p.keyboard.down('KeyW'); let inAir = false, peakFlip = 0, maxY = 0, s;
  for (let i = 0; i < 1500; i++) { s = await st(bi); if (!inAir && s.air) { inAir = true; await p.keyboard.down('ShiftLeft'); }
    if (inAir) { peakFlip = Math.max(peakFlip, s.airPitch); maxY = Math.max(maxY, s.y); if (s.airPitch > 330) await p.keyboard.up('ShiftLeft'); }
    if (inAir && !s.air) break; if (!s.riding) break; if (!inAir) { const want = s.v < 150; if (want !== w) { w = want; want ? await p.keyboard.down('KeyW') : await p.keyboard.up('KeyW'); } } await sleep(15); }
  await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW'); await sleep(1200); const s2 = await st(bi);
  console.log(name, 'backflip: rotated', peakFlip.toFixed(0), 'deg, landing', JSON.stringify(s.land), '-> crashed:', s2.down || !s2.riding);
  // 2. bad landing on purpose (Shift+S in the air): no fall in the air, no bounce after
  await place(bi, 30, -150, 0);
  w = true; await p.keyboard.down('KeyW'); inAir = false; let fellInAir = false, afterMaxY = -1, landT = -1;
  for (let i = 0; i < 1500; i++) { s = await st(bi); if (!inAir && s.air) { inAir = true; await p.keyboard.up('KeyW'); await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyS'); }
    if (inAir && s.air && (!s.riding || s.down)) fellInAir = true; if (inAir && !s.air && landT < 0) landT = i;
    if (landT >= 0) afterMaxY = Math.max(afterMaxY, s.y); if (landT >= 0 && i - landT > 120) break;
    if (!inAir) { const want = s.v < 120; if (want !== w) { w = want; want ? await p.keyboard.down('KeyW') : await p.keyboard.up('KeyW'); } } await sleep(15); }
  await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyS'); await p.keyboard.up('KeyW');
  console.log(name, 'bad landing: fell in the air', fellInAir, '| crashed', s.down || !s.riding, '| bike max height after touchdown', afterMaxY.toFixed(2), 'm');
  // 3. stoppie from 80: Shift+S held 2.5 s
  await sleep(4000); await place(bi, 900, 300, -Math.PI / 2);
  w = true; await p.keyboard.down('KeyW'); for (let i = 0; i < 300; i++) { s = await st(bi); if (s.v > 80) break; await sleep(20); } await p.keyboard.up('KeyW');
  await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyS'); let minP = 0; const trace = [];
  for (let i = 0; i < 60; i++) { s = await st(bi); minP = Math.min(minP, s.pitch); if (i % 6 === 0) trace.push(Math.round(s.pitch)); if (!s.riding) break; await sleep(40); }
  await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyS');
  console.log(name, 'stoppie: deepest', minP.toFixed(0), 'deg, trace', trace.join(','), '| fell', s.down || !s.riding);
  // 4. burnout: W+S stopped
  await sleep(1500); await place(bi, 900, 360, -Math.PI / 2);
  await p.keyboard.down('KeyW'); await p.keyboard.down('KeyS'); const heat = [];
  for (let i = 0; i < 10; i++) { await sleep(200); s = await st(bi); heat.push(s.heat.toFixed(2)); }
  await p.keyboard.up('KeyS'); await sleep(800); await p.keyboard.up('KeyW');
  console.log(name, 'burnout tyre heat every 0.2 s (smoke once heat*1.6 > 0.15):', heat.join(' '));
}
await b.close();
