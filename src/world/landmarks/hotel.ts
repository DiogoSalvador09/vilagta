// Grande Hotel Guadiana (1926, Art Nouveau), Av. da República, with the Santander branch in the ground floor of its
// rounded north-east corner. Drawn here instead of the generic extrusion of its OSM footprint (way 286064032 and the
// small pieces mapped along its front, all marked as landmarks in data.ts). Plan from the OSM footprint and the DGT
// ortho (27.6 m along the avenue, 22.8 m deep, four ranges round a light well, a lower back wing on Rua da
// Princesa); heights from Google's photogrammetry sections (main cornice ~14.3, gables 16.3-17.4, corner drum 16.8,
// back wing 12.3) and Vitor Oliveira's 2020 photo, which also gives the facade: three tall storeys of white plaster
// with stone string courses and pilaster strips, first-floor French windows with iron balconies, the carved
// entrance, the curved Art Nouveau gables and round-topped dormers, the entrance bay's frontispiece with its attic
// windows and "GRANDE HOTEL GUADIANA" carved under the arch, and the corner drum, a storey taller than the fronts:
// ashlar bank storey with its "Santander" letters, a balcony running round it on corbels, paired columns between
// the first-floor windows, an attic with grooved strips, its own cornice and a parapet with scrolls. The rooftop
// letters seen in older photos were gone by 2020.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { bindNight } from '../lighting';
import { Batch, lathe, paintMat, plasterMat, stoneMat, tileMat, trs } from './kit';
import { capTiles, facet, lit } from './church';

/** Local frame: origin = the OSM footprint's south-east corner on the avenue; +x north along the avenue, +z out to it. */
const F = { x: 80.7, z: -79.2, rot: 1.8448 };
const LX = 27.6;              // north facade (Rua Conselheiro Frederico Ramirez)
const BZ = -22.8;             // back facade (Rua da Princesa)
const R = 5.0;                // rounded corner
const XC = LX - R, ZC = -R;   // its centre
const G = 4.8;                // ground-floor top
const CB = 13.7, CORN = 14.4; // main cornice bottom / top
const DCB = 15.8, DCORN = 16.3; // the drum's own cornice
const PAR = 16.85;            // drum parapet top
const DF = 12;                // depth of the front range
const SW = 9;                 // width of the side ranges
const BACK = 12.3;            // lower back wing (Google: 12.1-13.1)
const BOT = -1.2;
const W1 = [5.65, 8.65], W2 = [10.1, 12.5], WA = [14.55, 15.55]; // window sill / head: first, second floor, attic

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** A stylised flame (the bank's emblem), centred at (cx, cy), height ~1.75 s. */
function flame(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, fill: string, cut: string) {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(cx, cy - s);
  g.bezierCurveTo(cx + 0.62 * s, cy - 0.3 * s, cx + 0.72 * s, cy + 0.42 * s, cx, cy + 0.75 * s);
  g.bezierCurveTo(cx - 0.72 * s, cy + 0.42 * s, cx - 0.62 * s, cy - 0.3 * s, cx, cy - s);
  g.fill();
  g.strokeStyle = cut; g.lineWidth = 0.13 * s; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - 0.34 * s, cy + 0.38 * s); g.quadraticCurveTo(cx + 0.42 * s, cy - 0.02 * s, cx + 0.02 * s, cy - 0.72 * s); g.stroke();
}

/** Casement window: white frames, transom, glazing bars, dark glass with a faint sky and net curtains. */
function drawWindow(g: CanvasRenderingContext2D, w: number, h: number, arch: boolean, art = false) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#6f8090'); gr.addColorStop(0.45, '#33414c'); gr.addColorStop(1, '#1b232a');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(236,231,220,0.16)'; g.fillRect(w * 0.08, h * 0.3, w * 0.36, h * 0.68); g.fillRect(w * 0.56, h * 0.3, w * 0.36, h * 0.68);
  g.fillStyle = '#f2f1ec'; g.strokeStyle = '#f2f1ec';
  const f = Math.round(w * 0.07), top = arch ? w / 2 : Math.round(h * 0.24);
  g.fillRect(0, 0, f, h); g.fillRect(w - f, 0, f, h); g.fillRect(0, h - f, w, f);
  if (!arch) g.fillRect(0, 0, w, f);
  g.fillRect(0, top - f / 2, w, f);                // transom
  g.fillRect(w / 2 - f / 2, top, f, h - top);       // meeting stiles
  for (let k = 1; k < 3; k++) { const y = top + ((h - top) * k) / 3; g.fillRect(f, y - 2, w - 2 * f, 4); }
  if (arch) { // fanlight: frame + radial bars
    g.lineWidth = f; g.beginPath(); g.arc(w / 2, top, w / 2 - f / 2, Math.PI, 0); g.stroke();
    g.lineWidth = 3; for (let k = 1; k < 4; k++) { const a = Math.PI + (k * Math.PI) / 4; g.beginPath(); g.moveTo(w / 2, top); g.lineTo(w / 2 + Math.cos(a) * w / 2, top + Math.sin(a) * w / 2); g.stroke(); }
  } else if (art) { // leaded diamonds in the transom light
    g.lineWidth = 2.5;
    for (let k = -4; k <= 8; k++) {
      g.beginPath(); g.moveTo(k * 16, f); g.lineTo(k * 16 + top, top); g.stroke();
      g.beginPath(); g.moveTo(k * 16 + top, f); g.lineTo(k * 16, top); g.stroke();
    }
    g.fillRect(w / 2 - f / 2, 0, f, top);
  } else {
    g.fillRect(w / 2 - 2, 0, 4, top);
  }
}

