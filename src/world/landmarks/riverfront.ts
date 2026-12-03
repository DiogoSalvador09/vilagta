// Riverfront one-offs, hand-modelled instead of the generic extrusion of their OSM footprints:
//  - the old river station / "Alfândega" (OSM 94396801, now the PSP police station): long single-storey wings with a
//    row of small stone-framed windows, the central pavilion with its big glazed round arch under a tile-clad hood,
//    the Portuguese shield on the keystone, four white pyramidal pinnacles, side porches, a two-tier tiled roof;
//  - the ferry / marina office (264642928): the long glass pavilion with the deep fascia and the solar roof;
//  - the Capitania do Porto (264644487): peach render, balustraded parapets with lattice panels, raised corner
//    pavilions with pinnacles, blue-and-white azulejo friezes and medallions, the entrance with its fanlight and
//    globe-topped pilasters behind an iron railing, the radio mast;
//  - the Arquivo Histórico Municipal (285240712): Pombaline house of 2 storeys + mansard with dormers (the LiDAR's
//    3.0 m "eave" is the yard wall in front of it; the house itself is 8.2 m to the cornice, 12.9 m at the ridge),
//    its walled yard with the big lettering and the low archive store behind the wall;
//  - the Pombaline Casa da Alfândega on the river avenue (285870774 + the sliver 285932703 in its front): rusticated
//    pilasters, the pedimented portal with the oval oculus over it, red doors, two iron balconies, one big dormer;
//  - Casa da Família Folque (286087797, Raul Lino 1926): ochre pilaster grid on cream panels, the rusticated base,
//    the corner portico, the two-storey loggia, lattice windows with iron flower boxes, the tiled attic with dormers,
//    the scrolled gables with their pineapple finials.
// Positions and plan: the OSM footprints + the 2023 DGT ortho. Heights: the 2024 LiDAR (heights.json) except where a
// photo proves it wrong (noted per building). Looks: the Commons / Mapillary photos in data/refs/establishments.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { LAMP_GLSL, bindNight } from '../lighting';
import { Batch, beam, paintMat, plasterMat, stoneMat, tileMat, trs } from './kit';

/** OSM ways drawn here instead of by the generic building pass (data.ts adds them to LANDMARK_BUILDINGS). */
export const RIVERFRONT_BUILDINGS = [94396801, 264642928, 264644487, 285240712, 285870774, 285932703, 286087797];

type P = [number, number];
const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ materials
/** Street lamps light the walls at night (same contract as the church / generic facades). */
function lit<M extends THREE.MeshStandardMaterial>(m: M): M {
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPwL;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPwL = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nvarying vec3 vPwL;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight(vPwL) * diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'vila-landmark-lit';
  return m;
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

/** The white mortar "beirado" under the eaves: a row of half-round tile ends (one per 0.25 m). */
const scallopTex = () => canvasTex(64, 32, (g) => {
  g.clearRect(0, 0, 64, 32);
  g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 64, 10);
  g.beginPath(); g.arc(32, 10, 26, 0, Math.PI); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.beginPath(); g.arc(32, 10, 25, 0.1, Math.PI - 0.1); g.stroke();
}, true);

/** Wrought-iron balcony railing: frame, bars and C-scroll panel (alpha). */
const railTex = () => canvasTex(256, 128, (g) => {
  g.clearRect(0, 0, 256, 128);
  g.strokeStyle = '#151615'; g.lineCap = 'round';
  g.lineWidth = 8; g.strokeRect(4, 4, 248, 120);
  g.lineWidth = 4;
  for (let x = 20; x < 250; x += 26) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x, 26); g.moveTo(x, 104); g.lineTo(x, 124); g.stroke(); }
  g.beginPath(); g.moveTo(4, 26); g.lineTo(252, 26); g.moveTo(4, 104); g.lineTo(252, 104); g.stroke();
  g.lineWidth = 3.5;
  for (let k = 0; k < 4; k++) { // pairs of C-scrolls back to back, a little rosette between
    const cx = 32 + k * 64;
    for (const s of [-1, 1]) {
      g.beginPath(); g.arc(cx + s * 14, 50, 14, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 2.2 : Math.PI * 1.2, s < 0); g.stroke();
      g.beginPath(); g.arc(cx + s * 14, 80, 14, s > 0 ? -Math.PI * 0.2 : Math.PI * 1.2, s > 0 ? Math.PI * 1.5 : -Math.PI * 0.5, s > 0); g.stroke();
    }
    g.beginPath(); g.arc(cx, 65, 6, 0, Math.PI * 2); g.stroke();
  }
});

/** Iron fence with spear heads and a scroll band (Capitania forecourt). */
const fenceTex = () => canvasTex(256, 128, (g) => {
  g.clearRect(0, 0, 256, 128);
  g.strokeStyle = '#141514'; g.fillStyle = '#141514'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(0, 120); g.lineTo(256, 120); g.moveTo(0, 46); g.lineTo(256, 46); g.stroke();
  g.lineWidth = 4;
  for (let x = 8; x < 256; x += 16) {
    g.beginPath(); g.moveTo(x, 124); g.lineTo(x, 24); g.stroke();
    g.beginPath(); g.moveTo(x - 6, 26); g.lineTo(x, 8); g.lineTo(x + 6, 26); g.fill();
  }
  g.lineWidth = 3;
  for (let x = 16; x < 256; x += 32) { g.beginPath(); g.arc(x, 64, 10, Math.PI, Math.PI * 2.8); g.stroke(); g.beginPath(); g.arc(x + 16, 92, 10, 0, Math.PI * 1.8); g.stroke(); }
}, true);

/** Panelled door leaf: raised panels in `col`, a carved shell panel on top for the grand portals. */
function doorTex(col: string, leaves: number, carved = false): THREE.CanvasTexture {
  return canvasTex(256, 512, (g) => {
    const c = new THREE.Color(col);
    const sh = (k: number) => `rgb(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0})`;
    g.fillStyle = sh(1); g.fillRect(0, 0, 256, 512);
    const lw = 256 / leaves;
    for (let l = 0; l < leaves; l++) {
      const x0 = l * lw;
      g.fillStyle = sh(0.55); g.fillRect(x0, 0, 4, 512);
      const panels: [number, number][] = carved ? [[24, 150], [190, 300], [320, 490]] : [[30, 230], [260, 480]];
      panels.forEach(([y0, y1], i) => {
        const px = x0 + 16, pw = lw - 32;
        g.fillStyle = sh(0.68); g.fillRect(px, y0, pw, y1 - y0);
        g.fillStyle = sh(1.18); g.fillRect(px + 6, y0 + 6, pw - 12, y1 - y0 - 12);
        g.fillStyle = sh(0.95); g.fillRect(px + 12, y0 + 12, pw - 24, y1 - y0 - 24);
        if (carved && i === 0) { // fish-scale shell motif
          g.strokeStyle = sh(0.6); g.lineWidth = 3;
          for (let r = 10; r < 60; r += 10) { g.beginPath(); g.ellipse(px + pw / 2, y0 + 70, r * 1.4, r, 0, 0, Math.PI * 2); g.stroke(); }
        }
      });
    }
    g.fillStyle = '#c9b16a'; for (let l = 1; l < leaves; l++) g.fillRect(l * lw - 10, 250, 6, 24); // handles
  });
}

