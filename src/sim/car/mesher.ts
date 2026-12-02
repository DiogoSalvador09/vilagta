// Surface nets over a sampled field, then every vertex is snapped onto the true surface and given the
// analytic normal, so the mesh is smooth enough for mirror-like paint reflections.
import { fieldAt, gradAt } from './shape';

export interface Grid { v: Float32Array; nx: number; ny: number; nz: number; origin: [number, number, number]; step: [number, number, number] }

export function surfaceNets(g: Grid) {
  const { v, nx, ny, nz, origin, step } = g;
  const cx = nx - 1, cy = ny - 1, cz = nz - 1;
  const cellVert = new Int32Array(cx * cy * cz).fill(-1);
  const pos: number[] = [];
  const at = (i: number, j: number, k: number) => v[i + nx * (j + ny * k)];
  const corners = new Float32Array(8);
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      const val = at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1));
      corners[c] = val;
      if (val < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of EDGES) {
      const va = corners[a], vb = corners[b];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb);
      const ax = a & 1, ay = (a >> 1) & 1, az = (a >> 2) & 1;
      const bx = b & 1, by = (b >> 1) & 1, bz = (b >> 2) & 1;
      sx += ax + (bx - ax) * t; sy += ay + (by - ay) * t; sz += az + (bz - az) * t; n++;
    }
    cellVert[i + cx * (j + cy * k)] = pos.length / 3;
    pos.push(origin[0] + (i + sx / n) * step[0], origin[1] + (j + sy / n) * step[1], origin[2] + (k + sz / n) * step[2]);
  }
  const idx: number[] = [];
  const cv = (i: number, j: number, k: number) => cellVert[i + cx * (j + cy * k)];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) { const t = b; b = d; d = t; }
    idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < cz; k++) for (let j = 1; j < cy; j++) for (let i = 0; i < cx; i++) {
    const a = at(i, j, k) < 0, b = at(i + 1, j, k) < 0;
    if (a === b) continue;
    quad(cv(i, j - 1, k - 1), cv(i, j, k - 1), cv(i, j, k), cv(i, j - 1, k), !a);
  }
  for (let k = 1; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 1; i < cx; i++) {
    const a = at(i, j, k) < 0, b = at(i, j + 1, k) < 0;
    if (a === b) continue;
    quad(cv(i - 1, j, k - 1), cv(i - 1, j, k), cv(i, j, k), cv(i, j, k - 1), !a);
  }
  for (let k = 0; k < cz; k++) for (let j = 1; j < cy; j++) for (let i = 1; i < cx; i++) {
    const a = at(i, j, k) < 0, b = at(i, j, k + 1) < 0;
    if (a === b) continue;
    quad(cv(i - 1, j - 1, k), cv(i, j - 1, k), cv(i, j, k), cv(i - 1, j, k), !a);
  }

  // Snap onto the surface + analytic normals.
  const P = new Float32Array(pos);
  const N = new Float32Array(P.length);
  const gr = [0, 0, 0];
  const maxStep = step[1] * 0.75;
  for (let q = 0; q < P.length; q += 3) {
    let x = P[q], y = P[q + 1], z = P[q + 2];
    for (let it = 0; it < 4; it++) {
      const f = fieldAt(x, y, z);
      gradAt(x, y, z, gr);
      const g2 = gr[0] * gr[0] + gr[1] * gr[1] + gr[2] * gr[2];
      if (g2 < 1e-8) break;
      let s = f / g2;
      const len = Math.abs(s) * Math.sqrt(g2);
      if (len > maxStep) s *= maxStep / len;
      x -= gr[0] * s; y -= gr[1] * s; z -= gr[2] * s;
      if (Math.abs(f) < 1e-5) break;
    }
    gradAt(x, y, z, gr);
    const l = Math.hypot(gr[0], gr[1], gr[2]) || 1;
    P[q] = x; P[q + 1] = y; P[q + 2] = z;
    N[q] = gr[0] / l; N[q + 1] = gr[1] / l; N[q + 2] = gr[2] / l;
  }
  // Orient triangles to agree with the normals.
  const I = new Uint32Array(idx);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx2 = uy * vz - uz * vy, ny2 = uz * vx - ux * vz, nz2 = ux * vy - uy * vx;
    const dot = nx2 * (N[a] + N[b] + N[c]) + ny2 * (N[a + 1] + N[b + 1] + N[c + 1]) + nz2 * (N[a + 2] + N[b + 2] + N[c + 2]);
    if (dot < 0) { const tmp = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = tmp; }
  }
  return { positions: P, normals: N, indices: I };
}
