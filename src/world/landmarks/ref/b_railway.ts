// The railway (Linha do Algarve into Vila Real de Santo António, the station yard and its sidings): the game drew none
// of it, though OSM has every way (railway=rail, data/raw/osm.json; baked by data/en125/bake-rail.mjs). Found by the
// random Street View audit (round 30, 9 Dec 2026; pano (-995, -258) looking at the level crossing: double track on ballast,
// a red-and-white barrier, an X sign). Ballast, concrete sleepers and two rails following the ground; barriers with X
// signs at the OSM level crossings. Visual only (no colliders): road vehicles cross at road level. The 2026 Street View
// shows the line electrified: steel masts beside the main line every ~45 m with a cantilever arm and the contact wire.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat } from './kit';

/** [service, flat x,z list] in world metres */
const WAYS: [string, number[]][] = [
  ["", [-519.4, -566.7, -380.9, -664.3, -342, -696.6, -304.9, -720.6, -280.9, -732.5, -261.5, -739.5, -239.8, -745.8, -218, -749.5, -198.3, -751.8, -177.7, -752.1, -156.7, -751.2, -137.2, -748.4]], // 22948518
  ["", [-2904.7, 505.4, -2397.8, 302.5, -2258.4, 246.5, -2211.9, 227.8, -1595.3, -20.8, -1250.8, -160.5, -1009.8, -257.5, -1005.6, -259.1, -991.9, -264.8]], // 173661329
  ["yard", [-718, -419.3, -654.8, -456.4, -566.4, -517.9]], // 173661336
  ["siding", [-778.2, -385.7, -738.7, -418.3, -718.2, -432.7, -523.3, -568.8, -377.9, -671.9, -342, -696.6]], // 173661401
  ["siding", [-515.8, -561.5, -444.9, -610.4, -380.9, -664.3]], // 173661403
  ["yard", [-990.2, -259.3, -929.6, -284.1, -920.2, -288.1, -911.2, -292, -902.8, -296.1, -894.7, -300.3, -848.5, -327.4, -822.1, -346.4, -756.9, -392.3]], // 173661410
  ["siding", [-814.1, -359.8, -756.9, -392.3, -718, -419.3, -515.8, -561.5]], // 173661472
  ["yard", [-894.7, -300.3, -847.3, -322.6, -818.5, -335, -810.9, -338.2, -801.7, -341.8, -740.1, -365]], // 173661482
  ["yard", [-848.5, -327.4, -813.9, -346.2, -805.2, -350.6, -796.1, -354.7, -787, -358.4, -743.9, -374.9]], // 173661483
  ["yard", [-847.3, -322.6, -832.7, -331.7, -824.1, -336.5, -815.8, -340.7, -808, -344.4, -797.3, -349.1, -785.9, -353.6, -742, -369.9]], // 173661485
  ["yard", [-551.1, -560.4, -460, -623.6, -412.1, -651.8, -377.9, -671.9]], // 1070238678
  ["", [-839.9, -342, -814.1, -359.8, -778.2, -385.7, -519.4, -566.7]], // 1178482214
  ["", [-991.9, -264.8, -937.1, -287.2, -928.4, -290.9, -918.7, -295.2, -909.2, -299.7, -898.6, -305.2, -888.6, -310.7, -879.2, -316.1, -870.6, -321.5, -860.7, -328, -839.9, -342]], // 1178802795
  ["yard", [-743.9, -374.9, -652.6, -409.8]], // 1363401600
  ["yard", [-742, -369.9, -650.5, -403.9]], // 1363401601
  ["yard", [-740.1, -365, -648.6, -399.3]], // 1363401602
];
const XINGS: P[] = [[-1005.6, -259.1], [-2258.4, 246.5], [-1595.3, -20.8], [-1250.8, -160.5]];

const GAUGE = 1.668 / 2;   // Iberian gauge, half

