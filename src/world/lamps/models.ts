// Procedural lamp models. Each kind has an "iron" geometry (painted metal) and a "glow" geometry (glass +
// bulb / LED panel) whose per-vertex `glow` attribute says how hot that part burns at night.
// Local frame: +Y up, +X = the arm / away from the wall; origin = pole foot (or the wall bracket point).
import * as THREE from 'three';
import { WALL, CLASSIC, MODERN, GLOBE, type LampKind } from './place';

type G = THREE.BufferGeometry;

function clean(g: G, glow?: number): G {
  const ng = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(ng.attributes)) if (k !== 'position' && k !== 'normal') ng.deleteAttribute(k);
  if (glow !== undefined) {
    const n = ng.attributes.position.count;
    ng.setAttribute('glow', new THREE.Float32BufferAttribute(new Float32Array(n).fill(glow), 1));
  }
  return ng;
}
const at = (g: G, x: number, y: number, z: number) => g.translate(x, y, z);
/** Concatenate non-indexed geometries (position, normal and optional glow). Own merge so the dev server
 *  doesn't have to pre-bundle another three/addons module. */
function merge(parts: G[]): G {
  const names = Object.keys(parts[0].attributes);
  const g = new THREE.BufferGeometry();
  for (const name of names) {
    const size = parts[0].attributes[name].itemSize;
    let n = 0;
    for (const p of parts) n += p.attributes[name].count;
    const arr = new Float32Array(n * size);
    let o = 0;
    for (const p of parts) { const a = p.attributes[name].array as Float32Array; arr.set(a, o); o += a.length; }
    g.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
  }
  g.computeBoundingSphere();
  return g;
}

/** A cylinder between two points. */
function rod(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1 = r0, seg = 5): G {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, false);
  g.translate(0, d.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate(a.x, a.y, a.z);
}
function tube(pts: [number, number, number][], r: number, seg = 12, radial = 5): G {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, seg, r, radial, false);
}
function lathe(profile: [number, number][], seg: number): G {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}

/** Classic Portuguese hexagonal lantern; base of the lantern at y = 0, about 0.78 m tall. */
function lantern(s: number): { iron: G[]; glow: G[] } {
  const iron: G[] = [], glow: G[] = [];
  const rb = 0.1 * s, rt = 0.155 * s, h0 = 0.07 * s, h1 = 0.44 * s;
  // Bottom bowl + drop finial.
  iron.push(at(new THREE.CylinderGeometry(rb * 1.08, rb * 0.45, h0, 6), 0, h0 / 2, 0));
  iron.push(at(new THREE.ConeGeometry(0.03 * s, 0.09 * s, 6).rotateX(Math.PI), 0, -0.045 * s, 0));
  iron.push(at(new THREE.SphereGeometry(0.022 * s, 6, 4), 0, -0.095 * s, 0));
  // Glass (open hexagonal frustum) + bulb.
  glow.push(clean(at(new THREE.CylinderGeometry(rt * 0.97, rb * 0.97, h1 - h0, 6, 1, true), 0, (h0 + h1) / 2, 0), 1));
  glow.push(clean(at(new THREE.CylinderGeometry(rb * 0.95, rb * 0.95, 0.004, 6), 0, h0 + 0.003, 0), 0.6));
  glow.push(clean(at(new THREE.SphereGeometry(0.05 * s, 8, 6), 0, h0 + 0.17 * s, 0), 7));
  // Corner posts following the taper.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a);
    iron.push(rod(new THREE.Vector3(sx * rb, h0, sz * rb), new THREE.Vector3(sx * rt, h1, sz * rt), 0.009 * s, 0.009 * s, 3));
  }
  // Mid band, top ring, roof with flared eaves, chimney, crown + finial.
  iron.push(at(new THREE.CylinderGeometry(rt * 1.06, rt * 1.06, 0.035 * s, 6), 0, h1 + 0.012 * s, 0));
  iron.push(at(new THREE.CylinderGeometry(rt * 1.32, rt * 1.12, 0.025 * s, 6), 0, h1 + 0.04 * s, 0));
  iron.push(at(new THREE.ConeGeometry(rt * 1.3, 0.17 * s, 6), 0, h1 + 0.135 * s, 0));
  iron.push(at(new THREE.CylinderGeometry(0.038 * s, 0.05 * s, 0.07 * s, 6), 0, h1 + 0.23 * s, 0));
  iron.push(at(new THREE.CylinderGeometry(0.06 * s, 0.045 * s, 0.025 * s, 6), 0, h1 + 0.275 * s, 0));
  iron.push(at(new THREE.SphereGeometry(0.03 * s, 6, 4), 0, h1 + 0.31 * s, 0));
  return { iron, glow };
}

