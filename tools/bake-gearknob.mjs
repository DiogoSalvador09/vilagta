// The first-person cockpit's gear knob: a downloaded leather knob (Sketchfab glb) re-baked into
// public/assets/cockpit/gearknob.glb in metres, +y up, the knob's axis on y with its neck's foot at the origin and the
// top's print reading from the driver's seat (its "up" toward +z, forward). The maker's logo on the cap is replaced by a
// six-speed shift pattern (the car's gearbox: sim/vehicle.ts), the stitches cut out instead of blended, textures smaller.
//   node tools/bake-gearknob.mjs [src.glb] [out.glb]
// Source: "Blitz Gear Shift Knob Stick" by Silver10211, CC-BY 4.0 (README credits).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import sharp from 'sharp';

const SRC = process.argv[2] ?? 'data/sketchfab/fd8bf45eafa6429e875ee8bdea2990c7/model.glb';
const OUT = process.argv[3] ?? 'public/assets/cockpit/gearknob.glb';
/** The knob's height (the source is ~8 cm tall with its neck; a hatchback's is ~7 cm). */
const HEIGHT = 0.072;

const buf = readFileSync(SRC);
const jl = buf.readUInt32LE(12);
const json = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8'));
const binOff = 20 + jl + 8;
const bin = buf.subarray(binOff, binOff + buf.readUInt32LE(20 + jl));

// ---- matrices (column-major) ----
const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const trs = (n) => {
  if (n.matrix) return n.matrix.slice();
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  const xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
  return [(1 - 2 * (yy + zz)) * sx, 2 * (xy + wz) * sx, 2 * (xz - wy) * sx, 0, 2 * (xy - wz) * sy, (1 - 2 * (xx + zz)) * sy, 2 * (yz + wx) * sy, 0, 2 * (xz + wy) * sz, 2 * (yz - wx) * sz, (1 - 2 * (xx + yy)) * sz, 0, tx, ty, tz, 1];
};
const apply = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
const nodes = json.nodes;
const parent = new Map();
nodes.forEach((n, i) => (n.children ?? []).forEach((c) => parent.set(c, i)));
const world = (i) => { let m = trs(nodes[i]); for (let p = parent.get(i); p !== undefined; p = parent.get(p)) m = mul(trs(nodes[p]), m); return m; };
const read = (ai) => {
  const a = json.accessors[ai], bv = json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], size = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 || a.componentType === 5122 ? 2 : 1;
  const stride = bv.byteStride ?? n * size, start = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), out = [];
  for (let k = 0; k < a.count; k++) {
    const row = [];
    for (let c = 0; c < n; c++) { const o = start + k * stride + c * size; row.push(a.componentType === 5126 ? bin.readFloatLE(o) : a.componentType === 5125 ? bin.readUInt32LE(o) : size === 2 ? bin.readUInt16LE(o) : bin.readUInt8(o)); }
    out.push(row);
  }
  return out;
};

