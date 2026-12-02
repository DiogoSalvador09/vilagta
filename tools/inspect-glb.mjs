// Inspect a vehicle glb/gltf and guess its parts (for src/vrsa/bike.js buildReal / buildDirt mappings).
// Dependency-free: reads only the glTF JSON (accessor min/max are required for POSITION by the spec, so mesh
// bounds need no buffer decoding; works with meshopt/draco-compressed files too).
// Usage: node tools/inspect-glb.mjs <file.glb|file.gltf|http(s) url> [--depth N]
import { readFileSync } from 'node:fs';

const arg = process.argv[2];
const depthArg = process.argv.indexOf('--depth');
const MAXD = depthArg > 0 ? Number(process.argv[depthArg + 1]) : 6;
if (!arg) { console.log('usage: node tools/inspect-glb.mjs <file.glb|file.gltf|url> [--depth N]'); process.exit(1); }

// ---------- load JSON ----------
let buf;
if (/^https?:/.test(arg)) buf = Buffer.from(await (await fetch(arg)).arrayBuffer());
else buf = readFileSync(arg);
let json;
if (buf.readUInt32LE(0) === 0x46546c67) { // 'glTF'
  const len = buf.readUInt32LE(12);
  json = JSON.parse(buf.subarray(20, 20 + len).toString('utf8'));
} else json = JSON.parse(buf.toString('utf8'));

// ---------- tiny mat4 ----------
const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const trs = (n) => {
  if (n.matrix) return n.matrix.slice();
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  const xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
  return [(1 - 2 * (yy + zz)) * sx, 2 * (xy + wz) * sx, 2 * (xz - wy) * sx, 0, 2 * (xy - wz) * sy, (1 - 2 * (xx + zz)) * sy, 2 * (yz + wx) * sy, 0, 2 * (xz + wy) * sz, 2 * (yz - wx) * sz, (1 - 2 * (xx + yy)) * sz, 0, tx, ty, tz, 1];
};
const xf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const emptyBox = () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
const grow = (b, p) => { for (let i = 0; i < 3; i++) { b.min[i] = Math.min(b.min[i], p[i]); b.max[i] = Math.max(b.max[i], p[i]); } };
const union = (b, c) => { if (c.min[0] !== Infinity) { grow(b, c.min); grow(b, c.max); } };
const ok = (b) => b.min[0] !== Infinity;
const size = (b) => b.max.map((v, i) => v - b.min[i]);
const center = (b) => b.max.map((v, i) => (v + b.min[i]) / 2);
const f3 = (a) => a.map((v) => +v.toFixed(3));

// ---------- per-mesh local bounds / tris / materials ----------
const acc = json.accessors || [];
const meshInfo = (json.meshes || []).map((m) => {
  let tris = 0; const mats = new Set(); const corners = [];
  for (const p of m.primitives) {
    const pa = acc[p.attributes.POSITION];
    if (pa?.min && pa?.max) for (let k = 0; k < 8; k++) corners.push([k & 1 ? pa.max[0] : pa.min[0], k & 2 ? pa.max[1] : pa.min[1], k & 4 ? pa.max[2] : pa.min[2]]);
    const mode = p.mode ?? 4;
    if (mode === 4) tris += p.indices !== undefined ? acc[p.indices].count / 3 : (pa?.count || 0) / 3;
    if (p.material !== undefined) mats.add(p.material);
  }
  return { tris, mats, corners };
});

