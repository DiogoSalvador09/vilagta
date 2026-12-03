// Bakes the photoscanned plants the game sets in the town's flower beds (src/world/vegetation/shrubs.ts) from
// Poly Haven (CC0; fetch with: node tools/fetch-polyhaven.mjs 1k flower_gazania):
//   - every variant (node) of a model, stood up in its own frame, base at the origin
//   - two levels of detail simplified with meshoptimizer (the leaves are cut-out sheets: their outline comes
//     back from an alpha mask rasterised from the full model's UV triangles, so the simplified leaves keep
//     their shape)
//   - per vertex: occlusion (dark inside and low down), wind weights (sway grows with height, the leaves
//     flutter, one phase per leaf) and normals bent toward the bush's rounded volume, so a bush shades like
//     one soft mass, as the trees do (trees/models.ts)
// Output: public/assets/vegetation/shrubs.bin + shrubs.json, and one RGBA texture per model (<name>.webp).
//   node tools/bake-shrubs.mjs            (POLYHAVEN_DIR overrides data/polyhaven)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { MeshoptSimplifier } from 'meshoptimizer';

const SRC = process.env.POLYHAVEN_DIR ?? 'data/polyhaven';
const OUT = 'public/assets/vegetation';
// lod: share of the triangles kept per level; sph: how far the normals bend to the bush's volume; pick: the
// variants used; black: the texture's background is black, not dilated colour (cut it out too)
// (shrub_02 was tried for the town's beds and dropped: a sparse willow-leaved sprig that read as dead twigs
// there; the beds' bushes are leaf-card bushes from the trees' atlas instead, vegetation/shrubs.ts)
const MODELS = [
  { id: 'flower_gazania', name: 'gazania', lod: [0.3, 0.12], sph: 0.35, pick: /_[efgh]_LOD0$/, black: true, credit: 'Poly Haven "Gazania" (CC0)' },
];
await MeshoptSimplifier.ready;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function quatApply(q, v) {
  const [x, y, z, w] = q, [vx, vy, vz] = v;
  const ix = w * vx + y * vz - z * vy, iy = w * vy + z * vx - x * vz, iz = w * vz + x * vy - y * vx, iw = -x * vx - y * vy - z * vz;
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
}

const bin = [];
let binLen = 0;
const put = (typed) => {
  const pad = (4 - (binLen % 4)) % 4;
  if (pad) { bin.push(Buffer.alloc(pad)); binLen += pad; }
  const off = binLen;
  bin.push(Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength));
  binLen += typed.byteLength;
  return off;
};
const manifest = { note: 'Poly Haven plants (CC0) baked by tools/bake-shrubs.mjs', models: {} };

