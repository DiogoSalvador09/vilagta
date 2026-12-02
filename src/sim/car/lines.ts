// Fine body detail too thin for per-vertex zones (panel gaps, LED strips), painted into one planar
// texture. World rect: u in [-2.3, 2.3] m, v in [0, 1.6] m. Channels (each with its own projection):
//   R: side shut lines        (u = z,      v = y)    on |x| > 0.62
//   G: hood outline           (u = z,      v = |x|)  on the bonnet
//      tailgate outline       (u = |x|-2.3, v = y)   at the back
//   B: tail-light LED contour (u = |x|-2.3, v = y)   at the back
//   A: DRL strip              (u = |x|-2.3, v = y)   at the front
//      fuel flap outline      (u = z,      v = y)    right side only
import * as THREE from 'three';
import { sideLines, B_Z, FUEL, HOOD, GATE, DRL, TAIL, TAIL_LED } from './shape';

export const LINES_U0 = -2.3, LINES_U1 = 2.3, LINES_V1 = 1.6;
const PX = 3072, PY = Math.round((PX * LINES_V1) / (LINES_U1 - LINES_U0));

let cached: THREE.DataTexture | null = null;

export function linesTexture(): THREE.DataTexture {
  if (cached) return cached;
  const sx = PX / (LINES_U1 - LINES_U0), sy = PY / LINES_V1;
  const P = (u: number, v: number): [number, number] => [(u - LINES_U0) * sx, v * sy];
  const layer = (draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas');
    c.width = PX; c.height = PY;
    const g = c.getContext('2d')!;
    g.fillStyle = '#000'; g.fillRect(0, 0, PX, PY);
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineJoin = 'round'; g.lineCap = 'round';
    draw(g);
    return g.getImageData(0, 0, PX, PY).data;
  };
  const path = (g: CanvasRenderingContext2D, pts: [number, number][], map: (a: number, b: number) => [number, number], close = false) => {
    g.beginPath();
    pts.forEach(([a, b], i) => { const [x, y] = map(a, b); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  };
  const gap = 0.0035 * sx; // ~3.5 mm panel gap
  const side = (a: number, b: number) => P(a, b);
  const back = (a: number, b: number) => P(a - 2.3, b);
  const R = layer((g) => {
    g.lineWidth = gap;
    for (const l of sideLines) { path(g, l, side); g.stroke(); }
    path(g, [[B_Z, 0.25], [B_Z, 1.0]], side); g.stroke();
  });
  const G = layer((g) => {
    g.lineWidth = gap;
    path(g, HOOD.filter(([a]) => a >= 0), (a, b) => P(b, a)); g.stroke();
    path(g, GATE.filter(([a]) => a >= 0), back); g.stroke();
  });
  const B = layer((g) => {
    g.lineWidth = 0.006 * sx;
    path(g, TAIL.map(([a, b]) => [a + (a > 0.5 ? 0 : 0.012), b] as [number, number]), back, true); g.stroke();
    path(g, TAIL_LED, back, true); g.fill();
    g.fillRect(...P(-2.3, 0.972), 0.31 * sx, 0.012 * sy); // light bar across the hatch
  });
  const A = layer((g) => {
    path(g, DRL, back, true); g.fill();
    g.lineWidth = 0.004 * sx; path(g, DRL, back, true); g.stroke();
    g.lineWidth = gap; path(g, FUEL, side, true); g.stroke();
  });
  const data = new Uint8Array(PX * PY * 4);
  for (let i = 0; i < PX * PY; i++) { data[i * 4] = R[i * 4]; data[i * 4 + 1] = G[i * 4]; data[i * 4 + 2] = B[i * 4]; data[i * 4 + 3] = A[i * 4]; }
  const tex = new THREE.DataTexture(data, PX, PY, THREE.RGBAFormat);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return (cached = tex);
}
