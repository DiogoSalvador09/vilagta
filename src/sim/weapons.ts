import { FOOD_SLOTS, type FoodSlot } from '../game/inventory';
// Weapons: the pistol (9mm model by TORI106, CC-BY 4.0), its effects and its sounds (Freesound, CC0 / CC-BY,
// credited in the README and public/assets/sfx/credits.json).
//  * the gun: loaded once, turned so +Z is the muzzle and +Y up, origin at the grip (where the palm holds it)
//  * effects: muzzle flash (star + side cones + light), sparks, dust, smoke, blood, bullet holes, brass casings
//  * sounds: WebAudio, the shot itself plus casings, impacts, ricochets, reload, dry fire, holster
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { nightUniforms } from '../world/lighting';
import { channelBus } from '../game/settings';

export type WeaponId = 'fists' | 'pistol';
/** The weapon wheel's slots (8 around the ring, 0 at the top, clockwise). */
/** `icon`: white glyph (HUD rounds counter); `wheelIcon` / `wheelIconSup`: the weapon drawn side-on for the wheel
 *  without / with its suppressor (renders of the in-game model at one scale), `wheelAspect` their width / height. */
export const WEAPONS: { id: WeaponId; name: string; icon: string; wheelIcon?: string; wheelIconSup?: string; wheelAspect?: [number, number]; slot: number }[] = [
  { id: 'fists', name: 'Punhos', icon: 'assets/ui/icon_fist.png', slot: 2 },
  { id: 'pistol', name: 'Pistola', icon: 'assets/ui/icon_pistol.png', wheelIcon: 'assets/ui/wheel_pistol.png', wheelIconSup: 'assets/ui/wheel_pistol_sup.png', wheelAspect: [207 / 140, 360 / 140], slot: 0 },
];
/** The wheel's items page: things used rather than held (never run out). */
export type ItemId = 'cigar' | 'binoculars' | FoodSlot;
export const ITEMS: { id: ItemId; name: string; slot: number }[] = [
  { id: 'cigar', name: 'Charuto', slot: 0 }, ...FOOD_SLOTS, { id: 'binoculars', name: 'Binóculos', slot: 7 },
];
/** Magazine, seconds between shots (semi-automatic: one per click). The reload and the suppressor moves are timed
 *  in player.ts (RL, CN, CO). */
export const PISTOL = { clip: 12, interval: 0.16 };

export interface GunModel {
  root: THREE.Group;
  /** The slide (kicks back on every shot), or null. */
  slide: THREE.Object3D | null;
  slideRest: THREE.Vector3;
  /** In the gun's frame (metres): the muzzle with the suppressor on (its end cap) and without, the ejection port. */
  muzzle: THREE.Vector3;
  muzzleBare: THREE.Vector3;
  port: THREE.Vector3;
  /** The suppressor (child of root) and where its base sits on the barrel. */
  can: THREE.Mesh;
  canBase: THREE.Vector3;
  /** Bottom of the grip (the magazine's base plate), the unit axis up the grip, the top of the slide at the rear
   *  serrations (where a hand racks it). */
  well: THREE.Vector3;
  gripUp: THREE.Vector3;
  rack: THREE.Vector3;
}

/** Length of the real thing (a full-size 9 mm service pistol). */
const GUN_LEN = 0.195;

