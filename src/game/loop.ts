// GTA Gameplay Loop: Money, Wanted Level (1-5 stars), GNR Police Chase, and Starter Missions.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from '../sim/physics';
import type { Terrain } from '../world/ground';

export interface MissionDef {
  id: string;
  name: string;
  reward: number;
  timeLimit: number;
  points: [number, number][]; // [x, z] checkpoints
}

const MISSIONS: MissionDef[] = [
  {
    id: 'lota',
    name: 'Entrega na Lota',
    reward: 250,
    timeLimit: 45,
    points: [
      [145, -180],
      [122, 41],
    ],
  },
  {
    id: 'race',
    name: 'Corrida da Praça',
    reward: 400,
    timeLimit: 65,
    points: [
      [80, -40],
      [-60, -40],
      [-60, 80],
      [80, 80],
      [122, 41],
    ],
  },
  {
    id: 'taxi',
    name: 'Táxi do Guadiana',
    reward: 180,
    timeLimit: 40,
    points: [
      [130, 180],
      [140, -120],
    ],
  },
];

interface PoliceCar {
  mesh: THREE.Object3D;
  body: RAPIER.RigidBody;
  pos: THREE.Vector3;
  heading: number;
  speed: number;
}

/** Testing money: the balance is topped up to this on every load (cars at the dealer). */
const TEST_MONEY = 1_000_000;

export class GameLoop {
  money: number;
  stars = 0;
  private wantedTimer = 0;
  private bustedTimer = 0;
  private police: PoliceCar[] = [];
  private policeTpl: THREE.Object3D | null = null;
  readonly group = new THREE.Group();

  // Mission state
  activeMission: MissionDef | null = null;
  checkpointIdx = 0;
  missionTimer = 0;
  private marker: THREE.Mesh;
  private missionIdx = 0;

  onToast?: (msg: string) => void;
  /** The balance changed (the HUD shows it and the difference). */
  onMoney?: (money: number) => void;

