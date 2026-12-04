// Burger Ranch food, built from primitives in real metres (a burger is ~11 cm across): the burger (layers vary per
// recipe), the disposable cup (sodas and beer), the water bottle, the wrap, the nuggets / onion-ring box, the fries
// cup and the ice-cream cone. Each builder returns a Group standing on y = 0. Used on the counter tray and for the
// menu's thumbnails (renderThumbs).
import * as THREE from 'three';

export type FoodPart =
  | { k: 'burger'; patties?: number; cheese?: boolean; egg?: boolean; bacon?: boolean; lettuce?: boolean; tomato?: boolean; chicken?: boolean; middle?: boolean; big?: boolean }
  | { k: 'cup'; drink: 'sumol' | 'pepsi' | 'pepsiZero' | 'beer' }
  | { k: 'water' }
  | { k: 'wrap'; grilled?: boolean }
  | { k: 'box'; fill: 'nuggets' | 'rings' }
  | { k: 'fries'; sauce?: boolean }
  | { k: 'cone'; top: 'sundae' | 'breeze' };

const mats = new Map<string, THREE.MeshStandardMaterial>();
const M = (color: string, rough = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) => {
  const key = color + rough + JSON.stringify(extra);
  let m = mats.get(key);
  if (!m) mats.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra })));
  return m;
};
const texCache = new Map<string, THREE.CanvasTexture>();
function tex(key: string, w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  let t = texCache.get(key);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };

// ------------------------------------------------------------------ burger
function burger(o: Extract<FoodPart, { k: 'burger' }>): THREE.Group {
  const g = new THREE.Group(), r = o.big ? 0.064 : 0.056;
  const bun = M('#c98a3e', 0.55), crumb = M('#e9cf9c', 0.8), beef = M('#5a3018', 0.85), gold = M('#c98a2c', 0.75);
  let y = 0;
  const disc = (rad: number, h: number, m: THREE.Material, seg = 28) => { g.add(mesh(new THREE.CylinderGeometry(rad, rad, h, seg), m, 0, y + h / 2, 0)); y += h; };
  const cheese = () => { const c = mesh(new THREE.BoxGeometry(r * 1.6, 0.003, r * 1.6), M('#f4b81c', 0.45), 0, y + 0.0015, 0); c.rotation.y = Math.PI / 4; c.rotation.z = 0.04; g.add(c); y += 0.003; };
  const lettuce = () => {
    const s = new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.006, 24, 1);
    const p = s.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + Math.sin(a * 9) * 0.003); }
    s.computeVertexNormals(); g.add(mesh(s, M('#6fae3a', 0.7), 0, y + 0.003, 0)); y += 0.006;
  };
  // bottom bun
  g.add(mesh(new THREE.CylinderGeometry(r, r * 0.95, 0.018, 28), bun, 0, 0.009, 0)); y = 0.018;
  disc(r * 0.98, 0.002, crumb);
  const n = o.chicken ? 1 : (o.patties ?? 1);
  for (let i = 0; i < n; i++) {
    if (o.middle && i === 1) { disc(r * 0.98, 0.014, bun); disc(r * 0.98, 0.002, crumb); }
    if (o.chicken) disc(r * 1.04, 0.017, gold, 14);
    else disc(r * 1.02, 0.012, beef, 18);
    if (o.cheese) cheese();
  }
  if (o.bacon) for (const s of [-1, 1]) { const b = mesh(new THREE.BoxGeometry(r * 1.9, 0.003, 0.018), M('#8a3424', 0.7), 0, y + 0.0015, s * 0.014); b.rotation.y = s * 0.3; g.add(b); y += 0.002; }
  if (o.egg) { disc(r * 1.0, 0.006, M('#f6f3ea', 0.5)); g.add(mesh(new THREE.SphereGeometry(r * 0.38, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1), M('#f2a51a', 0.35), 0, y, 0)); }
  if (o.tomato) disc(r * 0.85, 0.006, M('#d13a2a', 0.5));
  if (o.lettuce) lettuce();
  // top bun: a squashed dome with sesame seeds
  const top = mesh(new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1), bun, 0, y, 0); g.add(top);
  const seed = new THREE.SphereGeometry(0.0022, 5, 3).scale(1.6, 0.6, 1), sm = M('#f6ecd0', 0.6);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, rr = r * 0.85 * Math.sqrt((i + 0.5) / 26), h = Math.sqrt(Math.max(0, 1 - (rr / r) ** 2)) * r * 0.62;
    const s = mesh(seed, sm, Math.cos(a) * rr, y + h, Math.sin(a) * rr); s.rotation.y = a; g.add(s);
  }
  return g;
}