export async function loadPistol(): Promise<GunModel> {
  const g = await new GLTFLoader().loadAsync('/assets/weapons/pistol.glb');
  const inner = g.scene;
  const meshes: THREE.Mesh[] = [];
  inner.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    // the file carries ten UV sets; only the first is used
    for (const k of Object.keys(m.geometry.attributes)) if (!['position', 'normal', 'uv', 'tangent'].includes(k)) m.geometry.deleteAttribute(k);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.envMapIntensity = 0.8;
    meshes.push(m);
  });
  inner.updateMatrixWorld(true);
  // Model frame: muzzle toward -X, +Y up. Grip / bore points measured on the model (fractions of its box).
  const box = new THREE.Box3().setFromObject(inner), len = box.max.x - box.min.x, hgt = box.max.y - box.min.y;
  const at = (fx: number, fy: number, z = 0) => new THREE.Vector3(box.min.x + len * fx, box.min.y + hgt * fy, z);
  const grip = at(0.79, 0.505), muzzle = at(0, 0.885), port = at(0.5, 0.93, box.min.z);
  // The slide is the part sitting highest (the frame carries the grip down to the bottom).
  let slide: THREE.Object3D | null = null;
  if (meshes.length > 1) {
    const lows = meshes.map((m) => new THREE.Box3().setFromObject(m).min.y);
    slide = meshes[lows.indexOf(Math.max(...lows))];
  }
  // Gun frame: x' = z, y' = y, z' = -x (muzzle +Z), scaled to life size, origin at the grip.
  const s = GUN_LEN / len;
  const toGun = (p: THREE.Vector3) => new THREE.Vector3(p.z - grip.z, p.y - grip.y, -(p.x - grip.x)).multiplyScalar(s);
  inner.rotation.y = Math.PI / 2;
  inner.scale.setScalar(s);
  inner.position.copy(toGun(new THREE.Vector3(0, 0, 0)));
  const root = new THREE.Group();
  root.name = 'pistol';
  root.add(inner);
  // The suppressor, threaded on the barrel: with it on, the shot leaves from its front end.
  const m = toGun(muzzle), can = suppressor(), canBase = new THREE.Vector3(m.x, m.y, m.z - 0.004);
  can.position.copy(canBase);
  root.add(can);
  // The grip, measured on the mesh in the gun frame: its bottom (magazine well) and its axis; the slide's top rear.
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3(), pts: THREE.Vector3[] = [];
  let minY = Infinity, maxY = -Infinity, minZ = Infinity;
  for (const mm of meshes) {
    const pa = mm.geometry.attributes.position;
    for (let i = 0; i < pa.count; i += 2) {
      v.fromBufferAttribute(pa, i).applyMatrix4(mm.matrixWorld);
      pts.push(v.clone()); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minZ = Math.min(minZ, v.z);
    }
  }
  const avg = (sel: THREE.Vector3[], fb: THREE.Vector3) => sel.length ? sel.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / sel.length) : fb;
  const well = avg(pts.filter((p) => p.y < minY + 0.008), new THREE.Vector3(0, minY, -0.02));
  const mid = avg(pts.filter((p) => p.y > minY + 0.03 && p.y < minY + 0.04 && p.z < 0.012), new THREE.Vector3(0, minY + 0.035, -0.01));
  well.x = 0; mid.x = 0;
  const gripUp = mid.clone().sub(well).normalize();
  return {
    root, slide, slideRest: slide ? slide.position.clone() : new THREE.Vector3(),
    muzzle: new THREE.Vector3(m.x, m.y, canBase.z + CAN_LEN), muzzleBare: m, port: toGun(port),
    can, canBase, well, gripUp, rack: new THREE.Vector3(0, maxY + 0.003, minZ + 0.03),
  };
}

