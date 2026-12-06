import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { paintMat } from './civicKit';
import { phMat } from './ref/phTex';

/** The racing chair, a design of our own in the style of the one in nº 15's video: five-star base on twin-wheel
 *  casters, gas lift, bucket seat with raised side bolsters, a tall reclined back with shoulder wings and the two
 *  harness slots, dark grey pads, head and lumbar cushions, adjustable armrests. Origin on the floor under the seat,
 *  the seat facing +z. Used in Rua Reinaldo 15 and in Bloco D. */
export function racingChair(): THREE.Group {
  const blkL = phMat('leather_white', 2, { color: '#1b1b1d', rough: 0.6 }), redL = phMat('leather_white', 3, { color: '#3a3b40', rough: 0.6 });
  const plastic = paintMat('#141416', 0.45, 0.1), chrome = paintMat('#c9ccd0', 0.22, 0.95), stitch = paintMat('#7c7f86', 0.8, 0);
  const ch = new THREE.Group();
  const add = (m: THREE.Material, g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0) => {
    const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.rotation.set(rx, ry, 0); me.castShadow = me.receiveShadow = true; ch.add(me); return me;
  };
  const rb = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r);
  // base and lift
  for (let k = 0; k < 5; k++) {
    const an = (k / 5) * Math.PI * 2 + 0.31, cx = Math.sin(an), cz = Math.cos(an);
    add(plastic, new THREE.BoxGeometry(0.05, 0.035, 0.33).translate(0, 0, 0.165), 0, 0.09, 0, 0, an);
    add(plastic, new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), cx * 0.33, 0.065, cz * 0.33);
    for (const sd of [-1, 1]) add(plastic, new THREE.CylinderGeometry(0.03, 0.03, 0.022, 14).rotateZ(Math.PI / 2), cx * 0.33 + Math.cos(an) * sd * 0.014, 0.03, cz * 0.33 - Math.sin(an) * sd * 0.014, 0, an);
  }
  add(plastic, new THREE.CylinderGeometry(0.05, 0.06, 0.06, 16), 0, 0.09, 0);
  add(plastic, new THREE.CylinderGeometry(0.035, 0.045, 0.16, 16), 0, 0.2, 0);
  add(chrome, new THREE.CylinderGeometry(0.024, 0.024, 0.12, 16), 0, 0.33, 0);
  add(plastic, new THREE.BoxGeometry(0.28, 0.04, 0.3), 0, 0.4, 0);
  add(plastic, new THREE.BoxGeometry(0.12, 0.012, 0.025), 0.2, 0.4, 0.05);   // recline lever
  // seat: centre cushion, two bolsters, piping
  add(redL, rb(0.36, 0.08, 0.5, 0.035), 0, 0.46, 0.02);
  for (const sd of [-1, 1]) {
    add(blkL, rb(0.1, 0.13, 0.52, 0.045), sd * 0.225, 0.48, 0.02, 0, 0).rotation.z = sd * -0.12;
    add(stitch, new THREE.BoxGeometry(0.006, 0.006, 0.48), sd * 0.178, 0.503, 0.02);
  }
  add(blkL, rb(0.56, 0.05, 0.08, 0.02), 0, 0.44, 0.26);   // front lip
  // back: racing silhouette with shoulder wings and harness slots, extruded with a soft bevel
  const S = new THREE.Shape();
  S.moveTo(-0.27, 0); S.lineTo(0.27, 0);
  S.bezierCurveTo(0.27, 0.15, 0.24, 0.28, 0.25, 0.4); S.bezierCurveTo(0.3, 0.5, 0.3, 0.58, 0.27, 0.64);
  S.bezierCurveTo(0.22, 0.68, 0.17, 0.7, 0.17, 0.76); S.bezierCurveTo(0.17, 0.86, 0.12, 0.9, 0, 0.9);
  S.bezierCurveTo(-0.12, 0.9, -0.17, 0.86, -0.17, 0.76); S.bezierCurveTo(-0.17, 0.7, -0.22, 0.68, -0.27, 0.64);
  S.bezierCurveTo(-0.3, 0.58, -0.3, 0.5, -0.25, 0.4); S.bezierCurveTo(-0.24, 0.28, -0.27, 0.15, -0.27, 0);
  for (const sd of [-1, 1]) { const h = new THREE.Path(); h.absellipse(sd * 0.1, 0.71, 0.028, 0.045, 0, Math.PI * 2, false, 0); S.holes.push(h); }
  const bg = new THREE.Group(); bg.position.set(0, 0.47, -0.24); bg.rotation.x = -0.14; ch.add(bg);
  const backGeo = new THREE.ExtrudeGeometry(S, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4, curveSegments: 16 });
  const bm = new THREE.Mesh(backGeo, blkL); bm.castShadow = bm.receiveShadow = true; bg.add(bm);
  // the dark grey centre pad and the side wings' piping on the front face
  const P = new THREE.Shape(); P.moveTo(-0.15, 0.06); P.lineTo(0.15, 0.06); P.lineTo(0.15, 0.6); P.bezierCurveTo(0.12, 0.64, 0.06, 0.65, 0, 0.65); P.bezierCurveTo(-0.06, 0.65, -0.12, 0.64, -0.15, 0.6); P.lineTo(-0.15, 0.06);
  const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(P, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3 }), redL); pm.position.z = 0.09; pm.castShadow = true; bg.add(pm);
  for (const sd of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.58, 0.006), stitch); st.position.set(sd * 0.168, 0.35, 0.12); bg.add(st); }
  // head and lumbar cushions
  const hp = new THREE.Mesh(rb(0.24, 0.12, 0.08, 0.04), blkL); hp.position.set(0, 0.79, 0.13); bg.add(hp);
  const lp = new THREE.Mesh(rb(0.3, 0.16, 0.09, 0.045), blkL); lp.position.set(0, 0.2, 0.15); bg.add(lp);
  // armrests: post on an L bracket from under the seat, padded top
  for (const sd of [-1, 1]) {
    add(plastic, new THREE.BoxGeometry(0.16, 0.025, 0.05), sd * 0.22, 0.4, -0.02);
    add(plastic, rb(0.045, 0.26, 0.07, 0.015), sd * 0.3, 0.52, -0.02);
    add(plastic, rb(0.09, 0.035, 0.26, 0.015), sd * 0.3, 0.665, 0.0);
  }
  return ch;
}
