// Traffic fleet: N procedural hatchbacks drawn with a handful of InstancedMeshes (body hi/lo LOD,
// tyres, rims, wheel internals, mirrors, plates), each with its own paint colour, plate and brake lights.
// ~10 draw calls for the whole fleet instead of ~60 per car.
import * as THREE from 'three';
import { buildBodyGeometry, mirrorParts, plateMatrices, BODY_HI, BODY_LO } from '../carModel';
import { makeBodyMaterial, type BodyUniforms } from './bodyMaterial';
import { wheelPartsLite } from './wheel';
import { plateAtlas, randomPlate, PLATE_W, PLATE_H } from './plate';
import { nightUniforms } from '../../world/lighting';
import { HeadGlow } from './headGlow';

const WHEEL_X = 0.776, WHEEL_Y = 0.34, WHEEL_Z = 1.3;
/** Cars closer than this to the player get the detailed shell. */
const LOD_DIST = 28;

interface FleetCar { matrix: THREE.Matrix4; spin: number; steer: number; brake: number; brakeTarget: number; color: THREE.Color; dist: number }

export class CarFleet {
  readonly group = new THREE.Group();
  private cars: FleetCar[] = [];
  private bodyHi: THREE.InstancedMesh;
  private bodyLo: THREE.InstancedMesh;
  private brakeHi: THREE.InstancedBufferAttribute;
  private brakeLo: THREE.InstancedBufferAttribute;
  private tyres: THREE.InstancedMesh;
  private rims: THREE.InstancedMesh;
  private darks: THREE.InstancedMesh;
  private mirrors: THREE.InstancedMesh;
  private plates: THREE.InstancedMesh;
  private uniforms: BodyUniforms[] = [];
  private mirrorMats: THREE.Matrix4[];
  private plateMats: THREE.Matrix4[];
  /** The headlamps' night glow, every car in one draw call. */
  private glow: HeadGlow;