/** Small-pane sash glass: dark glass with white glazing bars drawn in (cols x rows). */
function paneTex(cols: number, rows: number, bar = '#f1f0ea', glass = '#24303a', lattice = false): THREE.CanvasTexture {
  return canvasTex(256, 256, (g) => {
    const grd = g.createLinearGradient(0, 0, 256, 256);
    grd.addColorStop(0, glass); grd.addColorStop(0.55, '#52626c'); grd.addColorStop(1, glass);
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = bar; g.lineWidth = 10;
    for (let i = 1; i < cols; i++) { const x = (i * 256) / cols; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    for (let j = 1; j < rows; j++) { const y = (j * 256) / rows; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    if (lattice) { // diamond leading
      g.lineWidth = 3;
      for (let k = -256; k < 512; k += 28) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke(); }
    }
    g.lineWidth = 14; g.strokeRect(0, 0, 256, 256);
  });
}

/** Blue-and-white azulejo panel: a harbour scene with a caravel, framed in a yellow-and-blue border (own drawing). */
function azulejoPanel(w: number, h: number, seed: number, medallions = true): THREE.CanvasTexture {
  const PX = 64;
  return canvasTex(Math.round(w * PX), Math.round(h * PX), (g) => {
    const W = Math.round(w * PX), H = Math.round(h * PX), r = rng(seed);
    g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, W, H);
    const blue = '#1d4c9a', pale = '#6f95cc';
    const m = medallions ? H : 0;
    // scene
    g.save(); g.beginPath(); g.rect(m + 6, 6, W - 2 * m - 12, H - 12); g.clip();
    const sky = g.createLinearGradient(0, 0, 0, H * 0.55); sky.addColorStop(0, '#a9c0e4'); sky.addColorStop(1, '#f3f1ea');
    g.fillStyle = sky; g.fillRect(0, 0, W, H * 0.55);
    for (let i = 0; i < 14; i++) { g.strokeStyle = i % 2 ? pale : blue; g.lineWidth = 2; g.beginPath(); const y = H * (0.55 + i * 0.03); for (let x = 0; x < W; x += 12) g.lineTo(x, y + Math.sin(x * 0.08 + i) * 2.5); g.stroke(); }
    g.fillStyle = blue; // far shore with houses
    g.fillRect(m, H * 0.5, W - 2 * m, H * 0.05);
    for (let x = m + 10; x < W - m - 20; x += 14 + r() * 18) g.fillRect(x, H * (0.42 + r() * 0.05), 8 + r() * 10, H * 0.12);
    const ships = Math.max(1, Math.round((W - 2 * m) / (H * 2.2)));
    for (let k = 0; k < ships; k++) { // caravels
      const cx = m + ((k + 0.5) * (W - 2 * m)) / ships + (r() - 0.5) * 20, cy = H * 0.66, s = H * 0.22;
      g.fillStyle = blue; g.beginPath(); g.moveTo(cx - s, cy); g.lineTo(cx + s, cy); g.lineTo(cx + s * 0.7, cy + s * 0.35); g.lineTo(cx - s * 0.7, cy + s * 0.35); g.fill();
      g.fillRect(cx - 1.5, cy - s * 1.5, 3, s * 1.5);
      g.fillStyle = pale; g.beginPath(); g.moveTo(cx + 3, cy - s * 1.4); g.quadraticCurveTo(cx + s * 0.9, cy - s * 0.8, cx + 3, cy - s * 0.15); g.fill();
      g.beginPath(); g.moveTo(cx - 3, cy - s * 1.2); g.quadraticCurveTo(cx - s * 0.8, cy - s * 0.7, cx - 3, cy - s * 0.2); g.fill();
    }
    g.restore();
    // border
    g.strokeStyle = blue; g.lineWidth = 6; g.strokeRect(m + 3, 3, W - 2 * m - 6, H - 6);
    g.strokeStyle = '#d7a628'; g.lineWidth = 3; g.strokeRect(m + 9, 9, W - 2 * m - 18, H - 18);
    if (medallions) for (const cx of [H / 2, W - H / 2]) {
      g.fillStyle = '#1d4c9a'; g.fillRect(cx - H / 2, 0, H, H);
      g.fillStyle = '#f0c63c'; g.beginPath(); g.arc(cx, H / 2, H * 0.42, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#1d4c9a'; g.lineWidth = 3; g.beginPath(); g.arc(cx, H / 2, H * 0.34, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#1d4c9a'; // small ship on the gold disc
      g.beginPath(); g.moveTo(cx - H * 0.18, H * 0.56); g.lineTo(cx + H * 0.18, H * 0.56); g.lineTo(cx + H * 0.12, H * 0.66); g.lineTo(cx - H * 0.12, H * 0.66); g.fill();
      g.fillRect(cx - 1, H * 0.3, 2, H * 0.26);
      g.beginPath(); g.moveTo(cx + 2, H * 0.3); g.lineTo(cx + H * 0.15, H * 0.45); g.lineTo(cx + 2, H * 0.52); g.fill();
    }
    g.strokeStyle = 'rgba(40,60,100,0.25)'; g.lineWidth = 1; // tile joints every 14 cm
    for (let x = 0; x < W; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  });
}
/** Round azulejo medallion: an anchor and rope on blue, gold ring. */
const azMedal = () => canvasTex(128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#e0b638'; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1d4c9a'; g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f3f1ea'; g.beginPath(); g.arc(64, 64, 44, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1d4c9a'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(64, 30); g.lineTo(64, 96); g.moveTo(48, 42); g.lineTo(80, 42); g.stroke();
  g.beginPath(); g.arc(64, 74, 24, 0.2, Math.PI - 0.2); g.stroke();
  g.beginPath(); g.arc(64, 26, 6, 0, Math.PI * 2); g.stroke();
});

function lettering(lines: { t: string; size: number; weight?: string; spacing?: number }[], w: number, h: number, col = '#1d1d1b', bg: string | null = null): THREE.CanvasTexture {
  return canvasTex(w, h, (g) => {
    g.clearRect(0, 0, w, h);
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
    const total = lines.reduce((a, l) => a + l.size * 1.18, 0);
    let y = (h - total) / 2;
    for (const l of lines) {
      g.font = `${l.weight ?? '600'} ${l.size}px Georgia, 'Times New Roman', serif`;
      const sp = l.spacing ?? 0;
      if ('letterSpacing' in g) (g as unknown as { letterSpacing: string }).letterSpacing = `${sp}px`;
      g.fillText(l.t, w / 2, y + l.size * 0.62);
      y += l.size * 1.18;
    }
  });
}

interface Mats {
  white: THREE.MeshStandardMaterial; lioz: THREE.MeshStandardMaterial; liozB: THREE.MeshStandardMaterial;
  tile: THREE.MeshStandardMaterial; mortar: THREE.MeshStandardMaterial; scallop: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial; dark: THREE.MeshStandardMaterial; iron: THREE.MeshStandardMaterial;
  rail: THREE.MeshStandardMaterial; frameW: THREE.MeshStandardMaterial; steel: THREE.MeshStandardMaterial;
  green: THREE.MeshStandardMaterial; redFrame: THREE.MeshStandardMaterial; interior: THREE.MeshStandardMaterial;
}
let M: Mats | null = null;
/** Tile roof material (UVs from slope(): along the eave / up the slope); double-sided so eaves seen from below hold. */
function roofMat(col: string): THREE.MeshStandardMaterial { const t = lit(tileMat(col)); t.side = THREE.DoubleSide; return t; }
/** Materials whose geometry carries its own UVs in this batch (textures drawn per opening / panel). */
function keep(b: Batch, ...ms: THREE.Material[]) { for (const x of ms) b.setUV(x, 1, true); }
function texMat(t: THREE.Texture, rough = 0.6, alpha = false): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: 0.05, transparent: alpha, alphaTest: alpha ? 0.45 : 0, side: alpha ? THREE.DoubleSide : THREE.FrontSide });
}
function mats(): Mats {
  if (M) return M;
  const scallop = new THREE.MeshStandardMaterial({ map: scallopTex(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  const rail = new THREE.MeshStandardMaterial({ map: railTex(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 });
  M = {
    white: lit(plasterMat('#f4f2ec')), lioz: lit(stoneMat('#e2d7bf')), liozB: lit(stoneMat('#e0d4ba', true)),
    tile: roofMat('#cc5a2c'), mortar: lit(plasterMat('#efece4')), scallop, rail,
    glass: new THREE.MeshStandardMaterial({ color: '#1e2a31', roughness: 0.08, metalness: 0.6 }),
    dark: new THREE.MeshStandardMaterial({ color: '#191a1b', roughness: 0.9 }),
    iron: paintMat('#1a1b1a', 0.55, 0.5), frameW: paintMat('#f1f0ea', 0.5, 0.05), steel: paintMat('#9ea4a7', 0.4, 0.6),
    green: paintMat('#343b29', 0.55, 0.05), redFrame: paintMat('#9a2a22', 0.55, 0.05),
    interior: new THREE.MeshStandardMaterial({ color: '#4a4640', roughness: 0.95 }),
  };
  return M;
}

// ------------------------------------------------------------------ geometry toolkit
/** A wall in its own frame: s along it (left to right as seen from outside), y up from the base, d out of it. */
class Face {
  readonly a: THREE.Vector2; readonly dir: THREE.Vector2; readonly n: THREE.Vector2; readonly len: number;
  readonly rot: number;
  private readonly basis: THREE.Matrix4;
  constructor(left: P | THREE.Vector2, right: P | THREE.Vector2, readonly y0: number, inside?: THREE.Vector2) {
    let A = Array.isArray(left) ? V2(left[0], left[1]) : left.clone(), B = Array.isArray(right) ? V2(right[0], right[1]) : right.clone();
    let d = B.clone().sub(A).normalize(), n = V2(-d.y, d.x);
    if (inside && inside.clone().sub(A.clone().add(B).multiplyScalar(0.5)).dot(n) > 0) { [A, B] = [B, A]; d = d.negate(); n = V2(-d.y, d.x); }
    this.a = A; this.dir = d; this.n = n; this.len = A.distanceTo(B);
    this.rot = Math.atan2(-d.y, d.x);
    this.basis = new THREE.Matrix4().makeBasis(V3(d.x, 0, d.y), V3(0, 1, 0), V3(n.x, 0, n.y));
  }
  pt(s: number, d = 0): THREE.Vector2 { return V2(this.a.x + this.dir.x * s + this.n.x * d, this.a.y + this.dir.y * s + this.n.y * d); }
  w(s: number, y: number, d = 0): THREE.Vector3 { const p = this.pt(s, d); return V3(p.x, this.y0 + y, p.y); }
  M(s: number, y: number, d: number): THREE.Matrix4 { const p = this.pt(s, d); return this.basis.clone().setPosition(p.x, this.y0 + y, p.y); }
}

/** An opening in a wall slab: rectangle, round-arched (semicircle on top) or segmental (rise above y1). */
interface Hole { s0: number; s1: number; y0: number; y1: number; arch?: 'round' | 'seg'; rise?: number }
function holePath<T extends THREE.Path>(h: Hole, path: T): T {
  const { s0, s1, y0, y1 } = h, cx = (s0 + s1) / 2, hw = (s1 - s0) / 2;
  path.moveTo(s0, y0); path.lineTo(s1, y0); path.lineTo(s1, y1);
  if (h.arch === 'round') path.absarc(cx, y1, hw, 0, Math.PI, false);
  else if (h.arch === 'seg') {
    const rise = h.rise ?? 0.3, r = (hw * hw + rise * rise) / (2 * rise), cy = y1 + rise - r, a0 = Math.atan2(y1 - cy, hw);
    path.absarc(cx, cy, r, a0, Math.PI - a0, false);
  } else path.lineTo(s0, y1);
  path.lineTo(s0, y0);
  return path;
}
function holeTop(h: Hole): number { return h.arch === 'round' ? h.y1 + (h.s1 - h.s0) / 2 : h.arch === 'seg' ? h.y1 + (h.rise ?? 0.3) : h.y1; }
/** The same opening grown by k on the sides and top (concentric arches). */
function grown(h: Hole, k: number): Hole {
  if (h.arch === 'seg') {
    const hw = (h.s1 - h.s0) / 2, rise = h.rise ?? 0.3, r = (hw * hw + rise * rise) / (2 * rise), cy = h.y1 + rise - r;
    const R = r + k, HW = hw + k, y1 = cy + Math.sqrt(Math.max(0.01, R * R - HW * HW));
    return { ...h, s0: h.s0 - k, s1: h.s1 + k, y1, rise: cy + R - y1 };
  }
  return { ...h, s0: h.s0 - k, s1: h.s1 + k, y1: h.arch ? h.y1 : h.y1 + k };
}

/** Extruded shape in a face's (s, y) plane between d0 and d1. */
function faceShape(b: Batch, mat: THREE.Material, f: Face, shape: THREE.Shape, d0: number, d1: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: d1 - d0, bevelEnabled: false, curveSegments: 14 });
  b.add(mat, g, f.M(0, 0, d0));
}
function rectShape(s0: number, s1: number, y0: number, y1: number): THREE.Shape {
  const s = new THREE.Shape(); s.moveTo(s0, y0); s.lineTo(s1, y0); s.lineTo(s1, y1); s.lineTo(s0, y1); s.lineTo(s0, y0); return s;
}
/** Wall slab with openings. */
function slab(b: Batch, mat: THREE.Material, f: Face, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, holes: Hole[] = []) {
  const sh = rectShape(s0, s1, y0, y1);
  for (const h of holes) sh.holes.push(holePath(h, new THREE.Path()));
  faceShape(b, mat, f, sh, d0, d1);
}
/** Box in a face frame. */
function fbox(b: Batch, mat: THREE.Material, f: Face, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) {
  b.add(mat, new THREE.BoxGeometry(Math.abs(s1 - s0), Math.abs(y1 - y0), Math.abs(d1 - d0)), f.M((s0 + s1) / 2, (y0 + y1) / 2, (d0 + d1) / 2));
}
/** Textured plane on a face (facing out), centred at (s, y). */
function fplane(b: Batch, mat: THREE.Material, f: Face, s: number, y: number, w: number, h: number, d: number) {
  b.add(mat, new THREE.PlaneGeometry(w, h), f.M(s, y, d));
}
/** Moulded cornice along a face: stacked steps growing outward; ends extended by the projection (to meet at corners). */
function cornice(b: Batch, mat: THREE.Material, f: Face, s0: number, s1: number, y: number, steps: [number, number][], ext = true) {
  let yy = y;
  for (const [h, p] of steps) { const e = ext ? p : 0; fbox(b, mat, f, s0 - e, s1 + e, yy, yy + h, -0.05, p); yy += h; }
}

/** Opening dressing: glass (or door leaf) set back in the reveal, a frame, a stone surround and a sill. */
interface Dress {
  glass?: THREE.Material; door?: THREE.Material; frame?: THREE.Material; frameW?: number; rec?: number;
  surround?: THREE.Material; sw?: number; sp?: number; sill?: THREE.Material; keystone?: boolean;
}
function dress(b: Batch, f: Face, h: Hole, o: Dress) {
  const rec = o.rec ?? 0.16;
  const inner = holePath(h, new THREE.Shape());
  if (o.door || o.glass) {
    const g = new THREE.ShapeGeometry(inner, 12);
    // planar UVs 0..1 over the opening
    const pos = g.attributes.position, uv = new Float32Array(pos.count * 2), top = holeTop(h);
    for (let i = 0; i < pos.count; i++) { uv[i * 2] = (pos.getX(i) - h.s0) / (h.s1 - h.s0); uv[i * 2 + 1] = (pos.getY(i) - h.y0) / (top - h.y0); }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    b.add((o.door ?? o.glass)!, g, f.M(0, 0, -rec));
  }
  if (o.frame) { // frame ring inside the reveal
    const fw = o.frameW ?? 0.07, ring = holePath(h, new THREE.Shape());
    const inn = grown(h, -fw); inn.y0 = h.y0 + fw;
    ring.holes.push(holePath(inn, new THREE.Path()));
    faceShape(b, o.frame, f, ring, -rec - 0.02, -rec + 0.05);
  }
  if (o.surround) { // stone frame proud of the wall
    const sw = o.sw ?? 0.22, sp = o.sp ?? 0.04;
    const ring = holePath(grown(h, sw), new THREE.Shape());
    ring.holes.push(holePath(h, new THREE.Path()));
    faceShape(b, o.surround, f, ring, -0.02, sp);
    if (o.keystone && h.arch) { const t = holeTop(h), c = (h.s0 + h.s1) / 2; fbox(b, o.surround, f, c - 0.16, c + 0.16, t - 0.08, t + sw + 0.08, -0.02, sp + 0.04); }
  }
  if (o.sill) fbox(b, o.sill, f, h.s0 - (o.sw ?? 0.2) - 0.06, h.s1 + (o.sw ?? 0.2) + 0.06, h.y0 - 0.12, h.y0, -0.05, 0.12);
}

/** Iron balcony on a stone slab in front of an opening. */
function balcony(b: Batch, m: Mats, f: Face, sc: number, w: number, y: number, depth = 0.45, h = 1.0, slabMat: THREE.Material = m.lioz) {
  fbox(b, slabMat, f, sc - w / 2, sc + w / 2, y - 0.14, y, -0.05, depth);
  fbox(b, slabMat, f, sc - w / 2 + 0.05, sc + w / 2 - 0.05, y - 0.24, y - 0.14, -0.05, depth - 0.08);
  fplane(b, m.rail, f, sc, y + h / 2, w - 0.06, h, depth - 0.04);
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(depth - 0.06, h); g.rotateY(Math.PI / 2);
    b.add(m.rail, g, f.M(sc + s * (w / 2 - 0.04), y + h / 2, (depth - 0.06) / 2));
  }
  fbox(b, m.iron, f, sc - w / 2, sc + w / 2, y + h, y + h + 0.04, depth - 0.07, depth - 0.01);
}

/** A planar roof polygon (world points, first edge = eave) with UVs along the eave and up the slope (1 tile per m). */
function slope(b: Batch, mat: THREE.Material, pts: THREE.Vector3[]) {
  if (pts.length < 3) return;
  const p0 = pts[0], e = pts[1].clone().sub(p0).normalize();
  const nrm = new THREE.Vector3();
  for (let i = 1; i < pts.length - 1 && nrm.lengthSq() < 1e-8; i++) nrm.copy(pts[i].clone().sub(p0).cross(pts[i + 1].clone().sub(p0)));
  if (nrm.lengthSq() < 1e-8) return;
  nrm.normalize(); if (nrm.y < 0) nrm.negate();
  const up = nrm.clone().cross(e).normalize(); if (up.y < 0) up.negate();
  const pos: number[] = [], uv: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) {
    let tri = [pts[0], pts[i], pts[i + 1]];
    const tn = tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0]));
    if (tn.lengthSq() < 1e-10) continue;
    if (tn.y < 0) tri = [tri[0], tri[2], tri[1]];
    for (const p of tri) { pos.push(p.x, p.y, p.z); const r = p.clone().sub(p0); uv.push(r.dot(e) / 2, r.dot(up) / 2); }
  }
  if (!pos.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  b.add(mat, g);
}

/** Polygon inset by t (works for simple polygons with small t); ring orientation-independent. */
function inset(pts: THREE.Vector2[], t: number): THREE.Vector2[] {
  let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; area += a.x * c.y - c.x * a.y; }
  const sg = area > 0 ? 1 : -1, n = pts.length, out: THREE.Vector2[] = [];
  const nrm = (i: number) => { const a = pts[i], c = pts[(i + 1) % n], d = c.clone().sub(a).normalize(); return V2(-d.y * sg, d.x * sg); };
  for (let i = 0; i < n; i++) {
    const ip = (i - 1 + n) % n, n0 = nrm(ip), n1 = nrm(i), p = pts[i];
    const a0 = pts[ip].clone().addScaledVector(n0, t), d0 = p.clone().sub(pts[ip]);
    const a1 = p.clone().addScaledVector(n1, t), d1 = pts[(i + 1) % n].clone().sub(p);
    const den = d0.x * d1.y - d0.y * d1.x;
    if (Math.abs(den) < 1e-6) { out.push(p.clone().addScaledVector(n1, t)); continue; }
    const k = ((a1.x - a0.x) * d1.y - (a1.y - a0.y) * d1.x) / den;
    out.push(a0.clone().addScaledVector(d0, k));
  }
  return out;
}

/** Roof over a polygon: rings at (inset, y) levels joined by sloped quads, the last ring closed by a hip (ridge along
 *  its longest axis, apex height yTop). Eave trims (scallop beirado) on the first ring. */
function ringRoof(b: Batch, m: Mats, mat: THREE.Material, poly: THREE.Vector2[], levels: [number, number][], yTop: number, beads = true, beirado = true) {
  const rings = levels.map(([t, y]) => inset(poly, t).map((p) => V3(p.x, y, p.y)));
  const n = poly.length;
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    slope(b, mat, [rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]]);
  }
  const top = rings[rings.length - 1];
  // ridge: along the principal axis of the top ring
  let cx = 0, cz = 0; for (const p of top) { cx += p.x; cz += p.z; } cx /= n; cz /= n;
  let best = 0, ax = V2(1, 0);
  for (let i = 0; i < n; i++) { const d = V2(top[(i + 1) % n].x - top[i].x, top[(i + 1) % n].z - top[i].z); if (d.length() > best) { best = d.length(); ax = d.normalize(); } }
  let lo = Infinity, hi = -Infinity, wlo = Infinity, whi = -Infinity;
  for (const p of top) { const u = (p.x - cx) * ax.x + (p.z - cz) * ax.y, v = -(p.x - cx) * ax.y + (p.z - cz) * ax.x; lo = Math.min(lo, u); hi = Math.max(hi, u); wlo = Math.min(wlo, v); whi = Math.max(whi, v); }
  const half = (whi - wlo) / 2, mid = (wlo + whi) / 2;
  const r0u = Math.min(lo + half, (lo + hi) / 2), r1u = Math.max(hi - half, (lo + hi) / 2);
  const R = (u: number) => V3(cx + ax.x * u - ax.y * mid, yTop, cz + ax.y * u + ax.x * mid);
  const ra = R(r0u), rb = R(r1u);
  const near = (p: THREE.Vector3) => ((p.x - cx) * ax.x + (p.z - cz) * ax.y < (r0u + r1u) / 2 ? ra : rb);
  for (let i = 0; i < n; i++) {
    const p = top[i], q = top[(i + 1) % n], np = near(p), nq = near(q);
    if (np === nq) slope(b, mat, [p, q, np]); else slope(b, mat, [p, q, nq, np]);
  }
  if (beads) { // mortar cappings on hips and ridge
    if (ra.distanceTo(rb) > 0.05) b.add(m.mortar, beam(ra, rb, 0.16, 0.12));
    for (const p of top) b.add(m.mortar, beam(p, near(p), 0.14, 0.1));
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) b.add(m.mortar, beam(rings[r][i], rings[r + 1][i], 0.14, 0.1));
  }
  if (beirado) for (let i = 0; i < n; i++) eaveTrim(b, m, rings[0][i], rings[0][(i + 1) % n]);
}

