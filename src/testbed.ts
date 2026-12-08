// Bike test ground (test.html): nothing but the character, the two bikes and a jump park on a flat grid, so physics
// and gravity can be judged in seconds (Diogo 4 Dec: "a test server with nothing on it, just the two bikes and the
// character; once I'm happy we can publish"). Everything here is the game's own code (Bike, Rider, Player, the
// engine sound, skids): what feels right here is what the game gets. The panel tunes the jump settings live.
// asset paths ('/assets/...') fixed for the Pages sub-path (/vilagta/) + download retries: must be first, as in main.ts
// (without it the live test page loaded no character and the stand-in bikes)
import './core/base';
import './core/texCache';   // one image file = one GPU texture
import './core/noTransmission';   // loaded models' glass: plain see-through (no second scene render)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Physics } from './sim/physics';
import { Player, FootCam, PLAYER_NEAR_CUT } from './sim/player';
import { Bike } from './vrsa/bike.js';
import { Rider } from './vrsa/rider.js';
import { Input } from './core/input';
import { Skids } from './sim/skids';
import { BikeEngine } from './audio/bikeEngine';
import { addRamp, rampMaterials, RAMP_SIZE } from './world/ramps';
import { Pacer, PerfMeter } from './core/pacer';
import { CamBlend, CrashCam } from './core/camBlend';
import { ChaseCam } from './sim/camera';
import { FightArena } from './sim/fightDummy';
import { Sfx } from './sim/weapons';
import { Cockpit } from './sim/cockpit';
import { WATER_LEVEL } from './world/ground';
import { Boat } from './vrsa/boat';
import { Car } from './sim/vehicle';
import { nightUniforms } from './world/lighting';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { gltfLoader } from './core/gltf';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { BVHLoader } from 'three/examples/jsm/loaders/BVHLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { retargetClips } from './vrsa/retarget.js';

const $ = (id: string) => document.getElementById(id)!;

function gridTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8f9296'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
  for (let i = 0; i <= 10; i++) { const p = i * 51.2; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); }   // 1 m
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 5; g.strokeRect(0, 0, 512, 512);                                                          // 10 m
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(200, 200); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A static box with a collider (step-ups, ledges, the crash wall). */
function block(phys: Physics, scene: THREE.Scene, mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  phys.world.createCollider(phys.R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y + h / 2, z).setFriction(0.9));
}

/** A smooth hump from a height profile along z (hill with a crest, whoops), as one trimesh. */
function hump(phys: Physics, scene: THREE.Scene, mat: THREE.Material, x: number, z0: number, len: number, w: number, prof: (u: number) => number, segs = 80) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, y = prof(u), z = z0 + u * len;
    pos.push(x - w / 2, y, z, x + w / 2, y, z);
    if (i < segs) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m);
  phys.world.createCollider(phys.R.ColliderDesc.trimesh(new Float32Array(pos), new Uint32Array(idx)).setFriction(0.9));
}

