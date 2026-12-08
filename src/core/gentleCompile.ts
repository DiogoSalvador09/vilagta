// Shader compiles a few at a time (perf, 7 Dec 2026).
//
// renderer.compileAsync(scene) starts every program of the town at once (~260 on a cold load). The browser hands them
// to its GPU process, which compiles them on as many threads as the CPU has: measured on Diogo's 8-core / 16-thread
// 7800X3D, 7-12.6 cores busy for ~20 s ("my game lags out while loading in... lags my other windows"). This starts
// them in small batches: at most `maxInFlight` programs compiling at any moment, the next one when one finishes, so
// the rest of the PC keeps most of its cores. The programs made are exactly the ones compileAsync would make:
// renderer.compile() on one stand-in object per (material, object kind), against the target scene's lights.
import * as THREE from 'three';

type Obj = THREE.Object3D & { isMesh?: boolean; isPoints?: boolean; isLine?: boolean; isSprite?: boolean; isInstancedMesh?: boolean; isSkinnedMesh?: boolean; isBatchedMesh?: boolean; instanceColor?: unknown; geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };

/** What, besides the material and the render state, picks a program (three.js WebGLPrograms.getParameters). */
function kindOf(o: Obj): string {
  const g = o.geometry, mo = g?.morphAttributes;
  return [o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0, o.isSkinnedMesh ? 1 : 0, o.isBatchedMesh ? 1 : 0,
    mo?.position ? 'p' + mo.position.length : '', mo?.normal ? 'n' : '', mo?.color ? 'c' : '',
    g?.attributes?.tangent ? 't' : '', g?.attributes?.color ? 'v' : '', o.receiveShadow ? 'r' : '',
    o.isPoints ? 'P' : o.isLine ? 'L' : o.isSprite ? 'S' : 'M'].join(',');
}

/** Default batch size: half the CPU's threads, 2..8 (8 on a 16-thread CPU). Measured on Diogo's 7800X3D, cold load,
 *  263 programs: all at once 20.6 s at 7-12.6 cores busy; 16 at a time 21.3 s at 6.9 cores; 8 at a time 27.4 s at
 *  0.7 cores (1.2 max); 4 at a time 44 s at 0.6 cores. Past ~8 the browser's compile threads mostly spin, not work. */
export const gentleSlots = () => Number(new URLSearchParams(location.search).get('gc')) || Math.max(2, Math.min(8, Math.round((navigator.hardwareConcurrency || 8) / 2)));   // ?gc=N: N at a time (A/B)

/** Like renderer.compileAsync(root, camera, target), with at most `maxInFlight` programs compiling at a time.
 *  `around` wraps each synchronous compile call (render target / reflection state, as the caller needs). */
export async function compileGently(renderer: THREE.WebGLRenderer, root: THREE.Object3D, camera: THREE.Camera, target: THREE.Scene,
  maxInFlight = gentleSlots(), around: <T>(fn: () => T) => T = (f) => f()): Promise<void> {
  if (!renderer.extensions.has('KHR_parallel_shader_compile')) { await around(() => renderer.compileAsync(root, camera, target)); return; }
  const reps: Obj[] = [], seen = new Set<string>();
  root.traverse((x) => {
    const o = x as Obj;
    if (!o.material || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    const k = kindOf(o);
    let fresh = false;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { const key = m.uuid + '|' + k; if (!seen.has(key)) { seen.add(key); fresh = true; } }
    if (fresh) reps.push(o);
  });
  const props = renderer.properties, pending = new Set<THREE.Material>();
  const settle = () => { for (const m of pending) { const p = (props.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram; if (!p || p.isReady()) pending.delete(m); } };
  const tick = () => new Promise((r) => setTimeout(r, 8));
  const progs = () => renderer.info.programs?.length ?? 0;
  for (const o of reps) {
    const n0 = progs();
    const mats = around(() => renderer.compile(o, camera, target));
    if (progs() > n0) for (const m of mats) pending.add(m);
    if (pending.size >= maxInFlight) { settle(); while (pending.size >= maxInFlight) { await tick(); settle(); } }
  }
  while (pending.size) { await tick(); settle(); }
}
