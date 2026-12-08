// Buildings with see-through walls / roofs or broken textures (8 Dec 2026, Diogo: "look for buildings with bugged
// texture or see through roofs or walls"). One game load (idle priority), checks every building mesh in the scene:
//  - inward walls: a near-vertical triangle of a single-sided material whose front faces into a building footprint
//    (point 0.3 m in front inside, 0.3 m behind outside): culled from the street, so the wall reads as a hole;
//  - upside-down roofs: a near-horizontal triangle at roof height (2 m+ over the ground) inside a footprint whose front
//    faces down: culled from above, the roof reads as a hole;
//  - textures: a textured material whose image failed / is empty, NaN UVs, or a triangle whose texture density is wildly
//    off its mesh's median (a stretched smear) on a big triangle.
// Writes data/audit/report-faces.json (each hit: mesh name, position, building id).
// Then the ray check: a wall hit only counts when a ray from 1.5 m outside meets nothing facing it; a roof hit when
// nothing facing up covers it. Limits (8 Dec run): the roof check flags flat roofs whose top and soffit are coplanar
// (false positives), and the wall check flags rebuilt houses whose drawn ring differs from the OSM footprint. Look at
// every hit in the game (tools/ab-shots.mjs) before changing anything: that run found no real see-through faces.
import { chromium } from 'playwright';
import { writeFileSync, readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
const url = (process.env.URL ?? 'http://127.0.0.1:5475/') + '?keepcpu';
const D = JSON.parse(readFileSync('data/audit/dump.json', 'utf8'));
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
execFile('powershell', ['-NoProfile', '-Command', "Start-Sleep 3; Get-Process chrome-headless-shell -ErrorAction SilentlyContinue | ForEach-Object { try { $_.PriorityClass = 'Idle' } catch {} }"]);
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => window.__vila, null, { timeout: 300000 });
await p.waitForTimeout(8000);
const rep = await p.evaluate((B) => {
  const v = window.__vila, terr = v.terrain;
  // footprints in a 10 m grid
  const G = new Map(), gk = (x, z) => Math.floor(x / 10) + ',' + Math.floor(z / 10);
  B.forEach((bd, i) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const q = bd.p; for (let k = 0; k < q.length; k += 2) { x0 = Math.min(x0, q[k]); x1 = Math.max(x1, q[k]); z0 = Math.min(z0, q[k + 1]); z1 = Math.max(z1, q[k + 1]); }
    for (let a = Math.floor(x0 / 10); a <= Math.floor(x1 / 10); a++) for (let c = Math.floor(z0 / 10); c <= Math.floor(z1 / 10); c++) { const k = a + ',' + c; (G.get(k) ?? G.set(k, []).get(k)).push(i); } });
  const pip = (x, z, q) => { let c = false; for (let i = 0, j = q.length / 2 - 1; i < q.length / 2; j = i++) { const xi = q[i * 2], zi = q[i * 2 + 1], xj = q[j * 2], zj = q[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const inB = (x, z) => { for (const i of G.get(gk(x, z)) ?? []) if (pip(x, z, B[i].p)) return i; return -1; };
  const walls = [], roofs = [], tex = [], seen = new Set();
  // every triangle of the building meshes, for the ray checks: [ax,ay,az,bx,by,bz,cx,cy,cz, double], 2 m xz grid
  const TR = [], TG = new Map(), tk = (a, c) => a * 100003 + c;
  const addTri = (A, Bv, C, dbl) => { const i = TR.length; TR.push([...A, ...Bv, ...C, dbl ? 1 : 0]);
    const x0 = Math.floor(Math.min(A[0], Bv[0], C[0]) / 2), x1 = Math.floor(Math.max(A[0], Bv[0], C[0]) / 2), z0 = Math.floor(Math.min(A[2], Bv[2], C[2]) / 2), z1 = Math.floor(Math.max(A[2], Bv[2], C[2]) / 2);
    if ((x1 - x0) * (z1 - z0) > 400) return;
    for (let a = x0; a <= x1; a++) for (let c = z0; c <= z1; c++) { const k = tk(a, c); (TG.get(k) ?? TG.set(k, []).get(k)).push(i); } };
  // does the segment p -> p + d*len hit a triangle seen from p's side (front-facing toward the ray, or double-sided)?
  const hitSeg = (px, py, pz, dx, dy, dz, len, skip) => {
    const steps = Math.ceil(len / 1.5) + 1, cand = new Set();
    for (let s2 = 0; s2 <= steps; s2++) { const t = (len * s2) / steps, x = px + dx * t, z = pz + dz * t; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const i of TG.get(tk(Math.floor(x / 2) + a, Math.floor(z / 2) + c)) ?? []) cand.add(i); }
    for (const i of cand) { if (i === skip) continue; const T = TR[i];
      const e1x = T[3] - T[0], e1y = T[4] - T[1], e1z = T[5] - T[2], e2x = T[6] - T[0], e2y = T[7] - T[1], e2z = T[8] - T[2];
      const qx = dy * e2z - dz * e2y, qy = dz * e2x - dx * e2z, qz = dx * e2y - dy * e2x, det = e1x * qx + e1y * qy + e1z * qz;
      if (Math.abs(det) < 1e-9) continue; if (det < 0 && !T[9]) continue;   // back face toward the ray: culled
      const inv = 1 / det, sx = px - T[0], sy = py - T[1], sz = pz - T[2], u = (sx * qx + sy * qy + sz * qz) * inv; if (u < 0 || u > 1) continue;
      const rx = sy * e1z - sz * e1y, ry = sz * e1x - sx * e1z, rz = sx * e1y - sy * e1x, w = (dx * rx + dy * ry + dz * rz) * inv; if (w < 0 || u + w > 1) continue;
      const t = (e2x * rx + e2y * ry + e2z * rz) * inv; if (t > 0.01 && t < len) return true; }
    return false;
  };
  const cands = [];
  const root = v.scene;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
    const name = o.name || o.parent?.name || '?';
    if (/sky|terrain|ground|water|sea|river|cloud|rain|road|zebra|tree|grass|shrub|norte|ponta|far/i.test(name)) return;
    const g = o.geometry, pos = g?.attributes?.position; if (!pos) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const groups = g.groups?.length ? g.groups : [{ start: 0, count: g.index ? g.index.count : pos.count, materialIndex: 0 }];
    const e = o.matrixWorld.elements, idx = g.index, uv = g.attributes.uv;
    const W = (i) => { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
    // texture sanity per material
    for (const m of mats) { if (!m || seen.has(m.uuid)) continue; seen.add(m.uuid); const t = m.map; if (t) { const im = t.image; const bad = !im || (im.width ?? im.videoWidth ?? 0) === 0; if (bad) tex.push({ kind: 'no-image', mesh: name, mat: m.name || m.type }); } }
    if (uv) { let nan = 0; for (let i = 0; i < uv.count; i++) if (!Number.isFinite(uv.getX(i)) || !Number.isFinite(uv.getY(i))) nan++; if (nan) tex.push({ kind: 'nan-uv', mesh: name, n: nan }); }
    const dens = [];
    for (const gr of groups) {
      const m = mats[gr.materialIndex ?? 0]; if (!m) continue;
      const single = m.side !== 2 /* DoubleSide */ && !m.transparent;
      for (let t = gr.start; t < gr.start + gr.count; t += 3) {
        const ia = idx ? idx.getX(t) : t, ib = idx ? idx.getX(t + 1) : t + 1, ic = idx ? idx.getX(t + 2) : t + 2;
        const A = W(ia), Bv = W(ib), C = W(ic);
        const ux = Bv[0] - A[0], uy = Bv[1] - A[1], uz = Bv[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const ar = Math.hypot(nx, ny, nz) / 2; if (ar < 0.5) continue;
        nx /= 2 * ar; ny /= 2 * ar; nz /= 2 * ar; if (m.side === 1 /* BackSide */) { nx = -nx; ny = -ny; nz = -nz; }
        const cx = (A[0] + Bv[0] + C[0]) / 3, cy = (A[1] + Bv[1] + C[1]) / 3, cz = (A[2] + Bv[2] + C[2]) / 3;
        if (uv && m.map) { const s0 = uv.getX(ia), t0 = uv.getY(ia), s1 = uv.getX(ib) - s0, t1 = uv.getY(ib) - t0, s2 = uv.getX(ic) - s0, t2 = uv.getY(ic) - t0; dens.push([Math.abs(s1 * t2 - s2 * t1) / 2 / ar, cx, cy, cz, ar]); }
        const ti = TR.length; addTri(A, Bv, C, !single);
        if (!single) continue;
        if (Math.abs(ny) < 0.25) {   // a wall
          const h = Math.hypot(nx, nz), fx = cx + nx / h * 0.3, fz = cz + nz / h * 0.3, bx = cx - nx / h * 0.3, bz = cz - nz / h * 0.3;
          const fi = inB(fx, fz), bi = inB(bx, bz);
          if (fi >= 0 && bi < 0 && cy - terr.heightAt(cx, cz) > 0.5) cands.push(['w', B[fi].id, cx, cy, cz, nx / h, nz / h, ar, name, ti]);
        } else if (ny < -0.6 && cy - terr.heightAt(cx, cz) > 2) {   // a down-facing flat piece at roof height
          const bi = inB(cx, cz); if (bi < 0) continue;
          // only if nothing else in this mesh roofs it: an eaves soffit / balcony underside is fine (a roof above it)
          cands.push(['r', B[bi].id, cx, cy, cz, 0, 0, ar, name, ti]);
        }
      }
    }
    if (dens.length > 20) { const s = dens.map((d) => d[0]).filter((x) => x > 0).sort((a, c) => a - c), med = s[Math.floor(s.length / 2)];
      for (const d of dens) if (d[4] > 4 && med > 0 && (d[0] < med / 40)) tex.push({ kind: 'stretched', mesh: name, at: [+d[1].toFixed(1), +d[2].toFixed(1), +d[3].toFixed(1)], area: +d[4].toFixed(1), ratio: +(d[0] / med).toFixed(4) }); }
  });
  // a wall candidate is see-through when a ray from 1.5 m outside, aimed at it, meets nothing facing it before it
  // (and passes it: the candidate itself is culled); a roof one when nothing facing up covers it within 25 m above
  for (const c of cands) {
    const [k, id, cx, cy, cz, ix, iz, ar, name, ti] = c;
    if (k === 'w') { if (!hitSeg(cx - ix * 1.5, cy, cz - iz * 1.5, ix, 0, iz, 2.5, ti)) walls.push([id, +cx.toFixed(1), +cy.toFixed(1), +cz.toFixed(1), +ar.toFixed(1), name, +ix.toFixed(2), +iz.toFixed(2)]); }
    else if (!hitSeg(cx, cy + 25, cz, 0, -1, 0, 24.95, ti)) roofs.push([id, +cx.toFixed(1), +cy.toFixed(1), +cz.toFixed(1), +ar.toFixed(1), name]);
  }
  return { walls, roofs, tex };
}, D.buildings);
writeFileSync('data/audit/report-faces.json', JSON.stringify(rep));
const by = (a) => { const m = {}; for (const r of a) m[r[0]] = (m[r[0]] ?? 0) + r[4]; return m; };
console.log('inward walls', rep.walls.length, 'tris in', Object.keys(by(rep.walls)).length, 'buildings; down-facing roof pieces', rep.roofs.length, 'in', Object.keys(by(rep.roofs)).length, '; texture issues', rep.tex.length);
await b.close();
