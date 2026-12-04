// What hangs on a lived-in Portuguese front, as real geometry on the facade's own floor/bay grid (facadeLayout.ts),
// so it sits between the shader's windows: split-AC condensers under apartment and house windows (they used to be
// painted flat on the wall), satellite dishes aimed the way the real ones are (MEO / NOS on Hispasat 30°W: from
// VRSA south-west, ~40° up, so only on fronts that can see that sky), the telecom and power cables clipped along
// the first-floor line with a grey junction box here and there, and pots of geraniums on the iron balconies.
// All instanced: five draw calls for the whole town.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bayGrid, hasBalcony, isShop, storeyGrid, winHalf, GROUND_ARCADE, type WallSpec } from './facadeLayout';

/** Facade styles (buildings.ts S): house, block, modern, industrial, canopy, Pombaline, party. */
const HOUSE = 0, BLOCK = 1, MODERN = 2, POMB = 5;
const h1 = (n: number) => { const s = Math.sin(n) * 43758.5453; return s - Math.floor(s); };

/** Hispasat 30°W seen from VRSA (37.19°N 7.42°W): azimuth ~215°, elevation ~40°. World x east, z south. */
const SAT_AZ = THREE.MathUtils.degToRad(215), SAT_EL = THREE.MathUtils.degToRad(40);
const SAT = new THREE.Vector3(Math.sin(SAT_AZ) * Math.cos(SAT_EL), Math.sin(SAT_EL), -Math.cos(SAT_AZ) * Math.cos(SAT_EL));

const ac: THREE.Matrix4[] = [], dishHead: THREE.Matrix4[] = [], dishArm: THREE.Matrix4[] = [];
const cable: THREE.Matrix4[] = [], jbox: THREE.Matrix4[] = [], pot: THREE.Matrix4[] = [];
const _o = new THREE.Object3D();
const _q = new THREE.Quaternion(), _e = new THREE.Euler();

function put(list: THREE.Matrix4[], x: number, y: number, z: number, yaw: number, sx = 1, sy = 1, sz = 1) {
  _o.position.set(x, y, z); _o.rotation.set(0, yaw, 0); _o.scale.set(sx, sy, sz); _o.updateMatrix();
  list.push(_o.matrix.clone());
}

/** One wall piece of a building (the same arguments buildings.ts gives the facade). */
export function facadePropsWall(ax: number, az: number, bx: number, bz: number, ground: number, nx: number, nz: number,
  u0: number, runLen: number, height: number, seed: number, style: number, shop: boolean, spec: WallSpec) {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 1 || (style !== HOUSE && style !== BLOCK && style !== MODERN && style !== POMB)) return;
  const pomb = style === POMB, blk = style === BLOCK || style === MODERN, modern = style === MODERN;
  const tx = (bx - ax) / len, tz = (bz - az) / len, yaw = Math.atan2(nx, nz);
  const shopG = isShop(shop, spec[3]);
  const { gH, storey, nUp } = storeyGrid(height, pomb, shopG, spec[1]);
  if (nUp < 1) return;
  const at = (u: number, out: number) => [ax + tx * (u - u0) + nx * out, az + tz * (u - u0) + nz * out];
  const hw = winHalf(pomb, blk);
  const { sp, count, marg } = bayGrid(runLen, pomb, false, seed, spec[0]);
  const side = sp / 2 - hw;                                   // plain wall each side of a window
  const faceSat = nx * SAT.x + nz * SAT.z > 0.25 * Math.hypot(SAT.x, SAT.z);
  let dishes = 0;

  for (let k = 0; k < count; k++) {
    const uc = marg + (k + 0.5) * sp;
    if (uc < u0 || uc >= u0 + len) continue;
    for (let fl = 1; fl <= nUp; fl++) {
      const base = gH + (fl - 1) * storey;
      const french = hasBalcony(fl, pomb, style, seed, spec[2], k);
      const r = h1(k * 5.7 + fl * 3.1 + seed * 77.0), r2 = h1(k * 1.9 + fl * 8.3 + seed * 31.0);
      // AC condenser: under the sill (or beside the window where the bay leaves room)
      const pAC = pomb ? 0.025 : blk ? 0.16 : 0.08;
      if (!modern && !french && r < pAC) {
        const beside = side > 1.0 && r2 < 0.35;
        const u = beside ? uc + (r2 < 0.175 ? -1 : 1) * (hw + 0.55) : uc + (r2 - 0.5) * 0.5;
        const [x, z] = at(u, 0.2);
        put(ac, x, ground + base + (beside ? 1.15 : 0.47), z, yaw);
      }
      // satellite dish beside a window, mostly high up, only facing the satellite (Pombaline fronts: none)
      if (!pomb && !french && faceSat && side > 0.7 && dishes < 2 && fl >= nUp - 1 && r2 > (blk ? 0.86 : 0.93)) {
        const u = uc + (r < 0.5 ? -1 : 1) * (hw + 0.42);
        const [x, z] = at(u, 0.0), [hx, hz] = at(u, 0.42);
        const y = ground + base + 1.85;
        put(dishArm, x, y, z, yaw);
        _o.position.set(hx, y, hz); _o.scale.set(1, 1, 1);
        _q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), SAT); _o.quaternion.copy(_q); _o.updateMatrix();
        dishHead.push(_o.matrix.clone());
        dishes++;
      }
      // geraniums on the iron balconies (the balcony's own frame: slab top 0.09, rail at 0.4 out)
      if (pomb && french && h1(k * 2.3 + fl * 4.7 + seed * 13.0) < 0.24) {
        const n = 1 + Math.floor(h1(k + fl * 9.1 + seed * 5.0) * 2.4);
        const [x, z] = at(uc, 0.2);
        for (let i = 0; i < n; i++) {
          const lx = (h1(i * 7.7 + k * 3.3 + seed) - 0.5) * 1.5, lz = 0.12 + h1(i * 2.9 + fl + seed * 3.0) * 0.16;
          _o.position.set(x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, ground + base + 0.09, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz);
          _e.set(0, h1(i + k * 1.7) * 6.28, 0); _o.quaternion.setFromEuler(_e);
          const s = 0.85 + 0.4 * h1(i * 3.1 + k);
          _o.scale.set(s, s, s); _o.updateMatrix();
          pot.push(_o.matrix.clone());
        }
      }
    }
  }

  // cables along the first-floor line (whole buildings at a time, so they run on round the corners)
  if (spec[3] !== GROUND_ARCADE && height > 5 && h1(seed * 91.7) < (pomb ? 0.35 : 0.6)) {
    const y = ground + gH - (shopG ? 0.04 : 0.2);
    const [x, z] = at(u0 + len / 2, 0.022);
    put(cable, x, y, z, yaw, len, 1, 1);
    if (h1(seed * 17.3) < 0.4) put(cable, x, y - 0.055, z, yaw, len, 1, 1);
    if (len > 6 && h1(seed * 5.1 + u0) < 0.35) {
      const u = u0 + 0.45;
      const [bx2, bz2] = at(u, 0.05);
      put(jbox, bx2, y - 0.75, bz2, yaw);
      const [vx, vz] = at(u, 0.022);
      _o.position.set(vx, y - 0.28, vz); _o.rotation.set(0, yaw, Math.PI / 2); _o.scale.set(0.56, 1, 1); _o.updateMatrix();
      cable.push(_o.matrix.clone());
    }
  }
}