// ---------- walk the scene ----------
const nodes = json.nodes || [];
const scene = json.scenes?.[json.scene ?? 0] ?? { nodes: nodes.map((_, i) => i) };
const info = []; // per node: { i, name, depth, world, own box, sub box, tris (subtree), mats }
const visit = (i, parentM, depth, parent) => {
  const n = nodes[i];
  const M = mul(parentM, trs(n));
  const rec = { i, name: n.name || `node${i}`, depth, parent, children: n.children || [], own: emptyBox(), sub: emptyBox(), tris: 0, mats: new Set() };
  if (n.mesh !== undefined) { const mi = meshInfo[n.mesh]; for (const c of mi.corners) grow(rec.own, xf(M, c)); rec.tris += mi.tris; mi.mats.forEach((m) => rec.mats.add(m)); }
  union(rec.sub, rec.own);
  info[i] = rec;
  for (const c of rec.children) { const r = visit(c, M, depth + 1, i); union(rec.sub, r.sub); rec.tris += r.tris; r.mats.forEach((m) => rec.mats.add(m)); }
  return rec;
};
const all = emptyBox(); let totalTris = 0;
for (const r of scene.nodes) { const rec = visit(r, I(), 0, -1); union(all, rec.sub); totalTris += rec.tris; }

// ---------- frame: up = +y (glTF), forward = longest horizontal axis ----------
const S = size(all), C = center(all);
const fa = S[0] >= S[2] ? 0 : 2, sa = fa === 0 ? 2 : 0;   // forward axis, side axis
const L = S[fa];
// Which end is the front? The front wheel has the steering/fork + bars above it: more mass high up near that end.
const endScore = (sign) => {
  let s = 0;
  for (const r of info) if (r && ok(r.own)) { const c = center(r.own); const t = (c[fa] - C[fa]) / (L / 2) * sign; if (t > 0.35 && c[1] > all.min[1] + S[1] * 0.55) s += r.tris ? Math.log(1 + r.tris) : 0; }
  return s;
};
const fsign = endScore(1) >= endScore(-1) ? 1 : -1;
const forward = (fsign > 0 ? '+' : '-') + (fa === 0 ? 'x' : 'z');
const along = (p) => (p[fa] - C[fa]) * fsign;     // + = towards the front
const side = (p) => p[sa] - C[sa];

// ---------- heuristics ----------
const ground = all.min[1];
const cand = info.filter((r) => r && ok(r.sub));
// Wheel: side-view bbox ~square (forward size ~= height), thin across, bottom ~on the ground, near an end.
const wheelScore = (r) => {
  const s = size(r.sub), c = center(r.sub);
  const dia = (s[fa] + s[1]) / 2;
  if (dia < L * 0.22 || dia > L * 0.55) return -1;
  const round = 1 - Math.abs(s[fa] - s[1]) / dia;           // 1 = perfectly round in side view
  const thin = s[sa] < dia * 0.7 ? 1 : 0.3;
  const low = 1 - Math.min(1, Math.abs(r.sub.min[1] - ground) / (S[1] * 0.08));
  const end = Math.min(1, Math.abs(along(c)) / (L * 0.3));
  return round * 2 + thin + low * 2 + end;
};
const wheels = cand.map((r) => ({ r, s: wheelScore(r) })).filter((x) => x.s > 3.5).sort((a, b) => b.s - a.s);
// prefer the highest node in the tree among near-identical boxes (a wheel group, not its tyre alone)
const pick = (list, wantFront) => {
  const l = list.filter((x) => (along(center(x.r.sub)) > 0) === wantFront);
  if (!l.length) return null;
  const best = l[0];
  const same = l.filter((x) => { const a = size(x.r.sub), b = size(best.r.sub); return Math.abs(a[fa] - b[fa]) < 0.02 * L && Math.abs(a[1] - b[1]) < 0.02 * L && x.s > best.s - 0.6; });
  same.sort((a, b) => a.r.depth - b.r.depth || b.r.tris - a.r.tris);
  return same[0].r;
};
const fw = pick(wheels, true), rw = pick(wheels, false);
const wheelOf = (r) => (r ? { node: r.name, center: f3(center(r.sub)), radius: +((size(r.sub)[fa] + size(r.sub)[1]) / 4).toFixed(3) } : null);
const isAncestor = (a, b) => { for (let p = b; p >= 0; p = info[p]?.parent ?? -1) if (p === a) return true; return false; };

