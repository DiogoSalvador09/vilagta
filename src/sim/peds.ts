// Pedestrians: walk along town pavements and react when a car approaches.
import * as THREE from 'three';
import type { Road, World } from '../world/data';
import type { Terrain } from '../world/ground';

interface Ped {
  mesh: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  road: Road;
  seg: number;
  dir: 1 | -1;
  side: 1 | -1;
  t: number;
  speed: number;
  phase: number;
  pos: THREE.Vector3;
  heading: number;
}

const SHIRTS = ['#e6e1d6', '#3a6aa0', '#b85a3a', '#4d7a4f', '#d8a23e', '#7b5a8a', '#c96b6b'];

export class Peds {
  readonly group = new THREE.Group();
  readonly list: Ped[] = [];

  constructor(world: World, private terrain: Terrain, count = 35) {
    const urban = world.roads.filter((r) => r.drivable && r.pts.length >= 4 && r.cls !== 'trunk');
    if (!urban.length) return;

    const skin = new THREE.MeshStandardMaterial({ color: 0xdfb493, roughness: 0.75 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.85 });
    const headGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const torsoGeo = new THREE.BoxGeometry(0.38, 0.52, 0.2);
    const legGeo = new THREE.BoxGeometry(0.15, 0.58, 0.15);
    legGeo.translate(0, -0.29, 0);

    for (let i = 0; i < count; i++) {
      const road = urban[(i * 11 + 5) % urban.length];
      const segCount = road.pts.length / 2 - 1;
      const seg = Math.floor(((i * 0.61) % 1) * segCount);
      const shirt = new THREE.MeshStandardMaterial({ color: SHIRTS[i % SHIRTS.length], roughness: 0.8 });

      const mesh = new THREE.Group();
      const head = new THREE.Mesh(headGeo, skin);
      head.position.y = 1.5;
      head.castShadow = true;

      const torso = new THREE.Mesh(torsoGeo, shirt);
      torso.position.y = 1.08;
      torso.castShadow = true;

      const legL = new THREE.Mesh(legGeo, pants);
      legL.position.set(0.09, 0.8, 0);
      legL.castShadow = true;

      const legR = new THREE.Mesh(legGeo, pants);
      legR.position.set(-0.09, 0.8, 0);
      legR.castShadow = true;

      mesh.add(head, torso, legL, legR);

      const ped: Ped = {
        mesh,
        legL,
        legR,
        road,
        seg,
        dir: i % 2 === 0 ? 1 : -1,
        side: i % 3 === 0 ? 1 : -1,
        t: (i * 0.29) % 1,
        speed: 1.25 + (i % 4) * 0.2,
        phase: i * 1.3,
        pos: new THREE.Vector3(),
        heading: 0,
      };
      this.place(ped);
      this.group.add(mesh);
      this.list.push(ped);
    }
  }

  private place(p: Ped) {
    const pts = p.road.pts;
    const i0 = p.seg * 2, i1 = (p.seg + 1) * 2;
    const ax = pts[i0], az = pts[i0 + 1], bx = pts[i1], bz = pts[i1 + 1];
    const x = ax + (bx - ax) * p.t;
    const z = az + (bz - az) * p.t;
    const dx = (bx - ax) * p.dir, dz = (bz - az) * p.dir;
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len, rz = dx / len;
    const off = (p.road.width * 0.5 + 1.1) * p.side;
    const wx = x + rx * off, wz = z + rz * off;
    const wy = this.terrain.heightAt(wx, wz);
    p.pos.set(wx, wy, wz);
    p.heading = Math.atan2(dx, dz);
    p.mesh.position.copy(p.pos);
    p.mesh.rotation.y = p.heading;
  }

  update(dt: number, carPos: THREE.Vector3, carSpeed: number) {
    for (const p of this.list) {
      const dist = p.pos.distanceTo(carPos);
      const run = dist < 8 && carSpeed > 4 ? 2.2 : 1.0;
      const pts = p.road.pts;
      const i0 = p.seg * 2, i1 = (p.seg + 1) * 2;
      const segLen = Math.hypot(pts[i1] - pts[i0], pts[i1 + 1] - pts[i0 + 1]) || 1;
      p.t += (p.speed * run * dt * p.dir) / segLen;
      const segCount = pts.length / 2 - 1;
      if (p.t > 1) {
        if (p.seg < segCount - 1) { p.seg++; p.t -= 1; }
        else { p.dir = -1; p.t = 1; }
      } else if (p.t < 0) {
        if (p.seg > 0) { p.seg--; p.t += 1; }
        else { p.dir = 1; p.t = 0; }
      }
      p.phase += dt * 7 * run;
      const swing = Math.sin(p.phase) * 0.45;
      p.legL.rotation.x = swing;
      p.legR.rotation.x = -swing;
      this.place(p);
    }
  }
}
