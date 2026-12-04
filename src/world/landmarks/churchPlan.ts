// Igreja Matriz: the interior plan, shared by the shell (church.ts: wall openings, colliders, always loaded) and
// the furnished interior (churchInterior.ts: built behind the loading screen). Church-local frame
// (church.ts): x across the nave (west -> east), y up from the ground at the frame origin, z out to the praça.
// The interior fits the real shell: nave walls 0.9 m thick (inner faces x = +-6.55, z = -1.4 / -21.5), the
// chancel behind (inner x -4.235..4.235, z -22.4..-35.35), the real window openings (flanks: z -10.3 / -16.9,
// sills 9.0 m; chancel sides: z -26.8 at 9.4 m; the facade window over the door at 8.3 m). An inner lining
// (0.55 m: pilasters, chapel recesses, splayed window reveals) brings the nave to 12 m wide under a 15 m vault,
// which clears the real roof (underside 17.35 m at the ridge) like the chancel's sail vault clears its hip roof.
// The chancel's outer walls stand where the survey has them (x -5.45..4.62, 0.415 m west of the nave's axis), but
// inside everything is on the one axis, as in the real church: the door, the aisle, the rail's gate, the arch, the
// altar and the retablo (the friend, 4 Dec: "not symmetric door to end of church"). Its west wall is the thicker.
export const IN = {
  FL: 0.2,              // nave floor (the terrain inside is 0..0.16 m above the frame origin)
  X: 6.0,               // nave inner face (the lining), both sides
  XO: 6.55,             // the shell's inner face (chapel backs, window panes)
  Z0: -1.4,             // facade inner face
  Z1: -21.5,            // nave rear (triumphal arch) wall, inner face
  ZR: -22.4,            // ... its back face = where the chancel starts
  SPR: 9.0, R: 6.0,     // nave barrel vault: springing (cornice top) and radius -> crown 15.0
  RIBS: [-7.0, -13.6, -20.2] as const,   // transverse ribs over the pilasters
  RIBW: 0.55,           // rib / pilaster half-width
  WIN: [-10.3, -16.9] as const,          // flank window (and chapel) bay centres
  LUN: 2.5,             // lunette radius over each flank window (crown 11.5)
  CHAPEL: { hw: 1.6, spr: 4.6 },         // side chapel arches (crown 6.2)
  DOOR: { hw: 1.25, y0: 0.15, y1: 5.15 },
  LOFT: { z: -5.6, y: 5.0, t: 0.45 },    // choir loft (coro alto): front edge, floor, slab thickness
  PEWS: { x0: 0.85, x1: 4.55, z0: -8.0, pitch: 1.05, rows: 11 },
  CX: 0, CA: 4.235,                      // chancel axis (the nave's) and inner half-width
  CZ1: -35.35,          // chancel rear wall, inner face
  CFL: 0.7,             // chancel floor (three steps up)
  CSPR: 7.8,            // chancel vaults' springing
  CBAY: -30.87,         // sail-vault bay | rear barrel bay
  ARCH: { hw: 3.3, spr: 6.9 },           // triumphal arch (crown 10.2)
} as const;

export type Box6 = [number, number, number, number, number, number]; // x0 x1 y0 y1 z0 z1