/** Scallop row hanging under an eave edge (both directions visible). */
function eaveTrim(b: Batch, m: Mats, p: THREE.Vector3, q: THREE.Vector3, h = 0.2) {
  const len = p.distanceTo(q); if (len < 0.2) return;
  const g = new THREE.PlaneGeometry(len, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 0.25);
  const d = q.clone().sub(p).normalize(), nrm = V3(-d.z, 0, d.x);
  const mtx = new THREE.Matrix4().makeBasis(d, V3(0, 1, 0), nrm).setPosition(p.clone().add(q).multiplyScalar(0.5).add(V3(0, -h / 2 + 0.02, 0)));
  b.add(m.scallop, g, mtx);
}

/** Hipped roof over a rectangle given by its four corners (eave level y), apex height yR; ridge along the long side. */
function rectHip(b: Batch, m: Mats, mat: THREE.Material, c: THREE.Vector2[], y: number, yR: number, over = 0.4, beirado = true) {
  const poly = inset(c, -over);
  ringRoof(b, m, mat, poly, [[0, y]], yR, true, beirado);
}

/** Pyramidal pinnacle on a square base (white render). */
function pinnacle(b: Batch, mat: THREE.Material, x: number, y: number, z: number, rot: number, w = 0.55, baseH = 0.55, spike = 1.5) {
  b.add(mat, new THREE.BoxGeometry(w, baseH, w), trs(x, y + baseH / 2, z, rot));
  b.add(mat, new THREE.BoxGeometry(w + 0.08, 0.08, w + 0.08), trs(x, y + baseH, z, rot));
  b.add(mat, new THREE.CylinderGeometry(0, w * 0.62, spike, 4), trs(x, y + baseH + 0.08 + spike / 2, z, rot + Math.PI / 4));
}

