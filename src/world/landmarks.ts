// Hand-modelled landmarks, faithful to photos and the 2023 DGT ortho: the praça's obelisk, the lighthouse and its
// keeper's house, the marina (pontoons + every moored boat from the photo) with the ferry, the stone quay along
// the Guadiana, and the Igreja Matriz facade. Each lives in src/world/landmarks/*.
import * as THREE from 'three';
import type { World } from './data';
import type { Terrain } from './ground';
import type { Physics } from '../sim/physics';
import { buildObelisk } from './landmarks/obelisk';
import { buildLighthouse } from './landmarks/lighthouse';
import { buildMarina } from './landmarks/marina';
import { buildQuay } from './landmarks/quay';
import { buildChurch, type Church, type ChurchCtx, type ChurchGfx } from './landmarks/church';
import { buildHotel } from './landmarks/hotel';
import { buildLusitano } from './landmarks/lusitano';
import { buildGalp } from './landmarks/galp';
import { buildNautico } from './landmarks/nautico';
import { buildPlaces } from './landmarks/places';
import { buildRiverfront } from './landmarks/riverfront';
import { buildMercado } from './landmarks/mercado';
import { buildCivic } from './landmarks/civic';
import { buildCivic3 } from './landmarks/civic3';
import { buildHotelaria } from './landmarks/hotelaria';
import { buildQuiosqueFarol } from './landmarks/quiosqueFarol';
import { buildMontepio } from './landmarks/montepio';
import { buildEscolaCaldeira } from './landmarks/escolaCaldeira';
import { buildMercadoMunicipal } from './landmarks/mercadoMunicipal';
import { buildPescadores } from './landmarks/pescadores';
import { buildEscolaSantoAntonio } from './landmarks/escolaSantoAntonio';
import { buildTasquinha } from './landmarks/tasquinha';
import { buildFood } from './landmarks/food';
import { buildPhotoFronts } from './landmarks/photoFronts';
import { buildMiramira } from './landmarks/miramira';
import { buildRefBuildings } from './landmarks/ref';
import { refShells } from './buildings';
import { mergeStatic } from './landmarks/mergeStatic';
import { buildPraca } from './landmarks/praca';
import { buildCandelabra } from './landmarks/candelabra';
import { buildWaterTower } from './landmarks/waterTower';
import { buildReinaldo } from './landmarks/reinaldo';
import { buildBlocoD } from './landmarks/blocoD';

export interface Landmarks { group: THREE.Group; update(time: number, ctx?: ChurchCtx): void; church: Church | null }