/** Static colliders of the furnished interior (pilasters, pews, altars, rail, steps, loft), church-local. */
export function interiorBoxes(): Box6[] {
  const { FL, X, RIBS, RIBW, WIN, PEWS, CX, CA, CFL, LOFT, Z0, Z1, ARCH } = IN;
  const out: Box6[] = [];
  // floor + chancel floor (top at FL / CFL)
  out.push([-X, X, -0.6, FL, Z1, Z0]);
  out.push([CX - CA, CX + CA, -0.6, CFL, IN.CZ1, Z1]);
  // three steps up to the chancel, in front of the arch
  for (let k = 0; k < 3; k++) out.push([CX - ARCH.hw - 0.6, CX + ARCH.hw + 0.6, FL, FL + (k + 1) * (CFL - FL) / 3, Z1, Z1 + 1.1 - k * 0.37]);
  for (const s of [-1, 1]) {
    for (const z of RIBS) out.push(s > 0 ? [X - 0.45, X, FL, IN.SPR, z - RIBW - 0.1, z + RIBW + 0.1] : [-X, -X + 0.45, FL, IN.SPR, z - RIBW - 0.1, z + RIBW + 0.1]);
    for (const z of WIN) out.push(s > 0 ? [X - 0.42, IN.XO, FL, 1.25, z - 1.2, z + 1.2] : [-IN.XO, -X + 0.42, FL, 1.25, z - 1.2, z + 1.2]);   // side altars
    for (let r = 0; r < PEWS.rows; r++) {
      const z = PEWS.z0 - r * PEWS.pitch;
      out.push(s > 0 ? [PEWS.x0, PEWS.x1, FL, FL + 0.98, z - 0.3, z + 0.27] : [-PEWS.x1, -PEWS.x0, FL, FL + 0.98, z - 0.3, z + 0.27]);
    }
    // communion rail either side of its gate
    out.push(s > 0 ? [CX + 0.75, 5.3, FL, FL + 1.05, -20.05, -19.75] : [-5.3, CX - 0.75, FL, FL + 1.05, -20.05, -19.75]);
  }
  // pulpit basket on the gospel-side pilaster
  out.push([-X + 0.35 - 1.15, -X + 0.35, 2.4, 3.75, RIBS[1] - 0.65, RIBS[1] + 0.65]);
  // choir loft slab and its parapet
  out.push([-X, X, LOFT.y - LOFT.t, LOFT.y, LOFT.z, Z0]);
  out.push([-X, X, LOFT.y, LOFT.y + 1.1, LOFT.z, LOFT.z + 0.3]);
  // loft columns
  for (const s of [-1, 1]) out.push([s * 3.0 - 0.3, s * 3.0 + 0.3, FL, LOFT.y - LOFT.t, LOFT.z + 0.05, LOFT.z + 0.65]);
  // high altar, retablo body, side stalls in the chancel
  out.push([CX - 1.6, CX + 1.6, CFL, CFL + 1.25, -34.0, -32.55]);
  out.push([CX - CA, CX + CA, CFL, 9.0, IN.CZ1, -34.0]);
  for (const s of [-1, 1]) out.push(s > 0 ? [CX + CA - 0.75, CX + CA, CFL, CFL + 1.6, -30.4, -23.0] : [CX - CA, CX - CA + 0.75, CFL, CFL + 1.6, -30.4, -23.0]);
  return out;
}

/** Points of convex hulls approximating the vaults from below (so the foot camera stops under them). */
export function vaultHulls(): number[][][] {
  const { R, SPR, Z0, Z1, CX, CA, CSPR, CBAY, CZ1, ZR } = IN;
  const hulls: number[][][] = [];
  const n = 10, t = 0.6;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI, pts: number[][] = [];
    for (const a of [a0, a1]) for (const r of [R, R + t]) for (const z of [Z1, Z0]) pts.push([Math.cos(a) * r, SPR + Math.sin(a) * r, z]);
    hulls.push(pts);
  }
  // chancel rear barrel (axis along z)
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI, a1 = ((i + 1) / 6) * Math.PI, pts: number[][] = [];
    for (const a of [a0, a1]) for (const r of [CA, CA + t]) for (const z of [CZ1, CBAY]) pts.push([CX + Math.cos(a) * r, CSPR + Math.sin(a) * r, z]);
    hulls.push(pts);
  }
  // chancel sail vault: 4 x 4 cells of the sphere through the bay's corners
  const zc = (ZR + CBAY) / 2, hz = (ZR - CBAY) / 2, Rs = Math.SQRT2 * CA;
  const h = (dx: number, dz: number) => CSPR + Math.sqrt(Math.max(0, Rs * Rs - dx * dx - dz * dz));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const pts: number[][] = [];
    for (const u of [i, i + 1]) for (const v of [j, j + 1]) {
      const dx = -CA + (u / 4) * 2 * CA, dz = -hz + (v / 4) * 2 * hz, y = h(dx, dz);
      pts.push([CX + dx, y - 0.05, zc + dz], [CX + dx, y + t, zc + dz]);
    }
    hulls.push(pts);
  }
  return hulls;
}