for (const M of MODELS) {
  const dir = `${SRC}/${M.id}`;
  const g = JSON.parse(readFileSync(`${dir}/${M.id}.gltf`, 'utf8'));
  const buf = readFileSync(`${dir}/${g.buffers[0].uri}`);
  const acc = (i) => {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const off = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    if (a.componentType === 5126) {
      const stride = v.byteStride ?? n * 4, out = new Float32Array(a.count * n);
      for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = buf.readFloatLE(off + k * stride + c * 4);
      return out;
    }
    const out = new Uint32Array(a.count * n);
    for (let k = 0; k < a.count * n; k++) out[k] = a.componentType === 5125 ? buf.readUInt32LE(off + k * 4) : a.componentType === 5123 ? buf.readUInt16LE(off + k * 2) : buf[off + k];
    return out;
  };
  // ---- alpha mask from every UV triangle of the full-detail model
  const S = 1024;
  const mask = new Uint8Array(S * S);
  const variants = [];
  for (const node of g.nodes) {
    if (node.mesh === undefined || /LOD[1-9]/.test(node.name) || (M.pick && !M.pick.test(node.name))) continue;
    const prim = g.meshes[node.mesh].primitives[0];
    const P = acc(prim.attributes.POSITION), N = acc(prim.attributes.NORMAL), UV = acc(prim.attributes.TEXCOORD_0), I = acc(prim.indices);
    for (let t = 0; t < I.length; t += 3) {
      const tri = [0, 1, 2].map((j) => [UV[I[t + j] * 2] * S, UV[I[t + j] * 2 + 1] * S]);
      const x0 = Math.max(0, Math.floor(Math.min(tri[0][0], tri[1][0], tri[2][0])) - 1), x1 = Math.min(S - 1, Math.ceil(Math.max(tri[0][0], tri[1][0], tri[2][0])) + 1);
      const y0 = Math.max(0, Math.floor(Math.min(tri[0][1], tri[1][1], tri[2][1])) - 1), y1 = Math.min(S - 1, Math.ceil(Math.max(tri[0][1], tri[1][1], tri[2][1])) + 1);
      const ed = (a, b, x, y) => ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
      const sg = Math.sign(ed(tri[0], tri[1], tri[2][0], tri[2][1])) || 1;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const cx = x + 0.5, cy = y + 0.5;
        if (sg * ed(tri[0], tri[1], cx, cy) >= -0.7 && sg * ed(tri[1], tri[2], cx, cy) >= -0.7 && sg * ed(tri[2], tri[0], cx, cy) >= -0.7) mask[y * S + x] = 1;
      }
    }
    // ---- stand the variant up (node rotation and scale, not its place in the showcase), base at the origin
    const q = node.rotation ?? [0, 0, 0, 1], sc = node.scale ?? [1, 1, 1];
    const nv = P.length / 3;
    const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3);
    for (let k = 0; k < nv; k++) {
      const p = quatApply(q, [P[k * 3] * sc[0], P[k * 3 + 1] * sc[1], P[k * 3 + 2] * sc[2]]);
      const n = quatApply(q, [N[k * 3] / sc[0], N[k * 3 + 1] / sc[1], N[k * 3 + 2] / sc[2]]);
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      pos.set(p, k * 3); nrm.set([n[0] / l, n[1] / l, n[2] / l], k * 3);
    }
    let minY = Infinity, maxY = -Infinity;
    for (let k = 0; k < nv; k++) { minY = Math.min(minY, pos[k * 3 + 1]); maxY = Math.max(maxY, pos[k * 3 + 1]); }
    const H = maxY - minY;
    // the stems' foot: mean x/z of the lowest 8 %
    let bx = 0, bz = 0, bn = 0;
    for (let k = 0; k < nv; k++) if (pos[k * 3 + 1] < minY + H * 0.08) { bx += pos[k * 3]; bz += pos[k * 3 + 2]; bn++; }
    bx /= bn || 1; bz /= bn || 1;
    let R = 0;
    for (let k = 0; k < nv; k++) {
      pos[k * 3] -= bx; pos[k * 3 + 1] -= minY; pos[k * 3 + 2] -= bz;
      R = Math.max(R, Math.hypot(pos[k * 3], pos[k * 3 + 2]));
    }
    variants.push({ name: node.name, pos, nrm, uv: UV, idx: Uint32Array.from(I), H, R });
  }
  // ---- texture: the photo colour with the leaves' cut-out as alpha
  const diff = await sharp(`${dir}/textures/${M.id}_diff_1k.jpg`).removeAlpha().resize(S, S).raw().toBuffer();
  const rgba = Buffer.alloc(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    const r = diff[i * 3], gg = diff[i * 3 + 1], b = diff[i * 3 + 2];
    rgba[i * 4] = r; rgba[i * 4 + 1] = gg; rgba[i * 4 + 2] = b;
    rgba[i * 4 + 3] = mask[i] && !(M.black && Math.max(r, gg, b) < 26) ? 255 : 0;
  }
  // bleed colour into the cut-out texels (no dark fringe once mipmapped)
  if (M.black) for (let pass = 0; pass < 6; pass++) {
    const src = Buffer.from(rgba);
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const o = (y * S + x) * 4;
      if (src[o + 3]) continue;
      let r = 0, gg = 0, b = 0, n = 0;
      for (const q of [o - 4, o + 4, o - S * 4, o + S * 4]) if (src[q + 3] || src[q] + src[q + 1] + src[q + 2] > 78) { r += src[q]; gg += src[q + 1]; b += src[q + 2]; n++; }
      if (n) { rgba[o] = r / n; rgba[o + 1] = gg / n; rgba[o + 2] = b / n; }
    }
  }
  mkdirSync(OUT, { recursive: true });
  await sharp(rgba, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 88, alphaQuality: 100, effort: 6 }).toFile(`${OUT}/${M.name}.webp`);

  // ---- per variant: two simplified levels, AO + wind + rounded normals
  const out = [];
  for (const v of variants) {
    const nv = v.pos.length / 3;
    // leaves = connected pieces (union-find over triangles): one flutter phase each
    const par = new Int32Array(nv).map((_, i) => i);
    const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
    for (let t = 0; t < v.idx.length; t += 3) { const a = find(v.idx[t]), b = find(v.idx[t + 1]), c = find(v.idx[t + 2]); par[b] = a; par[find(c)] = a; }
    const C = [0, v.H * 0.55, 0];
    const lods = [];
    for (const share of M.lod) {
      const target = Math.max(3, Math.floor((v.idx.length * share) / 3) * 3);
      const [simp] = MeshoptSimplifier.simplify(v.idx, v.pos, 3, target, 0.02, share < 0.2 ? ['Prune'] : []);
      // compact
      const remap = new Int32Array(nv).fill(-1);
      let n = 0;
      for (const i of simp) if (remap[i] < 0) remap[i] = n++;
      const pos = new Float32Array(n * 3), nrm = new Int8Array(n * 4), uv = new Uint16Array(n * 2), aux = new Uint8Array(n * 4);
      for (let i = 0; i < nv; i++) {
        const j = remap[i];
        if (j < 0) continue;
        const x = v.pos[i * 3], y = v.pos[i * 3 + 1], z = v.pos[i * 3 + 2];
        pos.set([x, y, z], j * 3);
        // rounded normal: the leaf's own, turned outward, bent toward the bush's ellipsoid
        let sx = x - C[0], sy = (y - C[1]) * 0.8, sz = z - C[2];
        const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
        let lx = v.nrm[i * 3], ly = v.nrm[i * 3 + 1], lz = v.nrm[i * 3 + 2];
        if (lx * sx + ly * sy + lz * sz < 0) { lx = -lx; ly = -ly; lz = -lz; }
        let nx = lx * (1 - M.sph) + sx * M.sph, ny = ly * (1 - M.sph) + sy * M.sph + 0.15, nz = lz * (1 - M.sph) + sz * M.sph;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nrm.set([Math.round((nx / nl) * 127), Math.round((ny / nl) * 127), Math.round((nz / nl) * 127), 0], j * 4);
        uv.set([Math.round(Math.min(1, Math.max(0, v.uv[i * 2])) * 65535), Math.round(Math.min(1, Math.max(0, v.uv[i * 2 + 1])) * 65535)], j * 2);
        const hy = y / v.H, hr = Math.hypot(x, z) / (v.R || 1);
        const ao = (0.42 + 0.58 * smooth(0.0, 0.7, hy)) * (0.72 + 0.28 * smooth(0.25, 1.0, hr * 0.7 + hy * 0.4));
        const bend = Math.pow(hy, 1.5) * 0.05 * Math.max(1, v.H);
        const flutter = smooth(0.12, 0.4, hy);
        const ph = (((find(i) * 2654435761) >>> 0) % 997) / 997;
        aux.set([Math.round(ao * 255), Math.round(Math.min(1, bend / 0.12) * 255), Math.round(flutter * 255), Math.round(ph * 255)], j * 4);
      }
      const idx = new Uint16Array(simp.length);
      for (let k = 0; k < simp.length; k++) idx[k] = remap[simp[k]];
      lods.push({ verts: n, tris: idx.length / 3, pos: put(pos), nrm: put(nrm), uv: put(uv), aux: put(aux), idx: put(idx), count: idx.length });
    }
    out.push({ name: v.name, height: +v.H.toFixed(3), radius: +v.R.toFixed(3), lods });
    console.log(`${M.name} ${v.name}: ${(v.idx.length / 3) | 0} tris, ${v.H.toFixed(2)} m tall, r ${v.R.toFixed(2)} m -> ${lods.map((l) => l.tris).join(' / ')} tris`);
  }
  manifest.models[M.name] = { texture: `${M.name}.webp`, credit: M.credit, bendMax: 0.12, variants: out };
}
writeFileSync(`${OUT}/shrubs.bin`, Buffer.concat(bin));
writeFileSync(`${OUT}/shrubs.json`, JSON.stringify(manifest));
console.log(`${OUT}/shrubs.bin ${(binLen / 1024).toFixed(0)} KB`);
