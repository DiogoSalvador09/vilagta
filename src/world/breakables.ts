// Knockable street furniture: café chairs and tables, benches, bins, menu boards. Standing ones are instances
// (cheap); when the car or a motorbike runs into one fast enough it is hidden from its batch and a dynamic
// Rapier body with a plain mesh takes its place, so it tumbles, gets shoved along, piles on the bonnet.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from '../sim/physics';
import type { BreakableSpot } from './streetlife';
import { syncedCopy } from './materialSplit';

interface CarLike { body: RAPIER.RigidBody }
interface BikeLike { pos: THREE.Vector3; vel: THREE.Vector2 }
interface Loose { body: RAPIER.RigidBody | null; obj: THREE.Object3D; hy: number }

const CELL = 4, MAX_LOOSE = 40, BIKE_MASS = 220;
const key = (gx: number, gz: number) => (gx + 32768) * 65536 + (gz + 32768);

export class Breakables {
  readonly group = new THREE.Group();
  private grid = new Map<number, number[]>();
  private broken: Uint8Array;
  private loose: Loose[] = [];
  private looseMat = new Map<object, THREE.Material>();   // per batch (a material or, for an esplanada piece, an array of them): the loose pieces' own material
  private q = new THREE.Quaternion();
  /** A piece was knocked loose (kind, where, the vehicle's velocity): e.g. a café chair takes its customer with it. */
  onBreak?: (kind: string, x: number, z: number, vx: number, vz: number) => void;

  constructor(private phys: Physics, private spots: BreakableSpot[], private car: CarLike, private bikes: () => BikeLike[]) {
    this.group.name = 'breakables';
    this.broken = new Uint8Array(spots.length);
    spots.forEach((s, i) => {
      const k = key(Math.floor(s.x / CELL), Math.floor(s.z / CELL));
      let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(i);
    });
    // One hidden loose copy of each prop kind: a knocked-loose piece is a plain Mesh with the batch's material, a
    // different shader variant from the instanced batch, so the first chair/bin/bollard you hit compiled it mid-play
    // (279 ms hitch, hitch-hunt 4 Dec). Hidden objects are compiled by the boot warm-up (main.ts compileHidden) and
    // never drawn afterwards.
    // The loose pieces get their own copy of the batch's material: one material drawn both instanced and plain had
    // its shader program re-derived on every switch between the two (perf 4 Dec; world/materialSplit.ts).
    for (const s of spots) {
      if (this.looseMat.has(s.batch)) continue;
      const bm = s.batch.material as THREE.Material | THREE.Material[];
      this.looseMat.set(s.batch, (Array.isArray(bm) ? bm.map((x) => syncedCopy(x)) : syncedCopy(bm)) as unknown as THREE.Material);
      const warm = new THREE.Mesh(s.batch.geometry, this.looseMat.get(s.batch)!);
      warm.castShadow = true; warm.receiveShadow = true; warm.visible = false; warm.name = 'breakable-warm';
      this.group.add(warm);
    }
  }

  /** Physics pre-step: knock loose whatever a vehicle is touching fast enough. */
  step(h: number) {
    const b = this.car.body;
    if (b.isEnabled()) {
      const p = b.translation(), v = b.linvel(), r = b.rotation();
      const sp = Math.hypot(v.x, v.z);
      if (sp > 1.2) {
        this.q.set(r.x, r.y, r.z, r.w);
        // car footprint: forward axis = body +z (yaw from the quaternion), ~1.9 x 4.5 m
        const fx = 2 * (this.q.x * this.q.z + this.q.w * this.q.y), fz = 1 - 2 * (this.q.x * this.q.x + this.q.y * this.q.y);
        const fl = Math.hypot(fx, fz) || 1;
        this.hit(p.x, p.y, p.z, fx / fl, fz / fl, 0.95, 2.3, v.x, v.y, v.z, sp, h, (m, rel) => {
          const k = (m * rel * 0.5) / sp;
          b.applyImpulse({ x: -v.x * k, y: 0, z: -v.z * k }, true);
        });
      }
    }
    for (const bk of this.bikes()) {
      const sp = bk.vel.length();
      if (sp < 1.2) continue;
      this.hit(bk.pos.x, bk.pos.y, bk.pos.z, bk.vel.x / sp, bk.vel.y / sp, 0.4, 1.1, bk.vel.x, 0, bk.vel.y, sp, h, (m, rel) => {
        bk.vel.multiplyScalar(1 - Math.min(0.35, (m * rel * 0.5) / (BIKE_MASS * sp)));
      });
    }
  }

