// Igreja Matriz de Nossa Senhora da Encarnação: the interior, Portuguese Baroque ("talha dourada"). Built behind
// the loading screen (church.ts preload(); failing that, when the camera first comes within ~60 m) and drawn only
// from inside or through the open door. Inside the real shell (churchPlan.ts): a nave under a coffered barrel vault with lunettes over the
// real flank windows, gilded transverse ribs on red-marble pilasters, painted sky panels, side chapels with their
// altars, an azulejo dado, the choir loft over the door; through the triumphal arch (royal arms above) the raised
// chancel under a sail vault painted as a cupola, and the gilded high altar retablo (Solomonic columns, the
// throne with the monstrance, the glory) against its rear wall.
// Lighting is its own: every interior material drops the sun, sky and car lights and is lit by a dozen interior
// lights (chandeliers, altar, daylight through each window) plus an environment map captured inside (so the gold
// and the polished marble reflect the interior). Sun shafts and the patches they throw follow the real sun.
// Everything is procedural (canvas textures, merged geometry: one draw call per material) and on its own layer
// (3), which the water mirror and the shadow pass never draw.
import * as THREE from 'three';
import { nightUniforms } from '../lighting';
import { Batch, lathe, textures, trs } from './kit';
import { IN } from './churchPlan';
import type { ChurchGfx } from './church';

export interface ChurchInterior {
  group: THREE.Group;
  /** Exposure factor the eye adapts to inside. */
  exposure: number;
  update(time: number, dt: number, eye: THREE.Vector3, visible: boolean, inside: boolean): void;
}

const LAYER = 3, NL = 12;
type V = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0);
// the build yields a frame between its steps; each step's main-thread time is kept (the longest is logged)
let stepT = 0;
const steps: number[] = [];
const nextFrame = () => {
  steps.push(Math.round(performance.now() - stepT));
  return new Promise<void>((r) => requestAnimationFrame(() => { stepT = performance.now(); r(); }));
};

// ---------------------------------------------------------------- interior lighting (replaces the scene's)
const LU = {
  uCiPos: { value: Array.from({ length: NL }, () => v3(0, -500, 0)) },
  uCiCol: { value: Array.from({ length: NL }, () => v3()) },
  uCiRng: { value: new Array<number>(NL).fill(10) },
  uCiAmb: { value: v3(0.03, 0.028, 0.025) },
};
const DECL = `uniform vec3 uCiPos[${NL}]; uniform vec3 uCiCol[${NL}]; uniform float uCiRng[${NL}]; uniform vec3 uCiAmb;`;
let chunk: string | null = null;
/** three's lights_fragment_begin with the spot / sun / directional / hemisphere lights cut out (point lights kept:
 *  the muzzle flash) and the interior lights added; the ambient term becomes the interior's own. */
function lightsChunk(): string {
  if (chunk) return chunk;
  let c = THREE.ShaderChunk.lights_fragment_begin;
  // point (street lamps, headlights' pool), spot, sun and directional lights all stay outside the walls
  const a = c.indexOf('#if ( NUM_POINT_LIGHTS > 0 )'), b = c.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  const own = `
	for ( int i = 0; i < ${NL}; i ++ ) {
		vec3 lv = ( viewMatrix * vec4( uCiPos[ i ], 1.0 ) ).xyz - geometryPosition;
		float ld = length( lv );
		directLight.direction = lv / max( ld, 1e-4 );
		directLight.color = uCiCol[ i ] * getDistanceAttenuation( ld, uCiRng[ i ], 2.0 );
		directLight.visible = true;
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
`;
  if (a < 0 || b < a) { console.warn('church interior: lights chunk not recognised'); return (chunk = c); }
  c = c.slice(0, a) + own + c.slice(b);
  const h0 = c.indexOf('#if ( NUM_HEMI_LIGHTS > 0 )'), h1 = c.indexOf('#if NUM_LIGHT_PROBE_GRIDS > 0');
  if (h0 >= 0 && h1 > h0) c = c.slice(0, h0) + c.slice(h1);
  c = c.replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 irradiance = uCiAmb;');
  return (chunk = c);
}
function inner<M extends THREE.MeshStandardMaterial>(m: M, side: THREE.Side = THREE.FrontSide): M {
  m.side = side;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, LU);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${DECL}`)
      .replace('#include <lights_fragment_begin>', lightsChunk());
  };
  m.customProgramCacheKey = () => 'vila-church-in';
  return m;
}

// ---------------------------------------------------------------- canvas textures
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function cnv(w: number, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, g: c.getContext('2d')! };
}
function tex(c: HTMLCanvasElement, srgb = true, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
type RGB = [number, number, number];
const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/** Tileable veined marble: cloudy ground, random-walk veins (drawn wrapped). */
function marble(size: number, base: RGB, clouds: RGB[], veins: RGB[], seed: number, nv = 24, vw = 3): HTMLCanvasElement {
  const { c, g } = cnv(size), r = rng(seed);
  g.fillStyle = rgba(base, 1); g.fillRect(0, 0, size, size);
  const wrap = (f: (ox: number, oy: number) => void) => { for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) f(ox, oy); };
  for (let i = 0; i < 60; i++) {
    const x = r() * size, y = r() * size, rad = size * (0.06 + r() * 0.22), col = clouds[i % clouds.length], a = 0.1 + r() * 0.25;
    wrap((ox, oy) => {
      const cx = x + ox, cy = y + oy;
      if (cx + rad < 0 || cx - rad > size || cy + rad < 0 || cy - rad > size) return;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    });
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let v = 0; v < nv; v++) {
    const pts: number[] = [];
    let x = r() * size, y = r() * size, a = r() * Math.PI * 2;
    const n = 30 + Math.floor(r() * 70), st = size / 100;
    for (let k = 0; k < n; k++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * st; y += Math.sin(a) * st; pts.push(x, y); }
    const col = veins[v % veins.length], w = 0.4 + r() * (v < 4 ? vw : vw * 0.35), al = 0.25 + r() * 0.6;
    wrap((ox, oy) => {
      g.strokeStyle = rgba(col, al); g.lineWidth = w; g.beginPath();
      g.moveTo(pts[0] + ox, pts[1] + oy);
      for (let k = 2; k < pts.length; k += 2) g.lineTo(pts[k] + ox, pts[k + 1] + oy);
      g.stroke();
    });
  }
  return c;
}

/** Bump for the gilding: carved C-scrolls and grooves, so the gold breaks the light like talha. */
function goldBump(): HTMLCanvasElement {
  const S = 512, { c, g } = cnv(S), r = rng(91);
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 700; i++) {
    const x = r() * S, y = r() * S, rad = 3 + r() * 16, a0 = r() * 6.28, len = 1.5 + r() * 3.5, light = r() > 0.4, w = 1 + r() * 3;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const cx = x + ox, cy = y + oy;
      if (cx < -30 || cx > S + 30 || cy < -30 || cy > S + 30) continue;
      g.strokeStyle = light ? 'rgba(235,235,235,0.55)' : 'rgba(30,30,30,0.5)'; g.lineWidth = w;
      g.beginPath(); g.arc(cx, cy, rad, a0, a0 + len); g.stroke();
    }
  }
  const o = cnv(S);
  o.g.filter = 'blur(1.2px)'; o.g.drawImage(c, 0, 0);
  return o.c;
}
/** Colour for the gilding: near white, the carving's grooves a little darker (the bole showing through). */
function goldTint(bump: HTMLCanvasElement): HTMLCanvasElement {
  const S = bump.width, { c, g } = cnv(S);
  // canvas compositing only (a pixel read-back here stalled the frame for ~0.5 s): darken by the bump, lift by 35 %
  // (added onto itself), tint warm
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.55; g.drawImage(bump, 0, 0);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; g.drawImage(c, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; g.fillStyle = 'rgb(255,247,230)'; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'source-over';
  return c;
}

/** 17th-century style pattern azulejos (blue and ochre on white), 14 cm tiles, a frieze along the top. 2.24 x 1.82 m. */
function azulejo(): HTMLCanvasElement {
  const T = 64, W = T * 16, H = T * 13, { c, g } = cnv(W, H), r = rng(5);
  const B = '#1c3c8f', B2 = 'rgba(28,60,143,0.5)', Y = '#d69a2a';
  for (let j = 0; j < 13; j++) for (let i = 0; i < 16; i++) {
    const k = 236 + Math.floor(r() * 12);
    g.fillStyle = `rgb(${k},${k - 3},${k - 12})`; g.fillRect(i * T, j * T, T, T);
  }
  g.save(); g.beginPath(); g.rect(0, T, W, H - T); g.clip();
  for (let uy = 0; uy < 6; uy++) for (let ux = 0; ux < 8; ux++) {
    const ox = ux * 2 * T, oy = T + uy * 2 * T, cx = ox + T, cy = oy + T;
    for (let k = 0; k < 8; k++) {
      g.save(); g.translate(cx, cy); g.rotate((k * Math.PI) / 4);
      g.fillStyle = k % 2 ? B2 : B; g.beginPath(); g.ellipse(0, -22, 8, 20, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    g.fillStyle = Y; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
    g.strokeStyle = B; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.stroke();
    for (const [qx, qy] of [[ox, oy], [ox + 2 * T, oy], [ox, oy + 2 * T], [ox + 2 * T, oy + 2 * T]]) {
      g.strokeStyle = B; g.lineWidth = 5; g.beginPath(); g.arc(qx, qy, 26, 0, 7); g.stroke();
      g.fillStyle = Y; g.beginPath(); g.arc(qx, qy, 10, 0, 7); g.fill();
      g.strokeStyle = B2; g.lineWidth = 2; g.beginPath(); g.arc(qx, qy, 36, 0, 7); g.stroke();
    }
    for (const [tx, ty] of [[ox + T / 2, oy + T / 2], [ox + 1.5 * T, oy + T / 2], [ox + T / 2, oy + 1.5 * T], [ox + 1.5 * T, oy + 1.5 * T]]) {
      g.fillStyle = B;
      for (let k = 0; k < 4; k++) { g.save(); g.translate(tx, ty); g.rotate((k * Math.PI) / 2 + Math.PI / 4); g.beginPath(); g.ellipse(0, -9, 3.5, 8, 0, 0, 7); g.fill(); g.restore(); }
    }
  }
  g.restore();
  // the frieze (barra)
  g.fillStyle = '#f1ead8'; g.fillRect(0, 0, W, T);
  g.fillStyle = Y; g.fillRect(0, 12, W, 40);
  g.strokeStyle = B; g.lineWidth = 4; g.beginPath();
  for (let x = 0; x <= W; x += 4) { const y = 32 + Math.sin((x / W) * Math.PI * 2 * 16) * 12; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
  g.stroke();
  g.fillStyle = B;
  for (let k = 0; k < 32; k++) { g.beginPath(); g.arc((k + 0.25) * (W / 32), 32 + (k % 2 ? -11 : 11), 5, 0, 7); g.fill(); }
  g.fillRect(0, 6, W, 5); g.fillRect(0, 53, W, 5);
  g.strokeStyle = 'rgba(110,105,95,0.55)'; g.lineWidth = 1.5;
  for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, H); g.stroke(); }
  for (let j = 0; j <= 13; j++) { g.beginPath(); g.moveTo(0, j * T); g.lineTo(W, j * T); g.stroke(); }
  return c;
}

/** Nave floor: lioz limestone slabs (0.8 m) between dark grey marble bands. Tile = 3.2 m. */
function floorTex(): HTMLCanvasElement {
  const S = 1024, { c, g } = cnv(S), r = rng(22);
  g.drawImage(marble(S, [226, 217, 198], [[242, 235, 218], [206, 193, 170]], [[172, 162, 142], [192, 180, 158]], 21, 14, 2), 0, 0);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const k = r() - 0.5;
    g.fillStyle = k > 0 ? `rgba(255,250,238,${k * 0.25})` : `rgba(90,80,60,${-k * 0.18})`; g.fillRect(i * 256, j * 256, 256, 256);
  }
  g.fillStyle = g.createPattern(marble(256, [70, 68, 66], [[56, 54, 52], [96, 94, 90]], [[160, 156, 150], [36, 36, 36]], 23, 10, 1.5), 'repeat')!;
  for (let k = 0; k < 4; k++) { g.fillRect(k * 256 - 10, 0, 20, S); g.fillRect(0, k * 256 - 10, S, 20); }
  g.fillRect(S - 10, 0, 10, S); g.fillRect(0, S - 10, S, 10);
  return c;
}

/** Chancel floor: black and white marble laid diagonally (0.6 m). Tile = 2.4 m. */
function chequerTex(): HTMLCanvasElement {
  const S = 1024, { c, g } = cnv(S);
  g.drawImage(marble(S, [236, 232, 224], [[248, 246, 240], [214, 210, 200]], [[160, 160, 166], [190, 188, 186]], 31, 16, 1.6), 0, 0);
  g.fillStyle = g.createPattern(marble(512, [30, 29, 30], [[48, 47, 50], [18, 18, 20]], [[205, 205, 210], [120, 120, 126]], 32, 14, 1.2), 'repeat')!;
  const d = 256, h = 128;
  for (let j = -1; j <= 4; j++) for (let i = -1; i <= 4; i++) {
    const cx = i * d, cy = j * d;
    g.beginPath(); g.moveTo(cx, cy - h); g.lineTo(cx + h, cy); g.lineTo(cx, cy + h); g.lineTo(cx - h, cy); g.closePath(); g.fill();
  }
  g.strokeStyle = 'rgba(70,70,70,0.45)'; g.lineWidth = 1.5;
  for (let k = -9; k <= 9; k += 2) {
    g.beginPath(); g.moveTo(k * h, 0); g.lineTo(k * h + S, S); g.stroke();
    g.beginPath(); g.moveTo(k * h, 0); g.lineTo(k * h - S, S); g.stroke();
  }
  return c;
}

function woodTex(): HTMLCanvasElement {
  const S = 512, { c, g } = cnv(S), r = rng(41);
  g.fillStyle = '#4a2a19'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 150; i++) {
    const y0 = r() * S, amp = 2 + r() * 8, per = 1 + Math.floor(r() * 3), ph = r() * 6.28, light = r() > 0.5;
    g.strokeStyle = light ? `rgba(128,78,44,${0.15 + r() * 0.25})` : `rgba(22,10,5,${0.2 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 2.2;
    for (const oy of [-S, 0, S]) {
      g.beginPath();
      for (let x = 0; x <= S; x += 8) { const y = y0 + oy + Math.sin((x / S) * Math.PI * 2 * per + ph) * amp; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
  }
  return c;
}

function damaskTex(): HTMLCanvasElement {
  const S = 256, { c, g } = cnv(S);
  g.fillStyle = '#5e0c17'; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(160,40,52,0.6)'; g.fillStyle = 'rgba(140,30,44,0.45)'; g.lineWidth = 3;
  for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S / 2]]) {
    g.beginPath(); g.ellipse(x, y, 34, 52, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x, y, 58, 84, 0, 0, 7); g.stroke();
    for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + (k % 2 ? 1 : -1) * 44, y + (k < 2 ? -1 : 1) * 60, 12, 0, 7); g.stroke(); }
  }
  return c;
}