// Steering: subtree that sits over/just behind the front axle, reaches from near the axle up to bar height,
// doesn't contain the rear wheel and isn't the whole bike.
const fC = fw ? center(fw.sub) : [C[0], ground + S[1] * 0.25, C[2]];
const steer = cand.filter((r) => {
  if (rw && (isAncestor(r.i, rw.i))) return false;
  if (fw && (r.i === fw.i || isAncestor(r.i, fw.i))) return false;
  const s = size(r.sub), c = center(r.sub);
  const tall = s[1] > S[1] * 0.35, narrowFwd = s[fa] < L * 0.45;
  const nearFront = along(c) > along(fC) - L * 0.25 && along(c) < along(fC) + L * 0.15;
  const reachesUp = r.sub.max[1] > ground + S[1] * 0.6;
  const reachesDown = r.sub.min[1] < (fw ? center(fw.sub)[1] + S[1] * 0.12 : ground + S[1] * 0.4);
  return tall && narrowFwd && nearFront && reachesUp && reachesDown && r.tris > 0;
}).sort((a, b) => a.depth - b.depth || b.tris - a.tris);
// Handlebar: widest-across subtree near the top front.
const bars = cand.filter((r) => { const c = center(r.sub); return c[1] > ground + S[1] * 0.6 && along(c) > 0 && size(r.sub)[sa] > S[sa] * 0.55 && !(r.sub.min[1] < ground + S[1] * 0.3); })
  .sort((a, b) => size(b.sub)[sa] - size(a.sub)[sa]);
// Seat: name hint, else the highest point in the middle-rear third.
const seatNode = cand.find((r) => /seat|asiento|sella|banco|sitz/i.test(r.name));
let seatTop = null;
if (seatNode) seatTop = [...center(seatNode.sub)].map((v, i) => (i === 1 ? seatNode.sub.max[1] : v));
else {
  // The seat is the DIP between tank and tail: along the centreline, the top surface height per slice; the
  // lowest top in the middle-rear window is where the rider sits.
  let best = null;
  for (let t = -0.28; t <= 0.02; t += 0.02) {
    const at = C[fa] + fsign * t * L;
    let top = -Infinity;
    for (const r of cand) {
      if (!ok(r.own) || r.tris < 50) continue;
      const lo = Math.min(r.own.min[fa], r.own.max[fa]), hi = Math.max(r.own.min[fa], r.own.max[fa]);
      if (at < lo || at > hi) continue;
      if (Math.abs(side(center(r.own))) > S[sa] * 0.15) continue;
      if (size(r.own)[fa] > L * 0.6) continue;                       // whole-frame meshes hide the dip
      top = Math.max(top, r.own.max[1]);
    }
    if (top > ground + S[1] * 0.45 && (!best || top < best.y)) { const p = [C[0], top, C[2]]; p[fa] = at; best = { y: top, p }; }
  }
  seatTop = best?.p ?? null;
}
const barTip = (sgn) => { const b = bars[0]?.sub; if (!b) return null; const p = center(b); p[sa] = sgn > 0 ? b.max[sa] : b.min[sa]; p[sa] = C[sa] + (p[sa] - C[sa]) * 0.82; return f3(p); };
// Pegs: low, mid, either side; take the subtree nodes named peg-ish, else a fixed fraction of the frame.
const pegNamed = cand.filter((r) => /peg|estribo|pedana|fussraste|footrest/i.test(r.name)).map((r) => f3(center(r.sub)));
const pegs = pegNamed.length >= 2 ? pegNamed.slice(0, 2) : (() => { const y = ground + S[1] * 0.33, a = C[fa] - fsign * L * 0.08; return [-1, 1].map((s) => { const p = [0, y, 0]; p[fa] = a; p[sa] = C[sa] + s * S[sa] * 0.32; return f3(p); }); })();