// ------------------------------------------------------------------ disposable cup (with its print) and the beer
const CUP_PRINT: Record<string, { band: string; text: string; ink: string; lid: string }> = {
  sumol: { band: '#f28c1a', text: 'SUMOL', ink: '#ffffff', lid: '#f4f4f2' },
  pepsi: { band: '#1d4fa3', text: 'pepsi', ink: '#ffffff', lid: '#f4f4f2' },
  pepsiZero: { band: '#111214', text: 'pepsi ZERO', ink: '#3a7bd5', lid: '#1a1a1a' },
  beer: { band: '#c8102e', text: 'SUPER BOCK', ink: '#ffffff', lid: '' },
};
function cup(drink: keyof typeof CUP_PRINT): THREE.Group {
  const g = new THREE.Group(), P = CUP_PRINT[drink], H = 0.15, rT = 0.045, rB = 0.032;
  if (drink === 'beer') {
    // clear plastic cup, beer and foam showing
    g.add(mesh(new THREE.CylinderGeometry(rT * 0.97, rB * 0.97, H * 0.78, 24), M('#e3a12a', 0.25, { transparent: true, opacity: 0.92 }), 0, H * 0.39, 0));
    g.add(mesh(new THREE.CylinderGeometry(rT * 0.99, rT * 0.96, H * 0.14, 24), M('#fbf6e6', 0.8), 0, H * 0.85, 0));
    g.add(mesh(new THREE.CylinderGeometry(rT, rB, H, 24, 1, true), M('#ffffff', 0.05, { transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), 0, H / 2, 0));
    const lab = tex('cup-beer', 256, 64, (x) => { x.fillStyle = P.band; x.fillRect(0, 0, 256, 64); x.fillStyle = P.ink; x.font = '800 30px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(P.text, 128, 34); });
    g.add(mesh(new THREE.CylinderGeometry(rT * 0.88 + 0.0015, rT * 0.8 + 0.0015, 0.03, 24, 1, true), M('#ffffff', 0.5, { map: lab, transparent: true }), 0, H * 0.55, 0));
    return g;
  }
  const print = tex('cup-' + drink, 512, 256, (x) => {
    x.fillStyle = '#f7f6f1'; x.fillRect(0, 0, 512, 256);
    x.fillStyle = P.band; x.fillRect(0, 60, 512, 120);
    x.fillStyle = '#c8102e'; x.fillRect(0, 214, 512, 14);            // Burger Ranch red line
    x.fillStyle = P.ink; x.font = '900 64px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(P.text, 128, 122); x.fillText(P.text, 384, 122);
  });
  g.add(mesh(new THREE.CylinderGeometry(rT, rB, H, 28, 1, true), M('#ffffff', 0.5, { map: print, side: THREE.DoubleSide }), 0, H / 2, 0));
  g.add(mesh(new THREE.CircleGeometry(rB, 20).rotateX(Math.PI / 2), M('#f7f6f1'), 0, 0.001, 0));
  g.add(mesh(new THREE.CylinderGeometry(rT + 0.003, rT + 0.002, 0.008, 28), M(P.lid, 0.4), 0, H + 0.003, 0));
  g.add(mesh(new THREE.CylinderGeometry(rT * 0.75, rT + 0.002, 0.006, 28), M(P.lid, 0.4), 0, H + 0.01, 0));
  const straw = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.11, 8), M(drink === 'pepsiZero' ? '#e8e8e8' : '#d8262a', 0.4), 0.008, H + 0.05, 0);
  straw.rotation.z = -0.12; g.add(straw);
  return g;
}

// ------------------------------------------------------------------ water bottle (50 cl)
function water(): THREE.Group {
  const g = new THREE.Group();
  const prof: THREE.Vector2[] = [];
  for (const [r, y] of [[0, 0], [0.028, 0.002], [0.032, 0.012], [0.032, 0.13], [0.029, 0.15], [0.016, 0.18], [0.013, 0.192], [0.013, 0.2]] as [number, number][]) prof.push(new THREE.Vector2(r, y));
  g.add(mesh(new THREE.LatheGeometry(prof, 24), M('#cfe8f4', 0.05, { transparent: true, opacity: 0.45, depthWrite: false })));
  g.add(mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.12, 20), M('#bfe0f2', 0.1, { transparent: true, opacity: 0.35 }), 0, 0.072, 0));
  const lab = tex('water', 256, 64, (x) => { const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#1f8ad6'); gr.addColorStop(1, '#0c4f9e'); x.fillStyle = gr; x.fillRect(0, 0, 256, 64); x.fillStyle = '#fff'; x.font = '800 28px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ÁGUA', 64, 34); x.fillText('ÁGUA', 192, 34); });
  g.add(mesh(new THREE.CylinderGeometry(0.0325, 0.0325, 0.05, 24, 1, true), M('#ffffff', 0.4, { map: lab }), 0, 0.08, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.016, 16), M('#1f6fd0', 0.4), 0, 0.206, 0));
  return g;
}

