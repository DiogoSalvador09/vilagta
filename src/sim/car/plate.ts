// Portuguese number plate (post-2020 "AA-00-AA"): white reflective plate, blue EU band with the stars
// and "P", black DIN-style characters. Drawn on a canvas.
import * as THREE from 'three';

export const PLATE_W = 0.52;
export const PLATE_H = 0.11;

export function plateTexture(text: string, renderer?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1040; c.height = 220;
  drawPlate(c.getContext('2d')!, 0, 0, 1, text);
  return toTexture(c, renderer);
}

/** Several plates in one texture: `cols` x ceil(n/cols) cells of 520x110 px. */
export function plateAtlas(texts: string[], cols = 2) {
  const rows = Math.max(1, Math.ceil(texts.length / cols));   // an empty fleet must not make rows 0 (1/0 = Infinity in the shader)
  const c = document.createElement('canvas');
  c.width = 520 * cols; c.height = 110 * rows;
  const g = c.getContext('2d')!;
  texts.forEach((t, i) => drawPlate(g, (i % cols) * 520, Math.floor(i / cols) * 110, 0.5, t));
  return { texture: toTexture(c), cols, rows };
}

function toTexture(c: HTMLCanvasElement, renderer?: THREE.WebGLRenderer) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
  return tex;
}

/** Draw one plate (1040x220 at scale 1) with its top-left at (ox, oy). */
export function drawPlate(g: CanvasRenderingContext2D, ox: number, oy: number, scale: number, text: string) {
  const W = 1040, H = 220;
  g.save();
  g.translate(ox, oy); g.scale(scale, scale);
  const r = 14;
  g.fillStyle = '#1a1a1a';
  g.beginPath(); g.roundRect(0, 0, W, H, r); g.fill();
  g.fillStyle = '#f4f4f0';
  g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, r - 4); g.fill();
  // EU band
  const bw = 92;
  g.fillStyle = '#1f3e9a';
  g.beginPath(); g.roundRect(5, 5, bw, H - 10, [r - 4, 0, 0, r - 4]); g.fill();
  g.fillStyle = '#ffd400';
  const cx = 5 + bw / 2, cy = 66;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    star(g, cx + Math.cos(a) * 29, cy + Math.sin(a) * 29, 6.2);
  }
  g.fillStyle = '#ffffff';
  g.font = 'bold 66px Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText('P', cx, H - 26);
  // Characters
  g.fillStyle = '#121212';
  g.font = '600 168px Bahnschrift, "DIN Condensed", "DIN Alternate", "Arial Narrow", Arial, sans-serif';
  g.textBaseline = 'middle';
  const x0 = 5 + bw, avail = W - 10 - bw;
  const tw = g.measureText(text).width;
  const sx = Math.min(1, (avail - 50) / tw);
  g.translate(x0 + avail / 2, H / 2 + 8);
  g.scale(sx, 1);
  g.fillText(text, 0, 0);
  g.restore();
}

function star(g: CanvasRenderingContext2D, x: number, y: number, R: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? R * 0.42 : R;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}

/** A plate as a thin slab; the textured face looks down +z of the returned mesh. */
export function makePlate(text: string): THREE.Mesh {
  const geo = new THREE.BoxGeometry(PLATE_W, PLATE_H, 0.006);
  const face = new THREE.MeshPhysicalMaterial({ map: plateTexture(text), roughness: 0.38, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.15 });
  const edge = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 });
  // Box material order: +x, -x, +y, -y, +z, -z
  const m = new THREE.Mesh(geo, [edge, edge, edge, edge, face, edge]);
  m.castShadow = false; m.receiveShadow = true;
  return m;
}

/** A random but valid-looking AA-00-AA plate (no K/W/Y, as on real PT plates). */
export function randomPlate(seed = Math.random()): string {
  const L = 'ABCDEFGHIJLMNOPQRSTUVXZ';
  let s = Math.floor(seed * 2 ** 31) || 1;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const l = () => L[Math.floor(rnd() * L.length)];
  const d = () => String(Math.floor(rnd() * 10));
  return `${l()}${l()}-${d()}${d()}-${l()}${l()}`;
}