function shift(gs: G[], x: number, y: number, z: number) { for (const g of gs) g.translate(x, y, z); return gs; }

export interface LampModel { iron: G; glow: G; ironLo: G; glowLo: G }

/** Wall lantern: scrolled iron bracket out of the facade, lantern sitting on the bracket end. */
function wallLantern(): LampModel {
  const iron: G[] = [], glow: G[] = [];
  // Back plate with two bolts.
  iron.push(at(new THREE.BoxGeometry(0.03, 0.42, 0.12), 0.015, 0.0, 0));
  iron.push(at(new THREE.SphereGeometry(0.018, 5, 3), 0.035, 0.15, 0), at(new THREE.SphereGeometry(0.018, 5, 3), 0.035, -0.15, 0));
  // Main arm (gently rising), lower strut, and two scroll curls.
  iron.push(tube([[0.02, 0.09, 0], [0.2, 0.12, 0], [0.38, 0.1, 0], [0.52, 0.06, 0]], 0.017, 10, 5));
  iron.push(tube([[0.02, -0.16, 0], [0.12, -0.11, 0], [0.24, 0.0, 0], [0.33, 0.1, 0]], 0.012, 8, 4));
  iron.push(at(new THREE.TorusGeometry(0.05, 0.008, 4, 12, Math.PI * 1.6), 0.15, -0.01, 0));
  iron.push(at(new THREE.TorusGeometry(0.035, 0.007, 4, 10, Math.PI * 1.5).rotateZ(Math.PI), 0.42, 0.0, 0));
  // Lantern seat cup.
  iron.push(at(new THREE.CylinderGeometry(0.06, 0.03, 0.05, 6), 0.52, 0.06, 0));
  const l = lantern(1);
  iron.push(...shift(l.iron, 0.52, 0.085, 0));
  glow.push(...shift(l.glow, 0.52, 0.085, 0));

  const ironLo = merge([
    clean(at(new THREE.BoxGeometry(0.52, 0.035, 0.035), 0.27, 0.08, 0)),
    clean(at(new THREE.ConeGeometry(0.21, 0.17, 6), 0.52, 0.62, 0)),
    clean(at(new THREE.CylinderGeometry(0.1, 0.05, 0.08, 6), 0.52, 0.12, 0)),
  ]);
  const glowLo = merge([clean(at(new THREE.CylinderGeometry(0.15, 0.1, 0.37, 6, 1, true), 0.52, 0.34, 0), 1.6)]);
  return { iron: merge(iron.map((g) => clean(g))), glow: merge(glow), ironLo, glowLo };
}

/** Cast-iron post ("candeeiro de coluna"): fluted base, tapering shaft, collars, lantern on top. */
function classicPost(): LampModel {
  const iron: G[] = [], glow: G[] = [];
  const prof: [number, number][] = [
    [0.0, 0.0], [0.2, 0.0], [0.2, 0.07], [0.17, 0.1], [0.165, 0.38], [0.18, 0.42], [0.13, 0.5], [0.1, 0.62],
    [0.085, 0.8], [0.1, 0.84], [0.08, 0.9], [0.066, 1.1], [0.055, 3.6], [0.075, 3.64], [0.075, 3.7], [0.058, 3.74],
    [0.05, 4.05], [0.07, 4.1], [0.1, 4.2], [0.0, 4.22],
  ];
  iron.push(lathe(prof, 10));
  // Four scrolls holding the lantern seat.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const t = new THREE.TorusGeometry(0.06, 0.009, 4, 10, Math.PI * 1.4).rotateY(-a);
    iron.push(at(t, Math.cos(a) * 0.07, 4.08, Math.sin(a) * 0.07));
  }
  // Ladder bar (the arm lamplighters leaned ladders on), pointing toward the street.
  iron.push(rod(new THREE.Vector3(-0.34, 3.66, 0), new THREE.Vector3(0.34, 3.66, 0), 0.012, 0.012, 4));
  iron.push(at(new THREE.SphereGeometry(0.022, 6, 4), -0.35, 3.66, 0), at(new THREE.SphereGeometry(0.022, 6, 4), 0.35, 3.66, 0));
  const l = lantern(1.3);
  iron.push(...shift(l.iron, 0, 4.22, 0));
  glow.push(...shift(l.glow, 0, 4.22, 0));

  const ironLo = merge([
    clean(at(new THREE.CylinderGeometry(0.06, 0.14, 4.2, 6), 0, 2.1, 0)),
    clean(at(new THREE.ConeGeometry(0.27, 0.22, 6), 0, 4.88, 0)),
  ]);
  const glowLo = merge([clean(at(new THREE.CylinderGeometry(0.2, 0.13, 0.5, 6, 1, true), 0, 4.53, 0), 1.6)]);
  return { iron: merge(iron.map((g) => clean(g))), glow: merge(glow), ironLo, glowLo };
}

