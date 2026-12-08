// Map fidelity audit, step 1 (8 Dec 2026, Diogo: "crosswalks placed wrongly, signs placed wrongly, buildings in the
// middle of the road, buildings that don't make sense"): one game load (idle priority, keepcpu so the arrays are
// still there) dumps what the game really built, after every filter and fix, to data/audit/dump.json:
//   buildings (the processed world: footprint, height, id), roads (centre line, width, class), the zebra stripes
//   (one quad each), every instanced prop (signs, bins, benches, ecopontos, bollards, planters... by mesh name).
// tools/map-audit.mjs then finds the suspects offline.
// Usage: URL=http://127.0.0.1:5474/ node tools/map-audit-dump.mjs
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
const url = (process.env.URL ?? 'http://127.0.0.1:5474/') + '?keepcpu';
mkdirSync('data/audit', { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
// idle CPU priority for the browser's processes (Diogo: hidden test browsers lag his PC)
execFile('powershell', ['-NoProfile', '-Command', "Start-Sleep 3; Get-Process chrome-headless-shell -ErrorAction SilentlyContinue | ForEach-Object { try { $_.PriorityClass = 'Idle' } catch {} }"]);
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => window.__vila, null, { timeout: 300000 });
const dump = await p.evaluate(() => {
  const v = window.__vila, W = v.world, R = (x) => Math.round(x * 100) / 100;
  const flat = (pts) => Array.from(pts, R);
  const buildings = W.buildings.map((bd) => ({ id: bd.id, t: bd.type, h: bd.height, n: bd.name, p: flat(bd.pts) }));
  const roads = W.roads.map((r) => ({ c: r.cls, w: r.width, d: r.drivable, o: r.oneway, ra: r.roundabout, br: r.bridge, n: r.name, p: flat(r.pts) }));
  const zebra = v.scene.getObjectByName('zebras');
  let zebraTris = [];
  if (zebra) { zebra.updateMatrixWorld(true); const pos = zebra.geometry.attributes.position, idx = zebra.geometry.index, e = zebra.matrixWorld.elements; const n = idx ? idx.count : pos.count; const P = (i) => { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); return [R(e[0] * x + e[4] * y + e[8] * z + e[12]), R(e[2] * x + e[6] * y + e[10] * z + e[14])]; }; for (let t = 0; t < n; t += 3) zebraTris.push([...P(idx ? idx.getX(t) : t), ...P(idx ? idx.getX(t + 1) : t + 1), ...P(idx ? idx.getX(t + 2) : t + 2)]); }
  const props = {};
  v.scene.updateMatrixWorld(true);
  const m4 = new v.camera.matrixWorld.constructor(), pos = new v.camera.position.constructor();
  v.scene.traverse((o) => {
    if (!o.isInstancedMesh) return;
    const path = []; for (let a = o; a && a !== v.scene; a = a.parent) path.unshift(a.name || a.type);
    const key = path.slice(-3).join('/'), list = (props[key] ??= []);
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); pos.setFromMatrixPosition(m4); const yaw = Math.atan2(m4.elements[8], m4.elements[10]); list.push([R(pos.x), R(pos.y), R(pos.z), Math.round(yaw * 180 / Math.PI)]); }
  });
  // the hand-built landmarks and photo-rebuilt houses: every 1 m cell where their geometry stands 2.5 m+ above the
  // ground (walls, roofs, kiosks; not paving, kerbs or benches), with the mesh name
  const tall = {}, terr = v.terrain;
  const lm = v.scene.getObjectByName('landmarks');
  if (lm) lm.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.visible && false) return;
    const g = o.geometry, pos = g?.attributes?.position; if (!pos || !pos.array?.length) return;
    o.updateMatrixWorld(true); const e = o.matrixWorld.elements;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (wy - terr.heightAt(wx, wz) < 2.5) continue; const k = Math.round(wx) + ',' + Math.round(wz); if (!tall[k]) tall[k] = o.name || o.parent?.name || '?'; }
  });
  // every placement of the street furniture (bins, ecopontos, benches, bollards...), not just those near the camera
  const life = {}; for (const k of Object.keys(v.life?.counts ?? {}).map((q) => q.replace(/^n_/, ''))) { try { const w = v.life.where(k); if (w?.length) life[k] = Array.from(w, R); } catch { /* */ } }
  return { origin: { lat: 37.19463, lon: -7.41563 }, buildings, roads, zebraTris, props, tall, life, lifeCounts: v.life?.counts ?? {} };
});
writeFileSync('data/audit/dump.json', JSON.stringify(dump));
console.log('buildings', dump.buildings.length, 'roads', dump.roads.length, 'zebra tris', dump.zebraTris.length, 'prop meshes', Object.keys(dump.props).length);
console.log(Object.entries(dump.props).map(([k, l]) => k + ':' + l.length).sort().join('\n'));
await b.close();