// ------------------------------------------------------------------ wrap: tortilla roll, half in its paper, filling on top
function wrap(grilled = false): THREE.Group {
  const g = new THREE.Group(), r = 0.03, L = 0.19;
  const tort = M(grilled ? '#dcb98a' : '#e5c993', 0.8);
  const roll = mesh(new THREE.CylinderGeometry(r, r * 0.92, L, 20), tort, 0, r, 0); roll.rotation.z = Math.PI / 2; g.add(roll);
  // grill marks
  if (grilled) for (let i = -3; i <= 3; i++) { const s = mesh(new THREE.BoxGeometry(0.004, 0.002, 0.04), M('#7a4f22', 0.9), i * 0.022, r * 2 - 0.001, 0); s.rotation.y = 0.5; g.add(s); }
  const paper = tex('wrap-paper', 256, 128, (x) => { x.fillStyle = '#f2ede0'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#c8102e'; for (let i = 0; i < 256; i += 32) x.fillRect(i, 0, 14, 128); x.fillStyle = '#17181a'; x.font = '800 26px Arial'; x.textAlign = 'center'; x.fillText('BURGER RANCH', 128, 74); });
  const pw = mesh(new THREE.CylinderGeometry(r + 0.003, r + 0.003, L * 0.5, 20, 1, true), M('#ffffff', 0.7, { map: paper, side: THREE.DoubleSide }), -L * 0.25, r, 0); pw.rotation.z = Math.PI / 2; g.add(pw);
  // the open end: filling
  const end = new THREE.Group(); end.position.set(L / 2, r, 0);
  end.add(mesh(new THREE.CircleGeometry(r * 0.9, 18).rotateY(Math.PI / 2), M('#f1e2c0', 0.8), 0.0005, 0, 0));
  for (let i = 0; i < 9; i++) {
    const a = i * 2.1, rr = r * 0.55 * ((i % 3) / 3 + 0.3);
    end.add(mesh(new THREE.BoxGeometry(0.01, 0.012, 0.014), i % 3 === 0 ? M('#6fae3a', 0.7) : i % 3 === 1 ? M(grilled ? '#b57a3c' : '#d39a3a', 0.8) : M('#f6f0df', 0.6), 0.004, Math.sin(a) * rr, Math.cos(a) * rr));
  }
  g.add(end);
  return g;
}

// ------------------------------------------------------------------ nuggets / onion rings in their box
function box(fill: 'nuggets' | 'rings'): THREE.Group {
  const g = new THREE.Group(), w = 0.1, d = 0.07, h = 0.055;
  const side = tex('box-' + fill, 256, 128, (x) => { x.fillStyle = fill === 'nuggets' ? '#f2b01e' : '#c8102e'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#17181a'; x.fillRect(0, 96, 256, 32); x.fillStyle = '#fff'; x.font = '900 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(fill === 'nuggets' ? 'NUGGETS' : 'AROS', 128, 52); });
  const sm = M('#ffffff', 0.6, { map: side, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { g.add(mesh(new THREE.PlaneGeometry(w, h), sm, 0, h / 2, s * d / 2).rotateY(s > 0 ? 0 : Math.PI)); g.add(mesh(new THREE.PlaneGeometry(d, h), sm, s * w / 2, h / 2, 0).rotateY(s * Math.PI / 2)); }
  g.add(mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), M('#e0a21a'), 0, 0.002, 0));
  // open lid tilted back
  const hinge = new THREE.Group(); hinge.position.set(0, h, -d / 2); hinge.rotation.x = -0.5; g.add(hinge);
  hinge.add(mesh(new THREE.PlaneGeometry(w, d).translate(0, d / 2, 0), sm));
  const fried = M(fill === 'nuggets' ? '#d39a3a' : '#d8a24a', 0.85);
  if (fill === 'nuggets') {
    const ng = new THREE.SphereGeometry(0.016, 10, 6).scale(1.25, 0.6, 1);
    for (let i = 0; i < 6; i++) { const n = mesh(ng, fried, ((i % 3) - 1) * 0.028, h - 0.006 + (i > 2 ? 0.006 : 0), (i > 2 ? 0.012 : -0.012)); n.rotation.set(0.3 * (i % 2), i, 0.2); g.add(n); }
  } else {
    const rg = new THREE.TorusGeometry(0.017, 0.0065, 8, 18);
    for (let i = 0; i < 5; i++) { const n = mesh(rg, fried, ((i % 3) - 1) * 0.028, h - 0.004 + (i > 2 ? 0.006 : 0), i > 2 ? 0.014 : -0.012); n.rotation.set(Math.PI / 2 - 0.4 + i * 0.2, 0, i * 0.3); g.add(n); }
  }
  return g;
}

// ------------------------------------------------------------------ fries in their cup (with the sauce: "batata ao molho")
function fries(sauce = false): THREE.Group {
  const g = new THREE.Group(), H = 0.1;
  const print = tex('fries', 256, 128, (x) => { x.fillStyle = '#c8102e'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#f2b01e'; x.fillRect(0, 88, 256, 12); x.fillStyle = '#fff'; x.font = '900 30px Arial'; x.textAlign = 'center'; x.fillText('BURGER', 64, 50); x.fillText('RANCH', 64, 80); x.fillText('BURGER', 192, 50); x.fillText('RANCH', 192, 80); });
  g.add(mesh(new THREE.CylinderGeometry(0.042, 0.032, H, 24, 1, true), M('#ffffff', 0.6, { map: print, side: THREE.DoubleSide }), 0, H / 2, 0));
  g.add(mesh(new THREE.CircleGeometry(0.032, 16).rotateX(Math.PI / 2), M('#c8102e'), 0, 0.001, 0));
  const fry = new THREE.BoxGeometry(0.007, 0.075, 0.007), fm = M('#f2c14a', 0.7);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, rr = 0.032 * Math.sqrt((i + 0.5) / 26);
    const f = mesh(fry, fm, Math.cos(a) * rr, H - 0.01 + (i % 4) * 0.008, Math.sin(a) * rr);
    f.rotation.set(Math.sin(a) * 0.25, a, Math.cos(a) * 0.25); g.add(f);
  }
  if (sauce) {   // the gravy poured over the top
    const s = new THREE.SphereGeometry(0.04, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1);
    g.add(mesh(s, M('#8a4a1c', 0.3), 0, H + 0.012, 0));
  }
  return g;
}

// ------------------------------------------------------------------ ice-cream cone (soft serve swirl)
function cone(top: 'sundae' | 'breeze'): THREE.Group {
  const g = new THREE.Group();
  const waf = tex('wafer', 128, 128, (x) => { x.fillStyle = '#d9a35c'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#a8742f'; x.lineWidth = 3; for (let i = -128; i < 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.stroke(); x.beginPath(); x.moveTo(i + 128, 0); x.lineTo(i, 128); x.stroke(); } });
  const c = mesh(new THREE.ConeGeometry(0.03, 0.11, 20, 1, true).rotateX(Math.PI), M('#ffffff', 0.8, { map: waf, side: THREE.DoubleSide }), 0, 0.055, 0); g.add(c);
  const cream = M('#fbf7ee', 0.5);
  let y = 0.11;
  for (let i = 0; i < 4; i++) { const r = 0.028 - i * 0.006; g.add(mesh(new THREE.TorusGeometry(r, 0.011 - i * 0.0015, 10, 24).rotateX(Math.PI / 2), cream, 0, y + 0.006, 0)); y += 0.016; }
  g.add(mesh(new THREE.ConeGeometry(0.008, 0.02, 10), cream, 0, y + 0.004, 0));
  if (top === 'sundae') {   // chocolate topping running down
    const s = new THREE.SphereGeometry(0.031, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2.4).scale(1, 0.9, 1);
    g.add(mesh(s, M('#4a2412', 0.25), 0, 0.122, 0));
  } else {                  // Breeze Mix: crushed cookie and red sprinkles
    const sp = new THREE.BoxGeometry(0.004, 0.0015, 0.0015);
    for (let i = 0; i < 30; i++) { const a = i * 2.4, rr = 0.025 * Math.sqrt((i + 0.5) / 30), b = mesh(sp, i % 3 ? M('#2a1a12', 0.8) : M('#d8262a', 0.5), Math.cos(a) * rr, 0.135 + (1 - rr / 0.025) * 0.035, Math.sin(a) * rr); b.rotation.set(i, a, i * 0.7); g.add(b); }
  }
  return g;
}

export function buildFood(p: FoodPart): THREE.Group {
  switch (p.k) {
    case 'burger': return burger(p);
    case 'cup': return cup(p.drink);
    case 'water': return water();
    case 'wrap': return wrap(p.grilled);
    case 'box': return box(p.fill);
    case 'fries': return fries(p.sauce);
    case 'cone': {   // a cone can't stand: lay it in a little cardboard holder
      const g = cone(p.top), h = new THREE.Group();
      h.add(g); g.position.y = 0.0;
      h.add(mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.04, 16, 1, true), M('#c8102e', 0.6, { side: THREE.DoubleSide }), 0, 0.02, 0));
      return h;
    }
  }
}

/** An item's parts side by side (a menu = burger + fries + drink). */
export function buildItem(parts: FoodPart[]): THREE.Group {
  const g = new THREE.Group();
  const widths = parts.map((p) => (p.k === 'wrap' ? 0.2 : p.k === 'box' ? 0.11 : 0.12));
  let x = -widths.reduce((s, w) => s + w, 0) / 2;
  parts.forEach((p, i) => { const o = buildFood(p); o.position.x = x + widths[i] / 2; x += widths[i]; g.add(o); });
  return g;
}

/** Thumbnails for the menu: each item rendered once in a small offscreen renderer (freed afterwards). */
export function renderThumbs(items: FoodPart[][], size = 128): string[] {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(size, size, false); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#806040', 1.6));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.4); sun.position.set(1, 2, 1.5); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
  const out: string[] = [];
  for (const parts of items) {
    const g = buildItem(parts); scene.add(g);
    const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const rad = Math.max(s.x, s.y, s.z) * 0.62 + 0.01;
    cam.position.set(c.x + rad * 1.5, c.y + rad * 1.4, c.z + rad * 2.6); cam.lookAt(c);
    r.render(scene, cam);
    out.push(r.domElement.toDataURL('image/png'));
    scene.remove(g);
  }
  r.dispose(); r.forceContextLoss();
  return out;
}

/** Binoculars (held item): two rubber-armoured barrels on a hinge, eyecups at the back (-z), lenses at the front. */
export function buildBinoculars(): THREE.Group {
  const g = new THREE.Group(), body = M('#1c1d1f', 0.75), metal = M('#4a4d52', 0.35, { metalness: 0.7 });
  const lens = M('#26405a', 0.05, { metalness: 0.4, emissive: '#0d1a28' });
  for (const s of [-1, 1]) {
    const bar = mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.12, 18).rotateX(Math.PI / 2), body, s * 0.034, 0, 0); g.add(bar);
    g.add(mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.016, 18).rotateX(Math.PI / 2), metal, s * 0.034, 0, 0.064));
    g.add(mesh(new THREE.CircleGeometry(0.022, 18), lens, s * 0.034, 0, 0.0725));
    g.add(mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.025, 14).rotateX(Math.PI / 2), body, s * 0.03, 0.002, -0.072));
  }
  g.add(mesh(new THREE.BoxGeometry(0.03, 0.016, 0.07), metal, 0, 0.006, -0.01));
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 10).rotateZ(Math.PI / 2), metal, 0, 0.02, -0.035));
  return g;
}
