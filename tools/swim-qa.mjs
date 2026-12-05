// Swimming QA in the real town: finds a quay edge by the marina, puts the player on it facing the water, walks him
// off (W), swims, treads water, turns; logs his height against the water and saves frames + a contact sheet.
// Usage: node tools/swim-qa.mjs <url> <outDir>
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:5397/', out = process.argv[3] ?? 'data/swim';
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await p.click('#game').catch(() => {}); await p.waitForTimeout(8000);
await p.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && !el.querySelector?.('canvas')) el.style.visibility = 'hidden'; });
// a quay edge: walk east from the town side of the marina until the ground drops under the water
const spot = await p.evaluate(() => {
  const V = window.__vila, T = V.terrain;
  for (const zz of [-250, -100, -50]) for (let r = 0; r < 150; r += 0.5) {
    const a = 0, x = 60 + r, z = zz, h = T.heightAt(x, z);
    const x2 = x + Math.cos(a) * 3, z2 = z + Math.sin(a) * 3, h2 = T.heightAt(x2, z2);
    if (h > -2.5 && h2 < -4.5 && V.phys.groundY(x, z, 5) !== null && V.phys.groundY(x, z, 5) < 1) {
      const head = Math.atan2(Math.cos(a), Math.sin(a));
      const P = V.player, v = P.mesh.position.constructor;
      P.spawnAt(new v(x + Math.cos(a) * 4, h + 0.1, z + Math.sin(a) * 4), head);
      return { x, z, h, a, head };
    }
  }
  return null;
});
console.log('quay edge', JSON.stringify(spot));
if (!spot) process.exit(1);
await p.waitForTimeout(1500);
await p.evaluate((h) => { window.__vila.footCam.yaw = h + Math.PI; }, spot.head);
const st = () => p.evaluate(() => { const P = window.__vila.player, m = P.mesh.position, bp = P.body.translation(); const bn = (n) => { let o = null; P.mesh.traverse((c) => { if (c.name === n) o = c; }); if (!o) return null; const v = new (P.mesh.position.constructor)(); o.getWorldPosition(v); return +v.y.toFixed(2); }; return { hips: bn('Bip01_Pelvis'), head: bn('Bip01_Head'), st: P.loco?.state, act: P.active, gr: P.grounded, vy: +P.vy.toFixed(2), g: window.__vila.phys.groundY(bp.x, bp.z, bp.y + 0.5), hasSwim: !!P.loco?.act.Swim, swim: P.swimming, down: !!P.down, meshY: +m.y.toFixed(2), feet: +(bp.y - 0.9).toFixed(2), sp: +P.speed.toFixed(2), x: +m.x.toFixed(1), z: +m.z.toFixed(1) }; });
let k = 0;
const shoot = async (n, label) => { for (let i = 0; i < n; i++) { await p.waitForTimeout(250); await p.screenshot({ path: `${out}/${String(k++).padStart(3, '0')}.png` }); } console.log(label, JSON.stringify(await st())); };
await p.keyboard.down('KeyW'); await shoot(12, 'walked off, 3 s');
await shoot(16, 'swimming W, 7 s');
await p.keyboard.down('KeyD'); await shoot(8, 'swim turning D');
await p.keyboard.up('KeyD'); await p.keyboard.down('ShiftLeft'); await shoot(8, 'fast swim (Shift)');
await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW'); await shoot(6, 'treading water');
await p.evaluate(() => { const V = window.__vila, P = V.player, m = P.mesh.position, f = P.facing; V.view([m.x + Math.cos(f) * 3.5, -2.9, m.z - Math.sin(f) * 3.5], [m.x, -3.5, m.z], 50); });
await shoot(4, 'side view, treading');
await p.keyboard.down('KeyW'); await shoot(6, 'side view, swimming');
await p.keyboard.up('KeyW');
// climbing out: in the water just off the quay, facing it, Space
await p.evaluate((sp) => { const V = window.__vila, P = V.player, v = P.mesh.position.constructor; P.spawnAt(new v(sp.x + 4.3, -4.7, sp.z), -Math.PI / 2); V.footCam.yaw = Math.PI / 2; }, spot);
await p.waitForTimeout(1500);
await p.evaluate(() => { window.__vila.debug.cam = null; });
console.log('before Space', JSON.stringify(await st()));
await p.keyboard.press('Space'); await shoot(12, 'after Space (3 s)');
console.log('water surface -3.4 | errors:', errors.length ? errors.slice(0, 4) : 'none');
execSync(`ffmpeg -y -loglevel error -framerate 4 -i ${out}/%03d.png -vf "scale=320:-1,tile=9x6" -frames:v 1 -update 1 ${out}/sheet.jpg`);
execSync(`ffmpeg -y -loglevel error -framerate 4 -i ${out}/%03d.png -c:v libx264 -pix_fmt yuv420p ${out}/swim.mp4`);
await b.close();
