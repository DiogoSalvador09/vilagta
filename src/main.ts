import { assetsIdle, assetsPending } from './core/base';
import { texCacheStats } from './core/texCache';   // one image file = one GPU texture (before any loader runs)
import './core/noTransmission';   // loaded models' glass: plain see-through (no second scene render)
import './core/cpuCanvas';   // 2D canvases painted for textures stay in RAM, not graphics memory
import { installUploadMarks, packIndices, scheduleTrim, memoryTrim } from './core/memoryTrim';
import { compileGently, gentleSlots } from './core/gentleCompile';
import { LightPool } from './core/lightPool';
import * as THREE from 'three';
import { gltfLoader } from './core/gltf';
import { loadWorld } from './world/data';
import { updateDoors } from './world/doors';
import { DoorPrompt } from './ui/doorPrompt';
import { paintSurface, Terrain, groundMaterial, nearGroundMaterial, makeGroundMaterial, WATER_LEVEL } from './world/ground';
import { buildRoads, loadCrossings } from './world/roads';
import { buildBuildings } from './world/buildings';
import { buildWater, spreadWater, waterUniforms, limitReflection, updateWaterSun } from './world/water';
import { loadCoast, shapeCoast, seaPolygons, buildShore, buildJetties } from './world/sea';
import { SkySystem } from './world/sky';
import { Physics } from './sim/physics';
import { Car } from './sim/vehicle';
import { ChaseCam } from './sim/camera';
import { Cockpit } from './sim/cockpit';
import { findSpawn } from './world/spawn';
import { Player, FootCam, PLAYER_NEAR_CUT } from './sim/player';
import { Bike } from './vrsa/bike.js';
import { BikeSim } from './vrsa/bikeSim.js';
// The bikes are real rigid bodies (vrsa/bikeSim.js: physical crashes, bike-shaped hitbox, real suspension / tyres);
// ?bike=old brings back the tuned kinematic bike for comparison
// the arcade bike rides (Diogo 4 Dec: 'they were riding better before') with the rigid bike's wheelie feel ported in;
// ?bike=sim for the rigid-body bike
const BIKE_SIM = new URLSearchParams(location.search).get('bike') === 'sim';
/** Headlight beams in the rain (core/beams.ts): on (the user, 4 Dec: yes, as long as they never blind you; only your
 *  own car's lamps, and never from in front of them). ?feixes=0 turns them off. */
const BEAMS = new URLSearchParams(location.search).get('feixes') !== '0';
import { initSurface } from './sim/surface';
import { Rider } from './vrsa/rider.js';
import { Traffic } from './sim/traffic';
import { Peds } from './sim/peds';
import { loadCrowd, makeCrowdPerson } from './sim/crowd';
import { Sfx, WeaponFx, type HitInfo, type SoundId, type WeaponId } from './sim/weapons';
import { GameLoop } from './game/loop';
import { Input } from './core/input';
import { Radio } from './audio/radio';
import { Hud, setLoading, hideLoading } from './ui/hud';
import { revealAfter } from './ui/loading';
import { MoneyHud } from './ui/moneyHud';
import { StreetIndex } from './ui/map';
import { GtaMap } from './ui/gtamap';
import { Post } from './core/post';
import { Skids } from './sim/skids';
import { Spray } from './sim/spray';
import { Rain } from './world/rain';
import { Weather } from './world/weather';
import { FpGlass } from './core/windscreen';
import { Ambience } from './audio/ambience';
import { buildSkyLight, skyLightMaterials, skyLightUniforms, updateSkyLight } from './world/skyLight';
import { distanceCull, updateDistanceCull } from './world/instanceCull';
import { buildClutter } from './world/clutter';
import { Police } from './game/police';
import { Intro } from './game/intro';
import { buildTrees } from './world/trees';
import { treeUniforms } from './world/trees/materials';
import { buildTreePits } from './world/trees/pits';
import { carveGreen, type GreenMap } from './world/vegetation/green';
import { VegInteract, type Stamp } from './world/vegetation/interact';
import { buildGrass } from './world/vegetation/grass';
import { buildVerges } from './world/vegetation/verges';
import { buildShrubs } from './world/vegetation/shrubs';
import { loadPonta, fitFar, farCollider } from './world/ponta';
import { loadOesteWorld, loadOeste, fitFarOeste } from './world/oeste';
import { buildRoundaboutIslands, islandRings } from './world/roundaboutIslands';
import { buildEn122Bollards, en122FarSide } from './world/en122';
import { buildEn125Lane, lanePolys, offLane } from './world/en125Lane';
import { buildMataFence } from './world/mataFence';
import { trimExtraFootprints } from './world/footprintTrims';
import { fixRoadEnds } from './world/roadEnds';
import { buildCentreBollards } from './world/centreBollards';
import { buildEn125Walls } from './world/en125Walls';
import { InconsistencyShot } from './game/inconsistencyShot';
import { buildEn125Parking } from './world/en125Parking';
import { loadNorteWorld, loadNorte } from './world/norte';
import { buildLamps } from './world/lamps';
import { buildSigns } from './world/signs';
import { physWalls, snapWallLamps } from './world/wallSnap';
import { buildLandmarks } from './world/landmarks';
import { buildSuldrive } from './world/suldrive';
import { Dealership } from './game/dealership/dealership';
import { BurgerShop } from './game/burgerRanch/shop';
import { Needs } from './game/needs';
import { StatsHud } from './ui/statsHud';
import { Inventory, FOOD_SLOTS, type FoodSlot } from './game/inventory';
import { buildFood, buildBinoculars, renderThumbs } from './world/food/foodModels';
import { BURGER_SITE } from './world/landmarks/burgerRanch';
import { buildStadium, flattenStadium, stadiumHardSD, stadiumHardBounds } from './world/landmarks/stadium';
import { buildPonteGuadiana, type Ponte } from './world/landmarks/ponteGuadiana';
import { flattenNautico } from './world/landmarks/nautico';
import { buildRoundaboutMonuments } from './world/landmarks/statues';
import { buildSchoolFence } from './world/landmarks/fence';
import { buildComplexo, complexoHardSD, COMPLEXO_BOUNDS } from './world/landmarks/complexo';
import { buildEsplanadas } from './world/landmarks/esplanadas';
import { buildStreetLife, walkSurface } from './world/streetlife';
import { Breakables } from './world/breakables';
import { buildBeachRamps } from './world/ramps';
import { Balls } from './sim/balls';
import { onPitch } from './world/sport';
import { BikeEngine } from './audio/bikeEngine';
import { nightUniforms } from './world/lighting';
import { FPS_CAPS, bindAction, bindSetting, onSetting, setSetting, setting, holdGameAudio, releaseGameAudio, channelGain } from './game/settings';
import { findSpot, TeleportFlight, type TpMode } from './game/teleport';
import { Pacer, PerfMeter } from './core/pacer';
import { CamBlend, CrashCam } from './core/camBlend';
import { makeShadowCull, shadowCull } from './world/shadowCull';
import { splitInstancedMaterials, syncSplitMaterials, assignDepthMaterials } from './world/materialSplit';

const doorPrompt = new DoorPrompt();
const tick = () => new Promise((r) => requestAnimationFrame(() => r(null)));