  /** Vehicle as an oriented box (half width hw, half length hl, heading fx,fz) moving at v. */
  private hit(px: number, py: number, pz: number, fx: number, fz: number, hw: number, hl: number,
    vx: number, vy: number, vz: number, sp: number, h: number, slow: (mass: number, rel: number) => void) {
    const reach = hl + 1.2 + sp * h;
    const g0x = Math.floor((px - reach) / CELL), g1x = Math.floor((px + reach) / CELL);
    const g0z = Math.floor((pz - reach) / CELL), g1z = Math.floor((pz + reach) / CELL);
    for (let gx = g0x; gx <= g1x; gx++) for (let gz = g0z; gz <= g1z; gz++) {
      const cell = this.grid.get(key(gx, gz));
      if (!cell) continue;
      for (const i of cell) {
        if (this.broken[i]) continue;
        const s = this.spots[i];
        if (Math.abs(s.y - py) > 3) continue;
        const dx = s.x - px, dz = s.z - pz;
        const along = dx * fx + dz * fz, side = dx * -fz + dz * fx;
        // the piece's real (rotated) half extents along the vehicle's side and forward axes; max(hx, hz) on both
        // axes made long bins / containers reach a bike from far to the side
        const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
        const ux = -fz, uz = fx;   // side axis
        const prSide = s.hx * Math.abs(ux * cy - uz * sy) + s.hz * Math.abs(ux * sy + uz * cy);
        const prAlong = s.hx * Math.abs(fx * cy - fz * sy) + s.hz * Math.abs(fx * sy + fz * cy);
        const look = 0.15 + sp * h * 2;   // touch a step or two ahead of the contact
        if (Math.abs(side) > hw + prSide || Math.abs(along) > hl + prAlong + look) continue;
        if (sp < s.thr) continue;
        this.breakLoose(i, vx, vy, vz);
        slow(s.mass, sp);
      }
    }
  }

  /** Standing (not knocked loose) pieces within r of (x, z), as circles that cover them: for people running
   *  away (peds/flee.ts) to steer round chairs and tables. Read-only. */
  nearby(x: number, z: number, r: number, out: { x: number; z: number; r: number }[]): number {
    let n = 0;
    const g0x = Math.floor((x - r) / CELL), g1x = Math.floor((x + r) / CELL), g0z = Math.floor((z - r) / CELL), g1z = Math.floor((z + r) / CELL);
    for (let gx = g0x; gx <= g1x; gx++) for (let gz = g0z; gz <= g1z; gz++) {
      const cell = this.grid.get(key(gx, gz));
      if (!cell) continue;
      for (const i of cell) {
        if (this.broken[i]) continue;
        const s = this.spots[i];
        if (Math.abs(s.x - x) > r + 1 || Math.abs(s.z - z) > r + 1) continue;
        const o = out[n] ?? (out[n] = { x: 0, z: 0, r: 0 });
        o.x = s.x; o.z = s.z; o.r = Math.hypot(s.hx, s.hz) * 0.85; n++;
      }
    }
    return n;
  }

  private breakLoose(i: number, vx: number, vy: number, vz: number) {
    const s = this.spots[i], { R, world } = this.phys;
    this.broken[i] = 1;
    this.onBreak?.(s.kind, s.x, s.z, vx, vz);
    if (s.collider) { world.removeCollider(s.collider, false); s.collider = null; }
    s.batch.hide(s.i);
    const m = s.batch.matrix(s.i), pos = new THREE.Vector3(), rot = new THREE.Quaternion(), sc = new THREE.Vector3();
    m.decompose(pos, rot, sc);
    pos.set(s.x, s.y + s.hy, s.z);
    const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z)
      .setRotation({ x: rot.x, y: rot.y, z: rot.z, w: rot.w }).setLinearDamping(0.15).setAngularDamping(0.3).setCcdEnabled(true));
    world.createCollider(R.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setMass(s.mass).setFriction(0.6).setRestitution(0.15), body);
    const r = Math.random;
    body.setLinvel({ x: vx * 1.1, y: Math.max(vy, 0) + 1.2 + r() * 1.3, z: vz * 1.1 }, true);
    body.setAngvel({ x: (r() - 0.5) * 6, y: (r() - 0.5) * 4, z: (r() - 0.5) * 6 }, true);
    const obj = new THREE.Group();
    const mesh = new THREE.Mesh(s.batch.geometry, this.looseMat.get(s.batch) ?? s.batch.material);
    mesh.position.y = -s.hy;   // batch geometry stands on its base; the body is centred
    mesh.castShadow = true; mesh.receiveShadow = true;
    obj.add(mesh);
    obj.position.copy(pos); obj.quaternion.copy(rot);
    this.group.add(obj);
    this.loose.push({ body, obj, hy: s.hy });
    // Too many loose: the oldest still simulated freezes where it lies.
    const live = this.loose.filter((l) => l.body);
    if (live.length > MAX_LOOSE) { const o = live[0]; world.removeRigidBody(o.body!); o.body = null; }
    // Frozen ones only keep a mesh; drop the oldest meshes past a generous cap.
    if (this.loose.length > MAX_LOOSE * 4) { const o = this.loose.shift()!; if (o.body) world.removeRigidBody(o.body); this.group.remove(o.obj); }
  }

  /** Render frame: loose props follow their bodies. */
  update() {
    for (const l of this.loose) {
      if (!l.body || l.body.isSleeping()) continue;
      const t = l.body.translation(), r = l.body.rotation();
      l.obj.position.set(t.x, t.y, t.z);
      l.obj.quaternion.set(r.x, r.y, r.z, r.w);
    }
  }
}
