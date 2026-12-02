import './core/base';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadWorld, type World } from './world/data';
import { paintSurface, Terrain, groundMaterial, nearGroundMaterial, WATER_LEVEL } from './world/ground';
import { buildRoads } from './world/roads';
import { buildBuildings } from './world/buildings';
import { buildWater, waterUniforms } from './world/water';
import { SkySystem } from './world/sky';
import { Physics } from './sim/physics';
import { Car } from './sim/vehicle';
import { ChaseCam } from './sim/camera';
import { Player } from './sim/player';
import { Traffic } from './sim/traffic';
import { Peds } from './sim/peds';
import { GameLoop } from './game/loop';
import { Input } from './core/input';
import { Radio } from './audio/radio';
import { Hud, setLoading, hideLoading } from './ui/hud';
import { TownMap, StreetIndex } from './ui/map';
import { Post } from './core/post';
import { Skids } from './sim/skids';
import { Rain } from './world/rain';
import { buildClutter } from './world/clutter';
import { Police } from './game/police';
import { buildTrees } from './world/trees';
import { buildLamps } from './world/lamps';
import { buildLandmarks } from './world/landmarks';

const tick = () => new Promise((r) => requestAnimationFrame(() => r(null)));

async function boot() {
  const t0 = performance.now();
  setLoading(0.04, 'A acordar o motor de física');
  const physP = Physics.create();
  setLoading(0.1, 'A desenrolar o mapa da vila');
  const world = await loadWorld();
  const phys = await physP;

  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 9000);

  setLoading(0.22, 'A pintar as ruas');
  await tick();
  const near = { minx: world.play.minx - 200, minz: world.play.minz - 200, maxx: world.play.maxx + 200, maxz: world.play.maxz + 200 };
  const terrain = new Terrain(world, near, 4);
  const far = new Terrain(world, world.wide, 40);
  // Hide the far ground under the near ground (it only fills the horizon).
  for (let iz = 0; iz < far.nz; iz++) for (let ix = 0; ix < far.nx; ix++) {
    const x = far.box.minx + ix * far.step, z = far.box.minz + iz * far.step;
    if (x > near.minx + 40 && x < near.maxx - 40 && z > near.minz + 40 && z < near.maxz - 40) far.h[iz * far.nx + ix] -= 6;
  }
  // <ground> (owned by the ground/roads work: ground.ts, roads.ts, world/ground/*)
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const texFrom = (cv: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  };
  // Real terrain: DGT LiDAR 2024 bare-earth model, 2 m grid over the near box (praça = y 0).
  try {
    const [meta, bin] = await Promise.all([
      fetch('/world/dtm.json').then((r) => r.json()),
      fetch('/world/dtm.bin').then((r) => r.arrayBuffer()),
    ]);
    terrain.applyDtm(new Float32Array(bin), meta);
  } catch (e) { console.warn('[ground] no DTM, flat terrain', e); }
  far.follow(terrain, { minx: near.minx + 40, minz: near.minz + 40, maxx: near.maxx - 40, maxz: near.maxz - 40 });
  const nearMat = await nearGroundMaterial(world, near, maxAniso);
  const nearMesh = terrain.meshTiles(nearMat, 100);
  const farMesh = far.mesh(groundMaterial(texFrom(paintSurface(world, world.wide, 6, true))));
  farMesh.receiveShadow = false;
  scene.add(farMesh, nearMesh);
  const { groundExtras } = await import('./world/ground/extras');
  scene.add(...groundExtras(world, terrain, nearMat));
  // </ground>

  setLoading(0.42, 'A levantar os prédios');
  await tick();
  scene.add(buildRoads(world, terrain));
  const built = await buildBuildings(world, terrain);
  for (const m of built.meshes) scene.add(m);
  scene.add(buildWater(world));
  const clutter = await buildClutter(world, terrain);
  scene.add(clutter);
  const lamps = buildLamps(world, terrain);
  scene.add(lamps.group);
  const landmarks = buildLandmarks(world, terrain, phys);
  scene.add(landmarks.group);
  setLoading(0.55, 'A plantar as árvores');
  await tick();
  const trees = await buildTrees(world, terrain);
  scene.add(trees.group);

  setLoading(0.62, 'A pôr o sol sobre o Guadiana');
  await tick();
  const sky = new SkySystem(scene, renderer);
  await sky.apply(sky.index);
  const post = new Post(renderer, scene, camera);

  setLoading(0.72, 'A assentar as fundações');
  await tick();
  phys.addTerrain(terrain);
  phys.addStaticMesh(built.colliderVerts, built.colliderIdx);

  setLoading(0.82, 'A ligar o motor');
  const loader = new GLTFLoader();
  const [gltf, taxiG, suvG, hatchG, policeG] = await Promise.all([
    loader.loadAsync('/assets/cars/sedan.glb'),
    loader.loadAsync('/assets/cars/taxi.glb'),
    loader.loadAsync('/assets/cars/suv.glb'),
    loader.loadAsync('/assets/cars/hatchback-sports.glb'),
    loader.loadAsync('/assets/cars/police.glb'),
  ]);
  const spawn = findSpawn(world, terrain);
  const car = new Car(phys, gltf.scene, spawn.pos, spawn.heading, undefined, new THREE.Color('#c83228'));
  scene.add(car.root);
  const player = new Player(phys, spawn.pos);
  scene.add(player.mesh);
  // Start on foot next to the parked car (GTA-style: walk up and press F to get in).
  player.spawnAt(new THREE.Vector3(spawn.pos.x + 2.2, spawn.pos.y, spawn.pos.z), spawn.heading);
  const traffic = new Traffic(world, terrain, phys, [gltf.scene, taxiG.scene, suvG.scene, hatchG.scene], 30);
  scene.add(traffic.group);
  const peds = new Peds(world, terrain, 60);
  scene.add(peds.group);
  post.skipInAO.push(peds.group, traffic.group);
  // Reflective surfaces: the river/marina always, wet roads matter most in rain.
  scene.traverse((o) => { if (o.name === 'water' || o.name === 'roads') post.ssr.selects!.push(o as THREE.Mesh); });
  const game = new GameLoop(phys, terrain, policeG.scene);
  scene.add(game.group);
  const rain = new Rain();
  scene.add(rain.mesh);
  const police = new Police(world, terrain, phys, gltf.scene);
  scene.add(police.group);
  const starsEl = document.createElement('div');
  starsEl.id = 'stars';
  starsEl.style.cssText = 'position:fixed;right:34px;top:92px;z-index:10;font:700 30px Bahnschrift,sans-serif;letter-spacing:4px;color:#f4f2ec;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none';
  document.body.appendChild(starsEl);
  peds.onHit = () => police.crime(1);
  police.onBusted = () => { hud.say('Detido pela polícia'); car.teleport(spawn.pos, spawn.heading); player.seatIn(car.root); };
  // One wanted system: the mission loop's stars feed the physics police, and its own police are off.
  (game as unknown as { policeTpl: unknown }).policeTpl = null;
  game.addWanted = (level: number) => { if (level > police.wanted) police.crime(level - police.wanted); };
  police.onChange = (n) => { starsEl.textContent = n ? '★'.repeat(n) + '☆'.repeat(5 - n) : ''; if (n) hud.say('Procurado pela polícia'); };
  const muzzle = new THREE.PointLight(0xffc070, 30, 6);
  muzzle.visible = false;
  scene.add(muzzle);
  const skids = new Skids();
  car.onCrash = (at, k) => { if (k > 7) skids.shatter(at, k); if (k > 9) skids.breakParts(at, k, new THREE.Color('#c83228')); };
  scene.add(skids.group);
  const cam = new ChaseCam(camera, phys);

  const input = new Input(canvas);
  const map = new TownMap(world, 1);
  const streets = new StreetIndex(world);
  const hud = new Hud(map);
  game.onToast = (msg) => hud.say(msg);
  const radio = new Radio();
  radio.onChange = (s) => hud.showStation(s);

  setLoading(0.95, 'A compilar sombras');
  car.sync(1);
  cam.update(car.root, 0, 1, false);
  // Stream-in: compile only the core world before revealing the game; extras compile in the background.
  const extras = [trees.group, peds.group, traffic.group, lamps.group, landmarks.group, clutter];
  extras.forEach((g) => (g.visible = false));
  await renderer.compileAsync(scene, camera);
  post.render(0);
  // Warm-up: keep the loading wall up and render frames (sun moving, so shadow/post variants all
  // compile) until three frames in a row are fast; otherwise the game froze for seconds after load.
  setLoading(0.98, 'A aquecer o motor gráfico');
  {
    let fast = 0;
    const t0w = performance.now();
    while (fast < 3 && performance.now() - t0w < 25000) {
      const a = performance.now();
      cam.update(car.root, 0, 0.016, false);
      post.render(0.016);
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      fast = performance.now() - a < 80 ? fast + 1 : 0;
    }
  }
  setLoading(1, 'Pronto');
  hideLoading();
  void (async () => {
    for (const g of extras) {
      // Detach while compiling so the frame loop never draws (and stalls on) an uncompiled group.
      const parent = g.parent;
      parent?.remove(g);
      g.visible = true;
      try { await renderer.compileAsync(g, camera, scene); } catch { /* compiled on first draw instead */ }
      parent?.add(g);
      await new Promise((r) => setTimeout(r, 50));
    }
  })();
  canvas.focus();
  const loadSeconds = (performance.now() - t0) / 1000;
  setTimeout(() => document.getElementById('help')?.classList.add('off'), 12000);

  // Debug/test hooks: a fixed camera and teleporting (used by tools/shot.mjs).
  const debug: { cam: { pos: number[]; look: number[]; fov?: number } | null } = { cam: null };

  // ---------- loop ----------
  let last = performance.now();
  let wheelDX = 0, wheelDY = 0;
  let lastSafe = { pos: spawn.pos.clone(), heading: spawn.heading };
  let safeTimer = 0, sinkTimer = 0;
  let radioStarted = false;
  let ssrCheck = 0;
  const fps = { frames: 0, acc: 0, value: 0 };

  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    fps.frames++; fps.acc += dt;
    if (fps.acc >= 1) { fps.value = fps.frames / fps.acc; fps.frames = 0; fps.acc = 0; }

    if (input.pressed('KeyM') || input.pressed('Escape')) hud.togglePause(car.position.x, car.position.z);
    if (hud.paused) { input.endFrame(); requestAnimationFrame(frame); return; }

    // Radio wheel (hold Q).
    if (input.held('KeyQ')) {
      if (!hud.wheelOpen) { hud.openWheel(radio.index); wheelDX = wheelDY = 0; }
      wheelDX += input.mouseDX; wheelDY += input.mouseDY;
      const step = (input.pressed('KeyD') || input.pressed('ArrowRight') ? 1 : 0) - (input.pressed('KeyA') || input.pressed('ArrowLeft') ? 1 : 0) + Math.sign(input.wheel);
      hud.steerWheel(wheelDX, wheelDY, step);
    } else if (hud.wheelOpen) {
      const pick = hud.closeWheel();
      if (pick !== radio.index) radio.tune(pick);
      else hud.showStation(radio.station);
    }
    if (!radioStarted && (input.held('KeyW') || input.held('ArrowUp'))) { radioStarted = true; if (radio.index < 0) radio.tune(0); }

    if (input.pressed('KeyT')) { const p = sky.next(); hud.say(`${p.label} · ${String(Math.floor(sky.hours)).padStart(2, '0')}:${String(Math.floor((sky.hours % 1) * 60)).padStart(2, '0')}`); }
    if (input.pressed('KeyR')) hud.say(rain.toggle() ? 'Chuva' : 'Tempo seco');
    if (input.pressed('F9')) { post.aoEnabled = !post.aoEnabled; hud.say(post.aoEnabled ? 'AO ligado' : 'AO desligado'); }
    if (input.pressed('KeyV')) cam.nextView();
    if (input.pressed('KeyB') && !player.active) car.rightUp();
    if (input.pressed('KeyN')) game.startNextMission();
    if (input.pressed('F8')) game.addWanted(Math.min(5, game.stars + 1));
    if (input.pressed('KeyF')) {
      if (!player.active) {
        const cp = car.position;
        player.spawnAt(new THREE.Vector3(cp.x + 1.8, cp.y, cp.z), car.heading);
      } else {
        const pp = player.position();
        if (pp.distanceTo(car.position) < 4.5) {
          player.seatIn(car.root);
        } else {
          // Steal nearest traffic car if close
          const near = traffic.cars.find((tc) => tc.pos.distanceTo(pp) < 4.5);
          if (near) {
            player.seatIn(car.root);
            car.teleport(near.pos.clone().setY(near.pos.y + 0.4), near.heading);
            game.addWanted(1);
          }
        }
      }
    }

    const drive = (hud.wheelOpen || player.active)
      ? { throttle: 0, brake: 0, steer: 0, handbrake: false, tuck: false }
      : {
          throttle: input.held('KeyW', 'ArrowUp') ? 1 : 0,
          brake: input.held('KeyS', 'ArrowDown') ? 1 : 0,
          steer: input.axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']),
          handbrake: input.held('Space'),
          tuck: input.held('ShiftLeft', 'ShiftRight'),
        };
    // Aim (right mouse) and shoot (left click while aiming); otherwise left click punches.
    {
      const f = new THREE.Vector3(); camera.getWorldDirection(f);
      player.aim(player.active && input.aiming, Math.atan2(f.x, f.z));
    }
    if (player.active && input.mouseDown && player.aimingNow) {
      const shot = player.shoot();
      if (shot) {
        muzzle.position.copy(shot.from); muzzle.visible = true; setTimeout(() => (muzzle.visible = false), 60);
        // Bullet: step along the line; first person within reach goes down; world colliders stop it.
        const hit = phys.world.castRay(new phys.R.Ray(shot.from, shot.dir), 80, true);
        const range = hit ? hit.timeOfImpact : 80;
        for (let d = 1; d < range; d += 0.7) {
          const at = shot.from.clone().addScaledVector(shot.dir, d);
          if (peds.strike(at, shot.dir.clone().multiplyScalar(4).setY(1.5), 0.6)) break;
        }
        police.crime(1);
      }
    } else if (player.active && input.mouseDown) {
      const at = player.punch();
      if (at) setTimeout(() => {
        const dir = new THREE.Vector3(at.x - player.position().x, 0, at.z - player.position().z).normalize().multiplyScalar(5);
        peds.strike(at, dir.setY(2));
      }, 180);
    }
    const walk = player.active && !hud.wheelOpen
      ? {
          forward: (input.held('KeyW', 'ArrowUp') ? 1 : 0) - (input.held('KeyS', 'ArrowDown') ? 1 : 0),
          right: (input.held('KeyD', 'ArrowRight') ? 1 : 0) - (input.held('KeyA', 'ArrowLeft') ? 1 : 0),
          sprint: input.held('ShiftLeft', 'ShiftRight'),
          jump: input.pressed('Space'),
          camYaw: Math.atan2(
            camera.position.x - player.mesh.position.x,
            camera.position.z - player.mesh.position.z,
          ) + Math.PI,
        }
      : null;
    const alpha = phys.step(dt, (h) => {
      car.drive(drive, h);
      police.drive(player.active ? player.position() : car.position, h);
      if (walk) player.step(walk, h);
    });
    car.sync(alpha);
    skids.update(car, dt, camera);
    player.tickSeated(dt);
    police.playerOnFoot = player.active;
    police.update(dt, player.active ? player.position() : car.position);
    rain.update(dt, camera.position);
    // Reflections only when they show: rain (wet roads) or water in front of the camera.
    if ((ssrCheck -= dt) <= 0) {
      ssrCheck = 0.5;
      const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
      let water = false;
      for (let d = 10; d <= 70 && !water; d += 10) for (const side of [-0.15, 0, 0.15]) {
        const x = camera.position.x + (f.x + f.z * side) * d, z = camera.position.z + (f.z - f.x * side) * d;
        if (terrain.isWater(x, z)) { water = true; break; }
      }
      post.ssr.enabled = water || rain.intensity > 0.3;
    }
    // Overcast while it rains: weaker sun, thicker haze.
    sky.tick(dt);
    sky.sun.intensity *= 1 - rain.intensity * 0.75;
    sky.setOvercast(rain.intensity);
    (scene.fog as THREE.FogExp2).density = sky.preset.fogDensity * (1 + rain.intensity * 5);

    const activePos = player.active ? player.position() : car.position;
    const activeHeading = player.active ? player.mesh.rotation.y : car.heading;
    const activeKmh = player.active ? 0 : Math.abs(car.speed) * 3.6;
    traffic.update(dt, activePos);
    { const lv = car.body.linvel(); peds.update(dt, activePos, Math.abs(car.speed), player.active ? undefined : car.position, new THREE.Vector3(lv.x, lv.y, lv.z)); }
    game.stars = police.wanted;
    game.update(dt, activePos, activeKmh, () => {
      car.teleport(spawn.pos, spawn.heading);
      player.seatIn(car.root);
      police.clear();
    });

    // Into the river: sink, then put the car back where it last was on a road.
    const p = car.position;
    if (terrain.isWater(p.x, p.z) && p.y < WATER_LEVEL + 0.4) {
      if ((sinkTimer += dt) > 1.6) { car.teleport(lastSafe.pos, lastSafe.heading); sinkTimer = 0; hud.say('Ao Guadiana. Carro de volta à estrada.'); }
    } else sinkTimer = 0;
    if ((safeTimer += dt) > 1.5) {
      safeTimer = 0;
      if (car.upright && Math.abs(car.speed) > 2 && !terrain.isWater(p.x, p.z) && streets.nearest(p.x, p.z, 4)) lastSafe = { pos: p.clone().setY(p.y + 0.5), heading: car.heading };
    }

    cam.look(input.mouseDX, input.mouseDY);
    if (debug.cam) { camera.position.fromArray(debug.cam.pos); camera.lookAt(new THREE.Vector3().fromArray(debug.cam.look)); camera.fov = debug.cam.fov ?? 60; camera.updateProjectionMatrix(); }
    else cam.update(player.active ? player.mesh : car.root, player.active ? 0 : car.speed, dt, input.held('KeyC'));
    sky.follow(activePos);
    waterUniforms.uTime.value = now / 1000;
    trees.update(now / 1000, camera);
    lamps.update(camera, sky.preset.night);
    landmarks.update(now / 1000);
    const street = streets.nearest(activePos.x, activePos.z);
    hud.update(dt, activePos.x, activePos.z, activeHeading, activeKmh, street?.name ?? null);

    post.render(dt);
    input.endFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight, false);
    post.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  });

  // Hook for automated tests (headless Playwright).
  (window as unknown as { __vila: unknown }).__vila = {
    debug, peds, player, traffic, rain, police, input,
    goto: (x: number, z: number, heading = 0) => car.teleport(new THREE.Vector3(x, terrain.heightAt(x, z) + 1, z), heading),
    view: (pos: number[], look: number[], fov?: number) => { debug.cam = { pos, look, fov }; },
    setSky: (i: number) => sky.apply(i),
    loadSeconds, fps, car, phys, sky, hud, radio, terrain, renderer, scene, camera, world, post, trees, lamps, landmarks,
    info: () => ({ fps: Math.round(fps.value), x: car.position.x, y: car.position.y, z: car.position.z, kmh: Math.abs(car.speed) * 3.6, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  };
}

/** Spawn on the riverfront avenue just east of the praça, pointing along the road. */
function findSpawn(world: World, terrain: Terrain): { pos: THREE.Vector3; heading: number } {
  const want = new THREE.Vector2(150, 30);
  let best = { d: Infinity, x: 0, z: 0, h: 0 };
  for (const r of world.roads) {
    if (!r.drivable || r.cls === 'service' || r.cls === 'track') continue;
    for (let i = 0; i < r.pts.length / 2 - 1; i++) {
      const x = (r.pts[i * 2] + r.pts[i * 2 + 2]) / 2, z = (r.pts[i * 2 + 1] + r.pts[i * 2 + 3]) / 2;
      const d = want.distanceTo(new THREE.Vector2(x, z));
      const len = Math.hypot(r.pts[i * 2 + 2] - r.pts[i * 2], r.pts[i * 2 + 3] - r.pts[i * 2 + 1]);
      if (d < best.d && len > 12) {
        let h = Math.atan2(r.pts[i * 2 + 2] - r.pts[i * 2], r.pts[i * 2 + 3] - r.pts[i * 2 + 1]);
        if (r.oneway === -1) h += Math.PI;
        best = { d, x, z, h };
      }
    }
  }
  return { pos: new THREE.Vector3(best.x, terrain.heightAt(best.x, best.z) + 1.0, best.z), heading: best.h };
}

boot().catch((e) => {
  console.error(e);
  const l = document.getElementById('load-label');
  if (l) l.textContent = `Não foi possível abrir o jogo: ${e instanceof Error ? e.message : String(e)}`;
});