/** Modern 8 m galvanised pole with a curved arm and a flat LED head. */
function modernPole(): LampModel {
  const iron: G[] = [], glow: G[] = [];
  iron.push(at(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 10), 0, 0.025, 0));
  iron.push(at(new THREE.CylinderGeometry(0.11, 0.12, 0.5, 10), 0, 0.3, 0));
  iron.push(at(new THREE.BoxGeometry(0.02, 0.22, 0.07), 0.112, 0.4, 0)); // service hatch
  iron.push(at(new THREE.CylinderGeometry(0.06, 0.105, 7.0, 10), 0, 4.05, 0));
  iron.push(tube([[0, 7.45, 0], [0.04, 7.75, 0], [0.3, 7.97, 0], [0.8, 8.03, 0], [1.3, 7.98, 0]], 0.042, 14, 6));
  // Luminaire: slim tapered body, slightly tilted up.
  const head = new THREE.BoxGeometry(0.72, 0.085, 0.3);
  const top = new THREE.BoxGeometry(0.6, 0.05, 0.24).translate(-0.02, 0.06, 0);
  const lens = clean(new THREE.BoxGeometry(0.6, 0.012, 0.22).translate(0.02, -0.046, 0), 2.6);
  const tilt = (g: G) => g.rotateZ(0.06).translate(1.62, 7.93, 0);
  iron.push(tilt(head), tilt(top));
  glow.push(tilt(lens));

  const ironLo = merge([
    clean(at(new THREE.CylinderGeometry(0.06, 0.11, 7.5, 5), 0, 3.75, 0)),
    clean(at(new THREE.BoxGeometry(1.4, 0.06, 0.06), 0.7, 7.95, 0)),
    clean(at(new THREE.BoxGeometry(0.72, 0.09, 0.3), 1.62, 7.93, 0)),
  ]);
  const glowLo = merge([clean(at(new THREE.BoxGeometry(0.6, 0.012, 0.22), 1.64, 7.88, 0), 2.6)]);
  return { iron: merge(iron.map((g) => clean(g))), glow: merge(glow), ironLo, glowLo };
}

/** Residential post with a white globe on top (Rua Reinaldo Manuel dos Santos). Globe centre at 3.95 m. */
function globePost(): LampModel {
  const iron: G[] = [], glow: G[] = [];
  iron.push(at(new THREE.CylinderGeometry(0.13, 0.15, 0.4, 10), 0, 0.2, 0));
  iron.push(at(new THREE.CylinderGeometry(0.05, 0.075, 3.25, 10), 0, 2.02, 0));
  iron.push(at(new THREE.CylinderGeometry(0.085, 0.06, 0.12, 10), 0, 3.66, 0));
  iron.push(at(new THREE.CylinderGeometry(0.11, 0.09, 0.06, 12), 0, 3.73, 0));
  glow.push(clean(at(new THREE.SphereGeometry(0.26, 16, 12), 0, 3.95, 0), 1.4));
  glow.push(clean(at(new THREE.SphereGeometry(0.07, 8, 6), 0, 3.92, 0), 7));
  const ironLo = merge([clean(at(new THREE.CylinderGeometry(0.06, 0.12, 3.7, 6), 0, 1.85, 0))]);
  const glowLo = merge([clean(at(new THREE.SphereGeometry(0.26, 8, 6), 0, 3.95, 0), 1.6)]);
  return { iron: merge(iron.map((g) => clean(g))), glow: merge(glow), ironLo, glowLo };
}

export function lampModels(): Record<LampKind, LampModel> {
  return { [WALL]: wallLantern(), [CLASSIC]: classicPost(), [MODERN]: modernPole(), [GLOBE]: globePost() } as Record<LampKind, LampModel>;
}

/** Iron colour per kind (black painted iron vs galvanised steel). */
export const IRON_COLOUR: Record<LampKind, THREE.Color> = {
  [WALL]: new THREE.Color('#18191b'),
  [CLASSIC]: new THREE.Color('#1c1e21'),
  [MODERN]: new THREE.Color('#8d9196'),
  [GLOBE]: new THREE.Color('#3a3d40'),
} as Record<LampKind, THREE.Color>;
