// Shared bits for the EN125 rebuild (b_en125_*.ts, Dec 2026): shop signs lettered like the photos, front-garden walls
// with their railings and gates, the tile eave strip over a cottage front. Not a module itself (no b_ prefix).
import * as THREE from 'three';
import { Fr, paintMat, textTex, tileMat } from './kit';
import type { CB, P } from './kit';

/** A lettered panel: canvas w x h px, text lines with their size (fraction of h) and colours. */
export function panel(bg: string, lines: { t: string; c: string; s: number; font?: string }[], w = 1024, h = 256): THREE.CanvasTexture {
  return textTex(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const tot = lines.reduce((s, l) => s + l.s, 0); let y = (1 - tot) * h / 2;
    for (const l of lines) {
      const f = l.font ?? '700 {px}px Arial, sans-serif';
      let px = Math.floor(l.s * h * 0.8); x.font = f.replace('{px}', String(px));
      const wd = x.measureText(l.t).width; if (wd > w * 0.94) { px = Math.floor(px * w * 0.94 / wd); x.font = f.replace('{px}', String(px)); }
      x.fillStyle = l.c; x.fillText(l.t, w / 2, y + l.s * h / 2); y += l.s * h;
    }
  });
}
/** A sign board on a front: centred at s, bottom at y (metres above the house's ground g). */
export function sign(cb: CB, F: Fr, g: number, s: number, y: number, w: number, h: number, tex: THREE.Texture, o = 0.06) {
  cb.box(paintMat('#3a3a3a', 0.6, 0.2), F, s - w / 2 - 0.02, s + w / 2 + 0.02, o - 0.05, o - 0.01, g + y - 0.02, g + y + h + 0.02);
  cb.plane(tex, F, s, o, g + y + h / 2, w, h);
}
/** Frame along a straight line a -> b with the outward side to the right of a -> b (walls in front of a house). */
export const lineFrame = (a: P, b: P) => ({ F: Fr.on(a, b), L: Math.hypot(b[0] - a[0], b[1] - a[1]) });
/** A garden wall from a to b: plastered, `h` high, a coping; optional railing of vertical bars above it to `rail` m;
 *  gaps [s0, s1] left open (gates / drives), each optionally closed by a gate of `gate` colour. */