/** Round-topped pane with UVs over its bounding box (bottom centre at the origin, facing +z). */
function archPane(w: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0);
  const g = new THREE.ShapeGeometry(s, 14);
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + w / 2) / w; uv[i * 2 + 1] = p.getY(i) / h; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Stone band k wide round a round-topped opening (w x h), extruded d towards +z. */
function archBand(w: number, h: number, k: number, d: number): THREE.BufferGeometry {
  const o = new THREE.Shape(), r = w / 2;
  o.moveTo(-r - k, -0.06); o.lineTo(r + k, -0.06); o.lineTo(r + k, h - r);
  o.absarc(0, h - r, r + k, 0, Math.PI, false); o.lineTo(-r - k, -0.06);
  const hole = new THREE.Path();
  hole.moveTo(-r, 0); hole.lineTo(-r, h - r); hole.absarc(0, h - r, r, Math.PI, 0, true); hole.lineTo(r, 0); hole.lineTo(-r, 0);
  o.holes.push(hole);
  return new THREE.ExtrudeGeometry(o, { depth: d, bevelEnabled: false, curveSegments: 14 });
}

/** Curved Art Nouveau gable outline: upright sides, scrolled shoulders, an ogee rising to the apex. */
function gableShape(hw: number, H: number, sh = 0.75): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-hw, 0); s.lineTo(-hw, sh);
  s.quadraticCurveTo(-hw, sh + 0.45, -hw + 0.5, sh + 0.47);
  s.bezierCurveTo(-hw + 0.95, H - 0.55, -0.7, H - 0.12, 0, H);
  s.bezierCurveTo(0.7, H - 0.12, hw - 0.95, H - 0.55, hw - 0.5, sh + 0.47);
  s.quadraticCurveTo(hw, sh + 0.45, hw, sh);
  s.lineTo(hw, 0); s.lineTo(-hw, 0);
  return s;
}
/** The entrance bay's frontispiece: upright sides to `sh`, then a flattened round arch up to the apex. */
function archGableShape(hw: number, H: number, sh: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, sh);
  s.absellipse(0, sh, hw, H - sh, 0, Math.PI, false, 0);
  s.lineTo(-hw, 0);
  return s;
}
/** Round-topped dormer gable. */
function dormerShape(hw: number, hr: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, hr); s.absarc(0, hr, hw, 0, Math.PI, false); s.lineTo(-hw, 0);
  return s;
}