  constructor(colors: THREE.Color[]) {
    const n = colors.length;
    this.group.name = 'traffic-fleet';
    const mkBody = (h: number) => {
      const g = buildBodyGeometry(h).clone();
      const attr = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
      attr.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aBrake', attr);
      const { mat, uniforms } = makeBodyMaterial(new THREE.Color(1, 1, 1), true);
      this.uniforms.push(uniforms);
      const m = new THREE.InstancedMesh(g, mat, n);
      m.castShadow = true; m.receiveShadow = true;
      return { m, attr };
    };
    const hi = mkBody(BODY_HI), lo = mkBody(BODY_LO);
    this.bodyHi = hi.m; this.brakeHi = hi.attr;
    this.bodyLo = lo.m; this.brakeLo = lo.attr;

    const w = wheelPartsLite();
    this.tyres = new THREE.InstancedMesh(w.tyre, w.rubber, n * 4);
    this.rims = new THREE.InstancedMesh(w.alloy, w.alloyMat, n * 4);
    this.darks = new THREE.InstancedMesh(w.dark, w.darkMat, n * 4);
    this.tyres.castShadow = true;

    const mp = mirrorParts();
    this.mirrorMats = mp.matrices;
    this.mirrors = new THREE.InstancedMesh(mp.housing, new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, metalness: 0, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.04 }), n * 2);
    this.mirrors.castShadow = true;

    // Plates: one atlas, a per-instance UV offset.
    const texts = colors.map(() => randomPlate());
    const atlas = plateAtlas(texts, 2);
    const off = new Float32Array(n * 2 * 2);
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
      const col = i % atlas.cols, row = Math.floor(i / atlas.cols);
      off[(i * 2 + k) * 2] = col / atlas.cols;
      off[(i * 2 + k) * 2 + 1] = 1 - (row + 1) / atlas.rows;
    }
    const pg = new THREE.PlaneGeometry(PLATE_W, PLATE_H);
    pg.setAttribute('aPlateOff', new THREE.InstancedBufferAttribute(off, 2));
    const pm = new THREE.MeshStandardMaterial({ map: atlas.texture, roughness: 0.4 });
    const sc = `vec2(${(1 / atlas.cols).toFixed(6)}, ${(1 / atlas.rows).toFixed(6)})`;
    pm.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aPlateOff;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = vMapUv * ${sc} + aPlateOff;`);
    };
    pm.customProgramCacheKey = () => 'vila-plate-atlas';
    this.plates = new THREE.InstancedMesh(pg, pm, n * 2);
    this.plateMats = plateMatrices();

    for (const m of [this.bodyHi, this.bodyLo, this.tyres, this.rims, this.darks, this.mirrors, this.plates]) {
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(m);
    }
    this.glow = new HeadGlow(n);
    this.group.add(this.glow.mesh);
    colors.forEach((c, i) => {
      this.cars.push({ matrix: new THREE.Matrix4(), spin: 0, steer: 0, brake: 0, brakeTarget: 0, color: c.clone(), dist: 0 });
      this.bodyHi.setColorAt(i, c); this.bodyLo.setColorAt(i, c);
    });
  }

  get count() { return this.cars.length; }

  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private one = new THREE.Vector3(1, 1, 1);

  /** Pose car i: ground position + heading; speed (m/s) spins the wheels, `braking` lights the tail. */
  set(i: number, pos: THREE.Vector3, heading: number, speed: number, braking: boolean, dt: number, steer = 0) {
    const c = this.cars[i];
    this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, heading);
    c.matrix.compose(pos, this.q, this.one);
    c.spin = (c.spin + (speed * dt) / WHEEL_Y) % (Math.PI * 2);
    c.steer += (steer - c.steer) * Math.min(1, dt * 6);
    c.brakeTarget = braking ? 1 : 0;
    c.brake += (c.brakeTarget - c.brake) * Math.min(1, dt * 18);
  }

  private m = new THREE.Matrix4();
  private wm = new THREE.Matrix4();
  private e = new THREE.Euler();
  private ws = new THREE.Vector3();

  /** Push all instance data to the GPU. `viewer` decides hi/lo body detail. */
  update(viewer: THREE.Vector3, dt: number) {
    let nh = 0, nl = 0;
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      this.v.setFromMatrixPosition(c.matrix);
      const near = this.v.distanceTo(viewer) < LOD_DIST;
      const mesh = near ? this.bodyHi : this.bodyLo;
      const k = near ? nh++ : nl++;
      mesh.setMatrixAt(k, c.matrix);
      mesh.setColorAt(k, c.color);
      (near ? this.brakeHi : this.brakeLo).setX(k, c.brake);
      for (let wi = 0; wi < 4; wi++) {
        const side = wi % 2 === 0 ? 1 : -1, front = wi < 2;
        this.e.set(c.spin, front ? c.steer : 0, 0, 'YXZ');
        this.q.setFromEuler(this.e);
        this.wm.compose(this.v.set(side * WHEEL_X, WHEEL_Y, front ? WHEEL_Z : -WHEEL_Z), this.q, this.ws.set(side, 1, 1));
        this.m.multiplyMatrices(c.matrix, this.wm);
        const idx = i * 4 + wi;
        this.tyres.setMatrixAt(idx, this.m); this.rims.setMatrixAt(idx, this.m); this.darks.setMatrixAt(idx, this.m);
      }
      for (let s = 0; s < 2; s++) {
        this.m.multiplyMatrices(c.matrix, this.mirrorMats[s]); this.mirrors.setMatrixAt(i * 2 + s, this.m);
        this.m.multiplyMatrices(c.matrix, this.plateMats[s]); this.plates.setMatrixAt(i * 2 + s, this.m);
      }
    }
    this.bodyHi.count = nh; this.bodyLo.count = nl;
    for (const m of [this.bodyHi, this.bodyLo, this.tyres, this.rims, this.darks, this.mirrors, this.plates]) m.instanceMatrix.needsUpdate = true;
    for (const m of [this.bodyHi, this.bodyLo]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    this.brakeHi.needsUpdate = true; this.brakeLo.needsUpdate = true;
    // Lights follow night.
    const night = nightUniforms.uNight.value;
    const on = night > 0.3 ? 1 : 0;
    this.glow.begin();
    if (on) for (const c of this.cars) this.glow.car(c.matrix);
    this.glow.end();
    for (const u of this.uniforms) {
      u.uHead.value += (on - u.uHead.value) * Math.min(1, dt * 8);
      u.uTail.value = u.uHead.value;
    }
  }
}