function dove(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(255,255,255,0.96)'; g.shadowColor = 'rgba(255,236,170,1)'; g.shadowBlur = s * 0.7;
  g.beginPath();
  g.moveTo(0, -s * 0.1);
  g.bezierCurveTo(-s * 0.4, -s * 0.62, -s * 0.9, -s * 0.52, -s * 1.15, -s * 0.18);
  g.bezierCurveTo(-s * 0.7, -s * 0.06, -s * 0.35, s * 0.05, -s * 0.12, s * 0.12);
  g.lineTo(s * 0.12, s * 0.12);
  g.bezierCurveTo(s * 0.35, s * 0.05, s * 0.7, -s * 0.06, s * 1.15, -s * 0.18);
  g.bezierCurveTo(s * 0.9, -s * 0.52, s * 0.4, -s * 0.62, 0, -s * 0.1);
  g.fill();
  g.beginPath(); g.ellipse(0, s * 0.1, s * 0.14, s * 0.38, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(0, -s * 0.22, s * 0.11, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-s * 0.15, s * 0.4); g.lineTo(0, s * 0.66); g.lineTo(s * 0.15, s * 0.4); g.fill();
  g.restore();
}

/** A spiral curl of painted acanthus (gilded-looking strokes). */
function curl(g: CanvasRenderingContext2D, x: number, y: number, r0: number, a0: number, dir: number, col: string, w: number) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
  for (let k = 0; k <= 60; k++) {
    const t = k / 60, a = a0 + dir * t * Math.PI * 2.2, rr = r0 * (1 - t * 0.85);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.stroke();
}

/** The painted ceiling panels: an oval of open sky, clouds banked round a golden glory with the dove; painted
 *  gilt scrolls in the corners of the stucco ground. */
function skyPaint(seed: number): HTMLCanvasElement {
  const S = 1024, { c, g } = cnv(S), r = rng(seed), cx = S / 2, cy = S / 2, rx = 452, ry = 470;
  g.fillStyle = '#efe4cc'; g.fillRect(0, 0, S, S);
  for (const [qx, qy] of [[0, 0], [S, 0], [0, S], [S, S]]) {
    const sx = qx ? -1 : 1, sy = qy ? -1 : 1;
    for (let k = 0; k < 3; k++) {
      curl(g, qx + sx * (70 + k * 40), qy + sy * (120 - k * 30), 46 - k * 8, k * 1.3, sx * sy, 'rgba(176,126,48,0.9)', 7 - k);
      curl(g, qx + sx * (130 - k * 30), qy + sy * (60 + k * 40), 40 - k * 6, 2 + k, -sx * sy, 'rgba(140,96,36,0.85)', 6 - k);
    }
  }
  g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
  const sky = g.createRadialGradient(cx, cy, 0, cx, cy, ry);
  sky.addColorStop(0, '#fff7dc'); sky.addColorStop(0.16, '#ffe2a0'); sky.addColorStop(0.38, '#ecc98c');
  sky.addColorStop(0.6, '#a4bfd9'); sky.addColorStop(1, '#4d74a6');
  g.fillStyle = sky; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 40; k++) {
    const a = (k / 40) * Math.PI * 2 + r() * 0.05;
    g.fillStyle = 'rgba(255,240,200,0.09)'; g.beginPath(); g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a - 0.025) * 640, cy + Math.sin(a - 0.025) * 640); g.lineTo(cx + Math.cos(a + 0.025) * 640, cy + Math.sin(a + 0.025) * 640); g.fill();
  }
  for (let i = 0; i < 280; i++) {
    const a = r() * Math.PI * 2, d = 0.34 + Math.pow(r(), 0.7) * 0.62, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, rad = 22 + r() * 62;
    const sh = g.createRadialGradient(x, y + rad * 0.35, 0, x, y + rad * 0.35, rad);
    sh.addColorStop(0, 'rgba(118,104,136,0.32)'); sh.addColorStop(1, 'rgba(118,104,136,0)');
    g.fillStyle = sh; g.fillRect(x - rad, y - rad * 0.65, rad * 2, rad * 2);
    const lt = g.createRadialGradient(x, y - rad * 0.15, 0, x, y - rad * 0.15, rad);
    lt.addColorStop(0, 'rgba(255,250,240,0.72)'); lt.addColorStop(0.6, 'rgba(246,236,226,0.34)'); lt.addColorStop(1, 'rgba(240,230,220,0)');
    g.fillStyle = lt; g.fillRect(x - rad, y - rad * 1.15, rad * 2, rad * 2);
  }
  // cherub heads in the clouds: warm discs with wings
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r(), d = 0.45 + r() * 0.3, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
    g.fillStyle = 'rgba(244,206,170,0.95)'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill();
    g.fillStyle = 'rgba(150,100,60,0.9)'; g.beginPath(); g.arc(x, y - 7, 12, Math.PI, 0); g.fill();
    g.fillStyle = 'rgba(255,248,236,0.9)';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 22, y + 2, 16, 8, s * 0.5, 0, 7); g.fill(); }
  }
  dove(g, cx, cy, 72);
  g.strokeStyle = 'rgba(60,40,20,0.35)'; g.lineWidth = 46; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke();
  g.restore();
  return c;
}

/** The chancel's sail vault painted as a cupola (seen from below): a drum of windows, coffered dome, the lantern
 *  pouring light round the dove; medallions in the pendentives. Planar map over the bay's square. */
function domePaint(): HTMLCanvasElement {
  const S = 1536, { c, g } = cnv(S), C = S / 2, R0 = S / 2;
  g.fillStyle = '#ebdfc4'; g.fillRect(0, 0, S, S);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const mx = C + sx * R0 * 0.8, my = C + sy * R0 * 0.8;
    curl(g, mx - sx * 120, my, 70, 0, sx, 'rgba(170,120,46,0.9)', 8);
    curl(g, mx, my - sy * 120, 70, 1.5, -sx, 'rgba(170,120,46,0.9)', 8);
    const md = g.createRadialGradient(mx, my, 0, mx, my, 92);
    md.addColorStop(0, '#3b5ea8'); md.addColorStop(1, '#16285a');
    g.fillStyle = md; g.beginPath(); g.arc(mx, my, 92, 0, 7); g.fill();
    g.fillStyle = '#e0b057';
    g.beginPath();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, rr = k % 2 ? 22 : 58; g.lineTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr); }
    g.fill();
  }
  const ring = (r0: number, r1: number, col: string | CanvasGradient) => { g.fillStyle = col; g.beginPath(); g.arc(C, C, r1, 0, Math.PI * 2); g.arc(C, C, r0, 0, Math.PI * 2, true); g.fill(); };
  // drum: pilasters and windows
  ring(R0 * 0.76, R0 * 0.985, '#d9c8a6');
  for (let k = 0; k < 16; k++) {
    const a0 = (k / 16) * Math.PI * 2, a1 = ((k + 1) / 16) * Math.PI * 2, am = (a0 + a1) / 2, w = (a1 - a0) * 0.3;
    const wg = g.createRadialGradient(C, C, R0 * 0.78, C, C, R0 * 0.95);
    wg.addColorStop(0, '#fff6dc'); wg.addColorStop(1, '#bcd2ea');
    g.fillStyle = wg; g.beginPath(); g.arc(C, C, R0 * 0.94, am - w, am + w); g.arc(C, C, R0 * 0.8, am + w, am - w, true); g.fill();
    g.strokeStyle = 'rgba(90,70,40,0.7)'; g.lineWidth = 6; g.stroke();
    g.fillStyle = 'rgba(120,90,50,0.35)'; g.beginPath(); g.arc(C, C, R0 * 0.975, a0 - 0.03, a0 + 0.03); g.arc(C, C, R0 * 0.77, a0 + 0.03, a0 - 0.03, true); g.fill();
  }
  ring(R0 * 0.97, R0 * 0.995, '#c89a48');
  ring(R0 * 0.74, R0 * 0.775, '#c3923f');
  // coffered dome: rings of coffers shrinking towards the lantern, shadowed on their inner edge
  let ro = R0 * 0.735;
  for (let i = 0; i < 6; i++) {
    const ri = ro * 0.8, n = 28;
    ring(ri, ro, '#e9dcc0');
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2 + 0.02, a1 = ((k + 1) / n) * Math.PI * 2 - 0.02, pad = (ro - ri) * 0.14;
      g.fillStyle = '#9a7f58'; g.beginPath(); g.arc(C, C, ro - pad, a0, a1); g.arc(C, C, ri + pad, a1, a0, true); g.fill();
      g.fillStyle = '#d9c7a2'; g.beginPath(); g.arc(C, C, ro - pad * 1.6, a0 + 0.012, a1 - 0.012); g.arc(C, C, ri + pad * 2.4, a1 - 0.012, a0 + 0.012, true); g.fill();
      const am = (a0 + a1) / 2, rm = (ro + ri) / 2;
      g.fillStyle = '#c9963c'; g.beginPath(); g.arc(C + Math.cos(am) * rm, C + Math.sin(am) * rm, (ro - ri) * 0.16, 0, 7); g.fill();
    }
    ro = ri;
  }
  ring(ro * 0.9, ro, '#c3923f');
  const lr = ro * 0.9;
  ring(lr * 0.72, lr, '#d7c39b');
  for (let k = 0; k < 10; k++) {
    const am = (k / 10) * Math.PI * 2, w = 0.16;
    g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(C, C, lr * 0.96, am - w, am + w); g.arc(C, C, lr * 0.76, am + w, am - w, true); g.fill();
  }
  const gl = g.createRadialGradient(C, C, 0, C, C, lr * 0.72);
  gl.addColorStop(0, '#ffffff'); gl.addColorStop(0.5, '#fff1c4'); gl.addColorStop(1, '#f1c36a');
  ring(0, lr * 0.72, gl);
  dove(g, C, C, lr * 0.38);
  return c;
}

/** Leaded window glass: pale amber quarries, a coloured border, a medallion. */
function glassTex(): HTMLCanvasElement {
  const W = 256, H = 512, { c, g } = cnv(W, H), r = rng(61);
  g.fillStyle = '#f4e6c0'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const x = r() * W, y = r() * H, rr = 10 + r() * 30, tint = r();
    g.fillStyle = tint < 0.4 ? 'rgba(236,200,120,0.25)' : tint < 0.7 ? 'rgba(255,255,245,0.3)' : 'rgba(200,214,190,0.2)';
    g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
  }
  g.strokeStyle = '#3a3532'; g.lineWidth = 3;
  for (let k = -12; k <= 24; k++) {
    g.beginPath(); g.moveTo(k * 40, 0); g.lineTo(k * 40 + H, H); g.stroke();
    g.beginPath(); g.moveTo(k * 40, 0); g.lineTo(k * 40 - H, H); g.stroke();
  }
  const bw = 24;
  for (let y = 0; y < H; y += 32) for (const x of [0, W - bw]) { g.fillStyle = (y / 32) % 2 ? '#2a52b8' : '#b8242c'; g.fillRect(x, y, bw, 32); }
  for (let x = 0; x < W; x += 32) for (const y of [0, H - bw]) { g.fillStyle = (x / 32) % 2 ? '#b8242c' : '#2a52b8'; g.fillRect(x, y, 32, bw); }
  g.strokeRect(bw, bw, W - 2 * bw, H - 2 * bw);
  const mx = W / 2, my = H / 2;
  for (let k = 0; k < 12; k++) {
    g.fillStyle = k % 3 === 0 ? '#c2262e' : k % 3 === 1 ? '#2b56c0' : '#e6b43c';
    g.beginPath(); g.moveTo(mx, my); g.arc(mx, my, 62, (k / 12) * Math.PI * 2, ((k + 1) / 12) * Math.PI * 2); g.closePath(); g.fill(); g.stroke();
  }
  g.fillStyle = '#fff2c6'; g.beginPath(); g.arc(mx, my, 22, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.arc(mx, my, 62, 0, 7); g.stroke();
  return c;
}

// ---------------------------------------------------------------- geometry helpers
const _e1 = v3(), _e2 = v3(), _e3 = v3();
/** Raw triangle soup for one material: faces oriented towards a wanted normal, analytic normals where given. */
class Mesher {
  readonly p: number[] = []; readonly n: number[] = []; readonly t: number[] = [];
  private put(q: V, nn: V, uv: number[]) { this.p.push(q.x, q.y, q.z); this.n.push(nn.x, nn.y, nn.z); this.t.push(uv[0], uv[1]); }
  tri(a: V, b: V, c: V, want: V | null, na?: V, nb?: V, nc?: V, ta: number[] = [0, 0], tb: number[] = [1, 0], tc: number[] = [1, 1]) {
    const fn = _e1.subVectors(b, a).cross(_e2.subVectors(c, a));
    if (fn.lengthSq() < 1e-14) return;
    fn.normalize();
    const ref = want ?? (na && nb && nc ? _e3.copy(na).add(nb).add(nc) : null);
    if (ref && fn.dot(ref) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; [tb, tc] = [tc, tb]; fn.negate(); }
    this.put(a, na ?? fn, ta); this.put(b, nb ?? fn, tb); this.put(c, nc ?? fn, tc);
  }
  quad(a: V, b: V, c: V, d: V, want: V | null, uv: number[][] = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    this.tri(a, b, c, want, undefined, undefined, undefined, uv[0], uv[1], uv[2]);
    this.tri(a, c, d, want, undefined, undefined, undefined, uv[0], uv[2], uv[3]);
  }
  /** A (nu x nv) grid from f(u, v) in 0..1, smooth normals from f, faces turned to them. */
  grid(nu: number, nv: number, f: (u: number, v: number) => { p: V; n: V; uv?: number[] }) {
    const pts: { p: V; n: V; uv: number[] }[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const o = f(i / nu, j / nv); pts.push({ p: o.p, n: o.n, uv: o.uv ?? [i / nu, j / nv] }); }
    const at = (i: number, j: number) => pts[j * (nu + 1) + i];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      this.tri(a.p, b.p, c.p, null, a.n, b.n, c.n, a.uv, b.uv, c.uv);
      this.tri(a.p, c.p, d.p, null, a.n, c.n, d.n, a.uv, c.uv, d.uv);
    }
  }
  geo(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    return g;
  }
}