const mats = (json.materials || []).map((m, i) => ({ i, name: m.name || `mat${i}`, glass: !!(m.extensions?.KHR_materials_transmission) || m.alphaMode === 'BLEND' || /glass|vidro|cristal|vetro|windscreen|visor/i.test(m.name || '') }));

// ---------- print ----------
console.log(`file: ${arg}`);
console.log(`bbox size (m): x ${S[0].toFixed(3)}  y ${S[1].toFixed(3)}  z ${S[2].toFixed(3)}   centre ${f3(C)}   ground y ${ground.toFixed(3)}`);
console.log(`forward axis: ${forward} (longest horizontal = ${L.toFixed(3)} m)`);
console.log(`meshes ${(json.meshes || []).length}, nodes ${nodes.length}, triangles ${Math.round(totalTris)}, materials ${mats.length}`);
console.log(`extensions: ${(json.extensionsUsed || []).join(', ') || '-'}`);
console.log('materials: ' + mats.map((m) => m.name + (m.glass ? ' [GLASS/transmission]' : '')).join(' | '));
console.log(`\nnode tree (depth <= ${MAXD}; tris = subtree):`);
const print = (i) => { const r = info[i]; if (!r) return; if (r.depth <= MAXD && (r.tris > 0 || r.children.length)) console.log(`${'  '.repeat(r.depth)}${r.name}  [${r.children.length} ch, ${Math.round(r.tris)} tris]` + (ok(r.sub) ? `  c ${f3(center(r.sub))} s ${f3(size(r.sub))}` : '')); r.children.forEach(print); };
scene.nodes.forEach(print);
console.log('\nwheel candidates (score):');
for (const w of wheels.slice(0, 8)) console.log(`  ${w.s.toFixed(2)}  ${w.r.name}  ${along(center(w.r.sub)) > 0 ? 'FRONT' : 'REAR '}  c ${f3(center(w.r.sub))} s ${f3(size(w.r.sub))}`);
console.log('steering candidates (shallowest first):');
for (const r of steer.slice(0, 6)) console.log(`  ${r.name}  depth ${r.depth}  ${Math.round(r.tris)} tris  c ${f3(center(r.sub))} s ${f3(size(r.sub))}`);
console.log('handlebar candidates (widest first):');
for (const r of bars.slice(0, 4)) console.log(`  ${r.name}  width ${size(r.sub)[sa].toFixed(3)}  c ${f3(center(r.sub))}`);
const F = wheelOf(fw), Rr = wheelOf(rw);
const out = {
  forward, units: 'glb units (usually m)',
  size: f3(S), ground: +ground.toFixed(3),
  wheelbase_m: F && Rr ? +Math.abs(F.center[fa] - Rr.center[fa]).toFixed(3) : null,
  wheelRadiusFront_m: F?.radius ?? null, wheelRadiusRear_m: Rr?.radius ?? null,
  frontWheelNode: F?.node ?? null, // three.js strips '.', ':', '/', '[', ']' from names: use the sanitized form in getObjectByName frontWheelCenter: F?.center ?? null,
  rearWheelNode: Rr?.node ?? null, rearWheelCenter: Rr?.center ?? null,
  steerNodes: steer.slice(0, 3).map((r) => r.name),
  handlebarNode: bars[0]?.name ?? null,
  seatTop: seatTop ? f3(seatTop) : null, seatNode: seatNode?.name ?? null,
  gripL: barTip(-1), gripR: barTip(1), pegs,
  glassMaterials: mats.filter((m) => m.glass).map((m) => m.name),
};
// three.js (PropertyBinding.sanitizeNodeName) turns spaces into '_' and drops [ ] . : / -> use these with getObjectByName
const san = (n) => n && n.replace(/\s/g, '_').replace(/[\[\].:/]/g, '');
out.threeNames = { frontWheel: san(out.frontWheelNode), rearWheel: san(out.rearWheelNode), steer: out.steerNodes.map(san), handlebar: san(out.handlebarNode) };
console.log('\nBEST GUESS JSON:\n' + JSON.stringify(out, null, 2));