async function boot() {
  const t0 = performance.now();
  const bootLog: string[] = [];
  (window as unknown as { __bootLog?: string[] }).__bootLog = bootLog;
  const bootMark = (l: string) => {
    const s = `${((performance.now() - t0) / 1000).toFixed(2)}s · ${l}`;
    bootLog.push(s);
    document.documentElement.dataset.boot = bootLog.join(' || ');
  };
  holdGameAudio();   // game sounds stay silent behind the loading screen; released on Enter
  setLoading(0.04, 'A acordar o motor de física');
  const physP = Physics.create();
  // Kick off independent large network fetches in parallel at t=0 (overlaps ~15+ MB I/O with WASM & terrain build).
  const norteWorldP = loadNorteWorld();
  const oesteWorldP = loadOesteWorld();   // the west strip to Monte Gordo's roundabouts (world/oeste.ts)
  const dtmP = Promise.all([
    fetch('/world/dtm.json').then((r) => r.json()),
    fetch('/world/dtm.bin').then((r) => r.arrayBuffer()),
  ]).catch((e) => { console.warn('[ground] no DTM, flat terrain', e); return null; });
  const coastP = loadCoast();
  const bootGltfLoader = gltfLoader();
  const carsP = Promise.all([
    bootGltfLoader.loadAsync('/assets/vehicles/car/e46.glb'),
    bootGltfLoader.loadAsync('/assets/cars/taxi.glb'),
    bootGltfLoader.loadAsync('/assets/cars/suv.glb'),
    bootGltfLoader.loadAsync('/assets/cars/hatchback-sports.glb'),
    bootGltfLoader.loadAsync('/assets/cars/police.glb'),
  ]);
  const bikesPreloadP = Bike.preload();
  setLoading(0.1, 'A desenrolar o mapa da vila');
  const world = await loadWorld(); bootMark('loadWorld');
  initSurface(world); bootMark('initSurface');
  const phys = await physP; bootMark('physP');

  const canvas = document.getElementById('game') as HTMLCanvasElement;
  // No multisampled canvas (perf 8 Dec): the town is drawn into the post chain's own buffers and smoothed there (TAA /
  // SMAA); the canvas only ever gets the finished full-screen picture, so its 4x multisample colour + depth buffers
  // (~70 MB at 1080p, resolved every frame) did nothing. (The black-frame fallback that draws straight to the canvas
  // would be unsmoothed: a fallback.)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  // First visit on an integrated or software GPU: start with a lighter profile so weak PCs stay smooth out of the box.
  try {
    if (!localStorage.getItem('vila.set')) {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '') : '';
      if (/Intel.*(HD|UHD|GMA)|SwiftShader|llvmpipe|Software|Microsoft Basic/i.test(gpu)) {
        setSetting('res', 80); setSetting('ao', 0); setSetting('aa', 1); setSetting('bloom', 0);
      }
    }
  } catch { /* ignore */ }
  installUploadMarks();   // core/memoryTrim.ts: know which buffers the GPU already has (static town RAM trim after the reveal)
  (window as unknown as { __vilaR: THREE.WebGLRenderer }).__vilaR = renderer;   // test hook: boot-lag probes diff programs before/after the reveal
  // ?res=150 / ?res=200: supersampling (render at 1.5x / 2x the screen's resolution each way and scale down), the
  // cleanest edges there are, for a strong GPU. Default unchanged.
  const resQ = Number(new URLSearchParams(location.search).get('res')) || 0;
  // (without ?res, the DEFINIÇÕES > Resolução option scales the usual ratio; changed in the game: applyGfx)
  renderer.setPixelRatio(resQ > 0 ? Math.min(devicePixelRatio * THREE.MathUtils.clamp(resQ, 50, 250) / 100, 3) : Math.min(devicePixelRatio, 1.5) * setting('res') / 100);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = !!setting('shadows');
  renderer.shadowMap.type = THREE.PCFShadowMap;   // r187 removed PCFSoft and swaps it at the first shadow render, invalidating every precompiled shader
  renderer.toneMapping = THREE.AgXToneMapping;   // VRSA look: AgX keeps bright skies and whitewash from clipping
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 9000);

  setLoading(0.22, 'A pintar as ruas');
  await tick();
  const near = { minx: world.play.minx - 200, minz: world.play.minz - 200, maxx: world.play.maxx + 200, maxz: world.play.maxz + 200 };
  const terrain = new Terrain(world, near, 4);
  // The north (world/norte.ts): Castro Marim, the A22 to the Ponte Internacional, Ayamonte. Its OSM world's water and
  // land areas join the town's for the far ring (and the river's surface) beyond the town's wide box.
  const norteWorld = await norteWorldP;
  const farWorld = norteWorld ? { ...world, areas: world.areas.concat(norteWorld.areas), roads: world.roads.concat(norteWorld.roads) } : world;
  const far = new Terrain(farWorld, world.wide, 40);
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
  const dtmRes = await dtmP;
  if (dtmRes) {
    const [meta, bin] = dtmRes;
    terrain.applyDtm(new Float32Array(bin), meta);
    flattenStadium(terrain);
    flattenNautico(terrain);
  }
  far.follow(terrain, { minx: near.minx + 40, minz: near.minz + 40, maxx: near.maxx - 40, maxz: near.maxz - 40 });
  const nearMat = await nearGroundMaterial(world, near, maxAniso); bootMark('nearMat');
  const nearMesh = terrain.meshTiles(nearMat, 100);
  // From far off (the main loop: 750 m outside its box) the town's ground is one coarse mesh instead (ground.ts):
  // from Castro Marim, looking back at the town took the user from 130 fps to 30 (5 Dec), and its 2 m ground was
  // 238 draws and 4.6 M triangles of that. (__vila.farTown.on = false keeps the full ground, for perf probes.)
  const nearFar = terrain.meshCoarse(nearMat, 4);
  nearFar.visible = false;
  let nearCoarse = false;
  const farTown = { on: true };
  // (before the far ring's mesh: it puts the far ring on the north's real heights; and the near terrain's fallback)
  const norte = norteWorld ? await loadNorte(norteWorld, farWorld, terrain, far, maxAniso) : null; bootMark('loadNorte');
  if (norte) scene.add(norte.group);
  // the west strip to Monte Gordo's roundabouts (world/oeste.ts): its ground chains onto the near terrain's fallback
  // in front of the north's, so the roads and buildings below stand on it
  const oesteWorld = await oesteWorldP;
  const oeste = oesteWorld ? await loadOeste(oesteWorld, world, terrain, maxAniso) : null; bootMark('loadOeste');
  if (oeste) scene.add(oeste.group);
  const farMesh = far.mesh(groundMaterial(texFrom(paintSurface(farWorld, world.wide, 6, true))));
  farMesh.receiveShadow = false;
  if (norte) norte.trimFar(farMesh, far);
  scene.add(farMesh, nearMesh, nearFar);
  const { groundExtras } = await import('./world/ground/extras');
  const extras = groundExtras(world, terrain, nearMat);
  scene.add(...extras);
  // Kerbs and raised sidewalks are solid: wheels ride up onto them on their suspension, feet step up.
  for (const o of extras) { const c = o.userData.collider as { verts: Float32Array; idx: Uint32Array } | undefined; if (c) phys.addStaticMesh(c.verts, c.idx); }
  // The asphalt and the kerb stones are solid too: without them wheels rode on the terrain under the road
  // (~5 cm below the visible surface) and went through the kerb faces.
  const solidify = (root: THREE.Object3D | undefined) => root?.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return;
    m.updateWorldMatrix(true, false);
    const g = m.geometry.index ? m.geometry : null;
    if (!g) return;
    const pos = g.attributes.position, v = new Float32Array(pos.count * 3), t = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { t.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); v[i * 3] = t.x; v[i * 3 + 1] = t.y; v[i * 3 + 2] = t.z; }
    phys.addStaticMesh(v, new Uint32Array(g.index!.array));
  });
  // </ground>

  setLoading(0.42, 'A levantar os prédios');
  await tick();
  await loadCrossings();   // zebras where the aerial photo shows the paint (roads.ts)
  fixRoadEnds([world, ...(oeste ? [oeste.world] : [])], terrain);   // ends short of their junction / out on the water (roadEnds.ts)
  const roads = buildRoads(world, terrain);
  scene.add(roads);
  solidify(roads);
  // the north's roads (on its ground through the near terrain's fallback; its bridges carry their decks)
  if (norte) { const nr = buildRoads(norte.world, terrain, { rural: true }); nr.name = 'norte-roads'; scene.add(nr); solidify(nr); }
  if (oeste) { const or = buildRoads(oeste.world, terrain, { rural: true }); or.name = 'oeste-roads'; scene.add(or); solidify(or); }
  solidify(extras.find((o) => o.name === 'kerbs'));
  // SULDRIVE, the owner's car dealership (src/world/suldrive.ts): walls, showroom and annex; its roof stays generic.
  const suldrive = await buildSuldrive(world, terrain, phys).catch((e) => { console.error('suldrive failed', e); return null; });
  if (suldrive) scene.add(suldrive.group);
  trimExtraFootprints(world.buildings, [world.roads, ...(oeste ? [oeste.world.roads] : [])]);   // LiDAR outlines out of the street (footprintTrims.ts)
  const built = await buildBuildings(world, terrain); bootMark('buildBuildings(main)');
  for (const m of built.meshes) scene.add(m);
  // (their walls collide from here on: the wall lanterns and street plates below are hung on them)
  phys.addStaticMesh(built.colliderVerts, built.colliderIdx);
  // Town-wide instanced balconies: only the ones near the camera are drawn (railings are sub-pixel a block away).
  for (const m of built.meshes) if ((m as THREE.InstancedMesh).isInstancedMesh && m.name.startsWith('balconies'))
    distanceCull(m as THREE.InstancedMesh, (m as THREE.InstancedMesh).geometry.index && (m as THREE.InstancedMesh).geometry.index!.count > 400 ? 160 : 350);
  scene.add(built.relief.group);
  // the north's houses, sheds and warehouses (Castro Marim, Ayamonte's north, the farms): generic, as OSM has them
  if (norte) {
    const nb = await buildBuildings(norte.world, terrain, { minGround: WATER_LEVEL + 0.45, secondary: true }); bootMark('buildBuildings(norte)');
    for (const m of nb.meshes) {
      m.name = `norte-${m.name}`; scene.add(m);
      if ((m as THREE.InstancedMesh).isInstancedMesh && m.name.startsWith('norte-balconies')) distanceCull(m as THREE.InstancedMesh, 160);
    }
    phys.addStaticMesh(nb.colliderVerts, nb.colliderIdx);
    scene.add(nb.relief.group);
  }
  // the west strip's houses, shops and warehouses along the EN125 and Estrada da Mata (LiDAR heights, photo roofs)
  if (oeste) {
    const ob = await buildBuildings(oeste.world, terrain, { secondary: true }); bootMark('buildBuildings(oeste)');
    for (const m of ob.meshes) {
      m.name = `oeste-${m.name}`; scene.add(m);
      if ((m as THREE.InstancedMesh).isInstancedMesh && m.name.startsWith('oeste-balconies')) distanceCull(m as THREE.InstancedMesh, 160);
    }
    phys.addStaticMesh(ob.colliderVerts, ob.colliderIdx);
    scene.add(ob.relief.group);
  }
  // roundabout islands the roads don't make (world/roundaboutIslands.ts): the EN125's, Monte Gordo's, the Auchan corner's
  { // the lane lies on the sidewalk slab as DRAWN (its collider is trimmed further back at side streets: the lane sank
    //  under the visible slab there), on the ground where there is none
    const sw = extras.find((o) => o.name === 'sidewalks') as THREE.Mesh | undefined, sg = sw?.geometry;
    const sol = sg ? [{ verts: sg.attributes.position.array as Float32Array, idx: (sg.index?.array ?? new Uint32Array(0)) as Uint32Array }] : [];
    const ln = buildEn125Lane([world, ...(oeste ? [oeste.world] : [])], terrain, walkSurface(terrain, sol)); if (ln) scene.add(ln); }
  if (oeste) { const ew = await buildEn125Walls(oeste.world, terrain); if (ew) { scene.add(ew.group); if (ew.collider.idx.length) phys.addStaticMesh(ew.collider.verts, ew.collider.idx); } }
  { const cb = buildCentreBollards(terrain); scene.add(cb.group); phys.addStaticMesh(cb.collider.verts, cb.collider.idx); }
  { const mf = buildMataFence([world, ...(oeste ? [oeste.world] : [])], terrain); if (mf) { scene.add(mf.group); if (mf.collider.idx.length) phys.addStaticMesh(mf.collider.verts, mf.collider.idx); } }
  { const bo = buildEn122Bollards(world, terrain); if (bo) { scene.add(bo.group); if (bo.collider.idx.length) phys.addStaticMesh(bo.collider.verts, bo.collider.idx); } }
  { const isl = buildRoundaboutIslands([world, ...(oeste ? [oeste.world] : [])], terrain); scene.add(isl.group); if (isl.collider.idx.length) phys.addStaticMesh(isl.collider.verts, isl.collider.idx); }
  // The Atlantic: the far ground shaped into beach and sea floor along OSM's coastline, the sea on the river's
  // own water surface, and the beaches' wet sand, swash and surf (world/sea.ts).
  const coast = await coastP;
  if (coast) shapeCoast(far, farMesh, coast);
  // Ponta da Areia (world/ponta.ts): the spit's own ground, the molhe and its jetty, the boardwalks; walkable.
  const ponta = await loadPonta(world, terrain, maxAniso); bootMark('loadPonta');
  if (ponta) { scene.add(ponta.group); fitFar(far, farMesh, ponta); }
  if (oeste && ponta) oeste.fitTo(ponta.terrain);
  if (oeste) fitFarOeste(far, farMesh, oeste);
  const waterExtra = [...(coast ? seaPolygons(coast) : []), ...(ponta ? ponta.pools : [])];
  // and over the ground under its level next to it that the polygons miss (the molhe's foot, along the quays)
  const waterPolys = [...world.areas.filter((a) => a.kind === 'water').map((a) => ({ outer: a.pts, holes: a.holes })), ...waterExtra.map((p) => ({ outer: p, holes: [] }))];
  // (the north's river, creeks and salt pans too: farWorld has its areas)
  const norteWater = norte ? norte.world.areas.filter((a) => a.kind === 'water').map((a) => ({ outer: a.pts, holes: a.holes })) : [];
  const water = buildWater(farWorld, [...waterExtra, ...[terrain, ...(ponta ? [ponta.terrain] : [])].flatMap((t) => spreadWater(t, waterPolys)), ...(norte ? spreadWater(norte.terrain, [...waterPolys, ...norteWater]) : [])]);
  scene.add(water);
  const shore = coast ? buildShore(coast, far, ponta ? (x, z) => (ponta.inside(x, z) ? ponta.heightAt(x, z) : far.heightAt(x, z)) : undefined, ponta ? (x, z) => (ponta.inside(x, z) ? 0 : 1) : undefined) : null;
  if (shore) scene.add(shore.mesh);
  const jetties = coast ? buildJetties(coast, ponta ? [1] : undefined) : null;
  if (jetties) scene.add(jetties);
  const clutter = await buildClutter(world, terrain);
  scene.add(clutter);
  // The quay apron along the marina promenade is paved with the ground's own calçada (waves included).
  const promenadeTop = makeGroundMaterial(nearMat.userData.masks, nearMat.userData.ortho, true, nearMat.userData.green ?? null, true);
  const landmarks = await buildLandmarks(world, terrain, phys, promenadeTop, { renderer, scene, camera }); bootMark('landmarks');
  scene.add(landmarks.group);
  // Wall lanterns and street-name plates go on the walls as built (world/wallSnap.ts), found by physics rays: Rapier
  // only puts new colliders in its query tree on a step, so one step now (nothing moves yet; the first frame paid it).
  phys.world.step();
  const walls = physWalls(phys);
  // Out of the town's own box only the towns up and over the river keep their lamps (Ayamonte, Castro Marim; posts
  // and all, lamps.ts): along the country roads out there (the town's outer ring, under the north's own map, its
  // lanes and tracks since dropped) they were glows over the fields with no post (the user, 5 Dec: "these floating
  // lights are street lamps").
  const TOWNS = [{ x0: 250, x1: 2400, z0: -4400, z1: -100 }, { x0: -3300, x1: -1700, z0: -3560, z1: -1900 }];
  // The west strip (oeste.ts) is lit too (8 Dec 2026, Mapillary / Street View along the EN125 and Estrada da Mata: LED
  // poles both sides of the EN125, one row along the Mata on its south side, the cycle track's side dark): its roads
  // join the town's for placement, lamps kept inside its box.
  const WEST = { x0: -3260, x1: -1560, z0: 150, z1: 1900 };
  const mata = world.roads.filter((r) => r.name === 'Estrada da Mata');
  const mataNorth = (x: number, z: number) => {   // on the Mata's north (cycle track) side, within 15 m of it
    let best = 1e9, side = 0;
    for (const r of mata) for (let i = 2; i < r.pts.length; i += 2) {
      const ax = r.pts[i - 2], az = r.pts[i - 1], bx = r.pts[i], bz = r.pts[i + 1], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), d = Math.hypot(x - ax - ex * t, z - az - ez * t);
      if (d < best) { best = d; side = z - (az + ez * t); }
    }
    return best < 15 && side < 0;
  };
  // (and never on a cycle track: placement keeps poles off drivable asphalt only)
  const cyc = [...world.roads, ...(oeste ? oeste.world.roads : [])].filter((r) => r.cls === 'cycleway');
  const onCycle = (x: number, z: number) => cyc.some((r) => { for (let i = 2; i < r.pts.length; i += 2) {
    const ax = r.pts[i - 2], az = r.pts[i - 1], ex = r.pts[i] - ax, ez = r.pts[i + 1] - az, L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
    if (Math.hypot(x - ax - ex * t, z - az - ez * t) < Math.max(1.8, r.width) / 2 + 0.4) return true; } return false; });
  // (nor on a roundabout's island: both sides of the ring road get poles, the inner row stood round the island)
  const rings = islandRings([world, ...(oeste ? [oeste.world] : [])]);
  const onIsland = (x: number, z: number) => rings.some((q) => Math.hypot(x - q.cx, z - q.cz) < q.R + 0.3);
  // the EN122 over the salt marsh is lit from its cycle lane's side only (Street View; world/en122.ts)
  const en122Far = en122FarSide(world);
  // and the EN125's red cycle lane (world/en125Lane.ts): poles standing on it moved just beyond it
  const lane125 = lanePolys([world, ...(oeste ? [oeste.world] : [])]);
  const shiftOffLane = <T extends { x: number; z: number; lx: number; lz: number }>(l: T): T => { const q = offLane(lane125, l.x, l.z); if (q) { const dx = q[0] - l.x, dz = q[1] - l.z; l.x += dx; l.z += dz; l.lx += dx; l.lz += dz; } return l; };
  const lampWorld = oeste ? { ...world, roads: [...world.roads, ...oeste.world.roads], buildings: [...world.buildings, ...oeste.world.buildings] } : world;
  // (posts left in a lane after the roads moved, or inside a house: the inconsistency audit, 8 Dec 2026 - every drivable
  //  way of both worlds, the post's 0.3 m clear of its edge; wall lanterns (kind 0) belong on walls and are kept)
  const allRoads = [...world.roads, ...(oeste ? oeste.world.roads : [])].filter((r) => r.drivable);
  const inLane = (x: number, z: number) => allRoads.some((r) => { for (let i = 2; i < r.pts.length; i += 2) { const ax = r.pts[i - 2], az = r.pts[i - 1], ex = r.pts[i] - ax, ez = r.pts[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); if (Math.hypot(x - ax - ex * t, z - az - ez * t) < r.width / 2 + 0.3) return true; } return false; });
  const anyWays = [...world.roads, ...(oeste ? oeste.world.roads : [])];
  const farFromAll = (x: number, z: number) => !anyWays.some((r) => { for (let i = 0; i < r.pts.length; i += 2) if (Math.abs(r.pts[i] - x) < 25 && Math.abs(r.pts[i + 1] - z) < 25 && Math.hypot(r.pts[i] - x, r.pts[i + 1] - z) < 25) return true; for (let i = 2; i < r.pts.length; i += 2) { const ax = r.pts[i - 2], az = r.pts[i - 1], ex = r.pts[i] - ax, ez = r.pts[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); if (Math.hypot(x - ax - ex * t, z - az - ez * t) < 25) return true; } return false; });   // (two lamps stood on the stadium's floodlight masts, 40 m from any way)
  const houseList = [...world.buildings, ...(oeste ? oeste.world.buildings : [])].map((b) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < b.pts.length; i += 2) { x0 = Math.min(x0, b.pts[i]); x1 = Math.max(x1, b.pts[i]); z0 = Math.min(z0, b.pts[i + 1]); z1 = Math.max(z1, b.pts[i + 1]); } return { pts: b.pts, x0, z0, x1, z1 }; });
  const inHouse = (x: number, z: number) => houseList.some((b) => { if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false; const p = b.pts; let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; } return c; });
  const lamps = buildLamps(lampWorld, terrain, (spots) => snapWallLamps(spots, walls)
    .filter((l) => !en122Far(l.x, l.z)).map(shiftOffLane).filter((l) => l.kind === 0 || (!inLane(l.x, l.z) && !inHouse(l.x, l.z) && stadiumHardSD(l.x, l.z) >= 0 && !farFromAll(l.x, l.z))).filter((l) => l.near || TOWNS.some((b) => l.x > b.x0 && l.x < b.x1 && l.z > b.z0 && l.z < b.z1)
      || (!!oeste && l.x > WEST.x0 && l.x < WEST.x1 && l.z > WEST.z0 && l.z < WEST.z1 && !mataNorth(l.x, l.z) && !onCycle(l.x, l.z) && !onIsland(l.x, l.z))));
  scene.add(lamps.group);
  // cars parked along the EN125 out west (world/en125Parking.ts), clear of the lamp posts
  const westParkGroup = new THREE.Group(); westParkGroup.name = 'en125-parked'; scene.add(westParkGroup);
  const westPark = oeste ? await buildEn125Parking(oeste.world, terrain, westParkGroup, phys, (lamps.group.userData.spots as { x: number; z: number }[]) ?? []) : null;
  // Street signs and street-name plates at their real places (world/signs.ts, baked by tools/bake-signs.mjs); after the
  // landmarks, so wall plates snap to the rebuilt buildings' real walls (landmarks/ref/kit.ts REF_WALLS).
  const signs = await buildSigns(world, terrain, walls);
  scene.add(signs.group);
  // the west strip's (tools/bake-signs.mjs --world oeste-world.json --keep-west): roundabout entries, zebras, plates
  const westSigns = oeste ? (await buildSigns(oeste.world, terrain, walls, '/world/oeste-signs.json')).group : null;
  if (westSigns) { westSigns.name = 'signs-west'; scene.add(westSigns); }
  // The Estádio Municipal lives outside the landmarks group: far from the water, so the mirror skips it.
  let stadium: THREE.Group | null = null;
  try { stadium = buildStadium(terrain, phys).group; scene.add(stadium); } catch (e) { console.error('landmark stadium failed', e); }
  // Its sports complex (pavilion, courts, tennis club, training field): same, outside the mirror.
  let complexo: THREE.Group | null = null;
  try { complexo = buildComplexo(terrain, phys); scene.add(complexo); } catch (e) { console.error('landmark complexo failed', e); }
  // The Ponte Internacional do Guadiana, 4.8 km up the river (world/landmarks/ponteGuadiana.ts).
  let ponte: Ponte | null = null;
  try { ponte = buildPonteGuadiana(phys); scene.add(ponte.group); } catch (e) { console.error('landmark ponte failed', e); }
  // What stands on the roundabouts (sculptures, a fountain, a sundial, a compass rose): inland, kept out of the mirror.
  const monuments = buildRoundaboutMonuments(world, terrain, phys);
  scene.add(monuments);
  setLoading(0.55, 'A plantar as árvores');
  await tick();
  const trees = await buildTrees(world, terrain, nearMat.userData.masks, norte?.verge, oeste ? [oeste.world] : [], (lamps.group.userData.spots as { x: number; z: number; kind: number }[]).filter((l) => l.kind !== 0)); bootMark('trees');
  scene.add(trees.group);
  // The Escola Secundária's fence (it bends round the trunks on its line); inland, so it rides in the monuments' group.
  try { monuments.add(buildSchoolFence(world, terrain, phys, trees.trunks)); } catch (e) { console.error('school fence failed', e); }
  // Vegetation on the ground: photoscanned grass (Poly Haven, CC0) on the real lawns (aerial + infrared), standing on the walkable
  // surface and pressed down by feet and wheels (world/vegetation/*).
  const green = (nearMat.userData.green ?? null) as GreenMap | null;
  // The photo saw lawn on the stadium's north bend (outer lanes, apron): grass grew through the tartan. No lawn on
  // the track, its kerbs and aprons, under the stands or on the complex's courts.
  if (green) { carveGreen(green, stadiumHardBounds(), stadiumHardSD, 0.6); carveGreen(green, COMPLEXO_BOUNDS, complexoHardSD, 0.4); }
  const vegInteract = new VegInteract(renderer, { terrain: nearMesh, raised: extras.filter((o) => o.name === 'sidewalks' || o.name === 'kerbs') }, nearMat.userData.masks);
  const grass = green ? buildGrass(green, terrain) : null;
  if (grass) scene.add(grass.group);
  // Dry grass clumps (Poly Haven, CC0) on the west strip's verges and pinewood floor, where its photo shows cover.
  const verges = oeste ? await buildVerges(terrain) : null;
  if (verges) scene.add(verges.group);
  // Shrubs (Poly Haven, CC0): the Mata's understory and the town's garden beds, where the infrared sees them.
  // (and the dune scrub of Ponta da Areia, the north's hill scrub)
  const shrubs = green ? await buildShrubs(world, terrain, green, trees, [
    ...(ponta ? [{ box: ponta.meta.box, veg: ponta.vegAt, ground: ponta.heightAt }] : []),
    ...(norte?.shrubLand ? [norte.shrubLand] : []),
  ]) : null;
  if (shrubs) scene.add(shrubs.group);
  // Street furniture and café terraces at their real (OSM) places, on the sidewalk slabs, clear of the trees.
  const solids = extras.map((o) => o.userData.collider as { verts: Float32Array; idx: Uint32Array } | undefined).filter((c) => !!c) as { verts: Float32Array; idx: Uint32Array }[];
  const walkGround = walkSurface(terrain, solids);
  const life = await buildStreetLife(world, terrain, walkGround, phys, trees.trunks); bootMark('streetLife');
  scene.add(life.group); life.camera = camera;
  // The riverfront avenida's real esplanadas (Os Arcos, O Pescador, ...), with the street life: out of the river's
  // mirror; their chairs are seats for the café customers, chairs, tables and boards knockable like streetlife's.
  try { life.group.add(buildEsplanadas(world, walkGround, phys, lamps.group.userData.spots, life.seats, life.breakables)); } catch (e) { console.error('esplanadas failed', e); }
  // Street trees standing in calçada get their pit (caldeira), on the sidewalk slab tops.
  scene.add(buildTreePits(trees.pits, walkGround));
  // Rua Teófilo Braga's tiled paving lies 2 cm over the terrain: solid like the roads, so feet stand on it.
  solidify(life.group.getObjectByName('teofilo-paving'));

  setLoading(0.62, 'A pôr o sol sobre o Guadiana');
  await tick();
  const sky = new SkySystem(scene, renderer);
  await sky.apply(sky.index); bootMark('sky');
  const post = new Post(renderer, scene, camera);

  setLoading(0.72, 'A assentar as fundações');
  await tick();
  phys.addTerrain(terrain);
  // Ponta da Areia's ground, rocks and boardwalks, and the far ring beyond both: nowhere to fall out of the world.
  if (ponta) ponta.addColliders(phys);
  if (oeste) oeste.addColliders(phys);
  if (norte) norte.addColliders(phys);
  { const fc = farCollider(far, [terrain, ...(ponta ? [ponta.terrain] : []), ...(norte ? [norte.terrain] : []), ...(oeste ? [oeste.terrain] : [])]); phys.addStaticMesh(fc.verts, fc.idx); }

  setLoading(0.82, 'A ligar o motor');
  const [gltf, taxiG, suvG, hatchG, policeG] = await carsP; bootMark('carsP');
  const spawn = findSpawn(world, terrain);
  Car.spotBeams = true;   // the E46's headlights light the road (the old hatchback's two spot lights did; the town's lights count on them)
  const car = new Car(phys, gltf.scene, spawn.pos, spawn.heading, undefined, new THREE.Color('#111317'), true);
  scene.add(car.root);
  const breakables = new Breakables(phys, life.breakables, car, () => bikes);
  // jump ramps on the beach berm (world/ramps.ts): timber kickers + one gap jump, built before the warm-up
  const beachRamps = (() => { try { const r = buildBeachRamps(phys); scene.add(r.group); return r; } catch (e) { console.error('beach ramps failed', e); return null; } })();
  scene.add(breakables.group);
  breakables.onBreak = (kind, x, z, vx, vz) => { if (kind === 'chair') peds.chairGone(x, z, new THREE.Vector3(vx, 0, vz)); };
  const player = new Player(phys, spawn.pos);
  scene.add(player.mesh);
  // Balls: the complexo and the stadium registered their pitches, goals and hoops; the other football pitches
  // (OSM sport=soccer: the schools' and the parks') get one on their centre too.
  const balls = new Balls(phys, (x, z) => terrain.heightAt(x, z), [[-542.9, 456.3], [-337.2, 288.1], [-872.2, 124.4], [-919.8, 147.4], [-1027.7, 13.5]].map(([x, z]) => ({ kind: 'foot' as const, x, z })));
  scene.add(balls.group);
  balls.body = player.sport;
  balls.onSlam = () => footCam.kick(0.06, 0.015);
  balls.gait = () => player.gaitPhase;
  const ballMe = () => {
    const free = player.active && !player.downed && !player.busy && player.weapon === 'fists' && !player.inCarSeq;
    return { pos: player.position(), yaw: player.mesh.rotation.y, active: player.active && !player.downed, free, grounded: player.onGround, phase: player.gaitPhase };
  };
  // Start on foot next to the parked car (GTA-style: walk up and press F to get in).
  player.spawnAt(new THREE.Vector3(spawn.pos.x + 2.2, spawn.pos.y, spawn.pos.z), spawn.heading);
  // Traffic paused for testing (Diogo, 2 Dec): set back to 30 to bring the cars back.
  const TRAFFIC_CARS = 0;
  const traffic = new Traffic(world, terrain, phys, [gltf.scene, taxiG.scene, suvG.scene, hatchG.scene], TRAFFIC_CARS);
  scene.add(traffic.group);
  // NPCs paused (Diogo, 4 Dec: 'no npcs until someone reactivates'): set NPCS_PAUSED = false to bring the
  // pedestrians and the café sitters back (40 walkers + the seats)
  const NPCS_PAUSED = true;
  const peds = new Peds(world, terrain, NPCS_PAUSED ? 0 : 40, NPCS_PAUSED ? [] : life.seats);
  peds.camera = camera;
  peds.phys = phys;
  peds.furniture = breakables;   // runners steer round the café chairs and tables
  scene.add(peds.group);
  post.skipInAO.push(peds.group, traffic.group);
  // Screen-space reflections on the wet roads. The river and the marina already mirror the town through the
  // water's own planar reflection (water.ts), full resolution, so they are left out here.
  scene.traverse((o) => { if (o.name === 'roads') post.ssr.selects!.push(o as THREE.Mesh); });
  const game = new GameLoop(phys, terrain, policeG.scene);
  scene.add(game.group);
  const rain = new Rain();
  scene.add(rain.mesh);
  // What the rain lands on (static town), and the lamps and headlights that light it.
  const occluders = [nearMesh, ...extras, roads, ...built.meshes, built.relief.group, clutter, landmarks.group, life.group, ...(stadium ? [stadium] : [])];
  rain.attach({ renderer, scene, camera, terrain, sky, post, spots: lamps.group.userData.spots, beams: [car.root], occluders });
  // The weather (world/weather.ts): clear .. thunderstorm, the same for everyone at the same time; Y by hand.
  const weather = new Weather(rain, sky, scene, renderer, camera);
  const fpGlass = new FpGlass(post.windscreen, car);   // the car's wipers; in first person the rain on the windscreen and the cabin sound (core/windscreen.ts)
  // The town's constant background sound (audio/ambience.ts): street life by day, a quiet night, crickets, gulls.
  const ambience = new Ambience(terrain);
  // Sky light from the real buildings (world/skyLight.ts): every lit material, then the town's sky-visibility volume.
  skyLightMaterials([scene]);
  buildSkyLight(renderer, occluders, built.meshes);
  const police = new Police(world, terrain, phys, gltf.scene);
  scene.add(police.group);
  // top right (index.html #tr): the stars, the money, the weapon line
  const starsEl = document.getElementById('stars')!;
  const moneyHud = new MoneyHud(document.getElementById('tr')!, document.getElementById('ammo'));
  moneyHud.set(game.money);
  game.onMoney = (m) => moneyHud.set(m);
  peds.onHit = () => police.crime(1);
  // a bystander on the phone gets through to the police (only if they aren't already after the player)
  peds.onReport = () => { if (police.wanted === 0) police.crime(1); };
  let hitStop = 0;
  // Punch combo: the player says when and where each blow lands; the jab and cross rock people, the hook drops them.
  // A blow that connects: a short freeze (hit-stop), the camera nudged along the punch, a thud (heavier, lower
  // and louder for the knockdown); a whiff is silent.
  player.onStrike = (at, push, knock, stop) => {
    const r = peds.strike(at, push, 1.5, knock);
    if (r === 'miss') return r;   // (the freeflow combo count reads the result: a whiff ends the run)
    police.witness(at);                                 // a cop car in sight of the blow
    hitStop = Math.max(hitStop, stop);
    const side = push.x * Math.cos(footCam.yaw) - push.z * Math.sin(footCam.yaw);
    footCam.kick(r === 'down' ? 0.02 : 0.008, -Math.sign(side) * (r === 'down' ? 0.03 : 0.015));
    sfx.play('body_hit', { at, vol: r === 'down' ? 1 : 0.85, rate: r === 'down' ? 0.72 : 0.85 + Math.random() * 0.15 });
    if (r === 'down') sfx.play('impact_1', { at, vol: 0.35, rate: 0.6 });
    return r;
  };
  // Arkham's counter in town: a fighter in his wind-up (the first ~0.22 s of his jab) within reach is hit first
  player.counterTarget = (from) => { const f = peds.fighterNear(from, 2.8); return f && f.punchT >= 0 && f.punchT < 0.22 ? f.pos.clone() : null; };
  // A fighter's jab lands on the player: shoved back, the view knocked; three inside ~5 s and you go down.
  let takenHits = 0, takenT = 0, lastFightSpace = -1, fightAimPrev = false;
  let needsRef: Needs | null = null;   // (made further down, with the shops)
  // shouldering into someone: a small shove back (more when sprinting)
  peds.onBump = (dir, sp) => { player.shove(dir.clone().multiplyScalar(0.5 + sp * 0.12)); };
  peds.onPush = (dir, ov) => { player.shove(dir.clone().multiplyScalar(ov * 16)); };
  peds.onPunchPlayer = (dir) => {
    if (player.downed || !player.active || riding) return;
    if (player.dodging) { player.dodged(); return; }   // slipped: the next punch is the counter
    if (player.lastBlowKind === 'counter' && player.inCombo) return;   // countered: his jab never lands
    const now = performance.now() / 1000;
    if (now - takenT > 5) takenHits = 0;
    takenT = now; takenHits++;
    needsRef?.damage(0.06);
    hitStop = Math.max(hitStop, 0.06);
    sfx.play('body_hit', { at: player.position().clone().setY(player.position().y + 1.5), vol: 0.9, rate: 0.9 + Math.random() * 0.15 });
    footCam.kick(0.012, (Math.random() - 0.5) * 0.04);
    if (takenHits >= 3) { takenHits = 0; player.knockDown(dir.clone().multiplyScalar(2.6).setY(0.3), false, { kind: 'punch', at: player.position().clone().setY(player.position().y + 1.5) }); }
    else { player.shove(dir.clone().multiplyScalar(2.4)); player.takeHit(Math.random() < 0.7 ? 'head' : 'body', Math.random() < 0.5 ? -1 : 1); }
  };
  player.meleeTarget = (from, facing, reach) => peds.target(from, facing, reach);
  player.takedownTarget = (from, facing) => peds.unawareBehind(from, facing);
  police.onBusted = () => { hud.say('Detido pela polícia'); car.teleport(spawn.pos, spawn.heading); player.seatIn(car.root); };
  // One wanted system: the mission loop's stars feed the physics police, and its own police are off.
  (game as unknown as { policeTpl: unknown }).policeTpl = null;
  game.addWanted = (level: number) => { if (level > police.wanted) police.crime(level - police.wanted); };
  police.onChange = (n) => { hud.wanted = n; starsEl.textContent = n ? '★'.repeat(n) + '☆'.repeat(5 - n) : ''; if (n) hud.say('Procurado pela polícia'); };
  // Always in the scene, dark until a shot: switching a light on/off by visibility changes the light count and
  // recompiles every material (a freeze on the first shot).
  const muzzle = new THREE.PointLight(0xffc070, 0, 6);
  scene.add(muzzle);
  // Weapons: real recorded sounds (Freesound) and the shot's effects (flash, sparks, dust, holes, casings).
  const sfx = new Sfx();
  sfx.listener = camera;
  const wfx = new WeaponFx(muzzle, sfx);
  scene.add(wfx.group);
  const churchKeep = [player.mesh, wfx.group];   // still drawn inside the church when it seals the town off
  // The reload's and the suppressor's own sounds, each on its moment of the move; the empty magazine falls for real.
  const ACT_VOL: Partial<Record<SoundId, number>> = { mag_out: 0.75, mag_in: 0.85, slide_rack: 0.8, can_screw: 0.85 };
  player.onActSound = (s) => sfx.play(s, { vol: ACT_VOL[s] ?? 0.8 });
  player.onMagDrop = (p, q, v, floor) => wfx.dropMag(p, q, v, floor);
  player.onSmoke = (p, v, exhale) => wfx.cigarSmoke(p, v, exhale);
  player.onCan = (on) => hud.say(on ? 'Silenciador colocado' : 'Silenciador retirado');
  let lastWeapon: WeaponId = 'pistol';   // starts empty-handed, so a quick Tab tap draws the pistol
  let wwDX = 0, wwDY = 0, wwT = 0, wwMoved = false, wwPageT = 0;
  /** Along a ray: the first person (capsule) or solid (with its surface normal) within `max`, the player excluded. */
  const trace = (o: THREE.Vector3, d: THREE.Vector3, max: number): (HitInfo & { ped: number }) | null => {
    const r = phys.world.castRayAndGetNormal(new phys.R.Ray(o, d), max, true, undefined, undefined, player.collider);
    const ph = peds.rayHit(o, d, r ? r.timeOfImpact : max);
    if (ph) return { point: ph.point, normal: d.clone().negate(), kind: 'ped', ped: ph.i };
    if (r) return { point: o.clone().addScaledVector(d, r.timeOfImpact), normal: new THREE.Vector3(r.normal.x, r.normal.y, r.normal.z), kind: 'world', ped: -1 };
    return null;
  };
  const skids = new Skids();
  // A really hard hit (a ~60 km/h stop) throws the driver out through the windscreen, GTA-style: ragdoll, gets up.
  const eject = (k: number) => {
    if (player.active || riding || player.downed) return;
    const h = car.heading, f = new THREE.Vector3(Math.sin(h), 0, Math.cos(h));
    const at = car.position.clone().addScaledVector(f, 1.7); at.y += 1.0;
    player.mesh.position.copy(at); player.mesh.rotation.set(0, h, 0);
    if (player.knockDown(f.multiplyScalar(k * 0.7).setY(2.4), true, { kind: 'car' })) {
      skids.shatter(at, k);
      footCam.behind(h, player.camTarget());
    }
  };
  car.onCrash = (at, k) => { cam.shake(k); if (k > 17) eject(k); if (k > 7) skids.shatter(at, k); if (k > 9) skids.breakParts(at, k, new THREE.Color('#c83228')); peds.crash(at, k); };
  scene.add(skids.group);
  const spray = new Spray();   // tyre spray on wet roads (sim/spray.ts)
  // (0.15 -> 0.04, Diogo 7 Dec 'can't see shit with the headlights': in heavy rain the beams were a white wall in front
  // of the car; the road is lit by the lamps themselves now, Car.beamMul)
  let beamGain = 0.04;         // headlight beams' strength (__vila.beamGain while tuning)
  let tailGain = 1;            // tail lights in the rain / wet street (__vila.tailGain while tuning)
  scene.add(spray.mesh);
  // The water reflection only draws buildings, landmarks/boats, the car, the player and the sky.
  let singlePassT = 3;
  const singlePass = () => {
    const keep = new Set<THREE.Object3D>([car.root, traffic.group, police.group, ...bikes.map((b) => (b as unknown as { root: THREE.Object3D }).root)]);
    const walk = (o: THREE.Object3D) => {
      if (keep.has(o)) return;
      const ms = (o as THREE.Mesh).material; if (ms) for (const mt of Array.isArray(ms) ? ms : [ms]) if (mt.transparent && mt.side === THREE.DoubleSide && !mt.forceSinglePass) mt.forceSinglePass = true;
      for (const c of o.children) walk(c);
    };
    walk(scene);
    splitInstancedMaterials(scene);   // and no material shared by instanced and plain meshes (world/materialSplit.ts)
    assignDepthMaterials(scene);      // and one depth material per kind of shadow caster (same file)
  };
  limitReflection(water, scene, [nearMesh, farMesh, ...extras, roads, clutter, built.relief.group, life.group, lamps.group, signs.group, trees.group, traffic.group, peds.group, game.group, rain.mesh, police.group, skids.group, wfx.group, ...(grass ? [grass.group] : []), ...(verges ? [verges.group] : []), ...(shrubs ? [shrubs.group] : []), ...(shore ? [shore.mesh] : []), ...(ponta ? [ponta.group] : []), ...(stadium ? [stadium] : []), monuments, ...(complexo ? [complexo] : [])]);
  const cam = new ChaseCam(camera, phys);
  // first person in the car (Z): the cabin, the wheel, the gauges, the mirror (sim/cockpit.ts)
  const cockpit = new Cockpit(car, camera, player, scene);
  const carAudio = new BikeEngine('car');   // the car's engine (audio/bikeEngine.ts, inline-6 loops)
  let carGear = 1;
  let headAuto = true;   // the car's lamps follow the dark until you press H
  cockpit.mirrorHide = [clutter, built.relief.group, life.group, signs.group, ...(westSigns ? [westSigns] : []), peds.group, game.group, rain.mesh, skids.group, wfx.group, ...(grass ? [grass.group] : []), ...(verges ? [verges.group] : []), ...(shrubs ? [shrubs.group] : [])];
  const footCam = new FootCam(camera, phys);
  footCam.behind(spawn.heading, player.camTarget());

  const input = new Input(canvas);
  const map = new GtaMap(world);
  if (norte) map.addWorld(norte.world, norte.ponteRoads);   // the map and the GPS reach Castro Marim, the A22, the Ponte and Ayamonte
  if (oeste) map.addWorld(oeste.world);   // and the west strip to Monte Gordo's roundabouts
  const streets = new StreetIndex(world);
  const hud = new Hud(map);
  game.onToast = (msg) => hud.say(msg);
  balls.onSay = (msg) => hud.say(msg);
  // SULDRIVE sells cars (src/game/dealership): E at its corner door opens the list; a car bought is the player's car,
  // resprayed and left at the kerb in front of the stand's big door.
  const dealer = suldrive ? new Dealership(suldrive.site, game, (c, at) => { car.teleport(at.pos.clone(), at.heading); car.repaint(new THREE.Color(c.colour)); }) : null;
  if (dealer) dealer.onSay = (msg) => hud.say(msg, 4);
  // Burger Ranch: a worker at the till; E in front of it opens the menu (src/game/burgerRanch)
  const inv = new Inventory();
  const thumbCache = new Map<string, string>();
  hud.itemCard = (id) => {
    const s = id as FoodSlot, top = inv.top(s);
    if (!top) return { count: 0, name: '', thumb: null, drink: false };
    const k = JSON.stringify(top.part);
    if (!thumbCache.has(k)) thumbCache.set(k, renderThumbs([[top.part]])[0]);
    return { count: inv.count(s), name: top.name, thumb: thumbCache.get(k)!, drink: top.part.k === 'cup' || top.part.k === 'water' };
  };
  // what's in the right hand from the items page (a food stack or the binoculars)
  let heldSlot: FoodSlot | 'binoculars' | null = null;
  const holdSlot = (s: FoodSlot | 'binoculars' | null) => {
    heldSlot = s;
    if (s === 'binoculars') { player.holdItem(buildBinoculars(), 'binoc'); return; }
    const top = s ? inv.top(s) : null;
    if (!s || !top) { heldSlot = null; player.holdItem(null); return; }
    player.holdItem(buildFood(top.part), top.part.k === 'cup' || top.part.k === 'water' ? 'drink' : 'eat');
  };
  const binocEl = document.createElement('div'); binocEl.id = 'binoc'; document.body.appendChild(binocEl);
  binocEl.innerHTML = `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><defs><mask id="binoc-m"><rect width="160" height="90" fill="#fff"/>
<circle cx="61" cy="45" r="33" fill="#000"/><circle cx="99" cy="45" r="33" fill="#000"/></mask>
<radialGradient id="binoc-v" r=".5"><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>

<rect width="160" height="90" fill="#000" mask="url(#binoc-m)"/><path d="M80 41v8M76 45h8" stroke="#fff" stroke-opacity=".35" stroke-width=".25"/></svg>`;
  let scopeFov = 18;
  const burger = BURGER_SITE ? new BurgerShop(BURGER_SITE, game, inv) : null;
  if (burger) { scene.add(burger.group); burger.onSay = (msg) => hud.say(msg, 3); }
  // Health, hunger and thirst (top left; god mode for now: nothing goes down). Burger Ranch food fills them.
  const needs = new Needs();
  const statsHud = new StatsHud(needs);
  needsRef = needs;
  // hunger and thirst fill when the food is eaten / drunk (the items page), not when it's bought
  { // a knock-down hurts (a car worst); single jabs in onPunchPlayer
    const knock = player.knockDown.bind(player);
    player.knockDown = (vel, hard, opts = {}) => { const r = knock(vel, hard, opts); if (r) needs.damage(opts.kind === 'car' ? 0.25 : 0.12); return r; };
  }
  const radio = new Radio();
  // settings that live elsewhere or apply at once (DEFINIÇÕES on the pause screen)
  bindSetting('radio', () => Math.round(radio.volume * 100), (v) => radio.setVolume(v / 100));
  const applyScreen = () => {
    document.body.classList.toggle('no-minimap', !setting('minimap'));
    if (!setting('hints')) document.getElementById('help')?.classList.add('off');
  };
  applyScreen();
  onSetting((id) => { if (id === 'master') radio.setVolume(radio.volume); applyScreen(); });
  // travel from the map (T): the camera flight, and the input held off while it plays
  const tele = new TeleportFlight();
  radio.onChange = (s) => hud.showStation(s);

  // Motorbikes (VRSA): a superbike and a dirt bike parked just behind where you start; F gets on and off.
  const bikes: Bike[] = [];
  let riding: Bike | null = null;
  let rider: Rider | null = null;
  let bikeSafe: { pos: THREE.Vector3; h: number } | null = null;
  // the bike being got off (the get-off plays on it; riding is already null)
  let offBike: Bike | null = null;
  const leaveBike = (b: Bike, thrown: boolean) => {
    if (riding !== b) return;
    riding = null;
    b.audio?.setRunning(false);
    // a calm get-off (GTA): left foot down, right leg over the seat, stand beside it
    if (!thrown && rider && rider.mounted === b && !rider.busy && Math.abs(b.speed()) < 2) {
      const p = b.pos.add(new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h)).multiplyScalar(0.62 * ((rider as unknown as { mountSide?: number }).mountSide ?? 1)));   // the side he got on
      p.y = phys.groundY(p.x, p.z, p.y + 3) ?? terrain.heightAt(p.x, p.z);
      offBike = b; footCam.behind(b.h, b.pos.clone().setY(b.pos.y + 1.45));   // the foot camera starts at the bike (it cut from 17 m mid get-off)
      rider.startDismount(b, p.y, (s) => {
        offBike = null;
        rider?.dismount();
        player.spawnAt(s, b.h); player.sync(1);   // posed the same frame (a one-frame T-pose, QA)
        footCam.behind(b.h, player.camTarget());
      });
      return;
    }
    offBike = null;
    rider?.dismount();
    // A crash: the rider is thrown off along the bike's path as a ragdoll (a little lift, most of the speed),
    // tumbles, and gets up; the bike slides on alone and stays on its side.
    // (the bike goes down on its left: the rider goes off to the right, clear of it)
    // Which way depends on the crash (bike.fall kind); o = unit vector away from the side the bike lies on.
    //  high-side: the bike is flicked over and lands on the outside, the rider is launched UP and over the outside
    //             of the turn first (+3 m/s up, 3 m/s outward = -o; J.S. Held high-side video analysis);
    //  low-side:  the bike slides out from under him to the inside; he goes down low and slides along with it;
    //  tumble / wall / landing: as before.
    const kind = b.crashKind ?? 'tumble', ds = b.downSide ?? 1;
    const ox = Math.cos(b.h) * ds, oz = -Math.sin(b.h) * ds;
    const tv = kind === 'high' ? new THREE.Vector3(b.vel.x * 0.75 - ox * 3.0, 3.0, b.vel.y * 0.75 - oz * 3.0)
      : kind === 'low' ? new THREE.Vector3(b.vel.x * 0.92 + ox * 2.2, 0.8, b.vel.y * 0.92 + oz * 2.2)
      : new THREE.Vector3(b.vel.x * 0.9 + ox * 2.4, 3.4, b.vel.y * 0.9 + oz * 2.4);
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
    if (thrown && player.knockDown(tv, true, { kind: 'thrown', spin })) { footCam.behind(b.h, player.camTarget()); return; }
    // Step off to the left.
    const p = b.pos.add(new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h)).multiplyScalar(thrown ? -2.0 : -1.1));
    p.y = phys.groundY(p.x, p.z, p.y + 3) ?? terrain.heightAt(p.x, p.z);
    player.spawnAt(p, b.h);
    footCam.behind(b.h, player.camTarget());
  };
  // Getting on: where to stand (beside the left footpeg, world, on the ground) and the switch to riding.
  let bikeWalk: { b: Bike; spot: THREE.Vector3; t: number; best: number; stall: number } | null = null;
  // He gets on from whichever side of the bike he's on (Diogo); the side is kept for getting off.
  let mountSide = 1;
  const bikeSpot = (b: Bike) => {
    b.root.updateMatrixWorld(true);
    const s = b.seat.getWorldPosition(new THREE.Vector3());
    const pp0 = player.position(), L = new THREE.Vector3(Math.cos(b.h), 0, -Math.sin(b.h));   // the bike's left
    mountSide = (pp0.x - s.x) * L.x + (pp0.z - s.z) * L.z >= 0 ? 1 : -1;
    s.addScaledVector(L, 0.72 * mountSide).addScaledVector(new THREE.Vector3(Math.sin(b.h), 0, Math.cos(b.h)), -0.05);
    s.y = phys.groundY(s.x, s.z, s.y + 2) ?? terrain.heightAt(s.x, s.z);
    return s;
  };
  const getOnBike = (b: Bike) => {
    if (!player.rig) return;
    rider ??= new Rider({ player: player.mesh, charModel: player.rig.model, loco: player.rig.loco, scene, camera, phys: phys.world });
    (rider as unknown as { mountSide: number }).mountSide = mountSide;
    riding = b; player.ride(); rider.resetCam(); b.audio?.setRunning(true);
    hud.say(b.kind === 'dirt' ? 'Mota de cross · W acelerar · S travar · A/D guiador · Shift+W cavalo · Espaço derrapar · F sair' : 'Mota · W acelerar · S travar · A/D inclinar · Shift+W cavalo · Shift+S stoppie · Espaço travão traseiro · F sair');
  };
  const bikeGame = { phys: phys.world, scene, toast: (m: string) => hud.say(m), onBikeCrash: (b: Bike) => leaveBike(b, true), skids };   // skids: burnout smoke + rubber
  // Awaited before the shader compile + texture upload below: when the bikes arrived after it, their materials
  // (glass, paint) compiled and their textures uploaded in the first gameplay frames (a 150-300 ms hitch).
  const bikesReady = bikesPreloadP.then(() => {
    const f = new THREE.Vector3(Math.sin(spawn.heading), 0, Math.cos(spawn.heading));
    const start = new THREE.Vector3(spawn.pos.x + 2.2, 0, spawn.pos.z);
    // the red Panigale (sport physics) and the Yamaha YZ450F dirt bike (bars only, rider counterweights)
    ([[0x9b1b1b, 'sport'], [0x1b3f9b, 'dirt']] as const).forEach(([color, kind], k) => {
      const p = start.clone().addScaledVector(f, -3.5 - k * 2.6);
      p.y = terrain.heightAt(p.x, p.z) + 0.3;
      const b = BIKE_SIM ? new BikeSim(bikeGame, p, spawn.heading + 0.12, color, kind) : new Bike(bikeGame, p, spawn.heading + 0.12, color, kind);
      b.audio = new BikeEngine(kind);   // real engine recordings, heard only while you ride it
      bikes.push(b);
    });
  }).catch((e) => console.warn('bikes failed', e));
  // TAA: what moves on its own gets its own motion vectors (core/taa.ts), so it doesn't smear
  post.taa.movers = () => [player.mesh, car.root, traffic.group, peds.group, police.group, balls.group, ...bikes.map((b) => (b as unknown as { root: THREE.Object3D }).root)];

  // The character must be in before the wall comes down (it loaded in the background and you could start
  // invisible for a few seconds). Capped so a broken model can never keep the game from starting.
  setLoading(0.93, 'A vestir a personagem');
  await Promise.race([player.ready, new Promise((r) => setTimeout(r, 90000))]);
  bootMark('character ready');
  await Promise.race([bikesReady, new Promise((r) => setTimeout(r, 20000))]);
  bootMark('bikes ready');
  setLoading(0.95, 'A compilar sombras');
  // Every point light but the muzzle flash shares 6 real ones (core/lightPool.ts): 12 point lights were unrolled into
  // every lit shader in town (perf 8 Dec). Before any compile: the light count is part of every program.
  const lightPool = new LightPool(scene, 6);
  bootMark('light pool: ' + lightPool.adoptAll(scene, [muzzle]) + ' point lights through 6');
  car.sync(1);
  cam.update(car.root, 0, 1, false);
  // Everything (trees, people, traffic, landmarks, clutter, street life, stadium) is compiled, uploaded and drawn
  // BEHIND the loading screen. They used to stream in after the reveal: their texture/geometry uploads and the
  // shaders left over came out as 0.2-1.2 s freezes in the first seconds of play on a cold boot.
  // The time-of-day skies are prefiltered now too (their HDR decode + PMREM cost 70-250 ms hitches ~4-7 s in).
  packIndices(scene);   // static meshes' Uint32 indices -> Uint16 where they fit, before their first upload (lossless)
  const skiesReady = sky.prefetchAll(0);
  // the car's cabin built now, so the town's compile passes below make its shaders as they're drawn (day and night
  // keys); compiled on its own later it got another light count, and recompiled in the first seconds of play
  await cockpit.preload();
  lamps.prewarm(renderer, spawn.pos.x, spawn.pos.z);   // lamp light maps painted now, not at the first dusk
  // Compile shaders in parallel up front, as the variants actually drawn: the town is rendered into the
  // post chain's off-screen buffers (no tone mapping, linear colour), which is a different shader per material
  // than drawing to the screen. Compiling the screen variants left ~50 shaders to compile one by one, blocking,
  // on the first frame (~7 s cold). Post-processing materials go through the same parallel path.
  const warmRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const postScene = new THREE.Scene(), tri = new THREE.PlaneGeometry(2, 2);
  for (const m of post.materials()) { const q = new THREE.Mesh(tri, m); q.frustumCulled = false; postScene.add(q); }
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // Compile what is hidden right now too (compile skips invisible objects): the character, the holstered pistol,
  // effect pools, night/rain-only meshes. They used to compile on the frame they first showed (100-250 ms stalls
  // on drawing the pistol, the first shot, etc.). Lights (and groups holding one) stay as they are: the light
  // count is part of every program's key, so this runs twice: now (the lamp lights are all on, the night key) and
  // after the warm frames below (day key), with the shadow pass.
  const compileHidden = async (withPost: boolean) => {
    const hidden: THREE.Object3D[] = [], shown: THREE.Object3D[] = [], off = new Set<THREE.Object3D>();
    const seen = (o: THREE.Object3D) => { for (let a: THREE.Object3D | null = o; a; a = a.parent) if (!a.visible) return false; return true; };
    scene.traverse((o) => { if ((o as THREE.Light).isLight && !seen(o)) off.add(o); });
    scene.traverse((o) => { if (!o.visible && !(o as THREE.Light).isLight) { hidden.push(o); o.visible = true; } });
    for (const l of off) if (l.visible && seen(l)) { l.visible = false; shown.push(l); }   // lights that were off stay off
    // A few programs at a time (core/gentleCompile.ts): all at once kept 7-12 of a 16-thread CPU busy for ~20 s and
    // the rest of the PC lagged while the game loaded (Diogo, 7 Dec). (The river mirror's pass needs no compile of its
    // own any more: it hides meshes, never lights, and three.js compiles hidden meshes too, so its programs are these.)
    const offscreen = <T,>(fn: () => T): T => { const prev = renderer.getRenderTarget(); renderer.setRenderTarget(warmRT); try { return fn(); } finally { renderer.setRenderTarget(prev); } };
    try {
      await compileGently(renderer, scene, camera, scene, gentleSlots(), offscreen);
      if (withPost) await compileGently(renderer, postScene, ortho, postScene, gentleSlots(), offscreen);
    }
    finally { if (!withPost) warmShadowPass(); for (const o of hidden) o.visible = false; for (const l of shown) l.visible = true; }
  };
  // Shadow-map depth shaders (one per caster kind: trees, instanced props, skinned people, alpha-tested cards...)
  // are not made by compileAsync, only when a caster first enters the sun's shadow box (110 m around you), so
  // they compiled mid-play as you moved, changed weather or time. One shadow pass with the box over the whole
  // town makes them all now.
  const warmShadowPass = () => {
    const sc = sky.sun.shadow.camera, b = [sc.left, sc.right, sc.top, sc.bottom, sc.near, sc.far];
    sc.left = sc.bottom = -4000; sc.right = sc.top = 4000; sc.near = -6000; sc.far = 6000; sc.updateProjectionMatrix();
    const prev = renderer.getRenderTarget(), au = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(warmRT);
    renderer.render(scene, camera);
    renderer.setRenderTarget(prev);
    [sc.left, sc.right, sc.top, sc.bottom, sc.near, sc.far] = b; sc.updateProjectionMatrix();
    renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = true;
  };
  // The materials as they are drawn in play (one-pass see-through surfaces, split instanced materials, pooled depth
  // materials): singlePass() first ran 3 s into play, so every one-pass variant compiled then (a 0.7 s freeze just
  // after you start) and each far building's the first time you got near it (0.8 s, 4 Dec).
  singlePass();
  // Which textures go up now (near spawn) and which later (> 280 m: trickled while the screen waits, so boot doesn't
  // stall 4-5 s synchronously generating mipmaps for 1,400+ distant signs/buildings).
  const lateTextures: THREE.Texture[] = [], nearTextures: THREE.Texture[] = [];
  {
    const seen = new Set<THREE.Texture>(), tmpP = new THREE.Vector3();
    const isDeferrable = (o: THREE.Object3D) => {
      for (let p: THREE.Object3D | null = o; p; p = p.parent) {
        if (p.name === 'landmarks' || p.name === 'buildings' || p.name === 'shop-signs' || p.name === 'signs' || p.name === 'signs-west') return true;
      }
      return false;
    };
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      const mats = m.material; if (!mats) return;
      let farMesh = false;
      if (isDeferrable(o) && m.geometry) {
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        if (m.geometry.boundingSphere) {
          tmpP.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld);
          farMesh = tmpP.distanceTo(spawn.pos) - m.geometry.boundingSphere.radius > 280;
        }
      }
      for (const mat of ([] as THREE.Material[]).concat(mats)) {
        for (const v of Object.values(mat)) {
          if ((v as THREE.Texture)?.isTexture && !seen.has(v as THREE.Texture)) {
            seen.add(v as THREE.Texture);
            (farMesh ? lateTextures : nearTextures).push(v as THREE.Texture);
          }
        }
      }
    });
  }
  // The near textures go up in ~12 ms slices WHILE the shaders compile (perf 7 Dec): the compile now runs a few
  // programs at a time and the main thread mostly waits on it, and the uploads were a 7 s freeze of their own after it.
  const uploadNear = async () => {
    let t = performance.now();
    for (const tx of nearTextures) {
      renderer.initTexture(tx);
      if (performance.now() - t > 12) { await new Promise((r) => setTimeout(r, 0)); t = performance.now(); }
    }
  };
  await Promise.all([compileHidden(true), uploadNear()]);
  tri.dispose();
  bootMark('compiled ' + renderer.info.programs!.length + ' programs');
  bootMark(`textures uploaded ${nearTextures.length} (+${lateTextures.length} deferred)`);
  const nP = renderer.info.programs!.length;
  const tF = performance.now();
  post.render(0);
  bootMark('first frame ' + Math.round(performance.now() - tF) + ' ms, +' + (renderer.info.programs!.length - nP) + ' programs');
  // Warm-up: keep the loading wall up and render frames (sun moving, so shadow/post variants all
  // compile) until nothing new compiles or uploads; otherwise the game froze for seconds after load.
  // "Settled" = same program / texture / geometry counts as the frame before and no stall (< 100 ms). It used to be
  // "N frames in a row under 80 / 40 ms": on a big screen or a busy PC the frames never got that fast with the
  // loading screen on top, so both loops ran out their 25 s + 15 s caps for nothing (Diogo: ~2 min at 98%, 4 Dec).
  setLoading(0.98, 'A aquecer o motor gráfico');
  {
    let sig = '';
    const settledFrame = (ms: number) => {
      const i = renderer.info, s = i.programs!.length + '|' + i.memory.textures + '|' + i.memory.geometries;
      const ok = s === sig && ms < 100; sig = s; return ok;
    };
    // the next warm-up frame: at the screen's rate while the game has focus; ~20 a second while you're in another
    // window, so a 240 Hz screen doesn't get 240 full renders of the town a second behind the loading screen while
    // you do something else (perf 7 Dec: "lags my other windows")
    const warmFrame = () => new Promise<void>((r) => requestAnimationFrame(() => { if (document.hasFocus() || navigator.webdriver) r(); else setTimeout(r, 50); }));
    let fast = 0;
    const t0w = performance.now();
    while (fast < 3 && performance.now() - t0w < 8000) {
      const a = performance.now();
      cam.update(car.root, 0, 0.016, false);
      post.render(0.016);
      const ms = performance.now() - a;
      await warmFrame();
      fast = settledFrame(ms) ? fast + 1 : 0;
    }
    // ...and from the camera you actually start with (on foot, behind the character): its view, shadow
    // cascade and LODs differ from the car camera's, and they used to warm up during the first seconds of play.
    fast = 0; sig = '';
    const t1w = performance.now();
    while (fast < 3 && performance.now() - t1w < 4000) {
      const a = performance.now();
      footCam.update(player.camTarget(), 0.016);
      post.render(0.016);
      const ms = performance.now() - a;
      await warmFrame();
      fast = settledFrame(ms) ? fast + 1 : 0;
    }
    // Single black-frame check once settled (avoids per-frame synchronous gl.readPixels GPU stalls).
    post.checkBlack();
  }
  { const n0 = renderer.info.programs!.length; await compileHidden(false); bootMark('day-light pass +' + (renderer.info.programs!.length - n0) + ' programs'); }
  // Non-active time-of-day HDR skies (~17.5 MB) finish in the background without blocking boot.
  void skiesReady.then(() => bootMark('skies ready (bg)'));

  // Debug/test hooks: a fixed camera and teleporting (used by tools/shot.mjs).
  const debug: { cam: { pos: number[]; look: number[]; fov?: number } | null; aimAt?: number[] | null; timeScale?: number } = { cam: null };   // timeScale: slow motion for frame-by-frame tests
  // The concept intro cutscene (game/intro.ts): only with ?intro in the URL. ?intro&capture steps the game one
  // fixed 1/30 s frame per tools/intro-record.mjs request, so a headless recording is smooth.
  const urlQ = new URLSearchParams(location.search);
  let intro: Intro | null = null;
  const capture = { on: urlQ.has('intro') && urlQ.has('capture'), budget: 0, frames: 0 };
  // H: a screenshot with its place, into Logical Inconsistencies/ (game/inconsistencyShot.ts)
  const inconsistency = new InconsistencyShot(renderer, () => { const c = camera.position; const d = camera.getWorldDirection(new THREE.Vector3()); return { x: c.x, y: c.y, z: c.z, heading: Math.atan2(d.x, -d.z), street: streets.nearest(c.x, c.z)?.name ?? null }; }, (t) => hud.say(t));
  // Free camera (G): fly over the town to look around; the car and the player wait where they are.
  const fly = { on: false, pos: new THREE.Vector3(), yaw: 0, pitch: -0.3 };

  // ---------- loop ----------
  let last = performance.now();
  let wheelDX = 0, wheelDY = 0;
  let lastSafe = { pos: spawn.pos.clone(), heading: spawn.heading };
  let safeTimer = 0, sinkTimer = 0;
  let jumpLatch = false;
  let sportSpace = false;   // this frame's Space press, for the sports moves
  let wasOnFoot = false, onFootT = 0;
  let radioStarted = false;
  let ssrCheck = 0;
  let waterT = 0;   // the river's ripple clock (water.ts)
  const fps = { frames: 0, acc: 0, value: 0 };
  // Where each frame's time goes, by phase (perf probes read __vila.perf; ~10 performance.now() calls a frame):
  // 0 input+gameplay, 1 physics, 2 after-physics (people, traffic, police, camera), 3 plants + grass, 4 landmarks +
  // lamps + culling, 5 HUD, 6 matrices, 7 river mirror, 8 render + post. 256-frame ring.
  const PERF_N = 9, perf = { ring: new Float32Array(256 * PERF_N), i: 0, t: 0, k: 0 };
  // even frames on high-refresh screens (core/pacer.ts); ?perf (or Definições › Ecrã › Mostrar FPS) shows the frame-time meter
  const pacer = new Pacer(), perfUrl = new URLSearchParams(location.search).has('perf');
  let meter: PerfMeter | null = perfUrl ? new PerfMeter() : null;
  let paceLast = 0;

  // Definições › Cheats (game/settings.ts): the weather (also Y, kept between visits), the hour, the clock, slow
  // motion, money and the police. (The \ console that did these is gone: the user, 4 Dec.)
  let clockStop = false;
  const SLOW = 0.35;   // Câmara lenta: the world at about a third of its speed
  const tempoSaved = Number(localStorage.getItem('vila.tempo')) || 0;
  if (weather.manual === null && tempoSaved > 0) weather.set(tempoSaved - 1);
  // eased in-game (Y), snapped from the paused menu (you see it as you come back)
  bindSetting('tempo', () => (weather.manual === null ? 0 : weather.manual + 1), (v) => { weather.pick(v > 0 ? v - 1 : null, hud.paused); localStorage.setItem('vila.tempo', String(v)); });
  bindSetting('hora', () => Math.min(23.5, Math.round(sky.hours * 2) / 2), (h) => { sky.hours = h; sky.tick(0); });
  bindSetting('relogio', () => (clockStop ? 1 : 0), (v) => { clockStop = !!v; });
  bindSetting('lento', () => (debug.timeScale === SLOW ? 1 : 0), (v) => { debug.timeScale = v ? SLOW : undefined; });
  bindAction('perfPreset', () => {
    setSetting('res', 70); setSetting('ao', 0); setSetting('aa', 1); setSetting('bloom', 0); setSetting('feixes', 0); setSetting('fpsCap', 2);
    hud.say('Modo desempenho ativado (70 % · SMAA · sem AO/bloom)');
  });
  bindAction('dinheiro', () => game.addMoney(10000));
  bindAction('procurado', () => { game.stars = 0; police.clear(); });
  bindAction('estrela', () => game.addWanted(Math.min(5, police.wanted + 1)));   // (game.stars follows police.wanted only while the game runs)
  // god mode (Cheats), the beams (Gráficos), the FPS meter (Ecrã)
  const sync = () => {
    needs.godmode = !!setting('deus');
    beamGain = setting('feixes') ? 0.04 : 0;
    const on = perfUrl || !!setting('fpsMeter');
    if (on && !meter) meter = new PerfMeter();
    meter?.show(on);
  };
  sync();
  onSetting((id) => { if (id === 'deus' || id === 'feixes' || id === 'fpsMeter') sync(); });
  // Gráficos / Ecrã options that apply at once: AO, anti-aliasing, the FPS limit, brightness, resolution
  const taaUrl = new URLSearchParams(location.search).get('taa') !== '0';
  const applyGfx = (id?: string) => {
    if (!id || id === 'ao') post.aoEnabled = !!setting('ao');
    if (!id || id === 'aa') post.taa.enabled = taaUrl && setting('aa') === 0;
    if (!id || id === 'fpsCap') pacer.setCap(FPS_CAPS[setting('fpsCap')] ?? 0);
    if (!id || id === 'brilho') post.tone.exposure = setting('brilho') / 100;
    if (id === 'res' && !resQ) {
      const pr = Math.min(devicePixelRatio, 1.5) * setting('res') / 100;
      renderer.setPixelRatio(pr); post.composer.setPixelRatio(pr);
      renderer.setSize(innerWidth, innerHeight, false); post.setSize(innerWidth, innerHeight);
    }
  };
  applyGfx(); onSetting(applyGfx);
  const camBlend = new CamBlend(), crashCam = new CrashCam();
  /** What drives the camera this frame (camBlend glides when it changes). */
  const camMode = () => fly.on ? 'fly' : riding ? 'bike' : offBike ? 'off' : player.downed ? 'down' : player.active || player.inCarSeq ? 'foot' : 'car';
  /** The outside cameras' zoom (DEFINIÇÕES › Campo de visão) as it is now: eased while the view glides between a
   *  first-person camera and an outside one. */
  let zoomNow = 1;
  const cullShadows = makeShadowCull(scene);
  const mark = (k: number) => { const n = performance.now(); perf.ring[(perf.i & 255) * PERF_N + k] = n - perf.t; perf.t = n; };
  const stamps: Stamp[] = [];
  const lastFoot = new THREE.Vector3();

  let holdLoop = false, smoothRun = 0;
  // Off (4 Dec): the Neutral day tone oversaturated the town (orange skin in the morning) and the cloud shadows
  // blotched it; the day is back to AgX. Kept as knobs: cloud shadow strength, and how much of the day tone to use.
  const cloudShadow = 0;      // how much of the sun a passing cloud takes away
  const dayTone = 0;
  let smoothResolve: (() => void) | null = null;
  const frame = (now: number) => {
    // warmed up and waiting on the loading screen for Enter: hold the game still so the slideshow (zoom, image
    // switches) has the machine to itself; it resumes on the first frame after Enter (shaders already built)
    if (holdLoop || document.hidden) { last = now; requestAnimationFrame(frame); return; }
    // When another window/app has focus, throttle to ~10 fps so the rest of the PC stays responsive.
    if (!document.hasFocus() && !navigator.webdriver && now - last < 100) { requestAnimationFrame(frame); return; }
    if (capture.on && intro) { if (capture.budget <= 0) { last = now; requestAnimationFrame(frame); return; } capture.budget--; }
    else if (!pacer.tick(now)) { requestAnimationFrame(frame); return; }   // not this refresh: keep the frames even
    const workT0 = performance.now();
    if (paceLast) meter?.update(now - paceLast, pacer);
    paceLast = now;
    // after Enter: the first frames wake the paused game up (one ~300 ms) behind the black sheet; lift it after
    // 3 frames in a row under 30 ms
    if (smoothResolve) { if (now - (last || now) < 30) { if (++smoothRun >= 3) { smoothResolve(); smoothResolve = null; } } else smoothRun = 0; }
    let dt = Math.max(0, Math.min(0.1, (now - last) / 1000));   // rAF time can precede the last performance.now()
    if (debug.timeScale) dt *= debug.timeScale;
    if (capture.on && intro) dt = 1 / 30;
    if (hitStop > 0) { hitStop -= dt; dt *= 0.08; }            // a punch connecting: the world nearly stops for a beat
    last = now;
    intro?.update(dt);   // a cutscene playing: it takes the keys before the game reads them
    fps.frames++; fps.acc += dt;
    if (fps.acc >= 1) { fps.value = fps.frames / fps.acc; fps.frames = 0; fps.acc = 0; }

    const inVehicle = !player.active || !!riding;
    if (dealer?.open) { dealer.input(input); moneyHud.update(dt, true); input.endFrame(); requestAnimationFrame(frame); return; }   // the stand's list: the game waits
    if (burger?.open) { burger.input(input, dt); statsHud.update(dt, false); moneyHud.update(dt, true); input.endFrame(); requestAnimationFrame(frame); return; }   // Burger Ranch's menu: same
    if (tele.active) input.suspend();
    const keyM = input.pressed('KeyM'), keyEsc = input.pressed('Escape');
    if (keyEsc && hud.paused && hud.pauseTab === 'set') hud.showPauseTab('map');   // Esc in the settings: back to the map
    else if (keyM || keyEsc) { const tp = riding ? riding.pos : player.active ? player.position() : car.position; hud.togglePause(tp.x, tp.z); }
    if (hud.paused) {
      if (input.pressed('KeyO')) hud.showPauseTab(hud.pauseTab === 'map' ? 'set' : 'map');
      if (hud.pauseTab === 'map') {   // (the settings page reads the keyboard itself: ui/settingsMenu.ts)
        if (input.pressed('Space')) hud.centrePause();
        if (input.pressed('KeyT')) {
          // T on the map: travel to the street nearest the cursor, on foot or in the vehicle you are in
          const c = hud.cursorWorld();
          const mode: TpMode = riding ? 'bike' : player.active ? 'foot' : 'car';
          const from = (riding ? riding.pos : player.active ? player.position() : car.position).clone();
          if (!c) hud.pauseSay('Aponta o rato para um sítio do mapa');
          else if (hud.wanted > 0) hud.pauseSay('Não podes viajar com a polícia atrás de ti');
          else if (player.downed || player.inCarSeq || rider?.busy) hud.pauseSay('Agora não podes viajar');
          else if (Math.hypot(c.x - from.x, c.z - from.z) < 25) hud.pauseSay('Já estás aqui');
          else {
            // in the north (the A22, Castro Marim, the Ponte, Ayamonte) its own roads on its own ground; the town's
            // second (a spot by the seam can be either side)
            const R = Math.max(30, 36 * c.mpp);
            let spot = norte?.inside(c.x, c.z) ? findSpot(norte.world.roads, phys, norte.terrain, c.x, c.z, R, mode) : 'no';
            if (typeof spot === 'string') { const s2 = findSpot(world.roads, phys, terrain, c.x, c.z, R, mode); if (typeof s2 !== 'string' || spot === 'no') spot = s2; }
            if (typeof spot === 'string') hud.pauseSay(spot);
            else {
              hud.togglePause(from.x, from.z);
              document.body.classList.add('tp-fly');
              const sp = spot;
              tele.start(camera, from, sp, norte?.inside(from.x, from.z) ? norte.heightAt(from.x, from.z) : terrain.heightAt(from.x, from.z), sp.y, () => {
                const p = new THREE.Vector3(spot.x, spot.y, spot.z);
                if (mode === 'bike' && riding) riding.place(p, spot.heading);
                else if (mode === 'car') car.teleport(p.setY(spot.y + 1), spot.heading);
                else { player.spawnAt(p, spot.heading); footCam.behind(spot.heading, player.camTarget()); }
              });
            }
          }
        }
      }
    }
    radio.update(dt, inVehicle, hud.paused);
    if (hud.paused) { input.endFrame(); requestAnimationFrame(frame); return; }
    perf.i++; perf.t = performance.now(); perf.ring.fill(0, (perf.i & 255) * PERF_N, (perf.i & 255) * PERF_N + PERF_N);

    // Radio wheel (hold Q). On the motorbike Q leans forward instead.
    // radio volume: - / + (also on the numpad), saved between visits
    const volUp = input.pressed('Equal') || input.pressed('NumpadAdd'), volDown = input.pressed('Minus') || input.pressed('NumpadSubtract');
    if (inVehicle && (volUp || volDown)) {
      const up = volUp;
      radio.setVolume(Math.round((radio.volume + (up ? 0.05 : -0.05)) * 100) / 100);
      hud.say(`Rádio ${Math.round(radio.volume * 100)}%`, 1.2);
    }
    if (input.held('KeyQ') && inVehicle) { // radio wheel: in a car or on a bike
      if (!hud.wheelOpen) { hud.openWheel(radio.index); wheelDX = wheelDY = 0; }
      wheelDX += input.mouseDX; wheelDY += input.mouseDY;
      const step = (input.pressed('KeyD') || input.pressed('ArrowRight') ? 1 : 0) - (input.pressed('KeyA') || input.pressed('ArrowLeft') ? 1 : 0) + Math.sign(input.wheel);
      hud.steerWheel(wheelDX, wheelDY, step);
    } else if (hud.wheelOpen) {
      const pick = hud.closeWheel();
      if (pick !== radio.index) radio.tune(pick);
      else hud.showStation(radio.station);
    }
    if (!radioStarted && inVehicle && (input.held('KeyW') || input.held('ArrowUp'))) { radioStarted = true; if (radio.index < 0) radio.tune(0); }

    // Weapon wheel (hold Tab, on foot): the world slows down while it's open; a quick tap swaps to the last weapon.
    // 1 and 2 pick fists / pistol directly.
    const onFoot = player.active && !riding && !fly.on;
    const swap = (w: WeaponId) => {
      if (w === player.weapon) return;
      lastWeapon = player.weapon; player.setWeapon(w);
      sfx.play('holster', { vol: 0.55 });
    };
    if (onFoot && input.held('Tab')) {
      if (!hud.weaponWheelOpen) { hud.openWeapons(player.weapon, player.ammo, player.reloading, player.suppressed, player.smoking); wwDX = wwDY = 0; wwT = 0; wwMoved = false; wwPageT = 0; }
      // a virtual stick held to a short radius: turning the mouse the other way swings it round at once
      wwT += dt; wwDX += input.mouseDX; wwDY += input.mouseDY; wwMoved = wwMoved || Math.hypot(wwDX, wwDY) > 22;
      const r = Math.hypot(wwDX, wwDY), R = 60;
      if (r > R) { wwDX *= R / r; wwDY *= R / r; }
      // the mouse wheel turns the page (weapons / items), once a notch
      wwPageT -= dt;
      if (input.wheel && wwPageT <= 0) { hud.weaponTab(input.wheel); wwPageT = 0.25; wwMoved = true; wwDX = wwDY = 0; }
      hud.steerWeapons(wwDX, wwDY);
    } else if (hud.weaponWheelOpen) {
      const page = hud.weaponPage, pick = hud.closeWeapons();
      if (page === 1) {
        if (pick === 'cigar') player.useCigar();
        else if (pick === 'binoculars' || (pick && FOOD_SLOTS.some((f) => f.id === pick) && inv.count(pick as FoodSlot) > 0)) { swap('fists'); holdSlot(pick as FoodSlot | 'binoculars'); }
      }
      else if (wwT < 0.2 && !wwMoved) { holdSlot(null); swap(lastWeapon); }
      else if (pick === 'fists' || pick === 'pistol') { holdSlot(null); swap(pick); }
    }
    if (onFoot && !hud.weaponWheelOpen) {
      if (input.pressed('Digit1')) { holdSlot(null); swap('fists'); }
      if (input.pressed('Digit2')) { holdSlot(null); swap('pistol'); }
    }
    if (hud.weaponWheelOpen) dt *= 0.3;

    if (input.pressed('KeyT')) { const p = sky.next(); hud.say(`${p.label} · ${String(Math.floor(sky.hours)).padStart(2, '0')}:${String(Math.floor((sky.hours % 1) * 60)).padStart(2, '0')}`); }
    // Y: Automático, Céu limpo .. Tempestade, round again (the Cheats list's order; kept between visits)
    if (input.pressed('KeyY')) { setSetting('tempo', setting('tempo') + 1); hud.say(weather.manual === null ? `Tempo automático (${weather.name})` : weather.name); }
    if (input.pressed('F9')) { setSetting('ao', setting('ao') ? 0 : 1); hud.say(setting('ao') ? 'AO ligado' : 'AO desligado'); }
    if (input.pressed('KeyV')) { if (riding) rider?.nextView(1); else cam.nextView(); }
    if (input.pressed('KeyZ') && !fly.on) { if (riding) cockpit.bike = !cockpit.bike; else cockpit.toggle(); }   // first person: only in the car / on the bike
    if (input.pressed('KeyB') && !player.active && !riding) car.rightUp();
    if (input.pressed('KeyN')) game.startNextMission();
    if (input.pressed('F8')) game.addWanted(Math.min(5, game.stars + 1));
    // Q on foot: take cover / leave it (Q is the radio only in a car or on a bike)
    if (input.pressed('KeyQ') && player.active && !riding && !player.downed && !fly.on) player.toggleCover(footCam.lookYaw);
    // Ctrl on foot: crouch while held (it can be tapped as fast as you like)
    player.holdCrouch(input.held('ControlLeft', 'ControlRight') && player.active && !riding && !player.downed && !fly.on && !hud.wheelOpen);
    dealer?.update(onFoot && !player.downed ? player.position() : null, () => input.pressed('KeyE'));   // E at SULDRIVE's door
    burger?.update(dt, onFoot && !player.downed ? player.position() : null, () => input.pressed('KeyE'));   // E at Burger Ranch's till
    doorPrompt.show(updateDoors(dt, onFoot && !player.downed && !hud.paused ? player.position() : null, () => input.pressed('KeyE')));   // E opens / shuts doors (Rua Reinaldo 15)
    if (input.pressed('KeyF') && !player.downed) {
      if (player.inCover) player.exitCover();   // F in cover: out of cover, then the car / bike as usual (QA: F did nothing)
      const pp = player.position();
      let near: Bike | null = null, nd = 3;
      if (player.active) for (const b of bikes) { const d = b.pos.distanceTo(pp); if (d < nd) { nd = d; near = b; } }
      if (riding) leaveBike(riding, false);
      else if (bikeWalk) { /* already walking up to a bike */ }
      else if (near && nd < pp.distanceTo(car.position) && player.rig) {
        // Diogo 5 Dec: no get-on animation for now, straight onto the seat (the walk-up + mount come back later:
        // bikeWalk / Rider.mountBike(b, true) are kept). bikeSpot still picks the side he gets off on.
        bikeSpot(near);
        getOnBike(near);
      } else if (player.inCarSeq || rider?.busy) {
        // getting in / out already: F does nothing until it's done
      } else if (!player.active) {
        if (Math.abs(car.speed) < 3 && car.upright) {
          // straight out beside the driver's door (the get-in / get-out animation is scrapped for now, Diogo 7 Dec;
          // player.exitCar / enterCar stay for later)
          player.spawnAt(car.root.localToWorld(new THREE.Vector3(1.7, 0, 0.1)), car.heading);
          footCam.behind(car.heading, player.camTarget());
        } else {
          const cp = car.position;
          player.spawnAt(new THREE.Vector3(cp.x + 1.8, cp.y, cp.z), car.heading);
          footCam.behind(car.heading, player.camTarget());
        }
      } else {
        if (pp.distanceTo(car.position) < 4.5) {
          player.seatIn(car.root);   // straight in (no get-in animation for now)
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

    if (input.pressed('KeyG')) {
      fly.on = !fly.on;
      if (fly.on) {
        fly.pos.copy(camera.position);
        const d = camera.getWorldDirection(new THREE.Vector3());
        fly.yaw = Math.atan2(d.x, d.z); fly.pitch = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1));
      }
      hud.say(fly.on ? 'Voo livre · WASD · rato · Espaço/C subir/descer · Shift rápido · G sair' : 'Voo livre desligado');
    }

    // W / S while getting in: straight into the seat
    if (player.inCarSeq && !player.active && input.held('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown')) player.skipCarSeq();
    const drive = (hud.wheelOpen || player.active || player.inCarSeq || fly.on || riding)
      ? { throttle: 0, brake: 0, steer: 0, handbrake: false, tuck: false }
      : {
          throttle: input.held('KeyW', 'ArrowUp') ? 1 : 0,
          brake: input.held('KeyS', 'ArrowDown') ? 1 : 0,
          steer: input.steer(),
          handbrake: input.held('Space'),
          tuck: input.held('ShiftLeft', 'ShiftRight'),
        };
    if (intro?.active) Object.assign(drive, intro.drive);
    // Weapons. Pistol: right mouse aims over the shoulder (the dot in the middle of the screen is where the bullet
    // goes), left mouse fires (from the hip when not aiming). Fists: left mouse punches.
    const armed = onFoot && player.weapon === 'pistol' && !hud.weaponWheelOpen;
    // R reloads and X screws the suppressor off / back on: whole moves that take the aim down until they're done
    if (armed && input.pressed('KeyR')) player.startReload();
    if (armed && input.pressed('KeyX')) player.toggleSuppressor();
    footCam.aiming = armed && input.aiming && !player.busy;
    footCam.armed = onFoot && player.weapon === 'pistol';
    footCam.low = THREE.MathUtils.clamp(player.crouchCam, 0, 1);
    let onPed = false;
    {
      const cd = camera.getWorldDirection(new THREE.Vector3());
      // the aim ray starts level with the player: nothing between the camera and the player counts
      const pp = player.position();
      const o = camera.position.clone().addScaledVector(cd, Math.max(0, pp.setY(pp.y + 1.4).sub(camera.position).dot(cd)));
      const h = onFoot ? trace(o, cd, 300) : null;
      onPed = h?.kind === 'ped';
      if (debug.aimAt) {   // tests: aim at a fixed point whatever the camera does
        const at = new THREE.Vector3().fromArray(debug.aimAt), from = player.position(); from.y += 1.45;
        player.aim(armed && input.aiming, at.clone().sub(from).normalize(), at);
      } else player.aim(armed && input.aiming, cd, h ? h.point : o.addScaledVector(cd, 300));
    }
    // held items: left click eats / drinks; the binoculars come up while the right button is held
    player.scoping = onFoot && heldSlot === 'binoculars' && input.aiming && !hud.weaponWheelOpen && !hud.paused;
    if (onFoot && heldSlot && heldSlot !== 'binoculars' && input.mouseDown && !hud.weaponWheelOpen) {
      const s = heldSlot;
      player.useHeld(() => { const e = inv.take(s); if (e) needs.consume([e.part]); holdSlot(inv.count(s) > 0 ? s : null); });
    } else if (armed && input.mouseDown) player.pull();
    else if (onFoot && player.weapon === 'fists' && !heldSlot && input.mouseDown && !hud.weaponWheelOpen) {
      // a ball at the feet or in the hands takes the click (a pass / a charged shot, a basketball shot); otherwise a
      // punch, the hit coming back through player.onStrike when the fist lands
      if (!balls.press(ballMe(), camera.getWorldDirection(new THREE.Vector3()))) player.punch();
    }
    // Space in a fist fight (a fighter squared up within 2.5 m, or mid-combo): dodge instead of jumping
    let space = input.pressed('Space');
    // with the ball at his feet Space is a skill move (the moves read it), not a jump
    sportSpace = space;
    if (space && onFoot && player.weapon === 'fists' && balls.wantsSpace) space = false;
    const fighter = onFoot && player.active ? peds.fighterNear(player.position(), 2.5) : null;
    if (space && onFoot && player.weapon === 'fists' && (fighter || player.inCombo || player.inDodge)) {
      // twice quickly: the evade roll (Arkham), else the dodge
      const nowS = performance.now();
      if (nowS - lastFightSpace < 350 ? player.evade(fighter?.pos ?? null) : player.dodge(fighter?.pos ?? null, (input.held('KeyD', 'ArrowRight') ? 1 : 0) - (input.held('KeyA', 'ArrowLeft') ? 1 : 0))) space = false;
      lastFightSpace = nowS;
    }
    // right click with fists: the counter
    if (onFoot && player.weapon === 'fists' && !heldSlot && input.aiming && !fightAimPrev) player.counter();
    fightAimPrev = input.aiming;
    // a jab that lands (or would) out of reach while dodging still counts as slipped
    if (fighter && player.dodging && fighter.punchHit && fighter.punchT >= 0.22 && fighter.punchT < 0.3) player.dodged();
    const walk = player.active && !hud.wheelOpen && !fly.on
      ? {
          forward: (input.held('KeyW', 'ArrowUp') ? 1 : 0) - (input.held('KeyS', 'ArrowDown') ? 1 : 0),
          right: (input.held('KeyD', 'ArrowRight') ? 1 : 0) - (input.held('KeyA', 'ArrowLeft') ? 1 : 0),
          sprint: input.held('ShiftLeft', 'ShiftRight'),
          jump: space,
          walk: input.held('AltLeft', 'AltRight', 'CapsLock'),
          camYaw: footCam.lookYaw,
        }
      : null;
    // walking up to a bike: steer the on-foot walk to its left side (a slower walk for the last metre); turning
    // away / backing off (S, A, D) or anything knocking him over cancels it; stuck or there -> get on
    if (bikeWalk) {
      const bw = bikeWalk, me = player.position();
      const d = new THREE.Vector3(bw.spot.x - me.x, 0, bw.spot.z - me.z), dist = d.length();
      bw.t += dt;
      if (dist < bw.best - 0.01) { bw.best = dist; bw.stall = 0; } else bw.stall += dt;
      const cancel = !player.active || player.downed || riding || (walk && (walk.forward < 0 || walk.right !== 0));
      if (cancel) bikeWalk = null;
      else if (dist < 0.22 || bw.stall > 0.35 || bw.t > 4) { bikeWalk = null; getOnBike(bw.b); }
      else if (walk) { walk.forward = 1; walk.right = 0; walk.sprint = false; walk.jump = false; walk.walk = dist < 1.2; walk.camYaw = Math.atan2(d.x, d.z); }
    }
    const bikeIn = riding && !hud.wheelOpen && !fly.on && !rider?.busy
      ? {
          thr: input.held('KeyW', 'ArrowUp'), brk: input.held('KeyS', 'ArrowDown'),
          st: input.steer(),
          // Shift + W = wheelie, Shift + S = stoppie (same modifier for both)
          back: input.held('ShiftLeft', 'ShiftRight') && !input.held('KeyS', 'ArrowDown'), frontLean: input.held('ShiftLeft', 'ShiftRight') && input.held('KeyS', 'ArrowDown'), hand: input.held('Space'),
        }
      : {};
    const target = () => riding ? riding.pos : player.active ? player.position() : car.position;
    // A Space press lasts one frame, but the player only updates on the 60 Hz physics steps: at high frame
    // rates most frames have no step, so hold the press until a step has used it.
    if (walk?.jump) jumpLatch = true;
    if (!walk) jumpLatch = false;
    player.handsFull = !!balls.hands || balls.busy;
    // on a pitch or a court he runs like a player (quicker), with his hands free; the moves read the mouse, A/D and
    // the camera
    {
      const pp = player.mesh.position, sporty = player.active && player.weapon === 'fists' && !hud.wheelOpen;
      balls.input({
        fire: sporty && input.fireHeld, alt: sporty && input.aiming, space: sporty && sportSpace, sprint: input.held('ShiftLeft', 'ShiftRight'),
        fwd: (input.held('KeyW', 'ArrowUp') ? 1 : 0) - (input.held('KeyS', 'ArrowDown') ? 1 : 0),
        side: (input.held('KeyD', 'ArrowRight') ? 1 : 0) - (input.held('KeyA', 'ArrowLeft') ? 1 : 0),
        camDir: camera.getWorldDirection(new THREE.Vector3()), boost: sporty && onPitch(pp.x, pp.z) ? 1.18 : 1,
      });
      const m = balls.meter;
      hud.meter(m ? m.v : null, m ? { zone: m.zone, label: m.label, color: m.color } : {});
      hud.sportHint(player.active ? balls.hint : null);
    }
    mark(0);
    beachRamps?.place();   // once: the ramps go onto the beach collider (rays see it only after a physics step)
    const alpha = phys.step(dt, (h) => {
      car.drive(drive, h);
      police.drive(target(), h);
      if (walk) { walk.jump = jumpLatch; player.step(walk, h); jumpLatch = false; }
      for (const b of bikes) b.update(h, b === riding ? bikeIn : null);
      peds.prePhysics(h);
      breakables.step(h);
      balls.step(h, ballMe());
    });
    mark(1);
    breakables.update();
    car.sync(alpha);
    player.sync(alpha);
    // The shot, once the arms are up: sound, flash, the case out of the port, the view kicks, the bullet goes from
    // the muzzle to the aim point and stops at the first person or solid on the way. People nearby run.
    let fired = false;
    {
      const shot = player.takeShot();
      if (shot === 'dry') sfx.play('dry_fire', { vol: 0.7 });
      else if (shot) {
        fired = true;
        const sup = player.suppressed;
        if (sup) sfx.play('pistol_shot_suppressed', { vol: 0.95, rate: 0.96 + Math.random() * 0.08 });
        else sfx.play('pistol_shot', { vol: 0.9, rate: 0.95 + Math.random() * 0.1 });
        wfx.muzzleFlash(shot.from, shot.dir, sup);
        const ax = player.gunAxes();
        if (ax) wfx.eject(ax.port, ax.right, ax.up, ax.fwd.negate(), player.position().y);
        footCam.kick(0.016 + Math.random() * 0.008, (Math.random() - 0.5) * 0.01);
        const h = trace(shot.from, shot.dir, 150);
        if (h && h.ped < 0 && car.shootAt(h.point, shot.dir)) sfx.play('impact_2', { at: h.point, vol: 0.8, rate: 0.6 });   // tyre burst
        else if (h) { wfx.impact(h, shot.dir); if (h.ped >= 0 && peds.shoot(h.ped, shot.dir, h.point)) hud.killMark(); }
        peds.panic(player.position(), sup ? 18 : 40);   // suppressed: only people close by hear it
        if (police.wanted === 0) police.crime(1);
      }
    }
    wfx.update(dt);
    if (onFoot) hud.weaponHud(dt, { weapon: player.weapon, aiming: player.aimingNow, onPed, ammo: player.ammo, reloading: player.reloading, used: fired });
    else hud.weaponHudOff();
    for (const b of bikes) { b.interp(alpha); if (b.audio) { b.audio.setSpeed?.(b.speed()); b.audio.setPose?.(b.root.position, camera, b === riding && cockpit.bike && !!rider && !rider.busy); } }   // engine sound: wind / tyres by speed, heard from where the bike is (in the helmet view: straight, centred)
    // the car's lamps: on by themselves from dusk (the darker parts too, not only at night); L switches them yourself
    // (H was theirs until 8 Dec 2026: H is now the Logical Inconsistencies screenshot)
    if (input.pressed('KeyL') && !player.active && !riding) { headAuto = false; car.headOn = !car.headOn; }
    if (input.pressed('KeyH')) inconsistency.request();
    if (headAuto) car.headOn = nightUniforms.uNight.value > 0.06;
    // the car's engine (the bikes' engine player with the inline-6 loops), while you drive it
    {
      const driving = !player.active && !player.inCarSeq && !riding && !fly.on;
      carAudio.setRunning(driving);
      if (driving) {
        if (car.gear !== carGear) { carAudio.shift(car.gear - carGear); carGear = car.gear; }
        const gas = intro?.active ? intro.drive.throttle > 0.05 : input.held('KeyW', 'ArrowUp');   // the cutscene drives with no keys held
        carAudio.update(car.rpm, gas || car.burnHeat > 0 ? 1 : 0, car.gear, false);
        carAudio.setSpeed(car.speed); carAudio.setPose(car.root.position, camera, cockpit.on);
      }
    }
    if (riding && rider) {
      if (rider.mounted !== riding) rider.mountBike(riding, false);   // no get-on animation for now (Diogo 5 Dec)
      riding.root.updateMatrixWorld(true);
      rider.animateRider(riding, dt, bikeIn);
    } else if (offBike && rider) {
      offBike.root.updateMatrixWorld(true);
      rider.animateRider(offBike, dt, {});
    }
    skids.update(car, dt, camera, spray.k);
    player.tickSeated(dt);
    police.playerOnFoot = player.active && !riding;
    police.update(dt, target());
    const muffle = !player.active && !riding ? (cam.view === 2 ? 1 : 0.5) : 0;   // in a car: heard through the glass
    weather.update(dt, muffle);
    // the car's tail lights light the rain behind it and shine red in the wet street (rain.ts tails): on at night
    // (as the car's own lamps, carModel.ts), the brake lights brighter; nothing when the car is far away
    {
      const near = car.position.distanceToSquared(camera.position) < 90 * 90;
      const k = near ? (sky.preset.night > 0.3 ? 0.8 : 0) + 3 * car.brakeLights : 0;   // (a street lamp is ~40)
      rain.tails.forEach((t, i) => { car.tailLight(i ? -1 : 1, t.p); t.c.set(1, 0.035, 0.015).multiplyScalar(k * tailGain); });
    }
    rain.update(dt, camera.position);
    fpGlass.update(dt, rain, !player.active && !riding, sky.preset.night);
    needs.update(dt);
    statsHud.update(dt, input.held('Tab'));   // hold Tab: health, hunger, thirst
    moneyHud.update(dt, input.held('Tab'));   // and the money
    updateSkyLight(sky.sun, sky.sun.intensity > 0.4, THREE.MathUtils.lerp(0.07, sky.look.bounce, sky.toneK * dayTone));
    // cloud shadows drift over the town by day (~4.5 m/s from the west-southwest); none at night or under the rain lid
    const cl = skyLightUniforms.uSLCloud.value;
    cl.x = sky.dayK * (1 - sky.overcast) * cloudShadow; cl.y = -now * 0.0042; cl.z = -now * 0.0016;
    // sun shafts: only the real sun (not the moon), by how bright it is
    post.setDay(sky.dayK, sky.toneK * dayTone);
    post.sunRays(skyLightUniforms.uSLL.value, sky.dayK * THREE.MathUtils.smoothstep(sky.sun.intensity, 0.4, 2.0));
    rain.sound.update(dt, rain.intensity, !player.active && !riding, !player.active && !riding && cam.view === 2);
    ambience.update(dt, camera.position, { night: sky.preset.night, golden: sky.preset.gold ?? 0, rain: rain.intensity, wind: rain.wind, muffle });
    // Road reflections only when they show: in the rain (the water reflects through its own mirror).
    if ((ssrCheck -= dt) <= 0) {
      ssrCheck = 0.5;
      post.ssr.enabled = false;   // SSR blacked out the frame in rain (and re-drew the town): wet look comes from the ground shaders
    }
    // Overcast while it rains: no sun or shadows, grey clouds and flat light, thick haze (rain.ts).
    sky.tick(clockStop ? 0 : dt);
    rain.weather(weather.light());   // (and a lightning flash)
    spray.update(dt, camera.position, sky.sun, car, traffic.cars, bikes);
    const beamK = BEAMS ? rain.intensity * THREE.MathUtils.smoothstep(sky.preset.night, 0.25, 0.6) : 0;
    post.beams.strength = beamK * beamGain; post.beams.enabled = beamK * beamGain > 1e-4;
    // Bloom: only the sun and true highlights by day; lamps, windows and the moon glow at night.
    post.bloom.enabled = !!setting('bloom');
    post.bloom.threshold = THREE.MathUtils.lerp(5.0, 1.6, sky.preset.bloom);
    post.bloom.strength = THREE.MathUtils.lerp(0.28, 0.5, sky.preset.bloom) * (1 - 0.45 * rain.intensity);   // softer in the rain (headlights glared)

    const activePos = target();
    const activeHeading = riding ? riding.h : player.active ? player.mesh.rotation.y : car.heading;
    const activeKmh = riding ? ((riding as unknown as { air?: boolean }).air ? Math.hypot(riding.vel.x, riding.vel.y) : Math.abs(riding.speed())) * 3.6 :   // in the air: true ground speed (the heading reading dropped when yawed)
      player.active ? 0 : Math.abs(car.speed) * 3.6;
    traffic.update(dt, activePos);
    // A car into the player on foot (a police car, or his own car rolling): knocked down, GTA-style; the car's
    // footprint as an oriented box, any speed over ~15 km/h.
    if (player.active && !wasOnFoot) onFootT = 0;
    wasOnFoot = player.active; onFootT += dt;
    if (player.active && !riding && !player.downed) {
      const me = player.position();
      for (const c of onFootT > 1.5 ? [...police.cars, car] : police.cars) {   // (just out of his own rolling car: not hit by it)
        const lv = c.body.linvel(), sp = Math.hypot(lv.x, lv.z);
        if (sp < 4) continue;
        const lp = c.root.worldToLocal(me.clone().setY(me.y + 0.9));
        // the body box (0.92 x 2.05 half-size) + the player's capsule (0.32) + a step of travel: the player's capsule is
        // kinematic, an immovable wall to the car, so the car stops just short of an exact body-box test
        const toward = lv.x * (me.x - c.root.position.x) + lv.z * (me.z - c.root.position.z) > 0;
        if (toward && Math.abs(lp.x) < 1.45 && Math.abs(lp.z) < 2.75 && lp.y > -1.2 && lp.y < 1.8) {
          player.knockDown(new THREE.Vector3(lv.x * 0.8, Math.min(2.4, sp * 0.12), lv.z * 0.8), true, { kind: 'car' });
          break;
        }
      }
    }
    peds.playerDown = player.downed;
    peds.playerFoot = player.active && !riding && !player.downed ? { vel: player.groundVel } : null;
    // vehicle footprints for who gets hit: bike ~0.9 x 2.1 m, car ~2.0 x 4.6 m (peds.ts inVeh)
    if (riding) peds.update(dt, activePos, Math.abs(riding.speed()), riding.pos, new THREE.Vector3(riding.vel.x, 0, riding.vel.y), { hw: 0.42, hl: 1.05, fx: Math.sin(riding.h), fz: Math.cos(riding.h) });
    else {
      const lv = car.body.linvel(), q = car.body.rotation();
      const fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y), fl = Math.hypot(fx, fz) || 1;
      peds.update(dt, activePos, Math.abs(car.speed), player.active ? undefined : car.position, new THREE.Vector3(lv.x, lv.y, lv.z), { hw: 1.0, hl: 2.3, fx: fx / fl, fz: fz / fl });
    }
    game.stars = police.wanted;
    game.update(dt, activePos, activeKmh, () => {
      if (riding) leaveBike(riding, false);
      car.teleport(spawn.pos, spawn.heading);
      player.seatIn(car.root);
      police.clear();
    });

    // Into the river: sink, then put the car back where it last was on a road.
    const p = car.position;
    if ((terrain.isWater(p.x, p.z) || ponta?.isWater(p.x, p.z) || norte?.terrain.isWater(p.x, p.z)) && p.y < WATER_LEVEL + 0.4) {
      if ((sinkTimer += dt) > 1.6) { car.teleport(lastSafe.pos, lastSafe.heading); sinkTimer = 0; hud.say('Ao Guadiana. Carro de volta à estrada.'); }
    } else sinkTimer = 0;
    // The motorbike into the river: back to where it last was on a street.
    if (riding) {
      const bp = riding.pos;
      if ((terrain.isWater(bp.x, bp.z) || ponta?.isWater(bp.x, bp.z) || norte?.terrain.isWater(bp.x, bp.z)) && bp.y < WATER_LEVEL + 0.5) {
        if (bikeSafe) { riding.place(bikeSafe.pos, bikeSafe.h); hud.say('Ao Guadiana. Mota de volta à estrada.'); }
      } else if (safeTimer + dt > 1.5 && Math.abs(riding.speed()) > 2 && riding.crash <= 0 && streets.nearest(bp.x, bp.z, 4)) bikeSafe = { pos: bp.clone().setY(bp.y + 0.3), h: riding.h };
    }
    if ((safeTimer += dt) > 1.5) {
      safeTimer = 0;
      if (car.upright && Math.abs(car.speed) > 2 && !terrain.isWater(p.x, p.z) && streets.nearest(p.x, p.z, 4)) lastSafe = { pos: p.clone().setY(p.y + 0.5), heading: car.heading };
    }

    if (fly.on) {
      fly.yaw -= input.mouseDX * 0.0025;
      fly.pitch = THREE.MathUtils.clamp(fly.pitch - input.mouseDY * 0.0025, -1.5, 1.5);
      const f = new THREE.Vector3(Math.sin(fly.yaw) * Math.cos(fly.pitch), Math.sin(fly.pitch), Math.cos(fly.yaw) * Math.cos(fly.pitch));
      const r = new THREE.Vector3(-Math.cos(fly.yaw), 0, Math.sin(fly.yaw));
      const sp = (input.held('ShiftLeft', 'ShiftRight') ? 120 : 25) * dt;
      if (input.held('KeyW', 'ArrowUp')) fly.pos.addScaledVector(f, sp);
      if (input.held('KeyS', 'ArrowDown')) fly.pos.addScaledVector(f, -sp);
      if (input.held('KeyD', 'ArrowRight')) fly.pos.addScaledVector(r, sp);
      if (input.held('KeyA', 'ArrowLeft')) fly.pos.addScaledVector(r, -sp);
      if (input.held('Space')) fly.pos.y += sp;
      if (input.held('KeyC')) fly.pos.y -= sp;
      fly.pos.y = Math.max(fly.pos.y, terrain.heightAt(fly.pos.x, fly.pos.z) + 0.5);
      camera.position.copy(fly.pos);
      camera.lookAt(fly.pos.clone().add(f));
      if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); }
    } else if (riding && rider && !debug.cam) {
      if (!hud.wheelOpen) rider.look(input.mouseDX, input.mouseDY);
      if (input.wheel && !hud.wheelOpen) rider.nextView(input.wheel);
      rider.bikeCam(dt, riding, riding.speed(), !hud.wheelOpen && input.held('KeyW', 'ArrowUp'));
      if (cockpit.bike && !rider.busy) cockpit.helmet(dt, riding, { mouseDX: hud.wheelOpen ? 0 : input.mouseDX, mouseDY: hud.wheelOpen ? 0 : input.mouseDY });
    } else if (offBike && rider && !debug.cam) {
      footCam.look(input.mouseDX, input.mouseDY, 0);
      footCam.update(rider.mounted ? offBike.pos.clone().setY(offBike.pos.y + 1.45) : player.camTarget(), dt);
    } else if ((player.active || player.inCarSeq) && !debug.cam) {
      if (hud.weaponWheelOpen) footCam.look(0, 0, 0);
      else if (player.scopeW >= 0.99) { const k = scopeFov / 56; footCam.look(input.mouseDX * k, input.mouseDY * k, 0); scopeFov = THREE.MathUtils.clamp(scopeFov * (1 + input.wheel * 0.15), 4, 40); }
      else footCam.look(input.mouseDX, input.mouseDY, hud.wheelOpen ? 0 : input.wheel);
      // a fist fight: the fight framing, the man last struck at kept in view
      footCam.fight = player.weapon === 'fists' && !!player.fightFoe; footCam.focus = footCam.fight ? player.fightFoe : null;
      footCam.update(player.camTarget(), dt);
      // the binoculars: the view from the eyes along the camera's line, zoomed (the wheel: in / out)
      const cd = camera.getWorldDirection(new THREE.Vector3());
      player.scopeDir.copy(cd); player.scopeYaw = player.scoping ? Math.atan2(cd.x, cd.z) : null;
      const scoped = player.scopeW >= 0.99 && player.scoping;
      binocEl.classList.toggle('on', scoped); document.body.classList.toggle('scoped', scoped);
      if (scoped) {
        const eye = player.camTarget().clone(); eye.y += 0.05;
        camera.position.copy(eye.addScaledVector(cd, 0.35)); camera.lookAt(camera.position.clone().add(cd));
        camera.fov = scopeFov; camera.updateProjectionMatrix();
      }
    } else {
      if (!cockpit.on) cam.look(input.mouseDX, input.mouseDY);
      if (!hud.wheelOpen && !cockpit.on) cam.zoomBy(input.wheel);
      if (debug.cam) { camera.position.fromArray(debug.cam.pos); camera.lookAt(new THREE.Vector3().fromArray(debug.cam.look)); camera.fov = debug.cam.fov ?? 60; camera.updateProjectionMatrix(); }
      else cam.update(player.active ? player.mesh : car.root, player.active ? 0 : car.speed, dt, input.held('KeyC') && !cockpit.on, !player.active && !hud.wheelOpen && input.held('KeyW', 'ArrowUp'));
    }
    cockpit.update(dt, { lookBack: input.held('KeyC'), mouseDX: hud.wheelOpen ? 0 : input.mouseDX, mouseDY: hud.wheelOpen ? 0 : input.mouseDY }, !debug.cam && !fly.on && !riding);
    // (first person: the stretched neck under the hidden head, dithered away round the camera)
    PLAYER_NEAR_CUT.value = cockpit.headOff ? 0.18 : 0;
    // DEFINIÇÕES > Campo de visão: a zoom on top of the outside cameras' lenses (62° = as designed); not in the
    // binoculars, and not in first person (car, helmet: their own lens, › Campo de visão (1.ª pessoa), sim/cockpit.ts;
    // zoomed out they showed past the cabin, zoomed in only the dash). Straight there on a cut (Z), eased in a glide.
    {
      const fp = (cockpit.on && !fly.on && !debug.cam) || cockpit.helmetLive;
      const zw = (player.scopeW >= 0.99 && player.scoping) || fp ? 1 : Math.tan(THREE.MathUtils.degToRad(31)) / Math.tan(THREE.MathUtils.degToRad(setting('fov') / 2));
      zoomNow = camBlend.gliding(camMode()) ? zoomNow + (zw - zoomNow) * (1 - Math.exp(-dt * 7)) : zw;
      if (Math.abs(camera.zoom - zoomNow) > 1e-4) { camera.zoom = zoomNow; camera.updateProjectionMatrix(); }
    }
    if (tele.active) { tele.update(dt, camera); if (!tele.active) document.body.classList.remove('tp-fly'); }
    crashCam.update(camera, !riding && !fly.on && !debug.cam && player.downed ? player.camTarget().setY(player.camTarget().y - 0.55) : null, dt);   // thrown off: the crash camera
    intro?.camera(dt);   // a cutscene: its camera over the game's (the game's still ran, so the cockpit keeps the driver posed)
    if (intro?.active) post.bloom.strength *= intro.bloomK;   // and less bloom when it looks into the headlights
    // the aim, from where the view looks now (after the camera moved): the gun stays put on the screen in a flick
    if (player.active) {
      camera.updateMatrixWorld();
      player.aimFrame(debug.aimAt || debug.cam ? null : { dir: camera.getWorldDirection(new THREE.Vector3()), pos: camera.position });
    }
    // the balls where their bodies are; a held one in the hands (from the drawn body: position and heading)
    balls.update({ pos: player.mesh.position, yaw: player.mesh.rotation.y, active: player.active, free: true });
    player.ballHands(balls.hands);
    mark(2);
    sky.follow(fly.on ? fly.pos : activePos);
    // slow, lazy river; choppy and quicker in a storm (time integrated so the ripples never jump)
    waterT += Math.min(dt, 0.1) * 0.3 * (1 + 1.3 * rain.storm + 0.3 * rain.intensity);
    waterUniforms.uTime.value = waterT;
    water.material.uniforms.distortionScale.value = 2.2 + 3.2 * rain.storm + 0.8 * rain.intensity;
    shore?.update(now / 1000);
    updateWaterSun(water, sky.sun);
    trees.update(now / 1000, camera);
    treeUniforms.uWind.value.z *= 1 + 0.9 * rain.storm;   // the storm bends the trees and palms harder
    // What presses on the grass and the bushes: feet, wheels and car bodies near the player.
    {
      stamps.length = 0;
      const pp = player.active && !riding ? player.position() : null;
      if (pp) {
        const vx = (pp.x - lastFoot.x) / Math.max(dt, 1e-3), vz = (pp.z - lastFoot.z) / Math.max(dt, 1e-3), sp = Math.hypot(vx, vz);
        stamps.push({ x: pp.x, z: pp.z, r: 0.55, s: 0.95, dx: sp > 0.3 ? (vx / sp) * Math.min(1, sp / 4) : 0, dz: sp > 0.3 ? (vz / sp) * Math.min(1, sp / 4) : 0 });
        lastFoot.copy(pp);
      }
      const box = (x: number, z: number, h: number, speed: number, hw: number, hl: number) =>
        stamps.push({ x, z, r: hw, hl, s: 1, dx: Math.sin(h) * (speed < 0 ? -1 : 1), dz: Math.cos(h) * (speed < 0 ? -1 : 1) });
      box(car.position.x, car.position.z, car.heading, car.speed, 0.95, 2.25);
      for (const b of bikes) box(b.pos.x, b.pos.z, b.h, b === riding ? riding.speed() : 0, 0.3, 1.0);
      const ref = activePos;
      for (const tc of traffic.cars) if (Math.abs(tc.pos.x - ref.x) < 22 && Math.abs(tc.pos.z - ref.z) < 22) box(tc.pos.x, tc.pos.z, tc.heading, tc.speed, 0.95, 2.25);
      for (const p of peds.list) {
        if (Math.abs(p.pos.x - ref.x) > 18 || Math.abs(p.pos.z - ref.z) > 18 || !p.mesh.visible) continue;
        const sp = Math.hypot(p.vel.x, p.vel.z);
        stamps.push({ x: p.pos.x, z: p.pos.z, r: 0.42, s: 0.85, dx: sp > 0.2 ? p.vel.x / sp * 0.6 : 0, dz: sp > 0.2 ? p.vel.z / sp * 0.6 : 0 });
      }
      stamps.sort((a, b) => Math.hypot(a.x - ref.x, a.z - ref.z) - Math.hypot(b.x - ref.x, b.z - ref.z));
      vegInteract.update(dt, camera.position, ref, stamps);
      grass?.update(camera);
      verges?.update(camera);
      westPark?.update(camera);
      shrubs?.update(camera);
      ponta?.update(camera);
    }
    mark(3);
    life.update(camera.position);
    built.relief.update(camera, renderer.domElement.height);
    updateDistanceCull(camera.position);
    // See-through double-sided materials (fence nets, parasols, landmark glass) are drawn by three.js in two passes,
    // back faces then front, flagging the material needsUpdate in between: its shader was re-derived twice per object
    // every frame (~800 getProgram a frame). For these thin surfaces one pass looks the same. Cars and bikes keep two
    // passes (closed glass). Re-checked every ~10 s for things loaded later.
    if ((singlePassT -= dt) <= 0) { singlePassT = 10; singlePass(); }
    syncSplitMaterials();
    // the town seen from far off (from 750 m outside its box, back at 650: Castro Marim, the A22, Ayamonte): its
    // ground one coarse mesh, every 4th row and column of the 2 m grid, one draw for 238
    {
      const tb = terrain.box, cx = camera.position.x, cz = camera.position.z;
      const out = farTown.on ? Math.max(tb.minx - cx, cx - tb.maxx, tb.minz - cz, cz - tb.maxz) : 0;
      nearCoarse = out > (nearCoarse ? 650 : 750);
      if (nearFar.visible !== nearCoarse) { nearFar.visible = nearCoarse; nearMesh.visible = !nearCoarse; }
    }
    lamps.update(camera, sky.preset.night);
    ponte?.update(camera, sky.preset.night);
    landmarks.update(now / 1000, { camera, pos: activePos, onFoot, keep: churchKeep });
    cullShadows(now / 1000, activePos);
    mark(4);
    const street = streets.nearest(activePos.x, activePos.z);
    const camDir = camera.getWorldDirection(new THREE.Vector3());
    // gear + revs for the speedometer (bike: its own drivetrain; car: its gearbox, ~7,000 rpm red)
    const tachO = riding ? { gear: riding.speed() < -0.3 && !(riding as unknown as { _bumpT?: number })._bumpT ? 'R' : String(riding.gear || 1), rpm: riding.rpm || 0, red: (riding as unknown as { P?: { red?: number } }).P?.red ?? 11000 }
      : !player.active ? { gear: car.speed < -0.5 ? 'R' : String(car.gear || 1), rpm: car.rpm || 0, red: 7000 } : {};
    hud.update(dt, activePos.x, activePos.z, activeHeading, activeKmh, street?.name ?? null, { view: Math.atan2(camDir.x, camDir.z), vehicle: !!riding || !player.active, ...tachO });

    // The scene's world matrices once per frame, here, before every pass: three.js otherwise redoes the whole scene
    // (5,600 objects, ~0.4 ms) on each render() of it: the river mirror, the shadow map, the main view, the TAA
    // velocity pass (~1.5-2 ms of CPU a frame for nothing; perf 4 Dec, Diogo: 'no chops at all')
    mark(5);
    if (scene.matrixWorldAutoUpdate) scene.matrixWorldAutoUpdate = false;
    scene.updateMatrixWorld();
    lightPool.update(camera.position);
    mark(6);
    camBlend.update(camera, camMode(), dt);   // glide, don't cut, when the camera changes hands (core/camBlend.ts)
    // the sun's shadow map every other frame, and only for the main view (perf 7 Dec: ~340 draw calls a frame, the
    // CPU's submission is what bounds the town; 60-120 Hz shadows at 120-240 fps read the same). The mirror and the
    // cockpit mirror draw with the last one.
    if (renderer.shadowMap.autoUpdate) renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = false;
    water.userData.prerender?.(renderer, camera);   // river mirror first, outside the main render (water.ts)
    cockpit.prerender(renderer);                     // and the rear-view mirror in first person
    mark(7);
    renderer.shadowMap.needsUpdate = (warmFrames & 1) === 0;
    post.render(dt);
    inconsistency.afterRender();   // H's screenshot, right after the frame is drawn
    if (capture.on && intro) capture.frames++;
    mark(8);
    input.endFrame();
    pacer.done(performance.now() - workT0);
    requestAnimationFrame(frame);
    warmFrames++;
  };
  // The REAL game loop starts behind the loading screen and runs ~60 frames before 'Pronto': shaders and
  // buffers that only the running game touches (grass / trample / height painters, HUD, player + rider,
  // physics first contacts) used to compile and upload synchronously on the first frames after you clicked in
  // (75-360 ms each, ~5 s of stutter). Now they do it here, out of sight.
  let warmFrames = 0;
  requestAnimationFrame(frame);
  // the church interior too (its build yields a frame between steps, so it runs alongside the warm-up)
  const tChurch = performance.now();
  const churchReady = landmarks.church?.preload() ?? Promise.resolve();
  {
    const tw = performance.now();
    // Look ALL around while warming (8 headings x level/down/up): turning the camera fast into a direction never
    // drawn before compiled shaders and uploaded geometry/textures in play (1.2-1.7 s freezes on ADS flicks).
    const eye = player.active ? player.position().clone().add(new THREE.Vector3(0, 1.6, 0)) : camera.position.clone();
    const views: number[][] = [];
    for (let k = 0; k < 8; k++) views.push([k * Math.PI / 4, -0.1]);
    let vi = -1;
    while ((warmFrames < 10 || vi < views.length - 1) && performance.now() - tw < 2500) {
      const want = Math.min(views.length - 1, Math.floor(warmFrames / 1));
      if (want !== vi) { vi = want; const [yw, pt] = views[vi]; debug.cam = { pos: eye.toArray(), look: [eye.x + Math.sin(yw) * Math.cos(pt) * 10, eye.y + Math.sin(pt) * 10, eye.z + Math.cos(yw) * Math.cos(pt) * 10], fov: 62 }; }
      await new Promise((r) => setTimeout(r, 20));
    }
    debug.cam = null;
    bootMark('game loop warm (' + warmFrames + ' frames, ' + renderer.info.programs!.length + ' programs)');
  }
  // Church interior finishes in the background (only visible when you walk inside the church).
  void churchReady.then(() => { singlePass(); bootMark('church interior (bg) ' + Math.round(performance.now() - tChurch) + ' ms'); });
  // Every download finished (capped so background assets never stall the reveal).
  await Promise.race([assetsIdle(), new Promise((r) => setTimeout(r, 1500))]);
  if (assetsPending() === 0) for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));   // let late arrivals upload (loop running)
  bootMark('downloads idle (' + assetsPending() + ' pending)');
  // The work that used to start AFTER you clicked in (the sky, the car's cockpit, the people's late clips, ~1,400
  // distant textures) froze the first seconds of play: measured 7 Dec, frames of 400-500 ms for ~3 s after the click
  // (texture uploads 330 ms, buffers 260 ms, shader compiles 280 ms + driver time), and Diogo "had this issue for a
  // long time". Now it all happens behind the loading screen: before 'Pronto', and the textures while it waits for you.
  // start exactly on the sky T would give: the clock ran through the warm-up and the downloads (up to ~25 s, so
  // ~25 game minutes off on a slow connection). "each time we load the time of the day doesnt correspond to any of
  // the times of the day we have" (the user, 5 Dec). The loop is held while the screen waits, so the clock stops.
  // every sky prefiltered before you play (the last ones' PMREM passes landed in the first seconds otherwise)
  await Promise.race([skiesReady, new Promise((r) => setTimeout(r, 8000))]);
  await sky.apply(sky.index);
  warmRT.dispose();
  peds.startLate();
  setLoading(1, 'Pronto');
  holdLoop = true;
  // Frees the CPU copies of the static town once the GPU has them (~2 GB of RAM; core/memoryTrim.ts). Starts now, while
  // the screen waits for Enter (the game is held still, so nothing is editing them), not ~10 s into play: the tab sat
  // at its peak RAM the whole time the loading screen waited (perf 7 Dec, "lags my other windows").
  scheduleTrim(scene, renderer);
  revealAfter(new Promise<void>((r) => { smoothResolve = r; }));
  // the distant textures upload while the screen waits for you; whatever's left after the click goes on more slowly.
  // At a steady RATE, not so many a frame (perf 8 Dec): 12 a frame was ~1,400 in 2 s on a fast screen and the browser's
  // GPU process ran ~7 cores making their mipmaps (measured in Brave); a 239 Hz screen would have been worse.
  // ~120 a second while waiting, ~60 in play: ~1 core.
  let playing = false;
  if (lateTextures.length > 0) {
    let ti = 0, budget = 0, lastUp = performance.now();
    const uploadChunk = () => {
      const now = performance.now();
      budget = Math.min(6, budget + (now - lastUp) * (playing ? 0.06 : 0.12)); lastUp = now;
      while (budget >= 1 && ti < lateTextures.length) { renderer.initTexture(lateTextures[ti++]); budget -= 1; }
      if (ti < lateTextures.length) requestAnimationFrame(uploadChunk);
      else { lateTextures.length = 0; bootMark('distant textures uploaded'); }
    };
    requestAnimationFrame(uploadChunk);
  }
  const entered = hideLoading();
  await entered;                     // the loading screen waits for Enter / a click
  if (urlQ.has('intro')) {
    intro = new Intro({
      camera, car, player, footCam, sky, weather, input,
      carSeq: { root: car.root, groundY: car.groundY, heading: () => car.heading, openDoor: (a) => { car.openDriverDoor(a); }, handle: (o) => car.driverHandle(o) },
      heightAt: (x, z) => terrain.heightAt(x, z),
      weatherAfter: () => (setting('tempo') > 0 ? setting('tempo') - 1 : null),
      setTailGain: (k) => { tailGain = k; },
      beamGain: { get: () => beamGain, set: (k) => { beamGain = k; } },
      scene,
      npc: () => loadCrowd().then((ts) => makeCrowdPerson(ts[3])),   // Female_Adult_13: short platinum hair, older
      linesUrl: import.meta.env.BASE_URL + 'assets/cine/marina/',
      voiceGain: () => channelGain('effects'),
    });
    intro.start();
  }
  playing = true;
  releaseGameAudio();
  holdLoop = false;
  pacer.restart();   // full refresh rate from the first frame of play (the loading frames don't count)
  canvas.focus();
  const loadSeconds = (performance.now() - t0) / 1000;
  // The scene root and the people's container never move: with their own matrices auto-updated every frame, three.js
  // forces a full transform update of every descendant (~10k bones of ~119 people, ~2 ms/frame). Static, they let
  // the per-person skip in peds.update() work (hidden people aren't updated).
  scene.matrixAutoUpdate = false; scene.updateMatrix();
  // The town's static parts don't move: their whole subtrees skip the per-frame world-matrix pass (perf 7 Dec, a
  // CPU profile: updateMatrixWorld ~1.2 ms a frame over every mesh of the town). Matrices computed once here.
  {
    const STATIC = new Set(['terrain', 'roads', 'norte-roads', 'kerbs', 'sidewalks', 'shore', 'buildings', 'balconies', 'facade-relief', 'ponta', 'norte', 'oeste', 'oeste-roads']);
    const still = (o: THREE.Object3D) => { o.updateMatrixWorld(true); o.matrixWorldAutoUpdate = false; };
    for (const c of scene.children) if (STATIC.has(c.name)) still(c);
    scene.getObjectByName('landmarks')?.getObjectByName('ref-builds') && still(scene.getObjectByName('landmarks')!.getObjectByName('ref-builds')!);
  }
  peds.group.matrixAutoUpdate = false; peds.group.updateMatrix();
  // Left Ctrl crouches: Ctrl+W (crouch + walk) would close the tab and the game with it. Once playing, the browser asks
  // "Leave site?" first (it can't be blocked outright without fullscreen keyboard lock).
  addEventListener('beforeunload', (e) => { if ((window as unknown as { __vilaReloading?: boolean }).__vilaReloading) return; e.preventDefault(); e.returnValue = ''; });   // fight / get-up clips, retargeted once the game is running
  setTimeout(() => document.getElementById('help')?.classList.add('off'), setting('hints') ? 12000 : 0);

  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight, false);
    post.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  });

  // Hook for automated tests (headless Playwright).
  (window as unknown as { __vila: unknown }).__vila = {
    debug, needs, peds, player, footCam, traffic, rain, weather, ambience, spray, get beamGain() { return beamGain; }, set beamGain(v: number) { beamGain = v; }, get tailGain() { return tailGain; }, set tailGain(v: number) { tailGain = v; }, police, input, bikes, skyLight: skyLightUniforms, riding: () => riding, get rider() { return rider; }, get bikeWalk() { return bikeWalk; }, wfx, sfx, game, dealer, burger, inv, holdSlot: (s: FoodSlot | "binoculars" | null) => holdSlot(s), balls,
    goto: (x: number, z: number, heading = 0) => car.teleport(new THREE.Vector3(x, terrain.heightAt(x, z) + 1, z), heading),
    view: (pos: number[], look: number[], fov?: number) => { debug.cam = { pos, look, fov }; },
    setSky: (i: number) => sky.apply(i),
    loadSeconds, fps, car, phys, sky, hud, radio, terrain, renderer, scene, camera, world, post, trees, lamps, signs, landmarks, life, cockpit,
    green, grass, shrubs, ponta, vegInteract, masks: nearMat.userData.masks, walk: walkSurface(terrain, solids),
    shadowCull, memoryTrim, texCacheStats, farTown, norte, far,
    perfLast: () => { const f = perf.i & 255; return Array.from(perf.ring.subarray(f * PERF_N, f * PERF_N + PERF_N)); },
    perf: () => { const rows: number[][] = []; for (let j = 0; j < 256; j++) { const f = (perf.i - j) & 255; rows.push(Array.from(perf.ring.subarray(f * PERF_N, f * PERF_N + PERF_N))); } return rows; },
    get intro() { return intro; }, capture,
    info: () => ({ fps: Math.round(fps.value), x: car.position.x, y: car.position.y, z: car.position.z, kmh: Math.abs(car.speed) * 3.6, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  };
  (window as unknown as { __vila: Record<string, unknown> }).__vila.fpGlass = fpGlass;   // (tests: fpGlass.fp is the first-person flag)
}

boot().catch((e) => {
  console.error(e);
  const l = document.getElementById('load-label');
  if (l) l.textContent = `Não foi possível abrir o jogo: ${e instanceof Error ? e.message : String(e)}`;
});