/** A Solomonic (twisted) shaft: a circle whose centre winds round the axis. */
function solomonic(r0: number, amp: number, turns: number, h: number, nu = 18, nv = 72): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) {
    const y = (j / nv) * h, ph = (y / h) * turns * Math.PI * 2, taper = 1 - 0.12 * (y / h);
    for (let i = 0; i <= nu; i++) {
      const a = (i / nu) * Math.PI * 2;
      pos.push(Math.cos(ph) * amp * taper + Math.cos(a) * r0 * taper, y, Math.sin(ph) * amp * taper + Math.sin(a) * r0 * taper);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** An arch moulding: a (radius, depth) profile swept round the upper half circle, axis along z (towards +z). */
function archGeo(profile: [number, number][], seg = 32, from = 0, len = Math.PI): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), seg, Math.PI / 2 + from, len);
  g.rotateX(Math.PI / 2);
  return g;
}

/** Shape helpers in a wall's own (u, y) coordinates. */
function arcPts(cu: number, cy: number, r: number, a0: number, a1: number, n = 18): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; out.push([cu + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}
function shapeOf(pts: [number, number][], holes: [number, number][][] = []): THREE.Shape {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return s;
}
const rect = (u0: number, u1: number, y0: number, y1: number): [number, number][] => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];