export function gardenWall(cb: CB, a: P, b: P, o: { h: number; c: string; cap?: string; rail?: number; railC?: string; gaps?: [number, number, string?][]; base?: string; t?: number; bal?: boolean; screen?: string }) {
  const { F, L } = lineFrame(a, b), t = o.t ?? 0.2, g = Math.min(cb.ground(a), cb.ground(b));
  const wall = paintMat(o.c, 0.85, 0), cap = paintMat(o.cap ?? o.c, 0.7, 0), bar = paintMat(o.railC ?? '#2a2a2a', 0.5, 0.5);
  const gaps = [...(o.gaps ?? [])].sort((p, q) => p[0] - q[0]);
  const runs: [number, number][] = []; let s = 0;
  for (const [s0, s1] of gaps) { if (s0 > s) runs.push([s, s0]); s = Math.max(s, s1); }
  if (s < L) runs.push([s, L]);
  for (const [s0, s1] of runs) {
    cb.box(wall, F, s0, s1, -t / 2, t / 2, g - 0.3, g + o.h); cb.solid(F, s0, s1, -t / 2, t / 2, g - 0.3, g + (o.rail ?? o.h));
    cb.box(cap, F, s0 - 0.02, s1 + 0.02, -t / 2 - 0.03, t / 2 + 0.03, g + o.h, g + o.h + 0.06);
    if (o.base) cb.box(paintMat(o.base, 0.8, 0), F, s0, s1, -t / 2 - 0.01, t / 2 + 0.01, g - 0.3, g + 0.25);
    if (o.rail && o.screen) {
      // a screen (green privacy mesh, slats) from the coping to the rail on posts
      cb.box(paintMat(o.screen, 0.9, 0), F, s0, s1, -0.02, 0.02, g + o.h + 0.06, g + o.rail);
      for (let q = s0; q <= s1; q += 2.0) cb.box(bar, F, q - 0.03, q + 0.03, -0.04, 0.04, g + o.h, g + o.rail + 0.02);
    } else if (o.rail && o.bal) {
      // turned balusters under a coping rail, in the wall's colour
      cb.box(cap, F, s0, s1, -t / 2 - 0.02, t / 2 + 0.02, g + o.rail - 0.1, g + o.rail);
      for (let q = s0 + 0.12; q < s1 - 0.06; q += 0.22) cb.cyl(wall, F, q, 0, 0.055, 0.055, g + o.h + 0.06, g + o.rail - 0.1, 6);
    } else if (o.rail) {
      cb.box(bar, F, s0, s1, -0.025, 0.025, g + o.rail - 0.05, g + o.rail);
      for (let q = s0 + 0.06; q < s1 - 0.03; q += 0.12) cb.box(bar, F, q - 0.012, q + 0.012, -0.012, 0.012, g + o.h + 0.06, g + o.rail);
    }
  }
  for (const [s0, s1, c] of gaps) if (c) {
    const top = o.rail ?? o.h + 0.2, m = paintMat(c, 0.5, 0.4);
    cb.box(m, F, s0, s1, -0.03, 0.03, g + 0.05, g + 0.15); cb.box(m, F, s0, s1, -0.03, 0.03, g + top - 0.08, g + top);
    for (let q = s0 + 0.05; q < s1; q += 0.11) cb.box(m, F, q - 0.015, q + 0.015, -0.015, 0.015, g + 0.05, g + top);
    cb.solid(F, s0, s1, -0.05, 0.05, g, g + top);
  }
}
/** The tile eave strip over a cottage front (the aerial roof starts behind it). */
export function tileEave(cb: CB, F: Fr, L: number, y: number, colour = '#b9634a', depth = 0.9, rise = 0.35) {
  const tile = tileMat(colour), g = new THREE.BufferGeometry();
  const v = [0, 0, 0.3, L, 0, 0.3, L, rise, -depth, 0, rise, -depth].map((n) => n);
  // vertices in the frame (s, y, o): from the eave line 0.3 m out, rising back over the wall
  const pos: number[] = [];
  for (let i = 0; i < 4; i++) { const [x, z] = F.W(v[i * 3], v[i * 3 + 2]); pos.push(x, y + v[i * 3 + 1], z); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L, 0, L, depth, 0, depth], 2)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, tile); (m.material as THREE.Material).side = THREE.DoubleSide; m.castShadow = true; cb.extras.push(m);
}
const matCache = new Map<string, THREE.Material>();
/** Glazed wall tiles in a two-tone checkerboard (the brown "xadrez" fronts of the 1960s-70s houses); uv ~0.6 m a repeat. */
export function checker(c1: string, c2: string): THREE.Material {
  const k = 'ck' + c1 + c2; let m = matCache.get(k);
  if (!m) {
    const t = textTex(64, 64, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? c1 : c2; x.fillRect(i * 16, j * 16, 16, 16); } x.strokeStyle = 'rgba(230,225,215,0.35)'; x.lineWidth = 1; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, 64); x.moveTo(0, i * 16); x.lineTo(64, i * 16); x.stroke(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    matCache.set(k, (m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 })));
  }
  return m;
}
/** A pent strip of tile roof projecting OUT from a front (over a ground floor or a porch): from `out` m in front at y
 *  up to the wall face at y + rise; tile underside shows as the soffit. */
export function pentRoof(cb: CB, F: Fr, s0: number, s1: number, y: number, out = 0.8, rise = 0.4, colour = '#c86a48') {
  const tile = tileMat(colour), g = new THREE.BufferGeometry(), pos: number[] = [];
  for (const [s, o, dy] of [[s0, out, 0], [s1, out, 0], [s1, 0, rise], [s0, 0, rise]] as const) { const [x, z] = F.W(s, o); pos.push(x, y + dy, z); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, s1 - s0, 0, s1 - s0, out, 0, out], 2)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, tile); (m.material as THREE.Material).side = THREE.DoubleSide; m.castShadow = true; cb.extras.push(m);
  cb.box(paintMat('#f2efe6', 0.8, 0), F, s0, s1, out - 0.06, out + 0.02, y - 0.12, y);
}
