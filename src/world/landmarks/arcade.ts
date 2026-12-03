// Ground-floor arcades (galerias): round arches on square white piers along the street front, the shops set back
// behind them under a flat soffit. The building keeps its OSM footprint (which traces the upper floors, as the
// arcade runs under them); buildings.ts cuts the wall's own ground floor away (GROUND_ARCADE) and calls wall() here
// for each street-facing edge. Everything is one merged mesh (one draw call).
//
// Where: the uniform white/pink block on the north side of Av. dos Bombeiros Portugueses, OSM ways
// 374416924..374416951 (facade-specs.json, photos 73/270/296/297 of the museum findings_outer: Wikimedia Commons,
// 2018): an arcade of round arches on square white piers along its whole south front and its east return.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** OSM ways whose ground floor is an arcade. */
export const ARCADE_BUILDINGS = new Set<number>();
for (let id = 374416924; id <= 374416951; id++) ARCADE_BUILDINGS.add(id);

/** The arcaded fronts of the Bombeiros block face the avenue (south, +z) and the east return (+x). */
export const isArcadeFront = (nx: number, nz: number) => nz > 0.6 || nx > 0.6;

const DEPTH = 2.6;      // facade line to the shopfronts (photo 270: about a pier-and-a-half deep... ~2.5 m)
const SKIN = 0.5;       // pier / spandrel depth
const PIER = 0.62;      // square piers
const BAY = 3.7;        // arch spacing (photo 270: ~2 arches per 8 m bay)

const C_WHITE = new THREE.Color('#f3f1ec');
const C_SOFFIT = new THREE.Color('#e4dfd3');
const C_BACK = new THREE.Color('#eee7d8');
const C_GLASS = new THREE.Color('#3b4a50');
const C_FRAME = new THREE.Color('#d9d6cf');

export class ArcadeBuilder {
  private geos: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();

  /** One street-facing edge a->b with outward normal n; ground y; arcade height h (top of the ground floor). */
  wall(ax: number, az: number, bx: number, bz: number, nx: number, nz: number, ground: number, h: number) {
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 1.5) return;
    const tx = (bx - ax) / L, tz = (bz - az) / L;
    const k = Math.max(1, Math.round((L - PIER) / BAY));
    const step = L / k;
    const w = step - PIER;                       // clear span of one arch
    const rise = Math.max(0.3, Math.min(w / 2, h - 0.45 - 2.3));
    const ys = h - 0.45 - rise;                  // springing line

    // front skin: piers + spandrels as one outline (bottom edge walks in and out of each opening)
    const sh = new THREE.Shape();
    sh.moveTo(0, -0.3);
    for (let i = 0; i < k; i++) {
      const x0 = i * step + (i === 0 ? PIER : PIER / 2), x1 = (i + 1) * step - (i === k - 1 ? PIER : PIER / 2);
      const cx = (x0 + x1) / 2, r = (x1 - x0) / 2;
      sh.lineTo(x0, -0.3); sh.lineTo(x0, ys);
      for (let s = 1; s <= 12; s++) { const a = Math.PI - (s / 12) * Math.PI; sh.lineTo(cx + Math.cos(a) * r, ys + Math.sin(a) * rise); }
      sh.lineTo(x1, -0.3);
    }
    sh.lineTo(L, -0.3); sh.lineTo(L, h + 0.02); sh.lineTo(0, h + 0.02);
    const skin = new THREE.ExtrudeGeometry(sh, { depth: SKIN, bevelEnabled: false, curveSegments: 1 });
    // shape x -> along the wall, y -> up, extrusion z -> into the building. Keep the frame right-handed.
    const X = new THREE.Vector3(tx, 0, tz), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(-nx, 0, -nz);
    const flip = new THREE.Vector3().crossVectors(X, Y).dot(Z) < 0;
    if (flip) { Z.negate(); this.m.makeBasis(X, Y, Z).setPosition(ax - nx * SKIN, ground, az - nz * SKIN); }
    else this.m.makeBasis(X, Y, Z).setPosition(ax, ground, az);
    skin.applyMatrix4(this.m);
    this.colour(skin, C_WHITE);
    this.geos.push(skin);

    // P(s, y, d): s along the wall, y above ground, d inward from the facade line
    const P = (s: number, y: number, d: number): [number, number, number] => [ax + tx * s - nx * d, ground + y, az + tz * s - nz * d];
    // soffit (faces down), back wall + shopfronts (face out), end returns (face into the arcade)
    const OUT = new THREE.Vector3(nx, 0, nz), DOWN = new THREE.Vector3(0, -1, 0);
    this.quad(P(0, h, SKIN), P(L, h, SKIN), P(L, h, DEPTH), P(0, h, DEPTH), C_SOFFIT, DOWN);
    this.quad(P(0, -0.3, DEPTH), P(L, -0.3, DEPTH), P(L, h, DEPTH), P(0, h, DEPTH), C_BACK, OUT);
    this.quad(P(0, -0.3, SKIN), P(0, -0.3, DEPTH), P(0, h, DEPTH), P(0, h, SKIN), C_BACK, new THREE.Vector3(tx, 0, tz));
    this.quad(P(L, -0.3, DEPTH), P(L, -0.3, SKIN), P(L, h, SKIN), P(L, h, DEPTH), C_BACK, new THREE.Vector3(-tx, 0, -tz));
    for (let i = 0; i < k; i++) {
      const c = (i + 0.5) * step, hw = Math.min(w / 2 - 0.15, 1.5);
      if (hw < 0.4) continue;
      const top = Math.min(ys + rise * 0.6, h - 0.4);
      this.quad(P(c - hw - 0.08, 0, DEPTH - 0.02), P(c + hw + 0.08, 0, DEPTH - 0.02), P(c + hw + 0.08, top + 0.08, DEPTH - 0.02), P(c - hw - 0.08, top + 0.08, DEPTH - 0.02), C_FRAME, OUT);
      this.quad(P(c - hw, 0.35, DEPTH - 0.04), P(c + hw, 0.35, DEPTH - 0.04), P(c + hw, top, DEPTH - 0.04), P(c - hw, top, DEPTH - 0.04), C_GLASS, OUT);
    }
  }

  /** Quad a,b,c,d, wound so it faces `want`. */
  private quad(a: number[], b: number[], c: number[], d: number[], col: THREE.Color, want: THREE.Vector3) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const n = new THREE.Vector3(g.attributes.normal.getX(0), g.attributes.normal.getY(0), g.attributes.normal.getZ(0));
    if (n.dot(want) < 0) { g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a, ...c, ...b, ...a, ...d, ...c]), 3)); g.computeVertexNormals(); }
    this.colour(g, col);
    this.geos.push(g);
  }

  private colour(g: THREE.BufferGeometry, c: THREE.Color) {
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  }

  finish(): THREE.Mesh | null {
    if (!this.geos.length) return null;
    for (const g of this.geos) { g.deleteAttribute('uv'); }
    const geo = mergeGeometries(this.geos, false);
    this.geos.length = 0;
    if (!geo) return null;
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.FrontSide }));
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.name = 'arcades';
    return mesh;
  }
}
