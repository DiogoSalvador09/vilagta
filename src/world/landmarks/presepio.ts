// Inside the Centro Cultural António Aleixo (landmarks/mercado.ts): the old market hall and the Presépio Gigante
// that fills it every Christmas (Dec 2018-2025 photos: Postal do Algarve, barlavento; ~240 m², ~6000 figures).
//
// The hall (frame: the building's, x across to the east, z along to the south, y up from its base): white walls with
// the dark doors of the old shops, wall lanterns and framed photos, curtains of blue fairy lights, the steel trusses
// of the roof; a black curtain across the hall with the shop (lit stall, red panels) under it at the far end.
// The Presépio fills the hall in front of it (~11.5 x 21 m, ~240 m²); see buildPresepio. Layout from the player's
// photos of the 2026 edition: the desert near the door, the villages toward the shop.
import * as THREE from 'three';
import { Batch, trs } from './kit';

// ------------------------------------------------------------------ shared
let seed = 1;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A self-lit material: its own colour glows `k` (the hall has no sun inside). */
function selfLit(color: string, k = 0.32, rough = 0.85, extra: THREE.MeshStandardMaterialParameters = {}) {
  const c = new THREE.Color(color);
  return new THREE.MeshStandardMaterial({ color: c, roughness: rough, emissive: c.clone().multiplyScalar(k), ...extra });
}
function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Poly Haven CC0 textures (public/assets/tex/presepio, see its LICENSE.txt), loaded once. */
const texCache = new Map<string, THREE.Texture>();
function phTex(name: string, color = true): THREE.Texture {
  const key = name + color;
  let t = texCache.get(key);
  if (!t) {
    t = new THREE.TextureLoader().load(`/assets/tex/presepio/${name}_${color ? 'color' : 'normal'}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
  }
  return t;
}
/** A self-lit textured material (the hall is lit by its fairy lights, not the sun). */
function texLit(name: string, tint: string, k = 0.42, normal = 0.6, useMap = true) {
  const c = new THREE.Color(tint);
  if (!useMap) return new THREE.MeshStandardMaterial({ normalMap: phTex(name, false), normalScale: new THREE.Vector2(normal, normal), color: c, roughness: 0.9, emissive: c.clone().multiplyScalar(k) });
  return new THREE.MeshStandardMaterial({ map: phTex(name), normalMap: phTex(name, false), normalScale: new THREE.Vector2(normal, normal), color: c, roughness: 0.9, emissive: c.clone().multiplyScalar(k), emissiveMap: phTex(name) });
}
/** Pools of warm light from the spotlights in the roof (a grid over the table), for the self-lit materials. */
const SPOT_FN = `
float vilaSpot(vec2 p) {
  vec2 cell = vec2(2.3, 2.1);
  vec2 c = (fract(p / cell + 0.5) - 0.5) * cell;
  return exp(-dot(c, c) * 1.3);
}`;
/** Patch a presépio material: its glow is brighter and warmer under the spotlights. */
const warmed = new WeakSet<THREE.Material>();
function warmSpots(m: THREE.Material, k = 0) {
  const sm = m as THREE.MeshStandardMaterial;
  if (!sm.isMeshStandardMaterial || warmed.has(sm)) return;
  warmed.add(sm);
  sm.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
#ifdef USE_INSTANCING
vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;' + SPOT_FN)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float sp = vilaSpot(vWP.xz); totalEmissiveRadiance = totalEmissiveRadiance * (0.62 + 0.75 * sp) + diffuseColor.rgb * (${k.toFixed(2)} + vec3(1.0, 0.78, 0.5) * 0.28 * sp); }`);
  };
  sm.customProgramCacheKey = () => 'vila-warm-spots-' + k.toFixed(2);
}
/** Box between x0..x1, y0..y1, z0..z1 into the batch. */
const bx = (b: Batch, m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, ry = 0) =>
  b.box(m, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), (x0 + x1) / 2, y0, (z0 + z1) / 2, ry);

// ------------------------------------------------------------------ the hall
/** Where the shop's black curtain crosses the hall (the shop is behind it, the presépio in front). */
export const SHOP = 3.4;
export interface HallDims { IX: number; IZ: number; HX: number; HZ: number; EAV: number; HEAVE: number; FLOOR: number; CW: number; bayZ: number[] }

/** Fairy-light curtain: vertical strands of small dots (blue, violet, white), a few snowflakes. */
function curtainTex(stars: boolean) {
  return tex(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    for (let x = 4; x < 512; x += 9) {
      const len = 300 + rnd() * 212;
      for (let y = 4; y < len; y += 11) {
        const r = rnd(), col = r < 0.62 ? '120,140,255' : r < 0.85 ? '200,190,255' : '255,255,255';
        const a = 0.55 + rnd() * 0.45;
        const gr = g.createRadialGradient(x, y, 0, x, y, 4);
        gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.fillRect(x - 4, y - 4, 8, 8);
      }
    }
    if (stars) for (let k = 0; k < 3; k++) {
      const cx = 60 + rnd() * 390, cy = 60 + rnd() * 300, R = 18 + rnd() * 10;
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
    }
  });
}

