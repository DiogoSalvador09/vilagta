// The first-person cockpit: cut the interior out of a downloaded car (Sketchfab glb) into public/assets/cockpit/,
// with its textures re-encoded smaller. Only the named nodes (and their subtrees) are kept; the transforms above
// them are baked into one wrapper node, so the result is in metres, +y up, +z forward, as in the source car.
//   node tools/bake-cockpit.mjs [src.glb] [out.glb]
// Source: "2014 Toyota Corolla E180 EU (with interior)" by armoredwave, CC-BY 4.0 (README credits).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import sharp from 'sharp';

const SRC = process.argv[2] ?? 'data/sketchfab/36f95efb0585464cae43a25a3b3392e8/model.glb';
const OUT = process.argv[3] ?? 'public/assets/cockpit/interior.glb';
const KEEP = new Set([
  'corolla_e180_interior1', 'corolla_e180_furniture', 'corolla_e180_interior_front', 'corolla_e180_dashboard',
  'corolla_e180_steering_wheel', 'corolla_e180_dashboard.001', 'corolla_e180_dashboard.002',
]);
/** Texture size cap by material (the ones right in front of the eyes keep 1024). */
const BIG = /M_dashboard|M_Steering_wheel|leather|seat_fabric|dark_plastic_grainy/;

const buf = readFileSync(SRC);
const jl = buf.readUInt32LE(12);
const json = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8'));
const binOff = 20 + jl + 8;
const bin = buf.subarray(binOff, binOff + buf.readUInt32LE(20 + jl));

// ---- matrices (column-major, glTF) ----
const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const trs = (n) => {
  if (n.matrix) return n.matrix.slice();
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  const xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
  return [(1 - 2 * (yy + zz)) * sx, 2 * (xy + wz) * sx, 2 * (xz - wy) * sx, 0, 2 * (xy - wz) * sy, (1 - 2 * (xx + zz)) * sy, 2 * (yz + wx) * sy, 0, 2 * (xz + wy) * sz, 2 * (yz - wx) * sz, (1 - 2 * (xx + yy)) * sz, 0, tx, ty, tz, 1];
};

// ---- the kept nodes, each top one wrapped in its parent chain's world matrix ----
const nodes = json.nodes;
const parent = new Map();
nodes.forEach((n, i) => (n.children ?? []).forEach((c) => parent.set(c, i)));
const world = (i) => { let m = I(); for (let p = parent.get(i); p !== undefined; p = parent.get(p)) m = mul(trs(nodes[p]), m); return m; };
const tops = nodes.map((n, i) => (KEEP.has(n.name) ? i : -1)).filter((i) => i >= 0);
if (tops.length !== KEEP.size) console.warn('missing nodes:', [...KEEP].filter((k) => !nodes.some((n) => n.name === k)));

