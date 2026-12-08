// Brute-force zebra search around a point of the DGT photo (lib-ortho.mjs): a 0.1 m luminance raster of the area,
// then every position (0.5 m) and direction (10 deg) scored like zebraScore. For checking OSM crossing nodes.
import { rgb, lum } from './lib-ortho.mjs';
export async function raster(cx, cz, half) {
  const S = 10, N = Math.round(half * 2 * S), R = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) R[j * N + i] = lum(await rgb(cx - half + (i + 0.5) / S, cz - half + (j + 0.5) / S));
  return { cx, cz, half, S, N, R, at(x, z) { const fi = (x - cx + half) * S - 0.5, fj = (z - cz + half) * S - 0.5, i = Math.round(fi), j = Math.round(fj); return i < 0 || j < 0 || i >= N || j >= N ? NaN : R[j * N + i]; } };
}
const ncc = (P, T) => { const n = P.length, mp = P.reduce((a, b) => a + b, 0) / n, mt = T.reduce((a, b) => a + b, 0) / n; let c = 0, vp = 0, vt = 0; for (let i = 0; i < n; i++) { c += (P[i] - mp) * (T[i] - mt); vp += (P[i] - mp) ** 2; vt += (T[i] - mt) ** 2; } return vp > 1e-6 && vt > 1e-6 ? c / Math.sqrt(vp * vt) : 0; };
const TPL = new Map();
/** zebraScore on a raster (bars along (ux, uz), alternating across over +-L). */
export function score(Rs, cx, cz, ux, uz, L) {
  const nx = -uz, nz = ux, A = [], H = [];
  for (let q = -L; q <= L + 1e-6; q += 0.1) { let s = 0, sa = 0, sb = 0, k = 0; for (let v = -1.2; v <= 1.2 + 1e-6; v += 0.2) { const c = Rs.at(cx + nx * q + ux * v, cz + nz * q + uz * v); if (isNaN(c)) return 0; s += c; if (v < 0) sa += c; else sb += c; k++; } A.push(s / k); H.push([sa, sb]); }
  const m = A.reduce((a, b) => a + b, 0) / A.length, sd = Math.sqrt(A.reduce((a, b) => a + (b - m) ** 2, 0) / A.length); if (sd < 9) return 0;
  let best = 0;
  for (const pitch of [0.9, 1.0, 1.1, 1.2]) for (let ph = 0; ph < pitch; ph += 0.1) {
    const key = A.length + '|' + pitch + '|' + ph.toFixed(1); let T = TPL.get(key); if (!T) { T = A.map((_, i) => ((((-L + i * 0.1) + ph) % pitch + pitch) % pitch) < 0.5 ? 1 : 0); TPL.set(key, T); }
    const s0 = ncc(A, T); if (s0 <= best) continue;
    if (ncc(H.map((b) => b[0]), T) > 0.35 && ncc(H.map((b) => b[1]), T) > 0.35) best = s0;
  }
  return best;
}
/** Best zebra within `r` m of (x, z): { score, x, z, ux, uz }. */
export async function search(x, z, r = 12, L = 3.0) {
  const Rs = await raster(x, z, r + L + 2);
  let best = { score: 0 };
  for (let a = 0; a < 180; a += 10) { const ux = Math.cos(a * Math.PI / 180), uz = Math.sin(a * Math.PI / 180);
    for (let dx = -r; dx <= r; dx += 0.5) for (let dz = -r; dz <= r; dz += 0.5) { if (dx * dx + dz * dz > r * r) continue; const s = score(Rs, x + dx, z + dz, ux, uz, L); if (s > best.score) best = { score: +s.toFixed(2), x: +(x + dx).toFixed(1), z: +(z + dz).toFixed(1), ux: +ux.toFixed(3), uz: +uz.toFixed(3), deg: a }; } }
  return best;
}

/** The middle of the painted bars around a found zebra (x, z, bars along ux, uz): across, between the first and the
 *  last bar (local brightness peaks ~1 m apart); along, the middle of the bright run of those bars. Twice. */
export async function refine(f) {
  let { x, z } = f; const ux = f.ux, uz = f.uz, nx = -uz, nz = ux;
  const Rs = await raster(x, z, 9);
  for (let it = 0; it < 2; it++) {
    const A = [], Q = [];
    for (let q = -6; q <= 6.001; q += 0.1) { let s = 0, k = 0; for (let v = -1.2; v <= 1.2; v += 0.2) { const c = Rs.at(x + nx * q + ux * v, z + nz * q + uz * v); if (!isNaN(c)) { s += c; k++; } } Q.push(q); A.push(k ? s / k : NaN); }
    const ok = A.filter((a) => !isNaN(a)), sorted = [...ok].sort((a, b) => a - b), base = sorted[Math.floor(sorted.length * 0.3)], top = sorted[Math.floor(sorted.length * 0.97)];
    const thr = base + (top - base) * 0.45, peaks = [];
    for (let i = 2; i < A.length - 2; i++) if (A[i] > thr && A[i] >= A[i - 1] && A[i] >= A[i + 1] && A[i] >= A[i - 2] && A[i] >= A[i + 2]) peaks.push(Q[i]);
    // the run of peaks spaced 0.7-1.4 m that contains the one nearest the middle
    if (peaks.length >= 2) {
      let c = peaks.reduce((b, p) => (Math.abs(p) < Math.abs(b) ? p : b), peaks[0]), lo = c, hi = c;
      for (const p of [...peaks].sort((a, b) => b - a)) if (p < lo && lo - p >= 0.7 && lo - p <= 1.4) lo = p;
      for (const p of [...peaks].sort((a, b) => a - b)) if (p > hi && p - hi >= 0.7 && p - hi <= 1.4) hi = p;
      if (hi - lo >= 0.7) { const m = (lo + hi) / 2; x += nx * m; z += nz * m;
        // along: brightness over the bars' span, the bright run through the middle
        const B = [], V = []; for (let v = -4; v <= 4.001; v += 0.1) { let s = 0, k = 0; for (let q = lo - m - 0.2; q <= hi - m + 0.2; q += 0.1) { const cc = Rs.at(x + nx * q + ux * v, z + nz * q + uz * v); if (!isNaN(cc)) { s += cc; k++; } } V.push(v); B.push(k ? s / k : NaN); }
        const bs = B.filter((b) => !isNaN(b)).sort((a, b) => a - b), bb = bs[Math.floor(bs.length * 0.2)], bt = bs[Math.floor(bs.length * 0.95)], th = bb + (bt - bb) * 0.5;
        let i0 = V.findIndex((v) => Math.abs(v) < 0.05); if (B[i0] > th) { let a = i0, b = i0; while (a > 0 && B[a - 1] > th) a--; while (b < B.length - 1 && B[b + 1] > th) b++; const mv = (V[a] + V[b]) / 2; if (V[b] - V[a] >= 1.2) { x += ux * mv; z += uz * mv; } }
      }
    }
  }
  // keep it only if the photo still reads as a zebra there at least as well (a wrong run of peaks can pull it off)
  const s0 = score(Rs, f.x, f.z, ux, uz, 2.5), s1 = score(Rs, x, z, ux, uz, 2.5);
  return s1 >= s0 - 0.02 ? { ...f, x: +x.toFixed(2), z: +z.toFixed(2) } : f;
}