/** A pistol magazine: base plate at the origin, +Y up into the grip, +Z its front. `loaded`: a round on top. */
export function magazine(loaded: boolean): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#141516', roughness: 0.5, metalness: 0.55 });
  const body = new THREE.Mesh(magBodyGeometry(), steel);
  g.add(body);
  if (loaded) {
    const round = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.019, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c79a45', metalness: 1, roughness: 0.3 }));
    round.position.set(0, 0.118, 0.003);
    g.add(round);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  return g;
}
/** The magazine body with its wider base plate, one geometry (the dropped ones are instanced). */
export function magBodyGeometry() {
  const body = new THREE.BoxGeometry(0.022, 0.112, 0.031).translate(0, 0.064, 0);
  const plate = new THREE.BoxGeometry(0.027, 0.009, 0.036).translate(0, 0.0045, 0.001);
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const geo of [body, plate]) {
    const o = pos.length / 3, p = geo.attributes.position, n = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    for (let i = 0; i < geo.index!.count; i++) idx.push(o + geo.index!.getX(i));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Length and radius of the suppressor (a compact 9 mm can, 33 mm across). */
export const CAN_LEN = 0.152;
export const CAN_R = 0.0165;
/** A turned profile along +Z from the barrel: the thread collar, the tube with two rings near the front, the
 *  chamfered end cap round the bore. Matte black finish. */
function suppressor(): THREE.Mesh {
  const L = CAN_LEN, R = 0.0165;
  const prof: [number, number][] = [
    [0.0058, 0], [0.0128, 0], [0.0149, 0.003], [0.0149, 0.016], [R, 0.0195],
    [R, L - 0.034], [R - 0.0007, L - 0.032], [R - 0.0007, L - 0.0285], [R, L - 0.0265],
    [R, L - 0.022], [R - 0.0007, L - 0.020], [R - 0.0007, L - 0.0165], [R, L - 0.0145],
    [R, L - 0.005], [R - 0.0012, L - 0.0012], [R - 0.003, L], [0.0046, L], [0.0046, L - 0.012],
  ];
  const geo = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), 32);
  geo.rotateX(Math.PI / 2);   // lathe axis +Y -> the bore (+Z)
  const can = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#17191b', roughness: 0.48, metalness: 0.4, envMapIntensity: 0.8 }));
  can.name = 'suppressor';
  can.castShadow = true; can.receiveShadow = true; can.frustumCulled = false;
  return can;
}

// ---------------------------------------------------------------- textures (drawn once, no files)
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Front view of the flash: a hot core and 5 spikes. */
const flashStar = () => canvasTex(128, 128, (g) => {
  g.translate(64, 64);
  for (let k = 0; k < 5; k++) {
    g.save(); g.rotate((k / 5) * Math.PI * 2 + 0.3);
    const gr = g.createLinearGradient(0, 0, 60, 0);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.4, 'rgba(255,170,60,0.8)'); gr.addColorStop(1, 'rgba(255,90,10,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -7); g.lineTo(62, 0); g.lineTo(0, 7); g.closePath(); g.fill();
    g.restore();
  }
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 34);
  r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(0.35, 'rgba(255,210,120,0.9)'); r.addColorStop(1, 'rgba(255,120,20,0)');
  g.fillStyle = r; g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.fill();
});
/** Side view of the flash: a ragged cone from the muzzle (left edge) outward. */
const flashCone = () => canvasTex(256, 64, (g) => {
  const gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(0.25, 'rgba(255,200,100,0.95)'); gr.addColorStop(0.7, 'rgba(255,120,30,0.5)'); gr.addColorStop(1, 'rgba(255,80,10,0)');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(0, 32);
  for (let x = 0; x <= 256; x += 16) g.lineTo(x, 32 - (6 + x * 0.09) * (0.6 + 0.4 * Math.sin(x * 0.7) ** 2));
  for (let x = 256; x >= 0; x -= 16) g.lineTo(x, 32 + (6 + x * 0.09) * (0.6 + 0.4 * Math.cos(x * 0.5) ** 2));
  g.closePath(); g.fill();
});
const softDot = () => canvasTex(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});
/** A soft, uneven puff of smoke: value noise inside a round falloff. */
const smokePuff = () => canvasTex(64, 64, (g) => {
  const G = 17, R = Array.from({ length: G * G }, () => Math.random());
  const vn = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (i: number, j: number) => R[(j % G) * G + (i % G)];
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const img = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const dx = (x - 31.5) / 31.5, dy = (y - 31.5) / 31.5, f = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
    const n = 0.5 * vn(x / 16, y / 16) + 0.3 * vn(x / 8, y / 8) + 0.2 * vn(x / 4, y / 4);
    const i = (y * 64 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
    img.data[i + 3] = Math.round(255 * Math.min(1, f * f * (0.3 + 1.1 * n)));
  }
  g.putImageData(img, 0, 0);
});
/** A bullet hole: dark crater, chipped light rim, soot. */
const holeTex = () => canvasTex(64, 64, (g) => {
  const soot = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  soot.addColorStop(0, 'rgba(20,18,16,0.85)'); soot.addColorStop(0.45, 'rgba(40,36,32,0.35)'); soot.addColorStop(1, 'rgba(40,36,32,0)');
  g.fillStyle = soot; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(200,192,180,0.55)';
  for (let k = 0; k < 9; k++) { const a = k * 0.7 + (k % 3) * 0.4, rr = 9 + (k % 4); g.beginPath(); g.arc(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr, 2.2 + (k % 2), 0, Math.PI * 2); g.fill(); }
  g.fillStyle = 'rgba(8,7,6,1)'; g.beginPath(); g.arc(32, 32, 6.5, 0, Math.PI * 2); g.fill();
});

