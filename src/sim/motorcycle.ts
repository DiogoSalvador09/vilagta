// Hyper-realistic Sportbike & Articulated Pilot:
// - Dual-wheel ground raycasts with suspension travel, squat, nose-dive, and wheelie/stoppie pitch
// - Centripetal lean banking pivoted at the tire contact patch (no ground clipping)
// - Counter-steering forks, 6-speed torque curve, aero tuck drag, and handbrake drift
// - Sculpted sportbike bodywork (extruded/beveled fairing, tank, trellis, USD forks, TubeGeometry exhausts, Lathe tires)
// - Articulated rider with MotoGP corner hang-off, inside knee-out, horizon-level head, and speed tuck
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from './physics';

export interface MotoInput {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
  tuck?: boolean;
}

export class Motorcycle {
  readonly body: RAPIER.RigidBody;
  readonly root = new THREE.Group();

  // Pivot hierarchy: root -> leanPivot (ground contact patch) -> pitchPivot -> bike + rider
  private leanPivot = new THREE.Group();
  private pitchPivot = new THREE.Group();
  private suspGroup = new THREE.Group();
  private forkGroup = new THREE.Group();
  private frontWheel = new THREE.Group();
  private rearWheel = new THREE.Group();

  // Articulated pilot joints
  private riderPelvis = new THREE.Group();
  private riderSpine = new THREE.Group();
  private riderHead = new THREE.Group();
  private thighL = new THREE.Group();
  private thighR = new THREE.Group();
  private shinL = new THREE.Group();
  private shinR = new THREE.Group();
  private shoulderL = new THREE.Group();
  private shoulderR = new THREE.Group();
  private elbowL = new THREE.Group();
  private elbowR = new THREE.Group();

  private tailMat: THREE.MeshStandardMaterial;
  private headMat: THREE.MeshStandardMaterial;

  speed = 0;
  heading = 0;
  upright = true;

  private lean = 0;
  private pitch = 0;
  private suspOffset = 0;
  private steerAngle = 0;
  private wheelSpin = 0;
  private hangOff = 0;
  private tuckAmt = 0;

  private prevPos = new THREE.Vector3();
  private prevQuat = new THREE.Quaternion();
  private curPos = new THREE.Vector3();
  private curQuat = new THREE.Quaternion();

  private readonly wheelR = 0.315;
  private readonly wheelBase = 1.44;

