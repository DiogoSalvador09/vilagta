// The west strip's road-facing buildings read off Google Street View (8 Dec 2026, Diogo: "1:1 ... use every resource"):
// data/audit/specs-*.json (each building's Street View picture read by eye: floors, bays, shop or house front, roof,
// wall / trim colour, style, sign, notes, confidence; verdicts against the game) -> public/world/facade-specs.json
// (buildings.ts draws them, any world), the front walls (`edges`) worked out as the footprint's walls facing the
// Street View camera's spot on the road. Where a confident reading has more storeys than the LiDAR wall allows (a
// floor added after the 2024 survey, or an upstairs over a terrace the LiDAR's eave rule reads as the roof), the wall
// height follows the storeys (oeste-heights.json / oeste-extra.json). Street View is reference only (data/ only).
// Usage: node tools/oeste-specs.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const all = {};
for (const f of ['specs-oeste-1', 'specs-w2-a', 'specs-w2-b', 'specs-w2-c']) if (existsSync(`data/audit/${f}.json`)) Object.assign(all, read(`data/audit/${f}.json`));
// the cameras: label -> road point
const cam = {};
for (const [lab, x, z] of [...read('data/audit/oeste-sv.json'), ...read('data/audit/w2-sv.json')]) {
  const m = /^(?:sv|w2)(x?)(\d+)$/.exec(lab); if (m) cam[(m[1] ? '-' : '') + m[2]] = [x, z];
}
const OW = read('public/world/oeste-world.json'), XF = read('public/world/oeste-extra.json'), H = read('public/world/oeste-heights.json');
const ring = {}; for (const b of OW.buildings) ring[b.id] = b.p.map((v) => v / 10); for (const b of XF.buildings) ring[b.id] = b.p.map((v) => v / 10);
const specs = read('public/world/facade-specs.json');
let added = 0, raised = 0;
for (const [id, r] of Object.entries(all)) {
  const s = r.spec; if (!s || r.verdict === 'unclear' || r.verdict === 'extra' || (s.conf ?? 0) < 0.5 || !ring[id] || !cam[id]) continue;
  // front walls: outward normal toward the camera (cos > 0.5), the best-facing one and any other within 0.1 of it
  const p = ring[id], n = p.length / 2; let a2 = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
  const sg = a2 > 0 ? 1 : -1, [cx, cz] = cam[id], sc = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < 2) continue;
    // outward normal: ring CCW in x/z (positive shoelace) has the outside on the right of a -> b in this frame
    const tx = (bx - ax) / L, tz = (bz - az) / L, nx = tz * sg, nz = -tx * sg, mx = (ax + bx) / 2, mz = (az + bz) / 2, d = Math.hypot(cx - mx, cz - mz) || 1;
    sc.push({ i, cos: (nx * (cx - mx) + nz * (cz - mz)) / d }); }
  const best = Math.max(...sc.map((q) => q.cos)); if (!(best > 0.5)) continue;
  const edges = sc.filter((q) => q.cos > best - 0.1).map((q) => q.i);
  // (a block's trim is drawn as its whole ground-floor band: the thin string courses / frames the photo reads as trim
  //  painted a yellow guesthouse's ground floor dark grey; on blocks it is taken most of the way to the wall colour)
  const mix = (a, b, t) => '#' + [1, 3, 5].map((k) => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - t) + parseInt(b.slice(k, k + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const trim = s.style === 'block' && /^#[0-9a-f]{6}$/i.test(s.trim_colour ?? '') && /^#[0-9a-f]{6}$/i.test(s.wall_colour ?? '') ? mix(s.wall_colour, s.trim_colour, 0.3) : s.trim_colour;
  const out = { edges, floors: s.floors, bays: s.bays, ground: s.ground, roof: s.roof, wall_colour: s.wall_colour, trim_colour: trim, style: s.style, conf: Math.min(0.9, s.conf), notes: s.notes, src: 'streetview-2026' };
  if (s.sign?.text) out.sign = s.sign;
  specs[id] = out; added++;
  // storeys the LiDAR wall can't hold: the wall from the storeys (2.9 m each), the roof's rise kept
  if ((s.conf ?? 0) >= 0.6 && s.floors >= 2) {
    const want = s.floors * 2.9 + 0.2;
    if (H[id] && H[id][0] < want - 1.2) { const rise = Math.max(0, H[id][1] - H[id][0]); H[id] = [+want.toFixed(1), +(want + Math.min(rise, 2)).toFixed(1)]; raised++; }
    const xb = XF.buildings.find((b) => String(b.id) === id); if (xb && xb.h < want - 1.2) { xb.h = +want.toFixed(1); raised++; }
  }
}
// readings that belong to another footprint than the camera's pick (matched on the 2023 photo): Centrauto is the white
// workshop 375102318 at the back of its car park; 375102319 is only its south-east corner block (8 Dec 2026)
for (const [from, to, edges] of [['375102319', '375102318', [7]]]) if (specs[from]) specs[to] = { ...specs[from], edges };
writeFileSync('public/world/facade-specs.json', JSON.stringify(specs));
writeFileSync('public/world/oeste-heights.json', JSON.stringify(H));
writeFileSync('public/world/oeste-extra.json', JSON.stringify(XF));
console.log(`facade specs from Street View: ${added}; walls raised to their storeys: ${raised}`);
