// The manual gear lever of the first-person cabin (sim/cockpit.ts). The car is left-hand drive, so it stands on the
// centre console at the driver's right, over the source interior's automatic selector gate (its bezel covers it).
// A leather knob (public/assets/cockpit/gearknob.glb: tools/bake-gearknob.mjs, "Blitz Gear Shift Knob Stick" by
// Silver10211, CC-BY 4.0; its logo swapped for the shift pattern) on a lever pivoting under the console, in a
// leather boot that gathers and leans with it, framed by a trim bezel with a satin ring.
// The lever always sits in the slot of the car's gear (sim/vehicle.ts: six forward, R while reversing). On a
// change, in first person, the driver's right hand leaves the wheel, takes the knob, draws it through the H gate to
// the new slot and goes back to the wheel (~0.4-0.5 s, eased): `handW` and `grip()` are read by the cockpit's arm.
import * as THREE from 'three';

/** Each gear's slot at the knob, from the middle of the gate: [across, + toward the driver; along, + forward] in
 *  gate steps. A six-speed (as the car's gearbox) with reverse at the far left, forward. */
const SLOT: Record<string, [number, number]> = { R: [1.5, 1], 1: [0.5, 1], 2: [0.5, -1], 3: [-0.5, 1], 4: [-0.5, -1], 5: [-1.5, 1], 6: [-1.5, -1] };
/** Lever, boot and bezel (metres, the gate's frame: y up off the console, z forward, x toward the driver). */
const LEVER = {
  /** one step across the gate and the throw forward / back, at the knob */
  across: 0.034, along: 0.055,
  /** the pivot below the console top; the boot's height (the knob's neck stands just above it) */
  pivot: 0.1, boot: 0.098,
  /** the opening in the bezel (half sizes; the boot's foot runs on under its ring) and the boot's sleeve round the
   *  knob's neck (the knob is 1.74 cm in radius there) */
  openX: 0.046, openZ: 0.06, neckR: 0.0183,
  /** the bezel round the boot (half sizes, corner radius), off the boot's middle forward; its thickness */
  bezX: 0.066, bezZ: 0.122, bezR: 0.03, bezAhead: 0.0, bezT: 0.006,
};
/** The shift's timing (s): the hand to the knob, the lever's travel (fixed + per metre of gate), back to the wheel. */
const TIME = { reach: 0.13, move: 0.07, perM: 0.95, back: 0.15 };