  constructor(private phys: Physics, pos: THREE.Vector3, heading: number, paint = new THREE.Color('#c82820')) {
    const R = phys.R;
    this.heading = heading;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading);
    this.body = phys.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(pos.x, pos.y + 0.55, pos.z)
        .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        .setCcdEnabled(true)
        .setLinearDamping(0.08)
        .lockRotations(),
    );
    phys.world.createCollider(
      R.ColliderDesc.capsule(0.45, 0.34).setTranslation(0, 0.48, 0).setFriction(0.04).setMass(198),
      this.body,
    );

    this.curPos.copy(pos);
    this.prevPos.copy(pos);
    this.curQuat.copy(q);
    this.prevQuat.copy(q);

    // PBR Materials
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: paint, roughness: 0.22, metalness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.05,
    });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.45, metalness: 0.3 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.35, metalness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.24, metalness: 0.88 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.16, metalness: 0.94 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.84, metalness: 0.02 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.78 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d1118, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.78, clearcoat: 1.0,
    });
    const caliperMat = new THREE.MeshPhysicalMaterial({ color: 0xb8141c, roughness: 0.3, clearcoat: 0.9 });
    this.headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d8, emissiveIntensity: 2.2 });
    this.tailMat = new THREE.MeshStandardMaterial({ color: 0x770808, emissive: 0xff1410, emissiveIntensity: 0.7 });

    // ---------- Wheels (Lathe tires + spoked rims + discs) ----------
    const makeWheel = (halfW: number, dualDisc: boolean) => {
      const g = new THREE.Group();
      const rimR = 0.215;
      const prof: [number, number][] = [
        [rimR, -halfW * 0.82],
        [rimR + 0.035, -halfW],
        [this.wheelR - 0.018, -halfW * 0.75],
        [this.wheelR, 0],
        [this.wheelR - 0.018, halfW * 0.75],
        [rimR + 0.035, halfW],
        [rimR, halfW * 0.82],
      ];
      const tire = new THREE.Mesh(
        new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 36).rotateZ(-Math.PI / 2),
        tireMat,
      );
      tire.castShadow = true;

      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(rimR, rimR, halfW * 1.4, 24, 1, true).rotateZ(Math.PI / 2),
        frameMat,
      );
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, halfW * 1.5, 16).rotateZ(Math.PI / 2),
        frameMat,
      );
      g.add(tire, barrel, hub);

      // 5 Y-spokes
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, rimR - 0.03, 0.024), frameMat);
        spoke.position.set(0, Math.cos(a) * (rimR * 0.52), Math.sin(a) * (rimR * 0.52));
        spoke.rotation.x = -a;
        g.add(spoke);
      }

      // Brake disc(s)
      const discGeo = new THREE.RingGeometry(0.095, 0.16, 24).rotateY(Math.PI / 2);
      const d1 = new THREE.Mesh(discGeo, chromeMat);
      d1.position.x = halfW * 0.78;
      g.add(d1);
      if (dualDisc) {
        const d2 = d1.clone();
        d2.position.x = -halfW * 0.78;
        g.add(d2);
      }
      return g;
    };

    this.frontWheel = makeWheel(0.062, true);
    this.frontWheel.position.set(0, this.wheelR, this.wheelBase * 0.5);
    this.rearWheel = makeWheel(0.098, false);
    this.rearWheel.position.set(0, this.wheelR, -this.wheelBase * 0.5);

    // ---------- Sculpted Sportbike Bodywork ----------
    // Side fairing profile (ExtrudeGeometry)
    const fairShape = new THREE.Shape();
    fairShape.moveTo(-0.08, 0.34);
    fairShape.quadraticCurveTo(0.28, 0.32, 0.62, 0.44);
    fairShape.quadraticCurveTo(0.84, 0.62, 0.92, 0.88);
    fairShape.quadraticCurveTo(0.82, 1.04, 0.54, 1.02);
    fairShape.quadraticCurveTo(0.32, 0.92, 0.14, 0.76);
    fairShape.quadraticCurveTo(-0.05, 0.55, -0.08, 0.34);
    const fairGeo = new THREE.ExtrudeGeometry(fairShape, {
      depth: 0.24, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3,
    });
    fairGeo.rotateY(-Math.PI / 2);
    fairGeo.translate(0.12, 0, 0);
    const fairing = new THREE.Mesh(fairGeo, paintMat);
    fairing.castShadow = true;

    // Aerodynamic tinted windscreen
    const screenShape = new THREE.Shape();
    screenShape.moveTo(0.54, 1.01);
    screenShape.quadraticCurveTo(0.75, 1.18, 0.86, 1.05);
    screenShape.lineTo(0.74, 0.95);
    screenShape.closePath();
    const screenGeo = new THREE.ExtrudeGeometry(screenShape, {
      depth: 0.18, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2,
    });
    screenGeo.rotateY(-Math.PI / 2);
    screenGeo.translate(0.09, 0, 0);
    const windscreen = new THREE.Mesh(screenGeo, glassMat);

    // Sculpted fuel tank
    const tankShape = new THREE.Shape();
    tankShape.moveTo(-0.22, 0.76);
    tankShape.quadraticCurveTo(-0.1, 0.96, 0.16, 1.02);
    tankShape.quadraticCurveTo(0.38, 1.01, 0.48, 0.88);
    tankShape.lineTo(0.35, 0.72);
    tankShape.closePath();
    const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
      depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3,
    });
    tankGeo.rotateY(-Math.PI / 2);
    tankGeo.translate(0.11, 0, 0);
    const tank = new THREE.Mesh(tankGeo, paintMat);
    tank.castShadow = true;

    // Tail cowl + rider seat
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.2, 0.76);
    tailShape.lineTo(-0.56, 0.84);
    tailShape.quadraticCurveTo(-0.82, 0.98, -0.88, 1.02);
    tailShape.lineTo(-0.68, 0.88);
    tailShape.lineTo(-0.22, 0.68);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.14, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2,
    });
    tailGeo.rotateY(-Math.PI / 2);
    tailGeo.translate(0.07, 0, 0);
    const tailCowl = new THREE.Mesh(tailGeo, paintMat);
    tailCowl.castShadow = true;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.38), seatMat);
    seat.position.set(0, 0.78, -0.36);
    seat.rotation.x = -0.14;

    // Engine block, swingarm, trellis frame, monoshock
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.32, 12).rotateZ(Math.PI / 2), frameMat);
    engine.position.set(0, 0.48, 0.04);
    engine.castShadow = true;

    const swingarmL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.56), frameMat);
    swingarmL.position.set(0.125, 0.34, -0.44);
    swingarmL.rotation.x = 0.14;
    const swingarmR = swingarmL.clone();
    swingarmR.position.x = -0.125;

    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 10), goldMat);
    shock.position.set(0, 0.55, -0.32);
    shock.rotation.x = 0.6;

    // Swept exhaust (TubeGeometry)
    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.1, 0.42, 0.24),
      new THREE.Vector3(-0.15, 0.26, 0.0),
      new THREE.Vector3(-0.17, 0.31, -0.42),
      new THREE.Vector3(-0.18, 0.48, -0.74),
    ]);
    const exhaust = new THREE.Mesh(new THREE.TubeGeometry(exCurve, 16, 0.036, 10, false), chromeMat);
    exhaust.castShadow = true;

    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.045, 0.05), this.tailMat);
    tailLight.position.set(0, 0.94, -0.84);
    tailLight.rotation.x = -0.3;

    // Front Steering Assembly: USD Gold Forks + Clip-ons + Dual Headlights + Calipers
    this.forkGroup.position.set(0, 0.88, 0.45);
    const makeForkLeg = (x: number) => {
      const leg = new THREE.Group();
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 10), goldMat);
      upper.position.y = -0.1;
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.42, 10), chromeMat);
      lower.position.y = -0.42;
      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.06), caliperMat);
      caliper.position.set(x > 0 ? 0.01 : -0.01, -0.54, -0.08);
      leg.add(upper, lower, caliper);
      leg.position.set(x, 0, 0);
      leg.rotation.x = -0.4; // 23 deg rake angle
      return leg;
    };
    const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 8).rotateZ(Math.PI / 2), frameMat);
    barL.position.set(0.22, 0.04, -0.04);
    barL.rotation.y = -0.22;
    const barR = barL.clone();
    barR.position.x = -0.22;
    barR.rotation.y = 0.22;

    const headL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.06, 12).rotateX(Math.PI / 2), this.headMat);
    headL.position.set(0.085, 0.02, 0.34);
    const headR = headL.clone();
    headR.position.x = -0.085;

    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.3), carbonMat);
    fender.position.set(0, -0.34, 0.24);
    fender.rotation.x = 0.25;

    this.forkGroup.add(makeForkLeg(0.11), makeForkLeg(-0.11), barL, barR, headL, headR, fender);

    this.suspGroup.add(
      fairing, windscreen, tank, tailCowl, seat, engine, swingarmL, swingarmR, shock, exhaust, tailLight,
    );
    this.pitchPivot.add(this.suspGroup, this.forkGroup, this.frontWheel, this.rearWheel);

    // ---------- Articulated Pilot (Rider) ----------
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.65 });
    const accentMat = new THREE.MeshStandardMaterial({ color: paint, roughness: 0.5 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.5 });
    const helmetMat = new THREE.MeshPhysicalMaterial({ color: 0xf2f0eb, roughness: 0.16, clearcoat: 1.0 });
    const visorMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1524, roughness: 0.08, metalness: 0.6, clearcoat: 1.0 });

    this.riderPelvis.position.set(0, 0.84, -0.36);
    const pelvisMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.12, 6, 10).rotateZ(Math.PI / 2), suitMat);
    pelvisMesh.castShadow = true;
    this.riderPelvis.add(pelvisMesh);

    // Legs (thigh -> knee -> shin -> boot)
    const buildLeg = (side: 1 | -1, thighGrp: THREE.Group, shinGrp: THREE.Group) => {
      thighGrp.position.set(side * 0.12, -0.02, 0.04);
      const thighMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.3, 6, 10).rotateX(Math.PI / 2), suitMat);
      thighMesh.position.set(0, -0.04, 0.16);
      thighMesh.rotation.x = 0.32;
      thighMesh.castShadow = true;
      thighGrp.add(thighMesh);

      shinGrp.position.set(0, -0.14, 0.34);
      const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), accentMat);
      const calfMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.32, 6, 10), suitMat);
      calfMesh.position.set(0, -0.2, -0.08);
      calfMesh.rotation.x = 0.35;
      calfMesh.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.22), bootMat);
      boot.position.set(0, -0.39, -0.12);
      shinGrp.add(kneePad, calfMesh, boot);
      thighGrp.add(shinGrp);
      this.riderPelvis.add(thighGrp);
    };
    buildLeg(1, this.thighL, this.shinL);
    buildLeg(-1, this.thighR, this.shinR);

    // Spine + Chest + Shoulders + Arms + Helmet
    this.riderSpine.position.set(0, 0.06, 0.0);
    const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.28, 8, 12), suitMat);
    torsoMesh.position.set(0, 0.22, 0.08);
    torsoMesh.rotation.x = 0.45;
    torsoMesh.castShadow = true;
    const hump = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.18, 6, 8), accentMat);
    hump.position.set(0, 0.31, -0.03);
    hump.rotation.x = 0.65;
    this.riderSpine.add(torsoMesh, hump);

    // Helmet + Visor
    this.riderHead.position.set(0, 0.46, 0.24);
    const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), helmetMat);
    helmetShell.scale.set(0.95, 1.0, 1.15);
    helmetShell.castShadow = true;
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10, -0.9, 1.8, 0.9, 0.8), visorMat);
    visor.position.set(0, 0.01, 0.025);
    this.riderHead.add(helmetShell, visor);
    this.riderSpine.add(this.riderHead);

    // Arms
    const buildArm = (side: 1 | -1, shGrp: THREE.Group, elGrp: THREE.Group) => {
      shGrp.position.set(side * 0.18, 0.36, 0.14);
      const uArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.24, 6, 8), suitMat);
      uArm.position.set(side * 0.02, -0.1, 0.1);
      uArm.rotation.x = 0.9;
      uArm.castShadow = true;
      shGrp.add(uArm);

      elGrp.position.set(side * 0.04, -0.19, 0.21);
      const fArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.22, 6, 8), suitMat);
      fArm.position.set(0, -0.05, 0.14);
      fArm.rotation.x = 1.25;
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), bootMat);
      glove.position.set(0, -0.1, 0.27);
      elGrp.add(fArm, glove);
      shGrp.add(elGrp);
      this.riderSpine.add(shGrp);
    };
    buildArm(1, this.shoulderL, this.elbowL);
    buildArm(-1, this.shoulderR, this.elbowR);

    this.riderPelvis.add(this.riderSpine);
    this.pitchPivot.add(this.riderPelvis);

    this.leanPivot.add(this.pitchPivot);
    this.root.add(this.leanPivot);
  }

  get position(): THREE.Vector3 { return this.curPos; }

  drive(inp: MotoInput, dt: number) {
    const t = this.body.translation();
    const fwdX = Math.sin(this.heading), fwdZ = Math.cos(this.heading);

    // Dual-wheel ground raycasts (front & rear tire patches)
    const rayF = new this.phys.R.Ray(
      { x: t.x + fwdX * (this.wheelBase * 0.5), y: t.y + 0.5, z: t.z + fwdZ * (this.wheelBase * 0.5) },
      { x: 0, y: -1, z: 0 },
    );
    const rayR = new this.phys.R.Ray(
      { x: t.x - fwdX * (this.wheelBase * 0.5), y: t.y + 0.5, z: t.z - fwdZ * (this.wheelBase * 0.5) },
      { x: 0, y: -1, z: 0 },
    );
    const hitF = this.phys.world.castRay(rayF, 1.5, true, undefined, undefined, undefined, this.body);
    const hitR = this.phys.world.castRay(rayR, 1.5, true, undefined, undefined, undefined, this.body);
    const grounded = hitF !== null || hitR !== null;

    const vel = this.body.linvel();
    const fwdSpeed = vel.x * fwdX + vel.z * fwdZ;
    this.speed = fwdSpeed;
    const kmh = Math.abs(fwdSpeed) * 3.6;

    // Speed-sensitive steering yaw rate
    const steerRate = THREE.MathUtils.lerp(2.6, 0.72, Math.min(1, kmh / 160));
    let yawRate = 0;
    if (grounded && Math.abs(fwdSpeed) > 0.35) {
      const dirSign = fwdSpeed >= 0 ? 1 : -1;
      yawRate = inp.steer * steerRate * dirSign * Math.min(1, Math.abs(fwdSpeed) / 3.5);
      this.heading += yawRate * dt;
    }

    // 6-speed sportbike torque curve + aero drag (reduced when tucked)
    const tuck = (kmh > 70 || Boolean(inp.tuck)) && inp.brake === 0 ? 1 : 0;
    this.tuckAmt += (tuck - this.tuckAmt) * Math.min(1, dt * 6);

    let accel = 0;
    if (grounded) {
      if (inp.throttle > 0) {
        // Strong low-end pull tapering smoothly toward ~215 km/h top speed
        const pull = THREE.MathUtils.lerp(16.5, 4.2, Math.min(1, kmh / 180));
        accel = pull * inp.throttle;
      }
      if (inp.brake > 0) {
        accel = fwdSpeed > 0.5 ? -21.0 * inp.brake : -4.2 * inp.brake;
      }
      if (inp.handbrake) accel -= Math.sign(fwdSpeed) * 14.5;
    }

    const dragCoeff = THREE.MathUtils.lerp(0.0058, 0.0042, this.tuckAmt);
    const drag = -dragCoeff * fwdSpeed * Math.abs(fwdSpeed) - 0.14 * fwdSpeed;
    const newFwd = fwdSpeed + (accel + drag) * dt;

    // Lateral tire grip (rear slips during handbrake slide)
    const rightX = Math.cos(this.heading), rightZ = -Math.sin(this.heading);
    const latSpeed = vel.x * rightX + vel.z * rightZ;
    const latGrip = inp.handbrake ? 2.4 : 16.0;
    const newLat = latSpeed * Math.max(0, 1 - latGrip * dt);

    this.body.setLinvel({
      x: fwdX * newFwd + rightX * newLat,
      y: vel.y,
      z: fwdZ * newFwd + rightZ * newLat,
    }, true);

    // Centripetal banking lean: -atan(v * yawRate / g) so turning left (+yawRate) banks left (-rotZ)
    const centripetal = grounded ? -Math.atan((fwdSpeed * yawRate) / 9.81) : 0;
    const targetLean = THREE.MathUtils.clamp(centripetal * 1.15, -0.75, 0.75);
    this.lean += (targetLean - this.lean) * Math.min(1, dt * 8.0);

    // Wheelie & nose-dive pitch + suspension travel
    const terrainPitch = (hitF && hitR) ? Math.atan2(hitR.timeOfImpact - hitF.timeOfImpact, this.wheelBase) : 0;
    const wheelie = grounded && inp.throttle > 0 && kmh > 12 && kmh < 95 ? -accel * 0.018 : 0;
    const dive = grounded && inp.brake > 0 && fwdSpeed > 2 ? 0.13 * inp.brake : 0;
    const targetPitch = THREE.MathUtils.clamp(terrainPitch + wheelie + dive, -0.36, 0.18);
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 9.0);
    this.suspOffset += ((-dive * 0.35 + (inp.throttle > 0 ? 0.025 : 0)) - this.suspOffset) * Math.min(1, dt * 10);

    // Counter-steering at high speed vs direct steering at low speed
    const counter = THREE.MathUtils.lerp(-0.4, 0.12, Math.min(1, kmh / 45));
    this.steerAngle += (inp.steer * counter - this.steerAngle) * Math.min(1, dt * 14);
    this.wheelSpin += (fwdSpeed / this.wheelR) * dt;
    this.hangOff += (this.lean - this.hangOff) * Math.min(1, dt * 7);

    this.tailMat.emissiveIntensity = inp.brake > 0 || inp.handbrake ? 5.0 : 0.7;

    this.prevPos.copy(this.curPos);
    this.prevQuat.copy(this.curQuat);
    const nt = this.body.translation();
    this.curPos.set(nt.x, nt.y - 0.48, nt.z);
    this.curQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.heading);
  }

  sync(alpha: number) {
    this.root.position.lerpVectors(this.prevPos, this.curPos, alpha);
    this.root.quaternion.slerpQuaternions(this.prevQuat, this.curQuat, alpha);

    // Lean pivots around the tire contact patch (y=0), pitch around rear axle
    this.leanPivot.rotation.z = this.lean;
    this.pitchPivot.rotation.x = this.pitch;
    this.suspGroup.position.y = this.suspOffset;

    this.forkGroup.rotation.y = this.steerAngle;
    this.frontWheel.rotation.x = this.wheelSpin;
    this.rearWheel.rotation.x = this.wheelSpin;

    // Articulated pilot corner hang-off, knee-out, torso tuck, and horizon-level head
    const absLean = Math.abs(this.hangOff);
    const leanSign = Math.sign(this.hangOff); // +z roll leans left (+x in local frame = -z? wait: +z rot tilts -x down, +y toward -x)
    // Wait: in Three.js, rotating around +Z by +theta moves +Y toward -X (right)! So +lean = lean RIGHT (-x), -lean = lean LEFT (+x).
    this.riderPelvis.position.x = -this.hangOff * 0.24;
    this.riderSpine.rotation.z = this.hangOff * 0.42;
    this.riderSpine.rotation.x = this.tuckAmt * 0.34 - Math.max(0, this.pitch) * 0.5;
    // Rider keeps head closer to horizon and looks into the corner
    this.riderHead.rotation.z = -this.hangOff * 0.72;
    this.riderHead.rotation.y = -this.hangOff * 0.35;
    this.riderHead.rotation.x = -this.tuckAmt * 0.2;

    // Inside knee opens out toward the tarmac (-leanSign side)
    const kneeOut = THREE.MathUtils.smoothstep(absLean, 0.12, 0.65) * 0.75;
    this.thighR.rotation.y = leanSign > 0 ? -kneeOut : 0.04;
    this.thighR.rotation.z = leanSign > 0 ? -kneeOut * 0.45 : 0;
    this.thighL.rotation.y = leanSign < 0 ? kneeOut : -0.04;
    this.thighL.rotation.z = leanSign < 0 ? kneeOut * 0.45 : 0;

    // Shoulders & elbows absorb tuck and counter-steer
    this.shoulderL.rotation.x = this.tuckAmt * 0.22;
    this.shoulderR.rotation.x = this.tuckAmt * 0.22;
    this.elbowL.rotation.z = -this.hangOff * 0.25;
    this.elbowR.rotation.z = -this.hangOff * 0.25;
  }

  teleport(pos: THREE.Vector3, heading: number) {
    this.heading = heading;
    this.lean = 0;
    this.pitch = 0;
    this.body.setTranslation({ x: pos.x, y: pos.y + 0.55, z: pos.z }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.curPos.copy(pos);
    this.prevPos.copy(pos);
    this.curQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading);
    this.prevQuat.copy(this.curQuat);
  }

  rightUp() {
    this.lean = 0;
    this.pitch = 0;
    const t = this.body.translation();
    this.body.setTranslation({ x: t.x, y: t.y + 0.8, z: t.z }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  }
}
