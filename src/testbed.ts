// Bike test ground (test.html): nothing but the character, the two bikes and a jump park on a flat grid, so physics
// and gravity can be judged in seconds (Diogo 4 Dec: "a test server with nothing on it, just the two bikes and the
// character; once I'm happy we can publish"). Everything here is the game's own code (Bike, Rider, Player, the
// engine sound, skids): what feels right here is what the game gets. The panel tunes the jump settings live.
// asset paths ('/assets/...') fixed for the Pages sub-path (/vilagta/) + download retries: must be first, as in main.ts
// (without it the live test page loaded no character and the stand-in bikes)
import './core/base';
import * as THREE from 'three';
import { Physics } from './sim/physics';
import { Player, FootCam } from './sim/player';
import { Bike } from './vrsa/bike.js';
import { Rider } from './vrsa/rider.js';
import { Input } from './core/input';
import { Skids } from './sim/skids';
import { BikeEngine } from './audio/bikeEngine';
import { addRamp, rampMaterials, RAMP_SIZE } from './world/ramps';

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
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x6b6150, 1.4));
  const sun = new THREE.DirectionalLight(0xfff2dd, 3.2); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 }); sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  const phys = await Physics.create();
  // the ground: 2 x 2 km flat, a 1 m / 10 m grid so speed and height read at a glance
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshStandardMaterial({ map: gridTexture(), roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  phys.world.createCollider(phys.R.ColliderDesc.cuboid(1000, 0.5, 1000).setTranslation(0, -0.5, 0).setFriction(1));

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

  // ---- character, bikes ----
  const player = new Player(phys, new THREE.Vector3(2.2, 0, 0)); scene.add(player.mesh);
  const footCam = new FootCam(camera, phys);
  const input = new Input(canvas);
  const skids = new Skids(); scene.add(skids.group);
  const noCar = { ctrl: { wheelIsInContact: () => false, wheelSideImpulse: () => 0, wheelForwardImpulse: () => 0, wheelContactPoint: () => null }, speed: 0, brakeLights: false, position: new THREE.Vector3(), smokeLevel: 0, bonnetPoint: (v: THREE.Vector3) => v };
  let riding: Bike | null = null, rider: Rider | null = null;
  const say = (m: string) => { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout((say as unknown as { t: number }).t); (say as unknown as { t: number }).t = window.setTimeout(() => el.classList.remove('on'), 2500); };
  const leave = (b: Bike, thrown: boolean) => {
    if (riding !== b) return;
    riding = null; (b as unknown as { audio?: BikeEngine }).audio?.setRunning(false);
    rider?.dismount();
    const p = b.pos.add(new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h)).multiplyScalar(thrown ? -2.5 : -1.1)); p.y = 0;
    player.spawnAt(p, b.h); footCam.behind(b.h, player.camTarget());
  };
  const game = { phys: phys.world, scene, toast: say, onBikeCrash: (b: Bike) => leave(b, true), skids };
  await Promise.all([Bike.preload(), player.ready]);
  const bikes: Bike[] = (['sport', 'dirt'] as const).map((kind, k) => {
    const b = new Bike(game, new THREE.Vector3(k ? -2.5 : 2.5, 0.3, -4), 0, kind === 'sport' ? 0x9b1b1b : 0x1b3f9b, kind);
    (b as unknown as { audio: BikeEngine }).audio = new BikeEngine(kind);
    return b;
  });
  const mount = (b: Bike, animate: boolean) => {
    if (!player.rig) return;
    rider ??= new Rider({ player: player.mesh, charModel: player.rig.model, loco: player.rig.loco, scene, camera, phys: phys.world });
    riding = b; player.ride(); rider.resetCam(); (b as unknown as { audio?: BikeEngine }).audio?.setRunning(true);
    rider.mountBike(b, animate);
  };
  const putBack = (b: Bike) => { if (riding && riding !== b) leave(riding, false); b.place(new THREE.Vector3(b.kind === 'dirt' ? -2.5 : 2.5, 0, -4), 0); mount(b, false); };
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
  const jumpEl = $('jump');
  let jump: { t: number; x: number; z: number; y0: number; top: number } | null = null;

  // ---- performance meter: fps, the worst frame of the last 2 s, a live frame-time graph (16.7 ms line) ----
  const meter = $('meter') as HTMLCanvasElement, mg = meter.getContext('2d')!, mText = $('meter-t');
  const ft: number[] = []; let mAcc = 0, mFrames = 0;
  const drawMeter = (dtMs: number) => {
    ft.push(dtMs); if (ft.length > 240) ft.shift();
    mAcc += dtMs; mFrames++;
    if (mAcc > 500) { const recent = ft.slice(-120); mText.textContent = `${Math.round(1000 * mFrames / mAcc)} fps · pior ${Math.max(...recent).toFixed(0)} ms`; mAcc = 0; mFrames = 0; }
    mg.clearRect(0, 0, meter.width, meter.height);
    mg.fillStyle = 'rgba(255,255,255,0.25)'; const y16 = meter.height - 16.7 * 1.6; mg.fillRect(0, y16, meter.width, 1);
    ft.forEach((v, i) => { mg.fillStyle = v > 33 ? '#ff5a4a' : v > 20 ? '#ffc24a' : '#e6e6e6'; const h = Math.min(meter.height, v * 1.6); mg.fillRect(i, meter.height - h, 1, h); });
  };

  // ---- loop ----
  let last = performance.now();
  const frame = () => {
    const now = performance.now(), rawMs = now - last, dt = Math.min(0.05, rawMs / 1000); last = now;
    drawMeter(rawMs);
    if (input.pressed('KeyF')) {
      if (riding) { if (Math.abs(riding.speed()) < 3) leave(riding, false); }
      else { const pp = player.position(); const near = bikes.filter((b) => !(b as unknown as { downed?: boolean }).downed || true).sort((a, c) => a.pos.distanceTo(pp) - c.pos.distanceTo(pp))[0]; if (near && near.pos.distanceTo(pp) < 3.5) mount(near, true); }
    }
    if (input.pressed('KeyR')) putBack(riding ?? bikes[0]);
    if (input.pressed('Digit1')) putBack(bikes[0]);
    if (input.pressed('Digit2')) putBack(bikes[1]);
    const busy = !!rider?.busy;
    const bikeIn = riding && !busy ? {
      thr: input.held('KeyW', 'ArrowUp'), brk: input.held('KeyS', 'ArrowDown'), st: input.axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']),
      back: input.held('ShiftLeft', 'ShiftRight') && !input.held('KeyS', 'ArrowDown'), frontLean: input.held('ShiftLeft', 'ShiftRight') && input.held('KeyS', 'ArrowDown'), hand: input.held('Space'),
    } : {};
    const walk = player.active ? { forward: (input.held('KeyW') ? 1 : 0) - (input.held('KeyS') ? 1 : 0), right: (input.held('KeyD') ? 1 : 0) - (input.held('KeyA') ? 1 : 0), sprint: input.held('ShiftLeft'), jump: input.held('Space'), walk: false, camYaw: footCam.lookYaw } : null;
    const alpha = phys.step(dt, (h) => {
      if (walk) player.step(walk as never, h);
      for (const b of bikes) b.update(h, b === riding ? bikeIn : null);
    });
    player.sync(alpha);
    for (const b of bikes) { b.interp(alpha); const au = (b as unknown as { audio?: BikeEngine }).audio; au?.setSpeed?.(b.speed()); au?.setPose?.(b.root.position, camera); }
    if (riding && rider) {
      if (rider.mounted !== riding) rider.mountBike(riding);
      riding.root.updateMatrixWorld(true); rider.animateRider(riding, dt, bikeIn);
      rider.look(input.mouseDX, input.mouseDY);
      rider.bikeCam(dt, riding, riding.speed(), input.held('KeyW'));
    } else { footCam.look(input.mouseDX, input.mouseDY, input.wheel); footCam.update(player.camTarget(), dt); }
    skids.update(noCar as never, dt, camera);
    // sun + shadow box follow you
    const focus = riding ? riding.root.position : player.mesh.position;
    sun.position.set(focus.x + 30, focus.y + 60, focus.z + 20); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
    // HUD: speed, gear + revs, last jump
    const B = riding as unknown as { gear?: number; rpm?: number; P?: { red: number }; air?: boolean; downed?: boolean } | null;
    $('speed').textContent = riding ? `${Math.round(Math.abs(riding.speed()) * 3.6)} km/h · ${riding.speed() < -0.3 ? 'R' : B?.gear ?? 1}ª · ${Math.round(B?.rpm ?? 0)} rpm` : 'a pé · F perto de uma mota';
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
    renderer.render(scene, camera);
    input.endFrame();
    requestAnimationFrame(frame);
  };
  mount(bikes[0], false);
  // warm-up behind the loading screen (as the game does): every material's shader compiled and a few frames drawn
  // with the shadows on before you can ride (the meter showed a 259 ms freeze in the first seconds without it)
  {
    const hidden: THREE.Object3D[] = []; scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    await renderer.compileAsync(scene, camera);
    for (let i = 0; i < 4; i++) { renderer.render(scene, camera); await new Promise((r) => requestAnimationFrame(r)); }
    for (const o of hidden) o.visible = false;
  }
  $('loading').remove();
  (window as unknown as { __test: unknown }).__test = { bikes, player, phys, get riding() { return riding; }, Bike, putBack, camera, scene };
  requestAnimationFrame(frame);
}
boot().catch((e) => { console.error(e); $('loading').textContent = 'Erro: ' + (e instanceof Error ? e.message : String(e)); });