async function boot() {
  const canvas = $('game') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));   // the game's default cap
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.AgXToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9cc3e4); scene.fog = new THREE.Fog(0x9cc3e4, 250, 900);
  const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.1, 2000);
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  // reflections (the town has its sky's): without any, gloss paint read as a flat matte black here (Diogo 7 Dec)
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3; pm.dispose(); }
  const hemi = new THREE.HemisphereLight(0xdfefff, 0x6b6150, 1.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2dd, 3.2); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 }); sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  // ---- time of day (Diogo 7 Dec): the panel's Hora slider, T steps day -> golden hour -> dusk -> night ----
  // the sun's arc (up at 13:00, under the horizon 20:30-6:30), its colour and strength, the sky / fog, the ambient,
  // and the night value the dials' backlight and the car's headlights go by (world/lighting.ts nightUniforms)
  const sunDir = new THREE.Vector3(0.4, 0.8, 0.27).normalize();
  const SKY = { day: new THREE.Color(0x9cc3e4), gold: new THREE.Color(0xe6b88a), dusk: new THREE.Color(0x3a4a6e), night: new THREE.Color(0x070b16) };
  let hour = 13;
  const setHour = (h: number) => {
    hour = ((h % 24) + 24) % 24;
    const a = (hour - 6.5) / 14 * Math.PI;                 // 0 at sunrise, PI at sunset
    const el = Math.sin(a), up = Math.max(0, el);
    sunDir.set(Math.cos(a) * 0.8, Math.max(0.05, el), 0.35).normalize();
    const night = THREE.MathUtils.clamp(1 - (el + 0.15) / 0.3, 0, 1);   // 0 with the sun up, 1 well after sunset
    const gold = THREE.MathUtils.clamp(1 - Math.abs(el - 0.12) / 0.2, 0, 1) * (1 - night);
    const sky = SKY.day.clone().lerp(SKY.gold, gold * 0.8).lerp(SKY.dusk, THREE.MathUtils.clamp(night * 1.6, 0, 1)).lerp(SKY.night, THREE.MathUtils.clamp(night * 2 - 1, 0, 1));
    (scene.background as THREE.Color).copy(sky); scene.fog!.color.copy(sky);
    sun.intensity = 3.2 * Math.min(1, up * 3) * (1 - night) + 0.25 * night;   // moonlight at night
    sun.color.setRGB(1, 0.95 - 0.3 * gold, 0.87 - 0.45 * gold).lerp(new THREE.Color(0x9fb4ff), night);
    if (night > 0.5) sunDir.set(-0.3, 0.7, 0.4).normalize();   // the moon
    hemi.intensity = 1.4 * (1 - 0.85 * night); hemi.color.set(0xdfefff).lerp(new THREE.Color(0x30406a), night);
    nightUniforms.uNight.value = night;
    car.headOn = headAuto ? night > 0.06 : car.headOn;   // (from dusk, as real auto lights: Diogo wanted them in the darker parts too)
    const hl = document.getElementById('hourVal'); if (hl) hl.textContent = `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`;
    const hs = document.getElementById('hourIn') as HTMLInputElement | null; if (hs && +hs.value !== hour) hs.value = String(hour);
  };
  /** headlights follow the night until you press H */
  let headAuto = true;
  // the car's engine: the bikes' engine player (audio/bikeEngine.ts) with the inline-6 loops, pitched to car.rpm
  const carAudio = new BikeEngine('car');
  let carGear = 1;
  const burnKeys = [{}, {}];   // the rear tyres' rubber trails (sim/skids.ts burn)

  const phys = await Physics.create();
  // the ground: 2 x 2 km flat with an 80 x 80 m water basin (x: 40..120, z: -100..-20) for swimming & boats
  const gMat = new THREE.MeshStandardMaterial({ map: gridTexture(), roughness: 0.95 });
  const addGroundSlab = (x0: number, x1: number, z0: number, z1: number, y = 0) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), gMat);
    m.rotation.x = -Math.PI / 2; m.position.set(cx, y, cz); m.receiveShadow = true; scene.add(m);
    phys.world.createCollider(phys.R.ColliderDesc.cuboid(w / 2, 0.5, d / 2).setTranslation(cx, y - 0.5, cz).setFriction(1));
  };
  addGroundSlab(-1000, 40, -1000, 1000);
  addGroundSlab(120, 1000, -1000, 1000);
  addGroundSlab(40, 120, -1000, -100);
  addGroundSlab(40, 120, -20, 1000);
  // Basin floor (3 m below WATER_LEVEL so player.ts triggers swimming cleanly) + water surface
  addGroundSlab(40, 120, -100, -20, WATER_LEVEL - 3.0);
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshPhysicalMaterial({ color: 0x1b6d8a, roughness: 0.12, metalness: 0.1, transmission: 0.35, transparent: true, opacity: 0.82 })
  );
  waterMesh.rotation.x = -Math.PI / 2; waterMesh.position.set(80, WATER_LEVEL, -60); scene.add(waterMesh);

  // ---- jump park (all along +z from the start, 10 m grid) ----
  const mats = rampMaterials();
  const concrete = new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.9 });
  const park = new THREE.Group(); scene.add(park);
  const R0 = (x: number, z: number, kind: 'small' | 'medium' | 'big', flip = false) => addRamp(phys, park, mats, x, z, 0, 0, 0, RAMP_SIZE[kind], flip);
  R0(-30, 80, 'small'); R0(0, 80, 'medium'); R0(30, 80, 'big');                     // the row: 1 / 1.8 / 3 m
  R0(70, 80, 'big'); R0(70, 80 + RAMP_SIZE.big.len + 26, 'big', true);              // gap jump, 26 m
  R0(-70, 80, 'medium'); block(phys, scene, concrete, -70, 0, 80 + RAMP_SIZE.medium.len + 6, RAMP_SIZE.medium.w + 2, RAMP_SIZE.medium.h, 12);   // step-up onto a block
  // a long ramp up to a 2 m and a 4 m ledge: ride off the end
  addRamp(phys, park, mats, -120, 60, 0, 0, 0, { h: 2, len: 24, w: 5 }); block(phys, scene, concrete, -120, 0, 60 + 24 + 6, 5, 2, 12);
  addRamp(phys, park, mats, -150, 60, 0, 0, 0, { h: 4, len: 40, w: 5 }); block(phys, scene, concrete, -150, 0, 60 + 40 + 8, 5, 4, 16);
  hump(phys, scene, concrete, 120, 60, 60, 12, (u) => 3.2 * Math.sin(Math.PI * u) ** 2);         // a hill with a crest (natural jump)
  hump(phys, scene, concrete, 160, 40, 36, 8, (u) => 0.45 * (0.5 - 0.5 * Math.cos(u * Math.PI * 2 * 6)));   // whoops: 6 bumps
  for (let i = 0; i < 6; i++) block(phys, scene, concrete, 0, 0, -40 - i * 12, 14, 0.15, 0.35);   // kerbs, 15 cm
  block(phys, scene, new THREE.MeshStandardMaterial({ color: 0x8a3b32, roughness: 0.8 }), 0, 0, -160, 40, 4, 1);   // the wall
  // climb park (Space at the face, on foot): a 0.9 m step-up, a 1.0 m vault, a 1.6 m mantle, 2.2 / 2.5 / 2.75 m blocks to climb onto, a 2.4 m thin
  // wall to climb over, a 3.2 m wall too tall to climb. Near faces at z = -12.5, 6 m apart along -x.
  const brick = new THREE.MeshStandardMaterial({ color: 0x9a6b55, roughness: 0.85 });
  for (const [x, h] of [[-16, 1.6], [-22, 2.2], [-28, 2.5], [-34, 2.75], [-46, 3.2]]) block(phys, scene, brick, x, 0, -14, 4, h, 3);
  block(phys, scene, brick, -40, 0, -12.625, 4, 2.4, 0.25);
  block(phys, scene, brick, -52, 0, -14, 4, 0.9, 3);            // waist-high block to step up onto
  block(phys, scene, brick, -58, 0, -12.625, 4, 1.0, 0.25);     // waist-high wall to vault
  block(phys, scene, brick, -64, 0, -14, 4, 1.0, 3);            // 1 m block (animation previews: tools/anim-preview.mjs)

  // ---- character, bikes ----
  Player.lateNow = true;   // its late clip jobs run behind the loading screen, not as freezes in the first seconds
  const player = new Player(phys, new THREE.Vector3(2.2, 0, 0)); scene.add(player.mesh);

  // ---- the fight area (Diogo 7 Dec): a marked mat a few steps from the start, 3 men on fixed spots ~4.3 m apart.
  // Batman (Arkham freeflow) x GTA: left click strikes (the way you point, dashing in from up to ~6 m), right click
  // counters a man winding up (the cyan bolts over his head), Space dodges, double Space rolls, Q finishes one who's
  // down; J: they swing back / punching bags. ----
  {
    const c = document.createElement('canvas'); c.width = 512; c.height = 448;
    const g = c.getContext('2d')!;
    g.fillStyle = '#3a3d42'; g.fillRect(0, 0, 512, 448);
    g.strokeStyle = '#e8e2d2'; g.lineWidth = 8; g.strokeRect(14, 14, 484, 420);
    g.lineWidth = 3; g.beginPath(); g.arc(256, 224, 92, 0, Math.PI * 2); g.stroke();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(13, 11.4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    mat.rotation.x = -Math.PI / 2; mat.position.set(13, 0.012, 11.2); mat.receiveShadow = true; scene.add(mat);
  }
  const arena = new FightArena(scene, phys, [new THREE.Vector3(11, 0, 9), new THREE.Vector3(15, 0, 10.5), new THREE.Vector3(12, 0, 13.5)]);
  let hitStop = 0, slowMo = 0, takenHits = 0, takenT = 0, lastSpace = -1, aimPrev = false, fightSpace = false;
  const comboEl = document.createElement('div');
  comboEl.style.cssText = 'position:fixed;right:28px;top:84px;z-index:40;font:600 38px Bahnschrift,system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.6);pointer-events:none;opacity:0;transition:opacity .25s,transform .08s';
  document.body.appendChild(comboEl);
  player.onCombo = (n) => {
    comboEl.textContent = n > 1 ? `x${n}` : ''; comboEl.style.opacity = n > 1 ? '1' : '0';
    comboEl.style.transform = 'scale(1.25)'; setTimeout(() => { comboEl.style.transform = 'scale(1)'; }, 80);
  };
  player.meleeTarget = (from, facing, reach) => arena.target(from, facing, reach);
  player.counterTarget = (from) => arena.counterTarget(from);
  player.finisherTarget = (from) => arena.finisherTarget(from);
  // a blow that connects: hit-stop, the view nudged along it, a thud (the town's own, heavier for a knockdown)
  const fightSfx = new Sfx(); fightSfx.listener = camera;
  player.onStrike = (at, push, knock, stop) => {
    const r = arena.strike(at, push, 1.5, knock, player.lastBlowKind === 'finisher');
    if (r === 'miss') return r;
    hitStop = Math.max(hitStop, stop);
    const side = push.x * Math.cos(footCam.yaw) - push.z * Math.sin(footCam.yaw);
    footCam.kick(r === 'down' ? 0.02 : 0.008, -Math.sign(side) * (r === 'down' ? 0.03 : 0.015));
    fightSfx.play('body_hit', { at, vol: r === 'down' ? 1 : 0.85, rate: r === 'down' ? 0.72 : 0.85 + Math.random() * 0.15 });
    if (r === 'down') fightSfx.play('impact_1', { at, vol: 0.35, rate: 0.6 });
    return r;
  };
  arena.playerSafe = () => player.dodging || (player.lastBlowKind === 'counter' && player.inCombo);
  // a swing that lands: shoved back, the view knocked; three inside ~5 s and you go down (as in town)
  arena.onPlayerHit = (dir) => {
    if (player.downed) return;
    takenHits = takenT > 0 ? takenHits + 1 : 1; takenT = 5;
    if (takenHits >= 3) { takenHits = 0; player.knockDown(dir.clone().multiplyScalar(2.6).setY(0.3), false, { kind: 'punch', at: player.position().clone().setY(player.position().y + 1.5) }); }
    else { player.shove(dir.clone().multiplyScalar(2.4)); player.takeHit(Math.random() < 0.7 ? 'head' : 'body', Math.random() < 0.5 ? -1 : 1); }
  };
  // the last man out: the world slows for a beat (Arkham's final blow)
  arena.onKO = (last) => { if (last) slowMo = 1.4; };
  const footCam = new FootCam(camera, phys);
  // the car uses the town's own chase cam (it had the on-foot orbit camera here, so the test ground didn't show the
  // car the way the game does; Diogo 7 Dec: GTA's chase cam, matched on both)
  const chase = new ChaseCam(camera, phys);
  const input = new Input(canvas);
  const skids = new Skids(); scene.add(skids.group);
  let riding: Bike | null = null, rider: Rider | null = null;
  const say = (m: string) => { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout((say as unknown as { t: number }).t); (say as unknown as { t: number }).t = window.setTimeout(() => el.classList.remove('on'), 2500); };
  // Getting off and being thrown off exactly as in the game (main.ts leaveBike): a calm get-off when stopped (foot
  // down, leg over, stand beside it on the side he got on); a crash throws him along the bike's path as a ragdoll.
  let offBike: Bike | null = null, mountSide = 1;
  const leave = (b: Bike, thrown: boolean) => {
    if (riding !== b) return;
    riding = null; (b as unknown as { audio?: BikeEngine }).audio?.setRunning(false);
    if (!thrown && rider && rider.mounted === b) {
      const p = b.pos.add(new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h)).multiplyScalar(0.62 * mountSide));
      p.y = phys.groundY(p.x, p.z, p.y + 3) ?? 0;
      offBike = null; rider.dismount(); player.spawnAt(p, b.h); player.sync(1);
      return;
    }
    offBike = null;
    rider?.dismount();
    const B = b as unknown as { crashKind?: string; downSide?: number; vel: THREE.Vector2 };
    const kind = B.crashKind ?? 'tumble', ds = B.downSide ?? 1, ox = Math.cos(b.h) * ds, oz = -Math.sin(b.h) * ds, v = B.vel;
    const tv = kind === 'high' ? new THREE.Vector3(v.x * 0.75 - ox * 3.0, 3.0, v.y * 0.75 - oz * 3.0)
      : kind === 'low' ? new THREE.Vector3(v.x * 0.92 + ox * 2.2, 0.8, v.y * 0.92 + oz * 2.2)
      : new THREE.Vector3(v.x * 0.9 + ox * 2.4, 3.4, v.y * 0.9 + oz * 2.4);
    // into a wall: most of the speed into it goes up instead (over the bars and up the wall, like GTA), not through
    // it (a full-speed ragdoll into a wall stretched its joints: rubbery legs, QA 4 Dec)
    const wh = (b as unknown as { wallHit?: { nx: number; nz: number; v: number } | null }).wallHit;
    if (thrown && wh) { const into = -(tv.x * wh.nx + tv.z * wh.nz); if (into > 0) { tv.x += wh.nx * (into + 2.5); tv.z += wh.nz * (into + 2.5); tv.y = 0.8; tv.x -= ox * 1.8; tv.z -= oz * 1.8; } }   // into a wall: little lift (he climbed it upright), the spin does the rest
    // the somersault from the bike's own travel (into a wall the throw above goes mostly up), and the rig lifted out of
    // the road first (after an upside-down landing his legs were 1.2 m under it: the ragdoll was fired 13 m up)
    const bv = (b as unknown as { vel: THREE.Vector2 }).vel, bsp = Math.hypot(bv.x, bv.y);
    const spin = bsp > 0.5 ? new THREE.Vector3(bv.y / bsp, 0, -bv.x / bsp).multiplyScalar((wh ? 9 : 6) * Math.min(1, bsp / 10)) : undefined;   // harder into a wall: head down against it
    if (thrown) {
      player.mesh.updateMatrixWorld(true);
      let low = Infinity; const wp = new THREE.Vector3();
      player.mesh.traverse((o) => { if ((o as THREE.Bone).isBone) low = Math.min(low, o.getWorldPosition(wp).y); });
      // the ROAD under him: static colliders only (the probe hit the bike under him at a wall and lifted him by
      // its height: a 1.3 m teleport, QA round 7), and at most 1.4 m
      const pm = player.mesh.position, Rr = phys.R;
      const hitG = phys.world.castRay(new Rr.Ray({ x: pm.x, y: pm.y + 3, z: pm.z }, { x: 0, y: -1, z: 0 }), 10, true, undefined, undefined, undefined, undefined, ((c: { parent(): { isFixed(): boolean } | null }) => { const pp = c.parent(); return !pp || pp.isFixed(); }) as never);
      const gy = hitG ? pm.y + 3 - hitG.timeOfImpact : low;
      if (low < gy + 0.08) { pm.y += Math.min(1.4, gy + 0.08 - low); player.mesh.updateMatrixWorld(true); }
      // a wall crash: the rig out of the wall first (he spawned overlapping its face and stuck to it: the dirt side swipe)
      if (wh) { pm.x += wh.nx * 0.35; pm.z += wh.nz * 0.35; player.mesh.updateMatrixWorld(true); }
    }
    if (thrown && player.knockDown(tv, true, { kind: 'thrown', spin } as never)) { footCam.behind(b.h, player.camTarget()); return; }
    const p = b.pos.add(new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h)).multiplyScalar(thrown ? -2.0 : -1.1)); p.y = 0;
    player.spawnAt(p, b.h); footCam.behind(b.h, player.camTarget());
  };
  // getting on: walk up to the bike's side (whichever side he's on), then the get-on animation (main.ts bikeSpot)
  let bikeWalk: { b: Bike; spot: THREE.Vector3; t: number; best: number; stall: number } | null = null;
  const bikeSpot = (b: Bike) => {
    b.root.updateMatrixWorld(true);
    const st = (b as unknown as { seat: THREE.Object3D }).seat.getWorldPosition(new THREE.Vector3());
    const pp0 = player.position(), Lv = new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h));
    mountSide = (pp0.x - st.x) * Lv.x + (pp0.z - st.z) * Lv.z >= 0 ? 1 : -1;
    st.addScaledVector(Lv, 0.72 * mountSide).addScaledVector(new THREE.Vector3(Math.sin(b.h), 0, Math.cos(b.h)), -0.05);
    st.y = phys.groundY(st.x, st.z, st.y + 2) ?? 0;
    return st;
  };
  const game = { phys: phys.world, scene, toast: say, onBikeCrash: (b: Bike) => leave(b, true), skids };
  const [, , , e46Gltf] = await Promise.all([Bike.preload(), Boat.preload(), player.ready, gltfLoader().loadAsync('/assets/vehicles/car/e46.glb')]);
  Car.spotBeams = true;   // real headlight beams here (the town has its own)
  const car = new Car(phys, e46Gltf.scene, new THREE.Vector3(-8, 0, -4), 0, undefined, new THREE.Color('#111317'), true);
  scene.add(car.root);
  let inCar = false;
  const boat = new Boat(new THREE.Vector3(75, WATER_LEVEL, -55), 0); scene.add(boat.root);
  let onBoat = false;
  const bikes: Bike[] = (['sport', 'dirt'] as const).map((kind, k) => {
    const b = new Bike(game, new THREE.Vector3(k ? -2.5 : 2.5, 0.3, -4), 0, kind === 'sport' ? 0x9b1b1b : 0x1b3f9b, kind);
    (b as unknown as { audio: BikeEngine }).audio = new BikeEngine(kind);
    return b;
  });
  const mount = (b: Bike, animate: boolean) => {
    if (!player.rig) return;
    rider ??= new Rider({ player: player.mesh, charModel: player.rig.model, loco: player.rig.loco, scene, camera, phys: phys.world });
    (rider as unknown as { mountSide: number }).mountSide = mountSide;
    riding = b; player.ride(); rider.resetCam(); (b as unknown as { audio?: BikeEngine }).audio?.setRunning(true);
    rider.mountBike(b, animate);
  };
  // R / 1 / 2: straight onto that bike at the start, no get-off animation in between
  const drop = () => { if (riding) (riding as unknown as { audio?: BikeEngine }).audio?.setRunning(false); riding = null; offBike = null; bikeWalk = null; rider?.dismount(); if (player.downed) player.spawnAt(player.position(), 0); };
  const putBack = (b: Bike) => { drop(); b.place(new THREE.Vector3(b.kind === 'dirt' ? -2.5 : 2.5, 0, -4), 0); mount(b, false); };
  footCam.behind(0, player.camTarget());

  // ---- panel: jump tuning + last jump ----
  const sliders: [string, keyof typeof Bike & string, number, number, number][] = [
    ['Gravidade (×9.81)', 'G', 0.8, 2.2, 0.05], ['Força do salto', 'launch', 0.5, 1.6, 0.05], ['Rodar no ar', 'airTurn', 0.3, 3, 0.1], ['Tolerância aterragem (°)', 'landTol', 10, 70, 1],
  ];
  const panel = $('panel');
  for (const [label, key, min, max, step] of sliders) {
    const isG = key === 'G', isTol = key === 'landTol';
    const cur = isG ? Bike.G / 9.81 : isTol ? Bike.landTol * 57.3 : (Bike as unknown as Record<string, number>)[key];
    const row = document.createElement('label');
    row.innerHTML = `<span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${cur}"><b>${(+cur).toFixed(2)}</b>`;
    const inp = row.querySelector('input')!, out = row.querySelector('b')!;
    inp.addEventListener('input', () => {
      const v = +inp.value; out.textContent = v.toFixed(2);
      if (isG) Bike.G = 9.81 * v; else if (isTol) Bike.landTol = v / 57.3; else (Bike as unknown as Record<string, number>)[key] = v;
    });
    inp.addEventListener('keydown', (e) => e.preventDefault());   // arrows / WASD stay with the game
    panel.appendChild(row);
  }
  {   // the time of day
    const row = document.createElement('label');
    row.innerHTML = `<span>Hora (T)</span><input id="hourIn" type="range" min="0" max="24" step="0.25" value="${hour}"><b id="hourVal"></b>`;
    const inp = row.querySelector('input')!;
    inp.addEventListener('input', () => setHour(+inp.value));
    inp.addEventListener('keydown', (e) => e.preventDefault());
    panel.appendChild(row);
    setHour(hour);
  }
  const jumpEl = $('jump');
  let jump: { t: number; x: number; z: number; y0: number; top: number } | null = null;

  // ---- even frames on high-refresh screens + the frame-time meter (core/pacer.ts) ----
  const pacer = new Pacer(), meter = new PerfMeter();
  const camBlend = new CamBlend(), crashCam = new CrashCam();
  const cockpit = new Cockpit(car, camera, player, scene);

  // ---- loop ----
  let last = 0;
  const frame = (now: number) => {
    if (!pacer.tick(now)) { requestAnimationFrame(frame); return; }
    const t0 = performance.now();
    // the frame's own time stamp (the display refresh it is for): even steps, unlike performance.now() mid-callback
    const rawMs = last ? now - last : 16.7; let dt = Math.min(0.05, Math.max(0, rawMs) / 1000); last = now;
    // a blow landing: the world nearly stops for a beat (hit-stop); the last man out: slow motion
    if (hitStop > 0) { hitStop -= dt; dt *= 0.08; }
    else if (slowMo > 0) { slowMo -= dt; dt *= 0.28; }
    if (takenT > 0) takenT -= dt;
    meter.update(rawMs, pacer);
    if (input.pressed('KeyF')) {
      if (player.inCarSeq) { /* getting in / out already: F waits till it's done */ }
      else if (inCar) {
        // (the get-in / get-out animation is scrapped for now, Diogo 7 Dec: straight out beside the driver's door)
        inCar = false;
        player.spawnAt(car.root.localToWorld(new THREE.Vector3(1.7, 0, 0.1)), car.heading); player.sync(1);
        footCam.behind(car.heading, player.camTarget());
      }
      else if (onBoat) { onBoat = false; player.spawnAt(new THREE.Vector3(38, 0, -55), Math.PI / 2); player.sync(1); }
      else if (player.active && player.position().distanceTo(car.position) < 4.5) { drop(); onBoat = false; inCar = true; player.seatIn(car.root); }
      else if (player.active && player.position().distanceTo(boat.pos) < 4.5) { onBoat = true; player.ride(); }
      else if (riding) { if (Math.abs(riding.speed()) < 3) leave(riding, false); }
      else if (!bikeWalk && !offBike && !player.downed) {
        const pp = player.position(); const near = [...bikes].sort((a, c) => a.pos.distanceTo(pp) - c.pos.distanceTo(pp))[0];
        if (near && near.pos.distanceTo(pp) < 3.5) { bikeSpot(near); mount(near, false); }
      }
    }
    // T: day -> golden hour -> dusk -> night -> day; H: headlights on / off (they stop following the night)
    if (input.pressed('KeyT')) { const steps = [13, 18.75, 20.25, 23]; const k = steps.findIndex((x) => x > hour + 0.01); setHour(steps[k < 0 ? 0 : k]); }
    if (input.pressed('KeyH')) { headAuto = false; car.headOn = !car.headOn; say(car.headOn ? 'Luzes ligadas' : 'Luzes desligadas'); }
    if (input.pressed('Digit4') && !player.downed) { drop(); inCar = false; onBoat = true; player.ride(); }
    if (input.pressed('Digit5') && !player.downed) { drop(); onBoat = false; inCar = true; player.seatIn(car.root); }
    // R / 1 / 2: back on a bike at the start; not while he's still down after a crash (as in the game: he gets up first)
    const armed = player.active && player.weapon !== 'fists';
    const back = (input.pressed('KeyR') && !armed) ? riding ?? bikes[0] : input.pressed('Digit1') ? bikes[0] : input.pressed('Digit2') ? bikes[1] : null;
    if (back) { if (player.downed) say('Espera que ele se levante'); else putBack(back); }
    if (player.active && (input.pressed('Tab') || input.pressed('Digit3') || input.pressed('KeyG'))) {
      player.setWeapon(player.weapon === 'pistol' ? 'fists' : 'pistol');
      say(player.weapon === 'pistol' ? 'Pistola (RMB mirar · LMB disparar · R recarregar · X silenciador)' : 'Mãos livres');
    }
    if (armed && input.pressed('KeyX')) player.toggleSuppressor();
    footCam.aiming = armed && input.aiming && !player.busy;
    if (armed) {
      const cd = camera.getWorldDirection(new THREE.Vector3());
      player.aim(input.aiming, cd, camera.position.clone().addScaledVector(cd, 300));
      if (input.fireHeld) player.takeShot();
    } else if (player.active) player.aim(false, new THREE.Vector3(0, 0, 1), new THREE.Vector3());
    // ---- fists (the fight area): strike / counter / finisher / dodge, evade ----
    fightSpace = false;
    if (player.active && !armed) {
      if (input.mouseDown) player.punch();
      if (input.aiming && !aimPrev) player.counter();
      if (input.pressed('KeyQ')) player.finisher();
      // Space within reach of a fight: a dodge (away from the nearest man), twice quickly: the evade roll; no jump
      const near = arena.target(player.position(), player.heading, 4);
      if (near || player.inCombo || player.inDodge) {
        if (input.pressed('Space')) {
          if (now - lastSpace < 350) player.evade(near);
          else player.dodge(near, (input.held('KeyD') ? 1 : 0) - (input.held('KeyA') ? 1 : 0));
          lastSpace = now;
        }
        fightSpace = input.held('Space');
      }
    }
    aimPrev = input.aiming;
    if (input.pressed('KeyJ')) { arena.attacks = !arena.attacks; say(arena.attacks ? 'Luta: eles atacam (contra-ataque com o botão direito)' : 'Luta: sacos de pancada'); }
    if (input.pressed('KeyK')) { arena.resetAll(); say('Luta: de volta aos lugares'); }
    const busy = !!rider?.busy;
    const bikeIn = riding && !busy ? {
      thr: input.held('KeyW', 'ArrowUp'), brk: input.held('KeyS', 'ArrowDown'), st: input.steer(),
      back: input.held('ShiftLeft', 'ShiftRight') && !input.held('KeyS', 'ArrowDown'), frontLean: input.held('ShiftLeft', 'ShiftRight') && input.held('KeyS', 'ArrowDown'), hand: input.held('Space'),
    } : {};
    const walk = player.active ? { forward: (input.held('KeyW') ? 1 : 0) - (input.held('KeyS') ? 1 : 0), right: (input.held('KeyD') ? 1 : 0) - (input.held('KeyA') ? 1 : 0), sprint: input.held('ShiftLeft'), jump: input.held('Space') && !fightSpace, walk: false, camYaw: footCam.lookYaw } : null;
    if (bikeWalk) {   // walking up to the bike: S / A / D or a knock-down cancels; there (or stuck) -> get on
      const bw = bikeWalk, me = player.position(), d = new THREE.Vector3(bw.spot.x - me.x, 0, bw.spot.z - me.z), dist = d.length();
      bw.t += dt; if (dist < bw.best - 0.01) { bw.best = dist; bw.stall = 0; } else bw.stall += dt;
      if (!player.active || player.downed || riding || (walk && (walk.forward < 0 || walk.right !== 0))) bikeWalk = null;
      else if (dist < 0.22 || bw.stall > 0.35 || bw.t > 4) { bikeWalk = null; mount(bw.b, true); }
      else if (walk) { walk.forward = 1; walk.right = 0; walk.sprint = false; walk.jump = false; walk.walk = dist < 1.2; walk.camYaw = Math.atan2(d.x, d.z); }
    }
    const alpha = phys.step(dt, (h) => {
      arena.prePhysics(h);
      if (inCar) car.drive({ throttle: input.held('KeyW', 'ArrowUp') ? 1 : 0, brake: input.held('KeyS', 'ArrowDown') ? 1 : 0, steer: input.steer(), handbrake: input.held('Space') }, h);
      else car.drive({ throttle: 0, steer: 0, brake: 0, handbrake: true }, h);
      if (walk) player.step(walk as never, h);
      for (const b of bikes) {
        b.update(h, b === riding ? bikeIn : null);
        // Lightweight water drag when a bike enters the 80x80m basin (x: 40..120, z: -100..-20)
        if (b.pos.x >= 40 && b.pos.x <= 120 && b.pos.z >= -100 && b.pos.z <= -20 && b.pos.y < WATER_LEVEL) {
          (b as unknown as { vel: THREE.Vector2 }).vel.multiplyScalar(Math.exp(-3.5 * h));
        }
      }
    });
    waterMesh.position.y = WATER_LEVEL + Math.sin(now * 0.0018) * 0.03;
    player.sync(alpha);
    // W / S at the door: straight into the seat (GTA lets you cut it short); the get-in / get-out plays
    if (player.inCarSeq && !player.active && input.held('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown')) player.skipCarSeq();
    car.sync(alpha);
    player.tickSeated(dt);
    arena.update(dt, player.position());
    for (const b of bikes) { b.interp(alpha); const au = (b as unknown as { audio?: BikeEngine }).audio; au?.setSpeed?.(b.speed()); au?.setPose?.(b.root.position, camera); }
    if (input.pressed('KeyZ')) { if (riding) cockpit.bike = !cockpit.bike; else if (inCar) cockpit.toggle(); }
    boat.update(dt, onBoat ? { thr: input.held('KeyW', 'ArrowUp'), brk: input.held('KeyS', 'ArrowDown'), st: input.steer() } : null);
    if (inCar) {
      if (!cockpit.on) {
        chase.look(input.mouseDX, input.mouseDY); chase.zoomBy(input.wheel);
        if (input.pressed('KeyV')) chase.nextView();
        chase.update(car.root, car.speed, dt, input.held('KeyC'), input.held('KeyW', 'ArrowUp'));
      }
    } else if (onBoat) {
      boat.poseDriver(player.mesh);
      footCam.look(input.mouseDX, input.mouseDY, input.wheel);
      footCam.update(boat.pos.clone().setY(boat.pos.y + 1.2), dt);
    } else if (riding && rider) {
      if (rider.mounted !== riding) rider.mountBike(riding, false);
      riding.root.updateMatrixWorld(true); rider.animateRider(riding, dt, bikeIn);
      rider.look(input.mouseDX, input.mouseDY);
      rider.bikeCam(dt, riding, riding.speed(), input.held('KeyW'));
      if (cockpit.bike && !rider.busy) cockpit.helmet(dt, riding, { mouseDX: input.mouseDX, mouseDY: input.mouseDY });
    } else if (offBike && rider) {
      offBike.root.updateMatrixWorld(true); rider.animateRider(offBike, dt, {});
      footCam.look(input.mouseDX, input.mouseDY, 0); footCam.update(rider.mounted ? offBike.pos.clone().setY(offBike.pos.y + 1.45) : player.camTarget(), dt);
    } else {
      // (a fist fight: the fight framing, keeping the man swinging / being hit in view)
      const foe = !armed && player.active ? (arena.focus(player.position()) ?? player.fightFoe) : null;
      footCam.fight = !!foe; footCam.focus = foe;
      player.meleeAim = (near, h, from) => arena.aimPoint(near, h, from);
      player.meleeTrack = (near) => arena.track(near);
      footCam.look(input.mouseDX, input.mouseDY, input.wheel); footCam.update(player.camTarget(), dt);
      arena.hideNear(camera.position);
      if (armed) player.aimFrame({ dir: camera.getWorldDirection(new THREE.Vector3()), pos: camera.position });
    }
    cockpit.update(dt, { lookBack: input.held('KeyC'), mouseDX: input.mouseDX, mouseDY: input.mouseDY }, inCar);
    PLAYER_NEAR_CUT.value = cockpit.headOff ? 0.18 : 0;
    crashCam.update(camera, !riding && !inCar && player.downed ? player.camTarget().setY(player.camTarget().y - 0.55) : null, dt);
    skids.update(car, dt, camera);
    // sun + shadow box follow you
    const focus = inCar ? car.position : riding ? riding.root.position : player.mesh.position;
    sun.position.copy(focus).addScaledVector(sunDir, 70); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
    carAudio.setRunning(inCar);
    if (inCar) {
      if (car.gear !== carGear) { carAudio.shift(car.gear - carGear); carGear = car.gear; }
      carAudio.update(car.rpm, input.held('KeyW', 'ArrowUp') || car.burnHeat > 0 ? 1 : 0, car.gear, false);
      carAudio.setSpeed(car.speed); carAudio.setPose(car.root.position, camera, cockpit.on);
    }
    // the burnout: rubber and smoke off both rear tyres (the bikes' sim/skids.ts burn)
    for (const i of [2, 3]) {
      if (car.burnHeat > 0.02) { const c = car.tyreContact(i), f = new THREE.Vector3(0, 0, -1).applyQuaternion(car.root.quaternion); skids.burn(burnKeys[i - 2], c.x, c.y, c.z, car.burnHeat * 2, dt, { x: f.x, y: f.z }); }
      else skids.burnEnd(burnKeys[i - 2]);
    }
    // HUD: speed, gear + revs, last jump, keypress monitor
    for (const el of document.querySelectorAll<HTMLElement>('#keys .k')) el.classList.toggle('on', input.held(el.dataset.k!));
    const B = riding as unknown as { gear?: number; rpm?: number; P?: { red: number }; air?: boolean; downed?: boolean } | null;
    $('speed').textContent = inCar
      ? `${Math.round(Math.abs(car.speed) * 3.6)} km/h · ${car.speed < -0.3 ? 'R' : car.gear}ª · ${Math.round(car.rpm)} rpm`
      : riding
        ? `${Math.round((B?.air ? Math.hypot((riding as unknown as { vel: THREE.Vector2 }).vel.x, (riding as unknown as { vel: THREE.Vector2 }).vel.y) : Math.abs(riding.speed())) * 3.6)} km/h · ${riding.speed() < -0.3 && !(riding as unknown as { _bumpT?: number })._bumpT ? 'R' : B?.gear ?? 1}ª · ${Math.round(B?.rpm ?? 0)} rpm`
        : 'a pé · F perto de um veículo';
    if (riding && B) {
      const p = riding.root.position;
      if (B.air && !jump) jump = { t: now, x: p.x, z: p.z, y0: p.y, top: p.y };
      if (B.air && jump) jump.top = Math.max(jump.top, p.y);
      if (!B.air && jump) {
        const air = (now - jump.t) / 1000;
        if (air > 0.25) jumpEl.textContent = `Último salto: ${air.toFixed(2)} s no ar · ${(jump.top - jump.y0).toFixed(1)} m de altura · ${Math.hypot(p.x - jump.x, p.z - jump.z).toFixed(1)} m${B.downed ? ' · caíste' : ''}`;
        jump = null;
      }
    }
    if (!cockpit.on) camBlend.update(camera, inCar ? 'car' : riding ? 'bike' : offBike ? 'off' : player.downed ? 'down' : 'foot', dt);   // glide, don't cut, when the camera changes hands (core/camBlend.ts)
    (window as unknown as { __frameHook?: (dt: number) => void }).__frameHook?.(dt);   // QA tools: animation previews
    (window as unknown as { __camHook?: (c: THREE.Camera) => void }).__camHook?.(camera);   // QA tools (tools/climb-qa.mjs) aim the camera
    cockpit.prerender(renderer);
    renderer.render(scene, camera);
    input.endFrame();
    pacer.done(performance.now() - t0);
    requestAnimationFrame(frame);
  };
  mount(bikes[0], false);
  // warm-up behind the loading screen (as the game does): every material's shader compiled and a few frames drawn
  // with the shadows on before you can ride (the meter showed a 259 ms freeze in the first seconds without it)
  // the cockpit and the player's late clips (climbs, crouch, pistol aim) load here too: on timers a few seconds into
  // play they froze the first seconds (Diogo, 7 Dec)
  await Promise.all([cockpit.preload((root) => renderer.compileAsync(root, camera)), ...player.lateWork]);
  {
    const hidden: THREE.Object3D[] = []; scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    await renderer.compileAsync(scene, camera);
    for (let i = 0; i < 4; i++) { renderer.render(scene, camera); await new Promise((r) => requestAnimationFrame(r)); }
    for (const o of hidden) o.visible = false;
  }
  $('loading').remove();
  (window as unknown as { __test: unknown }).__test = { bikes, car, skids, arena, get inCar() { return inCar; }, player, phys, get riding() { return riding; }, get rider() { return rider; }, drop, get walking() { return !!bikeWalk; }, get offBike() { return !!offBike; }, Bike, putBack, mount, leave, camera, scene, footCam, V3: THREE.Vector3, THREE, GLTFLoader, FBXLoader, BVHLoader, SkeletonUtils, retargetClips };
  requestAnimationFrame(frame);
}
boot().catch((e) => { console.error(e); $('loading').textContent = 'Erro: ' + (e instanceof Error ? e.message : String(e)); });