// ---------------------------------------------------------------- the build
export async function buildChurchInterior(gfx: ChurchGfx, parent: THREE.Object3D): Promise<ChurchInterior> {
  const { renderer, scene, camera } = gfx;
  const t0 = performance.now();
  stepT = t0; steps.length = 0;
  const { FL, X, XO, Z0, Z1, ZR, SPR, R, RIBS, RIBW, WIN, LUN, CHAPEL, LOFT, PEWS, CX, CA, CZ1, CFL, CSPR, CBAY, ARCH } = IN;

  // ---- textures, a frame apart (no long stall on the way in)
  const T = {} as Record<'red' | 'grey' | 'white' | 'bump' | 'tint' | 'az' | 'floor' | 'cheq' | 'wood' | 'damask' | 'sky' | 'sky2' | 'dome' | 'glass', THREE.Texture>;
  T.red = tex(marble(512, [150, 52, 46], [[178, 80, 66], [110, 30, 30], [196, 120, 100]], [[236, 214, 196], [80, 20, 20], [210, 170, 150]], 11, 26, 2.6)); await nextFrame();
  T.grey = tex(marble(512, [128, 128, 130], [[150, 150, 152], [96, 96, 100]], [[224, 224, 226], [60, 60, 64]], 12, 24, 2.2)); await nextFrame();
  T.white = tex(marble(512, [232, 228, 220], [[244, 242, 236], [214, 208, 198]], [[170, 168, 172], [196, 192, 190]], 13, 18, 1.6)); await nextFrame();
  { const gb = goldBump(); T.bump = tex(gb, false); T.tint = tex(goldTint(gb)); } await nextFrame();
  T.az = tex(azulejo()); T.az.wrapT = THREE.ClampToEdgeWrapping; await nextFrame();
  T.floor = tex(floorTex()); await nextFrame();
  T.cheq = tex(chequerTex()); await nextFrame();
  T.wood = tex(woodTex()); T.damask = tex(damaskTex()); await nextFrame();
  T.sky = tex(skyPaint(71), true, false); await nextFrame();
  T.sky2 = tex(skyPaint(72), true, false); await nextFrame();
  T.dome = tex(domePaint(), true, false); await nextFrame();
  T.glass = tex(glassTex(), true, false); await nextFrame();
  const kt = textures();

  // ---- materials (interior lighting; gold and marble reflect the captured interior)
  const MSM = THREE.MeshStandardMaterial, DS = THREE.DoubleSide;
  const mat = {
    stucco: inner(new MSM({ color: '#e8dcc5', map: kt.plaster, roughness: 0.86 })),
    gold: inner(new MSM({ color: '#e6b257', map: T.tint, metalness: 1, roughness: 0.27, bumpMap: T.bump, bumpScale: 0.45 }), DS),
    goldDeep: inner(new MSM({ color: '#c18a36', map: T.tint, metalness: 1, roughness: 0.38, bumpMap: T.bump, bumpScale: 0.7 }), DS),
    red: inner(new MSM({ map: T.red, roughness: 0.16 }), DS),
    grey: inner(new MSM({ map: T.grey, roughness: 0.2 }), DS),
    white: inner(new MSM({ map: T.white, roughness: 0.15 }), DS),
    az: inner(new MSM({ map: T.az, roughness: 0.07 })),
    floor: inner(new MSM({ map: T.floor, roughness: 0.16 })),
    cheq: inner(new MSM({ map: T.cheq, roughness: 0.1 })),
    wood: inner(new MSM({ map: T.wood, roughness: 0.4 }), DS),
    velvet: inner(new MSM({ map: T.damask, roughness: 0.85 }), DS),
    sky: inner(new MSM({ map: T.sky, roughness: 0.9 })),
    sky2: inner(new MSM({ map: T.sky2, roughness: 0.9 })),
    dome: inner(new MSM({ map: T.dome, roughness: 0.88 })),
    blue: inner(new MSM({ color: '#203d80', roughness: 0.7 })),
    wax: inner(new MSM({ color: '#efe6d2', roughness: 0.5 }), DS),
    silver: inner(new MSM({ color: '#dcdce2', metalness: 1, roughness: 0.2 }), DS),
    glass: inner(new MSM({ color: '#090909', emissive: '#ffffff', emissiveMap: T.glass, emissiveIntensity: 3, roughness: 0.06 })),
    flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6.2, 2.6) }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 3.4, 1.6) }),
  };
  const b = new Batch();
  b.setUV(mat.stucco, 3); b.setUV(mat.gold, 0.38); b.setUV(mat.goldDeep, 0.38);
  b.setUV(mat.red, 1.4); b.setUV(mat.grey, 1.4); b.setUV(mat.white, 1.4);
  b.setUV(mat.floor, 3.2); b.setUV(mat.cheq, 2.4); b.setUV(mat.wood, 1.3); b.setUV(mat.velvet, 0.9);
  for (const m of [mat.az, mat.sky, mat.sky2, mat.dome, mat.glass]) b.setUV(m, 1, true);
  const meshers = new Map<THREE.Material, Mesher>();
  const M3 = (m: THREE.Material) => { let x = meshers.get(m); if (!x) meshers.set(m, (x = new Mesher())); return x; };
  const box = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    b.box(m, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2);
  /** A flat shape in a wall plane: shape x along u = up x normal, y up; front face towards `normal`. */
  const onPlane = (m: THREE.Material, shape: THREE.Shape, origin: V, normal: V, seg = 20) => {
    const u = v3().crossVectors(UP, normal).normalize();
    b.add(m, new THREE.ShapeGeometry(shape, seg), new THREE.Matrix4().makeBasis(u, UP, normal).setPosition(origin));
  };
  const ROSE = lathe([[0, 0], [0.17, 0], [0.2, 0.025], [0.16, 0.05], [0.12, 0.045], [0.08, 0.08], [0.03, 0.1], [0, 0.105]], 12);
  const BALL = new THREE.SphereGeometry(1, 12, 8);
  const qUp = (n: V) => new THREE.Quaternion().setFromUnitVectors(UP, n.clone().normalize());
  const put = (m: THREE.Material, geo: THREE.BufferGeometry, p: V, n: V = UP, s = 1) => b.add(m, geo, new THREE.Matrix4().compose(p, qUp(n), v3(s, s, s)));

  // ---- barrels (axis along z): the nave vault, the chancel's rear vault, arch soffits
  interface Bar { xc: number; yc: number; R: number }
  const P = (B: Bar, th: number, r: number, z: number) => v3(B.xc + Math.cos(th) * r, B.yc + Math.sin(th) * r, z);
  const inw = (th: number) => v3(-Math.cos(th), -Math.sin(th), 0);
  const band = (m: THREE.Material, B: Bar, th0: number, th1: number, z0: number, z1: number, r: number, nth = 4) =>
    M3(m).grid(nth, 1, (u, v) => { const th = th0 + (th1 - th0) * u; return { p: P(B, th, r, z0 + (z1 - z0) * v), n: inw(th), uv: [u, v] }; });
  const ring = (m: THREE.Material, B: Bar, th0: number, th1: number, z: number, r0: number, r1: number, dz: number, nth = 4) =>
    M3(m).grid(nth, 1, (u, v) => ({ p: P(B, th0 + (th1 - th0) * u, r0 + (r1 - r0) * v, z), n: v3(0, 0, dz) }));
  const radial = (m: THREE.Material, B: Bar, th: number, z0: number, z1: number, r0: number, r1: number, k: number) =>
    M3(m).quad(P(B, th, r0, z0), P(B, th, r1, z0), P(B, th, r1, z1), P(B, th, r0, z1), v3(-Math.sin(th), Math.cos(th), 0).multiplyScalar(k));
  /** One stepped coffer: gilded frame and ledge, two steps down, a painted ground and a gilded rosette. */
  const coffer = (B: Bar, th0: number, th1: number, z0: number, z1: number, ground: THREE.Material, f = 0.1, d1 = 0.07, d2 = 0.16, rose = 1) => {
    const ft = f / B.R, f2 = 0.05, f2t = f2 / B.R, nth = 3, gold = mat.gold, step = mat.stucco;
    band(gold, B, th0, th1, z0, z0 + f, B.R, nth); band(gold, B, th0, th1, z1 - f, z1, B.R, nth);
    band(gold, B, th0, th0 + ft, z0 + f, z1 - f, B.R, 1); band(gold, B, th1 - ft, th1, z0 + f, z1 - f, B.R, 1);
    const a0 = th0 + ft, a1 = th1 - ft, e0 = z0 + f, e1 = z1 - f, r1 = B.R + d1, r2 = B.R + d2;
    radial(step, B, a0, e0, e1, B.R, r1, 1); radial(step, B, a1, e0, e1, B.R, r1, -1);
    ring(step, B, a0, a1, e0, B.R, r1, 1, nth); ring(step, B, a0, a1, e1, B.R, r1, -1, nth);
    band(gold, B, a0, a1, e0, e0 + f2, r1, nth); band(gold, B, a0, a1, e1 - f2, e1, r1, nth);
    band(gold, B, a0, a0 + f2t, e0 + f2, e1 - f2, r1, 1); band(gold, B, a1 - f2t, a1, e0 + f2, e1 - f2, r1, 1);
    const c0 = a0 + f2t, c1 = a1 - f2t, g0 = e0 + f2, g1 = e1 - f2;
    radial(step, B, c0, g0, g1, r1, r2, 1); radial(step, B, c1, g0, g1, r1, r2, -1);
    ring(step, B, c0, c1, g0, r1, r2, 1, nth); ring(step, B, c0, c1, g1, r1, r2, -1, nth);
    band(ground, B, c0, c1, g0, g1, r2, nth);
    if (rose > 0) { const th = (th0 + th1) / 2; put(gold, ROSE, P(B, th, r2 - 0.005, (z0 + z1) / 2), inw(th), rose); }
  };
  const NAVE: Bar = { xc: 0, yc: SPR, R };

  // ================= NAVE: floor, linings, chapels, windows =================
  box(mat.floor, -X, X, FL - 0.3, FL, Z1, Z0);
  const lun = (z: number) => {
    let h = 0, zc = 0;
    for (const w of WIN) { const d = z - w; if (Math.abs(d) < LUN) { const y = SPR + Math.sqrt(LUN * LUN - d * d); if (y > h) { h = y; zc = w; } } }
    return { h, zc };
  };
  const WO = { hw: 0.8, y0: 9.15, y1: 11.3 }, WP = { hw: 0.6, y0: 9.25, y1: 11.2 };   // window: lining opening / pane
  for (const s of [-1, 1]) {
    const n = v3(-s, 0, 0), su = s > 0 ? 1 : -1, zu = (z: number) => su * z;   // wall's u coordinate of a z
    const outline: [number, number][] = [[zu(Z1), FL]];
    for (const wc of [...WIN].sort((a, c) => a - c)) {
      const r = CHAPEL.hw;
      outline.push([zu(wc - r), FL], ...arcPts(wc, CHAPEL.spr, r, Math.PI, 0).map(([z, y]) => [zu(z), y] as [number, number]), [zu(wc + r), FL]);
    }
    outline.push([zu(Z0), FL], [zu(Z0), 11.7], [zu(Z1), 11.7]);
    const holes = WIN.map((wc) => rect(zu(wc - WO.hw), zu(wc + WO.hw), WO.y0, WO.y1));
    onPlane(mat.stucco, shapeOf(outline, holes), v3(s * X, 0, 0), n);
    for (const wc of WIN) {
      // chapel recess: back wall, jambs, the arch's soffit
      const r = CHAPEL.hw, xb = s * (XO - 0.01);
      onPlane(mat.stucco, shapeOf([[zu(wc - r), FL], [zu(wc + r), FL], ...arcPts(wc, CHAPEL.spr, r, 0, Math.PI).map(([z, y]) => [zu(z), y] as [number, number])]), v3(xb, 0, 0), n);
      for (const k of [-1, 1]) M3(mat.red).quad(v3(s * X, FL, wc + k * r), v3(xb, FL, wc + k * r), v3(xb, CHAPEL.spr, wc + k * r), v3(s * X, CHAPEL.spr, wc + k * r), v3(0, 0, -k));
      M3(mat.gold).grid(16, 1, (u, v) => {
        const a = Math.PI * u, x = s * X + (xb - s * X) * v;
        return { p: v3(x, CHAPEL.spr + Math.sin(a) * r, wc + Math.cos(a) * r), n: v3(0, -Math.sin(a), -Math.cos(a)) };
      });
      // archivolt, imposts and keystone round the chapel opening
      b.add(mat.gold, archGeo([[r, 0], [r + 0.06, 0.06], [r + 0.16, 0.06], [r + 0.2, 0.12], [r + 0.32, 0.12], [r + 0.34, 0]], 28), new THREE.Matrix4().makeBasis(v3(0, 0, su), UP, v3(-s, 0, 0)).setPosition(s * X, CHAPEL.spr, wc));
      for (const k of [-1, 1]) {
        box(mat.gold, s * X, s * (X - 0.12), CHAPEL.spr - 0.22, CHAPEL.spr, wc + k * (r + 0.02), wc + k * (r + 0.42));
        box(mat.red, s * X, s * (X - 0.08), FL + 0.3, CHAPEL.spr - 0.22, wc + k * (r + 0.04), wc + k * (r + 0.38));
      }
      put(mat.gold, BALL, v3(s * (X - 0.15), CHAPEL.spr + r + 0.22, wc), UP, 0.22);
      // splayed window reveal and the glazing
      const xo = s * X, xp = s * 6.5;
      const A = (hw: number, y: number, x: number, k: number) => v3(x, y, wc + k * hw);
      const q = M3(mat.stucco);
      q.quad(A(WO.hw, WO.y0, xo, -1), A(WO.hw, WO.y0, xo, 1), A(WP.hw, WP.y0, xp, 1), A(WP.hw, WP.y0, xp, -1), UP);
      q.quad(A(WO.hw, WO.y1, xo, -1), A(WO.hw, WO.y1, xo, 1), A(WP.hw, WP.y1, xp, 1), A(WP.hw, WP.y1, xp, -1), v3(0, -1, 0));
      for (const k of [-1, 1]) q.quad(A(WO.hw, WO.y0, xo, k), A(WO.hw, WO.y1, xo, k), A(WP.hw, WP.y1, xp, k), A(WP.hw, WP.y0, xp, k), v3(0, 0, -k));
      M3(mat.glass).quad(A(WP.hw, WP.y0, xp, -1), A(WP.hw, WP.y0, xp, 1), A(WP.hw, WP.y1, xp, 1), A(WP.hw, WP.y1, xp, -1), n, s > 0 ? [[1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]]);
      for (const [y0, y1, za, zb] of [[WO.y0 - 0.12, WO.y0, -WO.hw - 0.12, WO.hw + 0.12], [WO.y1, WO.y1 + 0.12, -WO.hw - 0.12, WO.hw + 0.12], [WO.y0, WO.y1, -WO.hw - 0.12, -WO.hw], [WO.y0, WO.y1, WO.hw, WO.hw + 0.12]])
        box(mat.gold, s * X, s * (X - 0.07), y0, y1, wc + za, wc + zb);
    }
  }
  await nextFrame();

  // ---- azulejo dado (14 cm tiles, 1.82 m) along the nave between the chapels, with a gilded rail on top
  const dado = (x0: number, z0: number, x1: number, z1: number, y0: number, nrm: V) => {
    const len = Math.hypot(x1 - x0, z1 - z0), uw = len / 2.24, o = nrm.clone().multiplyScalar(0.012);
    M3(mat.az).quad(v3(x0, y0, z0).add(o), v3(x1, y0, z1).add(o), v3(x1, y0 + 1.82, z1).add(o), v3(x0, y0 + 1.82, z0).add(o), nrm, [[0, 0], [uw, 0], [uw, 1], [0, 1]]);
    const m = new THREE.Matrix4().makeBasis(v3(x1 - x0, 0, z1 - z0).normalize(), UP, nrm).setPosition((x0 + x1) / 2, y0 + 1.82, (z0 + z1) / 2);
    b.add(mat.gold, new THREE.BoxGeometry(len, 0.07, 0.09), new THREE.Matrix4().multiplyMatrices(m, trs(0, 0.035, 0.03)));
    b.add(mat.grey, new THREE.BoxGeometry(len, 0.16, 0.05), new THREE.Matrix4().multiplyMatrices(m, trs(0, -1.82 + 0.08, 0.02)));
  };
  for (const s of [-1, 1]) {
    const segs = [[Z1, WIN[1] - CHAPEL.hw - 0.45], [WIN[1] + CHAPEL.hw + 0.45, WIN[0] - CHAPEL.hw - 0.45], [WIN[0] + CHAPEL.hw + 0.45, Z0]];
    for (const [za, zb] of segs) dado(s * X, za, s * X, zb, FL, v3(-s, 0, 0));
  }
  for (const s of [-1, 1]) dado(s * X, Z0, s * (IN.DOOR.hw + 0.55), Z0, FL, v3(0, 0, -1));

  // ---- pilasters: grey marble pedestals, red marble shafts with gilded panels, gilded capitals
  const pilaster = (x: number, z: number, s: number, y0: number, yTop: number, w = 1.1, d = 0.35) => {
    const xi = (k: number) => x - s * k;   // k metres into the room from the wall face x
    const pedTop = y0 + 1.5, capH = 0.7, sh0 = pedTop + 0.12, sh1 = yTop - capH;
    box(mat.grey, x, xi(d + 0.1), y0, pedTop, z - w / 2 - 0.1, z + w / 2 + 0.1);
    box(mat.gold, x, xi(d + 0.15), y0, y0 + 0.12, z - w / 2 - 0.14, z + w / 2 + 0.14);
    box(mat.gold, x, xi(d + 0.14), pedTop - 0.1, pedTop + 0.02, z - w / 2 - 0.13, z + w / 2 + 0.13);
    box(mat.grey, x, xi(d + 0.05), pedTop + 0.02, sh0, z - w / 2 - 0.05, z + w / 2 + 0.05);
    box(mat.red, x, xi(d), sh0, sh1, z - w / 2, z + w / 2);
    const fx = xi(d + 0.015), ix = 0.16;
    for (const [za, zb, ya, yb] of [[-w / 2 + ix, w / 2 - ix, sh0 + 0.2, sh0 + 0.26], [-w / 2 + ix, w / 2 - ix, sh1 - 0.26, sh1 - 0.2], [-w / 2 + ix, -w / 2 + ix + 0.06, sh0 + 0.2, sh1 - 0.2], [w / 2 - ix - 0.06, w / 2 - ix, sh0 + 0.2, sh1 - 0.2]])
      box(mat.gold, xi(d - 0.01), fx, ya, yb, z + za, z + zb);
    // capital: necking, bell with leaves and corner volutes, abacus
    box(mat.gold, x, xi(d + 0.04), sh1, sh1 + 0.08, z - w / 2 - 0.03, z + w / 2 + 0.03);
    const bell = new THREE.CylinderGeometry(0.75, 0.55, 0.46, 4, 1);
    bell.rotateY(Math.PI / 4); bell.scale((d + 0.1) / 0.75, 1, (w * 0.62) / 0.75);
    b.add(mat.gold, bell, trs(x, sh1 + 0.31, z));
    for (const k of [-1, 1]) {
      b.add(mat.gold, new THREE.TorusGeometry(0.09, 0.03, 6, 12), trs(xi(d + 0.08), sh1 + 0.47, z + k * (w / 2 - 0.02), Math.PI / 2));
      put(mat.gold, BALL, v3(xi(d + 0.06), sh1 + 0.22, z + k * 0.22), UP, 0.08);
    }
    put(mat.gold, BALL, v3(xi(d + 0.08), sh1 + 0.25, z), UP, 0.1);
    box(mat.gold, x, xi(d + 0.16), yTop - 0.16, yTop, z - w / 2 - 0.12, z + w / 2 + 0.12);
  };
  for (const s of [-1, 1]) for (const z of RIBS) pilaster(s * X, z, s, FL, 7.75, RIBW * 2, 0.35);

  // ---- entablature round the nave (architrave, frieze, dentils, cornice), broken forward over the pilasters
  const ENT: [number, number, number, THREE.Material][] = [
    [7.75, 0.1, 0.1, mat.gold], [7.85, 0.14, 0.13, mat.stucco], [7.99, 0.06, 0.16, mat.gold], [8.05, 0.4, 0.08, mat.red],
    [8.45, 0.07, 0.18, mat.gold], [8.52, 0.1, 0.22, mat.stucco], [8.62, 0.08, 0.34, mat.gold], [8.7, 0.18, 0.5, mat.stucco], [8.88, 0.12, 0.56, mat.gold],
  ];
  const entRun = (s: number, za: number, zb: number, extra = 0) => {
    for (const [y, h, p, m] of ENT) box(m, s * X, s * (X - p - extra), y, y + h, za, zb);
    for (let z = za + 0.1; z < zb - 0.05; z += 0.2) box(mat.gold, s * (X - extra), s * (X - 0.3 - extra), 8.52, 8.62, z - 0.045, z + 0.045);
  };
  const entAcross = (z: number, nz: number, xa: number, xb: number, extra = 0) => {
    for (const [y, h, p, m] of ENT) box(m, xa, xb, y, y + h, z, z + nz * (p + extra));
    for (let x = xa + 0.1; x < xb - 0.05; x += 0.2) box(mat.gold, x - 0.045, x + 0.045, 8.52, 8.62, z + nz * extra, z + nz * (0.3 + extra));
  };
  for (const s of [-1, 1]) {
    entRun(s, Z1, Z0);
    for (const z of RIBS) entRun(s, z - RIBW - 0.12, z + RIBW + 0.12, 0.35);
  }
  for (const [xa, xb] of [[-X, -1.3], [1.3, X]]) entAcross(Z0, -1, xa, xb);
  for (const [xa, xb] of [[-X, CX - ARCH.hw - 0.95], [CX + ARCH.hw + 0.95, X]]) entAcross(Z1, 1, xa, xb);
  await nextFrame();

  // ================= NAVE VAULT =================
  const TA = Math.PI / 6, TB = Math.PI - TA, NC = 10, dth = (TB - TA) / NC;
  // lower zone (from the cornice to the coffers), the lunettes cutting in over the windows
  for (const s of [-1, 1]) {
    M3(mat.stucco).grid(12, 161, (u, v) => {
      const th = s > 0 ? u * TA : Math.PI - u * TA, z = Z1 + v * (Z0 - Z1), L = lun(z);
      let y = SPR + R * Math.sin(th), n = inw(th);
      if (L.h > y) { y = L.h; n = v3(0, -(y - SPR), -(z - L.zc)).normalize(); }
      return { p: v3(R * Math.cos(th), y, z), n };
    });
    for (const wc of WIN) {
      const groin: V[] = [], edge: V[] = [];
      for (let k = 0; k <= 24; k++) {
        const z = wc - LUN + 0.02 + ((2 * LUN - 0.04) * k) / 24, L = lun(z).h, xg = Math.sqrt(Math.max(0, R * R - (L - SPR) ** 2));
        groin.push(v3(s * (xg - 0.03), L - 0.02, z)); edge.push(v3(s * (X - 0.04), L - 0.03, z));
      }
      b.add(mat.gold, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(groin), 40, 0.045, 6));
      b.add(mat.gold, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 40, 0.06, 6));
    }
    const zm = (Z0 + Z1) / 2, cyl = new THREE.CylinderGeometry(0.075, 0.075, Z0 - Z1, 8);
    cyl.rotateX(Math.PI / 2);
    const cp = P(NAVE, s > 0 ? TA : TB, R - 0.05, zm);
    b.add(mat.gold, cyl, trs(cp.x, cp.y, cp.z));
  }
  // coffered fields between the ribs; a painted sky panel in an oval gilt frame over each window bay
  const fields = [{ z0: -6.45, z1: -1.8, oval: null as THREE.Material | null }, { z0: -13.05, z1: -7.55, oval: mat.sky }, { z0: -19.65, z1: -14.15, oval: mat.sky2 }];
  for (const F of fields) {
    const nz = 4, dz = (F.z1 - F.z0) / nz;
    for (let j = 0; j < nz; j++) for (let i = 0; i < NC; i++) {
      if (F.oval && i >= 3 && i <= 6) continue;
      coffer(NAVE, TA + i * dth, TA + (i + 1) * dth, F.z0 + j * dz, F.z0 + (j + 1) * dz, mat.stucco);
    }
    if (F.oval) {
      const p0 = TA + 3 * dth, p1 = TA + 7 * dth, zc = (F.z0 + F.z1) / 2, tc = (p0 + p1) / 2;
      band(F.oval, NAVE, p0, p1, F.z0, F.z1, R + 0.02, 24);
      band(mat.gold, NAVE, p0, p1, F.z0, F.z0 + 0.1, R, 12); band(mat.gold, NAVE, p0, p1, F.z1 - 0.1, F.z1, R, 12);
      for (const ov of [{ a: 2.22, c: 2.6, t: 0.1 }, { a: 2.08, c: 2.45, t: 0.045 }]) {
        const pts: V[] = [];
        for (let k = 0; k < 64; k++) { const f = (k / 64) * Math.PI * 2; pts.push(P(NAVE, tc + (ov.a / R) * Math.cos(f), R - 0.02, zc + ov.c * Math.sin(f))); }
        b.add(mat.gold, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, ov.t, 8, true));
      }
      for (const [ta, zz] of [[tc + 2.3 / R, zc], [tc - 2.3 / R, zc], [tc, zc + 2.68], [tc, zc - 2.68]]) put(mat.gold, BALL, P(NAVE, ta, R - 0.03, zz), UP, 0.17);
    }
  }
  // gilded transverse ribs (the last one runs into the arch wall), and the band along the facade wall
  const rib = (za: number, zb: number, depth = 0.22) => {
    const r = R - depth;
    band(mat.gold, NAVE, 0, Math.PI, za, zb, r, 48);
    ring(mat.gold, NAVE, 0, Math.PI, za, r, R + 0.02, -1, 48);
    ring(mat.gold, NAVE, 0, Math.PI, zb, r, R + 0.02, 1, 48);
    for (const z of [za + 0.06, zb - 0.06]) b.add(mat.goldDeep, new THREE.TorusGeometry(r - 0.01, 0.04, 6, 64, Math.PI), trs(0, SPR, z));
    for (let k = 1; k < 12; k++) { const th = (k / 12) * Math.PI; put(mat.goldDeep, ROSE, P(NAVE, th, r - 0.004, (za + zb) / 2), inw(th), 1.1); }
  };
  rib(RIBS[0] - RIBW, RIBS[0] + RIBW); rib(RIBS[1] - RIBW, RIBS[1] + RIBW); rib(Z1, RIBS[2] + RIBW);
  rib(-1.8, Z0, 0.1);
  await nextFrame();

  // ---- end walls under the vault: the facade (door, window) and the triumphal arch wall
  {
    const dw = IN.DOOR.hw, outline: [number, number][] = [[-X, FL], [-dw, FL], [-dw, IN.DOOR.y1], [dw, IN.DOOR.y1], [dw, FL], [X, FL], [X, SPR], ...arcPts(0, SPR, R, 0, Math.PI, 36).slice(1)];
    onPlane(mat.stucco, shapeOf(outline, [rect(-0.9, 0.9, 8.3, 11.55)]), v3(0, 0, Z0 - 0.005), v3(0, 0, -1));
    M3(mat.glass).quad(v3(0.9, 8.3, Z0 - 0.01), v3(-0.9, 8.3, Z0 - 0.01), v3(-0.9, 11.55, Z0 - 0.01), v3(0.9, 11.55, Z0 - 0.01), v3(0, 0, -1));
    for (const [x0, x1, y0, y1] of [[-1.15, 1.15, 8.05, 8.3], [-1.15, 1.15, 11.55, 11.8], [-1.15, -0.9, 8.3, 11.55], [0.9, 1.15, 8.3, 11.55]]) box(mat.gold, x0, x1, y0, y1, Z0 - 0.3, Z0);
    // the door's inner frame: marble jambs, gilded lintel with a cartouche
    for (const k of [-1, 1]) box(mat.grey, k * dw, k * (dw + 0.4), FL, IN.DOOR.y1 + 0.3, Z0 - 0.14, Z0);
    box(mat.gold, -dw - 0.5, dw + 0.5, IN.DOOR.y1 + 0.3, IN.DOOR.y1 + 0.55, Z0 - 0.22, Z0);
    put(mat.gold, BALL, v3(0, IN.DOOR.y1 + 0.9, Z0 - 0.12), UP, 0.3);
  }
  {
    const ah = ARCH.hw, outline: [number, number][] = [[-X, FL], [CX - ah, FL], [CX - ah, ARCH.spr], ...arcPts(CX, ARCH.spr, ah, Math.PI, 0, 28).slice(1, -1), [CX + ah, ARCH.spr], [CX + ah, FL], [X, FL], [X, SPR], ...arcPts(0, SPR, R, 0, Math.PI, 36).slice(1)];
    onPlane(mat.stucco, shapeOf(outline), v3(0, 0, Z1 + 0.005), v3(0, 0, 1));
    // archivolt, jambs, pilasters, imposts, keystone; the coffered soffit through the wall
    b.add(mat.gold, archGeo([[ah, 0], [ah, 0.05], [ah + 0.12, 0.05], [ah + 0.16, 0.14], [ah + 0.34, 0.14], [ah + 0.38, 0.22], [ah + 0.52, 0.22], [ah + 0.56, 0]], 40), trs(CX, ARCH.spr, Z1));
    for (const k of [-1, 1]) {
      const xj = CX + k * (ah - 0.012);   // just in front of the shell's own reveal
      M3(mat.red).quad(v3(xj, FL, Z1), v3(xj, FL, ZR), v3(xj, ARCH.spr, ZR), v3(xj, ARCH.spr, Z1), v3(-k, 0, 0));
      box(mat.red, CX + k * (ah + 0.05), CX + k * (ah + 0.95), FL, ARCH.spr - 0.3, Z1, Z1 + 0.18);
      box(mat.gold, CX + k * (ah - 0.05), CX + k * (ah + 1.05), ARCH.spr - 0.3, ARCH.spr, Z1, Z1 + 0.3);
      box(mat.grey, CX + k * (ah + 0.02), CX + k * (ah + 0.98), FL, FL + 1.3, Z1, Z1 + 0.26);
    }
    const SOF: Bar = { xc: CX, yc: ARCH.spr, R: ah };
    for (let i = 0; i < 7; i++) coffer(SOF, (i / 7) * Math.PI, ((i + 1) / 7) * Math.PI, ZR, Z1, mat.blue, 0.07, 0.05, 0.1, 0.8);
    // keystone cartouche and the royal arms of Portugal over the arch
    const ky = ARCH.spr + ah;
    box(mat.gold, CX - 0.35, CX + 0.35, ky - 0.1, ky + 0.75, Z1, Z1 + 0.32);
    put(mat.gold, BALL, v3(CX, ky + 0.4, Z1 + 0.34), UP, 0.22);
    const ay = 12.35, az = Z1 + 0.06;
    const shield = new THREE.Shape();
    shield.moveTo(-0.62, 0.75); shield.lineTo(0.62, 0.75); shield.lineTo(0.62, -0.25);
    shield.quadraticCurveTo(0.6, -0.72, 0, -0.85); shield.quadraticCurveTo(-0.6, -0.72, -0.62, -0.25); shield.closePath();
    b.add(mat.red, new THREE.ExtrudeGeometry(shield, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), trs(CX, ay, az));
    b.add(mat.white, new THREE.ExtrudeGeometry(shield, { depth: 0.06, bevelEnabled: false }), new THREE.Matrix4().multiplyMatrices(trs(CX, ay + 0.05, az + 0.12), new THREE.Matrix4().makeScale(0.78, 0.8, 1)));
    for (const [qx, qy] of [[0, 0.3], [-0.26, 0.05], [0, 0.05], [0.26, 0.05], [0, -0.2]]) box(mat.blue, CX + qx - 0.08, CX + qx + 0.08, ay + qy - 0.1, ay + qy + 0.1, az + 0.17, az + 0.21);
    for (let k = 0; k < 7; k++) {
      const a = Math.PI * 0.95 - (k / 6) * Math.PI * 0.9 - Math.PI / 2, px = Math.sin(a + Math.PI / 2) * 0.56, py = k === 3 ? -0.72 : 0.62 - Math.abs(k - 3) * 0.38;
      box(mat.gold, CX + px - 0.05, CX + px + 0.05, ay + py - 0.06, ay + py + 0.06, az + 0.14, az + 0.2);
    }
    b.add(mat.gold, lathe([[0.55, 0], [0.6, 0.08], [0.5, 0.2], [0.55, 0.32], [0.3, 0.34], [0, 0.36]], 16), trs(CX, ay + 0.8, az + 0.1, 0, 1, 1, 0.35));
    for (let k = 0; k < 5; k++) { const a = (k / 4) * Math.PI; put(mat.gold, BALL, v3(CX + Math.cos(a) * 0.5, ay + 1.2 + Math.sin(a) * 0.16, az + 0.12), UP, 0.07); }
    put(mat.gold, BALL, v3(CX, ay + 1.42, az + 0.12), UP, 0.1);
    for (const k of [-1, 1]) for (let j = 0; j < 4; j++) b.add(mat.gold, new THREE.TorusGeometry(0.28 - j * 0.04, 0.045, 6, 14, Math.PI * 1.3), trs(CX + k * (0.85 + j * 0.18), ay - 0.2 + j * 0.32, az + 0.08, 0, 1, 1, 1, 0, k > 0 ? -0.4 : Math.PI + 0.4));
  }
  await nextFrame();

  // ================= CHANCEL =================
  box(mat.cheq, CX - CA, CX + CA, CFL - 0.4, CFL, CZ1, Z1);
  for (let k = 0; k < 3; k++) box(mat.grey, CX - ARCH.hw - 0.6, CX + ARCH.hw + 0.6, FL, FL + ((k + 1) * (CFL - FL)) / 3, Z1, Z1 + 1.1 - k * 0.37);
  const zcS = (ZR + CBAY) / 2, aS = CA, RS = Math.SQRT2 * CA;
  for (const s of [-1, 1]) {
    // side walls: under the sail vault's wall arch, the window in it; the sacristy door on the epistle side
    const su = s > 0 ? 1 : -1, zu = (z: number) => su * z, xw = CX + s * (CA - 0.005);
    const outline: [number, number][] = [[zu(ZR), CFL]];
    if (s > 0) outline.push([zu(-32.9), CFL], [zu(-32.9), 3.4], [zu(-34.2), 3.4], [zu(-34.2), CFL]);
    outline.push([zu(CZ1), CFL], [zu(CZ1), CSPR], [zu(CBAY), CSPR], ...arcPts(zcS, CSPR, aS, Math.PI, 0, 30).slice(1).map(([z, y]) => [zu(z), y] as [number, number]));
    onPlane(mat.stucco, shapeOf(outline, [rect(zu(-26.8 - 0.7), zu(-26.8 + 0.7), 9.2, 11.1)]), v3(xw, 0, 0), v3(-s, 0, 0));
    const xg = CX + s * (CA - 0.02);
    M3(mat.glass).quad(v3(xg, 9.3, -27.35), v3(xg, 9.3, -26.25), v3(xg, 11.0, -26.25), v3(xg, 11.0, -27.35), v3(-s, 0, 0));
    for (const [y0, y1, za, zb] of [[9.1, 9.3, -27.55, -26.05], [11.0, 11.2, -27.55, -26.05], [9.3, 11.0, -27.55, -27.35], [9.3, 11.0, -26.25, -26.05]]) box(mat.gold, xw, xw - s * 0.12, y0, y1, za, zb);
    // azulejo dado and the gilded choir stalls along the sail bay
    if (s > 0) {
      dado(xw, ZR, xw, -32.75, CFL, v3(-s, 0, 0)); dado(xw, -34.35, xw, CZ1, CFL, v3(-s, 0, 0));
      box(mat.wood, xw - 0.045, xw - 0.008, CFL, 3.4, -34.2, -32.9);
      for (const [y0, y1] of [[CFL + 0.25, 1.9], [2.1, 3.2]]) box(mat.wood, xw - 0.07, xw - 0.04, y0, y1, -34.0, -33.1);
      for (const [y0, y1, za, zb] of [[3.4, 3.62, -34.4, -32.7], [CFL, 3.4, -34.4, -34.2], [CFL, 3.4, -32.9, -32.7]]) box(mat.grey, xw, xw - 0.1, y0, y1, za, zb);
      put(mat.gold, BALL, v3(xw - 0.06, 3.85, -33.55), UP, 0.2);
    } else dado(xw, ZR, xw, CZ1, CFL, v3(-s, 0, 0));
    const xs = CX + s * CA;
    box(mat.wood, xs, xs - s * 0.7, CFL, CFL + 0.48, -30.4, -23.0);
    box(mat.wood, xs, xs - s * 0.12, CFL + 0.48, CFL + 2.3, -30.4, -23.0);
    box(mat.wood, xs, xs - s * 0.75, CFL + 0.42, CFL + 0.5, -30.4, -23.0);
    for (let z = -30.4; z <= -23.0 + 1e-6; z += 0.74) box(mat.wood, xs, xs - s * 0.7, CFL + 0.48, CFL + 1.0, z - 0.04, z + 0.04);
    box(mat.gold, xs, xs - s * 0.2, CFL + 2.3, CFL + 2.48, -30.5, -22.9);
    for (let z = -30.4; z <= -23.0 + 1e-6; z += 1.48) put(mat.gold, BALL, v3(xs - s * 0.1, CFL + 2.6, z), UP, 0.1);
    // tribune over the stalls: a gilded balcony before a curtained opening
    box(mat.velvet, xw, xw - s * 0.02, 4.6, 6.45, -28.3, -24.9);
    box(mat.gold, xw, xw - s * 0.58, 4.5, 4.62, -28.6, -24.6);
    box(mat.goldDeep, xw, xw - s * 0.5, 4.3, 4.5, -28.5, -24.7);
    box(mat.gold, xw - s * 0.42, xw - s * 0.6, 5.52, 5.62, -28.6, -24.6);
    for (const z of [-28.2, -26.6, -25.0]) for (let j = 0; j < 3; j++) b.add(mat.gold, new THREE.TorusGeometry(0.16 - j * 0.04, 0.035, 5, 10, Math.PI), trs(xw - s * (0.18 + j * 0.06), 4.15 - j * 0.12, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1, 1, 1, 0, Math.PI));
    for (let z = -28.4; z <= -24.75; z += 0.25) b.add(mat.gold, lathe([[0.05, 0], [0.07, 0.15], [0.04, 0.45], [0.07, 0.75], [0.05, 0.93]], 8), trs(xw - s * 0.5, 4.62, z));
    for (const k of [-28.75, -24.45]) box(mat.gold, xw, xw - s * 0.18, 4.45, 6.75, k - 0.15, k + 0.15);
    box(mat.gold, xw, xw - s * 0.25, 6.45, 6.75, -28.9, -24.3);
    // chancel pilasters and entablature
    for (const z of [ZR - 0.45, CBAY, CZ1 + 0.45]) pilaster(xs, z, s, CFL, 6.9, 0.8, 0.25);
    for (const [y, h, p, m] of ENT) box(m, xs, xs - s * (p * 0.8), y - 0.95, y - 0.95 + h, CZ1, ZR);
  }
  // rear wall (behind the retablo) and the arch wall's chancel face
  onPlane(mat.stucco, shapeOf([[CX - CA, CFL], [CX + CA, CFL], [CX + CA, CSPR], ...arcPts(CX, CSPR, CA, 0, Math.PI, 30).slice(1)]), v3(0, 0, CZ1 + 0.005), v3(0, 0, 1));
  {
    const ah = ARCH.hw, ol: [number, number][] = [[CX - CA, CFL], [CX - ah, CFL], [CX - ah, ARCH.spr], ...arcPts(CX, ARCH.spr, ah, Math.PI, 0, 28).slice(1, -1), [CX + ah, ARCH.spr], [CX + ah, CFL], [CX + CA, CFL], [CX + CA, CSPR], ...arcPts(CX, CSPR, CA, 0, Math.PI, 30).slice(1)];
    onPlane(mat.stucco, shapeOf(ol.map(([x, y]) => [-x, y] as [number, number])), v3(0, 0, ZR - 0.005), v3(0, 0, -1));
    b.add(mat.gold, archGeo([[ah, 0], [ah + 0.1, 0.08], [ah + 0.3, 0.08], [ah + 0.34, 0]], 36), new THREE.Matrix4().makeBasis(v3(-1, 0, 0), UP, v3(0, 0, -1)).setPosition(CX, ARCH.spr, ZR));
  }
  // the sail vault, painted as a cupola, with a gilded ring and medallion frames
  M3(mat.dome).grid(40, 40, (u, v) => {
    const dx = (u * 2 - 1) * aS, dz = (v * 2 - 1) * aS, h = Math.sqrt(Math.max(0, RS * RS - dx * dx - dz * dz));
    return { p: v3(CX + dx, CSPR + h, zcS + dz), n: v3(-dx, -h, -dz).normalize(), uv: [u, 1 - v] };
  });
  {
    const tr = new THREE.TorusGeometry(aS - 0.04, 0.09, 8, 72);
    tr.rotateX(Math.PI / 2);
    b.add(mat.gold, tr, trs(CX, CSPR + aS - 0.06, zcS));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const dx = sx * aS * 0.8, dz = sz * aS * 0.8, h = Math.sqrt(RS * RS - dx * dx - dz * dz), nn = v3(-dx, -h, -dz).normalize();
      const tg = new THREE.TorusGeometry(0.5, 0.06, 6, 28);
      b.add(mat.gold, tg, new THREE.Matrix4().compose(v3(CX + dx, CSPR + h, zcS + dz).addScaledVector(nn, 0.03), new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), nn), v3(1, 1, 1)));
    }
  }
  // the rear barrel: blue coffers with gilded frames; the transverse arch between the bays
  const CHB: Bar = { xc: CX, yc: CSPR, R: CA };
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) coffer(CHB, (i / 8) * Math.PI, ((i + 1) / 8) * Math.PI, CZ1 + (j * (CBAY - CZ1)) / 3, CZ1 + ((j + 1) * (CBAY - CZ1)) / 3, mat.blue, 0.08, 0.06, 0.13, 0.8);
  {
    const r = CA - 0.2;
    band(mat.gold, CHB, 0, Math.PI, CBAY - 0.3, CBAY + 0.3, r, 40);
    ring(mat.gold, CHB, 0, Math.PI, CBAY - 0.3, r, CA + 0.02, -1, 40);
    ring(mat.gold, CHB, 0, Math.PI, CBAY + 0.3, r, CA + 0.02, 1, 40);
    for (let k = 1; k < 10; k++) { const th = (k / 10) * Math.PI; put(mat.goldDeep, ROSE, P(CHB, th, r - 0.004, CBAY), inw(th), 0.9); }
  }
  await nextFrame();

  // ================= HIGH ALTAR AND RETABLO =================
  const flames: THREE.BufferGeometry[] = [];
  const candle = (x: number, y: number, z: number, h = 0.32, r = 0.025) => {
    b.cyl(mat.wax, r, r, h, x, y, z, 8);
    const f = new THREE.SphereGeometry(1, 8, 6);
    f.scale(0.018, 0.05, 0.018); f.translate(x, y + h + 0.045, z);
    flames.push(f);
  };
  const candlestick = (x: number, y: number, z: number, s = 1, m: THREE.Material = mat.silver) => {
    b.add(m, lathe([[0.13, 0], [0.12, 0.04], [0.05, 0.08], [0.035, 0.2], [0.06, 0.26], [0.03, 0.32], [0.028, 0.5], [0.055, 0.56], [0.03, 0.62], [0.07, 0.66], [0.07, 0.68], [0, 0.69]], 12), trs(x, y, z, 0, s, s, s));
    candle(x, y + 0.69 * s, z, 0.34 * s, 0.024 * s);
  };
  {
    const zb = CZ1 + 0.005, zf = -34.0, w = 4.0;
    // platform, altar (gilt frontal with a damask panel, marble mensa, lace cloth), gradines, tabernacle
    box(mat.grey, CX - 2.7, CX + 2.7, CFL, CFL + 0.2, -31.9, zb);
    box(mat.gold, CX - 1.5, CX + 1.5, CFL + 0.2, CFL + 1.15, zf, -32.6);
    box(mat.velvet, CX - 0.9, CX + 0.9, CFL + 0.35, CFL + 1.0, -32.6, -32.57);
    box(mat.white, CX - 1.6, CX + 1.6, CFL + 1.15, CFL + 1.25, zf - 0.02, -32.52);
    box(mat.wax, CX - 1.62, CX + 1.62, CFL + 1.25, CFL + 1.27, zf, -32.5);
    box(mat.gold, CX - 1.55, CX + 1.55, CFL + 1.25, CFL + 1.55, -34.6, zf);
    box(mat.gold, CX - 1.45, CX + 1.45, CFL + 1.55, CFL + 1.8, -34.9, -34.3);
    box(mat.gold, CX - 0.42, CX + 0.42, CFL + 1.55, CFL + 2.45, -34.75, -34.1);
    b.add(mat.gold, lathe([[0.42, 0], [0.3, 0.2], [0.12, 0.35], [0.06, 0.48], [0, 0.5]], 16), trs(CX, CFL + 2.45, -34.42, 0, 1, 1, 0.8));
    box(mat.goldDeep, CX - 0.2, CX + 0.2, CFL + 1.75, CFL + 2.25, -34.1, -34.08);
    for (const k of [-1.25, -0.85, -0.55, 0.55, 0.85, 1.25]) candlestick(CX + k, CFL + 1.8, -34.6, 0.95 + (Math.abs(k) < 1 ? 0.15 : 0));
    for (const k of [-1, 1]) candlestick(CX + k * 2.25, CFL + 0.2, -32.3, 2.2, mat.gold);
    // the retablo's base (embasamento): gilt with red marble panels, pedestals under the columns
    box(mat.gold, CX - w, CX + w, CFL, 3.0, zb, -34.7);
    for (const k of [-1, 1]) for (const [x0, x1] of [[1.7, 2.1], [2.9, 3.4]]) box(mat.red, CX + k * x0, CX + k * x1, CFL + 0.5, 2.6, -34.69, -34.66);
    const colX = [1.7, 3.15];
    for (const k of [-1, 1]) for (const cxk of colX) {
      const x = CX + k * cxk;
      box(mat.gold, x - 0.36, x + 0.36, CFL, 3.1, -34.95, -34.1);
      box(mat.gold, x - 0.42, x + 0.42, 3.0, 3.18, -35.0, -34.04);
      b.add(mat.gold, lathe([[0.3, 0], [0.32, 0.06], [0.26, 0.12], [0.27, 0.2], [0.22, 0.24]], 16), trs(x, 3.18, -34.52));
      b.add(mat.gold, solomonic(0.17, 0.075, 3.5, 4.4), trs(x, 3.42, -34.52));
      b.add(mat.gold, lathe([[0.18, 0], [0.22, 0.05], [0.2, 0.08], [0.24, 0.22], [0.32, 0.42], [0.36, 0.46], [0.36, 0.5]], 16), trs(x, 7.82, -34.52));
      box(mat.gold, x - 0.4, x + 0.4, 8.32, 8.44, -34.92, -34.12);
      for (let t = 0; t < 4; t++) put(mat.goldDeep, BALL, v3(x + Math.cos(t * 1.57 + 0.78) * 0.22, 8.02, -34.52 + Math.sin(t * 1.57 + 0.78) * 0.22), UP, 0.07);
    }
    // back panels between and beside the columns, carved (deep gilt) with red marble insets
    box(mat.goldDeep, CX - w, CX + w, 3.0, 8.44, zb, -35.2);
    for (const k of [-1, 1]) {
      // side niches between the column pairs: shell-headed, a pedestal (the statues come with the models)
      const nx = CX + k * 2.42;
      box(mat.velvet, nx - 0.42, nx + 0.42, 3.6, 6.1, -35.2, -35.17);
      b.add(mat.gold, archGeo([[0.42, 0], [0.5, 0.08], [0.56, 0]], 16), trs(nx, 6.1, -35.2));
      const shell = new THREE.SphereGeometry(0.42, 16, 8, 0, Math.PI, 0, Math.PI / 2);
      shell.rotateX(-Math.PI / 2); shell.rotateZ(Math.PI);
      b.add(mat.gold, shell, trs(nx, 6.1, -35.18, 0, 1, 1, 0.7));
      box(mat.gold, nx - 0.32, nx + 0.32, 3.4, 3.62, -35.2, -34.85);
      b.add(mat.gold, lathe([[0.32, 0], [0.18, 0.12], [0.1, 0.3], [0, 0.36]], 12), trs(nx, 3.4, -35.0, 0, 1, -1, 1));
    }
    // central camarim: arched, red damask, the stepped throne with the monstrance; drapes and canopy
    const ch = 1.25, cs = 5.95;
    box(mat.velvet, CX - ch, CX + ch, 3.0, cs + ch, zb, -35.3);
    for (const k of [-1, 1]) box(mat.gold, CX + k * ch, CX + k * (ch + 0.14), 3.0, cs, -35.3, -34.85);
    b.add(mat.gold, archGeo([[ch, 0], [ch + 0.06, 0.2], [ch + 0.16, 0.2], [ch + 0.2, 0.45], [ch + 0.3, 0.45], [ch + 0.34, 0]], 30), trs(CX, cs, -35.3));
    for (let k = 0; k < 6; k++) {
      const hw = 1.05 - k * 0.16, d0 = -35.25, d1 = -34.35 - (5 - k) * 0.02 - k * 0.12, y0 = 3.0 + k * 0.33;
      box(mat.gold, CX - hw, CX + hw, y0, y0 + 0.33, d0, d1);
      box(mat.goldDeep, CX - hw - 0.03, CX + hw + 0.03, y0 + 0.27, y0 + 0.33, d0, d1 + 0.03);
    }
    {
      const my = 3.0 + 6 * 0.33, mz = -34.95;
      b.add(mat.gold, lathe([[0.2, 0], [0.18, 0.05], [0.07, 0.12], [0.04, 0.3], [0.08, 0.36], [0.03, 0.42], [0.03, 0.55]], 14), trs(CX, my, mz));
      const disc = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 20); disc.rotateX(Math.PI / 2);
      b.add(mat.glow, disc, trs(CX, my + 0.85, mz));
      for (let k = 0; k < 32; k++) {
        const a = (k / 32) * Math.PI * 2, L = k % 2 ? 0.36 : 0.52;
        b.add(mat.gold, new THREE.BoxGeometry(0.025, L, 0.02), trs(CX + Math.cos(a) * (0.17 + L / 2), my + 0.85 + Math.sin(a) * (0.17 + L / 2), mz, 0, 1, 1, 1, 0, a - Math.PI / 2));
      }
      const tq = new THREE.TorusGeometry(0.17, 0.03, 6, 24);
      b.add(mat.gold, tq, trs(CX, my + 0.85, mz));
      box(mat.gold, CX - 0.015, CX + 0.015, my + 1.37, my + 1.6, mz - 0.015, mz + 0.015);
      box(mat.gold, CX - 0.07, CX + 0.07, my + 1.5, my + 1.53, mz - 0.015, mz + 0.015);
    }
    for (const k of [-1, 1]) {
      // drapes held back to the sides
      M3(mat.velvet).grid(14, 18, (u, v) => {
        const yy = cs + ch - 0.1 - v * 3.2, pull = Math.pow(v, 1.6) * 0.45, x = CX + k * (ch - 0.05 - u * (0.75 - pull)), fold = Math.sin(u * Math.PI * 7) * 0.05 * (1 - v * 0.5);
        return { p: v3(x, yy, -34.9 + fold + v * 0.08), n: v3(0, 0, 1) };
      });
    }
    // canopy valance (sanefa) with its scallops
    {
      const sh = new THREE.Shape(); const hw = ch + 0.5, top = 0.5;
      sh.moveTo(-hw, top); sh.lineTo(hw, top);
      for (let k = 0; k <= 8; k++) { const x = hw - (k * 2 * hw) / 8; sh.lineTo(x, 0.12); if (k < 8) sh.quadraticCurveTo(x - hw / 8, -0.18, x - (2 * hw) / 8, 0.12); }
      sh.lineTo(-hw, top);
      b.add(mat.gold, new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), trs(CX, cs + ch + 0.05, -34.78));
      for (let k = 0; k < 8; k++) put(mat.goldDeep, BALL, v3(CX - hw + (k + 0.5) * (2 * hw) / 8, cs + ch + 0.04, -34.68), UP, 0.06);
    }
    // entablature over the columns, broken forward over each pair
    for (const [y, h, p] of [[8.44, 0.14, 0.1], [8.58, 0.3, 0.04], [8.88, 0.1, 0.16], [8.98, 0.16, 0.3]] as const) {
      box(mat.gold, CX - w, CX + w, y, y + h, zb, -34.95 + p);
      for (const k of [-1, 1]) box(mat.gold, CX + k * 1.25, CX + k * 3.65, y, y + h, -35.0, -34.05 + p);
    }
    // crowning: arched gilt panel under the vault, concentric archivolts, the glory with the dove, the crown
    onPlane(mat.goldDeep, shapeOf([[-3.9, 9.14], [3.9, 9.14], ...arcPts(0, CSPR, CA - 0.12, Math.asin((9.14 - CSPR) / (CA - 0.12)), Math.PI - Math.asin((9.14 - CSPR) / (CA - 0.12)), 30)].map(([x, y]) => [x + CX, y] as [number, number])), v3(0, 0, -35.25), v3(0, 0, 1));
    for (const [r0, d] of [[3.7, 0.3], [3.25, 0.38], [2.8, 0.46]] as const) {
      const a0 = Math.asin((9.14 - CSPR) / r0);
      b.add(mat.gold, archGeo([[r0, 0], [r0 + 0.06, d], [r0 + 0.2, d], [r0 + 0.24, 0]], 36, a0, Math.PI - 2 * a0), trs(CX, CSPR, -35.25));
    }
    const gy = 10.2, gz = -35.0;
    const gd = new THREE.CylinderGeometry(0.55, 0.55, 0.06, 32); gd.rotateX(Math.PI / 2);
    b.add(mat.glow, gd, trs(CX, gy, gz));
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2, L = k % 2 ? 0.6 : 0.98, rr = 0.6 + L / 2;
      if (Math.sin(a) < -0.55) continue;
      b.add(mat.gold, new THREE.BoxGeometry(0.06, L, 0.03), trs(CX + Math.cos(a) * rr, gy + Math.sin(a) * rr, gz - 0.02, 0, 1, 1, 1, 0, a - Math.PI / 2));
    }
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2, rr = 0.72 + (k % 3) * 0.08, sc = 0.09 + (k % 4) * 0.025;
      b.add(k % 2 ? mat.white : mat.gold, BALL, new THREE.Matrix4().compose(v3(CX + Math.cos(a) * rr, gy + Math.sin(a) * rr * 0.92, gz + 0.05), new THREE.Quaternion(), v3(sc * 1.5, sc, sc * 0.6)));
    }
    b.add(mat.gold, lathe([[0.32, 0], [0.36, 0.06], [0.3, 0.14], [0.34, 0.26], [0.2, 0.28], [0.06, 0.42], [0.08, 0.48], [0, 0.56]], 16), trs(CX, 11.25, -35.1, 0, 1, 1, 0.5));
    for (const k of [-1, 1]) for (let j = 0; j < 3; j++) b.add(mat.gold, new THREE.TorusGeometry(0.3 - j * 0.06, 0.05, 6, 14, Math.PI * 1.3), trs(CX + k * (2.6 + j * 0.25), 9.4 + j * 0.3, -35.15, 0, 1, 1, 1, 0, k > 0 ? -0.5 : Math.PI + 0.5));
  }
  // communion rail: grey marble base and rail, white balusters, a gate gap on the axis
  for (const s of [-1, 1]) {
    const xa = s > 0 ? CX + 0.75 : -5.3, xb = s > 0 ? 5.3 : CX - 0.75;
    box(mat.grey, xa, xb, FL, FL + 0.18, -20.05, -19.75);
    box(mat.grey, xa - 0.02, xb + 0.02, FL + 0.92, FL + 1.05, -20.08, -19.72);
    for (let x = xa + 0.14; x < xb - 0.08; x += 0.24) b.add(mat.white, lathe([[0.06, 0], [0.085, 0.12], [0.05, 0.3], [0.09, 0.5], [0.06, 0.66], [0.05, 0.74]], 10), trs(x, FL + 0.18, -19.9));
    for (const x of [xa, xb]) box(mat.grey, x - 0.12, x + 0.12, FL, FL + 1.1, -20.1, -19.7);
  }
  await nextFrame();

  // ================= SIDE ALTARS =================
  for (const s of [-1, 1]) for (const wc of WIN) {
    const xb = s * (XO - 0.02), xi = (k: number) => xb - s * k;
    box(mat.white, xb, xi(0.95), FL, FL + 0.95, wc - 1.15, wc + 1.15);
    box(mat.gold, xi(0.95), xi(0.97), FL + 0.1, FL + 0.85, wc - 1.05, wc + 1.05);
    box(mat.white, xb, xi(1.0), FL + 0.95, FL + 1.05, wc - 1.2, wc + 1.2);
    box(mat.gold, xb, xi(0.45), FL + 1.05, FL + 1.3, wc - 1.05, wc + 1.05);
    box(mat.goldDeep, xb, xi(0.04), FL + 1.3, 5.9, wc - 1.45, wc + 1.45);
    for (const k of [-1, 1]) {
      const zc = wc + k * 1.08;
      box(mat.gold, xi(0.05), xi(0.48), FL + 1.3, 1.95, zc - 0.2, zc + 0.2);
      b.add(mat.gold, solomonic(0.1, 0.045, 3, 2.3), trs(xi(0.27), 1.95, zc));
      b.add(mat.gold, lathe([[0.11, 0], [0.16, 0.12], [0.22, 0.26], [0.22, 0.3]], 12), trs(xi(0.27), 4.25, zc));
    }
    box(mat.gold, xb, xi(0.5), 4.55, 4.85, wc - 1.45, wc + 1.45);
    // the niche
    box(mat.velvet, xi(0.05), xi(0.06), 1.6, 3.9, wc - 0.5, wc + 0.5);
    b.add(mat.gold, archGeo([[0.5, 0], [0.56, 0.06], [0.62, 0]], 16), new THREE.Matrix4().makeBasis(v3(0, 0, s > 0 ? 1 : -1), UP, v3(-s, 0, 0)).setPosition(xi(0.06), 3.9, wc));
    box(mat.velvet, xi(0.05), xi(0.06), 3.9, 4.4, wc - 0.5, wc + 0.5);
    put(mat.gold, BALL, v3(xi(0.15), 5.3, wc), UP, 0.2);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; b.add(mat.gold, new THREE.BoxGeometry(0.03, 0.4, 0.02), new THREE.Matrix4().makeBasis(v3(0, 0, s > 0 ? 1 : -1), UP, v3(-s, 0, 0)).setPosition(xi(0.08), 5.3, wc).multiply(trs(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0, 0, 1, 1, 1, 0, a - Math.PI / 2))); }
    for (const k of [-0.75, 0.75]) candlestick(xi(0.3), FL + 1.3, wc + k, 0.85);
    // cross in the niche (the statues come with the models)
    box(mat.gold, xi(0.12), xi(0.16), 2.0, 3.6, wc - 0.03, wc + 0.03);
    box(mat.gold, xi(0.12), xi(0.16), 3.05, 3.12, wc - 0.3, wc + 0.3);
  }
  await nextFrame();

  // ================= PEWS =================
  {
    const end = new THREE.Shape();
    end.moveTo(-0.3, 0); end.lineTo(0.27, 0); end.lineTo(0.27, 0.9); end.quadraticCurveTo(0.27, 1.06, 0.12, 1.06);
    end.quadraticCurveTo(0.0, 1.06, -0.02, 0.92); end.lineTo(-0.3, 0.72); end.closePath();
    const endGeo = new THREE.ExtrudeGeometry(end, { depth: 0.06, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 6 });
    endGeo.rotateY(-Math.PI / 2);   // shape x -> -z ... ends up facing along x
    for (const s of [-1, 1]) for (let r = 0; r < PEWS.rows; r++) {
      const z = PEWS.z0 - r * PEWS.pitch, x0 = s * PEWS.x0, x1 = s * PEWS.x1;
      box(mat.wood, x0, x1, FL + 0.42, FL + 0.47, z - 0.26, z + 0.16);
      b.add(mat.wood, new THREE.BoxGeometry(Math.abs(x1 - x0), 0.52, 0.05), trs((x0 + x1) / 2, FL + 0.74, z + 0.2, 0, 1, 1, 1, -0.12));
      box(mat.wood, x0, x1, FL + 0.84, FL + 0.88, z + 0.22, z + 0.36);
      box(mat.wood, x0, x1, FL + 0.08, FL + 0.2, z + 0.32, z + 0.46);
      for (const x of [x0, x1]) b.add(mat.wood, endGeo, trs(x + 0.03 + (x === x0 ? -s : s) * 0.02, FL, z));
    }
  }

  // ================= CHOIR LOFT =================
  {
    const lz = LOFT.z, ly = LOFT.y, lt = LOFT.t;
    box(mat.wood, -X, X, ly - lt, ly, lz, Z0);
    for (let x = -X + 1.0; x < X; x += 1.5) box(mat.gold, x - 0.06, x + 0.06, ly - lt - 0.08, ly - lt, lz, Z0);
    box(mat.gold, -X, X, ly - lt - 0.12, ly + 0.05, lz - 0.08, lz + 0.06);
    box(mat.wood, -X, X, ly, ly + 0.12, lz, lz + 0.3);
    box(mat.wood, -X, X, ly + 1.0, ly + 1.1, lz - 0.04, lz + 0.34);
    box(mat.gold, -X, X, ly + 1.1, ly + 1.14, lz - 0.05, lz + 0.35);
    for (let x = -X + 0.18; x < X - 0.1; x += 0.26) b.add(mat.gold, lathe([[0.05, 0], [0.075, 0.12], [0.045, 0.34], [0.08, 0.6], [0.05, 0.82], [0.04, 0.88]], 8), trs(x, ly + 0.12, lz + 0.15));
    for (const s of [-1, 1]) {
      const x = s * 3.0, zc = lz + 0.35;
      b.add(mat.grey, lathe([[0.32, 0], [0.32, 0.12], [0.26, 0.2], [0.24, 0.35], [0.22, 2.4], [0.2, 3.6], [0.24, 3.7], [0.3, 3.82], [0.3, 3.95]], 20), trs(x, FL, zc));
      box(mat.gold, x - 0.34, x + 0.34, ly - lt - 0.16, ly - lt, zc - 0.34, zc + 0.34);
    }
    // Iberian organ on the loft, either side of the facade window: case, gilt crests, pipe flats, and its
    // horizontal trumpets (en chamade) over the nave
    for (const s of [-1, 1]) {
      const xa = s * 1.35, xb = s * 4.9, zc = Z0 - 0.55;
      box(mat.wood, xa, xb, ly, ly + 1.6, Z0 - 1.1, Z0);
      box(mat.gold, xa, xb, ly + 1.6, ly + 1.75, Z0 - 1.2, Z0);
      const n = 15;
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1), x = xa + (xb - xa) * t, h = 2.2 + 2.6 * (1 - Math.abs(t - 0.5) * 2) ** 1.3 + (k % 3 === 0 ? 0.5 : 0), r = 0.06 + 0.035 * (h / 4.8);
        b.cyl(mat.silver, r, r, h, x, ly + 1.95, zc, 10);
        b.add(mat.silver, new THREE.CylinderGeometry(r, 0.015, 0.2, 10), trs(x, ly + 1.75, zc));
      }
      box(mat.wood, xa, xb, ly + 1.75, ly + 6.2, Z0 - 0.3, Z0);
      for (const x of [xa, (xa + xb) / 2, xb]) box(mat.gold, x - 0.1, x + 0.1, ly + 1.75, ly + 5.5, Z0 - 0.75, Z0 - 0.3);
      for (let j = 0; j < 5; j++) b.add(mat.gold, new THREE.TorusGeometry(0.4 - j * 0.05, 0.05, 6, 14, Math.PI * 1.2), trs((xa + xb) / 2 + s * (j * 0.35 - 0.7), ly + 5.7 + Math.abs(j - 2) * -0.15, Z0 - 0.55, 0, 1, 1, 1, 0, j % 2 ? 0.3 : 2.5));
      put(mat.gold, BALL, v3((xa + xb) / 2, ly + 6.3, Z0 - 0.5), UP, 0.25);
      for (let k = 0; k < 9; k++) {
        const x = xa + s * 0.3 + (k / 8) * (xb - xa - s * 0.6), L = 0.9 + (k % 3) * 0.25;
        const tr = new THREE.CylinderGeometry(0.06, 0.015, L, 10); tr.rotateX(-Math.PI / 2);
        b.add(mat.gold, tr, trs(x, ly + 1.95, Z0 - 1.1 - L / 2));
      }
    }
  }
  await nextFrame();

  // ================= PULPIT (gospel side) =================
  {
    const xw = -X + 0.35, z = RIBS[1], cx = xw + 0.58;
    b.add(mat.gold, lathe([[0, 0], [0.12, 0.05], [0.2, 0.3], [0.38, 0.55], [0.55, 0.62], [0.58, 0.68]], 8), trs(cx, 1.75, z));
    b.add(mat.gold, lathe([[0.58, 0], [0.6, 0.08], [0.56, 0.12], [0.56, 0.95], [0.62, 1.0], [0.64, 1.08], [0.6, 1.1]], 8), trs(cx, 2.43, z));
    b.add(mat.red, new THREE.CylinderGeometry(0.565, 0.565, 0.8, 8, 1, true), trs(cx, 2.98, z));
    b.add(mat.gold, lathe([[0.75, 0], [0.8, 0.08], [0.7, 0.18], [0.45, 0.4], [0.2, 0.62], [0.08, 0.8], [0, 0.95]], 8), trs(cx + 0.05, 5.1, z));
    b.add(mat.gold, new THREE.CylinderGeometry(0.8, 0.8, 0.12, 8), trs(cx + 0.05, 5.04, z));
    box(mat.goldDeep, xw - 0.01, xw + 0.06, 3.5, 5.04, z - 0.4, z + 0.4);
  }

  // ================= CHANDELIERS (nave) and the sanctuary lamp =================
  const chandelier = (x: number, y: number, z: number) => {
    b.add(mat.gold, new THREE.CylinderGeometry(0.02, 0.02, 15.0 - (y + 1.8), 6), trs(x, y + 1.8 + (15.0 - (y + 1.8)) / 2, z));
    b.add(mat.gold, lathe([[0, 0], [0.12, 0.02], [0.18, 0.12], [0.1, 0.3], [0.06, 0.5], [0.14, 0.7], [0.09, 0.95], [0.05, 1.2], [0.1, 1.45], [0.04, 1.7], [0.06, 1.8], [0, 1.82]], 16), trs(x, y, z));
    put(mat.gold, BALL, v3(x, y - 0.1, z), UP, 0.08);
    for (const [n, rr, yy, dip] of [[10, 1.05, 0.45, 0.35], [8, 0.62, 1.05, 0.22]] as const) {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const pts = [v3(x + c * 0.1, y + yy + 0.12, z + s * 0.1), v3(x + c * rr * 0.4, y + yy - dip, z + s * rr * 0.4), v3(x + c * rr * 0.85, y + yy - dip * 0.6, z + s * rr * 0.85), v3(x + c * rr, y + yy, z + s * rr)];
        b.add(mat.gold, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.022, 5));
        const ex = x + c * rr, ez = z + s * rr;
        b.add(mat.gold, lathe([[0, 0], [0.08, 0.02], [0.09, 0.04], [0.03, 0.05], [0.03, 0.1]], 10), trs(ex, y + yy, ez));
        candle(ex, y + yy + 0.1, ez, 0.2, 0.02);
        const a2 = a + Math.PI / n;
        for (let j = 0; j < 5; j++) {
          const t = j / 4, sw = Math.sin(t * Math.PI) * 0.18;
          b.add(mat.white, new THREE.OctahedronGeometry(0.035), trs(x + Math.cos(a2) * rr * (0.55 + 0.4 * t), y + yy - 0.15 - sw, z + Math.sin(a2) * rr * (0.55 + 0.4 * t)));
        }
      }
    }
  };
  for (const z of WIN) chandelier(0, 6.4, z);
  {
    const lx = CX, ly = 5.0, lz = -31.6;
    b.add(mat.silver, new THREE.CylinderGeometry(0.012, 0.012, 12.0 - ly - 0.9, 5), trs(lx, ly + 0.9 + (12.0 - ly - 0.9) / 2, lz));
    b.add(mat.silver, lathe([[0, 0], [0.1, 0.05], [0.26, 0.2], [0.3, 0.32], [0.22, 0.42], [0.12, 0.46], [0.16, 0.55], [0.05, 0.7], [0.03, 0.9]], 14), trs(lx, ly, lz));
    const cup = new THREE.SphereGeometry(0.1, 10, 8); cup.translate(lx, ly + 0.48, lz);
    b.add(mat.glow, cup);
  }

  // ================= sconces with candles on the pilasters, the holy water stoups =================
  for (const s of [-1, 1]) for (const z of RIBS) {
    const x = s * (X - 0.36);
    b.add(mat.gold, new THREE.TorusGeometry(0.18, 0.025, 5, 10, Math.PI / 2), trs(x - s * 0.18, 3.6, z, s > 0 ? Math.PI / 2 : -Math.PI / 2));
    b.add(mat.gold, lathe([[0, 0], [0.07, 0.02], [0.08, 0.04], [0.03, 0.05]], 10), trs(x - s * 0.18, 3.78, z));
    candle(x - s * 0.18, 3.83, z, 0.24, 0.022);
  }
  for (const s of [-1, 1]) {
    const x = s * 2.3, z = Z0 - 0.75;
    b.add(mat.grey, lathe([[0.2, 0], [0.2, 0.06], [0.08, 0.12], [0.06, 0.5], [0.1, 0.62], [0.05, 0.7]], 12), trs(x, FL, z));
    b.add(mat.white, lathe([[0, 0], [0.16, 0.02], [0.3, 0.14], [0.34, 0.24], [0.3, 0.26]], 14), trs(x, FL + 0.7, z));
  }
  await nextFrame();

  // ---- merge into meshes
  for (const [m, mm] of meshers) if (mm.p.length) b.add(m, mm.geo());
  if (flames.length) for (const f of flames) b.add(mat.flame, f);
  const group = b.build('church-interior', false);
  group.traverse((o) => { o.layers.set(LAYER); const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
  camera.layers.enable(LAYER);
  await nextFrame();

  // ================= SUN SHAFTS AND PATCHES =================
  // Every window: a prism from the pane along the sun's direction (additive, soft at its edges, fading with
  // depth) and the patch its light lays on the floor. Drawn in the vertex shader from the sun direction.
  interface Win { c: V; u: V; v: V; out: V; floor: number }
  const wins: Win[] = [];
  for (const s of [-1, 1]) for (const wc of WIN) wins.push({ c: v3(s * 6.5, (WP.y0 + WP.y1) / 2, wc), u: v3(0, 0, WP.hw), v: v3(0, (WP.y1 - WP.y0) / 2, 0), out: v3(s, 0, 0), floor: FL });
  wins.push({ c: v3(0, (8.3 + 11.55) / 2, Z0 - 0.01), u: v3(0.9, 0, 0), v: v3(0, (11.55 - 8.3) / 2, 0), out: v3(0, 0, 1), floor: FL });
  for (const s of [-1, 1]) wins.push({ c: v3(CX + s * (CA - 0.02), 10.15, -26.8), u: v3(0, 0, 0.55), v: v3(0, 0.85, 0), out: v3(s, 0, 0), floor: CFL });
  const shU = {
    uSunL: { value: v3(0, 1, 0) }, uShaft: { value: 0 }, uSunCol: { value: new THREE.Color(1, 0.9, 0.75) }, uTime: { value: 0 },
    uRoom: { value: new THREE.Vector4(X, Z0, Z1, CZ1) }, uCh: { value: new THREE.Vector2(CX, CA) },
  };
  const shaftGeo = (patch: boolean) => {
    const pos: number[] = [], aE: number[] = [], aT: number[] = [], aO: number[] = [], aF: number[] = [];
    for (const w of wins) {
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => w.c.clone().addScaledVector(w.u, a * 0.92).addScaledVector(w.v, c * 0.92));
      const add = (p: V, t: number, e: number) => { pos.push(p.x, p.y, p.z); aT.push(t); aE.push(e); aO.push(w.out.x, w.out.y, w.out.z); aF.push(w.floor); };
      if (patch) {
        const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) for (const q of [i, j, k]) add(cs[q], uvs[q][0] + 2 * uvs[q][1], 1);
      } else {
        for (let k = 0; k < 4; k++) {
          const a = cs[k], c = cs[(k + 1) % 4];
          for (const [p, t, e] of [[a, 0, 0], [c, 0, 1], [c, 1, 1], [a, 0, 0], [c, 1, 1], [a, 1, 0]] as [V, number, number][]) add(p, t, e);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
    g.setAttribute('aE', new THREE.Float32BufferAttribute(aE, 1));
    g.setAttribute('aO', new THREE.Float32BufferAttribute(aO, 3));
    g.setAttribute('aF', new THREE.Float32BufferAttribute(aF, 1));
    return g;
  };
  const SH_V = /* glsl */ `
    attribute float aT; attribute float aE; attribute vec3 aO; attribute float aF;
    uniform vec3 uSunL; varying float vT; varying float vE; varying float vFace; varying vec3 vL; varying vec2 vUV;
    void main() {
      vec3 d = -normalize(uSunL);
      float len = (position.y - aF) / max(-d.y, 0.06);
      len = min(len, 40.0);
      #ifdef PATCH
        vec3 p = position + d * len + vec3(0.0, 0.004, 0.0);
        vUV = vec2(mod(aT, 2.0), floor(aT / 2.0));
        vT = 1.0;
      #else
        vec3 p = position + d * len * aT;
        vT = aT; vUV = vec2(0.0);
      #endif
      vE = aE; vFace = max(dot(normalize(uSunL), aO), 0.0); vL = p;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`;
  const SH_F = /* glsl */ `
    uniform float uShaft; uniform vec3 uSunCol; uniform float uTime; uniform vec4 uRoom; uniform vec2 uCh;
    varying float vT; varying float vE; varying float vFace; varying vec3 vL; varying vec2 vUV;
    float h31(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    void main() {
      bool nave = abs(vL.x) < uRoom.x - 0.02 && vL.z < uRoom.y && vL.z > uRoom.z;
      bool ch = abs(vL.x - uCh.x) < uCh.y - 0.02 && vL.z <= -22.4 && vL.z > uRoom.w;
      if (!(nave || ch) || vL.y > 15.5) discard;
      float face = pow(vFace, 0.6);
      #ifdef PATCH
        vec2 e = min(vUV, 1.0 - vUV);
        float soft = smoothstep(0.0, 0.12, e.x) * smoothstep(0.0, 0.12, e.y);
        gl_FragColor = vec4(uSunCol * uShaft * face * soft * 0.55, 1.0);
      #else
        float edge = pow(sin(3.14159 * clamp(vE, 0.0, 1.0)), 1.5);
        float fade = pow(1.0 - vT, 0.8) * smoothstep(0.0, 0.05, vT);
        float dust = 0.85 + 0.3 * h31(floor(vL * 14.0 + vec3(0.0, uTime * 0.6, 0.0)));
        gl_FragColor = vec4(uSunCol * uShaft * face * edge * fade * dust * 0.06, 1.0);
      #endif
    }`;
  const shaftMat = (patch: boolean) => new THREE.ShaderMaterial({
    uniforms: shU, vertexShader: SH_V, fragmentShader: SH_F, defines: patch ? { PATCH: 1 } : {},
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const shafts = new THREE.Mesh(shaftGeo(false), shaftMat(false));
  const patches = new THREE.Mesh(shaftGeo(true), shaftMat(true));
  for (const m of [shafts, patches]) { m.frustumCulled = false; m.layers.set(LAYER); m.renderOrder = 5; group.add(m); }

  // ================= LIGHTS =================
  interface L { p: V; base: THREE.Color; day: number; night: number; range: number; win?: Win; flick?: number }
  const warm = new THREE.Color(1.0, 0.7, 0.4), dayC = new THREE.Color(1.0, 0.96, 0.9), gold = new THREE.Color(1.0, 0.78, 0.45);
  const lights: L[] = [
    { p: v3(0, 7.2, WIN[0]), base: warm, day: 5, night: 30, range: 16, flick: 1 },
    { p: v3(0, 7.2, WIN[1]), base: warm, day: 5, night: 30, range: 16, flick: 2 },
    { p: v3(CX, 4.4, -30.8), base: warm, day: 9, night: 30, range: 12, flick: 3 },
    { p: v3(CX, 10.0, -33.4), base: gold, day: 6, night: 12, range: 8 },
    ...wins.map((w): L => ({ p: w.c.clone().addScaledVector(w.out, -1.4).add(v3(0, -0.5, 0)), base: dayC, day: 22, night: 0.35, range: 14, win: w })),
    { p: v3(0, 3.0, -3.4), base: dayC, day: 5, night: 1.2, range: 9 },
  ];
  if (lights.length > NL) lights.length = NL;
  group.updateMatrixWorld(true);
  parent.add(group);
  parent.updateMatrixWorld(true);
  const toWorld = group.matrixWorld.clone(), toLocal = toWorld.clone().invert();
  lights.forEach((l, i) => { LU.uCiPos.value[i].copy(l.p).applyMatrix4(toWorld); LU.uCiRng.value[i] = l.range; });

  // ================= ENV MAP: captured inside, re-captured as the light changes =================
  const cubeRT = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: false });
  const cubeCam = new THREE.CubeCamera(0.2, 60, cubeRT);
  for (const c of cubeCam.children) c.layers.set(LAYER);
  cubeCam.position.copy(v3(0, 5.5, -12.5).applyMatrix4(toWorld));
  scene.add(cubeCam);
  cubeCam.updateMatrixWorld(true);
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();
  const envRT = pmrem.fromCubemap(cubeRT.texture);
  const allMats = Object.values(mat).filter((m): m is THREE.MeshStandardMaterial => (m as THREE.MeshStandardMaterial).isMeshStandardMaterial);
  for (const m of allMats) { m.envMap = envRT.texture; m.envMapIntensity = m.metalness > 0.5 ? 1.0 : m.roughness < 0.25 ? 0.7 : 0.5; }
  await nextFrame();

  // ---- compile off-screen (parallel), upload textures, then the first captures
  group.visible = true;
  const warmRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(warmRT);
  const compiling = renderer.compileAsync(group, camera, scene);
  renderer.setRenderTarget(prev);
  steps.push(-Math.round(performance.now() - stepT));   // negative: the compile call's own share
  await compiling;
  stepT = performance.now();
  for (const t of Object.values(T)) { renderer.initTexture(t); }
  await nextFrame();

  let capDay = -1, capSun = -1, capT = -1e9;
  const sunLight = (() => { let l: THREE.DirectionalLight | null = null; scene.traverse((o) => { const d = o as THREE.DirectionalLight; if (!l && d.isDirectionalLight && d.castShadow) l = d; }); return l as THREE.DirectionalLight | null; })();
  const capture = () => {
    // the cube faces see only layer 3: every light joins it too, so the capture draws with the very programs (same
    // light counts) as the main view instead of compiling a lightless set on the spot
    scene.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(LAYER); });
    const vis = group.visible, au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate;
    group.visible = true; shafts.visible = patches.visible = false;
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    cubeCam.update(renderer, scene);
    pmrem.fromCubemap(cubeRT.texture, envRT);
    renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu;
    shafts.visible = patches.visible = true; group.visible = vis;
  };

  // ---- per frame
  const sunL = v3(), tmpC = new THREE.Color();
  let day = 1, sunK = 0;
  const applyLights = (time: number) => {
    const night = nightUniforms.uNight.value;
    day = THREE.MathUtils.clamp(1 - night, 0, 1);
    sunL.copy(nightUniforms.uSunDir.value).transformDirection(toLocal);
    const si = sunLight ? sunLight.intensity : 0;
    sunK = night < 0.5 ? THREE.MathUtils.clamp(si / 6, 0, 1) * THREE.MathUtils.smoothstep(sunL.y, 0.02, 0.15) : 0;
    lights.forEach((l, i) => {
      let k = THREE.MathUtils.lerp(l.night, l.day, day);
      if (l.win) k *= 0.55 + 0.45 * sunK * 2 * Math.max(0, sunL.dot(l.win.out)) + 0.25 * sunK;
      if (l.flick) k *= 0.93 + 0.05 * Math.sin(time * 9.1 + l.flick * 3.7) + 0.03 * Math.sin(time * 23.3 + l.flick);
      tmpC.copy(l.base).multiplyScalar(k);
      LU.uCiCol.value[i].set(tmpC.r, tmpC.g, tmpC.b);
    });
    LU.uCiAmb.value.set(0.03, 0.027, 0.024).multiplyScalar(0.3 + 0.7 * day);
    mat.glass.emissiveIntensity = 0.06 + day * (2.2 + 2.0 * sunK);
    const fl = 0.9 + 0.1 * Math.sin(time * 17.0) * Math.sin(time * 5.3);
    mat.flame.color.setRGB(9 * fl, 6.2 * fl, 2.6 * fl);
    shU.uSunL.value.copy(sunL); shU.uShaft.value = sunK * day; shU.uTime.value = time;
    shU.uSunCol.value.copy(sunLight ? sunLight.color : dayC);
  };
  applyLights(0);
  capture(); await nextFrame();
  capture(); await nextFrame();
  capDay = day; capSun = sunK; capT = 0;
  group.visible = false;
  steps.push(Math.round(performance.now() - stepT));
  console.info(`church interior built in ${Math.round(performance.now() - t0)} ms (steps ${steps.join(' ')})`);

  const api: ChurchInterior = {
    group,
    exposure: 1,
    update(time, _dt, _eye, visible) {
      group.visible = visible;
      if (!visible) return;
      applyLights(time);
      api.exposure = THREE.MathUtils.lerp(1.05, 1.25, day);
      if ((Math.abs(day - capDay) > 0.06 || Math.abs(sunK - capSun) > 0.15) && time - capT > 2) {
        capture(); capDay = day; capSun = sunK; capT = time;
      }
    },
  };
  return api;
}