/** Static collider from a footprint prism. */
function collidePoly(phys: Physics, pts: THREE.Vector2[], y0: number, y1: number) {
  const s = new THREE.Shape(pts.map((p) => V2(p.x, -p.y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  const ng = g.index ? g.toNonIndexed() : g;
  const v = new Float32Array(ng.attributes.position.array as ArrayLike<number>);
  const idx = new Uint32Array(v.length / 3); for (let i = 0; i < idx.length; i++) idx[i] = i;
  phys.addStaticMesh(v, idx);
}
/** Prism mesh from a footprint (world x/z points). */
function prismOf(pts: THREE.Vector2[], y0: number, y1: number): THREE.BufferGeometry {
  const s = new THREE.Shape(pts.map((p) => V2(p.x, -p.y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  return g;
}

/** A local frame on the ground: W(u, v) = O + U u + V v (V = U turned +90 deg in x/z, i.e. U=(1,0) -> V=(0,1)). */
function frame(O: P, U: P) {
  const l = Math.hypot(U[0], U[1]), ux = U[0] / l, uz = U[1] / l;
  const W = (u: number, v: number) => V2(O[0] + ux * u - uz * v, O[1] + uz * u + ux * v);
  return { W, rot: Math.atan2(-uz, ux), U: V2(ux, uz), V: V2(-uz, ux) };
}

export function buildRiverfront(terrain: Terrain, phys: Physics): THREE.Group {
  const g = new THREE.Group(); g.name = 'riverfront';
  const parts: [string, () => THREE.Object3D][] = [
    ['alfandega', () => buildAlfandega(terrain, phys)],
    ['ferry', () => buildFerryOffice(terrain, phys)],
    ['capitania', () => buildCapitania(terrain, phys)],
    ['arquivo', () => buildArquivo(terrain, phys)],
    ['casa-alfandega', () => buildCasaAlfandega(terrain, phys)],
    ['folque', () => buildFolque(terrain, phys)],
  ];
  for (const [n, f] of parts) { try { g.add(f()); } catch (e) { console.error(`riverfront ${n} failed`, e); } }
  return g;
}

// ================================================================== Alfândega / old river station (PSP)
// Plan: OSM 94396801 (11.25 x 50.3 m, long axis N-S), front on the WEST (the Mapillary views look east at it; the
// east side is the police yard behind a white slat fence). Heights: LiDAR eave 4.2; the wings' ridge 6.3 and the
// pavilion (arch crown 6.2, hood 7.0, upper roof cornice 7.5, apex 8.9) scaled from the Commons frontal photos by
// the 4.2 m wing eave (the LiDAR "ridge" of 7.5 m is a whole-roof figure that the small pavilion hardly moves).
function buildAlfandega(terrain: Terrain, phys: Physics): THREE.Group {
  const m = mats(), b = new Batch();
  const F = frame([109.475, -248.5], [10.9, -2.8]);
  const hu = 5.63, hv = 25.13, T = 0.35;
  const front = F.W(-hu - 4, 0), gy = terrain.heightAt(front.x, front.y);
  const ctr = F.W(0, 0);
  const stone = m.liozB, band = m.lioz, wall = m.white, tile = m.tile;
  const tileBox = lit(tileMat('#cc5a2c'));
  const glassCW = new THREE.MeshStandardMaterial({ color: '#2f4d58', roughness: 0.04, metalness: 0.72 });
  const winGlass = texMat(paneTex(2, 2, '#ecebe6', '#1f2a30'), 0.2);
  const doorW = texMat(paneTex(1, 3, '#f1f0ea', '#33434b'), 0.3);
  const doorPlain = texMat(doorTex('#ecebe5', 1), 0.5);
  keep(b, tile, winGlass, doorW, doorPlain, glassCW, m.scallop, m.rail);
  b.setUV(stone, 1.2); b.setUV(wall, 2.4);
  const BOT = -1.2;

  // faces (left -> right as seen from outside)
  const fW = new Face(F.W(-hu, -hv), F.W(-hu, hv), gy, ctr);       // front: s = v + hv (north -> south)
  const fE = new Face(F.W(hu, hv), F.W(hu, -hv), gy, ctr);         // back:  s = hv - v
  const fN = new Face(F.W(hu, -hv), F.W(-hu, -hv), gy, ctr);       // north end
  const fS = new Face(F.W(-hu, hv), F.W(hu, hv), gy, ctr);         // south end
  const PV = 7.75;                                                  // pavilion half-width (incl. porches)
  const S = (v: number) => v + hv;                                  // front-face s of a v

  // ---- core (walls' inner skin) ----
  const coreBox = (u0: number, u1: number, v0: number, v1: number, h: number) => {
    const c = F.W((u0 + u1) / 2, (v0 + v1) / 2);
    b.add(wall, new THREE.BoxGeometry(u1 - u0, h - BOT, v1 - v0), trs(c.x, gy + BOT + (h - BOT) / 2, c.y, F.rot));
  };
  coreBox(-hu + T, hu - T, -hv + T, -PV, 4.2);
  coreBox(-hu + T, hu - T, PV, hv - T, 4.2);
  coreBox(-hu + 2.2, hu - T, -PV, PV, 4.6);

  // ---- wing walls with the row of small stone-framed windows ----
  const winRow = (sFrom: number, sTo: number): Hole[] => {
    const holes: Hole[] = [], n = Math.max(1, Math.floor((sTo - sFrom) / 1.8)), step = (sTo - sFrom) / n;
    for (let k = 0; k < n; k++) { const sc = sFrom + step * (k + 0.5); holes.push({ s0: sc - 0.36, s1: sc + 0.36, y0: 2.4, y1: 3.12 }); }
    return holes;
  };
  const dressRow = (f: Face, holes: Hole[], dh: Hole[]) => {
    for (const h of holes) dress(b, f, h, { glass: winGlass, frame: m.frameW, frameW: 0.05, surround: band, sw: 0.13, sp: 0.04, rec: 0.12 });
    if (holes.length) {
      const s0 = holes[0].s0 - 0.35, s1 = holes[holes.length - 1].s1 + 0.35;
      fbox(b, band, f, s0, s1, 2.22, 2.4, -0.05, 0.07);   // sill course
      fbox(b, band, f, s0, s1, 3.12, 3.28, -0.05, 0.06);  // lintel course
    }
    for (const h of dh) dress(b, f, h, { door: doorPlain, frame: m.frameW, surround: band, sw: 0.2, sp: 0.05, rec: 0.1 });
  };
  // front wings: north part s in [0, hv-PV], south part s in [hv+PV, 2hv]; a door next to the pavilion on each
  for (const north of [true, false]) {
    const s0 = north ? 0 : hv + PV, s1 = north ? hv - PV : 2 * hv;
    const dS = north ? s1 - 1.3 : s0 + 1.3;
    const holes = winRow(north ? s0 + 1.0 : s0 + 2.4, north ? s1 - 2.4 : s1 - 1.0);
    const dh: Hole[] = [{ s0: dS - 0.5, s1: dS + 0.5, y0: 0.05, y1: 2.35 }];
    slab(b, wall, fW, s0, s1, BOT, 4.2, -T, 0, [...holes, ...dh]);
    dressRow(fW, holes, dh);
  }
  // back: one long row each side of a central service door
  {
    const h1 = winRow(1.2, hv - 2.2), h2 = winRow(hv + 2.2, 2 * hv - 1.2);
    const dh: Hole[] = [{ s0: hv - 0.7, s1: hv + 0.7, y0: 0.05, y1: 2.5 }];
    slab(b, wall, fE, 0, 2 * hv, BOT, 4.2, -T, 0, [...h1, ...h2, ...dh]);
    dressRow(fE, h1, []); dressRow(fE, h2, dh);
  }
  for (const f of [fN, fS]) {
    const dh: Hole[] = [{ s0: f.len / 2 - 0.55, s1: f.len / 2 + 0.55, y0: 0.05, y1: 2.35 }];
    const wh: Hole[] = [{ s0: 1.6, s1: 2.3, y0: 2.4, y1: 3.12 }, { s0: f.len - 2.3, s1: f.len - 1.6, y0: 2.4, y1: 3.12 }];
    slab(b, wall, f, 0, f.len, BOT, 4.2, -T, 0, [...dh, ...wh]);
    for (const h of wh) dress(b, f, h, { glass: winGlass, frame: m.frameW, frameW: 0.05, surround: band, sw: 0.13, sp: 0.04, rec: 0.12 });
    dressRow(f, [], dh);
  }
  // plinth, corner quoins, wing cornice
  const quoin = (f: Face, s: number, w: number) => fbox(b, stone, f, s - w / 2, s + w / 2, 0.5, 3.95, -0.05, 0.05);
  const CORN: [number, number][] = [[0.12, 0.08], [0.1, 0.16], [0.08, 0.24]];
  for (const f of [fE, fN, fS]) {
    fbox(b, stone, f, -0.06, f.len + 0.06, BOT, 0.5, -0.05, 0.07);
    quoin(f, 0.28, 0.56); quoin(f, f.len - 0.28, 0.56);
    cornice(b, wall, f, 0, f.len, 3.95, CORN);
  }
  for (const north of [true, false]) {
    const s0 = north ? 0 : hv + PV, s1 = north ? hv - PV : 2 * hv;
    fbox(b, stone, fW, s0 - 0.06, s1, BOT, 0.5, -0.05, 0.07);
    quoin(fW, north ? 0.28 : s1 - 0.28, 0.56);
    cornice(b, wall, fW, s0 - (north ? 0.24 : 0), s1 + (north ? 0 : 0.24), 3.95, CORN, false);
  }

  // ---- pavilion front ----
  for (const sg of [-1, 1]) {
    const a = Math.min(S(sg * 6.55), S(sg * PV)), c = Math.max(S(sg * 6.55), S(sg * PV));
    const p0 = Math.min(S(sg * 4.4), S(sg * 6.55)), p1 = Math.max(S(sg * 4.4), S(sg * 6.55));
    // outer pier (rusticated, joints every 0.55 m)
    fbox(b, stone, fW, a, c, BOT, 3.95, -2.2, 0.3);
    for (let y = 0.6; y < 3.9; y += 0.55) fbox(b, band, fW, a - 0.01, c + 0.01, y, y + 0.03, 0.28, 0.31);
    // porch: back wall with a glazed door, ceiling, stone floor
    const back = new Face(fW.pt(p0, -2.2), fW.pt(p1, -2.2), gy, ctr);
    const bh: Hole = { s0: back.len / 2 - 0.5, s1: back.len / 2 + 0.5, y0: 0.05, y1: 2.45 };
    slab(b, wall, back, 0, back.len, BOT, 4.0, -0.2, 0, [bh]);
    dress(b, back, bh, { glass: doorW, frame: m.frameW, frameW: 0.08, surround: band, sw: 0.18, sp: 0.04, rec: 0.08 });
    fbox(b, wall, fW, p0, p1, 3.85, 3.95, -2.2, 0.2);
    fbox(b, band, fW, p0, p1, BOT, 0.06, -2.2, 0.3);
    // entablature over porch + pier
    const e0 = Math.min(S(sg * 4.4), S(sg * PV)), e1 = Math.max(S(sg * 4.4), S(sg * PV));
    fbox(b, stone, fW, e0, e1, 3.95, 4.45, -2.2, 0.32);
    fbox(b, band, fW, e0 - (sg < 0 ? 0.12 : 0), e1 + (sg > 0 ? 0.12 : 0), 4.45, 4.62, -2.2, 0.45);
  }
  // the arch block: piers + round arch, its top following a flatter outer curve (chord 8.8 m, crown 7.0 m)
  {
    const AW = 2.65, AS = 3.2; // arch half-width and springing (Mapillary frontal: 5.2-5.6 m wide, crown ~5.9 m)
    const R = 5.66, cy = 1.04, a0 = Math.atan2(4.6 - cy, 4.4);
    const sh = new THREE.Shape();
    sh.moveTo(S(-4.4), BOT); sh.lineTo(S(-AW), BOT); sh.lineTo(S(-AW), AS);
    sh.absarc(S(0), AS, AW, Math.PI, 0, true);
    sh.lineTo(S(AW), BOT); sh.lineTo(S(4.4), BOT); sh.lineTo(S(4.4), 4.6);
    sh.absarc(S(0), cy, R, a0, Math.PI - a0, false);
    sh.lineTo(S(-4.4), BOT);
    faceShape(b, stone, fW, sh, -2.2, 0.6);
    // impost bands at the springing, voussoir joints on the face
    for (const sg of [-1, 1]) fbox(b, band, fW, Math.min(S(sg * AW), S(sg * 4.45)), Math.max(S(sg * AW), S(sg * 4.45)), AS - 0.15, AS + 0.02, 0.55, 0.68);
    for (let k = 1; k < 12; k++) {
      const th = Math.PI * (k / 12), x = Math.cos(th), y = Math.sin(th);
      b.add(band, beam(fW.w(S(AW * x), AS + AW * y, 0.605), fW.w(S((AW + 0.8) * x), AS + (AW + 0.8) * y, 0.605), 0.03, 0.02));
    }
    // tile-clad hood on top of the curve, white mortar beads along its front edge
    const N = 18;
    for (let k = 0; k < N; k++) {
      const t0 = a0 + ((Math.PI - 2 * a0) * k) / N, t1 = a0 + ((Math.PI - 2 * a0) * (k + 1)) / N, tm = (t0 + t1) / 2;
      const len = R * (t1 - t0) + 0.05, rr = R + 0.08;
      const mtx = fW.M(S(rr * Math.cos(tm)), cy + rr * Math.sin(tm), -0.4).multiply(new THREE.Matrix4().makeRotationZ(tm + Math.PI / 2));
      b.add(tileBox, new THREE.BoxGeometry(len, 0.16, 2.0), mtx);
    }
    for (let t = a0 + 0.02; t < Math.PI - a0; t += 0.042) b.add(m.mortar, new THREE.SphereGeometry(0.075, 8, 6), fW.M(S((R + 0.17) * Math.cos(t)), cy + (R + 0.17) * Math.sin(t), 0.6));
    // glass curtain wall in the arch: panels, mullions, a transom and the door pulls
    dress(b, fW, { s0: S(-AW), s1: S(AW), y0: 0, y1: AS, arch: 'round' }, { glass: glassCW, rec: -0.05 });
    for (const v of [-1.35, 0, 1.35]) { const top = AS + Math.sqrt(AW * AW - v * v); fbox(b, m.steel, fW, S(v) - 0.025, S(v) + 0.025, 0, top, -0.08, -0.02); }
    fbox(b, m.steel, fW, S(-AW), S(AW), 2.6, 2.64, -0.08, -0.02);
    for (const v of [-0.55, 0.55]) fbox(b, m.steel, fW, S(v) - 0.02, S(v) + 0.02, 0.9, 1.9, 0.0, 0.05);
    // the lobby behind
    fbox(b, m.interior, fW, S(-AW), S(AW), 0, 6.2, -2.21, -2.19);
    fbox(b, band, fW, S(-AW), S(AW), BOT, 0.04, -2.2, 0.6);
    // the Portuguese shield on the keystone (5 escutcheons in a cross), in limestone
    const shield = new THREE.Shape();
    shield.moveTo(-0.5, 0.65); shield.lineTo(0.5, 0.65); shield.lineTo(0.5, -0.1);
    shield.quadraticCurveTo(0.5, -0.62, 0, -0.72); shield.quadraticCurveTo(-0.5, -0.62, -0.5, -0.1); shield.lineTo(-0.5, 0.65);
    b.add(band, new THREE.ExtrudeGeometry(shield, { depth: 0.22, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }), fW.M(S(0), 6.2, 0.62));
    b.add(band, new THREE.BoxGeometry(1.25, 0.16, 0.3), fW.M(S(0), 6.9, 0.75));
    for (const [x, y] of [[0, 0.32], [-0.27, 0], [0, 0], [0.27, 0], [0, -0.32]]) b.add(stone, new THREE.BoxGeometry(0.17, 0.22, 0.06), fW.M(S(x), 6.2 + y, 0.92));
  }
  // pinnacles: on the outer piers and on the arch shoulders
  for (const sg of [-1, 1]) {
    const p = fW.pt(S(sg * 7.15), 0.0); pinnacle(b, wall, p.x, gy + 4.62, p.y, F.rot, 0.55, 0.6, 1.45);
    const q = fW.pt(S(sg * 4.0), 0.25); pinnacle(b, wall, q.x, gy + 4.95, q.y, F.rot, 0.5, 0.55, 1.35);
  }

  // ---- roofs ----
  // wings: hipped at the outer end, running into the pavilion skirt at the inner end
  const wing = (vIn: number, vOut: number) => {
    const sg = Math.sign(vOut), o = 0.42, y = 4.27, yR = 6.3;
    const ue = hu + o, vo = vOut + sg * o, vr = vo - sg * ue;
    const W3 = (u: number, v: number, yy: number) => { const p = F.W(u, v); return V3(p.x, gy + yy, p.y); };
    slope(b, tile, [W3(-ue, vIn, y), W3(-ue, vo, y), W3(0, vr, yR), W3(0, vIn, yR)]);
    slope(b, tile, [W3(ue, vo, y), W3(ue, vIn, y), W3(0, vIn, yR), W3(0, vr, yR)]);
    slope(b, tile, [W3(-ue, vo, y), W3(ue, vo, y), W3(0, vr, yR)]);
    b.add(m.mortar, beam(W3(0, vIn, yR + 0.05), W3(0, vr, yR + 0.05), 0.16, 0.12));
    for (const su of [-1, 1]) b.add(m.mortar, beam(W3(su * ue, vo, y + 0.05), W3(0, vr, yR + 0.05), 0.14, 0.1));
    for (const su of [-1, 1]) eaveTrim(b, m, W3(su * ue, vIn, y), W3(su * ue, vo, y));
    eaveTrim(b, m, W3(-ue, vo, y), W3(ue, vo, y));
  };
  wing(-5.6, -hv); wing(5.6, hv);
  // pavilion: a steep tiled skirt from the entablature up to a white cornice, then a low hipped cap
  {
    const base = [F.W(-hu - 0.3, -PV - 0.3), F.W(-hu - 0.3, PV + 0.3), F.W(hu + 0.3, PV + 0.3), F.W(hu + 0.3, -PV - 0.3)];
    const rings = ([[0, gy + 4.6], [2.4, gy + 7.2]] as [number, number][]).map(([t, y]) => inset(base, t).map((p) => V3(p.x, y, p.y)));
    for (let i = 0; i < 4; i++) slope(b, tile, [rings[0][i], rings[0][(i + 1) % 4], rings[1][(i + 1) % 4], rings[1][i]]);
    for (let i = 0; i < 4; i++) b.add(m.mortar, beam(rings[0][i], rings[1][i], 0.14, 0.1));
    b.add(wall, prismOf(inset(base, 2.25), gy + 7.15, gy + 7.5));
    b.add(wall, prismOf(inset(base, 2.1), gy + 7.42, gy + 7.56));
    rectHip(b, m, tile, inset(base, 2.1), gy + 7.56, gy + 8.9, 0.12);
    const fp = F.W(-hu + 3.6, 0); // flagpole
    b.add(m.frameW, new THREE.CylinderGeometry(0.035, 0.06, 8.4, 8), trs(fp.x, gy + 7.6 + 4.2, fp.y));
    b.add(m.steel, new THREE.SphereGeometry(0.09, 8, 6), trs(fp.x, gy + 16.05, fp.y));
  }

  // ---- signs, planters, the yard fence ----
  const policia = texMat(canvasTex(512, 256, (x) => {
    x.fillStyle = '#1f4f9e'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#1f4f9e' : '#ffffff'; x.fillRect(i * 32, 196, 32, 30); x.fillStyle = i % 2 ? '#ffffff' : '#1f4f9e'; x.fillRect(i * 32, 226, 32, 30); }
    x.fillStyle = '#ffffff'; x.font = '700 86px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLÍCIA', 256, 104);
  }), 0.4);
  const bilhet = texMat(canvasTex(512, 160, (x) => {
    x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, 512, 160); x.strokeStyle = '#3a3a3a'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 154);
    x.fillStyle = '#2a2a2a'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '700 54px Arial'; x.fillText('BILHETEIRA', 110, 58); x.font = '400 40px Arial'; x.fillText('TICKET OFFICE', 110, 112);
    x.beginPath(); x.moveTo(30, 80); x.lineTo(80, 50); x.lineTo(80, 110); x.fill();
  }), 0.5);
  keep(b, policia, bilhet);
  fplane(b, policia, fW, S(3.6), 2.75, 1.25, 0.62, 0.62);
  fplane(b, bilhet, fW, S(-10.6), 3.62, 1.1, 0.34, 0.03);
  const shrub = new THREE.MeshStandardMaterial({ color: '#3d5a2a', roughness: 1 });
  for (const v of [-2.2, 0.4, 2.8]) {
    const p = fW.pt(S(v), 2.6), y = terrain.heightAt(p.x, p.y);
    b.add(m.frameW, new THREE.CylinderGeometry(0.5, 0.38, 0.6, 18), trs(p.x, y + 0.3, p.y));
    b.add(shrub, new THREE.SphereGeometry(0.42, 10, 8), trs(p.x, y + 0.78, p.y, 0, 1, 0.7, 1));
  }
  // the police yard: white vertical slats on a low wall, 2.6 m out of the east side
  for (let s = 0.6; s < 2 * hv - 0.6; s += 0.24) {
    if (Math.abs(s - hv) < 1.6) continue; // gate
    fbox(b, m.frameW, fE, s - 0.055, s + 0.055, 0.5, 2.5, 2.55, 2.65);
  }
  fbox(b, wall, fE, 0.4, 2 * hv - 0.4, BOT, 0.5, 2.45, 2.75);
  fbox(b, m.frameW, fE, 0.4, 2 * hv - 0.4, 2.3, 2.38, 2.5, 2.7);
  for (const s of [0.4, 2 * hv - 0.4]) fbox(b, wall, fE, s - 0.15, s + 0.15, BOT, 2.6, -0.1, 2.75);

  collidePoly(phys, [F.W(-hu, -hv), F.W(hu, -hv), F.W(hu, hv), F.W(-hu, hv)], gy + BOT, gy + 4.6);
  collidePoly(phys, [F.W(hu + 2.45, -hv + 0.4), F.W(hu + 2.75, -hv + 0.4), F.W(hu + 2.75, hv - 0.4), F.W(hu + 2.45, hv - 0.4)], gy + BOT, gy + 2.5);
  return b.build('alfandega');
}

// ================================================================== Ferry / marina office (Porto de Recreio)
// Plan: OSM 264642928 (30.8 x 14 m). Heights: LiDAR 3.3 / 3.9 (roof slab). Looks (Mapillary 2023-24): full-height
// glass between slender grey mullions, the deep beige fascia, a glazed lean-to canopy on the west end, black bollards
// along the north side; the 2023 ortho shows the solar panels on the roof.
function buildFerryOffice(terrain: Terrain, phys: Physics): THREE.Group {
  const m = mats(), b = new Batch();
  const A = V2(109.5, -215.1), B_ = V2(139.2, -223.2), C = V2(143, -209.4), D = V2(113.3, -201.3);
  const ctr = A.clone().add(B_).add(C).add(D).multiplyScalar(0.25);
  const gy = terrain.heightAt(ctr.x, ctr.y - 9);
  const fascia = lit(plasterMat('#c9c0b3')), slabTop = lit(plasterMat('#e4e2dc'));
  // glass: sky reflected at the top fading to the dark interior (the box's own UVs: v = 0 at the sill, 1 at the head)
  const glass = new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0.5, map: canvasTex(16, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#7d929b'); gr.addColorStop(0.35, '#3c525b'); gr.addColorStop(0.7, '#1f2e34'); gr.addColorStop(1, '#2a3a40');
    g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  }) });
  keep(b, glass);
  const solar = new THREE.MeshStandardMaterial({ color: '#1b2440', roughness: 0.25, metalness: 0.5 });
  const BOT = -1, GT = 3.0, TOP = 4.0;
  const faces = [new Face(B_, A, gy, ctr), new Face(A, D, gy, ctr), new Face(D, C, gy, ctr), new Face(C, B_, gy, ctr)];
  b.add(m.interior, prismOf(inset([A, B_, C, D], 0.9), gy + BOT, gy + GT));
  b.add(fascia, prismOf([A, B_, C, D], gy + GT, gy + TOP));
  b.add(slabTop, prismOf(inset([A, B_, C, D], -0.35), gy + TOP - 0.05, gy + TOP + 0.12));
  b.add(fascia, prismOf(inset([A, B_, C, D], 0.05), gy + TOP + 0.12, gy + TOP + 0.45));   // parapet
  b.add(slabTop, prismOf(inset([A, B_, C, D], 0.3), gy + TOP + 0.12, gy + TOP + 0.46));
  faces.forEach((f, i) => {
    fbox(b, glass, f, 0, f.len, 0.12, GT, -0.12, -0.06);
    fbox(b, m.steel, f, 0, f.len, 0, 0.14, -0.15, 0.02);
    const n = Math.max(1, Math.round(f.len / 3.1));
    for (let k = 0; k <= n; k++) { const s = (k * f.len) / n; fbox(b, m.steel, f, s - 0.07, s + 0.07, 0, GT, -0.16, 0.04); }
    if (i === 0) { // north: the door bay with its opaque panel, bollards along the kerb
      const s = f.len * 0.55;
      fbox(b, m.frameW, f, s - 0.6, s + 0.6, 0.12, GT, -0.08, -0.02);
      fbox(b, m.steel, f, s - 0.62, s + 0.62, 2.2, 2.26, -0.07, 0.0);
      fbox(b, m.dark, f, s + 0.7, s + 2.4, 0.12, 2.2, -0.1, -0.05);
      for (let s2 = 1.2; s2 < f.len; s2 += 2.6) { const p = f.pt(s2, 1.6); b.add(m.iron, new THREE.CylinderGeometry(0.06, 0.06, 0.95, 8), trs(p.x, terrain.heightAt(p.x, p.y) + 0.47, p.y)); }
    }
    if (i === 2) fbox(b, lit(plasterMat('#2b62a8')), f, f.len * 0.1, f.len * 0.32, 0.4, 2.4, -0.11, -0.05);   // blue graphic panel behind the glass
  });
  // west lean-to canopy: steel posts, a sloping glazed top
  {
    const f = faces[1];
    for (const s of [0.4, f.len / 2, f.len - 0.4]) { const p = f.pt(s, 2.4); b.add(m.steel, new THREE.CylinderGeometry(0.06, 0.06, 2.9, 8), trs(p.x, gy + 1.45, p.y)); }
    const gl = new THREE.MeshStandardMaterial({ color: '#8fa3ad', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const p0 = f.w(0, 3.1, 0), p1 = f.w(f.len, 3.1, 0), p2 = f.w(f.len, 2.85, 2.6), p3 = f.w(0, 2.85, 2.6);
    slope(b, gl, [p3, p2, p1, p0]);
    b.add(m.steel, beam(p2, p3, 0.12, 0.14));
  }
  // solar panels in rows on the roof
  {
    const U = B_.clone().sub(A).normalize(), Vv = D.clone().sub(A).normalize(), rot = Math.atan2(-U.y, U.x);
    for (let v = 2.5; v < 12.5; v += 2.2) for (let u = 3; u < 28; u += 2.1) {
      const p = A.clone().addScaledVector(U, u).addScaledVector(Vv, v);
      b.add(solar, new THREE.BoxGeometry(1.9, 0.05, 1.1), trs(p.x, gy + TOP + 0.45, p.y, rot, 1, 1, 1, -0.2));
    }
  }
  collidePoly(phys, [A, B_, C, D], gy + BOT, gy + TOP);
  return b.build('ferry-office');
}

/** White lattice (rows of X) for the parapet panels, alpha. */
const latticeTex = () => canvasTex(256, 64, (g) => {
  g.clearRect(0, 0, 256, 64);
  g.strokeStyle = '#f6f0e4'; g.lineWidth = 7; g.lineCap = 'square';
  for (let x = -64; x < 320; x += 32) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 56, 60); g.moveTo(x + 56, 4); g.lineTo(x, 60); g.stroke(); }
  g.lineWidth = 8; g.beginPath(); g.moveTo(0, 4); g.lineTo(256, 4); g.moveTo(0, 60); g.lineTo(256, 60); g.stroke();
}, true);

