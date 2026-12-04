import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5391/test.html';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(url); await p.waitForFunction(() => window.__test && !document.getElementById('loading'), null, { timeout: 120000 }); await p.waitForTimeout(1500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rec = (bi) => p.evaluate((bi) => { const T = window.__test, bk = T.bikes[bi]; window.__q = []; const t0 = performance.now(); const f = () => { const d = T.player.down; let pel = null, head = null; if (d?.rag) { pel = d.rag.partPos('pelvis'); head = d.rag.partPos('head'); } window.__q.push([(performance.now() - t0) / 1000, !!T.riding, pel ? +pel.y.toFixed(2) : null, head ? +head.y.toFixed(2) : null, +bk.root.position.y.toFixed(2)]); if (window.__q.length < 900) requestAnimationFrame(f); }; requestAnimationFrame(f); }, bi);
const place = async (bi, x, z, h) => { await p.waitForFunction(() => !window.__test.player.downed, null, { timeout: 20000 }).catch(() => {}); await sleep(300); await p.evaluate(([bi, x, z, h]) => { const T = window.__test, bk = T.bikes[bi]; window.__bi = bi; T.drop(); bk.place(new T.V3(x, 0, z), h); T.mount(bk, false); }, [bi, x, z, h]); await sleep(500); };
const drive = async (bi, kmh, stop, onAir) => { let w = false, air = false; for (let i = 0; i < 2500; i++) { const s = await p.evaluate((bi) => { const T = window.__test, bk = T.bikes[bi]; return [bk.speed() * 3.6, !!bk.air, !!T.riding, (bk.airPitch || 0) * 57.3]; }, bi); if (!s[2]) break; if (!air && s[1]) { air = true; await onAir?.(); } if (air && s[3] > 170) await p.keyboard.up('ShiftLeft'); if (stop && stop(s)) break; if (!air) { const want = s[0] < kmh - 1.5; if (want !== w) { w = want; want ? await p.keyboard.down('KeyW') : await p.keyboard.up('KeyW'); } } await sleep(10); } for (const k of ['KeyW', 'ShiftLeft', 'KeyD']) await p.keyboard.up(k); };
const summary = async (label) => { await sleep(3500); const Q = await p.evaluate(() => window.__q); const off = Q.findIndex((r) => !r[1]); if (off < 0) { console.log(label, 'no crash'); return; }
  const R = Q.slice(off).filter((r) => r[2] !== null); const pel0 = R[0]?.[2], pel1 = Q[off - 1]?.[2];
  console.log('   pelvis at the throw', pel0, '(bike before', Q[off - 1]?.[4], ')');
  const pelMax = Math.max(...R.map((r) => r[2])), headBelow = R.find((r) => r[3] < r[2]); const bikeMax = Math.max(...Q.slice(off).map((r) => r[4]));
  console.log(label, `| rider pelvis peak ${pelMax.toFixed(2)} m | head below pelvis after ${headBelow ? (headBelow[0] - Q[off][0]).toFixed(2) + ' s' : 'never'} | bike peak after crash ${bikeMax.toFixed(2)} m`); };
for (const bi of [1, 0]) { await place(bi, 30, -150, 0); await rec(bi); await drive(bi, 148, null, async () => { await p.keyboard.up('KeyW'); await p.keyboard.down('ShiftLeft'); }); await summary(['sport', 'dirt'][bi] + ' upside-down landing (released 170)'); }
for (const [bi, kmh] of [[0, 40], [0, 80], [1, 80]]) { await place(bi, 15, -60, Math.PI); await rec(bi); await drive(bi, kmh); await summary(['sport', 'dirt'][bi] + ' wall @' + kmh); }
await place(0, 18.5, -20, Math.PI + 0.12); await rec(0); await p.keyboard.down('KeyD'); await drive(0, 110); await summary('sport side swipe @110');
await b.close();