const out = { asset: { version: '2.0', generator: 'vila bake-cockpit' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [], materials: [], textures: [], images: [], samplers: json.samplers ?? [] };
if (json.extensionsUsed) out.extensionsUsed = json.extensionsUsed.filter((e) => e.startsWith('KHR_materials'));
const meshMap = new Map(), accMap = new Map(), matMap = new Map(), texMap = new Map(), imgMap = new Map();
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
const accessor = (i) => {
  if (accMap.has(i)) return accMap.get(i);
  const a = { ...json.accessors[i] };
  const bv = json.bufferViews[a.bufferView];
  const start = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const comp = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const el = comp * n, stride = bv.byteStride ?? el;
  // de-interleaved: each accessor gets its own tight view
  const data = Buffer.alloc(a.count * el);
  for (let k = 0; k < a.count; k++) bin.copy(data, k * el, start + k * stride, start + k * stride + el);
  a.bufferView = addView(data, bv.target);
  delete a.byteOffset;
  out.accessors.push(a);
  accMap.set(i, out.accessors.length - 1);
  return out.accessors.length - 1;
};
const pendingImages = [];
const texture = (i, size) => {
  if (texMap.has(i)) return texMap.get(i);
  const t = { ...json.textures[i] };
  const src = t.source;
  if (!imgMap.has(src)) { imgMap.set(src, out.images.length); out.images.push({}); pendingImages.push({ src, slot: imgMap.get(src), size }); }
  t.source = imgMap.get(src);
  out.textures.push(t);
  texMap.set(i, out.textures.length - 1);
  return out.textures.length - 1;
};
const material = (i) => {
  if (matMap.has(i)) return matMap.get(i);
  const m = JSON.parse(JSON.stringify(json.materials[i]));
  const size = BIG.test(m.name) ? 1024 : 512;
  const fix = (ref) => { if (ref && ref.index !== undefined) ref.index = texture(ref.index, size); };
  fix(m.pbrMetallicRoughness?.baseColorTexture); fix(m.pbrMetallicRoughness?.metallicRoughnessTexture);
  fix(m.normalTexture); fix(m.occlusionTexture); fix(m.emissiveTexture);
  out.materials.push(m);
  matMap.set(i, out.materials.length - 1);
  return out.materials.length - 1;
};
const mesh = (i) => {
  if (meshMap.has(i)) return meshMap.get(i);
  const m = JSON.parse(JSON.stringify(json.meshes[i]));
  for (const p of m.primitives) {
    for (const k of Object.keys(p.attributes)) p.attributes[k] = accessor(p.attributes[k]);
    if (p.indices !== undefined) p.indices = accessor(p.indices);
    if (p.material !== undefined) p.material = material(p.material);
  }
  out.meshes.push(m);
  meshMap.set(i, out.meshes.length - 1);
  return out.meshes.length - 1;
};
const copyNode = (i) => {
  const n = nodes[i];
  const o = { name: n.name };
  for (const k of ['translation', 'rotation', 'scale', 'matrix']) if (n[k]) o[k] = n[k];
  if (n.mesh !== undefined) o.mesh = mesh(n.mesh);
  out.nodes.push(o);
  const idx = out.nodes.length - 1;
  if (n.children?.length) o.children = n.children.map(copyNode);
  return idx;
};
const wrapper = { name: 'cockpit', children: [] };
out.nodes.push(wrapper);
out.scenes[0].nodes.push(0);
const m0 = world(tops[0]);
for (const t of tops) {
  const w = world(t);
  if (w.some((v, k) => Math.abs(v - m0[k]) > 1e-6)) throw new Error('kept nodes have different parent transforms');
  wrapper.children.push(copyNode(t));
}
wrapper.matrix = m0;

// ---- images: smaller, JPEG unless they carry alpha ----
let imgBytes = 0;
for (const { src, slot, size } of pendingImages) {
  const im = json.images[src];
  const bv = json.bufferViews[im.bufferView];
  const data = bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
  const meta = await sharp(data).metadata();
  let s = sharp(data).resize({ width: Math.min(size, meta.width), height: Math.min(size, meta.height), fit: 'inside' });
  let enc, mime;
  if (meta.hasAlpha) { enc = await s.png({ compressionLevel: 9 }).toBuffer(); mime = 'image/png'; }
  else { enc = await s.jpeg({ quality: 86, mozjpeg: true }).toBuffer(); mime = 'image/jpeg'; }
  out.images[slot] = { bufferView: addView(enc), mimeType: mime };
  imgBytes += enc.length;
}
if (!out.samplers.length) delete out.samplers;
const pad4 = (b, fill) => { const p = (4 - (b.length % 4)) % 4; return p ? Buffer.concat([b, Buffer.alloc(p, fill)]) : b; };
const binBuf = pad4(Buffer.concat(chunks), 0);
out.buffers.push({ byteLength: binBuf.length });
const jsonBuf = pad4(Buffer.from(JSON.stringify(out)), 0x20);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binBuf.length, 8);
const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, Buffer.concat([head, ch(jsonBuf.length, 0x4e4f534a), jsonBuf, ch(binBuf.length, 0x004e4942), binBuf]));
const tris = out.meshes.reduce((s, m) => s + m.primitives.reduce((t, p) => t + out.accessors[p.indices].count / 3, 0), 0);
console.log(`${OUT}: ${(12 + 16 + jsonBuf.length + binBuf.length) / 1e6} MB (${(imgBytes / 1e6).toFixed(2)} MB images, ${out.images.length} images), ${out.meshes.length} meshes, ${tris} tris, ${out.materials.length} materials`);
