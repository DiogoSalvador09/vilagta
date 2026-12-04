import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/test.html';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(url); await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 120000 }); await p.waitForTimeout(1500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [bi, kmh] of [[0, 40], [0, 80], [1, 80], [0, 130], [1, 130]]) {
  await p.waitForFunction(() => !window.__test.player.downed, null, { timeout: 25000 }).catch(() => {}); await sleep(400);
  await p.evaluate(([bi]) => { const T = window.__test, bk = T.bikes[bi]; T.drop(); bk.place(new T.V3(15, 0, -20), Math.PI); T.mount(bk, false);
    window.__F = { float: 0, bikePeak: 0, below: 0, frames: 0 }; const v = new T.V3();
    const f = () => { const d = T.player.down; if (d?.rag || d?.gu) { let low = Infinity; T.player.mesh.traverse((o) => { if (o.isBone) low = Math.min(low, o.getWorldPosition(v).y); }); window.__F.float = Math.max(window.__F.float, low); window.__F.frames++; if (low < -0.06) window.__F.below++; } if (!T.riding) window.__F.bikePeak = Math.max(window.__F.bikePeak, bk.root.position.y); requestAnimationFrame(f); }; requestAnimationFrame(f); }, [bi]);
  let w = false; for (let i = 0; i < 600; i++) { const s = await p.evaluate((bi) => [window.__test.bikes[bi].speed() * 3.6, !!window.__test.riding], bi); if (!s[1]) break; const want = s[0] < kmh - 1.5; if (want !== w) { w = want; want ? await p.keyboard.down('KeyW') : await p.keyboard.up('KeyW'); } await sleep(15); }
  await p.keyboard.up('KeyW'); await sleep(5000);
  const F = await p.evaluate(() => window.__F);
  console.log(['sport', 'dirt'][bi], `wall @${kmh}: lowest bone's highest point while down ${F.float.toFixed(2)} m (should stay < ~0.5) | frames with a bone > 6 cm under the floor ${F.below}/${F.frames} | crashed bike peak ${F.bikePeak.toFixed(2)} m`);
}
await b.close();