// ---------------------------------------------------------------- particles
const PVS = /* glsl */ `
attribute float aSize; attribute vec4 aColor;
varying vec4 vColor;
void main() {
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * 900.0 / max(0.05, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const PFS = /* glsl */ `
uniform sampler2D map; varying vec4 vColor;
void main() { vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vColor.rgb, vColor.a * t.a); if (gl_FragColor.a < 0.003) discard; }`;

/** A pool of point particles (one draw call): position, velocity, drag, gravity, growth, colour, life. */
class Particles {
  readonly points: THREE.Points;
  private n: number;
  private pos: Float32Array; private size: Float32Array; private col: Float32Array;
  private vel: Float32Array; private life: Float32Array; private max: Float32Array; private grow: Float32Array; private grav: Float32Array; private drag: Float32Array; private a0: Float32Array;
  private next = 0;
  private live = 0;
  constructor(n: number, tex: THREE.Texture, additive: boolean) {
    this.n = n;
    this.pos = new Float32Array(n * 3); this.size = new Float32Array(n); this.col = new Float32Array(n * 4);
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.grow = new Float32Array(n);
    this.grav = new Float32Array(n); this.drag = new Float32Array(n); this.a0 = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, uniforms: { map: { value: tex } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }
  emit(p: THREE.Vector3, v: THREE.Vector3, o: { size: number; grow?: number; life: number; color: [number, number, number]; alpha?: number; gravity?: number; drag?: number }) {
    const i = this.next; this.next = (this.next + 1) % this.n;
    this.pos.set([p.x, p.y, p.z], i * 3); this.vel.set([v.x, v.y, v.z], i * 3);
    this.size[i] = o.size; this.grow[i] = o.grow ?? 0; this.life[i] = this.max[i] = o.life;
    this.grav[i] = o.gravity ?? 0; this.drag[i] = o.drag ?? 0; this.a0[i] = o.alpha ?? 1;
    this.col.set([o.color[0], o.color[1], o.color[2], this.a0[i]], i * 4);
    this.live = this.n;
  }
  update(dt: number) {
    if (!this.live) return;
    let any = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { if (this.col[i * 4 + 3] !== 0) this.col[i * 4 + 3] = 0; continue; }
      any++;
      this.life[i] -= dt;
      const k = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= k; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * k - this.grav[i] * dt; this.vel[i * 3 + 2] *= k;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.size[i] += this.grow[i] * dt;
      const f = Math.max(0, this.life[i] / this.max[i]);
      this.col[i * 4 + 3] = this.a0[i] * f * (2 - f);
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.aSize.needsUpdate = true; g.attributes.aColor.needsUpdate = true;
    if (!any) this.live = 0;
  }
}

// ---------------------------------------------------------------- the effects
export interface HitInfo { point: THREE.Vector3; normal: THREE.Vector3; kind: 'world' | 'ped' }

export class WeaponFx {
  readonly group = new THREE.Group();
  private glow = new Particles(160, softDot(), true);
  private dust = new Particles(220, softDot(), false);
  private smoke = new Particles(260, smokePuff(), false);
  private flash = new THREE.Group();
  private flashT = 0;
  private star: THREE.Sprite;
  private cones: THREE.Mesh[] = [];
  private holes: THREE.InstancedMesh;
  private holeN = 0;
  private casings: THREE.InstancedMesh;
  private brass: { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; floor: number; t: number; rest: boolean; clink: number }[] = [];
  private mags: THREE.InstancedMesh;
  /** Dropped magazines; hitT: seconds since the first time it hit the ground (-1 still falling). */
  private dropped: { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; floor: number; t: number; rest: boolean; hits: number; hitT: number }[] = [];
  private m4 = new THREE.Matrix4();
  /** Lit on a shot only (the light itself stays in the scene: adding/removing lights recompiles every material). */
  constructor(private light: THREE.PointLight, private sfx: Sfx) {
    this.group.name = 'weapon-fx';
    this.group.add(this.glow.points, this.dust.points, this.smoke.points);
    const starMat = new THREE.SpriteMaterial({ map: flashStar(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    this.star = new THREE.Sprite(starMat);
    const coneTex = flashCone();
    for (let k = 0; k < 2; k++) {
      const geo = new THREE.PlaneGeometry(1, 0.25); geo.translate(0.5, 0, 0);
      const c = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: coneTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide }));
      this.cones.push(c); this.flash.add(c);
    }
    this.flash.add(this.star);
    this.flash.visible = false;
    this.group.add(this.flash);
    const holeMat = new THREE.MeshStandardMaterial({ map: holeTex(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.holes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), holeMat, 64);
    this.holes.count = 0; this.holes.frustumCulled = false;
    this.group.add(this.holes);
    const caseGeo = new THREE.CylinderGeometry(0.0048, 0.0048, 0.019, 8); caseGeo.rotateX(Math.PI / 2);
    this.casings = new THREE.InstancedMesh(caseGeo, new THREE.MeshStandardMaterial({ color: '#c79a45', metalness: 1, roughness: 0.32 }), 24);
    this.casings.count = 0; this.casings.castShadow = true; this.casings.frustumCulled = false;
    this.group.add(this.casings);
    this.mags = new THREE.InstancedMesh(magBodyGeometry(), new THREE.MeshStandardMaterial({ color: '#141516', roughness: 0.5, metalness: 0.55 }), 6);
    this.mags.count = 0; this.mags.castShadow = true; this.mags.frustumCulled = false;
    this.group.add(this.mags);
  }

  /** Cigar smoke: a thin bluish wisp off the lit end, or a grey cloud blown out of the mouth (dimmer at night). */
  cigarSmoke(p: THREE.Vector3, v: THREE.Vector3, exhale: boolean) {
    const l = 0.3 + 0.7 * nightUniforms.uDay.value;
    if (exhale) this.smoke.emit(p, v, { size: 0.016, grow: 0.13, life: 1.4 + Math.random() * 0.8, color: [0.8 * l, 0.81 * l, 0.84 * l], alpha: 0.36, drag: 2.2, gravity: -0.05 });
    else this.smoke.emit(p, v, { size: 0.008, grow: 0.06, life: 1.8 + Math.random() * 0.9, color: [0.68 * l, 0.71 * l, 0.77 * l], alpha: 0.2, drag: 0.8, gravity: -0.03 });
  }

  /** An empty magazine falls out of the grip, clatters on the ground and is gone a second after it first hit it. */
  dropMag(p: THREE.Vector3, q: THREE.Quaternion, v: THREE.Vector3, floor: number) {
    if (this.dropped.length >= 6) this.dropped.shift();
    const w = new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6, -4 - Math.random() * 4);
    this.dropped.push({ p: p.clone(), v: v.clone(), q: q.clone(), w, floor, t: 0, rest: false, hits: 0, hitT: -1 });
  }

  /** The shot leaves the muzzle: flash (front star, two side cones), light, a wisp of smoke. Through a suppressor
   *  the flash is a small short burst at the end cap and the gas comes out as a puff of grey smoke. */
  muzzleFlash(at: THREE.Vector3, dir: THREE.Vector3, suppressed = false) {
    this.flash.visible = true; this.flashT = suppressed ? 0.03 : 0.045;
    this.flash.position.copy(at);
    this.flash.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    this.flash.rotateX(Math.random() * Math.PI);
    const s = (0.75 + Math.random() * 0.5) * (suppressed ? 0.3 : 1);
    this.cones[0].scale.set(0.34 * s, 0.6 * s, 1); this.cones[1].scale.set(0.3 * s, 0.55 * s, 1);
    this.cones[1].rotation.x = Math.PI / 2;
    this.star.scale.setScalar(0.17 * s * (suppressed ? 1.4 : 1)); this.star.position.set(suppressed ? 0.008 : 0.02, 0, 0);
    (this.star.material as THREE.SpriteMaterial).rotation = Math.random() * Math.PI * 2;
    this.light.position.copy(at).addScaledVector(dir, 0.1);
    this.light.intensity = suppressed ? 2.2 : 9;
    for (let k = 0; k < (suppressed ? 6 : 4); k++) {
      const v = dir.clone().multiplyScalar((suppressed ? 0.35 : 0.6) + Math.random() * 0.8).add(new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.15 + Math.random() * 0.2, (Math.random() - 0.5) * 0.25));
      this.dust.emit(at.clone().addScaledVector(dir, 0.04 * k), v, { size: suppressed ? 0.04 : 0.05, grow: suppressed ? 0.3 : 0.22, life: 0.7 + Math.random() * 0.5, color: [0.78, 0.77, 0.75], alpha: suppressed ? 0.3 : 0.22, drag: 2.2, gravity: -0.15 });
    }
    if (suppressed) return;
    for (let k = 0; k < 5; k++) {
      const v = dir.clone().multiplyScalar(5 + Math.random() * 6).add(new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2));
      this.glow.emit(at, v, { size: 0.012, life: 0.06 + Math.random() * 0.05, color: [1, 0.75, 0.35], drag: 4 });
    }
  }

  /** A spent case flies out of the port (to the gun's right, up and a little back) and rattles on the ground. */
  eject(at: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, back: THREE.Vector3, floor: number) {
    const v = right.clone().multiplyScalar(1.0 + Math.random() * 0.6).addScaledVector(up, 1.3 + Math.random() * 0.5).addScaledVector(back, 0.3 + Math.random() * 0.4);
    const c = { p: at.clone(), v, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), back.clone().negate()), w: new THREE.Vector3((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40), floor, t: 0, rest: false, clink: 0 };
    if (this.brass.length >= 24) this.brass.shift();
    this.brass.push(c);
  }

  /** Where the bullet stops: sparks, dust and a hole on hard surfaces; a red puff on people. */
  impact(h: HitInfo, dir: THREE.Vector3) {
    const n = h.normal, p = h.point;
    if (h.kind === 'ped') {
      for (let k = 0; k < 9; k++) {
        const v = n.clone().multiplyScalar(0.4 + Math.random()).addScaledVector(dir, 1.5 + Math.random() * 2).add(new THREE.Vector3((Math.random() - 0.5), Math.random() * 0.6, (Math.random() - 0.5)));
        this.dust.emit(p, v, { size: 0.035 + Math.random() * 0.04, grow: 0.12, life: 0.35 + Math.random() * 0.3, color: [0.42, 0.03, 0.03], alpha: 0.85, gravity: 6, drag: 3 });
      }
      this.sfx.play('body_hit', { at: p, vol: 0.8, rate: 0.9 + Math.random() * 0.2 });
      return;
    }
    // reflected direction for the sparks
    const r = dir.clone().addScaledVector(n, -2 * dir.dot(n)).normalize();
    for (let k = 0; k < 10; k++) {
      const v = r.clone().multiplyScalar(2 + Math.random() * 5).addScaledVector(n, 1 + Math.random() * 2).add(new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3));
      this.glow.emit(p, v, { size: 0.01 + Math.random() * 0.01, life: 0.12 + Math.random() * 0.2, color: [1, 0.72, 0.32], gravity: 9.8, drag: 1.5 });
    }
    for (let k = 0; k < 6; k++) {
      const v = n.clone().multiplyScalar(0.5 + Math.random() * 1.2).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.4, (Math.random() - 0.5) * 0.6));
      this.dust.emit(p.clone().addScaledVector(n, 0.02), v, { size: 0.06 + Math.random() * 0.05, grow: 0.5, life: 0.6 + Math.random() * 0.6, color: [0.62, 0.58, 0.52], alpha: 0.5, drag: 3, gravity: 0.4 });
    }
    // hole: on the surface, facing out, random size and spin
    const i = this.holeN++ % 64;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.random() * Math.PI * 2));
    const s = 0.09 + Math.random() * 0.05;
    this.holes.setMatrixAt(i, this.m4.compose(p.clone().addScaledVector(n, 0.004), q, new THREE.Vector3(s, s, s)));
    this.holes.count = Math.min(64, this.holeN);
    this.holes.instanceMatrix.needsUpdate = true;
    this.sfx.play(Math.random() < 0.5 ? 'impact_1' : 'impact_2', { at: p, vol: 0.55, rate: 0.9 + Math.random() * 0.25 });
    if (Math.random() < 0.28) this.sfx.play('ricochet', { at: p, vol: 0.45, rate: 0.9 + Math.random() * 0.3 });
  }

  update(dt: number) {
    if (this.flash.visible && (this.flashT -= dt) <= 0) { this.flash.visible = false; this.light.intensity = 0; }
    else if (this.flash.visible) this.light.intensity *= 0.6;
    this.glow.update(dt); this.dust.update(dt); this.smoke.update(dt);
    // casings: ballistic, spin, bounce on the ground they fell toward, then lie still; gone after 8 s
    let n = 0;
    for (const c of this.brass) {
      c.t += dt;
      if (!c.rest) {
        c.v.y -= 9.81 * dt;
        c.p.addScaledVector(c.v, dt);
        c.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(c.w.x * dt, c.w.y * dt, c.w.z * dt)));
        if (c.p.y < c.floor + 0.005) {
          c.p.y = c.floor + 0.005;
          if (Math.abs(c.v.y) > 0.6) {
            if (c.clink++ < 2) this.sfx.play(Math.random() < 0.5 ? 'casing_1' : 'casing_2', { at: c.p, vol: 0.35 / c.clink, rate: 0.95 + Math.random() * 0.15 });
            c.v.y *= -0.35; c.v.x *= 0.5; c.v.z *= 0.5; c.w.multiplyScalar(0.5);
          } else {
            c.rest = true;
            // lie on its side
            const yaw = Math.random() * Math.PI * 2;
            c.q.setFromEuler(new THREE.Euler(0, yaw, 0));
          }
        }
      }
      if (c.t > 8) continue;
      this.casings.setMatrixAt(n++, this.m4.compose(c.p, c.q, new THREE.Vector3(1, 1, 1)));
    }
    if (this.brass.length > 0) {
      let bw = 0;
      for (let i = 0; i < this.brass.length; i++) if (this.brass[i].t <= 8) this.brass[bw++] = this.brass[i];
      this.brass.length = bw;
    }
    if (n !== this.casings.count || n) { this.casings.count = n; this.casings.instanceMatrix.needsUpdate = true; }
    // dropped magazines: fall spinning, the first hard hit clatters, a couple of small bounces, then flat on a side;
    // a second after the first hit they shrink away (cleared off the ground)
    let m = 0;
    const top = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3();
    for (const d of this.dropped) {
      d.t += dt;
      if (d.hitT >= 0) d.hitT += dt;
      if (!d.rest) {
        d.v.y -= 9.81 * dt;
        d.p.addScaledVector(d.v, dt);
        d.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(d.w.x * dt, d.w.y * dt, d.w.z * dt)));
        top.set(0, 0.118, 0).applyQuaternion(d.q).add(d.p);
        const low = Math.min(d.p.y, top.y);
        if (low < d.floor + 0.012) {
          d.p.y += d.floor + 0.012 - low;
          if (d.hitT < 0) d.hitT = 0;
          if (d.v.y < -0.7 && d.hits < 3) {
            if (d.hits++ === 0) this.sfx.play('mag_drop', { at: d.p, vol: 0.75, rate: 0.95 + Math.random() * 0.1 });
            d.v.y *= -0.25; d.v.x *= 0.5; d.v.z *= 0.5; d.w.multiplyScalar(0.45);
          } else {
            d.rest = true;
            d.q.setFromEuler(new THREE.Euler(0, Math.atan2(top.z - d.p.z, -(top.x - d.p.x)), Math.PI / 2, 'YXZ'));
            d.p.y = d.floor + 0.0135;
          }
        }
      }
      const gone = d.hitT >= 0 ? THREE.MathUtils.smoothstep(d.hitT, 1, 1.2) : 0;
      if (gone >= 1 || d.t > 10) continue;
      this.mags.setMatrixAt(m++, this.m4.compose(d.p, d.q, gone > 0 ? sc.setScalar(1 - gone) : one));
    }
    if (this.dropped.length > 0) {
      let dw = 0;
      for (let i = 0; i < this.dropped.length; i++) {
        const d = this.dropped[i];
        if (d.t <= 10 && !(d.hitT >= 1.2)) this.dropped[dw++] = d;
      }
      this.dropped.length = dw;
    }
    if (m !== this.mags.count || m) { this.mags.count = m; this.mags.instanceMatrix.needsUpdate = true; }
  }
}

// ---------------------------------------------------------------- sounds
const SOUNDS = ['pistol_shot', 'pistol_shot_suppressed', 'can_screw', 'casing_1', 'casing_2', 'ricochet', 'impact_1', 'impact_2', 'mag_out', 'mag_in', 'slide_rack', 'mag_drop', 'dry_fire', 'holster', 'body_hit'] as const;
export type SoundId = (typeof SOUNDS)[number];

/**
 * Real recordings through WebAudio. The context starts on the first click or key (browsers keep audio off until the
 * player has interacted); the files are fetched at boot and decoded then. World sounds fall off with distance and
 * pan with the camera.
 */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private raw = new Map<SoundId, ArrayBuffer>();
  private buf = new Map<SoundId, AudioBuffer>();
  listener: THREE.Camera | null = null;
  volume = 0.8;
  constructor() {
    for (const s of SOUNDS) fetch(`/assets/sfx/${s}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { if (b) { this.raw.set(s, b); this.decode(s); } }).catch(() => {});
    const start = () => { this.start(); removeEventListener('pointerdown', start); removeEventListener('keydown', start); };
    addEventListener('pointerdown', start); addEventListener('keydown', start);
  }
  private start() {
    if (this.ctx) return;
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(channelBus(this.ctx, 'effects'));
      for (const s of this.raw.keys()) this.decode(s);
    } catch { this.ctx = null; }
  }
  private decode(s: SoundId) {
    const ctx = this.ctx, b = this.raw.get(s);
    if (!ctx || !b || this.buf.has(s)) return;
    this.raw.delete(s);
    ctx.decodeAudioData(b).then((d) => this.buf.set(s, d)).catch(() => {});
  }
  play(s: SoundId, o: { vol?: number; rate?: number; at?: THREE.Vector3 } = {}) {
    const ctx = this.ctx, b = this.buf.get(s);
    if (!ctx || !b || !this.master) return;
    if (ctx.state === 'suspended') void ctx.resume();
    let vol = o.vol ?? 1, pan = 0;
    if (o.at && this.listener) {
      const cam = this.listener, d = cam.position.distanceTo(o.at);
      vol *= 1 / (1 + Math.max(0, d - 2) / 6);
      if (vol < 0.01) return;
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      pan = THREE.MathUtils.clamp(o.at.clone().sub(cam.position).normalize().dot(right), -1, 1) * 0.7;
    }
    const src = ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = o.rate ?? 1;
    const g = ctx.createGain(); g.gain.value = vol;
    let node: AudioNode = src.connect(g);
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(this.master);
    src.start();
  }
}