export function buildHallInterior(d: HallDims): THREE.Group {
  seed = 11;
  const b = new Batch(), grp = new THREE.Group(); grp.name = 'mercado-hall';
  const { IX, IZ, HZ, EAV, HEAVE, FLOOR, CW } = d;
  const ix = IX - 0.36, iz = IZ - 0.36, top = HEAVE - 0.3, low = EAV - 0.5;
  const lamps: [number, number, number, number][] = [];
  // the room's own light: the walls wash violet-blue from the fairy lights
  const flat = (c: string) => new THREE.MeshBasicMaterial({ color: c });
  const wall = flat('#8a88b8');
  const band = flat('#6a3426');
  const green = flat('#16241f'), greenD = flat('#0b1411');
  const black = flat('#08080b');
  const red = flat('#a8141c');
  const floor = new THREE.MeshBasicMaterial({
    map: tex(256, 256, (g) => { g.fillStyle = '#8d8a86'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},0.05)`; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 8, 2); } g.fillStyle = '#6f6c68'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 0, 3, 256); }, true),
    color: '#8a86a8',
  });
  b.setUV(floor, 0.8);
  // floor over the hall and the corridor
  bx(b, floor, -ix, ix, FLOOR - 0.1, FLOOR, -iz, iz);
  bx(b, floor, -CW, CW, FLOOR - 0.1, FLOOR, -HZ + 0.35, -iz);
  // walls: long ones (x = ±ix) with the green doors, short ones (z = ±iz); lining up to the roof
  for (const s of [-1, 1]) {
    bx(b, wall, s * ix, s * (ix + 0.05), FLOOR, top, -iz, iz);
    bx(b, band, s * (ix - 0.02), s * ix, 4.25, 4.33, -iz, iz);
    bx(b, band, s * (ix - 0.02), s * ix, low + 0.02, low + 0.12, -iz, iz);
    for (const z of d.bayZ) {
      if (Math.abs(z) > iz - 0.8) continue;
      bx(b, greenD, s * (ix - 0.03), s * ix, FLOOR, FLOOR + 3.35, z - 0.62, z + 0.62);
      for (const dz of [-0.3, 0.3]) {
        bx(b, green, s * (ix - 0.06), s * (ix - 0.03), FLOOR + 0.15, FLOOR + 1.35, z + dz - 0.24, z + dz + 0.24);
        bx(b, green, s * (ix - 0.06), s * (ix - 0.03), FLOOR + 1.55, FLOOR + 3.15, z + dz - 0.24, z + dz + 0.24);
      }
      bx(b, wall, s * (ix - 0.08), s * ix, FLOOR + 3.35, FLOOR + 3.5, z - 0.75, z + 0.75);   // white frame head
    }
    // wall lanterns between the doors, posters by some, fire extinguishers
    for (let k = 0; k < d.bayZ.length - 1; k++) {
      const z = (d.bayZ[k] + d.bayZ[k + 1]) / 2;
      if (Math.abs(z) > iz - 0.5 || Math.abs(d.bayZ[k + 1] - d.bayZ[k]) > 4) continue;
      const x = s * (ix - 0.18);
      bx(b, black, s * (ix - 0.05), s * ix, FLOOR + 3.0, FLOOR + 3.1, z - 0.02, z + 0.02);
      bx(b, black, x - 0.09, x + 0.09, FLOOR + 3.2, FLOOR + 3.24, z - 0.09, z + 0.09);
      b.box(flat('#fff2c8'), 0.14, 0.2, 0.14, x, FLOOR + 3.0, z);
      lamps.push([s * (ix - 0.02), FLOOR + 2.9, z, s]);
      // a pair of framed photos of past editions
      for (const dz of [-0.22, 0.22]) { bx(b, flat('#f4f2ee'), s * (ix - 0.03), s * ix, FLOOR + 1.75, FLOOR + 2.15, z + dz - 0.16, z + dz + 0.16); bx(b, flat(pick(['#7a6a52', '#5a6a7a', '#8a7a5a'])), s * (ix - 0.035), s * (ix - 0.03), FLOOR + 1.8, FLOOR + 2.1, z + dz - 0.12, z + dz + 0.12); }
      if (k % 4 === 2) b.box(red, 0.14, 0.45, 0.14, s * (ix - 0.1), FLOOR + 0.9, z + 0.6);
    }
  }
  for (const s of [-1, 1]) {
    // short walls: the north one round the way in, the south one with the black backdrop and the red door
    if (s < 0) { bx(b, wall, -ix, -CW, FLOOR, top, -iz - 0.05, -iz); bx(b, wall, CW, ix, FLOOR, top, -iz - 0.05, -iz); bx(b, wall, -CW, CW, FLOOR + 3.55, top, -iz - 0.05, -iz); }
    else {
      bx(b, wall, -ix, ix, FLOOR, top, iz, iz + 0.05);
      // the far end: the shop (lit stall with red panels, shelves, a counter) under a black curtain across the hall
      const sz = SHOP, back = SHOP + 3.2;
      bx(b, black, -ix, ix, FLOOR + 2.7, top, sz - 0.05, sz);
      for (let k = 0; k < 40; k++) b.box(flat(k % 2 ? '#fff4d0' : '#cfe0ff'), 0.05, 0.05, 0.05, -ix + 0.2 + (k / 39) * (ix * 2 - 0.4), FLOOR + 2.66, sz - 0.08);
      bx(b, flat('#e9dcc4'), -ix, ix, FLOOR, FLOOR + 2.7, back - 0.06, back - 0.01);
      for (const x of [-3.2, 0.4, 3.6]) { bx(b, red, x - 0.6, x + 0.6, FLOOR + 1.0, FLOOR + 2.4, back - 0.08, back - 0.06); b.add(flat('#f2f2f2'), new THREE.ConeGeometry(0.3, 0.8, 4), trs(x, FLOOR + 1.3, back - 0.12)); }
      for (const x of [-5.6, -1.5, 2.0, 5.4]) for (const y of [0.5, 1.0, 1.5, 2.0]) bx(b, flat('#d8c8a8'), x - 0.7, x + 0.7, FLOOR + y, FLOOR + y + 0.03, back - 0.4, back - 0.06);
      for (let k = 0; k < 60; k++) b.box(flat(pick(['#c8102e', '#f2f2f2', '#d8b060', '#3a6a3a', '#8a5a3a'])), 0.1, 0.12, 0.1, (rnd() * 2 - 1) * (ix - 0.4), FLOOR + pick([0.53, 1.03, 1.53, 2.03]), back - 0.25);
      bx(b, flat('#a88a64'), -2.5, 2.5, FLOOR, FLOOR + 0.95, back - 2.0, back - 1.4);   // counter
      bx(b, flat('#f4efe4'), -2.6, 2.6, FLOOR + 0.95, FLOOR + 1.0, back - 2.05, back - 1.35);
      bx(b, black, -ix, ix, FLOOR + 2.7, top, back, back + 0.05);
    }
    bx(b, band, -ix, ix, 4.25, 4.33, s * iz - 0.02 * s, s * iz);
  }
  // the corridor in from the door: plain white, its ceiling
  for (const s of [-1, 1]) bx(b, wall, s * CW, s * (CW + 0.05), FLOOR, 3.55, -HZ + 0.35, -iz);
  bx(b, wall, -CW, CW, 3.55, 3.6, -HZ + 0.35, -iz);
  // ceiling under the roof: deep blue
  // the roof seen from below: dark slate with the steel trusses' lattice
  const truss = tex(512, 512, (gg) => {
    gg.fillStyle = '#1a2250'; gg.fillRect(0, 0, 512, 512);
    gg.strokeStyle = '#5a64a0'; gg.lineWidth = 6;
    for (let i = -512; i < 1024; i += 128) { gg.beginPath(); gg.moveTo(i, 0); gg.lineTo(i + 512, 512); gg.stroke(); gg.beginPath(); gg.moveTo(i + 512, 0); gg.lineTo(i, 512); gg.stroke(); }
    gg.lineWidth = 12; gg.strokeStyle = '#4a548a'; gg.beginPath(); gg.moveTo(0, 0); gg.lineTo(512, 0); gg.stroke();
  }, true);
  truss.repeat.set(2, 8);
  const roofM = new THREE.MeshBasicMaterial({ map: truss });
  bx(b, roofM, -ix, ix, top, top + 0.05, -iz, iz);
  // white AC ducts along the roof, spotlights
  for (const x of [-3.6, 3.6]) bx(b, flat('#4a5080'), x - 0.18, x + 0.18, top - 0.35, top - 0.05, -iz, iz);
  for (let k = 0; k < 18; k++) b.box(flat('#fff1c0'), 0.14, 0.14, 0.14, (k % 2 ? 1.6 : -1.6), top - 0.4, -iz + 1.3 + k * 2.6);
  const g = b.build('mercado-hall', false);
  grp.add(g);

  // ---- the fairy lights: additive planes in front of the walls and under the ceiling, and white snowflakes
  const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide } as const;
  const wallT = curtainTex(true); wallT.wrapS = THREE.RepeatWrapping;
  const ceilT = tex(512, 512, (gg) => { for (let i = 0; i < 2600; i++) { const x = rnd() * 512, y = rnd() * 512, r = rnd(), col = r < 0.6 ? '110,130,255' : r < 0.85 ? '180,170,255' : '255,255,255'; const gr = gg.createRadialGradient(x, y, 0, x, y, 3.5); gr.addColorStop(0, `rgba(${col},0.95)`); gr.addColorStop(1, `rgba(${col},0)`); gg.fillStyle = gr; gg.fillRect(x - 4, y - 4, 8, 8); } }, true);
  ceilT.repeat.set(3, 9);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ix * 2, iz * 2).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: ceilT, ...add }));
  ceiling.position.y = top - 0.08; grp.add(ceiling);
  const hang = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
    const t = wallT.clone(); t.repeat.set(w / 5, 1); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, ...add }));
    m.position.set(x, y, z); m.rotation.y = ry; grp.add(m);
  };
  for (const s of [-1, 1]) {
    hang(iz * 2, top - 2.3, s * (ix - 0.12), (top + 2.3) / 2, 0, Math.PI / 2);
    hang(ix * 2, top - 2.3, 0, (top + 2.3) / 2, s * (iz - 0.12), 0);
  }
  // the lanterns' pools of light on the white walls (a fan up and down from each lamp)
  const glowT = tex(128, 256, (gg) => { const gr = gg.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,244,215,0.95)'); gr.addColorStop(0.35, 'rgba(255,240,210,0.4)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); gg.save(); gg.scale(1, 2); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128); gg.restore(); });
  const glowM = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const [x, y, z, s] of lamps) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), glowM); m.position.set(x - s * 0.01, y, z); m.rotation.y = -s * Math.PI / 2; grp.add(m); }
  // snowflakes hanging under the ceiling
  const flakeT = tex(128, 128, (gg) => { gg.strokeStyle = '#fff'; gg.lineWidth = 6; gg.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; gg.beginPath(); gg.moveTo(64, 64); gg.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); gg.stroke(); for (const r of [26, 40]) { const px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r; for (const da of [-0.6, 0.6]) { gg.beginPath(); gg.moveTo(px, py); gg.lineTo(px + Math.cos(a + da) * 14, py + Math.sin(a + da) * 14); gg.stroke(); } } } });
  const flake = new THREE.MeshBasicMaterial({ map: flakeT, ...add });
  for (let k = 0; k < 26; k++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), flake);
    m.position.set((rnd() * 2 - 1) * (ix - 1), 4.8 + rnd() * 2.2, (rnd() * 2 - 1) * (iz - 1)); m.rotation.y = rnd() * Math.PI; grp.add(m);
  }
  return grp;
}

// ------------------------------------------------------------------ the Presépio
// From the player's own photos (Dec 2026 edition): one long table filling the hall, a narrow walkway each side.
// Near the north door, the DESERT: flat sand, an oasis with a dark pond and white tents on the west, a blue-striped
// tent, three small pyramids and two big stacked ones in the middle, a long rocky ridge running back on the east;
// further, the Temple in its wooden-fenced court (west), a white town (middle), an ochre town with domes and a
// bell tower (east). South of it, the VILLAGES: terraces of sand edged by grey-green rocky banks across the table,
// olive groves, clusters of beige cube houses, a domed chapel with a bell tower, a noria, and near the far end a
// round stone-ringed pond.
const P = { x0: -5.0, x1: 5.0, z0: -20.8, z1: 0.6, wall: 0.8 };
/** The big rocky mountain in the middle with the castle on top (centre, radii, height). */
const MT = { x: 0, z: -5.6, rx: 2.6, rz: 2.4, h: 1.3 };
const DESERT = -10.2;   // z where the desert meets the villages

const noise = (x: number, z: number) => Math.sin(x * 3.1 + Math.sin(z * 1.7)) * 0.5 + Math.sin(z * 2.3 + x * 0.7) * 0.5;
/** Rocky banks across the villages (z of each), and the desert's ridge (a segment). */
const BANKS = [-8.6, -6.2, -3.8, -1.6];
const RIDGE: [number, number, number, number] = [1.5, -17.6, 3.2, -9.4];
function ridgeD(x: number, z: number) {
  const [ax, az, cx, cz] = RIDGE, dx = cx - ax, dz = cz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
/** Ground height above the hall floor (m) at (x, z); `rock` > 0 on the rocky banks and the ridge. */
function groundR(x: number, z: number): [number, number] {
  let h = P.wall, rock = 0;
  if (z < DESERT) {
    h += 0.03 * noise(x * 0.8, z * 0.6) + 0.05 * Math.exp(-(((x + 1) / 2) ** 2 + ((z + 12) / 3) ** 2));
    const rd = ridgeD(x, z);
    if (rd < 0.5) { const k = 1 - rd / 0.5; h += 0.16 * Math.sqrt(k) * (0.8 + 0.2 * noise(x * 9, z * 9)); rock = k; }
  } else {
    // terraces stepping up a little toward the far end, each bank a rocky lip
    const u = (z - DESERT) / (P.z1 - DESERT);
    h += 0.05 + 0.18 * u;
    for (const bz of BANKS) {
      const wob = bz + 0.35 * Math.sin(x * 0.9 + bz);
      const d = Math.abs(z - wob);
      if (d < 0.35) { const k = 1 - d / 0.35; h += 0.12 * k * (0.8 + 0.3 * noise(x * 7, z * 7)); rock = Math.max(rock, k); }
    }
    h += 0.015 * noise(x * 2, z * 2);
    // the mountain: rocky terraces up to a flat top for the castle
    const k = 1 - (((x - MT.x) / MT.rx) ** 2 + ((z - MT.z) / MT.rz) ** 2) * (1 + 0.08 * noise(x * 3, z * 3));
    if (k > 0) {
      const hm = MT.h * sstep(0, 0.72, k), st = 0.22, q = hm / st, f = q - Math.floor(q);
      h += k > 0.72 ? MT.h : (Math.floor(q) + sstep(0.55, 1, f)) * st;
      if (k < 0.72 && f > 0.5) rock = Math.max(rock, 1);
      else if (k < 0.72) rock = Math.max(rock, 0.5 + 0.5 * noise(x * 6, z * 6) > 0.75 ? 1 : 0);
    }
  }
  return [h, rock];
}
const ground = (x: number, z: number) => groundR(x, z)[0];

/** Collider for the table (the visitors walk round it). */
export function presepioColliders(box: (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => unknown, FLOOR: number) {
  box(-7.3, 7.3, FLOOR, FLOOR + 4, SHOP + 3.2, SHOP + 3.4);   // the shop's back wall
  box(P.x0 - 0.2, P.x1 + 0.2, FLOOR, FLOOR + 2.4, P.z0 - 0.2, P.z1 + 0.2);   // (high: no climbing onto it)
}

export function buildPresepio(FLOOR: number): THREE.Group {
  seed = 7;
  const grp = new THREE.Group(); grp.name = 'presepio';
  const b = new Batch();
  const Y = (x: number, z: number) => FLOOR + ground(x, z);

  // ---- the landscape: a grid with vertex colours (sand, the rocky banks, olive-green patches)
  const dx = 0.1, nx = Math.round((P.x1 - P.x0) / dx), nz = Math.round((P.z1 - P.z0) / dx);
  const pos: number[] = [], col: number[] = [], idx: number[] = [], uvs: number[] = [], rw: number[] = [];
  const sand = new THREE.Color('#ffe2a0'), sand2 = new THREE.Color('#f2c088'), green = new THREE.Color('#6f7a3a');
  const c = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = P.x0 + i * dx, z = P.z0 + j * dx, [h, rk] = groundR(x, z);
    pos.push(x, FLOOR + h, z); uvs.push(x / 0.9, z / 0.9); rw.push(Math.min(1, rk * 1.4));
    c.copy(sand).lerp(sand2, 0.5 + 0.5 * noise(x * 5, z * 5));
    if (z > DESERT) { const g = 0.5 + 0.5 * noise(x * 1.1 + 4, z * 1.3); if (g > 0.42) c.lerp(green, 0.75 * sstep(0.42, 0.68, g)); }
    else { const od = Math.hypot((x + 3.5) / 1.6, (z + 18.4) / 1.9); if (od < 1) c.lerp(new THREE.Color('#4a5228'), 0.75 * sstep(1, 0.55, od + 0.15 * noise(x * 6, z * 6))); }
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, bb = a + 1, cc = a + nx + 1, d = cc + 1; idx.push(a, cc, bb, bb, cc, d); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('rockw', new THREE.Float32BufferAttribute(rw, 1));
  geo.setIndex(idx); geo.computeVertexNormals();
  const landM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: phTex('sand'), normalMap: phTex('sand', false), normalScale: new THREE.Vector2(0.8, 0.8) });
  const rockMap = phTex('rock');
  landM.onBeforeCompile = (sh) => {
    sh.uniforms.rockMap = { value: rockMap };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float rockw;\nvarying float vRock;\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = rockw; vP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D rockMap;\nvarying float vRock;\nvarying vec3 vP;' + SPOT_FN)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 rk = texture2D(rockMap, vec2(vP.x + vP.z * 0.3, vP.y * 2.2 + vP.z * 0.6) * 0.9).rgb * vec3(0.5, 0.47, 0.43);\ndiffuseColor.rgb = mix(diffuseColor.rgb, rk, smoothstep(0.15, 0.6, vRock));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float sp = vilaSpot(vP.xz); totalEmissiveRadiance += diffuseColor.rgb * (0.36 + 0.42 * sp) * mix(vec3(1.0), vec3(1.0, 0.85, 0.62), sp); }');
  };
  landM.customProgramCacheKey = () => 'presepio-land';
  grp.add(new THREE.Mesh(geo, landM));

  // ---- the table's sides: grey stone-faced wall with a pale coping; a dark wooden picket fence on parts of the rim
  const stoneW = new THREE.MeshBasicMaterial({ map: phTex('wall'), color: '#a8a8c0' });
  b.setUV(stoneW, 1.0);
  const cap = new THREE.MeshBasicMaterial({ color: '#a8acc8' });
  const ew = 0.2;
  for (const [x0, x1, z0, z1] of [[P.x0 - ew, P.x0, P.z0 - ew, P.z1 + ew], [P.x1, P.x1 + ew, P.z0 - ew, P.z1 + ew], [P.x0, P.x1, P.z0 - ew, P.z0], [P.x0, P.x1, P.z1, P.z1 + ew]]) {
    bx(b, stoneW, x0, x1, FLOOR, FLOOR + P.wall + 0.12, z0, z1);
    bx(b, cap, x0 - 0.03, x1 + 0.03, FLOOR + P.wall + 0.12, FLOOR + P.wall + 0.17, z0 - 0.03, z1 + 0.03);
  }
  const wood = selfLit('#4a2e1e', 0.25);
  const fence = (x0: number, z0: number, x1: number, z1: number, h = 0.45) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.12);
    for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n, z = z0 + ((z1 - z0) * k) / n; b.box(wood, 0.07, h, 0.025, x, FLOOR + P.wall + 0.17, z, Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2); }
    for (const y of [0.12, h - 0.1]) b.add(wood, new THREE.BoxGeometry(0.03, 0.05, Math.hypot(x1 - x0, z1 - z0)), trs((x0 + x1) / 2, FLOOR + P.wall + 0.17 + y, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0)));
  };
  fence(P.x0 - 0.1, -18, P.x0 - 0.1, -11);       // the west side by the oasis and the Temple
  fence(P.x1 + 0.1, -14, P.x1 + 0.1, -9);

  // ---- placement helpers
  const taken: [number, number, number][] = [];
  const free = (x: number, z: number, r: number) => taken.every(([a, c2, rr]) => Math.hypot(a - x, c2 - z) > r + rr);
  const inside = (x: number, z: number, m: number) => x > P.x0 + m && x < P.x1 - m && z > P.z0 + m && z < P.z1 - m;
  const notRock = (x: number, z: number, r: number) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, c2]) => groundR(x + a, z + c2)[1] < 0.02);
  const okSpot = (x: number, z: number, r: number) => inside(x, z, r + 0.05) && free(x, z, r) && notRock(x, z, r);

  // ---- materials of the little world (beige and cream, warm-lit)
  const beige = texLit('plaster', '#e6d4ac', 0.42, 1.2, false), cream = texLit('plaster', '#efe6d0', 0.42, 1.2, false), whiteH = texLit('plaster', '#f4f0e8', 0.42, 1.2, false), ochreH = texLit('plaster', '#d6a862', 0.42, 1.2, false);
  for (const m of [beige, cream, whiteH, ochreH]) b.setUV(m, 0.45);
  const dark = selfLit('#3a2a1a', 0.1), litWin = selfLit('#ffc766', 1.4, 0.5);
  const stoneB = texLit('rock', '#b0a898', 0.3, 1); b.setUV(stoneB, 0.35);
  const palmT = selfLit('#6a5236', 0.25);
  const olive = selfLit('#7f8a5e', 0.32), olive2 = selfLit('#68764a', 0.3), cypress = selfLit('#34502e', 0.3);
  const shutter = selfLit('#3a6a9a', 0.3), wood2 = selfLit('#6a4428', 0.25), awning = [selfLit('#b8402a', 0.4, 0.9, { side: THREE.DoubleSide }), selfLit('#e8dcc0', 0.45, 0.9, { side: THREE.DoubleSide }), selfLit('#3a6a8a', 0.4, 0.9, { side: THREE.DoubleSide })];
  const archG = new THREE.CircleGeometry(1, 10, 0, Math.PI);

  // a cube house of the photos: beige plaster, flat roof with a parapet, arched doors (some lit), small windows with
  // blue shutters; sometimes an upper room (with a dome or an arcade), an outside stair to the roof, a market awning,
  // or a narrow tower with a dome
  const house = (x: number, z: number, ry: number, m: THREE.Material, big = 1, dome = 0) => {
    const y = Y(x, z);
    const cs = Math.cos(ry), sn = Math.sin(ry), at = (lx: number, lz: number) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs] as const;
    /** A door or window on the front (f = -1) or back (f = 1) face: a dark or lit panel, arched on top if `arch`. */
    const opening = (lx: number, ly: number, f: number, ww: number, hh: number, mat: THREE.Material, arch: boolean, d: number) => {
      const [fx, fz] = at(lx, f * (d / 2 + 0.003));
      b.box(mat, ww, hh, 0.005, fx, y + ly, fz, ry);
      if (arch) b.add(mat, archG, trs(fx, y + ly + hh, fz, ry + (f < 0 ? Math.PI : 0), ww / 2, ww / 2, 1));
    };
    const parapet = (cx: number, cz: number, ww: number, d: number, top: number) => {
      for (const [lx, lz, a, c2] of [[0, -d / 2, ww, 0.012], [0, d / 2, ww, 0.012], [-ww / 2, 0, 0.012, d], [ww / 2, 0, 0.012, d]] as const) {
        const [px, pz] = at(cx + lx, cz + lz); b.box(m, a + 0.004, 0.022 * big, c2 + 0.004, px, top, pz, ry);
      }
    };
    if (rnd() < 0.05) {   // a narrow tower with a little dome
      const w = 0.12 * big, h = (0.42 + rnd() * 0.2) * big;
      b.box(m, w, h + 0.05, w, x, y - 0.05, z, ry);
      b.add(m, new THREE.SphereGeometry(w * 0.48, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), trs(x, y + h, z, ry));
      for (const f of [-1, 1]) opening(0, h * 0.72, f, 0.026 * big, 0.04 * big, rnd() < 0.5 ? litWin : dark, true, w);
      opening(0, 0, -1, 0.035 * big, 0.06 * big, dark, true, w);
      taken.push([x, z, w]);
      return;
    }
    const w = (0.2 + rnd() * 0.24) * big, dd = (0.18 + rnd() * 0.18) * big, h = (0.16 + rnd() * 0.16) * big;
    b.box(m, w, h + 0.05, dd, x, y - 0.05, z, ry);
    parapet(0, 0, w, dd, y + h);
    // doors and windows on both long faces
    for (const f of [-1, 1]) {
      const dx = (rnd() - 0.5) * w * 0.4, lit = rnd() < 0.35;
      opening(dx, 0, f, 0.04 * big, 0.055 * big, lit ? litWin : dark, rnd() < 0.7, dd);
      const nw = Math.floor(rnd() * 3);
      for (let k = 0; k < nw; k++) {
        const wx = (k ? 1 : -1) * w * 0.3 + (rnd() - 0.5) * 0.02, wy = h * (0.45 + rnd() * 0.2);
        opening(wx, wy, f, 0.022 * big, 0.03 * big, rnd() < 0.25 ? litWin : dark, rnd() < 0.4, dd);
        if (rnd() < 0.4) for (const sx of [-1, 1]) { const [px, pz] = at(wx + sx * 0.019 * big, f * (dd / 2 + 0.004)); b.box(shutter, 0.014 * big, 0.03 * big, 0.004, px, y + wy, pz, ry); }
      }
    }
    // an upper room at the back (a dome on it, or an arcade on its front)
    if (rnd() < 0.4) {
      const uw = w * 0.5, ud = dd * 0.55, uh = h * 0.6, ux = (rnd() < 0.5 ? -1 : 1) * w * 0.22, uz = dd * 0.2;
      const [px, pz] = at(ux, uz);
      b.box(m, uw, uh, ud, px, y + h, pz, ry);
      parapet(ux, uz, uw, ud, y + h + uh);
      if (rnd() < 0.35) { const [qx, qz] = at(ux, uz); b.add(m, new THREE.SphereGeometry(Math.min(uw, ud) * 0.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), trs(qx, y + h + uh, qz, ry)); }
      else if (rnd() < 0.5) for (const k of [-1, 0, 1]) { const [qx, qz] = at(ux + k * uw * 0.3, uz - ud / 2 - 0.003); b.box(dark, uw * 0.18, uh * 0.5, 0.005, qx, y + h, qz, ry); b.add(dark, archG, trs(qx, y + h + uh * 0.5, qz, ry + Math.PI, uw * 0.09, uw * 0.09, 1)); }
      else { const [qx, qz] = at(ux, uz - ud / 2 - 0.003); b.box(rnd() < 0.4 ? litWin : dark, 0.022 * big, 0.03 * big, 0.005, qx, y + h + uh * 0.4, qz, ry); }
    } else if (rnd() < dome) { b.add(m, new THREE.SphereGeometry(Math.min(w, dd) * 0.32, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), trs(x, y + h + 0.01, z, ry)); }
    // an outside stair up the side to the roof
    if (rnd() < 0.28) {
      const n = 6, sd = rnd() < 0.5 ? -1 : 1;
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, [px, pz] = at(sd * (w / 2 + 0.014), -dd / 2 + dd * 0.15 + t * dd * 0.7); b.box(m, 0.028, (h * (k + 1)) / n, dd * 0.7 / n + 0.002, px, y, pz, ry); }
    }
    // a market awning over the front door, on two poles
    if (rnd() < 0.12) {
      const [px, pz] = at(0, -dd / 2 - 0.05 * big);
      b.add(pick(awning), new THREE.PlaneGeometry(w * 0.7, 0.1 * big).rotateX(-Math.PI / 2 + 0.35), trs(px, y + 0.085 * big, pz, ry));
      for (const sx of [-1, 1]) { const [qx, qz] = at(sx * w * 0.33, -dd / 2 - 0.095 * big); b.box(wood2, 0.005, 0.075 * big, 0.005, qx, y, qz, ry); }
    }
    taken.push([x, z, Math.max(w, dd) * 0.62]);
  };
  // palm fronds: a cut-out texture of leaflets either side of the rib, on a drooping strip
  const frondTex = tex(64, 256, (g) => {
    g.clearRect(0, 0, 64, 256);
    g.lineCap = 'round';
    for (let yy = 6; yy < 250; yy += 6) {
      const L = 27 * Math.sin(Math.PI * Math.min(1, (256 - yy) / 230)) + 3;
      g.strokeStyle = (yy / 6) % 2 ? '#5f7a3a' : '#4f6a30'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(32, yy); g.lineTo(32 - L, yy - 12); g.moveTo(32, yy); g.lineTo(32 + L, yy - 12); g.stroke();
    }
    g.strokeStyle = '#7a8a4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 256); g.lineTo(32, 2); g.stroke();
  });
  const frondM = new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, emissive: '#ffffff', emissiveMap: frondTex, emissiveIntensity: 0.32 });
  b.setUV(frondM, 1, true);   // keep the strip's own UVs (the cut-out)
  const frondG = (() => { const g = new THREE.PlaneGeometry(0.07, 0.2, 1, 8); g.translate(0, 0.1, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 0.2; p.setZ(i, -0.13 * v * v); p.setX(i, p.getX(i) * (1 - 0.15 * v)); } g.computeVertexNormals(); return g; })();
  const palm = (x: number, z: number, s = 1) => {
    const y = Y(x, z), h = (0.3 + rnd() * 0.25) * s, lean = (rnd() - 0.5) * 0.5, la = rnd() * 6.28;
    // a slightly curved trunk, its top offset by the lean
    const tg = new THREE.CylinderGeometry(0.0075 * s, 0.012 * s, h, 6, 5); tg.translate(0, h / 2, 0);
    const tp = tg.attributes.position;
    for (let i = 0; i < tp.count; i++) { const t = tp.getY(i) / h, off = lean * 0.18 * h * t * t; tp.setX(i, tp.getX(i) + Math.cos(la) * off); tp.setZ(i, tp.getZ(i) + Math.sin(la) * off); }
    tg.computeVertexNormals();
    b.add(palmT, tg, trs(x, y, z));
    const tx = x + Math.cos(la) * lean * 0.18 * h, tz = z + Math.sin(la) * lean * 0.18 * h, ty = y + h;
    b.add(wood2, new THREE.SphereGeometry(0.012 * s, 6, 4), trs(tx, ty - 0.008 * s, tz));   // the crown and its dates
    const nf = 11 + Math.floor(rnd() * 4);
    for (let k = 0; k < nf; k++) b.add(frondM, frondG, trs(tx, ty - 0.004, tz, (k / nf) * Math.PI * 2 + rnd() * 0.4, s * (0.85 + rnd() * 0.3), s, s, -(0.7 + rnd() * 0.7), 0));
    for (let k = 0; k < 3; k++) b.add(frondM, frondG, trs(tx, ty, tz, rnd() * 6.28, s * 0.7, s * 0.7, s * 0.7, -0.2 - rnd() * 0.2, 0));
    taken.push([x, z, 0.05]);
  };
  /** An olive tree (a twisted trunk and clumps of grey-green leaves), a bush, or (tall > 1.5) a cypress. */
  const tree = (x: number, z: number, m: THREE.Material, r: number, tall = 1) => {
    const y = Y(x, z);
    if (tall > 1.5) {
      b.add(palmT, new THREE.CylinderGeometry(0.004, 0.006, r, 5), trs(x, y + r * 0.5, z));
      b.add(cypress, new THREE.IcosahedronGeometry(r, 1), trs(x, y + r * 1.9, z, rnd() * 3, 0.55, tall * 1.1, 0.55));
      taken.push([x, z, r * 0.5]);
      return;
    }
    const lean = (rnd() - 0.5) * 0.6;
    b.add(palmT, new THREE.CylinderGeometry(0.005, 0.009, r * 1.3, 5), trs(x, y + r * 0.6, z, rnd() * 6, 1, 1, 1, lean, 0));
    const leafM = m === olive && rnd() < 0.5 ? olive2 : m;
    const nc = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < nc; k++) {
      const a = rnd() * 6.28, d = r * (0.3 + rnd() * 0.5);
      b.add(leafM, new THREE.IcosahedronGeometry(r * (0.55 + rnd() * 0.3), 1), trs(x + Math.cos(a) * d, y + r * (1.15 + rnd() * 0.5) * tall, z + Math.sin(a) * d, rnd() * 3, 1, 0.75, 1));
    }
    taken.push([x, z, r * 0.7]);
  };
  const tentM = selfLit('#efe8d8', 0.5, 0.9, { side: THREE.DoubleSide });
  const tent = (x: number, z: number, ry: number) => {   // a white awning tent on poles
    const y = Y(x, z), w = 0.5, d = 0.4;
    b.add(tentM, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2 + 0.25), trs(x, y + 0.26, z, ry));
    for (const [a, c2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const cs = Math.cos(ry), sn = Math.sin(ry), lx = a * w / 2, lz = c2 * d / 2; b.box(palmT, 0.01, c2 < 0 ? 0.32 : 0.2, 0.01, x + lx * cs + lz * sn, y, z - lx * sn + lz * cs); }
    taken.push([x, z, 0.3]);
  };

  // ================= the DESERT (near the door)
  // the oasis: a dark irregular pond ringed with stones, palms and white tents, camels
  const waterM = new THREE.MeshStandardMaterial({ color: '#101418', roughness: 0.05, metalness: 0.4, emissive: '#141a30', emissiveIntensity: 0.4 });
  const pond = (x: number, z: number, r: number, ring: boolean) => {
    const sh = new THREE.Shape(); for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 2, rr = r * (ring ? 1 : 0.8 + 0.25 * Math.sin(a * 3 + 1)); k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const y = Y(x, z);
    b.add(waterM, new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), trs(x, y + 0.02, z));
    const n = Math.round(r * 30);
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; b.add(stoneB, new THREE.DodecahedronGeometry(ring ? 0.07 : 0.05, 0), trs(x + Math.cos(a) * r * 1.02, y + 0.03, z + Math.sin(a) * r * 1.02, k, 1.2, ring ? 0.8 : 0.6, 1)); if (ring) b.add(stoneB, new THREE.DodecahedronGeometry(0.06, 0), trs(x + Math.cos(a + 0.1) * r * 1.02, y + 0.11, z + Math.sin(a + 0.1) * r * 1.02, k)); }
    taken.push([x, z, r + 0.1]);
  };
  pond(-3.5, -18.4, 0.7, false);
  for (let k = 0; k < 11; k++) { const a = k * 0.62, r = 0.95 + rnd() * 0.5, x = -3.5 + Math.cos(a) * r, z = -18.4 + Math.sin(a) * r * 0.9; if (inside(x, z, 0.1)) palm(x, z, 1.3 + rnd() * 0.4); }
  for (const [x, z, ry] of [[-2.6, -19.6, 0.3], [-3.0, -15.6, -0.2], [-1.7, -14.4, 0.1], [-3.9, -14.2, 0.5], [-1.2, -12.9, 0.2], [-2.0, -17.2, 0.8], [-0.6, -18.6, -0.4], [2.3, -19.6, 0.3], [-2.4, -11.6, 0.1], [2.6, -16.8, -0.5]]) tent(x, z, ry);
  // the blue-striped tent
  {
    const x = 0.7, z = -19.0, y = Y(x, z);
    const stripes = new THREE.MeshStandardMaterial({ map: tex(128, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = ['#2a8ab0', '#e8f0f0', '#1a4a6a', '#e8f0f0'][i % 4]; g.fillRect(i * 8, 0, 8, 64); } }), emissive: '#ffffff', emissiveIntensity: 0.35, roughness: 0.9 });
    stripes.emissiveMap = stripes.map;
    b.add(stripes, new THREE.CylinderGeometry(0.02, 0.26, 0.28, 4, 1, true).rotateY(Math.PI / 4), trs(x, y + 0.38, z));
    b.add(stripes, new THREE.CylinderGeometry(0.26, 0.26, 0.24, 4, 1, true).rotateY(Math.PI / 4), trs(x, y + 0.12, z));
    b.box(dark, 0.1, 0.18, 0.005, x, y, z - 0.186);
    taken.push([x, z, 0.32]);
  }
  // the pyramids: three small in a row, two big ones behind, stacked like steps
  {
    const pm = texLit('sandstone', '#c8925a', 0.4); b.setUV(pm, 0.4);
    const pyr = (x: number, z: number, s: number, steps: number) => {
      const y = Y(x, z);
      for (let k = 0; k < steps; k++) { const w = s * (1 - k / steps); b.add(pm, new THREE.CylinderGeometry(w * 0.707 * (1 - 1 / steps) , w * 0.707, s * 0.65 / steps, 4, 1).rotateY(Math.PI / 4), trs(x, y + (s * 0.65 / steps) * (k + 0.5), z)); }
      taken.push([x, z, s * 0.6]);
    };
    pyr(-0.4, -15.8, 0.5, 4); pyr(0.4, -15.8, 0.5, 4); pyr(1.2, -15.9, 0.48, 1);
    pyr(0.2, -14.4, 0.95, 3); pyr(0.4, -13.0, 1.05, 3);
  }
  // the rocky ridge on the east: lumps of dark stone along it
  for (let k = 0; k < 160; k++) {
    const t = rnd(), [ax, az, cx, cz] = RIDGE, x = ax + (cx - ax) * t + (rnd() - 0.5) * 0.6, z = az + (cz - az) * t + (rnd() - 0.5) * 0.4;
    const s = 0.05 + rnd() * 0.08; b.add(stoneB, new THREE.DodecahedronGeometry(s, 0), trs(x, Y(x, z) - s * 0.2, z, rnd() * 3, 1.4, 0.5, 1));
  }
  // the Temple: a pale block with columns in a courtyard of brown wooden walls (west)
  {
    const cx = -3.4, cz = -12.6, y = Y(cx, cz), fw = selfLit('#6a3e22', 0.28);
    for (const [x0, x1, z0, z1] of [[-1.3, 1.3, -1.0, -0.94], [-1.3, 1.3, 0.94, 1.0], [-1.3, -1.24, -1, 1], [1.24, 1.3, -1, 1]]) bx(b, fw, cx + x0, cx + x1, y, y + 0.22, cz + z0, cz + z1);
    const tm = texLit('sandstone', '#f4ead4', 0.45); b.setUV(tm, 0.5);
    b.box(tm, 1.0, 0.1, 0.8, cx + 0.15, y, cz);
    b.box(tm, 0.8, 0.5, 0.6, cx + 0.15, y + 0.1, cz + 0.05);
    b.box(tm, 0.86, 0.06, 0.66, cx + 0.15, y + 0.6, cz + 0.05);
    for (let k = 0; k < 5; k++) b.add(tm, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), trs(cx - 0.2 + k * 0.17, y + 0.35, cz - 0.28));
    b.box(selfLit('#e8e0cc', 0.4), 0.9, 0.35, 0.3, cx - 0.3, y, cz + 0.62);   // the colonnaded wing behind
    for (let k = 0; k < 8; k++) b.box(dark, 0.04, 0.08, 0.004, cx - 0.7 + k * 0.11, y + 0.18, cz + 0.468);
    taken.push([cx, cz, 1.4]);
  }
  // the white town in the middle, the ochre domed town on the east (with its bell tower)
  let tries = 0;
  const town = (cx: number, cz: number, rx: number, rz: number, n: number, m: () => THREE.Material, dome: number, big = 1) => {
    let made = 0;
    for (tries = 0; made < n && tries < 4000; tries++) {
      const x = cx + (rnd() * 2 - 1) * rx, z = cz + (rnd() * 2 - 1) * rz;
      if (!okSpot(x, z, 0.24 * big)) continue;
      house(x, z, Math.round(rnd() * 4) * (Math.PI / 2) + (rnd() - 0.5) * 0.15, m(), big, dome);
      made++;
    }
  };
  town(-0.6, -11.4, 1.4, 1.0, 22, () => (rnd() < 0.7 ? whiteH : cream), 0.25);
  town(3.6, -13.8, 1.0, 2.0, 14, () => ochreH, 0.7, 1.15);
  { const x = 4.3, z = -15.8, y = Y(x, z); b.box(ochreH, 0.28, 0.9, 0.28, x, y, z); b.box(ochreH, 0.2, 0.25, 0.2, x, y + 0.9, z); b.box(litWin, 0.08, 0.12, 0.004, x, y + 0.95, z - 0.102); b.add(ochreH, new THREE.ConeGeometry(0.15, 0.14, 4).rotateY(Math.PI / 4), trs(x, y + 1.22, z)); taken.push([x, z, 0.25]); }
  // palms scattered over the sand
  for (let k = 0; k < 160; k++) { const x = P.x0 + 0.3 + rnd() * (P.x1 - P.x0 - 0.6), z = P.z0 + 0.3 + rnd() * (DESERT - P.z0); if (okSpot(x, z, 0.08) && rnd() < (x < 0 ? 0.9 : 0.4)) palm(x, z, 1 + rnd() * 0.5); }

  // ================= the MOUNTAIN in the middle and its castle (the photos: a long sand-coloured fortress, lit)
  {
    const cx = MT.x, cz = MT.z, y = Y(cx, cz) - 0.02;
    const fm = texLit('sandstone', '#f0d8a8', 0.5); b.setUV(fm, 0.5);
    const W = 2.1, D = 0.95, H = 0.34;
    for (const [x0, x1, z0, z1] of [[-W / 2, W / 2, -D / 2, -D / 2 + 0.07], [-W / 2, W / 2, D / 2 - 0.07, D / 2], [-W / 2, -W / 2 + 0.07, -D / 2, D / 2], [W / 2 - 0.07, W / 2, -D / 2, D / 2]])
      bx(b, fm, cx + x0, cx + x1, y, y + H, cz + z0, cz + z1);
    for (let k = 0; k < 22; k++) { const x = cx - W / 2 + 0.03 + (k / 21) * (W - 0.06); for (const zz of [-D / 2, D / 2 - 0.07]) bx(b, fm, x - 0.022, x + 0.022, y + H, y + H + 0.045, cz + zz, cz + zz + 0.07); }
    for (const [tx, tz] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) { b.box(fm, 0.22, H + 0.14, 0.22, cx + tx, y, cz + tz); for (let k = 0; k < 4; k++) b.box(fm, 0.05, 0.045, 0.05, cx + tx + ((k & 1) ? 0.085 : -0.085), y + H + 0.14, cz + tz + ((k & 2) ? 0.085 : -0.085)); }
    b.box(fm, 0.7, H + 0.24, 0.45, cx + 0.35, y, cz + 0.05);   // the keep
    b.box(fm, 0.3, 0.16, 0.3, cx + 0.5, y + H + 0.24, cz + 0.05);
    b.box(fm, 0.5, H * 0.6, 0.35, cx - 0.5, y, cz);           // inner buildings
    b.box(dark, 0.13, 0.19, 0.01, cx - 0.2, y, cz - D / 2 - 0.005);
    b.box(litWin, 0.09, 0.15, 0.012, cx - 0.2, y, cz - D / 2 - 0.004);
    for (let k = 0; k < 7; k++) b.box(litWin, 0.025, 0.04, 0.01, cx - 0.9 + k * 0.3, y + H * 0.55, cz - D / 2 - 0.004);
    for (let k = 0; k < 7; k++) b.box(litWin, 0.025, 0.04, 0.01, cx - 0.9 + k * 0.3, y + H * 0.55, cz + D / 2 + 0.004);
    // the rocky slopes: boulders on the risers, palms and bushes on the ledges, a few houses on the lower ledges
    for (let k = 0; k < 260; k++) {
      const a = rnd() * Math.PI * 2, r = 0.55 + rnd() * 0.45, x = cx + Math.cos(a) * MT.rx * r, z = cz + Math.sin(a) * MT.rz * r;
      if (!inside(x, z, 0.1)) continue;
      if (groundR(x, z)[1] > 0.5) { const sz = 0.05 + rnd() * 0.1; b.add(stoneB, new THREE.DodecahedronGeometry(sz, 0), trs(x, Y(x, z) - sz * 0.3, z, rnd() * 3, 1.2, 0.8, 1)); }
      else if (rnd() < 0.3) palm(x, z, 0.9 + rnd() * 0.3);
      else if (rnd() < 0.5) tree(x, z, olive, 0.04);
      else if (r > 0.75 && rnd() < 0.5) { const ry = Math.atan2(x - cx, z - cz); house(x, z, ry, rnd() < 0.5 ? beige : cream, 0.9, 0.1); }
    }
    taken.push([cx, cz, Math.max(MT.rx, MT.rz) * 1.02]);
  }

  // ================= the VILLAGES (toward the far end)
  // the domed chapel with its bell tower (west), the noria (east), the round stone pond near the far end
  {
    const cx = -3.9, cz = -8.6, y = Y(cx, cz), m = beige;
    b.box(m, 0.9, 0.35, 0.5, cx, y, cz); b.add(m, new THREE.SphereGeometry(0.2, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), trs(cx + 0.1, y + 0.35, cz));
    b.add(m, new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14), trs(cx + 0.1, y + 0.39, cz));
    b.box(m, 0.2, 0.75, 0.2, cx - 0.4, y, cz - 0.1); b.box(dark, 0.08, 0.12, 0.004, cx - 0.4, y + 0.55, cz - 0.202);
    b.add(m, new THREE.ConeGeometry(0.13, 0.15, 4).rotateY(Math.PI / 4), trs(cx - 0.4, y + 0.82, cz - 0.1));
    for (const k of [-0.25, 0, 0.25]) { b.box(dark, 0.09, 0.16, 0.004, cx + 0.15 + k, y, cz - 0.252); }
    taken.push([cx, cz, 0.7]);
  }
  {
    const cx = 4.0, cz = -1.6, y = Y(cx, cz), wd = selfLit('#7a6a5a', 0.3);
    b.add(wd, new THREE.TorusGeometry(0.22, 0.025, 6, 20), trs(cx, y + 0.3, cz, Math.PI / 2));
    for (let k = 0; k < 8; k++) b.add(wd, new THREE.BoxGeometry(0.012, 0.42, 0.012), trs(cx, y + 0.3, cz, Math.PI / 2, 1, 1, 1, (k / 8) * Math.PI, 0));
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; b.box(stoneB, 0.03, 0.03, 0.03, cx, y + 0.3 + Math.sin(a) * 0.23, cz + Math.cos(a) * 0.23); }
    b.box(wd, 0.03, 0.32, 0.03, cx, y, cz + 0.06); b.box(wd, 0.03, 0.32, 0.03, cx, y, cz - 0.06); 
    b.add(stoneB, new THREE.CylinderGeometry(0.3, 0.3, 0.12, 16), trs(cx - 0.35, y + 0.06, cz));
    taken.push([cx, cz, 0.45]);
  }
  pond(-1.4, -0.7, 0.55, true);
  // clusters of beige cube houses between the banks, olive groves and cypresses in the gaps
  const vill: [number, number, number, number][] = [[-1.6, -9.4, 1.6, 0.6], [2.4, -9.2, 1.6, 0.6], [-1.4, -7.4, 1.6, 0.7], [1.8, -7.2, 1.8, 0.7], [-3.2, -5.0, 1.4, 0.7], [0.6, -5.0, 2.0, 0.7], [-1.0, -2.8, 2.2, 0.7], [3.0, -2.8, 1.2, 0.7], [1.4, -0.4, 1.6, 0.5], [-4.2, -0.4, 1.0, 0.5]];
  for (const [cx, cz, rx, rz] of vill) town(cx, cz, rx, rz, Math.round(rx * rz * 14), () => (rnd() < 0.6 ? beige : cream), 0.08);
  for (let k = 0; k < 1100; k++) {
    const x = P.x0 + 0.15 + rnd() * (P.x1 - P.x0 - 0.3), z = DESERT + rnd() * (P.z1 - DESERT - 0.15);
    if (!okSpot(x, z, 0.05)) continue;
    const r = rnd();
    if (r < 0.55) tree(x, z, olive, 0.05 + rnd() * 0.04); else if (r < 0.7) tree(x, z, cypress, 0.04, 2.2); else if (r < 0.85) palm(x, z, 0.9 + rnd() * 0.4); else tree(x, z, olive, 0.035, 0.7);
  }
  // dark green hedges along the rocky banks' lips (the photos' moss strips)
  const hedge = selfLit('#3e5a2a', 0.3);
  for (const bz of BANKS) for (let x = P.x0 + 0.2; x < P.x1 - 0.2; x += 0.07 + rnd() * 0.05) {
    if (rnd() < 0.35) continue;
    const z = bz + 0.35 * Math.sin(x * 0.9 + bz) - 0.42 + (rnd() - 0.5) * 0.06;
    if (!inside(x, z, 0.05) || groundR(x, z)[1] > 0.3 || !free(x, z, 0.02)) continue;
    const r = 0.03 + rnd() * 0.025; b.add(hedge, new THREE.IcosahedronGeometry(r, 1), trs(x, Y(x, z) + r * 0.4, z, rnd() * 3, 1.3, 0.7, 1));
  }
  // little fences along some terraces
  for (const bz of BANKS) if (rnd() < 0.6) { const x0 = P.x0 + 0.5 + rnd() * 4; for (let k = 0; k < 18; k++) { const x = x0 + k * 0.1, z = bz - 0.45; if (inside(x, z, 0.1)) b.box(wood, 0.008, 0.06, 0.008, x, Y(x, z), z); } }

  const g = b.build('presepio', false);
  grp.add(g);

  // ---- the figures (instanced): people in robes, shepherds with sheep, camels and their riders in the desert
  // (the clay figures of the photos, ~7.5 cm: a robe flaring to the ground, shoulders, a head under a headcloth;
  //  shepherds carry a staff; camels and sheep with their own shapes and colours)
  const N = 1400;
  const body = new THREE.LatheGeometry([[0.0, 0], [0.019, 0], [0.018, 0.012], [0.0145, 0.032], [0.0122, 0.05], [0.0135, 0.057], [0.011, 0.062], [0.005, 0.064], [0, 0.064]].map(([r, yy]) => new THREE.Vector2(r, yy)), 9);
  const arms = new THREE.CylinderGeometry(0.004, 0.0045, 0.03, 5); arms.rotateZ(0.25); arms.translate(0.013, 0.046, 0.004);
  const bodyG = mergeGeos([body, arms, arms.clone().scale(-1, 1, 1)]);
  const head = new THREE.SphereGeometry(0.0092, 8, 6); head.translate(0, 0.0725, 0.001);
  const cloth = new THREE.SphereGeometry(0.0108, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62); cloth.scale(1, 1.05, 1.08); cloth.translate(0, 0.0735, -0.0015);
  const staffG = new THREE.CylinderGeometry(0.0013, 0.0013, 0.1, 4); staffG.translate(0.02, 0.05, 0.008);
  const figM = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const clothM = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  warmSpots(figM, 0.5); warmSpots(clothM, 0.5);
  const skinM = new THREE.MeshStandardMaterial({ roughness: 0.7, color: '#c99a72', emissive: '#5a3c2a', emissiveIntensity: 0.5 });
  const bodies = new THREE.InstancedMesh(bodyG, figM, N), heads = new THREE.InstancedMesh(head, skinM, N), cloths = new THREE.InstancedMesh(cloth, clothM, N);
  const staffs = new THREE.InstancedMesh(staffG, selfLit('#5a3a22', 0.3), 300);
  const robes = ['#6a3a2a', '#3a4a6a', '#7a6a4a', '#5a4a5a', '#4a5a3a', '#a08060', '#e0d8c8', '#7a4a2a', '#3a3a3a', '#a8864a', '#8a2a2a', '#2a5a6a'];
  const cloths_ = ['#e8e0d0', '#d8c8a0', '#a83a2a', '#3a5a8a', '#f0ece4', '#8a7a5a', '#c8a860'];
  // sheep: a woolly body, a dark head and legs (vertex colours)
  const sheepG = mergeGeosColored([
    [new THREE.IcosahedronGeometry(0.019, 1).scale(1.4, 0.95, 1).translate(0, 0.026, 0), '#f2ece0'],
    [new THREE.BoxGeometry(0.014, 0.012, 0.011).translate(0.029, 0.03, 0), '#3a3028'],
    ...[[0.015, 0.008], [0.015, -0.008], [-0.015, 0.008], [-0.015, -0.008]].map(([lx, lz]) => [new THREE.CylinderGeometry(0.0025, 0.0025, 0.016, 4).translate(lx, 0.008, lz), '#3a3028'] as [THREE.BufferGeometry, string]),
  ]);
  const sheep = new THREE.InstancedMesh(sheepG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 500);
  warmSpots(sheep.material as THREE.Material, 0.45);
  // camels: long legs, a deep body with its hump, the neck curving forward to the head
  const camelG = mergeGeosColored([
    [new THREE.SphereGeometry(0.03, 10, 7).scale(1.75, 0.95, 0.85).translate(0, 0.095, 0), '#b08a58'],
    [new THREE.SphereGeometry(0.022, 8, 6).scale(1.1, 1, 0.9).translate(-0.006, 0.12, 0), '#a88050'],
    [new THREE.CylinderGeometry(0.0075, 0.011, 0.075, 6).rotateZ(-0.75).translate(0.07, 0.122, 0), '#b08a58'],
    [new THREE.BoxGeometry(0.036, 0.014, 0.015).rotateZ(-0.15).translate(0.098, 0.15, 0), '#a88050'],
    [new THREE.CylinderGeometry(0.002, 0.003, 0.03, 4).rotateZ(0.6).translate(-0.06, 0.09, 0), '#8a6a40'],
    ...[[0.034, 0.014], [0.034, -0.014], [-0.034, 0.014], [-0.034, -0.014]].map(([lx, lz]) => [new THREE.CylinderGeometry(0.004, 0.005, 0.08, 5).translate(lx, 0.04, lz), '#9a7848'] as [THREE.BufferGeometry, string]),
  ]);
  const camels = new THREE.InstancedMesh(camelG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 140);
  warmSpots(camels.material as THREE.Material, 0.45);
  const m4 = new THREE.Matrix4(), cc = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  let n = 0, ns = 0, nc = 0, nst = 0;
  const person = (x: number, z: number, color?: string, s = 1, yOff = 0, staff = false) => {
    if (n >= N) return;
    m4.compose(new THREE.Vector3(x, Y(x, z) + yOff, z), new THREE.Quaternion().setFromAxisAngle(up, rnd() * 6.28), new THREE.Vector3(s, s * (0.9 + rnd() * 0.2), s));
    bodies.setMatrixAt(n, m4); heads.setMatrixAt(n, m4); cloths.setMatrixAt(n, m4);
    cc.set(color ?? pick(robes)); bodies.setColorAt(n, cc);
    cc.set(pick(cloths_)); cloths.setColorAt(n, cc);
    if ((staff || rnd() < 0.12) && nst < 300) staffs.setMatrixAt(nst++, m4);
    n++;
  };
  // caravans of camels across the desert (some ridden), and round the oasis
  for (let k = 0; k < 220 && nc < 130; k++) {
    const near = rnd() < 0.5, x = near ? -3.5 + (rnd() - 0.5) * 2.8 : -2.5 + rnd() * 6, z = near ? -18.0 + (rnd() - 0.5) * 5 : -20 + rnd() * 8;
    if (!okSpot(x, z, 0.06)) continue;
    const yaw = rnd() * 6.28;
    m4.compose(new THREE.Vector3(x, Y(x, z), z), new THREE.Quaternion().setFromAxisAngle(up, yaw), new THREE.Vector3(1, 1, 1));
    camels.setMatrixAt(nc++, m4);
    if (rnd() < 0.45) person(x + 0.004, z, pick(['#e8e0d0', '#6a3a2a', '#2a4a7a', '#8a2a2a']), 0.8, 0.085);
    taken.push([x, z, 0.06]);
  }
  // people: thin in the desert, crowds in the towns and villages
  for (let k = 0; k < 60000 && n < N; k++) {
    const x = P.x0 + 0.1 + rnd() * (P.x1 - P.x0 - 0.2), z = P.z0 + 0.1 + rnd() * (P.z1 - P.z0 - 0.2);
    if (!okSpot(x, z, 0.015)) continue;
    if (z < DESERT - 2.5 && rnd() > 0.3) continue;
    person(x, z, undefined, 0.9);
  }
  // flocks of sheep with a shepherd on the terraces
  for (let f = 0; f < 10; f++) {
    const fx = P.x0 + 0.5 + rnd() * (P.x1 - P.x0 - 1), fz = DESERT + 0.5 + rnd() * (P.z1 - DESERT - 1);
    if (!okSpot(fx, fz, 0.1)) continue;
    person(fx, fz, '#6a5a3a', 1, 0, true);
    for (let k = 0; k < 26 && ns < 500; k++) {
      const x = fx + (rnd() - 0.5) * 0.7, z = fz + (rnd() - 0.5) * 0.4;
      if (!okSpot(x, z, 0.02)) continue;
      m4.compose(new THREE.Vector3(x, Y(x, z), z), new THREE.Quaternion().setFromAxisAngle(up, rnd() * 6.28), new THREE.Vector3(1, 1, 1));
      sheep.setMatrixAt(ns++, m4);
    }
  }
  bodies.count = heads.count = cloths.count = n; sheep.count = ns; camels.count = nc; staffs.count = nst;
  for (const im of [bodies, heads, cloths, staffs, sheep, camels]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); grp.add(im); }
  // the warm pools of the roof's spotlights on everything (the sand has its own)
  grp.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material !== landM) warmSpots(m.material as THREE.Material); });
  return grp;
}

/** mergeGeos with a flat vertex colour per part. */
function mergeGeosColored(parts: [THREE.BufferGeometry, string][]): THREE.BufferGeometry {
  const g = mergeGeos(parts.map(([p]) => p));
  const col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
  let o = 0;
  for (const [p, hex] of parts) {
    c.set(hex);
    const cnt = (p.index ? p.index.count : p.attributes.position.count);
    for (let i = 0; i < cnt; i++, o++) { col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function mergeGeos(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const g0 of gs) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, nn = g.attributes.normal, base = pos.length / 3;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nn.getX(i), nn.getY(i), nn.getZ(i)); idx.push(base + i); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx);
  return out;
}