// ---- the meshes ----

function acTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e2e2dd'; g.fillRect(0, 0, 256, 256);
  // front (canvas y 0..230 = uv v 0.1..1): fan grille on the right, louvres on the left, a maker's plate
  g.strokeStyle = '#c9c9c3'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 226);
  g.fillStyle = '#2f3133'; g.beginPath(); g.arc(165, 115, 82, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#a9a9a3'; g.lineWidth = 3;
  for (let r = 14; r <= 80; r += 13) { g.beginPath(); g.arc(165, 115, r, 0, Math.PI * 2); g.stroke(); }
  for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(165, 115); g.lineTo(165 + Math.cos(a * 0.785) * 82, 115 + Math.sin(a * 0.785) * 82); g.stroke(); }
  g.fillStyle = '#9d9d97';
  for (let y = 24; y < 200; y += 11) g.fillRect(16, y, 52, 4);
  g.fillStyle = '#b5b5ae'; g.fillRect(20, 206, 40, 10);
  // grime run down from the top and a rust touch: they age outdoors
  const gr = g.createLinearGradient(0, 0, 0, 230); gr.addColorStop(0, 'rgba(90,85,70,0.18)'); gr.addColorStop(0.3, 'rgba(90,85,70,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 230);
  // bottom strip (v < 0.1): plain casing on the left, galvanised brackets on the right
  g.fillStyle = '#d9d9d3'; g.fillRect(0, 232, 128, 24);
  g.fillStyle = '#76787a'; g.fillRect(128, 232, 128, 24);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function uvAll(g: THREE.BufferGeometry, u: number, v: number) {
  const a = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, u, v);
  return g;
}

function acGeometry() {
  const W = 0.8, H = 0.55, D = 0.27;
  const body = uvAll(new THREE.BoxGeometry(W, H, D), 0.25, 0.05);
  const front = new THREE.PlaneGeometry(W * 0.995, H * 0.995);
  const fu = front.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < fu.count; i++) fu.setY(i, 0.1 + fu.getY(i) * 0.9);
  front.translate(0, 0, D / 2 + 0.002);
  const parts = [body, front];
  // two L brackets from the wall under it, and the insulated pipe up the side to the window
  for (const x of [-0.28, 0.28]) {
    const arm = uvAll(new THREE.BoxGeometry(0.035, 0.035, D + 0.18), 0.75, 0.05); arm.translate(x, -H / 2 - 0.02, -0.06); parts.push(arm);
    const up = uvAll(new THREE.BoxGeometry(0.035, 0.3, 0.035), 0.75, 0.05); up.translate(x, -H / 2 - 0.15 + 0.13, -0.18); parts.push(up);
  }
  const pipe = uvAll(new THREE.BoxGeometry(0.05, 0.22, 0.05), 0.25, 0.05); pipe.translate(-W / 2 + 0.06, H / 2 + 0.1, -0.16); parts.push(pipe);
  return mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
}

