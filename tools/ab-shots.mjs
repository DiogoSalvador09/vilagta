// Same frames from two builds, for a look A/B of a perf change (7 Dec 2026): the game at noon with the clock and the
// world held still, the camera at fixed spots (the praça, the river, street views) and at spots found in the scene
// (each walkable landmark from outside and from inside, the photo-rebuilt houses' tiles near the praça).
// Usage: URL=http://127.0.0.1:5471/ TAG=base node tools/ab-shots.mjs   -> data/ab/<TAG>/NN-name.png
//        node tools/ab-shots.mjs --diff base new                       -> data/ab/diff-<base>-<new>/ + mean |diff| per spot
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, existsSync } from 'node:fs';
import sharp from 'sharp';

if (process.argv[2] === '--diff') {
  const [, , , A, B] = process.argv, out = `data/ab/diff-${A}-${B}`;
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(`data/ab/${A}`).filter((f) => f.endsWith('.png'))) {
    if (!existsSync(`data/ab/${B}/${f}`)) { console.log(f, 'missing in', B); continue; }
    const a = await sharp(`data/ab/${A}/${f}`).raw().toBuffer({ resolveWithObject: true });
    const b = await sharp(`data/ab/${B}/${f}`).raw().toBuffer({ resolveWithObject: true });
    const { width: w, height: h, channels: c } = a.info, d = Buffer.alloc(w * h * 3);
    let sum = 0, big = 0;
    for (let i = 0, j = 0; i < a.data.length; i += c, j += 3) {
      const e = (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2])) / 3;
      sum += e; if (e > 24) big++;
      d[j] = d[j + 1] = d[j + 2] = Math.min(255, e * 4);
    }
    const diff = await sharp(d, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
    await sharp({ create: { width: w * 3, height: h, channels: 3, background: '#000' } })
      .composite([{ input: `data/ab/${A}/${f}`, left: 0, top: 0 }, { input: `data/ab/${B}/${f}`, left: w, top: 0 }, { input: diff, left: w * 2, top: 0 }])
      .jpeg({ quality: 80 }).toFile(`${out}/${f.replace('.png', '.jpg')}`);
    console.log(f.padEnd(34), 'mean |diff|', (sum / (w * h)).toFixed(2), ' pixels off by >24:', (100 * big / (w * h)).toFixed(2) + '%');
  }
  process.exit(0);
}

const url = process.env.URL ?? 'http://127.0.0.1:5471/', tag = process.env.TAG ?? 'a';
const out = `data/ab/${tag}`; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' || /memoryTrim\] freed data read/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => window.__vila, null, { timeout: 240000 });
const spots = await p.evaluate(([HOUR, WEATHER, SPOTS0]) => {
  const SPOTS = SPOTS0 ? SPOTS0.map(([n, a, b]) => [n, [a[0], window.__vila.terrain.heightAt(a[0], a[2]) + a[1], a[2]], [b[0], window.__vila.terrain.heightAt(b[0], b[2]) + b[1], b[2]]]) : null;
  const v = window.__vila; v.debug.timeScale = 0.00001; v.sky.hours = Number(HOUR); v.sky.tick(0);
  if (WEATHER >= 0) v.weather.set(WEATHER);   // the live weather changes between runs: WEATHER=0 holds it clear
  const S = [['praca', [30, 6, 40], [0, 2, 0]], ['grid', [-60, 1.8, -20], [-60, 1.8, -90]], ['river', [200, 3, 40], [190, 3, -80]], ['west', [-500, 2, 200], [-430, 2, 200]]];
  const box = new v.camera.constructor().position.constructor;   // (THREE.Vector3 without importing three)
  const centre = (o) => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh || !m.geometry?.boundingSphere) return; const c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], c.getComponent(i)); mx[i] = Math.max(mx[i], c.getComponent(i)); } }); return [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2]; };
  for (const n of ['montepio', 'reinaldo15', 'bloco-d', 'hotelaria', 'quiosque-farol', 'escola-caldeira', 'mercado', 'church', 'tasquinha']) {
    const o = v.scene.getObjectByName(n); if (!o) continue;
    const [x, y, z] = centre(o), gy = v.terrain.heightAt(x, z);
    S.push([n + '-out', [x + 22, gy + 6, z + 18], [x, gy + 4, z]]);
    S.push([n + '-in', [x + 1.5, gy + 1.7, z + 1.2], [x - 3, gy + 1.3, z - 2]]);
  }
  const rb = v.scene.getObjectByName('ref-builds');
  if (rb) { const tiles = []; rb.traverse((m) => { if (m.isMesh && m.geometry?.boundingSphere && !m.userData.cullDist) { const c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); tiles.push([Math.hypot(c.x, c.z), c]); } });
    tiles.sort((a, b) => a[0] - b[0]); for (const [, c] of tiles.slice(0, 40).filter((_, i) => i % 8 === 0)) { const gy = v.terrain.heightAt(c.x, c.z); S.push(['ref-' + Math.round(c.x) + '_' + Math.round(c.z), [c.x + 30, gy + 3, c.z + 30], [c.x, gy + 5, c.z]]); } }
  if (SPOTS) return SPOTS;   // SPOTS='[[name,[x,y,z],[lx,ly,lz]],...]' (y: metres above the ground): only these
  void box; return S;
}, [Number(process.env.HOUR ?? 13), Number(process.env.WEATHER ?? -1), process.env.SPOTS ? JSON.parse(process.env.SPOTS) : null]);   // HOUR=22: at night (lamps, the flats' room lights)
let i = 0;
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;   // ONLY=regex: just those spots
for (const [name, pos, look] of spots) {
  if (only && !only.test(name)) { i++; continue; }
  await p.evaluate(([pos, look, fov]) => window.__vila.view(pos, look, fov), [pos, look, Number(process.env.FOV ?? 62)]);   // FOV=80: Street View pairs
  await p.evaluate(() => new Promise((r) => { let k = 0; const f = () => (++k > 45 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
  await p.screenshot({ path: `${out}/${String(i++).padStart(2, '0')}-${name}.png` });
}
console.log(tag, spots.length, 'shots in', out, errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 12).join('\n') : 'no errors');
await b.close();