function build(cb: CB) {
  const ballast: number[] = [], bi: number[] = [], rail: number[] = [], ri: number[] = [];
  /** a box-section ribbon along pts (with ground heights), lateral offset off, half-width hw, y0..y1 over the ground */
  const ribbon = (pos: number[], idx: number[], pts: [number, number, number][], off: number, hw: number, y0: number, y1: number) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az, ag] = pts[i], [bx, bz, bg] = pts[i + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      const c = (x: number, z: number, g: number, o: number, y: number) => [x + nx * o, g + y, z + nz * o];
      const q = [c(ax, az, ag, off - hw, y1), c(ax, az, ag, off + hw, y1), c(bx, bz, bg, off + hw, y1), c(bx, bz, bg, off - hw, y1),
        c(ax, az, ag, off - hw, y0), c(ax, az, ag, off + hw, y0), c(bx, bz, bg, off + hw, y0), c(bx, bz, bg, off - hw, y0)];
      const b = pos.length / 3; for (const v of q) pos.push(...v);
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2, b, b + 4, b + 7, b, b + 7, b + 3, b + 1, b + 2, b + 6, b + 1, b + 6, b + 5);
    }
  };
  const sleepers: THREE.Matrix4[] = [];
  const wire: number[] = [], wi: number[] = [], masts: THREE.Matrix4[] = [], arms: THREE.Matrix4[] = [];
  for (const [svc, flat] of WAYS) {
    const raw: P[] = []; for (let i = 0; i < flat.length; i += 2) raw.push([flat[i], flat[i + 1]]);
    const pts: [number, number, number][] = [];
    for (let i = 0; i + 1 < raw.length; i++) { const [a, b] = [raw[i], raw[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 4));
      for (let k = 0; k < n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; pts.push([x, z, cb.ground([x, z])]); } }
    const e = raw[raw.length - 1]; pts.push([e[0], e[1], cb.ground(e)]);
    ribbon(ballast, bi, pts, 0, 1.6, -0.2, 0.12);
    if (svc === '') { ribbon(wire, wi, pts, 0, 0.012, 5.5, 5.52); ribbon(wire, wi, pts, 0, 0.01, 6.6, 6.62);
      let acc = 0; for (let i = 0; i + 1 < pts.length; i++) { const [ax, az, ag] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az); acc += l;
        if (acc < 45) continue; acc = 0; const nx = -(bz - az) / l, nz = (bx - ax) / l, mx = ax + nx * 3.2, mz = az + nz * 3.2, yaw = Math.atan2(-(bz - az), bx - ax);
        masts.push(new THREE.Matrix4().compose(new THREE.Vector3(mx, ag + 3.6, mz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1)));
        arms.push(new THREE.Matrix4().compose(new THREE.Vector3(ax + nx * 1.6, ag + 6.3, az + nz * 1.6), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw + Math.PI / 2, 0)), new THREE.Vector3(1, 1, 1))); } }
    for (const o of [-GAUGE, GAUGE]) ribbon(rail, ri, pts, o, 0.035, 0.2, 0.34);
    // sleepers every 0.6 m
    for (let i = 0; i + 1 < pts.length; i++) { const [ax, az, ag] = pts[i], [bx, bz, bg] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      for (let s = 0.3; s < l; s += 0.6) { const t = s / l, m = new THREE.Matrix4().compose(new THREE.Vector3(ax + (bx - ax) * t, ag + (bg - ag) * t + 0.17, az + (bz - az) * t), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw + Math.PI / 2, 0)), new THREE.Vector3(1, 1, 1)); sleepers.push(m); } }
  }
  const mk = (pos: number[], idx: number[], m: THREE.Material) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const k = new THREE.Mesh(g, m); k.receiveShadow = true; cb.extras.push(k); };
  mk(ballast, bi, paintMat('#7a7268', 0.98, 0)); mk(rail, ri, paintMat('#6a625a', 0.45, 0.7));
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.1, 0.24), paintMat('#a9a59c', 0.9, 0), sleepers.length);
  sleepers.forEach((m, i) => sl.setMatrixAt(i, m)); sl.instanceMatrix.needsUpdate = true; cb.extras.push(sl);
  mk(wire, wi, paintMat('#3a3c3e', 0.5, 0.6));
  for (const [list, geo] of [[masts, new THREE.BoxGeometry(0.22, 7.2, 0.22)], [arms, new THREE.BoxGeometry(3.4, 0.08, 0.08)]] as [THREE.Matrix4[], THREE.BufferGeometry][]) {
    const im = new THREE.InstancedMesh(geo, paintMat('#8a9094', 0.5, 0.6), list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; cb.extras.push(im); }
  // the level crossings: a red-and-white barrier arm (raised) and an X sign each side
  const red = paintMat('#d42f2a', 0.6, 0.1), white = paintMat('#f2f2ee', 0.6, 0.1), post = paintMat('#8a8e90', 0.5, 0.5);
  // the track's direction at each crossing (nearest segment): the posts stand beside the road, 5.5 m along the track
  // either way and 2.8 m off it, on diagonally opposite corners
  const dirAt = (c: P): P => { let best = 1e9, d: P = [1, 0];
    for (const [, f] of WAYS) for (let i = 0; i + 3 < f.length; i += 2) { const ax = f[i], az = f[i + 1], bx = f[i + 2], bz = f[i + 3], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((c[0] - ax) * dx + (c[1] - az) * dz) / L2)), e = Math.hypot(c[0] - ax - t * dx, c[1] - az - t * dz); if (e < best) { best = e; const l = Math.sqrt(L2); d = [dx / l, dz / l]; } }
    return d; };
  for (const c of XINGS) for (const side of [-1, 1]) {
    const [tx, tz] = dirAt(c), p: P = [c[0] + side * (tx * 5.5 - tz * 2.8), c[1] + side * (tz * 5.5 + tx * 2.8)], g = cb.ground(p);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), post); pole.position.set(p[0], g + 1.3, p[1]); cb.extras.push(pole);
    for (const [r, m] of [[0, red], [Math.PI / 2, white]] as [number, THREE.Material][]) { const x = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.03), m); x.position.set(p[0], g + 2.35, p[1]); x.rotation.set(0, 0, Math.PI / 4 + r); cb.extras.push(x); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 0.4), post); box.position.set(p[0] + 0.5, g + 0.5, p[1]); cb.extras.push(box);
    for (let k = 0; k < 4; k++) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), k % 2 ? white : red); arm.position.set(p[0] + 0.5, g + 1.45 + k * 0.9, p[1]); cb.extras.push(arm); }
  }
}

const mod: RefModule = { name: 'railway', ids: [], build };
export default mod;