/** Signs that light up at night (the bank's letters). */
function signMat(map: THREE.Texture, gain = 1.4): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, emissive: '#ffffff', emissiveMap: map, roughness: 0.4, metalness: 0.1 });
  m.onBeforeCompile = (s) => {
    bindNight(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uNight * ${gain.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => 'vila-landmark-sign';
  return m;
}

export function buildHotel(terrain: Terrain, phys?: Physics): THREE.Group {
  const b = new Batch();
  const wall = lit(plasterMat('#f3f1ec'));
  const stone = lit(stoneMat('#e9ddc6'));
  const rust = lit(stoneMat('#e6d9bf', true));
  const roof = lit(tileMat('#b88261')); // roofs.json #aa846d through the generic tile mapping
  const iron = paintMat('#1c1d1f', 0.5, 0.6);
  const dark = new THREE.MeshStandardMaterial({ color: '#1e262c', roughness: 0.2, metalness: 0.5 });

  const winTex = canvasTex(128, 256, (g) => drawWindow(g, 128, 256, false));
  const archTex = canvasTex(128, 256, (g) => drawWindow(g, 128, 256, true));
  const artTex = canvasTex(128, 256, (g) => drawWindow(g, 128, 256, false, true));
  const win = lit(new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.25, metalness: 0.15 }));
  const archWin = lit(new THREE.MeshStandardMaterial({ map: archTex, roughness: 0.25, metalness: 0.15 }));
  const artWin = lit(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.25, metalness: 0.15 }));
  const doorTex = canvasTex(128, 256, (g) => {
    g.fillStyle = '#2a2420'; g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#18202a'; g.fillRect(12, 70, 46, 120); g.fillRect(70, 70, 46, 120);
    g.strokeStyle = '#151311'; g.lineWidth = 3;
    for (let x = 18; x < 128; x += 12) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x, 190); g.stroke(); }
    for (const y of [96, 128, 160]) { g.beginPath(); g.moveTo(12, y); g.lineTo(116, y); g.stroke(); g.beginPath(); g.arc(35, y, 7, 0, 7); g.arc(93, y, 7, 0, 7); g.stroke(); }
    g.fillStyle = '#3a312a'; g.fillRect(12, 200, 46, 46); g.fillRect(70, 200, 46, 46); g.fillRect(61, 64, 6, 192);
    g.strokeStyle = '#151311'; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 52, Math.PI, 0); g.stroke();
    g.lineWidth = 2; for (let k = 1; k < 6; k++) { const a = Math.PI + (k * Math.PI) / 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); g.stroke(); }
  });
  const doorM = lit(new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.55, metalness: 0.2 }));
  const railTex = canvasTex(128, 128, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    g.fillRect(0, 0, 128, 9); g.fillRect(0, 112, 128, 10); g.fillRect(0, 34, 128, 4);
    for (let x = 0; x < 128; x += 16) g.fillRect(x + 7, 0, 3, 122);
    g.lineWidth = 3;
    for (let x = 0; x < 128; x += 32) { // Art Nouveau whiplash curls between the bars
      g.beginPath(); g.arc(x + 16, 62, 9, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(x + 8, 38); g.bezierCurveTo(x + 2, 60, x + 30, 70, x + 24, 108); g.stroke();
    }
  }, true);
  const rail = new THREE.MeshStandardMaterial({ color: '#1c1d1f', alphaMap: railTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6 });
  const nameTex = canvasTex(512, 200, (g) => {
    g.clearRect(0, 0, 512, 200);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [txt, y, px] of [['GRANDE HOTEL', 62, 66], ['GUADIANA', 146, 80]] as [string, number, number][]) {
      g.font = `bold ${px}px Georgia, 'Times New Roman', serif`;
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText(txt, 258, y + 3);
      g.fillStyle = '#8f7f66'; g.fillText(txt, 256, y);
    }
  });
  const nameM = lit(new THREE.MeshStandardMaterial({ map: nameTex, alphaTest: 0.35, roughness: 0.8 }));
  const signTex = canvasTex(1024, 128, (g) => {
    g.clearRect(0, 0, 1024, 128);
    flame(g, 250, 66, 48, '#ec0000', 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-out'; // the flame's white cut, see-through like the real letters
    g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.moveTo(234, 84); g.quadraticCurveTo(270, 66, 251, 32); g.stroke();
    g.globalCompositeOperation = 'source-over';
    g.font = "600 82px 'Segoe UI', Arial, Helvetica, sans-serif"; g.textBaseline = 'middle'; g.fillStyle = '#ec0000';
    g.fillText('Santander', 318, 70);
  });
  const signM = signMat(signTex);
  const panelTex = canvasTex(256, 512, (g) => {
    g.fillStyle = '#e30613'; g.fillRect(0, 0, 256, 512);
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 2, 512);
    flame(g, 128, 300, 52, '#ffffff', '#e30613');
  });
  const panelM = lit(new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.35, metalness: 0.05 }));
  const atmTex = canvasTex(128, 256, (g) => {
    g.fillStyle = '#b9bec4'; g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#ec0000'; g.fillRect(0, 0, 128, 40);
    flame(g, 20, 21, 12, '#ffffff', '#ec0000');
    g.fillStyle = '#ffffff'; g.font = "600 19px 'Segoe UI', Arial, sans-serif"; g.textBaseline = 'middle'; g.fillText('Santander', 34, 21);
    g.fillStyle = '#2b3138'; g.fillRect(22, 70, 84, 62); g.fillStyle = '#4f7fa8'; g.fillRect(28, 76, 72, 50);
    g.fillStyle = '#8b9097'; g.fillRect(30, 146, 68, 34); g.fillRect(40, 196, 48, 8);
  });
  const atmM = lit(new THREE.MeshStandardMaterial({ map: atmTex, roughness: 0.4, metalness: 0.3 }));
  const tileTexA = canvasTex(128, 128, (g) => { // azulejo panel in the north end gable
    g.fillStyle = '#f2f3f6'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#2d5aa6'; g.fillStyle = '#2d5aa6'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const cx = 16 + i * 32, cy = 16 + j * 32;
      g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, 3, 0, Math.PI * 2); g.fill();
      for (const [dx, dy] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) { g.beginPath(); g.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2); g.stroke(); }
    }
    g.strokeStyle = '#1f3f7a'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
  });
  const tileM = lit(new THREE.MeshStandardMaterial({ map: tileTexA, roughness: 0.15, metalness: 0.05 }));
  for (const m of [win, archWin, artWin, doorM, rail, nameM, signM, panelM, atmM, tileM]) b.setUV(m, 1, true);
  b.setUV(wall, 3); b.setUV(rust, 2.4); b.setUV(roof, 2, true);

  // ---- placement helpers: a facade frame (point on the wall plane + outward angle); u along it, n out of it
  const face = (px: number, pz: number, rot: number) => trs(px, 0, pz, rot);
  const FA = face(0, 0, 0);            // avenue facade, u = x
  const FN = face(LX, 0, Math.PI / 2); // north facade, u = -z
  const FB = face(LX, BZ, Math.PI);    // back facade, u = LX - x
  const FS = face(0, BZ, -Math.PI / 2); // south party wall, u = z - BZ
  const corner = (phi: number, r = R) => face(XC + r * Math.sin(phi), ZC + r * Math.cos(phi), phi);
  const put = (mat: THREE.Material, geo: THREE.BufferGeometry, Fm: THREE.Matrix4, u: number, y: number, n: number, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) =>
    b.add(mat, geo, new THREE.Matrix4().multiplyMatrices(Fm, trs(u, y, n, ry, sx, sy, sz, rx, rz)));
  const blk = (mat: THREE.Material, Fm: THREE.Matrix4, w: number, h: number, d: number, u: number, y: number, n0 = 0) =>
    put(mat, new THREE.BoxGeometry(w, h, d), Fm, u, y + h / 2, n0 + d / 2);
  /** Annular sector round the corner centre (phi 0 = facing the avenue, pi/2 = facing the side street). */
  const sector = (r0: number, r1: number, y0: number, y1: number, a0 = 0, a1 = Math.PI / 2, n = 20) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push(new THREE.Vector2(XC + r1 * Math.sin(a), -(ZC + r1 * Math.cos(a)))); }
    if (r0 <= 0) pts.push(new THREE.Vector2(XC, -ZC));
    else for (let i = n; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / n; pts.push(new THREE.Vector2(XC + r0 * Math.sin(a), -(ZC + r0 * Math.cos(a)))); }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: y1 - y0, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
    return g;
  };
  const railPlane = (L: number) => {
    const g = new THREE.PlaneGeometry(L, 1.0), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L);
    return g;
  };

  const rectWindow = (Fm: THREE.Matrix4, u: number, y0: number, y1: number, w: number, o: { mat?: THREE.Material; key?: boolean; hood?: boolean } = {}) => {
    const h = y1 - y0, k = 0.18;
    put(o.mat ?? win, new THREE.PlaneGeometry(w, h), Fm, u, y0 + h / 2, 0.02);
    for (const s of [-1, 1]) blk(stone, Fm, k, h + 0.1, 0.12, u + s * (w / 2 + k / 2), y0 - 0.05);
    blk(stone, Fm, w + 2 * k + 0.2, 0.12, 0.2, u, y0 - 0.12);
    blk(stone, Fm, w + 2 * k, 0.22, 0.13, u, y1);
    if (o.key) blk(stone, Fm, 0.3, 0.4, 0.2, u, y1 - 0.12);
    if (o.hood) blk(stone, Fm, w + 2 * k + 0.36, 0.12, 0.26, u, y1 + 0.24);
  };
  const archWindow = (Fm: THREE.Matrix4, u: number, y0: number, y1: number, w: number, mat: THREE.Material = archWin) => {
    const h = y1 - y0;
    put(mat, archPane(w, h), Fm, u, y0, 0.02);
    put(stone, archBand(w, h, 0.18, 0.13), Fm, u, y0, 0);
    blk(stone, Fm, w + 0.56, 0.12, 0.2, u, y0 - 0.12);
    blk(stone, Fm, 0.3, 0.42, 0.2, u, y1 - 0.2);
  };
  const railing = (Fm: THREE.Matrix4, u0: number, u1: number, y: number, n: number) => {
    put(rail, railPlane(u1 - u0), Fm, (u0 + u1) / 2, y + 0.5, n);
    for (const u of [u0, u1]) put(rail, railPlane(n), Fm, u, y + 0.5, n / 2, Math.PI / 2);
    blk(iron, Fm, u1 - u0 + 0.04, 0.05, 0.07, (u0 + u1) / 2, y + 0.97, n - 0.035);
  };
  const balcony = (Fm: THREE.Matrix4, u0: number, u1: number, y: number, d = 0.7, corbels = true) => {
    const L = u1 - u0, uc = (u0 + u1) / 2;
    blk(stone, Fm, L, 0.16, d, uc, y - 0.16);
    blk(stone, Fm, L + 0.08, 0.07, d + 0.04, uc, y - 0.23);
    const nb = corbels ? Math.max(2, Math.round(L / 1.1)) : 0;
    for (let i = 0; i < nb; i++) { // corbels
      const u = u0 + 0.2 + ((L - 0.4) * i) / (nb - 1);
      blk(stone, Fm, 0.16, 0.32, d * 0.75, u, y - 0.55);
      blk(stone, Fm, 0.16, 0.14, d * 0.45, u, y - 0.69);
    }
    railing(Fm, u0 + 0.04, u1 - 0.04, y, d - 0.05);
  };
  const finial = (Fm: THREE.Matrix4, u: number, y: number, n: number, s = 1) =>
    put(stone, lathe([[0.17, 0], [0.19, 0.08], [0.09, 0.16], [0.08, 0.26], [0.15, 0.36], [0.17, 0.48], [0.12, 0.6], [0.05, 0.68], [0.02, 0.78], [0, 0.8]], 12), Fm, u, y, n, 0, s, s, s);
  const ball = (Fm: THREE.Matrix4, u: number, y: number, n: number, r = 0.15) => {
    put(stone, new THREE.CylinderGeometry(r * 0.55, r * 0.8, r * 0.9, 10), Fm, u, y + r * 0.45, n);
    put(stone, new THREE.SphereGeometry(r, 12, 8), Fm, u, y + r * 0.9 + r * 0.85, n);
  };
  /** Curved gable above the cornice: stone body, proud plaster panel, finial; returns the panel's front n. */
  const gable = (Fm: THREE.Matrix4, u: number, hw: number, H: number, sh = 0.75, shape: (hw: number, H: number, sh: number) => THREE.Shape = gableShape) => {
    put(stone, new THREE.ExtrudeGeometry(shape(hw, H, sh), { depth: 0.5, bevelEnabled: false, curveSegments: 14 }), Fm, u, CORN - 0.05, -0.34);
    put(wall, new THREE.ExtrudeGeometry(shape(hw - 0.28, H - 0.3, sh - 0.05), { depth: 0.08, bevelEnabled: false, curveSegments: 14 }), Fm, u, CORN + 0.1, 0.16);
    finial(Fm, u, CORN - 0.05 + H - 0.05, 0.0, 1.1);
    for (const s of [-1, 1]) ball(Fm, u + s * (hw - 0.22), CORN - 0.05 + sh + (shape === gableShape ? 0.45 : 0), -0.05, 0.13);
    return 0.24;
  };
  /** A facade frame pushed out to a gable's plaster face (windows and balconies set in the gable). */
  const out = (Fm: THREE.Matrix4, n: number) => new THREE.Matrix4().multiplyMatrices(Fm, trs(0, 0, n));
  const dormer = (Fm: THREE.Matrix4, u: number, hw = 0.72, hr = 0.85) => {
    put(stone, new THREE.ExtrudeGeometry(dormerShape(hw, hr), { depth: 0.46, bevelEnabled: false, curveSegments: 12 }), Fm, u, CORN - 0.05, -0.34);
    put(archWin, archPane(hw * 2 - 0.44, hr + hw - 0.3), Fm, u, CORN + 0.12, 0.125);
    ball(Fm, u, CORN - 0.05 + hr + hw - 0.02, -0.1, 0.15);
    for (const s of [-1, 1]) ball(Fm, u + s * (hw + 0.05), CORN - 0.05, 0.0, 0.11);
  };
  /** Cornice steps + modillions along a straight facade from u0 to u1. */
  const cornice = (Fm: THREE.Matrix4, u0: number, u1: number) => {
    const L = u1 - u0, uc = (u0 + u1) / 2;
    blk(stone, Fm, L, 0.2, 0.16, uc, CB);
    blk(stone, Fm, L, 0.2, 0.3, uc, CB + 0.2);
    blk(stone, Fm, L, CORN - CB - 0.4, 0.5, uc, CB + 0.4);
    for (let u = u0 + 0.35; u < u1 - 0.2; u += 0.75) blk(stone, Fm, 0.13, 0.22, 0.44, u, CB + 0.18);
  };
  /** String courses and the base course along a straight facade. */
  const bands = (Fm: THREE.Matrix4, u0: number, u1: number) => {
    const L = u1 - u0, uc = (u0 + u1) / 2;
    blk(stone, Fm, L, 0.75 - BOT, 0.1, uc, BOT);       // plinth
    blk(stone, Fm, L, 0.3, 0.18, uc, G);               // first-floor slab band
    blk(stone, Fm, L, 0.22, 0.12, uc, W2[0] - 0.6);     // second-floor band
  };
  const pilaster = (Fm: THREE.Matrix4, u: number, w = 0.55) => blk(stone, Fm, w, CB - 0.75, 0.1, u, 0.75);

  // ================= MASSING =================
  b.box(wall, XC, CB - BOT, DF, XC / 2, BOT, -DF / 2);                                   // front range
  b.box(wall, SW, CB - BOT, ZC - BZ, LX - SW / 2, BOT, (ZC + BZ) / 2);                  // north range
  b.box(wall, SW, CB - BOT, -DF - BZ, SW / 2, BOT, (BZ - DF) / 2);                      // south range
  b.box(wall, LX - 2 * SW, BACK - 0.6 - BOT, 6.3, LX / 2, BOT, BZ + 3.15);              // lower back wing
  b.box(wall, LX - 2 * SW, G - BOT, BZ + 6.3 + DF, LX / 2, BOT, (BZ + 6.3 - DF) / 2);    // light-well floor
  b.add(wall, sector(0, R, BOT, DCB));                                                   // corner drum
  b.add(wall, sector(0, R - 0.3, DCB, DCORN - 0.1));                                    // corner roof terrace
  // back wing parapet + flat roof edge
  b.box(stone, LX - 2 * SW + 0.1, 0.6, 0.35, LX / 2, BACK - 0.6, BZ + 0.1);
  b.box(stone, LX - 2 * SW, 0.12, 6.3, LX / 2, BACK - 0.62, BZ + 3.15);

  // ================= AVENUE FACADE (u = x, 0 .. XC) =================
  bands(FA, 0, XC); cornice(FA, 0, XC);
  for (const u of [0.3, 6.8, 9.4, 16.1, 18.5]) pilaster(FA, u, u === 0.3 ? 0.6 : 0.5);
  pilaster(FA, XC - 0.25, 0.5);
  // Bay A (0.6-6.5): three arched French windows behind one balcony, three windows above, the centre one balconied
  for (const u of [2.0, 3.55, 5.1]) {
    archWindow(FA, u, W1[0], W1[1], 1.05);
    rectWindow(FA, u, W2[0], W2[1], 1.0, { key: true });
    rectWindow(FA, u, 0.95, 3.9, 1.05, { hood: true });
  }
  balcony(FA, 1.2, 5.9, W1[0] - 0.05, 0.85);
  balcony(FA, 3.0, 4.1, W2[0] - 0.05, 0.55);
  // Bay B (7.1-9.1)
  rectWindow(FA, 8.1, W1[0], W1[1], 1.05, { key: true }); balcony(FA, 7.45, 8.75, W1[0] - 0.05, 0.6);
  rectWindow(FA, 8.1, W2[0], W2[1], 0.95, { key: true });
  rectWindow(FA, 8.1, 0.95, 3.9, 1.0, { hood: true });
  // Bay C (9.7-15.8): carved entrance, paired windows and balconies, the frontispiece with the attic and the name
  {
    const u = 12.75;
    put(doorM, archPane(2.2, 3.9), FA, u, 0.12, 0.02);
    put(stone, archBand(2.2, 3.9, 0.36, 0.26), FA, u, 0.12, 0);
    for (const s of [-1, 1]) {
      blk(stone, FA, 0.5, 3.0, 0.32, u + s * 1.62, 0, 0);                                   // jamb pilasters
      put(stone, new THREE.TorusGeometry(0.32, 0.09, 6, 12, Math.PI * 1.4), FA, u + s * 1.62, 3.2, 0.34, 0, 1, 1, 1, 0, s > 0 ? -0.2 : Math.PI * 0.8); // scroll consoles
    }
    blk(stone, FA, 0.5, 0.62, 0.34, u, 3.62);                                               // keystone
    put(stone, new THREE.TorusGeometry(1.75, 0.12, 8, 24, Math.PI * 0.62), FA, u, 2.8, 0.22, 0, 1, 0.75, 1, 0, Math.PI * 0.19); // hood arch
    put(stone, new THREE.SphereGeometry(0.28, 12, 8), FA, u, 4.32, 0.25, 0, 1.3, 0.9, 0.45); // cartouche
    blk(stone, FA, 3.0, 0.14, 0.6, u, 0, 0);                                                 // step
    for (const s of [-1, 1]) archWindow(FA, u + s * 2.25, 0.9, 3.4, 0.8);
    for (const s of [-1, 1]) {
      archWindow(FA, u + s * 0.8, W1[0], W1[1], 0.95);
      rectWindow(FA, u + s * 0.8, W2[0], W2[1], 0.95, { key: true });
    }
    balcony(FA, u - 1.65, u + 1.65, W1[0] - 0.05, 0.8);
    balcony(FA, u - 1.55, u + 1.55, W2[0] - 0.05, 0.6);
    // frontispiece: attic windows behind a balcony on the cornice, the name under the arch (apex 17.4 m)
    const nf = gable(FA, u, 2.3, 3.05, 1.75, archGableShape), FG = out(FA, nf);
    for (const s of [-1, 1]) rectWindow(FG, u + s * 0.75, WA[0], WA[1], 0.8);
    balcony(FG, u - 1.55, u + 1.55, WA[0] - 0.05, 0.5, false);
    put(nameM, new THREE.PlaneGeometry(2.9, 1.13), FG, u, 16.45, 0.01);
    blk(stone, FG, 3.5, 0.1, 0.06, u, 15.82, -0.02);
    for (const s of [-1, 1]) { // the bay's pilasters rise past the cornice as pedestals with ball finials
      blk(stone, FA, 0.62, 1.55, 0.55, u + s * 2.95, CORN - 0.05, -0.12);
      blk(stone, FA, 0.72, 0.12, 0.62, u + s * 2.95, CORN + 1.5, -0.15);
      ball(FA, u + s * 2.95, CORN + 1.62, 0.15, 0.17);
    }
  }
  // Bay D (16.4-18.2): the bank's cash machine, single windows above
  {
    const u = 17.3;
    put(atmM, new THREE.PlaneGeometry(0.95, 1.9), FA, u, 2.0, 0.06);
    blk(stone, FA, 1.35, 2.5, 0.05, u, 0.75, 0);
    rectWindow(FA, u, W1[0], W1[1], 1.0, { key: true, mat: artWin }); balcony(FA, u - 0.7, u + 0.7, W1[0] - 0.05, 0.55);
    rectWindow(FA, u, W2[0], W2[1], 0.95, { key: true });
  }
  // Bay E (18.8-22.3): the bank's red panel, big arched window and balcony, paired windows above
  {
    const u = 20.55;
    put(panelM, new THREE.PlaneGeometry(2.0, 3.5), FA, u, 0.75 + 1.75, 0.04);
    for (const s of [-1, 1]) blk(stone, FA, 0.22, 3.6, 0.12, u + s * 1.11, 0.7, 0);
    blk(stone, FA, 2.46, 0.25, 0.14, u, 4.25, 0);
    archWindow(FA, u, W1[0], W1[1] + 0.2, 1.5);
    balcony(FA, u - 1.25, u + 1.25, W1[0] - 0.05, 0.75);
    for (const s of [-1, 1]) rectWindow(FA, u + s * 0.75, W2[0], W2[1], 0.9, { key: true });
  }
  // Roofline: bay A gable (16.3 m) with its arched attic window, dormers over B, D and E
  {
    const nf = gable(FA, 3.55, 2.0, 1.95, 0.6);
    archWindow(out(FA, nf), 3.55, CORN + 0.25, CORN + 1.3, 0.55);
  }
  for (const u of [8.1, 17.3, 20.55]) dormer(FA, u);
  for (const u of [0.95, 6.15]) dormer(FA, u, 0.5, 0.55);

  // ================= THE CORNER DRUM (Santander on the ground floor) =================
  b.add(rust, sector(R - 0.05, R + 0.06, 0.75, G));                     // ashlar bank storey
  b.add(stone, sector(R - 0.05, R + 0.1, BOT, 0.75));                    // plinth
  b.add(stone, sector(R - 0.05, R + 0.18, G, G + 0.3));                  // slab band
  b.add(stone, sector(R - 0.05, R + 0.14, W2[0] - 0.6, W2[0] - 0.38));   // second-floor band
  b.add(stone, sector(R - 0.05, R + 0.16, CB, CB + 0.2));                // the main cornice runs round as a string course
  b.add(stone, sector(R - 0.05, R + 0.26, CB + 0.2, CB + 0.4));
  b.add(stone, sector(R - 0.05, R + 0.34, CB + 0.4, CORN));
  b.add(stone, sector(R - 0.05, R + 0.16, DCB, DCB + 0.18));             // the drum's own cornice
  b.add(stone, sector(R - 0.05, R + 0.5, DCB + 0.18, DCORN));
  b.add(wall, sector(R - 0.32, R + 0.02, DCORN, PAR - 0.15));            // parapet
  b.add(stone, sector(R - 0.4, R + 0.14, PAR - 0.15, PAR));              // its coping
  for (let k = 0; k <= 6; k++) { // modillions under both cornices
    const Fm = corner((k / 6) * (Math.PI / 2));
    blk(stone, Fm, 0.13, 0.22, 0.42, 0, CB + 0.18);
    blk(stone, Fm, 0.13, 0.2, 0.42, 0, DCB + 0.02);
  }
  const phis = [Math.PI / 12, Math.PI / 4, (5 * Math.PI) / 12];
  // bank storey: shop windows either side of the glass door, the bank's letters above them
  phis.forEach((a, i) => {
    const Fm = corner(a, R + 0.06);
    if (i === 1) put(dark, new THREE.PlaneGeometry(1.5, 3.0), Fm, 0, 0.12 + 1.5, 0.06);   // glass door, proud of the plinth
    else put(dark, new THREE.PlaneGeometry(1.4, 2.55), Fm, 0, 0.8 + 1.275, 0.02);
    for (const s of [-1, 1]) blk(stone, Fm, 0.2, 3.25, 0.1, s * 0.86, 0.1, 0);
    blk(stone, Fm, 1.9, 0.22, 0.12, 0, 3.32, 0);
  });
  {
    const a0 = Math.PI / 18, a1 = Math.PI / 2 - Math.PI / 18, rr = R + 0.12;
    const g = new THREE.CylinderGeometry(rr, rr, 0.55, 28, 1, true, a0, a1 - a0);
    b.add(signM, g, trs(XC, 3.85 + 0.275, ZC));
  }
  // the balcony running round the drum on corbels, continuing a little along both fronts
  {
    const y = W1[0] - 0.05, d = 1.0;
    b.add(stone, sector(R, R + d, y - 0.16, y));
    b.add(stone, sector(R, R + d + 0.04, y - 0.23, y - 0.16));
    for (let k = 0; k <= 8; k++) {
      const Fm = corner((k / 8) * (Math.PI / 2));
      blk(stone, Fm, 0.2, 0.42, 0.85, 0, y - 0.65); blk(stone, Fm, 0.2, 0.2, 0.5, 0, y - 0.85);
    }
    const rr = R + d - 0.05, L = rr * (Math.PI / 2);
    const g = new THREE.CylinderGeometry(rr, rr, 1.0, 28, 1, true, 0, Math.PI / 2), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L);
    b.add(rail, g, trs(XC, y + 0.5, ZC));
    const hr = new THREE.TorusGeometry(rr, 0.03, 4, 28, Math.PI / 2);
    b.add(iron, hr, trs(XC, y + 0.98, ZC, 0, 1, 1, 1, -Math.PI / 2, 0));
    balcony(FA, XC - 2.3, XC + 0.02, y, d);
    balcony(FN, R - 0.02, R + 2.3, y, d);
  }
  // first floor: tall windows with leaded transoms between paired stone columns
  phis.forEach((a) => {
    const Fm = corner(a);
    put(artWin, new THREE.PlaneGeometry(1.45, W1[1] + 0.1 - W1[0]), Fm, 0, (W1[0] + W1[1] + 0.1) / 2, 0.03);
    blk(stone, Fm, 1.85, 0.3, 0.16, 0, W1[1] + 0.1);
  });
  for (const a of [0, Math.PI / 6, Math.PI / 3, Math.PI / 2]) {
    const pair = a > 0.01 && a < Math.PI / 2 - 0.01;
    for (const s of pair ? [-1, 1] : [0]) {
      const Fm = new THREE.Matrix4().multiplyMatrices(corner(a, R + 0.2), trs(s * 0.24, 0, 0));
      put(stone, new THREE.CylinderGeometry(0.15, 0.17, W1[1] + 0.1 - W1[0] - 0.5, 12), Fm, 0, (W1[0] + 0.25 + W1[1] + 0.1 - 0.25) / 2, 0);
      blk(stone, Fm, 0.42, 0.25, 0.42, 0, W1[0] - 0.05, -0.21);
      blk(stone, Fm, 0.44, 0.27, 0.44, 0, W1[1] + 0.1 - 0.27, -0.22);
    }
  }
  // second floor (windows on small balconies) and the attic above the main cornice, with grooved strips between
  phis.forEach((a) => {
    const Fm = corner(a);
    rectWindow(Fm, 0, W2[0], W2[1], 1.05, { key: true, hood: true });
    balcony(Fm, -0.75, 0.75, W2[0] - 0.05, 0.5);
    rectWindow(Fm, 0, WA[0], WA[1], 0.95, { key: true });
  });
  for (const a of [Math.PI / 6, Math.PI / 3]) {
    const Fm = corner(a);
    blk(stone, Fm, 0.4, DCB - CORN, 0.1, 0, CORN);
    for (const s of [-1, 1]) blk(dark, Fm, 0.05, DCB - CORN - 0.5, 0.02, s * 0.08, CORN + 0.25, 0.1);
    blk(stone, Fm, 0.5, 0.3, 0.2, 0, DCB - 0.3);
  }
  // scrolls on the parapet
  for (const a of [0, Math.PI / 6, Math.PI / 3, Math.PI / 2]) {
    const Fm = corner(a, R - 0.1);
    put(stone, new THREE.TorusGeometry(0.26, 0.07, 6, 14, Math.PI * 1.5), Fm, 0, PAR + 0.26, 0, 0, 1, 1, 1, 0, -Math.PI / 4);
    blk(stone, Fm, 0.5, 0.35, 0.3, 0, PAR - 0.02, -0.15);
  }

  // ================= NORTH FACADE (u = -z, R .. -BZ) =================
  bands(FN, R, -BZ); cornice(FN, R, -BZ);
  for (const u of [R + 0.25, 11.4, 17.1, 22.5]) pilaster(FN, u, 0.5);
  const nCols = [7.0, 9.9, 12.8, 15.7, 18.6, 20.9];
  nCols.forEach((u, i) => {
    if (i === 0) archWindow(FN, u, W1[0], W1[1], 1.05); else rectWindow(FN, u, W1[0], W1[1], 1.0, { key: true });
    rectWindow(FN, u, W2[0], W2[1], 0.95, { key: true });
    if (i > 0) balcony(FN, u - 0.7, u + 0.7, W1[0] - 0.05, 0.6);
    if (i % 2 === 0) balcony(FN, u - 0.6, u + 0.6, W2[0] - 0.05, 0.5);
    if (i === 3) { put(dark, new THREE.PlaneGeometry(1.1, 3.0), FN, u, 0.12 + 1.5, 0.02); blk(stone, FN, 1.5, 0.25, 0.12, u, 3.15); }
    else rectWindow(FN, u, 0.95, 3.9, 1.05, { hood: true });
  });
  for (const u of [7.0, 9.9, 12.8, 20.9]) dormer(FN, u);
  {
    const u = 17.15, nf = gable(FN, u, 2.0, 2.0, 0.65);
    put(tileM, new THREE.PlaneGeometry(1.1, 0.95), FN, u, CORN + 0.95, nf);
    blk(stone, FN, 1.3, 1.15, 0.05, u, CORN + 0.37, nf - 0.04);
  }

  // ================= BACK (Rua da Princesa) AND THE SOUTH PARTY WALL =================
  bands(FB, 0, SW); bands(FB, LX - SW, LX); cornice(FB, 0, SW); cornice(FB, LX - SW, LX);
  for (const x of [2.0, 4.5, 7.0, 20.6, 23.1, 25.6]) {
    const u = LX - x;
    rectWindow(FB, u, W1[0], W1[1] - 0.6, 1.0);
    rectWindow(FB, u, W2[0], W2[1], 0.95);
    rectWindow(FB, u, 0.95, 3.6, 1.0);
  }
  for (const x of [10.6, 13.8, 17.0]) {
    const u = LX - x;
    rectWindow(FB, u, 5.0, 7.4, 1.0); rectWindow(FB, u, 8.6, 10.8, 0.95); rectWindow(FB, u, 0.95, 3.2, 1.0);
  }
  blk(stone, FS, -BZ - DF + 0.2, 0.75 - BOT, 0.06, (-BZ - DF) / 2, BOT, 0);
  // light well: windows on its three inner walls
  for (const x of [11.0, 13.8, 16.6]) { rectWindow(face(x, -DF, 0).multiply(trs(0, 0, 0, Math.PI)), 0, 5.6, 7.6, 0.9); rectWindow(face(x, -DF, 0).multiply(trs(0, 0, 0, Math.PI)), 0, 9.4, 11.2, 0.9); }

  // ================= ROOFS =================
  {
    const ey = CORN - 0.05, slope = 0.52;
    const hip = (x0: number, x1: number, z0: number, z1: number) => { // ridge along the longer side
      const alongX = x1 - x0 >= z1 - z0, hd = (alongX ? z1 - z0 : x1 - x0) / 2, ry = ey + hd * slope;
      if (alongX) {
        const zc = (z0 + z1) / 2, r0 = V(x0 + hd, ry, zc), r1 = V(x1 - hd, ry, zc);
        b.add(roof, facet([V(x0, ey, z1), V(x1, ey, z1), r1, r0], V(1, 0, 0)));
        b.add(roof, facet([V(x1, ey, z0), V(x0, ey, z0), r0, r1], V(1, 0, 0)));
        b.add(roof, facet([V(x0, ey, z0), V(x0, ey, z1), r0], V(0, 0, 1)));
        b.add(roof, facet([V(x1, ey, z1), V(x1, ey, z0), r1], V(0, 0, 1)));
        b.add(roof, capTiles(r0.clone().setY(ry + 0.03), r1.clone().setY(ry + 0.03), 0.14));
      } else {
        const xc = (x0 + x1) / 2, r0 = V(xc, ry, z0 + hd), r1 = V(xc, ry, z1 - hd);
        b.add(roof, facet([V(x0, ey, z0), V(x0, ey, z1), r1, r0], V(0, 0, 1)));
        b.add(roof, facet([V(x1, ey, z1), V(x1, ey, z0), r0, r1], V(0, 0, 1)));
        b.add(roof, facet([V(x1, ey, z0), V(x0, ey, z0), r0], V(1, 0, 0)));
        b.add(roof, facet([V(x0, ey, z1), V(x1, ey, z1), r1], V(1, 0, 0)));
        b.add(roof, capTiles(r0.clone().setY(ry + 0.03), r1.clone().setY(ry + 0.03), 0.14));
      }
    };
    hip(0.15, XC + 0.2, -DF - 0.3, -0.3);              // front range, ridge ~17.5 (Google 17.4-17.9)
    hip(LX - SW - 0.3, LX - 0.3, BZ + 0.3, ZC - 0.2);   // north range
    hip(0.15, SW + 0.3, BZ + 0.3, -DF + 0.3);           // south range
  }

  const grp = b.build('hotel');
  grp.position.set(F.x, terrain.heightAt(F.x, F.z), F.z);
  grp.rotation.y = F.rot;

  if (phys) {
    grp.updateMatrixWorld(true);
    const M = grp.matrixWorld, w = new THREE.Vector3();
    const hull = (pts: number[][]) => {
      const arr = new Float32Array(pts.length * 3);
      pts.forEach(([x, y, z], i) => { w.set(x, y, z).applyMatrix4(M); arr[i * 3] = w.x; arr[i * 3 + 1] = w.y; arr[i * 3 + 2] = w.z; });
      const d = phys.R.ColliderDesc.convexHull(arr);
      if (d) phys.world.createCollider(d);
    };
    const box = (xa: number, xb: number, ya: number, yb: number, za: number, zb: number) =>
      [[xa, ya, za], [xb, ya, za], [xa, ya, zb], [xb, ya, zb], [xa, yb, za], [xb, yb, za], [xa, yb, zb], [xb, yb, zb]];
    hull(box(0, XC, BOT, CORN, -DF, 0.12));
    hull(box(LX - SW, LX + 0.12, BOT, CORN, BZ - 0.1, ZC));
    hull(box(0, SW, BOT, CORN, BZ - 0.1, -DF));
    hull(box(SW, LX - SW, BOT, BACK, BZ - 0.1, -DF));
    const arc: number[][] = [[XC, BOT, ZC], [XC, PAR, ZC]];
    for (let k = 0; k <= 6; k++) { const a = (k / 6) * (Math.PI / 2); for (const y of [BOT, PAR]) arc.push([XC + (R + 0.1) * Math.sin(a), y, ZC + (R + 0.1) * Math.cos(a)]); }
    hull(arc);
  }
  return grp;
}