// ---- the knob in the source's world frame (+y up): its extent, its axis, and the cap print's "up" ----
const meshNodes = nodes.map((n, i) => (n.mesh !== undefined ? i : -1)).filter((i) => i >= 0);
let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
let capUp = null;
for (const i of meshNodes) {
  const M = world(i);
  for (const p of json.meshes[nodes[i].mesh].primitives) {
    const P = read(p.attributes.POSITION).map((v) => apply(M, v));
    for (const v of P) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); }
    if (json.materials[p.material]?.name === 'blitz_logo') {
      // least squares x, z = a u + b v + c: the print's up is the way v grows (the logo is stored upside down)
      const UV = read(p.attributes.TEXCOORD_0);
      const fit = (k) => {
        let suu = 0, svv = 0, suv = 0, su = 0, sv = 0, n = 0, sxu = 0, sxv = 0, sx = 0;
        UV.forEach(([u, v], j) => { const x = P[j][k]; suu += u * u; svv += v * v; suv += u * v; su += u; sv += v; n++; sxu += x * u; sxv += x * v; sx += x; });
        // normal equations for [a b c]
        const A = [[suu, suv, su], [suv, svv, sv], [su, sv, n]], B = [sxu, sxv, sx];
        const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
        const D = det(A), col = (c) => A.map((r, ri) => r.map((x, ci) => (ci === c ? B[ri] : x)));
        return [det(col(0)) / D, det(col(1)) / D];
      };
      const [, bx] = fit(0), [, bz] = fit(2);
      capUp = [bx, bz];
      const ul = [0, 1].map((k) => Math.min(...UV.map((t) => t[k]))), uh = [0, 1].map((k) => Math.max(...UV.map((t) => t[k])));
      console.log(`cap uv ${ul.map((x) => x.toFixed(2))} .. ${uh.map((x) => x.toFixed(2))}`);
    }
  }
}
if (!capUp) throw new Error('no cap (blitz_logo) found');
const cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2, h = hi[1] - lo[1];
const s = HEIGHT / h;
// turn about y so the print's up (capUp, in x/z) points along +z
const yaw = Math.atan2(capUp[0], capUp[1]);   // angle of capUp from +z toward +x
const cy = Math.cos(-yaw), sy = Math.sin(-yaw);
const rotY = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
const fitM = mul(rotY, mul([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -cx, -lo[1], -cz, 1]));
console.log(`source ${((hi[0] - lo[0])).toFixed(2)} x ${h.toFixed(2)} x ${((hi[2] - lo[2])).toFixed(2)} units -> scale ${s.toFixed(5)}; print up turned ${(yaw * 180 / Math.PI).toFixed(1)} deg`);
// the knob's radius by height (metres), for the boot's sleeve
{
  const rows = new Array(10).fill(0);
  for (const i of meshNodes) {
    const M = world(i);
    for (const p of json.meshes[nodes[i].mesh].primitives) for (const v0 of read(p.attributes.POSITION)) {
      const v = apply(M, v0), k = Math.min(9, Math.floor(((v[1] - lo[1]) / h) * 10));
      rows[k] = Math.max(rows[k], Math.hypot(v[0] - cx, v[2] - cz) * s);
    }
  }
  console.log('radius by tenth of height (m):', rows.map((r) => r.toFixed(4)).join(' '));
}