// ================================================================== Capitania do Porto
// Plan: OSM 264644487 (52.8 x 43 m, two light wells inside). The OSM outline leaves a 10 m-deep notch on the east
// side; the 2023 ortho shows it roofed flat with a parapet, and Vitor Oliveira's photo shows the entrance range
// standing in it ~1.6 m behind the corner pavilions, behind an iron railing: so the notch is built here as that
// flat-roofed entrance range. Heights: LiDAR eave 5.6 (= parapet top), ridge 7.8 (hipped ranges behind it).
function buildCapitania(terrain: Terrain, phys: Physics): THREE.Group {
  const m = mats(), b = new Batch();
  const F = frame([137.6, 343.3], [51.1, -13.2]);
  const L = (u: number, v: number) => F.W(u, v);
  const gy = terrain.heightAt(...(F.W(54, -16).toArray() as [number, number]));
  const peach = lit(plasterMat('#efd2bd')), cream = lit(plasterMat('#f6ecdc')), base = lit(stoneMat('#cfc6b6', true)), pavWall = lit(plasterMat('#f1dfc0'));
  const tile = roofMat('#c4683f');
  const brownGlass = texMat(paneTex(3, 4, '#f3f1ea', '#3b2a1f'), 0.35);
  const archGlass = texMat(paneTex(2, 6, '#f3f1ea', '#3b2a1f'), 0.35);
  const fan = texMat(canvasTex(256, 256, (g) => {
    g.fillStyle = '#26323a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#f3f1ea'; g.lineWidth = 9;
    for (let k = 0; k <= 6; k++) { const a = Math.PI * (k / 6); g.beginPath(); g.moveTo(128, 256); g.lineTo(128 - Math.cos(a) * 260, 256 - Math.sin(a) * 260); g.stroke(); }
    g.beginPath(); g.arc(128, 256, 60, Math.PI, 0); g.stroke(); g.strokeRect(0, 0, 256, 256);
  }), 0.3);
  const doorM = texMat(doorTex('#5a2b1c', 2), 0.5);
  const lat = new THREE.MeshStandardMaterial({ map: latticeTex(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  const medal = texMat(azMedal(), 0.3, true);
  const fence = new THREE.MeshStandardMaterial({ map: fenceTex(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 });
  keep(b, tile, brownGlass, archGlass, fan, doorM, lat, medal, fence, m.scallop);
  b.setUV(peach, 2.4); b.setUV(pavWall, 2.4); b.setUV(base, 1.2);
  const BOT = -1.2, CT = 4.9, T = 0.3;
  const azCache = new Map<string, THREE.MeshStandardMaterial>();
  const azul = (f: Face, s0: number, s1: number, y0: number, y1: number, seed: number, med = true) => {
    const key = `${(s1 - s0).toFixed(1)}x${(y1 - y0).toFixed(1)}:${med}`;
    let mt = azCache.get(key);
    if (!mt) { mt = texMat(azulejoPanel(s1 - s0, y1 - y0, seed, med), 0.25); keep(b, mt); azCache.set(key, mt); }
    fbox(b, cream, f, s0 - 0.1, s1 + 0.1, y0 - 0.1, y1 + 0.1, -0.02, 0.03);
    fplane(b, mt, f, (s0 + s1) / 2, (y0 + y1) / 2, s1 - s0, y1 - y0, 0.035);
  };

  // plan (local u east along the south front, v negative = north); the notch is filled up to u = 50.8
  const LP: P[] = [[0, 0], [52.8, 0], [52.8, -7.4], [50.8, -7.4], [50.8, -26.4], [52.4, -26.4], [52.3, -40], [21.2, -40], [21.2, -43], [-0.3, -42.8],
    [-0.1, -39.6], [3.3, -39.5], [3.3, -33.6], [-0.2, -33.6], [0, -9.4], [4.6, -9.4], [4.6, -3.5], [0, -3.4]];
  const poly = LP.map(([u, v]) => L(u, v));
  b.add(peach, prismOf(inset(poly, T), gy + BOT, gy + CT));
  const faces = poly.map((p, i) => new Face(p, poly[(i + 1) % poly.length], gy));
  const style = ['south', 'pavE', 'stub', 'entr', 'stub', 'neE', 'plain', 'plain', 'plain', 'west', 'plain', 'plain', 'plain', 'west', 'plain', 'plain', 'plain', 'west'];
  // raised pavilion parapets: [face, s0, s1]
  const raised: [number, number, number][] = [[0, 0, 8.2], [17, 0, 3.4], [0, 42.2, 52.8], [1, 0, 7.4], [2, 0, 2], [5, 6.8, 13.6], [6, 0, 10.3]];

  faces.forEach((f, i) => {
    const st = style[i], holes: Hole[] = [];
    const after: (() => void)[] = [];
    const win = (s: number, w: number, y0: number, y1: number, arch?: 'round') => {
      const h: Hole = { s0: s - w / 2, s1: s + w / 2, y0, y1, arch }; holes.push(h);
      after.push(() => dress(b, f, h, { glass: arch ? archGlass : brownGlass, frame: m.frameW, frameW: 0.07, surround: cream, sw: 0.16, sp: 0.05, sill: cream, rec: 0.14 }));
    };
    if (st === 'south') {
      for (let c = 2.4; c < f.len - 2; c += 4.4) for (const o of [-0.72, 0.72]) win(c + o, 0.95, 1.15, 3.0, 'round');
    } else if (st === 'pavE') {
      for (const s of [1.3, 3.7, 6.1]) win(s, 1.5, 1.0, 3.2);
      after.push(() => azul(f, 0.35, f.len - 0.35, 3.55, 4.4, 7));
    } else if (st === 'entr') {
      for (const s of [1.6, 8.4, 10.3, 13.45, 15.55, 17.65]) win(s, 1.15, 1.05, 3.1);
      const dh: Hole = { s0: 4.45, s1: 5.95, y0: 0, y1: 3.5, arch: 'round' }; holes.push(dh);
      after.push(() => {
        dress(b, f, dh, { glass: fan, frame: m.frameW, surround: cream, sw: 0.22, sp: 0.06, rec: 0.16, keystone: true });
        fbox(b, cream, f, 4.45, 5.95, 2.5, 2.66, -0.16, -0.02);
        fplane(b, doorM, f, 5.2, 1.25, 1.5, 2.5, -0.13);
        const cap = texMat(lettering([{ t: 'CAPITANIA', size: 40, weight: '700', spacing: 4 }], 320, 56, '#2a2018'), 0.5, true); keep(b, cap);
        fplane(b, cap, f, 5.2, 2.58, 1.25, 0.2, 0.0);
        for (const s of [3.9, 6.6]) { // pilasters rising through the parapet, globes on top
          fbox(b, cream, f, s - 0.3, s + 0.3, 0, 6.0, -0.05, 0.16);
          fbox(b, cream, f, s - 0.38, s + 0.38, 5.9, 6.1, -0.05, 0.24);
          const p = f.w(s, 6.42, 0.06); b.add(cream, new THREE.SphereGeometry(0.3, 14, 10), trs(p.x, p.y, p.z));
        }
        for (const s of [1.6, 8.4]) fplane(b, medal, f, s, 3.95, 0.82, 0.82, 0.05);
        azul(f, 12.65, 18.45, 3.45, 4.35, 11);
      });
    } else if (st === 'neE') {
      for (const s of [1.5, 3.9, 6.3, 9.3, 11.9]) win(s, 1.2, 1.05, 3.1);
      after.push(() => { azul(f, 0.5, 7.3, 3.45, 4.35, 13); azul(f, 8.3, 12.9, 3.45, 4.35, 17); });
    } else if (st === 'west') {
      if (f.len > 10) {
        const n = Math.floor(f.len / 3.6);
        for (let k = 0; k < n; k++) { const s = (f.len * (k + 0.5)) / n; if (Math.abs(s - f.len / 2) < 1) continue; win(s, 1.05, 1.2, 3.0); }
        const dh: Hole = { s0: f.len / 2 - 0.65, s1: f.len / 2 + 0.65, y0: 0, y1: 2.6 }; holes.push(dh);
        after.push(() => dress(b, f, dh, { door: doorM, frame: m.frameW, surround: cream, sw: 0.2, sp: 0.05, rec: 0.14 }));
      } else if (f.len > 2.5) win(f.len / 2, 1.0, 1.2, 3.0);
    }
    // the corner pavilions are a paler, yellower cream than the peach ranges (Vitor Oliveira's photo)
    const pav = raised.filter(([fi]) => fi === i).map(([, a, c]) => [a, Math.min(c, f.len)] as [number, number]).sort((x, y) => x[0] - y[0]);
    const cuts: [number, number, THREE.Material][] = [];
    let c0 = 0;
    for (const [a, c] of pav) { if (a > c0) cuts.push([c0, a, peach]); cuts.push([a, c, pavWall]); c0 = c; }
    if (c0 < f.len) cuts.push([c0, f.len, peach]);
    for (const [a, c, mt] of cuts) slab(b, mt, f, a, c, BOT, CT, -T, 0, holes.filter((h) => (h.s0 + h.s1) / 2 > a && (h.s0 + h.s1) / 2 < c));
    for (const a of after) a();
    // plinth, cornice, corner pilasters
    fbox(b, base, f, -0.02, f.len + 0.02, BOT, 0.7, -0.05, 0.08);
    cornice(b, cream, f, 0, f.len, 4.45, [[0.15, 0.06], [0.12, 0.16], [0.18, 0.3]], false);
    if (f.len > 3) for (const s of [0.3, f.len - 0.3]) fbox(b, cream, f, s - 0.3, s + 0.3, 0.7, 4.45, -0.05, 0.06);
    // parapet: solid band, posts, lattice panels, coping (raised over the pavilions)
    const rs = raised.filter(([fi]) => fi === i).map(([, a, c]) => [a, c] as [number, number]);
    const segs: [number, number, boolean][] = [];
    let s = 0;
    for (const [a, c] of rs.sort((x, y) => x[0] - y[0])) { if (a > s) segs.push([s, a, false]); segs.push([a, Math.min(c, f.len), true]); s = Math.min(c, f.len); }
    if (s < f.len) segs.push([s, f.len, false]);
    for (const [a, c, up] of segs) {
      const y0 = CT + 0.15, top = up ? 6.15 : 5.5, band0 = up ? 5.55 : y0;
      fbox(b, cream, f, a, c, CT - 0.05, band0 + 0.1, -0.3, 0.05);
      const n = Math.max(1, Math.round((c - a) / 2.3));
      for (let k = 0; k <= n; k++) { const ps = a + ((c - a) * k) / n; fbox(b, cream, f, ps - 0.18, ps + 0.18, band0, top, -0.3, 0.06); }
      for (let k = 0; k < n; k++) { const s0 = a + ((c - a) * k) / n + 0.18, s1 = a + ((c - a) * (k + 1)) / n - 0.18; if (s1 - s0 > 0.2) { const gm = new THREE.PlaneGeometry(s1 - s0, top - band0 - 0.1); const uv = gm.attributes.uv as THREE.BufferAttribute; for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) * (s1 - s0) / 1.6); b.add(lat, gm, f.M((s0 + s1) / 2, band0 + 0.05 + (top - band0 - 0.1) / 2, -0.12)); } }
      fbox(b, cream, f, a - 0.04, c + 0.04, top, top + 0.12, -0.34, 0.1);
      if (up) for (const ps of [a, c]) { const p = f.pt(ps, -0.12); pinnacle(b, cream, p.x, gy + top + 0.12, p.y, f.rot, 0.46, 0.4, 0.95); }
    }
  });

  // ---- hipped ranges behind the parapets (eaves inside the parapet), flat roof over the entrance range ----
  const rect = (u0: number, u1: number, v0: number, v1: number) => [L(u0, v0), L(u1, v0), L(u1, v1), L(u0, v1)];
  for (const [u0, u1, v0, v1] of [[0.5, 42, -16, -0.5], [42.4, 52.4, -7.1, -0.4], [0.5, 42, -31, -21], [0.5, 42, -39.6, -35], [0.5, 12, -39.6, -0.5], [33, 42, -39.6, -0.5], [42.3, 52, -39.7, -26.7]] as number[][]) {
    rectHip(b, m, tile, rect(u0, u1, v0, v1), gy + CT + 0.05, gy + 7.7, 0.05, false);
  }
  b.add(lit(plasterMat('#d8d2c8')), prismOf([L(42.4, -7.6), L(50.6, -7.6), L(50.6, -26.2), L(42.4, -26.2)], gy + CT - 0.1, gy + CT + 0.05));

  // ---- forecourt: stone-based iron railing with gate posts, the flagpole ----
  {
    const f = new Face(L(52.6, -7.4), L(52.6, -26.4), gy);
    for (const [a, c] of [[0, 11.0], [13.2, 19]]) {
      fbox(b, base, f, a, c, BOT, 0.45, -0.15, 0.15);
      const gm = new THREE.PlaneGeometry(c - a - 0.3, 1.1); const uv = gm.attributes.uv as THREE.BufferAttribute; for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) * (c - a) / 1.4);
      b.add(fence, gm, f.M((a + c) / 2, 1.0, 0));
    }
    for (const s of [0, 11.0, 13.2, 19]) {
      const big = s === 11 || s === 13.2;
      fbox(b, cream, f, s - 0.25, s + 0.25, BOT, big ? 1.9 : 1.6, -0.25, 0.25);
      fbox(b, cream, f, s - 0.3, s + 0.3, big ? 1.9 : 1.6, (big ? 1.9 : 1.6) + 0.1, -0.3, 0.3);
      const p = f.w(s, (big ? 2.0 : 1.7) + 0.2, 0); b.add(cream, new THREE.SphereGeometry(0.2, 12, 8), trs(p.x, p.y, p.z));
    }
    // gate leaves (iron, open inward)
    for (const [s, sg] of [[11.25, 1], [12.95, -1]] as [number, number][]) b.add(fence, new THREE.PlaneGeometry(0.95, 1.5), f.M(s + sg * 0.1, 0.85, -0.45).multiply(new THREE.Matrix4().makeRotationY(sg * 1.1)));
    const fp = f.pt(2.6, -0.9), fy = terrain.heightAt(fp.x, fp.y);
    b.add(m.frameW, new THREE.CylinderGeometry(0.04, 0.07, 9.5, 8), trs(fp.x, fy + 4.75, fp.y));
    const flag = texMat(canvasTex(192, 128, (g) => {
      g.fillStyle = '#046a38'; g.fillRect(0, 0, 77, 128); g.fillStyle = '#da291c'; g.fillRect(77, 0, 115, 128);
      g.strokeStyle = '#ffe900'; g.lineWidth = 6; g.beginPath(); g.arc(77, 64, 30, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#ffffff'; g.fillRect(64, 46, 26, 34); g.fillStyle = '#da291c'; g.fillRect(67, 49, 20, 28);
    }), 0.8); flag.side = THREE.DoubleSide; keep(b, flag);
    b.add(flag, new THREE.PlaneGeometry(1.5, 1.0), new THREE.Matrix4().makeRotationY(f.rot + 0.4).setPosition(fp.x + 0.78 * Math.cos(f.rot + 0.4), fy + 8.9, fp.y - 0.78 * Math.sin(f.rot + 0.4)));
  }

  // ---- the radio mast (triangular lattice, ~30 m) and a whip pole ----
  {
    const c = L(36, -18), y0 = gy + CT, H = 26;
    const leg = (k: number, y: number) => { const r = 0.75 - 0.5 * (y / H), a = (k * Math.PI * 2) / 3 + 0.3; return V3(c.x + Math.cos(a) * r, y0 + y, c.y + Math.sin(a) * r); };
    for (let k = 0; k < 3; k++) b.add(m.steel, beam(leg(k, 0), leg(k, H), 0.07));
    for (let y = 0; y < H; y += 1.3) for (let k = 0; k < 3; k++) {
      b.add(m.steel, beam(leg(k, y), leg((k + 1) % 3, y), 0.035));
      b.add(m.steel, beam(leg(k, y), leg((k + 1) % 3, y + 1.3), 0.03));
    }
    b.add(m.steel, beam(V3(c.x, y0 + H, c.y), V3(c.x, y0 + H + 4.5, c.y), 0.05));
    for (const y of [H - 2, H - 6]) b.add(m.steel, new THREE.BoxGeometry(0.25, 1.4, 0.12), trs(c.x + 0.5, y0 + y, c.y, 0.4));
    const w = L(44, -11); b.add(m.steel, new THREE.CylinderGeometry(0.03, 0.07, 16, 6), trs(w.x, y0 + 8, w.y));
  }
  collidePoly(phys, poly, gy + BOT, gy + 5.6);
  return b.build('capitania');
}
/** A dormer standing on a roof slope above wall face f: white front with a framed sash window, cheeks, a small
 *  hipped tile cap whose ridge runs back into the roof. dF = front plane (negative = behind the wall line). */
function dormer(b: Batch, m: Mats, f: Face, o: { s: number; w: number; dF: number; dB: number; y0: number; y1: number; cap: number;
  win: [number, number, number, number]; glass: THREE.Material; frame?: THREE.Material; body?: THREE.Material; tile?: THREE.Material; surround?: THREE.Material }) {
  const body = o.body ?? m.white;
  const df = new Face(f.pt(o.s - o.w / 2, o.dF), f.pt(o.s + o.w / 2, o.dF), f.y0);
  const [ww, wy0, wh] = [o.win[0], o.win[1], o.win[2]];
  const h: Hole = { s0: o.w / 2 - ww / 2, s1: o.w / 2 + ww / 2, y0: wy0, y1: wy0 + wh };
  slab(b, body, df, 0, o.w, o.y0, o.y1, -0.18, 0, [h]);
  dress(b, df, h, { glass: o.glass, frame: o.frame ?? m.frameW, frameW: 0.08, surround: o.surround, sw: 0.1, sp: 0.03, sill: o.surround ?? body, rec: 0.1 });
  fbox(b, body, f, o.s - o.w / 2, o.s + o.w / 2, o.y0, o.y1, o.dB, o.dF - 0.17);
  fbox(b, m.dark, f, o.s - o.w / 2 + 0.15, o.s + o.w / 2 - 0.15, o.y0, o.y1 - 0.1, o.dF - 0.4, o.dF - 0.16);
  const c = [f.pt(o.s - o.w / 2 - 0.12, o.dF + 0.18), f.pt(o.s + o.w / 2 + 0.12, o.dF + 0.18), f.pt(o.s + o.w / 2 + 0.12, o.dB), f.pt(o.s - o.w / 2 - 0.12, o.dB)];
  fbox(b, body, f, o.s - o.w / 2 - 0.1, o.s + o.w / 2 + 0.1, o.y1 - 0.12, o.y1 + 0.01, o.dB, o.dF + 0.14);
  ringRoof(b, m, o.tile ?? m.tile, c, [[0, f.y0 + o.y1]], f.y0 + o.y1 + o.cap, true, true);
}

// ================================================================== Arquivo Histórico Municipal
// Plan: OSM 285240712 is the house AND its walled yard (25.7 x 23.5 m). The house (2023 ortho: the hipped tile roof)
// is the north 13.6 m of the street front, 13.4 m deep; the rest is the yard behind a 3 m white wall (that wall is the
// LiDAR's 3.0 m "eave") with a low flat-roofed archive store inside. The house is 2 storeys + mansard: cornice at
// 8.2 m (Commons frontal photo scaled by the 3.2 m portal), mansard break 11.0 m, ridge 12.9 m (LiDAR).
function buildArquivo(terrain: Terrain, phys: Physics): THREE.Group {
  const m = mats(), b = new Batch();
  const F = frame([145, 164.3], [6.4, 24.9]);             // s along the avenue (south), w into the block (west)
  const L = (s: number, w: number) => F.W(s, w);
  const gy = terrain.heightAt(...(L(6.8, -3).toArray() as [number, number]));
  const wall = m.white, stone = m.lioz, rust = m.liozB, tile = m.tile;
  const doorM = texMat(doorTex('#6d1e18', 2), 0.5), doorBig = texMat(doorTex('#6d1e18', 2, true), 0.5);
  const french = texMat(paneTex(2, 4, '#f3f1ea', '#27323a'), 0.2), dorm = texMat(paneTex(3, 4, '#f3f1ea', '#27323a'), 0.2);
  const groundWin = texMat(paneTex(2, 3, '#f3f1ea', '#27323a'), 0.2);
  keep(b, tile, doorM, doorBig, french, dorm, groundWin, m.rail, m.scallop);
  b.setUV(wall, 2.4); b.setUV(rust, 1.2);
  const BOT = -1.2, T = 0.35, CORN = 7.85, EAVE = 8.25;
  const HS = 13.6, HW = 13.4;
  const hp = [L(0, 0), L(HS, 0), L(HS, HW), L(0, HW)];
  b.add(wall, prismOf(inset(hp, T), gy + BOT, gy + EAVE));
  const fF = new Face(L(HS, 0), L(0, 0), gy);             // front (east): s' from the south corner
  const fS = new Face(L(HS, HW), L(HS, 0), gy);           // south side: from the west end
  const fB = new Face(L(0, HW), L(HS, HW), gy);           // back (west)
  const fN = new Face(L(0, 0), L(0, HW), gy);             // north party wall
  const bays = [2.9, 6.8, 10.7];

  const upper = (f: Face, s: number, bal: number) => {
    const h: Hole = { s0: s - 0.6, s1: s + 0.6, y0: 4.55, y1: 7.0 };
    return { h, go: () => {
      dress(b, f, h, { glass: french, frame: m.frameW, frameW: 0.08, surround: stone, sw: 0.2, sp: 0.05, rec: 0.15 });
      fbox(b, m.green, f, s - 0.52, s + 0.52, 6.35, 6.92, -0.13, -0.09);                      // the green transom
      const cap = holePath({ s0: s - 0.85, s1: s + 0.85, y0: 7.2, y1: 7.2, arch: 'seg', rise: 0.28 }, new THREE.Shape());
      faceShape(b, stone, f, cap, -0.02, 0.1);
      fbox(b, stone, f, s - 0.92, s + 0.92, 7.16, 7.24, -0.02, 0.13);
      if (bal > 0) balcony(b, m, f, s, bal, 4.55, 0.42, 1.0);
    } };
  };
  // ---- front: three red doors (the middle one a big segmental portal), three French windows on balconies ----
  {
    const holes: Hole[] = [], go: (() => void)[] = [];
    for (const s of bays) { const u = upper(fF, s, 1.55); holes.push(u.h); go.push(u.go); }
    const dS: Hole[] = [{ s0: 2.9 - 0.62, s1: 2.9 + 0.62, y0: 0.05, y1: 2.75 }, { s0: 10.7 - 0.62, s1: 10.7 + 0.62, y0: 0.05, y1: 2.75 }];
    const dC: Hole = { s0: 6.8 - 1.0, s1: 6.8 + 1.0, y0: 0.05, y1: 2.85, arch: 'seg', rise: 0.38 };
    slab(b, wall, fF, 0, HS, BOT, EAVE, -T, 0, [...holes, ...dS, dC]);
    go.forEach((g) => g());
    for (const h of dS) dress(b, fF, h, { door: doorM, frame: m.redFrame, surround: stone, sw: 0.22, sp: 0.05, rec: 0.14 });
    dress(b, fF, dC, { door: doorBig, frame: m.redFrame, surround: stone, sw: 0.26, sp: 0.06, rec: 0.16, keystone: true });
  }
  // ---- south side: three bays, balconies above, small grilled windows below (behind the yard wall) ----
  {
    const holes: Hole[] = [], go: (() => void)[] = [];
    [2.9, 6.7, 10.5].forEach((s, i) => { const u = upper(fS, s, i === 0 ? 1.4 : 1.55); holes.push(u.h); go.push(u.go); holes.push({ s0: s - 0.5, s1: s + 0.5, y0: 1.0, y1: 2.6 }); });
    slab(b, wall, fS, 0, HW, BOT, EAVE, -T, 0, holes);
    go.forEach((g) => g());
    for (const h of holes.filter((x) => x.y0 === 1.0)) dress(b, fS, h, { glass: groundWin, frame: m.frameW, surround: stone, sw: 0.18, sp: 0.04, sill: stone, rec: 0.14 });
  }
  // ---- back and north ----
  {
    const holes: Hole[] = [];
    for (const s of [3.0, 6.8, 10.6]) { holes.push({ s0: s - 0.55, s1: s + 0.55, y0: 4.8, y1: 6.7 }, { s0: s - 0.5, s1: s + 0.5, y0: 1.0, y1: 2.6 }); }
    slab(b, wall, fB, 0, HS, BOT, EAVE, -T, 0, holes);
    for (const h of holes) dress(b, fB, h, { glass: groundWin, frame: m.frameW, surround: stone, sw: 0.18, sp: 0.04, sill: stone, rec: 0.14 });
    slab(b, wall, fN, 0, HW, BOT, EAVE, -T, 0);
  }
  // plinth, rusticated corner pilasters, string course, cornice
  for (const f of [fF, fS, fB, fN]) {
    fbox(b, stone, f, -0.05, f.len + 0.05, BOT, 0.45, -0.05, 0.08);
    cornice(b, wall, f, 0, f.len, CORN, [[0.14, 0.06], [0.12, 0.16], [0.14, 0.3]]);
    fbox(b, stone, f, 0, f.len, 4.3, 4.42, -0.05, 0.04);
  }
  for (const [f, s] of [[fF, 0.4], [fS, HW - 0.4], [fF, HS - 0.32], [fS, 0.35], [fB, 0.35], [fB, HS - 0.35]] as [Face, number][]) {
    for (let y = 0.45, k = 0; y < CORN - 0.1; y += 0.5, k++) fbox(b, rust, f, s - (k % 2 ? 0.36 : 0.42), s + (k % 2 ? 0.36 : 0.42), y + 0.02, Math.min(y + 0.48, CORN), -0.05, 0.08);
  }
  // ---- mansard: steep lower slopes to 11.0 m, low hip to the 12.9 m ridge; two dormers per visible side ----
  {
    const poly = inset(hp, -0.42);
    const rings = ([[0, gy + EAVE], [1.25, gy + 11.25]] as [number, number][]).map(([t, y]) => inset(poly, t).map((p) => V3(p.x, y, p.y)));
    for (let i = 0; i < 4; i++) slope(b, tile, [rings[0][i], rings[0][(i + 1) % 4], rings[1][(i + 1) % 4], rings[1][i]]);
    for (let i = 0; i < 4; i++) { b.add(m.mortar, beam(rings[0][i], rings[1][i], 0.14, 0.1)); eaveTrim(b, m, rings[0][i], rings[0][(i + 1) % 4]); }
    const top = inset(poly, 1.25);
    b.add(m.dark, prismOf(top, gy + 11.2, gy + 11.36));
    ringRoof(b, m, tile, inset(top, -0.12), [[0, gy + 11.34]], gy + 12.9, true, true);
    for (const [f, s] of [[fF, 2.9], [fF, 10.7], [fS, 2.9], [fS, 10.5], [fB, 3.0], [fB, 10.6]] as [Face, number][]) {
      dormer(b, m, f, { s, w: 1.55, dF: 0.05, dB: -1.9, y0: EAVE - 0.2, y1: 10.95, cap: 0.8, win: [0.88, 9.0, 1.4, 0], glass: dorm });
    }
  }
  // ---- the yard: 3 m white wall with a stone coping and the big lettering, the archive store inside ----
  {
    const yardPts: THREE.Vector2[] = [L(HS, 0), V2(151.4, 189.2), V2(128.9, 195.1), V2(123.7, 175.9), V2(127.5, 174.9), V2(126.6, 171.7), V2(122.8, 172.7), V2(122.1, 170), V2(130.7, 167.9), L(0, HW)];
    const inside = V2(138, 182);
    const ws: Face[] = [];
    for (let i = 0; i < yardPts.length - 1; i++) {
      const f = new Face(yardPts[i], yardPts[i + 1], gy, inside); ws.push(f);
      fbox(b, wall, f, -0.15, f.len + 0.15, BOT, 3.0, -0.3, 0);
      fbox(b, stone, f, -0.2, f.len + 0.2, 3.0, 3.1, -0.34, 0.04);
      collidePoly(phys, [f.pt(0, -0.3), f.pt(f.len, -0.3), f.pt(f.len, 0), f.pt(0, 0)], gy + BOT, gy + 3.1);
    }
    const lines = [{ t: 'ARQUIVO', size: 150, weight: '500', spacing: 10 }, { t: 'HISTÓRICO', size: 150, weight: '500', spacing: 10 },
      { t: 'M U N I C I P A L', size: 64, weight: '500', spacing: 6 }, { t: 'ANTÓNIO ROSA MENDES', size: 64, weight: '700', spacing: 2 }];
    const txt = texMat(lettering(lines, 1024, 560, '#1e1d1b'), 0.8, true); keep(b, txt);
    const e = ws[0]; fplane(b, txt, e, e.len - 3.2, 1.75, 4.6, 2.5, 0.01);
    const s = ws[1]; fplane(b, txt, s, 3.6, 1.75, 4.6, 2.5, 0.01);
    // archive store: low flat-roofed block filling most of the yard (the 2023 ortho's beige roof)
    const st = [L(15.6, 1.6), L(25.0, 1.6), L(25.0, 19.0), L(15.6, 19.0)];
    b.add(wall, prismOf(st, gy + BOT, gy + 3.2));
    b.add(lit(plasterMat('#d9cdb3')), prismOf(inset(st, -0.1), gy + 3.2, gy + 3.35));
  }
  collidePoly(phys, hp, gy + BOT, gy + EAVE);
  return b.build('arquivo');
}

// ================================================================== Casa da Alfândega (Pombaline, riverfront)
// Plan: OSM 285870774 (10.6 m front on the river avenue, 25 m deep through the block; the 2 m sliver 285932703 cut
// into its front in OSM is part of the same flat facade in the photos, so it is built over). Heights: LiDAR eave 7.9
// / ridge 11.7. Facade after the baixoguadiana.com frontal photo (reference only), scaled by the 7.6 m cornice:
// rusticated corner pilasters, two red side doors, the segmental portal with its carved red doors, the stone panel
// and triangular pediment above it, the oval oculus over that, two French windows with red frames on iron balconies,
// one big dormer on the hipped end of the roof.
function buildCasaAlfandega(terrain: Terrain, phys: Physics): THREE.Group {
  const m = mats(), b = new Batch();
  const F = frame([98.6, -12.7], [-0.25, -0.968]);        // u north along the front, v negative = west (into the block)
  const L = (u: number, v: number) => F.W(u, v);
  const gy = terrain.heightAt(...(L(5.3, 3).toArray() as [number, number]));
  const wall = m.white, stone = m.lioz, rust = m.liozB, tile = m.tile;
  const red = '#8c2420';
  const doorM = texMat(doorTex(red, 2), 0.5), doorBig = texMat(doorTex(red, 3, true), 0.5);
  const french = texMat(paneTex(2, 4, '#f3f1ea', '#27323a'), 0.2), dorm = texMat(paneTex(4, 4, '#f3f1ea', '#27323a'), 0.2);
  const backWin = texMat(paneTex(2, 3, '#f3f1ea', '#27323a'), 0.2);
  keep(b, tile, doorM, doorBig, french, dorm, backWin, m.rail, m.scallop);
  b.setUV(wall, 2.4); b.setUV(rust, 1.2);
  const BOT = -1.2, T = 0.35, EAVE = 7.62;
  const LP: P[] = [[0, 0], [10.6, 0], [10.7, -7.7], [10.8, -25.3], [7, -25.2], [7.1, -22.4], [4.3, -22.3], [4.2, -25.2], [0.2, -25.1]];
  const poly = LP.map(([u, v]) => L(u, v));
  b.add(wall, prismOf(inset(poly, T), gy + BOT, gy + EAVE));
  const faces = poly.map((p, i) => new Face(p, poly[(i + 1) % poly.length], gy));
  const fF = faces[0];
  // ---- front ----
  {
    const sd: Hole[] = [2.25, 8.29].map((s) => ({ s0: s - 0.585, s1: s + 0.585, y0: 0.05, y1: 2.71 }));
    const pt: Hole = { s0: 5.3 - 1.22, s1: 5.3 + 1.22, y0: 0.05, y1: 3.74, arch: 'seg', rise: 0.43 };
    const up: Hole[] = [2.25, 8.29].map((s) => ({ s0: s - 0.6, s1: s + 0.6, y0: 3.72, y1: 6.71 }));
    slab(b, wall, fF, 0, fF.len, BOT, EAVE, -T, 0, [...sd, pt, ...up]);
    for (const h of sd) dress(b, fF, h, { door: doorM, frame: m.redFrame, surround: stone, sw: 0.24, sp: 0.05, rec: 0.12 });
    dress(b, fF, pt, { door: doorBig, frame: m.redFrame, frameW: 0.1, surround: stone, sw: 0.34, sp: 0.07, rec: 0.16 });
    for (const h of up) {
      dress(b, fF, h, { glass: french, frame: m.redFrame, frameW: 0.1, surround: stone, sw: 0.22, sp: 0.05, rec: 0.14 });
      fbox(b, m.redFrame, fF, h.s0 + 0.05, h.s1 - 0.05, 5.75, 5.83, -0.13, -0.08);   // transom bar
      balcony(b, m, fF, (h.s0 + h.s1) / 2, 1.95, 3.74, 0.4, 1.18);
    }
    // stone panel over the portal, the slot window in it, the triangular pediment with its cornice
    fbox(b, stone, fF, 3.72, 6.88, 4.1, 5.1, -0.02, 0.08);
    fbox(b, m.dark, fF, 5.15, 5.45, 4.95, 5.4, 0.08, 0.09);
    fbox(b, stone, fF, 5.08, 5.52, 4.88, 4.95, 0.0, 0.12);
    const tri = new THREE.Shape(); tri.moveTo(3.55, 5.08); tri.lineTo(7.05, 5.08); tri.lineTo(5.3, 6.02); tri.lineTo(3.55, 5.08);
    faceShape(b, stone, fF, tri, -0.02, 0.14);
    for (const sg of [-1, 1]) { // raking cornices
      const a = fF.w(5.3 + sg * 1.86, 5.03, 0.2), c = fF.w(5.3, 6.08, 0.2);
      b.add(stone, beam(a, c, 0.16, 0.14));
    }
    fbox(b, stone, fF, 3.45, 7.15, 5.02, 5.14, -0.02, 0.2);
    // oval oculus: stone ring, dark glass
    const ring = new THREE.Shape(); ring.absellipse(5.3, 6.71, 0.89, 0.57, 0, Math.PI * 2, false, 0);
    const holeE = new THREE.Path(); holeE.absellipse(5.3, 6.71, 0.68, 0.37, 0, Math.PI * 2, true, 0); ring.holes.push(holeE);
    faceShape(b, stone, fF, ring, -0.02, 0.09);
    const oc = new THREE.Shape(); oc.absellipse(5.3, 6.71, 0.69, 0.38, 0, Math.PI * 2, false, 0);
    b.add(m.glass, new THREE.ShapeGeometry(oc, 24), fF.M(0, 0, 0.0));
    // rusticated corner pilasters, plinth, cornice
    for (const s of [0.385, fF.len - 0.385]) for (let y = 0.35, k = 0; y < EAVE - 0.3; y += 0.46, k++) {
      fbox(b, rust, fF, s - (k % 2 ? 0.33 : 0.385), s + (k % 2 ? 0.33 : 0.385), y + 0.025, Math.min(y + 0.44, EAVE - 0.22), -0.05, 0.1);
    }
    fbox(b, stone, fF, -0.05, fF.len + 0.05, BOT, 0.35, -0.05, 0.1);
    cornice(b, wall, fF, 0, fF.len, EAVE - 0.26, [[0.1, 0.06], [0.08, 0.14], [0.08, 0.24]], false);
  }
  // ---- the back (west) faces: two storeys of plain stone-framed windows ----
  faces.forEach((f, i) => {
    if (i === 0) return;
    const back = i >= 3 && i <= 8 && f.len > 2.5 && Math.abs(f.dir.dot(fF.dir)) > 0.9;
    const holes: Hole[] = [];
    if (back) { const n = Math.max(1, Math.round(f.len / 2.8)); for (let k = 0; k < n; k++) { const s = (f.len * (k + 0.5)) / n; holes.push({ s0: s - 0.5, s1: s + 0.5, y0: 1.0, y1: 2.6 }, { s0: s - 0.55, s1: s + 0.55, y0: 4.3, y1: 6.3 }); } }
    slab(b, wall, f, 0, f.len, BOT, EAVE, -T, 0, holes);
    for (const h of holes) dress(b, f, h, { glass: backWin, frame: m.frameW, surround: stone, sw: 0.18, sp: 0.04, sill: stone, rec: 0.14 });
    if (back) { fbox(b, stone, f, -0.05, f.len + 0.05, BOT, 0.35, -0.05, 0.08); cornice(b, wall, f, 0, f.len, EAVE - 0.26, [[0.1, 0.06], [0.08, 0.14], [0.08, 0.24]], false); }
  });
  // ---- roof: hipped end to the river, the big dormer on it ----
  {
    const rp = inset([L(0, 0), L(10.75, 0), L(10.75, -25.2), L(0, -25.2)], -0.38);
    ringRoof(b, m, tile, rp, [[0, gy + EAVE]], gy + 11.7, true, true);
    dormer(b, m, fF, { s: 5.3, w: 2.32, dF: -0.55, dB: -3.6, y0: EAVE - 0.4, y1: 10.55, cap: 0.85, win: [1.19, 8.45, 1.84, 0], glass: dorm, frame: m.redFrame });
  }
  collidePoly(phys, poly, gy + BOT, gy + EAVE);
  return b.build('casa-alfandega');
}
// ================================================================== Casa da Família Folque (Raul Lino, 1926)
// Plan: OSM 286087797 (23.6 x 21.2 m, on the corner of the Av. da República and the Rua de Ayamonte, with a 3 m
// recess in the south front). The OSM chamfer at the SE corner is squared off: both Commons photos show a sharp
// corner with a wide ochre pilaster (the chamfer is the portico's steps). Heights: LiDAR 12.9 m (attic eaves) and
// 14.6 m (top); the storeys scaled from Helguss' 2025 photo by that: rusticated base 1.3 m, first-floor band 6.2-6.6,
// main cornice 10.2-10.9, the tiled attic up to ~13.4 with its dormers, the scrolled gables to 14.3.
function buildFolque(terrain: Terrain, phys: Physics): THREE.Group {
  const m = mats(), b = new Batch();
  const F = frame([37, -233], [0.965, -0.263]);           // u east, v south (the building lies at v < 0.5, u < 0.9)
  const L = (u: number, v: number) => F.W(u, v);
  const gy = terrain.heightAt(...(L(3, 3).toArray() as [number, number]));
  const ochre = lit(plasterMat('#d39f4b')), cream = lit(plasterMat('#efe7d4')), surr = lit(stoneMat('#ece3cf'));
  const base = lit(stoneMat('#c9c2b3', true)), tile = roofMat('#bd8448');
  const wood = paintMat('#5a3826', 0.6, 0.05);
  const latG = texMat(paneTex(2, 1, '#e6e0d0', '#283036', true), 0.25);
  const doorM = texMat(doorTex('#5e3a24', 2), 0.55);
  const plants = new THREE.MeshStandardMaterial({ color: '#4c6b33', roughness: 1 });
  keep(b, tile, latG, doorM, m.rail, m.scallop);
  b.setUV(cream, 2.4); b.setUV(ochre, 2.4); b.setUV(base, 1.2);
  const BOT = -1.2, T = 0.35, BASE = 1.3, BAND0 = 6.2, BAND1 = 6.6, CORN0 = 10.2, CORN1 = 10.9;
  // building outline (local), ring ordered so faces run left -> right seen from outside
  const LP: P[] = [[0.9, -20.7], [-22.7, -20.8], [-22.5, 0.5], [-13.1, 0.5], [-13.1, -2.9], [-10.2, -2.9], [-10.2, 0.5], [0.9, 0.5]];
  const poly = LP.map(([u, v]) => L(u, v));
  // core, with the two-storey loggia recessed 2 m into the east front (east-face s 6.3..13.1 -> v -5.8..-12.6)
  const CP: P[] = [[0.9, -20.7], [-22.7, -20.8], [-22.5, 0.5], [-13.1, 0.5], [-13.1, -2.9], [-10.2, -2.9], [-10.2, 0.5], [0.9, 0.5], [0.9, -5.8], [-1.1, -5.8], [-1.1, -12.6], [0.9, -12.6]];
  b.add(cream, prismOf(inset(CP.map(([u, v]) => L(u, v)), T), gy + BOT, gy + CORN0));
  const faces = poly.map((p, i) => new Face(p, poly[(i + 1) % poly.length], gy));
  const [fN, fW, fS2, , fNB, , fS1, fE] = faces;

  // ---- shared bits ----
  const pil = (f: Face, s0: number, s1: number) => fbox(b, ochre, f, s0, s1, BASE, CORN0, -0.05, 0.12);
  const flowerBox = (f: Face, s: number, y: number, w = 1.45) => {
    fplane(b, m.rail, f, s, y - 0.18, w, 0.36, 0.34);
    for (const sg of [-1, 1]) { const g = new THREE.PlaneGeometry(0.3, 0.36); g.rotateY(Math.PI / 2); b.add(m.rail, g, f.M(s + sg * w / 2, y - 0.18, 0.19)); }
    fbox(b, plants, f, s - w / 2 + 0.08, s + w / 2 - 0.08, y - 0.3, y + 0.12, 0.08, 0.3);
    fbox(b, surr, f, s - w / 2 - 0.05, s + w / 2 + 0.05, y - 0.1, y, -0.05, 0.36);
  };
  const latWin = (f: Face, h: Hole, box = true) => {
    dress(b, f, h, { glass: latG, frame: wood, frameW: 0.08, surround: surr, sw: 0.18, sp: 0.07, rec: 0.16, keystone: !!h.arch });
    if (box) flowerBox(f, (h.s0 + h.s1) / 2, h.y0, h.s1 - h.s0 + 0.35);
    else fbox(b, surr, f, h.s0 - 0.25, h.s1 + 0.25, h.y0 - 0.12, h.y0, -0.05, 0.14);
  };
  const gWin = (s: number, w = 1.2): Hole => ({ s0: s - w / 2, s1: s + w / 2, y0: 2.1, y1: 4.0, arch: 'seg', rise: 0.3 });
  const uWin = (s: number, w = 1.2): Hole => ({ s0: s - w / 2, s1: s + w / 2, y0: 7.2, y1: 9.0, arch: 'round' });
  const bands = (f: Face, s0 = 0, s1 = f.len) => {
    fbox(b, base, f, s0 - 0.15, s1 + 0.15, BOT, BASE, -0.05, 0.16);                    // rusticated base
    fbox(b, ochre, f, s0, s1, BAND0, BAND1, -0.05, 0.16);                               // first-floor band
    fbox(b, ochre, f, s0, s1, 9.85, CORN0, -0.05, 0.12);                                // frieze
    cornice(b, ochre, f, s0, s1, CORN0, [[0.18, 0.2], [0.2, 0.42], [0.32, 0.7]]);       // main cornice
  };

  // ---- east front: corner bay, the loggia, the gable bay ----
  {
    const f = fE, holes: Hole[] = [uWin(3.25)];
    const door: Hole = { s0: 2.6, s1: 3.9, y0: BASE, y1: 3.9, arch: 'seg', rise: 0.25 };
    const bB: Hole[] = [gWin(15.9, 0.95), gWin(18.3, 0.95), uWin(15.9, 0.95), uWin(18.3, 0.95)];
    slab(b, cream, f, 0, 6.3, BOT, CORN0, -T, 0, [...holes, door]);
    dress(b, f, door, { door: doorM, frame: wood, surround: surr, sw: 0.22, sp: 0.06, rec: 0.15, keystone: true });
    slab(b, cream, f, 13.1, f.len, BOT, CORN0, -T, 0, bB);
    for (const h of [...holes, ...bB]) latWin(f, h, true);
    for (const [a, c] of [[0, 1.1], [5.4, 6.3], [13.1, 14.0], [20.2, f.len]]) pil(f, a, c);
    // the portico in front of the corner bay's door (Vitor Oliveira's photo: it stands on this front, left of the
    // loggia): two columns, entablature, a little hipped tile roof with urn finials; steps up to the base
    {
      const P0 = 1.2, P1 = 5.3, D = 2.0;
      for (const sx of [P0 + 0.45, P1 - 0.45]) {
        const p = f.pt(sx, D - 0.3);
        b.add(surr, new THREE.CylinderGeometry(0.19, 0.22, 2.8, 14), trs(p.x, gy + BASE + 0.18 + 1.4, p.y));
        b.add(surr, new THREE.BoxGeometry(0.55, 0.18, 0.55), trs(p.x, gy + BASE + 0.09, p.y, f.rot));
        b.add(surr, new THREE.CylinderGeometry(0.32, 0.22, 0.25, 14), trs(p.x, gy + BASE + 3.1, p.y));
      }
      fbox(b, base, f, P0, P1, BOT, BASE, 0, D);
      fbox(b, surr, f, P0 - 0.05, P1 + 0.05, BASE + 3.2, BASE + 3.65, -0.05, D + 0.05);
      fbox(b, ochre, f, P0 - 0.15, P1 + 0.15, BASE + 3.65, BASE + 3.8, -0.05, D + 0.18);
      const rc = [f.pt(P0 - 0.35, -0.2), f.pt(P1 + 0.35, -0.2), f.pt(P1 + 0.35, D + 0.4), f.pt(P0 - 0.35, D + 0.4)];
      ringRoof(b, m, tile, rc, [[0, gy + BASE + 3.8], [0.4, gy + BASE + 4.05]], gy + BASE + 5.0, true, true);
      for (const sx of [P0 - 0.1, P1 + 0.1]) { const p = f.pt(sx, D + 0.15); b.add(surr, new THREE.SphereGeometry(0.17, 10, 8), trs(p.x, gy + BASE + 4.15, p.y, 0, 1, 1.5, 1)); }
      for (let k = 0; k < 5; k++) fbox(b, surr, f, P0 + 0.95 - k * 0.12, P1 - 0.95 + k * 0.12, BOT, BASE - k * 0.26, D, D + 0.32 + k * 0.32);
      for (const sg of [-1, 1]) { const g = new THREE.PlaneGeometry(D, 0.75); g.rotateY(Math.PI / 2); b.add(m.rail, g, f.M(sg < 0 ? P0 : P1, BASE + 0.4, D / 2)); }
      collidePoly(phys, [f.pt(P0, 0), f.pt(P1, 0), f.pt(P1, D + 1.8), f.pt(P0, D + 1.8)], gy + BOT, gy + BASE - 0.2);
    }
    // loggia: ground arcade of three round arches, upper colonnade with an iron railing, its back wall 2 m in
    const arc: Hole[] = [7.35, 9.7, 12.05].map((s) => ({ s0: s - 0.85, s1: s + 0.85, y0: BASE, y1: 3.7, arch: 'round' as const }));
    slab(b, cream, f, 6.3, 13.1, BASE - 0.05, BAND0, -T, 0, arc);
    for (const h of arc) dress(b, f, h, { surround: surr, sw: 0.16, sp: 0.05, keystone: true });
    fbox(b, base, f, 6.3, 13.1, BOT, BASE - 0.05, -2.0, 0.16);
    fbox(b, surr, f, 6.3, 13.1, BASE - 0.06, BASE, -2.0, 0.0);                          // loggia floor
    fbox(b, surr, f, 6.3, 13.1, BAND0 - 0.25, BAND0, -2.0, -T);                          // upper floor slab
    fbox(b, cream, f, 6.3, 13.1, 9.3, CORN0, -T, 0);                                     // upper entablature
    fbox(b, cream, f, 6.3, 13.1, 9.25, 9.32, -2.0, -T);                                  // upper ceiling
    for (const s of [8.55, 10.85]) {                                                     // the two free columns
      const p = f.pt(s, -0.15);
      b.add(surr, new THREE.CylinderGeometry(0.17, 0.2, 2.5, 14), trs(p.x, gy + BAND1 + 0.15 + 1.25, p.y));
      b.add(surr, new THREE.BoxGeometry(0.5, 0.15, 0.5), trs(p.x, gy + BAND1 + 0.07, p.y, f.rot));
      b.add(surr, new THREE.BoxGeometry(0.52, 0.22, 0.52), trs(p.x, gy + 9.19, p.y, f.rot));
      b.add(surr, new THREE.CylinderGeometry(0.28, 0.2, 0.16, 14), trs(p.x, gy + 9.0, p.y));
    }
    for (const [a, c] of [[6.3, 8.35], [8.75, 10.65], [11.05, 13.1]]) fplane(b, m.rail, f, (a + c) / 2, BAND1 + 0.5, c - a, 1.0, -0.12);
    fbox(b, ochre, f, 6.3, 13.1, BAND0, BAND1, -0.05, 0.16);
    const back = new Face(L(-1.1, -5.8), L(-1.1, -12.6), gy);
    const bh: Hole[] = [
      { s0: 0.9, s1: 1.9, y0: BASE + 0.6, y1: 3.4 }, { s0: 2.75, s1: 4.05, y0: BASE, y1: 4.0, arch: 'seg', rise: 0.3 }, { s0: 4.9, s1: 5.9, y0: BASE + 0.6, y1: 3.4 },
      { s0: 0.95, s1: 1.95, y0: BAND1, y1: 8.6, arch: 'round' }, { s0: 2.9, s1: 3.9, y0: BAND1, y1: 8.6, arch: 'round' }, { s0: 4.85, s1: 5.85, y0: BAND1, y1: 8.6, arch: 'round' },
    ];
    slab(b, cream, back, 0, back.len, BASE, 9.3, -0.2, 0, bh);
    for (const h of bh) dress(b, back, h, { glass: h.y0 === BASE ? undefined : latG, door: h.y0 === BASE ? doorM : undefined, frame: wood, surround: surr, sw: 0.14, sp: 0.04, rec: 0.12 });
    bands(f, 0, 6.3); bands(f, 13.1, f.len);
    fbox(b, base, f, 6.3, 13.1, BOT, BASE, -0.05, 0.16);
    fbox(b, ochre, f, 6.3, 13.1, 9.85, CORN0, -0.05, 0.12);
    cornice(b, ochre, f, 6.3, 13.1, CORN0, [[0.18, 0.2], [0.2, 0.42], [0.32, 0.7]], false);
  }
  // ---- south front (the short side in the reference photo): a window bay, a side door, the recess, the gable bay ----
  {
    const f = fS1, holes: Hole[] = [gWin(2.65), uWin(2.65), uWin(7.75)];
    const door: Hole = { s0: 7.1, s1: 8.4, y0: BASE, y1: 3.9, arch: 'seg', rise: 0.25 };
    slab(b, cream, f, 0, f.len, BOT, CORN0, -T, 0, [...holes, door]);
    for (const h of holes) latWin(f, h, true);
    dress(b, f, door, { door: doorM, frame: wood, surround: surr, sw: 0.22, sp: 0.06, rec: 0.15, keystone: true });
    for (const [a, c] of [[0, 0.8], [4.5, 5.4], [10.1, f.len]]) pil(f, a, c);
    bands(f);
  }
  {
    const f = fNB, tri: Hole[] = [0.6, 1.45, 2.3].map((s) => ({ s0: s - 0.32, s1: s + 0.32, y0: 7.2, y1: 9.0, arch: 'round' as const }));
    const g: Hole = gWin(1.45, 1.0);
    slab(b, cream, f, 0, f.len, BOT, CORN0, -T, 0, [...tri, g]);
    for (const h of tri) dress(b, f, h, { glass: latG, frame: wood, frameW: 0.06, surround: surr, sw: 0.1, sp: 0.05, rec: 0.14 });
    fbox(b, surr, f, 0.2, 2.7, 7.08, 7.2, -0.05, 0.3);
    flowerBox(f, 1.45, 7.2, 2.4); latWin(f, g, true);
    bands(f);
    for (const fs of [faces[3], faces[5]]) { slab(b, cream, fs, 0, fs.len, BOT, CORN0, -T, 0); bands(fs); }
  }
  {
    const f = fS2, holes: Hole[] = [uWin(2.2, 0.7), uWin(3.4, 0.7), gWin(7.0), uWin(7.0)];
    const door: Hole = { s0: 2.25, s1: 3.35, y0: 0.02, y1: 2.3, arch: 'round' };
    slab(b, cream, f, 0, f.len, BOT, CORN0, -T, 0, [...holes, door]);
    for (const h of holes) latWin(f, h, (h.s1 - h.s0) > 1);
    for (const [a, c] of [[0, 1.0], [4.6, 5.4], [8.6, f.len]]) pil(f, a, c);
    bands(f);
    // the low arched door breaks through the base
    dress(b, f, door, { door: doorM, frame: wood, surround: surr, sw: 0.2, sp: 0.18, rec: 0.12, keystone: true });
  }
  // ---- west and north: plainer, same bands ----
  for (const f of [fW, fN]) {
    const holes: Hole[] = [];
    const n = Math.round(f.len / 4.2);
    for (let k = 0; k < n; k++) { const s = (f.len * (k + 0.5)) / n; holes.push(gWin(s, 1.0), uWin(s, 1.0)); }
    slab(b, cream, f, 0, f.len, BOT, CORN0, -T, 0, holes);
    for (const h of holes) latWin(f, h, false);
    pil(f, 0, 0.9); pil(f, f.len - 0.9, f.len);
    bands(f);
  }

  // ---- the attic: bell-cast tile roof (flared at the eaves), dormers, scrolled gables, chimneys ----
  {
    const ap = [L(0.9, -20.7), L(-22.7, -20.8), L(-22.5, 0.5), L(0.9, 0.5)];
    ringRoof(b, m, tile, ap, [[-0.72, gy + CORN1 - 0.02], [-0.2, gy + CORN1 + 0.35], [0.45, gy + 12.4], [1.0, gy + 13.6]], gy + 14.3, true, true);
    // the raised bell-cast pavilion roof over the corner bays (both photos): its inner slopes sink into the main roof
    const cp = [L(0.9, -4.9), L(-4.8, -4.9), L(-4.8, 0.5), L(0.9, 0.5)];
    ringRoof(b, m, tile, cp, [[-0.72, gy + CORN1 - 0.01], [-0.15, gy + CORN1 + 0.4], [0.45, gy + 12.8], [1.0, gy + 14.3]], gy + 15.0, true, false);
    { const t = L(-1.95, -2.2); b.add(surr, new THREE.SphereGeometry(0.16, 10, 8), trs(t.x, gy + 15.1, t.y)); }
    const dorm = (f: Face, s: number, w = 1.4) => dormer(b, m, f, { s, w, dF: 0.1, dB: -2.0, y0: CORN1 - 0.1, y1: 12.95, cap: 0.75, win: [0.75, 11.6, 0.95, 0], glass: latG, frame: wood, body: cream, tile, surround: surr });
    dorm(fE, 3.25); dorm(fS1, 7.75); dorm(fS1, 2.65, 1.2); dorm(fS2, 7.0, 1.2); dorm(fW, fW.len * 0.5); dorm(fN, fN.len * 0.3); dorm(fN, fN.len * 0.7);
    // the oculus dormer over the loggia: a wider dormer whose window is framed round in ochre
    dormer(b, m, fE, { s: 9.7, w: 2.0, dF: 0.1, dB: -2.8, y0: CORN1 - 0.1, y1: 13.25, cap: 0.85, win: [0.9, 11.65, 0.9, 0], glass: latG, frame: wood, body: cream, tile, surround: surr });
    { const df = new Face(fE.pt(8.7, 0.11), fE.pt(10.7, 0.11), gy); const r = rectShape(0.25, 1.75, 11.35, 12.85); const hh = new THREE.Path(); hh.absarc(1.0, 12.1, 0.42, 0, Math.PI * 2, true); r.holes.push(hh); faceShape(b, ochre, df, r, 0.0, 0.08);
      const cart = new THREE.Shape(); cart.absarc(1.0, 13.0, 0.35, 0, Math.PI, false); cart.lineTo(0.65, 12.85); faceShape(b, surr, df, cart, 0.0, 0.12); }
    // scrolled (baroque) gables over the east gable bay and the south-west bay, with pineapple finials
    const gable = (f: Face, s0: number, s1: number) => {
      const c = (s0 + s1) / 2, hw = (s1 - s0) / 2, y0 = CORN1 - 0.05;
      const sh = new THREE.Shape();
      sh.moveTo(c - hw, y0); sh.lineTo(c + hw, y0); sh.lineTo(c + hw, y0 + 0.55);
      sh.bezierCurveTo(c + hw - 0.1, y0 + 1.4, c + 0.55, y0 + 1.2, c + 0.6, y0 + 2.3);
      sh.lineTo(c + 0.75, y0 + 2.45); sh.absarc(c, y0 + 2.45, 0.75, 0, Math.PI, false); sh.lineTo(c - 0.6, y0 + 2.3);
      sh.bezierCurveTo(c - 0.55, y0 + 1.2, c - hw + 0.1, y0 + 1.4, c - hw, y0 + 0.55); sh.lineTo(c - hw, y0);
      const oc = new THREE.Path(); oc.absellipse(c, y0 + 1.75, 0.34, 0.42, 0, Math.PI * 2, true, 0); sh.holes.push(oc);
      faceShape(b, ochre, f, sh, -1.2, 0.05);
      const rim = new THREE.Shape(); rim.absellipse(c, y0 + 1.75, 0.52, 0.6, 0, Math.PI * 2, false, 0);
      const rh = new THREE.Path(); rh.absellipse(c, y0 + 1.75, 0.34, 0.42, 0, Math.PI * 2, true, 0); rim.holes.push(rh);
      faceShape(b, surr, f, rim, 0.0, 0.12);
      b.add(m.glass, new THREE.CircleGeometry(0.4, 18), f.M(c, y0 + 1.75, -0.6).multiply(new THREE.Matrix4().makeScale(0.86, 1.05, 1)));
      for (const sg of [-1, 1]) { const p = f.w(c + sg * (hw - 0.15), y0 + 0.62, 0.0); b.add(surr, new THREE.CylinderGeometry(0.16, 0.16, 0.5, 12), trs(p.x, p.y, p.z, f.rot, 1, 1, 1, Math.PI / 2)); }
      fbox(b, surr, f, c - 0.85, c + 0.85, y0 + 2.4, y0 + 2.5, -1.25, 0.12);
      // pineapple finial on a pedestal
      const top = f.w(c, y0 + 3.2, -0.55);
      b.add(surr, new THREE.BoxGeometry(0.45, 0.35, 0.45), trs(top.x, top.y + 0.17, top.z, f.rot));
      b.add(ochre, new THREE.SphereGeometry(0.26, 12, 10), trs(top.x, top.y + 0.62, top.z, 0, 1, 1.5, 1));
      b.add(plants, new THREE.ConeGeometry(0.16, 0.35, 8), trs(top.x, top.y + 1.12, top.z));
    };
    gable(fE, 14.2, 20.0); gable(fS2, 1.1, 4.5);
    for (const [u, v] of [[-6, -8], [-16, -14]]) { const p = L(u, v); b.add(cream, new THREE.BoxGeometry(0.7, 2.0, 0.5), trs(p.x, gy + 13.6, p.y, F.rot)); b.add(ochre, new THREE.BoxGeometry(0.85, 0.15, 0.65), trs(p.x, gy + 14.65, p.y, F.rot)); }
  }
  collidePoly(phys, poly, gy + BOT, gy + CORN0);
  return b.build('folque');
}