const ease = (t: number) => { const x = THREE.MathUtils.clamp(t, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };

export class GearLever {
  /** In the cabin's source frame (cockpit.ts adds it to the interior, which is fitted to the car). */
  readonly group = new THREE.Group();
  /** The gate's frame on the console (`gate.position` / rotation set by the cockpit); everything hangs off it. */
  readonly gate = new THREE.Group();
  private knob = new THREE.Group();
  private boot: THREE.Mesh;
  private bootGeo: THREE.BufferGeometry;
  /** where the knob is in the gate (steps across, along) and where it's going */
  private cur = new THREE.Vector2(0.5, 1);
  private path: THREE.Vector2[] = [];
  private pathLen = 0;
  private target = '1';
  private state: 'idle' | 'reach' | 'move' | 'back' = 'idle';
  private t = 0;
  private tMove = 0.2;
  private w = 0;
  private bootAt = new THREE.Vector2(NaN, NaN);
  /** Test hooks: a gear to show instead of the car's (null: the car's); the shift's speed (1: as made). */
  force: string | null = null;
  rate = 1;

  constructor(knobModel: THREE.Object3D | null) {
    this.group.name = 'gear-lever';
    this.group.add(this.gate);
    // ---- the knob (the source's leather and stitching; a plain leather knob if it failed to load) ----
    if (knobModel) {
      knobModel.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; const mt = m.material as THREE.MeshStandardMaterial; mt.envMapIntensity = 0.55; } });
      this.knob.add(knobModel);
    }
    this.gate.add(this.knob);
    // ---- the boot: leather (the knob's own grain, tiled), gathered in folds ----
    let grain: THREE.Texture | null = null;
    knobModel?.traverse((o) => { const m = o as THREE.Mesh; const mt = m.isMesh ? m.material as THREE.MeshStandardMaterial : null; if (!grain && mt?.name === 'gearknob_leather' && mt.normalMap) grain = mt.normalMap; });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.62, metalness: 0, envMapIntensity: 0.45 });
    if (grain) {
      const g = (grain as THREE.Texture).clone();
      g.wrapS = g.wrapT = THREE.RepeatWrapping; g.needsUpdate = true;
      bootMat.normalMap = g; bootMat.normalScale.set(0.9, 0.9);
    }
    this.bootGeo = new THREE.BufferGeometry();
    this.boot = new THREE.Mesh(this.bootGeo, bootMat);
    this.boot.receiveShadow = true; this.boot.name = 'gear-boot';
    this.makeBoot();
    this.gate.add(this.boot);
    // ---- the bezel: satin black trim with a brushed ring at the boot ----
    const L = LEVER;
    const rr = <T extends THREE.Path>(s: T, hx: number, hz: number, r: number): T => {
      s.moveTo(-hx + r, -hz); s.lineTo(hx - r, -hz); s.quadraticCurveTo(hx, -hz, hx, -hz + r); s.lineTo(hx, hz - r); s.quadraticCurveTo(hx, hz, hx - r, hz);
      s.lineTo(-hx + r, hz); s.quadraticCurveTo(-hx, hz, -hx, hz - r); s.lineTo(-hx, -hz + r); s.quadraticCurveTo(-hx, -hz, -hx + r, -hz);
      return s;
    };
    const plate = rr(new THREE.Shape(), L.bezX, L.bezZ, L.bezR);
    plate.holes.push(rr(new THREE.Path(), L.openX + 0.011, L.openZ + 0.011, 0.026));
    const bezGeo = new THREE.ExtrudeGeometry(plate, { depth: L.bezT - 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.002, bevelSegments: 3, curveSegments: 10 });
    bezGeo.rotateX(Math.PI / 2); bezGeo.translate(0, L.bezT - 0.0015, L.bezAhead);   // shape x/y -> gate x/z, its face up
    const bezel = new THREE.Mesh(bezGeo, new THREE.MeshStandardMaterial({ color: 0x121213, roughness: 0.48, metalness: 0.1, envMapIntensity: 0.5 }));
    bezel.receiveShadow = true; bezel.name = 'gear-bezel';
    const ring = rr(new THREE.Shape(), L.openX + 0.011, L.openZ + 0.011, 0.026);
    ring.holes.push(rr(new THREE.Path(), L.openX + 0.003, L.openZ + 0.003, 0.02));
    const ringGeo = new THREE.ExtrudeGeometry(ring, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 10 });
    ringGeo.rotateX(Math.PI / 2); ringGeo.translate(0, L.bezT + 0.0012, 0);
    const satin = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.32, metalness: 1, envMapIntensity: 0.6 }));
    satin.receiveShadow = true; satin.name = 'gear-ring';
    this.gate.add(bezel, satin);
    this.place();
  }

  /** The car's gear every frame (`animate`: first person, the driver's hand does it; else the lever just is there). */
  update(dt: number, want: string, animate: boolean) {
    if (this.force) want = this.force;
    dt *= this.rate;
    if (!SLOT[want]) want = '1';
    if (!animate) {
      this.target = want; this.state = 'idle'; this.w = 0; this.t = 0;
      this.cur.set(SLOT[want][0], SLOT[want][1]);
      this.place();
      return;
    }
    if (want !== this.target) {
      this.target = want;
      this.makePath();
      if (this.state === 'idle') { this.state = 'reach'; this.t = 0; }
      else if (this.state === 'back') { this.state = 'reach'; this.t = TIME.reach * this.w; }
      else if (this.state === 'move') this.t = 0;
    }
    if (this.state === 'reach') {
      this.t += dt; this.w = ease(this.t / TIME.reach);
      if (this.t >= TIME.reach) { this.state = 'move'; this.t = 0; this.w = 1; }
    }
    if (this.state === 'move') {
      this.t += dt;
      const u = ease(this.t / this.tMove);
      this.at(u * this.pathLen, this.cur);
      if (this.t >= this.tMove) { this.state = 'back'; this.t = 0; }
    } else if (this.state === 'back') {
      this.t += dt; this.w = 1 - ease(this.t / TIME.back);
      if (this.t >= TIME.back) { this.state = 'idle'; this.w = 0; }
    }
    this.place();
  }

  /** How far the right hand is off the wheel, on its way to the knob (0..1). */
  get handW() { return this.w; }

  /** The knob for the hand (world): the top's middle and the lever's axis. */
  grip(top: THREE.Vector3, axis: THREE.Vector3) {
    this.knob.updateWorldMatrix(true, false);
    const e = this.knob.matrixWorld.elements;
    axis.set(e[4], e[5], e[6]).normalize();
    top.set(0, 0.072, 0).applyMatrix4(this.knob.matrixWorld);
  }

  /** The gate's frame vectors (world): toward the driver, up, forward. */
  frame(x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) {
    this.gate.updateWorldMatrix(true, false);
    const e = this.gate.matrixWorld.elements;
    x.set(e[0], e[1], e[2]).normalize(); y.set(e[4], e[5], e[6]).normalize(); z.set(e[8], e[9], e[10]).normalize();
  }

  /** From where the knob is to the target slot along the gate: out to the middle rail, across, into the slot. */
  private makePath() {
    const to = SLOT[this.target], a = this.cur.clone();
    const pts = [a];
    if (Math.abs(a.x - to[0]) > 1e-3) { pts.push(new THREE.Vector2(a.x, 0), new THREE.Vector2(to[0], 0)); }
    pts.push(new THREE.Vector2(to[0], to[1]));
    this.path = pts;
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += this.seg(pts[i - 1], pts[i]);
    this.pathLen = len;
    this.tMove = TIME.move + TIME.perM * len;
  }
  private seg(a: THREE.Vector2, b: THREE.Vector2) { return Math.hypot((b.x - a.x) * LEVER.across, (b.y - a.y) * LEVER.along); }
  private at(s: number, out: THREE.Vector2) {
    const p = this.path;
    for (let i = 1; i < p.length; i++) {
      const l = this.seg(p[i - 1], p[i]);
      if (s <= l || i === p.length - 1) return out.copy(p[i - 1]).lerp(p[i], l > 0 ? Math.min(1, s / l) : 1);
      s -= l;
    }
    return out.copy(p[p.length - 1]);
  }

  /** The lever and the knob where `cur` says; the boot reshaped when the knob moved. */
  private place() {
    const L = LEVER, len = L.pivot + L.boot;
    const d = new THREE.Vector3(this.cur.x * L.across, len, this.cur.y * L.along).normalize();
    this.knob.position.set(0, -L.pivot, 0).addScaledVector(d, len);
    this.knob.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    if (this.bootAt.x !== this.cur.x || this.bootAt.y !== this.cur.y) { this.bootAt.copy(this.cur); this.makeBoot(); }
  }

  /** The boot: from its rounded foot on the bezel to a sleeve round the knob's neck, bulging a little, gathered in
   *  soft folds (more mid-height), creased low down; it leans with the lever. Seam columns share their normals. */
  private makeBoot() {
    const L = LEVER, NS = 56, NR = 22, len = L.pivot + L.boot;
    const d = new THREE.Vector3(this.cur.x * L.across, len, this.cur.y * L.along).normalize();
    const neck = new THREE.Vector3(0, -L.pivot, 0).addScaledVector(d, len);
    // the lever's own across / along at the neck
    const ax = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), az = new THREE.Vector3().crossVectors(ax, d).normalize();
    const pos = new Float32Array((NS + 1) * (NR + 1) * 3), uv = new Float32Array((NS + 1) * (NR + 1) * 2);
    const p = new THREE.Vector3(), foot = new THREE.Vector3(), top = new THREE.Vector3(), mid = new THREE.Vector3(), out = new THREE.Vector3();
    for (let j = 0; j <= NR; j++) {
      const t = j / NR;
      // the last two rings: a short sleeve up the neck
      const sleeve = Math.max(0, (t - 0.9) / 0.1);
      for (let i = 0; i <= NS; i++) {
        const th = (i / NS) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
        foot.set((L.openX + 0.006) * Math.sign(c) * Math.pow(Math.abs(c), 0.42), 0.004, (L.openZ + 0.006) * Math.sign(s) * Math.pow(Math.abs(s), 0.42));
        top.copy(neck).addScaledVector(d, -0.012 + 0.014 * sleeve).addScaledVector(ax, L.neckR * c).addScaledVector(az, L.neckR * s);
        const k = Math.min(1, t / 0.9);
        const wgt = 1 - Math.pow(1 - k, 1.35);
        p.lerpVectors(foot, top, wgt);
        p.y = THREE.MathUtils.lerp(foot.y, top.y, Math.pow(k, 0.92));
        // out from the boot's axis at this height
        mid.set(0, p.y, 0).lerp(neck, wgt); mid.y = p.y;
        out.subVectors(p, mid); out.y = 0;
        const r = out.length() || 1; out.divideScalar(r);
        const env = Math.pow(Math.sin(Math.PI * k), 1.2) * (1 - sleeve);
        const folds = 0.0042 * env * (0.62 * Math.sin(7 * th + 0.9 * Math.sin(3 * th)) + 0.38 * Math.sin(13 * th + 1.7));
        const crease = 0.0024 * Math.pow(1 - k, 2) * Math.sin(2 * Math.PI * (3.2 * k + 0.25 * Math.sin(5 * th)));
        const bulge = 0.0105 * Math.pow(Math.sin(Math.PI * k), 1.15) * (1 - sleeve);
        p.addScaledVector(out, bulge + folds + crease);
        const o = (j * (NS + 1) + i) * 3;
        pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z;
        uv[(j * (NS + 1) + i) * 2] = (i / NS) * 4.2; uv[(j * (NS + 1) + i) * 2 + 1] = t * 2.1;
      }
    }
    const g = this.bootGeo;
    if (!g.index) {
      const idx: number[] = [];
      for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) {
        const a = j * (NS + 1) + i, b = a + 1, c2 = a + NS + 1, d2 = c2 + 1;
        idx.push(a, c2, b, b, c2, d2);
      }
      g.setIndex(idx);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    } else {
      (g.attributes.position as THREE.BufferAttribute).copyArray(pos).needsUpdate = true;
    }
    g.computeVertexNormals();
    // the seam (first and last column are the same points): one normal for both
    const n = g.attributes.normal as THREE.BufferAttribute;
    for (let j = 0; j <= NR; j++) {
      const a = j * (NS + 1), b = a + NS;
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
    }
    n.needsUpdate = true;
    g.computeBoundingSphere();
  }
}