  constructor(
    private phys: Physics,
    private terrain: Terrain,
    policeModel?: THREE.Object3D,
  ) {
    // For now (testing the cars at the dealer): every player starts each visit with at least a million.
    this.money = Math.max(TEST_MONEY, Number(localStorage.getItem('vila_money') ?? '0') || 0);
    localStorage.setItem('vila_money', String(this.money));
    if (policeModel) {
      this.policeTpl = policeModel;
      const box = new THREE.Box3().setFromObject(this.policeTpl);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      this.policeTpl.scale.setScalar(4.2 / Math.max(sz.z, 0.1));
    }

    const ringGeo = new THREE.RingGeometry(2.6, 3.3, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf4b942,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    this.marker = new THREE.Mesh(ringGeo, ringMat);
    this.marker.visible = false;
    this.group.add(this.marker);
  }

  addMoney(amount: number) {
    this.money = Math.max(0, Math.round((this.money + amount) * 100) / 100);
    localStorage.setItem('vila_money', String(this.money));
    this.onMoney?.(this.money);
  }

  addWanted(level: number) {
    if (level > this.stars) {
      this.stars = Math.min(5, level);
      this.onToast?.(`Procurado: ${'★'.repeat(this.stars)}`);
    }
    this.wantedTimer = 12;
  }

  startNextMission() {
    if (this.activeMission) {
      this.activeMission = null;
      this.marker.visible = false;
      this.onToast?.('Missão cancelada');
      return;
    }
    const m = MISSIONS[this.missionIdx % MISSIONS.length];
    this.missionIdx++;
    this.activeMission = m;
    this.checkpointIdx = 0;
    this.missionTimer = m.timeLimit;
    this.updateMarker();
    this.onToast?.(`Missão: ${m.name} (€${m.reward})`);
  }

  private updateMarker() {
    if (!this.activeMission) {
      this.marker.visible = false;
      return;
    }
    const [x, z] = this.activeMission.points[this.checkpointIdx];
    const y = this.terrain.heightAt(x, z) + 0.15;
    this.marker.position.set(x, y, z);
    this.marker.visible = true;
  }

  private spawnPolice(near: THREE.Vector3) {
    if (!this.policeTpl || this.police.length >= Math.min(4, this.stars)) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = 45 + Math.random() * 25;
    const x = near.x + Math.cos(angle) * dist;
    const z = near.z + Math.sin(angle) * dist;
    const y = this.terrain.heightAt(x, z);
    const mesh = this.policeTpl.clone(true);
    mesh.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const R = this.phys.R;
    const body = this.phys.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
    this.phys.world.createCollider(R.ColliderDesc.cuboid(0.95, 0.7, 2.1).setTranslation(0, 0.75, 0), body);
    const p: PoliceCar = { mesh, body, pos: new THREE.Vector3(x, y, z), heading: 0, speed: 12 };
    this.group.add(mesh);
    this.police.push(p);
  }

  private clearPolice() {
    for (const p of this.police) {
      this.group.remove(p.mesh);
      this.phys.world.removeRigidBody(p.body);
    }
    this.police = [];
  }

  update(dt: number, playerPos: THREE.Vector3, playerKmh: number, onBusted: () => void) {
    // Mission update
    if (this.activeMission) {
      this.missionTimer -= dt;
      this.marker.rotation.z += dt * 1.5;
      const [cx, cz] = this.activeMission.points[this.checkpointIdx];
      if (Math.hypot(playerPos.x - cx, playerPos.z - cz) < 5.0) {
        this.checkpointIdx++;
        if (this.checkpointIdx >= this.activeMission.points.length) {
          this.addMoney(this.activeMission.reward);
          this.onToast?.(`Missão concluída! +€${this.activeMission.reward}`);
          this.activeMission = null;
          this.marker.visible = false;
        } else {
          this.updateMarker();
          this.onToast?.(`Ponto ${this.checkpointIdx}/${this.activeMission.points.length}`);
        }
      } else if (this.missionTimer <= 0) {
        this.onToast?.('Tempo esgotado!');
        this.activeMission = null;
        this.marker.visible = false;
      }
    }

    // Wanted & Police update
    if (this.stars > 0 && this.policeTpl) { // police are handled by game/police.ts when this has none
      this.spawnPolice(playerPos);
      let closest = Infinity;
      for (const p of this.police) {
        const dx = playerPos.x - p.pos.x;
        const dz = playerPos.z - p.pos.z;
        const dist = Math.hypot(dx, dz);
        closest = Math.min(closest, dist);
        if (dist > 3.5) {
          const targetH = Math.atan2(dx, dz);
          let diff = targetH - p.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          p.heading += diff * Math.min(1, dt * 3.5);
          p.speed = Math.min(22 + this.stars * 2, dist * 1.2 + 8);
          p.pos.x += Math.sin(p.heading) * p.speed * dt;
          p.pos.z += Math.cos(p.heading) * p.speed * dt;
          p.pos.y = this.terrain.heightAt(p.pos.x, p.pos.z);
        }
        p.mesh.position.copy(p.pos);
        p.mesh.rotation.y = p.heading;
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.heading);
        p.body.setNextKinematicTranslation({ x: p.pos.x, y: p.pos.y, z: p.pos.z });
        p.body.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
      }

      if (closest < 5.0 && playerKmh < 3.0) {
        this.bustedTimer += dt;
        if (this.bustedTimer > 2.5) {
          this.stars = 0;
          this.bustedTimer = 0;
          this.clearPolice();
          this.addMoney(-100);
          this.onToast?.('PRESO pela GNR! -€100');
          onBusted();
        }
      } else {
        this.bustedTimer = 0;
      }

      if (closest > 85) {
        this.wantedTimer -= dt;
        if (this.wantedTimer <= 0) {
          this.stars = 0;
          this.clearPolice();
          this.onToast?.('Despistaste a GNR');
        }
      } else {
        this.wantedTimer = 10;
      }
    }
  }
}