function dishGeometries() {
  // shallow offset reflector, opening towards +z, ~60 cm; the feed arm and LNB in front of it
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 6; i++) { const r = 0.3 * i / 6; prof.push(new THREE.Vector2(r, (r * r) / 0.3 * 0.22)); }
  const dish = new THREE.LatheGeometry(prof, 14); dish.rotateX(Math.PI / 2);
  const feed = new THREE.BoxGeometry(0.025, 0.025, 0.36); feed.rotateX(-0.55); feed.translate(0, -0.2, 0.16);
  const lnb = new THREE.CylinderGeometry(0.03, 0.035, 0.12, 8); lnb.rotateX(Math.PI / 2); lnb.translate(0, -0.06, 0.32);
  const head = mergeGeometries([dish.toNonIndexed(), feed.toNonIndexed(), lnb.toNonIndexed()].map((g) => { g.deleteAttribute('uv'); return g; }))!;
  const arm = new THREE.BoxGeometry(0.04, 0.04, 0.42); arm.translate(0, 0, 0.21);
  const plate = new THREE.BoxGeometry(0.16, 0.2, 0.02); plate.translate(0, 0, 0.01);
  const armG = mergeGeometries([arm.toNonIndexed(), plate.toNonIndexed()])!;
  return { head, arm: armG };
}

function potGeometry() {
  // terracotta pot, and a geranium: a leafy dome with red flower heads (per-face colour)
  const col = (g: THREE.BufferGeometry, f: (i: number) => THREE.Color) => {
    const n = g.getAttribute('position').count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 3) { const k = f(i / 3); for (let j = 0; j < 3; j++) { c[(i + j) * 3] = k.r; c[(i + j) * 3 + 1] = k.g; c[(i + j) * 3 + 2] = k.b; } }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (g.getAttribute('uv')) g.deleteAttribute('uv');
    return g;
  };
  const terra = new THREE.Color('#9a4f2c').convertSRGBToLinear(), rim = new THREE.Color('#874426').convertSRGBToLinear();
  const p = new THREE.CylinderGeometry(0.11, 0.08, 0.17, 9, 1, true).toNonIndexed(); p.translate(0, 0.085, 0);
  col(p, (i) => (i % 3 === 0 ? rim : terra));
  const leaf = [new THREE.Color('#2f4a1c'), new THREE.Color('#3d5c22'), new THREE.Color('#27401a')].map((c) => c.convertSRGBToLinear());
  const red = [new THREE.Color('#c8102e'), new THREE.Color('#e0234a'), new THREE.Color('#b30c22')].map((c) => c.convertSRGBToLinear());
  const bush = new THREE.IcosahedronGeometry(0.16, 1); bush.scale(1.15, 0.75, 1.15); bush.translate(0, 0.24, 0);
  col(bush, (i) => (h1(i * 12.9 + 3.0) < 0.16 ? red[i % 3] : leaf[i % 3]));
  const g = mergeGeometries([p, bush])!;
  g.computeVertexNormals();
  return g;
}

function cableGeometry() {
  const g = new THREE.BoxGeometry(1, 0.018, 0.018);
  g.deleteAttribute('uv');
  return g;
}

function inst(geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[], name: string, shadow: boolean) {
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((x, i) => m.setMatrixAt(i, x));
  m.instanceMatrix.needsUpdate = true;
  m.computeBoundingSphere();
  m.castShadow = shadow; m.receiveShadow = true; m.name = name;
  list.length = 0;
  return m;
}

/** The town's facade props, after every wall went through facadePropsWall. */
export function facadePropsMeshes(): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const counts = { ac: ac.length, dish: dishHead.length, cable: cable.length, box: jbox.length, pot: pot.length };
  if (ac.length) out.push(inst(acGeometry(), new THREE.MeshStandardMaterial({ map: acTexture(), roughness: 0.6, metalness: 0.05 }), ac, 'facade-ac', true));
  if (dishHead.length) {
    const d = dishGeometries();
    const mat = new THREE.MeshStandardMaterial({ color: '#d6d6d1', roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide });
    out.push(inst(d.head, mat, dishHead, 'facade-dish', true));
    out.push(inst(d.arm, new THREE.MeshStandardMaterial({ color: '#8c8e90', roughness: 0.5, metalness: 0.4 }), dishArm, 'facade-dish-arm', true));
  }
  if (cable.length) out.push(inst(cableGeometry(), new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.55 }), cable, 'facade-cable', false));
  if (jbox.length) {
    const b = new THREE.BoxGeometry(0.28, 0.36, 0.1); b.deleteAttribute('uv');
    out.push(inst(b, new THREE.MeshStandardMaterial({ color: '#9b9b95', roughness: 0.7 }), jbox, 'facade-box', true));
  }
  if (pot.length) out.push(inst(potGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), pot, 'facade-pots', false));
  console.info('facade props', counts);
  return out;
}
