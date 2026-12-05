// The Bombeiros roundabout's centre (Combatentes da Grande Guerra x Francisco Sá Carneiro, built 2021-03): inside the
// pale calçada island a darker disc of grey setts, raised a little on a low kerb, the sign posts on it (Postal photos
// 2021-03-16, Street View 2026-05, Esri imagery). The ring itself: roadFixes.ts bombeirosRoundabout.
import * as THREE from 'three';
import { paintMat } from './kit';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { phMat } from './phTex';

const C = { x: -421.0, z: 283.5 }, R = 2.7;

function build(cb: CB) {
  const ring: P[] = []; for (let i = 0; i < 16; i++) ring.push([C.x + Math.cos((i / 16) * Math.PI * 2) * R, C.z + Math.sin((i / 16) * Math.PI * 2) * R]);
  const g = Math.max(...ring.map((p) => cb.ground(p)));
  const setts = phMat('cobblestone_05', R * 2 / 1.1, { color: '#b8b6b2' });
  cb.b.add(setts, new THREE.CylinderGeometry(R - 0.12, R - 0.12, 0.4, 40), new THREE.Matrix4().setPosition(C.x, g - 0.05, C.z));
  cb.b.add(paintMat('#d9d6cf', 0.8, 0), new THREE.CylinderGeometry(R, R + 0.04, 0.38, 40, 1, true), new THREE.Matrix4().setPosition(C.x, g - 0.04, C.z));
  cb.b.add(paintMat('#d9d6cf', 0.8, 0), new THREE.RingGeometry(R - 0.12, R, 40).rotateX(-Math.PI / 2), new THREE.Matrix4().setPosition(C.x, g + 0.151, C.z));
}

const mod: RefModule = { name: 'bombeiros-rotunda', ids: [], build };
export default mod;