/** `promenadeTop`: the ground's calçada material with the promenade waves, for the quay apron along the marina. */
export function buildLandmarks(_world: World, terrain: Terrain, phys: Physics, promenadeTop?: THREE.Material, gfx?: ChurchGfx): Landmarks {
  const group = new THREE.Group();
  group.name = 'landmarks';
  const parts: { update(t: number, cam?: THREE.Camera, ctx?: ChurchCtx): void }[] = [];
  const safe = <T>(name: string, f: () => T): T | null => {
    try { return f(); } catch (e) { console.error(`landmark ${name} failed`, e); return null; }
  };
  // static groups: merged into a few meshes at load, looking the same (landmarks/mergeStatic.ts; perf, 4 Dec)
  const M = <T extends THREE.Object3D>(o: T | null): T | THREE.Group | null => (o ? safe(`merge ${o.name}`, () => mergeStatic(o)) ?? o : null);
  const ob = safe('obelisk', () => buildObelisk(terrain, phys));
  if (ob) group.add(ob);
  const ch = safe('church', () => buildChurch(terrain, phys, gfx));
  if (ch) group.add(ch.group);
  const ho = M(safe('hotel', () => buildHotel(terrain, phys)));
  if (ho) group.add(ho);
  const qu = safe('quay', () => buildQuay(terrain, phys, promenadeTop));
  if (qu) group.add(qu);
  const lh = safe('lighthouse', () => buildLighthouse(terrain, phys));
  if (lh) { group.add(lh.group); parts.push(lh); }
  const lu = M(safe('lusitano', () => buildLusitano(terrain, phys)));
  if (lu) group.add(lu);
  const ga = M(safe('galp', () => buildGalp(terrain, phys)));
  if (ga) group.add(ga);
  const pr = M(safe('praca', () => buildPraca(terrain, phys, new Map(_world.buildings.map((b) => [b.id, b.pts])))));
  if (pr) group.add(pr);
  const cd = safe('candelabra', () => buildCandelabra(terrain, phys));
  if (cd) group.add(cd);
  const wt = safe('water-tower', () => buildWaterTower(terrain, phys));
  if (wt) group.add(wt);
  const ma = safe('marina', () => buildMarina(terrain, phys));
  if (ma) { group.add(ma.group); parts.push(ma); }
  const na = safe('nautico', () => buildNautico(terrain, phys));
  if (na) { group.add(na.group); parts.push(na); }
  const pl = M(safe('places', () => buildPlaces(_world, terrain, phys)));
  if (pl) group.add(pl);
  const rf = M(safe('riverfront', () => buildRiverfront(terrain, phys))); if (rf) group.add(rf);
  const me = M(safe('mercado', () => buildMercado(terrain, phys)));   // (its door leaves stay whole: userData.keep)
  if (me) { group.add(me); parts.push({ update: (t, cam, ctx) => me.userData.update?.(t, cam, ctx) }); }   // its north door opens (the Presépio Gigante inside)
  const cv = M(safe('civic', () => buildCivic(terrain, phys)));
  if (cv) group.add(cv);
  const c3 = M(safe('civic3', () => buildCivic3(terrain, phys)));   // schools, Centro de Saúde, Santa Casa (landmarks/civic3.ts)
  if (c3) group.add(c3);
  const eh = safe('hotelaria', () => buildHotelaria(terrain, phys));   // Escola de Hotelaria, from Ricardo's Street View shots (landmarks/hotelaria.ts)
  if (eh) group.add(eh);
  const qf = safe('quiosque-farol', () => buildQuiosqueFarol(terrain, phys));   // Quiosque O Farol, from Ricardo's photos (landmarks/quiosqueFarol.ts)
  if (qf) group.add(qf);
  const mp = safe('montepio', () => buildMontepio(terrain, phys));   // Banco Montepio, walkable, from Ricardo's photos and plan (landmarks/montepio.ts)
  if (mp) { group.add(mp); parts.push({ update: (t, cam, ctx) => mp.userData.update?.(t, cam, ctx) }); }
  const ec = safe('escola-caldeira', () => buildEscolaCaldeira(terrain, phys));   // the old Caldeira Alexandre school block, from Street View (landmarks/escolaCaldeira.ts)
  if (ec) group.add(ec);
  const mmu = safe('mercado-municipal', () => buildMercadoMunicipal(terrain, phys));   // the 1980s market hall, from Street View (landmarks/mercadoMunicipal.ts)
  if (mmu) group.add(mmu);
  const pes = safe('pescadores', () => buildPescadores(terrain, phys));   // Associação de Pescadores, Rua de Arenilha (landmarks/pescadores.ts)
  if (pes) group.add(pes);
  const esa = safe('escola-santo-antonio', () => buildEscolaSantoAntonio(terrain, phys));   // its red entrance tower (landmarks/escolaSantoAntonio.ts)
  if (esa) group.add(esa);
  const tsq = safe('tasquinha', () => buildTasquinha(terrain, phys));   // Tasquinha da Muralha (landmarks/tasquinha.ts)
  if (tsq) group.add(tsq);
  const fd = M(safe('food', () => buildFood(_world, terrain, phys)));   // cafés, restaurants, pastelarias: shopfronts (landmarks/food.ts)
  const pf = M(safe('photo-fronts', () => buildPhotoFronts(_world, terrain, phys)));   // buildings rebuilt from Diogo's photos (landmarks/photoFronts.ts)
  if (fd) group.add(fd);
  const re = safe('reinaldo', () => buildReinaldo(terrain, phys));   // Rua Reinaldo Manuel dos Santos 15, walkable (landmarks/reinaldo.ts)
  if (re) { group.add(re); parts.push({ update: (t, cam) => re.userData.update?.(t, cam) }); }
  const bd = safe('bloco-d', () => buildBlocoD(terrain, phys));   // Bairro da Caixa de Previdência, Bloco D, walkable (landmarks/blocoD.ts)
  if (bd) { group.add(bd); parts.push({ update: (t, cam) => bd.userData.update?.(t, cam) }); }
  if (pf) group.add(pf);
  const mm = M(safe('miramira', () => buildMiramira(_world, terrain, phys)));   // the MIRAMIRA corner from Diogo's photos (landmarks/miramira.ts)
  if (mm) group.add(mm);
  const rb = safe('ref-builds', () => buildRefBuildings(terrain, phys, refShells));   // one by one from Diogo's photos (landmarks/refBuilds.ts)
  if (rb) group.add(rb);

  // Screen-size culling: ~650 landmark meshes (each a draw call, twice with the river's mirror) were all drawn from
  // anywhere, even 2.5 km off on the Ponta's beach (40 fps there, 100 without them). A mesh is drawn while it is
  // over ~4 px tall on screen (distance < radius * CULL_K); the church (its interior shows itself) and the lighthouse
  // (its beams) keep their own visibility.
  const CULL_K = 170, NEAR = 40;
  const own = new Set<THREE.Object3D>();
  for (const o of [ch?.group, lh?.group]) o?.traverse((c) => own.add(c));
  let cullList: { m: THREE.Mesh; s: THREE.Sphere; k: number }[] | null = null;
  let cullT = -1;
  const cam = new THREE.Vector3(), c = new THREE.Vector3(), sc = new THREE.Vector3();
  const cull = (time: number, camera?: THREE.Camera) => {
    if (!camera || time - cullT < 0.2) return;
    cullT = time;
    if (!cullList) {
      const list: { m: THREE.Mesh; s: THREE.Sphere; k: number }[] = (cullList = []);
      group.updateMatrixWorld(true);
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || own.has(m) || !m.geometry) return;
        const im = m as THREE.InstancedMesh;
        if (im.isInstancedMesh && !im.boundingSphere) im.computeBoundingSphere();
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        const s = im.isInstancedMesh ? im.boundingSphere! : m.geometry.boundingSphere!;
        m.matrixWorld.decompose(c, new THREE.Quaternion(), sc);
        list.push({ m, s, k: Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z)) });
      });
    }
    camera.getWorldPosition(cam);
    // indoors in nº 15 the town is only seen through windows: small far pieces go sooner (perf)
    const indoor = !!re?.userData.inside, K = indoor ? 70 : CULL_K, far = indoor ? 600 : Infinity;
    for (const e of cullList) {
      c.copy(e.s.center).applyMatrix4(e.m.matrixWorld);   // boats and the ferry move: their centre each time
      const r = e.s.radius * e.k;
      e.m.visible = cam.distanceTo(c) - r < Math.min(far, (e.m.userData.cullDist as number | undefined) ?? Math.max(NEAR, r * K));   // (cullDist: fine detail, landmarks/ref)
    }
  };
  return {
    group,
    church: ch,
    update(time: number, ctx?: ChurchCtx) { for (const p of parts) p.update(time, ctx?.camera, ctx); ch?.update(time, ctx); cull(time, ctx?.camera); },
  };
}