// ---- the cap's print: a six-speed pattern, light grey on gloss black (stored upside down, as the logo was) ----
const W = 512;
const col = (c) => W / 2 + (c - 0.5) * 88, top = W / 2 - 88, bot = W / 2 + 88;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}">
<rect width="${W}" height="${W}" fill="#0d0d0e"/>
<g stroke="#c9c9c4" stroke-width="13" stroke-linecap="round" fill="none">
<path d="M ${col(-1)} ${W / 2} H ${col(2)}"/>
<path d="M ${col(-1)} ${W / 2} V ${top + 34}"/>
${[0, 1, 2].map((c) => `<path d="M ${col(c)} ${top + 34} V ${bot - 34}"/>`).join('')}
</g>
<g fill="#d4d4cf" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="64" text-anchor="middle">
<text x="${col(-1)}" y="${top + 2}">R</text>
${[['1', 0, top + 2], ['3', 1, top + 2], ['5', 2, top + 2], ['2', 0, bot + 52], ['4', 1, bot + 52], ['6', 2, bot + 52]].map(([t, c, y]) => `<text x="${col(c)}" y="${y}">${t}</text>`).join('')}
</g></svg>`;
const capPng = await sharp(Buffer.from(svg)).flip().jpeg({ quality: 90 }).toBuffer();

// ---- the glb: one wrapper node with the fit, the source's nodes under it; images re-encoded ----
const out = { asset: { version: '2.0', generator: 'vila bake-gearknob' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [], materials: [], textures: [], images: [], samplers: json.samplers ?? [] };
const chunks = []; let binLen = 0;
const addView = (data, target) => {
  const pad = (4 - (binLen % 4)) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); binLen += pad; }
  const v = { buffer: 0, byteOffset: binLen, byteLength: data.length };
  if (target) v.target = target;
  chunks.push(data); binLen += data.length;
  out.bufferViews.push(v);
  return out.bufferViews.length - 1;
};
const accMap = new Map();
const accessor = (i) => {
  if (accMap.has(i)) return accMap.get(i);
  const a = { ...json.accessors[i] };
  const bv = json.bufferViews[a.bufferView];
  const start = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const comp = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const el = comp * n, stride = bv.byteStride ?? el;
  const data = Buffer.alloc(a.count * el);
  for (let k = 0; k < a.count; k++) bin.copy(data, k * el, start + k * stride, start + k * stride + el);
  a.bufferView = addView(data, bv.target);
  delete a.byteOffset;
  out.accessors.push(a);
  accMap.set(i, out.accessors.length - 1);
  return out.accessors.length - 1;
};
const imgOf = async (src, size, jpeg) => {
  const im = json.images[src], bv = json.bufferViews[im.bufferView];
  const data = bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
  const meta = await sharp(data).metadata();
  const s0 = sharp(data).resize({ width: Math.min(size, meta.width), height: Math.min(size, meta.height), fit: 'inside' });
  return jpeg && !meta.hasAlpha ? { b: await s0.jpeg({ quality: 88, mozjpeg: true }).toBuffer(), mime: 'image/jpeg' } : { b: await s0.png({ compressionLevel: 9 }).toBuffer(), mime: 'image/png' };
};
const texMap = new Map();
const texture = async (ti, size, jpeg = true, replace = null) => {
  const key = `${ti}:${size}:${!!replace}`;
  if (texMap.has(key)) return texMap.get(key);
  const t = { ...json.textures[ti] };
  const im = replace ?? (await imgOf(t.source, size, jpeg));
  out.images.push({ bufferView: addView(im.b), mimeType: im.mime });
  t.source = out.images.length - 1;
  out.textures.push(t);
  texMap.set(key, out.textures.length - 1);
  return out.textures.length - 1;
};
for (const m0 of json.materials) {
  const m = JSON.parse(JSON.stringify(m0)), pbr = m.pbrMetallicRoughness ?? {};
  if (m.name === 'blitz_logo') {
    // the print instead of the logo, glossy, no relief map (it was the logo's)
    pbr.baseColorTexture.index = await texture(pbr.baseColorTexture.index, W, true, { b: capPng, mime: 'image/jpeg' });
    delete m.normalTexture;
    m.name = 'gearknob_cap';
  } else {
    const size = m.name === 'leather' ? 512 : 128;
    if (pbr.baseColorTexture) pbr.baseColorTexture.index = await texture(pbr.baseColorTexture.index, m.name === 'leather' ? 64 : size, m.name !== 'stitch');
    if (pbr.metallicRoughnessTexture) pbr.metallicRoughnessTexture.index = await texture(pbr.metallicRoughnessTexture.index, 256, true);
    if (m.normalTexture) m.normalTexture.index = await texture(m.normalTexture.index, size, true);
    if (m.name === 'stitch') { m.alphaMode = 'MASK'; m.alphaCutoff = 0.5; }
    m.name = 'gearknob_' + m.name;
  }
  out.materials.push(m);
}
for (const m0 of json.meshes) {
  const m = JSON.parse(JSON.stringify(m0));
  for (const p of m.primitives) {
    for (const k of Object.keys(p.attributes)) p.attributes[k] = accessor(p.attributes[k]);
    if (p.indices !== undefined) p.indices = accessor(p.indices);
  }
  out.meshes.push(m);
}
const wrapper = { name: 'gearknob', matrix: fitM, children: [] };
out.nodes.push(wrapper);
const copyNode = (i) => {
  const n = nodes[i], o = { name: n.name };
  for (const k of ['translation', 'rotation', 'scale', 'matrix']) if (n[k]) o[k] = n[k];
  if (n.mesh !== undefined) o.mesh = n.mesh;
  out.nodes.push(o);
  const idx = out.nodes.length - 1;
  if (n.children?.length) o.children = n.children.map(copyNode);
  return idx;
};
for (const r of json.scenes[json.scene ?? 0].nodes) wrapper.children.push(copyNode(r));
if (!out.samplers.length) delete out.samplers;
const pad4 = (b, fill) => { const p = (4 - (b.length % 4)) % 4; return p ? Buffer.concat([b, Buffer.alloc(p, fill)]) : b; };
const binBuf = pad4(Buffer.concat(chunks), 0);
out.buffers.push({ byteLength: binBuf.length });
const jsonBuf = pad4(Buffer.from(JSON.stringify(out)), 0x20);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binBuf.length, 8);
const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, Buffer.concat([head, ch(jsonBuf.length, 0x4e4f534a), jsonBuf, ch(binBuf.length, 0x004e4942), binBuf]));
console.log(`${OUT}: ${((12 + 16 + jsonBuf.length + binBuf.length) / 1e6).toFixed(2)} MB, ${out.images.length} images`);
