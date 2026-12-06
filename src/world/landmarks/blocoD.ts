// Bairro da Caixa de Previdência, Bloco D 1º sector (Rua Padre Jorge Leiria, by the Escola Básica): the long white
// block of three floors (rés-do-chão, 1º, 2º) under a tiled gable roof, from the owner's Street View captures and
// the aerial. Walkable: the street door opens (E) onto the stair core (3 paces in, 3 steps up to the rés-do-chão
// landing with its two doors, then flights turning on half landings that are open balconies on the front, the lower
// one grey, the upper one blue) up to the 2º landing, where the 2º direito's door opens onto the flat as the owner
// drew it: hall and arrumação, a big sala (aquarium, TV wall, black sofas round the coffee table), the cozinha with
// its casa de banho, and three quartos (the gamer's with the white desk, wardrobe and the racing chair of nº 15).
// Both doors of each landing are in its back wall, one in each corner; the flat has no inner doors (open
// doorways). The other flats are not entered: their windows are shut glass and blinds.
import * as THREE from 'three';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { beam, gableRoof } from './kit';
import { addDoor } from '../doors';
import { CB, Fr, type P, glassMat, paintMat, plasterMat, textTex, tileMat } from './civicKit';
import { phMat } from './ref/phTex';
import { mergeStatic } from './mergeStatic';
import { racingChair } from './racingChair';

/** OSM ways drawn here instead of by the generic building pass (the block's two halves). */
export const BLOCO_D_BUILDINGS = [377012110, 377012112];

type Hole = [number, number, number, number];
const SW: P = [15.3, 714.3], SE: P = [50.7, 705.2];         // the front (south) corners, from OSM and the aerial
const L = Math.hypot(SE[0] - SW[0], SE[1] - SW[1]);         // 36.6 m of front
const D = 9.7, WT = 0.15;                                    // depth, outer walls
// the stair core of the east entrance (the owner's, near the east gable, as circled on his Street View): west wall,
// flights B (west) and A (east), east wall; half landings at the front (o 0..HL), floor landings at the back
// (LD..CN), the core's back wall CN..CBK with both flats' doors in it, one in each corner
const CS0 = 22.8, CW0 = 22.95, FB: [number, number] = [22.95, 24.25], FA: [number, number] = [24.37, 25.65], CW1 = 25.65, CS1 = 25.8;
const HL = -1.4, LD = -3.15, CN = -4.4, CBK = -4.52;
const CM = (CS0 + CS1) / 2;                                  // the esquerdo flats mirror the direito about the core
const FAKE = 12.15;                                          // the west entrance's core (outside only)

export function buildBlocoD(terrain: Terrain, phys: Physics): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'bloco-d';
  const cb = new CB(terrain, phys);
  const F = Fr.on(SW, SE);
  const Fn = F.sub(L, -D, 2), Fe = F.sub(L, 0, 3), Fw = F.sub(0, -D, 1);   // back (s' = L - s), east gable (s' = -o), west gable (s' = o + D)
  const corners = [SW, SE, F.W(0, -D), F.W(L, -D)];
  const G = Math.max(...[0.6, -0.5, -1.5, -2.4].map((o) => cb.ground(F.W(23.65, o)))), Y0 = Math.min(cb.base(corners), G) - 0.3;
  const RC = G + 0.51, M1 = G + 2.25, F1 = RC + 2.8, M2 = F1 + 1.4, F2 = F1 + 2.8, CE = F2 + 2.6, EAVE = CE + 0.25, RH = 2.1;

  // ---------- materials ----------
  const white = plasterMat('#f3f2ee'), inWall = plasterMat('#f7f6f2');
  const plinth = paintMat('#b9b6ae', 0.8, 0), frameW = paintMat('#f4f4f1', 0.4, 0.1), sill = paintMat('#dedbd3', 0.6, 0);
  const shutter = paintMat('#ece8de', 0.6, 0.05), dark = glassMat();
  const clear = new THREE.MeshStandardMaterial({ color: '#d8e8ee', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const tile = tileMat('#b8694a'), tread = paintMat('#d6d2c9', 0.4, 0), riser = paintMat('#aaa59b', 0.6, 0);
  const blue = paintMat('#a9c6dd', 0.8, 0), greyP = phMat('marble_01', 1.5, { color: '#b9bcbc', rough: 0.4 }), black = paintMat('#1d1e20', 0.5, 0.4);
  const doorGrey = paintMat('#8b9092', 0.5, 0.2), doorWhite = paintMat('#efeee9', 0.5, 0.05), steel = paintMat('#c3c6c8', 0.3, 0.8);
  const wood = phMat('oak_veneer_01', 0.8, { color: '#d9b98c', rough: 0.85 }), walnut = phMat('oak_veneer_01', 0.8, { color: '#8a6440', rough: 0.8 });
  const floorWood = phMat('laminate_floor_03', 1, { color: '#ffffff', rough: 0.6 }), floorTile = phMat('marble_01', 1.2, { color: '#ebe8e2', rough: 0.3 });
  const whiteF = paintMat('#f3f3f0', 0.35, 0.05), ceramic = new THREE.MeshStandardMaterial({ color: '#fbfbf9', roughness: 0.1, metalness: 0.02 });
  const leather = phMat('leather_white', 2, { color: '#262628', rough: 0.55 }), linen = paintMat('#eeebe4', 0.9, 0);
  const screen = new THREE.MeshStandardMaterial({ color: '#0b0d10', roughness: 0.15, metalness: 0.3, emissive: '#101820' });
  const ceilLamp = new THREE.MeshStandardMaterial({ color: '#f4f1ea', emissive: '#ffe9c4', emissiveIntensity: 0.5 });
  cb.b.setUV(white, 2.4); cb.b.setUV(inWall, 2.4); cb.b.setUV(tile, 1.6); cb.b.setUV(floorWood, 2.2); cb.b.setUV(floorTile, 1.2); cb.b.setUV(greyP, 1.2);

  // ---------- helpers in the frame (s along the front, west to east; o out to the front, inside < 0) ----------
  const box = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number, col = false) => {
    const a = Math.min(s0, s1), b = Math.max(s0, s1), c = Math.min(o0, o1), d = Math.max(o0, o1);
    if (b - a < 1e-3 || d - c < 1e-3 || y1 - y0 < 1e-3) return;
    cb.box(m, F, a, b, c, d, y0, y1);
    if (col) cb.solid(F, a, b, c, d, y0, y1);
  };
  const cut = (lo: number, hi: number, y0: number, y1: number, holes: Hole[], put: (a: number, b: number, y0: number, y1: number) => void) => {
    const hs = holes.map((h) => [Math.min(h[0], h[1]), Math.max(h[0], h[1]), h[2], h[3]] as Hole).filter((h) => h[1] > lo && h[0] < hi);
    const xs = [...new Set([lo, hi, ...hs.flatMap((h) => [Math.max(lo, h[0]), Math.min(hi, h[1])])])].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], m = (a + b) / 2;
      if (b - a < 1e-4) continue;
      const ys = hs.filter((h) => h[0] < m && h[1] > m).map((h) => [Math.max(y0, h[2]), Math.min(y1, h[3])]).filter((r) => r[1] > r[0]).sort((p, q) => p[0] - q[0]);
      let cy = y0;
      for (const [p, q] of ys) { if (p > cy) put(a, b, cy, p); cy = Math.max(cy, q); }
      if (cy < y1) put(a, b, cy, y1);
    }
  };
  /** Wall parallel to the front (thickness o0..o1) along s0..s1, holes along s. */
  const wallS = (m: THREE.Material, o0: number, o1: number, s0: number, s1: number, y0: number, y1: number, holes: Hole[] = []) =>
    cut(Math.min(s0, s1), Math.max(s0, s1), y0, y1, holes, (a, b, p, q) => box(m, a, b, o0, o1, p, q, true));
  /** Wall across the depth (thickness s0..s1) along o0..o1, holes along o. */
  const wallO = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, y0: number, y1: number, holes: Hole[] = []) =>
    cut(Math.min(o0, o1), Math.max(o0, o1), y0, y1, holes, (a, b, p, q) => box(m, s0, s1, a, b, p, q, true));
  const W3 = (s: number, o: number, y: number) => { const [x, z] = F.W(s, o); return new THREE.Vector3(x, y, z); };
  const pitched = (s: number, o: number, y: number, w: number, h: number, d: number, pitch: number) => {
    const [x, z] = F.W(s, o), R = phys.R, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, F.rot, 0, 'YXZ'));
    phys.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };
  /** A door leaf the player opens with E. alongS: in a wall parallel to the front, the leaf running +s from the hinge;
   *  otherwise in a wall across, running +o. */
  const door = (s: number, o: number, y: number, w: number, h: number, alongS: boolean, m: THREE.Material, openAngle: number, open = false, glass = false, lock?: { salt: string; hash: string }) => {
    const leaf = new THREE.Group();
    const add = (mm: THREE.Material, a0: number, a1: number, y0: number, y1: number, t0: number, t1: number) => {
      const me = new THREE.Mesh(alongS ? new THREE.BoxGeometry(a1 - a0, y1 - y0, t1 - t0) : new THREE.BoxGeometry(t1 - t0, y1 - y0, a1 - a0), mm);
      me.position.set(alongS ? (a0 + a1) / 2 : (t0 + t1) / 2, (y0 + y1) / 2, alongS ? (t0 + t1) / 2 : (a0 + a1) / 2);
      me.castShadow = me.receiveShadow = true; leaf.add(me);
    };
    if (glass) { add(m, 0, w, 0, 1.0, -0.02, 0.02); add(m, 0, w, h - 0.12, h, -0.02, 0.02); add(m, 0, 0.12, 1.0, h - 0.12, -0.02, 0.02); add(m, w - 0.12, w, 1.0, h - 0.12, -0.02, 0.02); add(dark, 0.12, w - 0.12, 1.0, h - 0.12, -0.005, 0.005); }
    else add(m, 0, w, 0, h, -0.02, 0.02);
    for (const t of [-0.06, 0.06]) add(steel, w - 0.16, w - 0.06, 0.98, 1.01, t - 0.01, t + 0.01);
    const [x, z] = F.W(s, o);
    addDoor(phys, grp, { hinge: new THREE.Vector3(x, y, z), rot: F.rot, leaf, openAngle, open, lock,
      leafBox: alongS ? [0, w, 0, h, -0.02, 0.02] : [-0.02, 0.02, 0, h, 0, w] });
  };

  // ---------- windows (the 2º direito as in the Street View; the esquerdo mirrors it, the west entrance's flats
  // repeat them; every floor alike) ----------
  type Win = { side: 'S' | 'N' | 'E'; at: number; w: number; h: number };
  const WINS: Win[] = [
    { side: 'S', at: 27.4, w: 0.6, h: 1.0 },     // cozinha, over the sink
    { side: 'S', at: 29.2, w: 1.0, h: 1.2 },     // cozinha
    { side: 'S', at: 34.5, w: 1.0, h: 1.2 },     // quarto 3
    { side: 'N', at: 29.95, w: 1.2, h: 1.3 },    // sala
    { side: 'N', at: 35.2, w: 1.0, h: 1.2 },     // quarto 1
    { side: 'E', at: -4.6, w: 0.9, h: 1.2 },     // quarto 2 (gaming), on the gable
  ];
  const holesS: Hole[] = [[23.15, 24.15, Y0, G + 2.05], [CW0, CW1, M1, M1 + 2.2], [CW0, CW1, M2, M2 + 2.2]];
  const holesN: Hole[] = [], holesE: Hole[] = [];
  const blinds = [0.25, 0.55, 0.8, 0.4, 0.15, 0.65, 0.35, 0.5, 0.7];
  let bi = 0;
  for (const yF of [RC, F1, F2]) for (const set of [0, 1, 2]) for (const w of WINS) {
    const live = yF === F2 && set === 0;   // the 2º direito: clear glass in a real opening
    const y = yF + (w.h < 1.1 ? 1.15 : w.side === 'N' ? 0.85 : 0.95);
    const st = { frame: frameW, glass: live ? clear : dark, cols: w.w < 0.8 ? 1 : 2, ft: 0.06, sill, blind: shutter, blindFrac: live ? 0.12 : blinds[bi++ % blinds.length] };
    if (w.side === 'E') {
      if (set === 1) continue;
      cb.win(set ? Fw : Fe, set ? w.at + D : -w.at, y, w.w, w.h, st);
      if (live) holesE.push([w.at - w.w / 2, w.at + w.w / 2, y, y + w.h]);
    } else {
      const s = set === 0 ? w.at : set === 1 ? 2 * CM - w.at : 2 * FAKE - (2 * CM - w.at);
      cb.win(w.side === 'S' ? F : Fn, w.side === 'S' ? s : L - s, y, w.w, w.h, st);
      if (live) (w.side === 'S' ? holesS : holesN).push([s - w.w / 2, s + w.w / 2, y, y + w.h]);
    }
  }
  // ---------- shell ----------
  wallS(white, 0, -WT, 0, L, Y0, EAVE, holesS);
  wallS(white, -D + WT, -D, 0, L, Y0, EAVE, holesN);
  wallO(white, 0, WT, 0, -D, Y0, EAVE);
  wallO(white, L - WT, L, 0, -D, Y0, EAVE, holesE);
  // grey plinth all round, a white band at the eaves
  cut(-0.02, L + 0.02, Y0, G + 0.45, [[23.07, 24.23, Y0, G + 1], [24.5, 25.45, Y0, G + 1], [FAKE - 0.95, FAKE + 0.05, Y0, G + 1], [FAKE + 0.3, FAKE + 1.15, Y0, G + 1]], (a, b, p, q) => box(plinth, a, b, 0, 0.025, p, q)); box(plinth, -0.02, L + 0.02, -D, -D - 0.025, Y0, G + 0.45);
  box(plinth, -0.025, 0, 0, -D, Y0, G + 0.45); box(plinth, L, L + 0.025, 0, -D, Y0, G + 0.45);
  // floors (the core left open), the roof slab over all
  const slab = (m: THREE.Material, y0: number, y1: number) => {
    box(m, WT, CS0, -WT, -D + WT, y0, y1, true); box(m, CS1, L - WT, -WT, -D + WT, y0, y1, true); box(m, CS0, CS1, CBK, -D + WT, y0, y1, true);
  };
  slab(inWall, Y0, RC); slab(inWall, F1 - 0.25, F1); slab(inWall, F2 - 0.25, F2);
  box(inWall, WT, L - WT, -WT, -D + WT, CE, EAVE, true);
  // gable roof (the ridge along the block), its gable walls, chimneys
  const over = 0.35, ry = EAVE - (RH * over) / (D / 2 + over);
  cb.geo(tile, gableRoof(L, D, RH, over), F, L / 2, -D / 2, ry);
  const tri = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, ry + RH - EAVE)]);
  for (const s of [0, L - WT]) cb.geo(white, new THREE.ExtrudeGeometry(tri, { depth: WT, bevelEnabled: false }), F, s, -D / 2, EAVE, Math.PI / 2);
  box(white, -0.3, L + 0.3, 0.15, 0.33, ry - 0.18, ry + 0.02); box(white, -0.3, L + 0.3, -D - 0.15, -D - 0.33, ry - 0.18, ry + 0.02);
  for (const [s, o] of [[8.6, -3.4], [27.8, -3.4], [12.4, -6.4], [24.0, -6.4]] as const) {
    box(white, s - 0.3, s + 0.3, o - 0.25, o + 0.25, EAVE, ry + RH + 0.55); box(white, s - 0.36, s + 0.36, o - 0.31, o + 0.31, ry + RH + 0.55, ry + RH + 0.62);
    box(paintMat('#7c7a74', 0.9, 0), s - 0.2, s + 0.2, o - 0.15, o + 0.15, ry + RH + 0.62, ry + RH + 0.72);
  }

  // ---------- the stair core ----------
  wallO(white, CS0, CW0, -WT, CBK, Y0, CE);
  wallO(white, CW1, CS1, -WT, CBK, Y0, CE);
  wallS(white, CN, CBK, CS0, CS1, Y0, CE, [[24.75, 25.6, F2, F2 + 2.05]]);
  /** A flight from (oA, y0) to (oB, y1) in n steps on the strip fs; `base`: the steps' blocks run down to it (null:
   *  a slab under each tread); the player walks a ramp through the nosings; a rail on the well side at rs. */
  const flight = (fs: [number, number], oA: number, oB: number, y0: number, y1: number, n: number, base: number | null, rs: number) => {
    const h = (y1 - y0) / n, run = oB - oA, r = run / n, dir = Math.sign(run);
    for (let i = 0; i < n; i++) {
      const a = oA + i * r, b = oA + (i + 1) * r, top = y0 + (i + 1) * h;
      box(riser, fs[0], fs[1], a, b, base ?? top - h - 0.18, top - 0.03);
      box(tread, fs[0], fs[1], a - dir * 0.02, b, top - 0.03, top);
    }
    const len = Math.abs(run) - Math.abs(r), rise = y1 - y0 - h, pitch = Math.atan(rise / len) * dir * -1;
    pitched((fs[0] + fs[1]) / 2, oA + (run - r) / 2, y0 + h + rise / 2 - 0.05, fs[1] - fs[0], 0.1, Math.hypot(len, rise) + Math.abs(r), pitch);
    if (rs > 0) {
      for (let i = 0; i < n; i += 2) box(black, rs - 0.012, rs + 0.012, oA + (i + 0.5) * r - 0.012, oA + (i + 0.5) * r + 0.012, y0 + (i + 1) * h, y0 + (i + 1) * h + 0.9);
      cb.b.add(black, beam(W3(rs, oA, y0 + h + 0.92), W3(rs, oB, y1 + 0.92), 0.045, 0.04));
    }
  };
  // ground: the passage from the door (3 paces), 3 steps up to the landing; under flight A the stair's own blocks
  box(tread, CW0, FB[1], -WT, -2.5, Y0, G + 0.02, true);
  flight(FB, -2.5, LD, G, RC, 3, Y0, 0);
  box(tread, CW0, CW1, LD, CN, Y0, RC, true);
  box(white, FB[1], FA[0], -WT, LD, Y0, RC + 0.2);   // the well's foot
  flight(FA, LD, HL, RC, M1, 8, Y0, FA[0] + 0.03);
  flight(FB, HL, LD, M1, F1, 5, null, FB[1] - 0.03);
  box(tread, CW0, CW1, LD, CN, F1 - 0.25, F1, true);
  flight(FA, LD, HL, F1, M2, 7, null, FA[0] + 0.03);
  flight(FB, HL, LD, M2, F2, 7, null, FB[1] - 0.03);
  box(tread, CW0, CW1, LD, CN, F2 - 0.25, F2, true);
  box(white, FA[0] - 0.12, CW1, LD + 0.012, LD - 0.012, F2, F2 + 0.95, true);      // top landing: guard over the well
  cb.b.add(black, beam(W3(FA[0] - 0.12, LD, F2 + 0.97), W3(CW1, LD, F2 + 0.97), 0.045, 0.04));
  // half landings: open balconies on the front with a parapet and a black railing (grey below, blue above)
  for (const [y, m] of [[M1, greyP], [M2, blue]] as const) {
    box(tread, CW0, CW1, -WT, HL, y - 0.2, y, true);
    box(tread, CS0 + 0.1, CS1 - 0.1, -WT, 0.45, y - 0.2, y, true);
    box(white, CS0 + 0.1, CS1 - 0.1, -WT, 0.45, y - 0.32, y - 0.2);
    box(m, CS0 + 0.1, CS1 - 0.1, 0.33, 0.45, y, y + 0.8, true);
    for (const s of [CS0 + 0.1, CS1 - 0.22]) box(m, s, s + 0.12, -WT, 0.45, y, y + 0.8, true);
    for (let s = CS0 + 0.16; s < CS1 - 0.1; s += 0.55) box(black, s - 0.015, s + 0.015, 0.37, 0.41, y + 0.8, y + 1.08);
    cb.b.add(black, beam(W3(CS0 + 0.12, 0.39, y + 1.08), W3(CS1 - 0.12, 0.39, y + 1.08), 0.04, 0.035));
  }
  // (no climbing onto the half landings' balconies from the street, nor from one to the next: an unseen wall in
  // front of them from under the lower one to the eaves, the player's climbs stop at 3.4 m)
  for (const c of [CM, FAKE]) {
    const a = c - (CS1 - CS0) / 2 + 0.05, b = c + (CS1 - CS0) / 2 - 0.05;
    cb.solid(F, a, b, 0.45, 0.5, M1 - 0.35, EAVE); for (const e of [a, b - 0.05]) cb.solid(F, e, e + 0.05, 0, 0.5, M1 - 0.35, EAVE);
  }
  // the name plate on the lower parapet, the intercom, the storage door beside the street door
  const plate = textTex(256, 128, (x) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#333'; x.lineWidth = 6; x.strokeRect(4, 4, 248, 120); x.fillStyle = '#222'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.fillText('BLOCO D', 128, 58); x.font = 'bold 34px sans-serif'; x.fillText('1º SECTOR', 128, 104); });
  cb.plane(plate, F, CS0 + 0.5, 0.455, M1 + 0.35, 0.5, 0.25);
  box(paintMat('#d9d4c4', 0.5, 0.1), 24.23, 24.4, 0, 0.03, G + 1.3, G + 1.62);
  box(doorWhite, 24.5, 25.45, 0, 0.03, G + 0.02, G + 2.0); box(steel, 25.25, 25.35, 0.03, 0.05, G + 1.0, G + 1.03);
  // the street door: grey, glazed, opens in (E); the frame
  box(doorGrey, 23.07, 23.15, 0.0, -0.1, G, G + 2.13); box(doorGrey, 24.15, 24.23, 0.0, -0.1, G, G + 2.13); box(doorGrey, 23.07, 24.23, 0.0, -0.1, G + 2.05, G + 2.13);
  door(23.15, -0.075, G + 0.02, 1.0, 2.02, true, doorGrey, Math.PI / 2, false, true);
  // the landings' doors: wood, both in the back wall, the esquerdo in the left corner, the direito in the right one
  // (the 2º direito's opens)
  for (const y of [RC, F1, F2]) {
    box(walnut, 23.0, 23.85, CN, CN + 0.03, y, y + 2.05); box(steel, 23.7, 23.8, CN + 0.03, CN + 0.05, y + 0.98, y + 1.01);
    if (y !== F2) { box(walnut, 24.75, 25.6, CN, CN + 0.03, y, y + 2.05); box(steel, 25.45, 25.55, CN + 0.03, CN + 0.05, y + 0.98, y + 1.01); }
    for (const [a, b] of [[22.95, 23.9], [24.7, 25.65]]) box(paintMat('#e7e2d4', 0.6, 0), a, b, CN, CN + 0.02, y + 2.05, y + 2.15);
  }
  // (the owner's keypad lock: only the hash is here, the code is his)
  door(24.75, (CN + CBK) / 2, F2 + 0.005, 0.85, 2.04, true, walnut, Math.PI / 2, false, false,
    { salt: 'vila-blocoD-2dto:', hash: '8a060fc824776ec04044c2fe9123314c9f6ede103640a4b2cbbe1ac0d41cc28e' });
  // the west entrance's core, outside only: the shut door, the half landings' balconies over a dark stairwell
  {
    const a = FAKE - 1.3, b = FAKE + 1.3;
    box(doorGrey, FAKE - 0.95, FAKE + 0.05, 0, 0.03, G, G + 2.05); box(dark, FAKE - 0.83, FAKE - 0.07, 0.03, 0.035, G + 1.0, G + 1.93);
    box(doorWhite, FAKE + 0.3, FAKE + 1.15, 0, 0.03, G + 0.02, G + 2.0);
    for (const [y, m] of [[M1, greyP], [M2, blue]] as const) {
      box(paintMat('#3d3f42', 0.9, 0), a + 0.15, b - 0.15, 0, 0.01, y + 0.8, y + 2.2);
      box(tread, a + 0.1, b - 0.1, 0, 0.45, y - 0.2, y, true); box(white, a + 0.1, b - 0.1, 0, 0.45, y - 0.32, y - 0.2);
      box(m, a + 0.1, b - 0.1, 0.33, 0.45, y, y + 0.8, true);
      for (const s of [a + 0.1, b - 0.22]) box(m, s, s + 0.12, 0, 0.45, y, y + 0.8, true);
      for (let s = a + 0.16; s < b - 0.1; s += 0.55) box(black, s - 0.015, s + 0.015, 0.37, 0.41, y + 0.8, y + 1.08);
      cb.b.add(black, beam(W3(a + 0.12, 0.39, y + 1.08), W3(b - 0.12, 0.39, y + 1.08), 0.04, 0.035));
    }
  }

  // ---------- 2º direito: walls (owner's plan), floors ----------
  const H = CE;
  wallO(inWall, 24.2, 24.3, CBK, -D + WT, F2, H);                                               // party wall with the esquerdo
  wallS(inWall, -6.17, -6.27, 24.3, CS1, F2, H);                                                 // hall | arrumação
  wallO(inWall, 25.75, 25.85, -6.27, -D + WT, F2, H, [[-9.4, -8.55, F2, F2 + 2.05]]);          // arrumação | sala
  wallS(inWall, -4.42, CBK, CS1, 31.3, F2, H, [[26.5, 27.3, F2, F2 + 2.05]]);                  // sala | cozinha + WC
  wallS(inWall, -2.45, -2.55, 28.9, 31.2, F2, H, [[30.3, 30.8, F2 + 1.75, F2 + 2.15]]);        // WC | cozinha (high window)
  wallO(inWall, 28.9, 29.0, -2.55, -4.42, F2, H);
  wallO(inWall, 31.2, 31.3, -WT, CBK, F2, H, [[-3.55, -2.8, F2, F2 + 2.05]]);                  // cozinha + WC | corridor
  wallO(inWall, 31.55, 31.65, -6.81, -D + WT, F2, H);                                           // quarto 1
  wallS(inWall, -6.81, -6.91, 31.55, L - WT, F2, H, [[31.75, 32.5, F2, F2 + 2.05]]);
  wallO(inWall, 32.55, 32.65, -WT, -6.81, F2, H, [[-4.4, -3.6, F2, F2 + 2.05], [-1.45, -0.65, F2, F2 + 2.05]]);   // quartos 2, 3
  wallS(inWall, -3.24, -3.34, 32.65, L - WT, F2, H);
  box(clear, 30.3, 30.8, -2.49, -2.51, F2 + 1.75, F2 + 2.15);
  box(floorWood, 24.3, L - WT, CBK, -D + WT, F2, F2 + 0.012);
  box(floorWood, 31.3, L - WT, -WT, CBK, F2, F2 + 0.012);
  box(floorTile, CS1, 31.2, -WT, -4.42, F2, F2 + 0.012);
  // the bathroom tiled to 2.1 m, round its door and window
  const tiles = (along: boolean, a0: number, a1: number, lo: number, hi: number, holes: Hole[]) =>
    cut(lo, hi, F2, F2 + 2.1, holes, (a, b, p, q) => (along ? box(floorTile, a, b, a0, a1, p, q) : box(floorTile, a0, a1, a, b, p, q)));
  tiles(true, -4.42, -4.4, 29.0, 31.2, []);
  tiles(true, -2.55, -2.57, 29.0, 31.2, [[30.3, 30.8, F2 + 1.75, F2 + 2.15]]);
  tiles(false, 29.0, 29.02, -4.42, -2.55, []);
  tiles(false, 31.18, 31.2, -4.42, -2.55, [[-3.55, -2.8, F2, F2 + 2.05]]);
  // white architraves round the doorways (no leaves inside: open, as he asked)
  const arch = paintMat('#f1efe9', 0.5, 0.05);
  for (const [alongS, at, a, b] of [[true, -4.47, 26.5, 27.3], [false, 25.8, -9.4, -8.55], [false, 31.25, -3.55, -2.8], [true, -6.86, 31.75, 32.5], [false, 32.6, -4.4, -3.6], [false, 32.6, -1.45, -0.65]] as const) {
    for (const e of [a - 0.06, b]) alongS ? box(arch, e, e + 0.06, at - 0.07, at + 0.07, F2, F2 + 2.05) : box(arch, at - 0.07, at + 0.07, e, e + 0.06, F2, F2 + 2.05);
    alongS ? box(arch, a - 0.06, b + 0.06, at - 0.07, at + 0.07, F2 + 2.05, F2 + 2.11) : box(arch, at - 0.07, at + 0.07, a - 0.06, b + 0.06, F2 + 2.05, F2 + 2.11);
  }

  // ---------- furniture ----------
  const fur = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, h0: number, h1: number, col = false) => box(m, s0, s1, o0, o1, F2 + h0, F2 + h1, col);
  const rbox = (m: THREE.Material, s0: number, s1: number, o0: number, o1: number, h0: number, h1: number, r: number) => {
    const ds = Math.abs(s1 - s0), dO = Math.abs(o1 - o0), dh = h1 - h0;
    cb.geo(m, new RoundedBoxGeometry(ds, dh, dO, 3, Math.min(r, ds / 2.01, dO / 2.01, dh / 2.01)), F, (s0 + s1) / 2, (o0 + o1) / 2, F2 + (h0 + h1) / 2);
  };
  const inner = new THREE.Group(); inner.name = 'bloco-d-props';
  const gltfs = new Map<string, Promise<THREE.Group>>();
  const prop = (id: string, s_: number, o: number, face: [number, number], o2: { w?: number; h?: number; y?: number; col?: [number, number, number]; keep?: boolean; tint?: string } = {}) => {
    const [x, z] = F.W(s_, o), [x1, z1] = F.W(s_ + face[0], o + face[1]);
    if (o2.col) {
      const [cw, cd, chh] = o2.col, a = Math.abs(face[0]) > Math.abs(face[1]);
      cb.solid(F, s_ - (a ? cd : cw) / 2, s_ + (a ? cd : cw) / 2, o - (a ? cw : cd) / 2, o + (a ? cw : cd) / 2, F2, F2 + chh);
    }
    let pr = gltfs.get(id);
    if (!pr) { pr = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/props/${id}/${id}.gltf`).then((g) => g.scene); gltfs.set(id, pr); }
    pr.then((scene) => {
      const m = scene.clone(true), bx = new THREE.Box3().setFromObject(m), size = bx.getSize(new THREE.Vector3());
      const turn = o2.w !== undefined && size.z > size.x * 1.15 && !o2.keep;
      const k = o2.w ? o2.w / Math.max(size.x, size.z) : o2.h ? o2.h / size.y : 1;
      m.scale.setScalar(k);
      const c = bx.getCenter(new THREE.Vector3());
      m.position.set(-c.x * k, -bx.min.y * k, -c.z * k);
      const tw = new THREE.Group(); tw.add(m); if (turn) tw.rotation.y = Math.PI / 2;
      const g = new THREE.Group(); g.add(tw); g.position.set(x, F2 + (o2.y ?? 0), z); g.rotation.y = Math.atan2(x1 - x, z1 - z);
      m.traverse((n) => { const mm = n as THREE.Mesh; if (mm.isMesh) { mm.castShadow = mm.receiveShadow = true; if (o2.tint) { const cm = (mm.material as THREE.MeshStandardMaterial).clone(); cm.color.set(o2.tint); mm.material = cm; } } });
      inner.add(g);
    }).catch((e) => console.warn('bloco-d prop', id, e));
  };
  const LAMPS: THREE.Vector3[] = [];
  const lampAt = (s_: number, o: number) => { cb.cyl(ceilLamp, F, s_, o, 0.17, 0.17, CE - 0.035, CE - 0.005, 16); LAMPS.push(W3(s_, o, CE - 0.7)); };
  /** Bed, head against the wall at o = o0 (or s = s0 when alongS). */
  const bed = (s0: number, s1: number, o0: number, o1: number, alongS: boolean, cover: THREE.Material, tables = true) => {
    const ds = Math.sign(s1 - s0), dO = Math.sign(o1 - o0), S = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)] as const;
    const head = phMat('leather_white', 1.5, { color: '#d9d2c6', rough: 0.8 });
    cb.solid(F, ...S(s0, s1), ...S(o0, o1), F2, F2 + 0.6);
    if (alongS) {
      rbox(walnut, ...S(s0 + ds * 0.08, s1), ...S(o0, o1), 0.08, 0.3, 0.02);
      rbox(linen, ...S(s0 + ds * 0.1, s1 - ds * 0.02), ...S(o0 + dO * 0.02, o1 - dO * 0.02), 0.3, 0.54, 0.06);
      rbox(cover, ...S(s0 + ds * 0.55, s1 + ds * 0.03), ...S(o0 - dO * 0.03, o1 + dO * 0.03), 0.26, 0.6, 0.07);
      rbox(head, ...S(s0, s0 + ds * 0.1), ...S(o0 - dO * 0.06, o1 + dO * 0.06), 0.1, 1.1, 0.04);
      const om = (o0 + o1) / 2, hw = Math.abs(o1 - o0) / 2, n = hw > 0.6 ? 2 : 1;
      for (let i = 0; i < n; i++) { const c = n === 2 ? om + (i - 0.5) * hw : om; rbox(linen, ...S(s0 + ds * 0.14, s0 + ds * 0.5), c - hw * (n === 2 ? 0.44 : 0.8), c + hw * (n === 2 ? 0.44 : 0.8), 0.52, 0.7, 0.08); }
      if (tables) for (const oc of [o0 - dO * 0.25, o1 + dO * 0.25]) prop('side_table_01', s0 + ds * 0.22, oc, [ds, 0], { w: 0.42, col: [0.42, 0.42, 0.55] });
    } else {
      rbox(walnut, ...S(s0, s1), ...S(o0 + dO * 0.08, o1), 0.08, 0.3, 0.02);
      rbox(linen, ...S(s0 + ds * 0.02, s1 - ds * 0.02), ...S(o0 + dO * 0.1, o1 - dO * 0.02), 0.3, 0.54, 0.06);
      rbox(cover, ...S(s0 - ds * 0.03, s1 + ds * 0.03), ...S(o0 + dO * 0.55, o1 + dO * 0.03), 0.26, 0.6, 0.07);
      rbox(head, ...S(s0 - ds * 0.06, s1 + ds * 0.06), ...S(o0, o0 + dO * 0.1), 0.1, 1.1, 0.04);
      const sm = (s0 + s1) / 2, hw = Math.abs(s1 - s0) / 2;
      for (const c of [sm - hw / 2, sm + hw / 2]) rbox(linen, c - hw * 0.44, c + hw * 0.44, ...S(o0 + dO * 0.14, o0 + dO * 0.5), 0.52, 0.7, 0.08);
      if (tables) for (const sc of [s0 - ds * 0.25, s1 + ds * 0.25]) prop('side_table_01', sc, o0 + dO * 0.22, [0, dO], { w: 0.42, col: [0.42, 0.42, 0.55] });
    }
  };
  /** Black leather sofa, its back on the side `back` (the seat looks the other way). */
  const sofa = (s0: number, s1: number, o0: number, o1: number, back: 'N' | 'S' | 'E' | 'W') => {
    cb.solid(F, s0, s1, o0, o1, F2, F2 + 0.85);
    rbox(leather, s0, s1, o0, o1, 0.08, 0.42, 0.05);
    const along = back === 'N' || back === 'S', len = along ? s1 - s0 : o1 - o0, n = Math.max(1, Math.round((len - 0.4) / 0.7));
    const bt = 0.22, arm = 0.2;
    const bs0 = back === 'W' ? s0 : back === 'E' ? s1 - bt : s0, bs1 = back === 'W' ? s0 + bt : back === 'E' ? s1 : s1;
    const bo0 = back === 'S' ? o1 - bt : back === 'N' ? o0 : o0, bo1 = back === 'S' ? o1 : back === 'N' ? o0 + bt : o1;
    rbox(leather, bs0, bs1, bo0, bo1, 0.3, 0.86, 0.07);
    for (const e of [0, 1]) {
      if (along) rbox(leather, e ? s1 - arm : s0, e ? s1 : s0 + arm, o0, o1, 0.3, 0.64, 0.06);
      else rbox(leather, s0, s1, e ? o1 - arm : o0, e ? o1 : o0 + arm, 0.3, 0.64, 0.06);
    }
    for (let i = 0; i < n; i++) {
      const a = (along ? s0 : o0) + arm + ((len - 2 * arm) * i) / n, b = (along ? s0 : o0) + arm + ((len - 2 * arm) * (i + 1)) / n;
      if (along) rbox(leather, a + 0.01, b - 0.01, back === 'N' ? o0 + bt : o0 + 0.03, back === 'N' ? o1 - 0.03 : o1 - bt, 0.42, 0.56, 0.06);
      else rbox(leather, back === 'W' ? s0 + bt : s0 + 0.03, back === 'W' ? s1 - 0.03 : s1 - bt, a + 0.01, b - 0.01, 0.42, 0.56, 0.06);
    }
  };
  /** A flat black TV on a wall: the wall face at `at` (o when alongS, else s), its screen looking `dir` (+1/-1). */
  const tv = (alongS: boolean, at: number, dir: number, c: number, w: number, y0: number) => {
    const h = w * 0.58;
    if (alongS) { fur(black, c - w / 2, c + w / 2, at, at + dir * 0.05, y0, y0 + h); fur(screen, c - w / 2 + 0.02, c + w / 2 - 0.02, at + dir * 0.05, at + dir * 0.052, y0 + 0.02, y0 + h - 0.02); }
    else { fur(black, at, at + dir * 0.05, c - w / 2, c + w / 2, y0, y0 + h); fur(screen, at + dir * 0.05, at + dir * 0.052, c - w / 2 + 0.02, c + w / 2 - 0.02, y0 + 0.02, y0 + h - 0.02); }
  };
  const coverA = phMat('rough_linen', 2, { color: '#8ea4b8', rough: 1 }), coverB = phMat('rough_linen', 2, { color: '#c9b49c', rough: 1 }), coverC = phMat('rough_linen', 2, { color: '#5d6168', rough: 1 });

  // hall: the wooden cabinet against the arrumação wall
  fur(wood, 24.35, 25.7, -6.17, -5.8, 0, 0.82, true); fur(walnut, 24.33, 25.72, -6.17, -5.78, 0.82, 0.86);
  prop('ceramic_vase_01', 25.3, -5.98, [0, 1], { h: 0.35, y: 0.86 });
  lampAt(25.05, -5.3);
  // arrumação: shelving, boxes, the ironing board
  const shelfM = paintMat('#9a9c9f', 0.5, 0.6), boxM = paintMat('#b08a5a', 0.9, 0);
  for (const [a, b, c, d] of [[24.32, 24.75, -6.4, -9.1], [24.3, 25.2, -9.1, -9.5]] as const) {
    fur(shelfM, a, b, c, d, 0, 0.02); for (const h of [0.45, 0.95, 1.45, 1.95]) fur(shelfM, a, b, c, d, h, h + 0.02);
    cb.solid(F, Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d), F2, F2 + 2.0);
  }
  for (const [s, o, h] of [[24.53, -7.0, 0.02], [24.53, -8.3, 0.47], [24.75, -9.3, 0.97], [24.95, -9.3, 0.47], [24.53, -7.7, 1.47], [24.95, -9.3, 1.47]] as const) fur(boxM, s - 0.17, s + 0.17, o - 0.17, o + 0.17, h, h + 0.3);
  fur(paintMat('#5f7f9a', 0.6, 0.2), 25.4, 25.7, -6.4, -6.45, 0, 1.35);   // ironing board, folded
  lampAt(25.05, -7.9);
  // sala: the big aquarium by the arrumação, the TV wall opposite the sofas, black sofas round the coffee table
  {
    const s0 = 25.9, s1 = 26.45, o0 = -8.16, o1 = -6.66;
    fur(black, s0, s1, o0, o1, 0, 0.75, true);
    fur(clear, s0 + 0.01, s1 - 0.01, o0 + 0.01, o1 - 0.01, 0.75, 1.45);
    const water = new THREE.MeshStandardMaterial({ color: '#4fa6c9', transparent: true, opacity: 0.35, roughness: 0.05, emissive: '#1d5f7a', emissiveIntensity: 0.5, depthWrite: false });
    fur(water, s0 + 0.03, s1 - 0.03, o0 + 0.03, o1 - 0.03, 0.8, 1.38);
    fur(paintMat('#d8c79e', 0.9, 0), s0 + 0.03, s1 - 0.03, o0 + 0.03, o1 - 0.03, 0.75, 0.82);
    const plantM = paintMat('#3d8a3a', 0.8, 0), fishM = [paintMat('#ff7a1a', 0.4, 0), paintMat('#ffd43b', 0.4, 0), paintMat('#3b7dff', 0.4, 0)];
    for (const [o, h] of [[-7.96, 0.45], [-7.7, 0.3], [-6.86, 0.4], [-7.1, 0.25]] as const) cb.cyl(plantM, F, s0 + 0.2, o, 0.015, 0.05, F2 + 0.82, F2 + 0.82 + h, 6);
    for (const [s, o, h, k] of [[26.15, -7.6, 1.1, 0], [26.2, -7.3, 1.2, 1], [26.1, -7.0, 1.0, 2], [26.23, -7.8, 0.95, 0], [26.1, -7.15, 1.28, 1]] as const) fur(fishM[k], s - 0.015, s + 0.015, o - 0.05, o + 0.05, h, h + 0.04);
    fur(black, s0, s1, o0, o1, 1.45, 1.5);
    fur(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#cfefff', emissiveIntensity: 1.2 }), s0 + 0.15, s1 - 0.15, o0 + 0.05, o1 - 0.05, 1.445, 1.45);
  }
  prop('modern_wooden_cabinet', 28.5, -9.3, [0, 1], { w: 1.8, col: [1.8, 0.45, 0.6] });   // TV unit
  tv(true, -D + WT, 1, 28.5, 1.5, 0.95);
  sofa(27.5, 29.7, -6.8, -5.95, 'S');
  sofa(30.7, 31.53, -8.7, -6.95, 'E');   // against quarto 1's wall
  fur(phMat('rough_linen', 3, { color: '#b9b2a6', rough: 1 }), 27.6, 29.6, -8.55, -6.95, 0.012, 0.022);   // rug, over the floor (no flicker)
  prop('modern_coffee_table_01', 28.6, -7.75, [0, 1], { w: 1.05, col: [1.05, 0.55, 0.45], y: 0.022 });
  prop('potted_plant_02', 27.15, -9.15, [0, 1], { h: 1.2 }); prop('potted_plant_04', 31.2, -9.15, [0, 1], { h: 1.0 });
  prop('hanging_picture_frame_01', 29.6, -4.56, [0, -1], { w: 0.8, y: 1.4 });
  for (const [s, o] of [[27.0, -7.3], [29.6, -7.3], [31.9, -5.6]] as const) lampAt(s, o);
  // cozinha: wooden units along the west wall and the front, the table for three against the bathroom wall with
  // its little TV, the grey fridge, the white termoacumulador on the bathroom wall, washer and dryer at the far end
  const top = paintMat('#3b3a38', 0.3, 0.1);
  fur(wood, CS1, 26.4, -4.0, -0.15, 0.1, 0.86, true); fur(top, CS1, 26.43, -4.0, -0.15, 0.86, 0.9);
  fur(wood, 26.4, 28.6, -0.75, -0.15, 0.1, 0.86, true); fur(top, 26.4, 28.6, -0.78, -0.15, 0.86, 0.9);
  fur(paintMat('#2c2a27', 0.9, 0), CS1, 28.6, -4.0, -0.15, 0, 0.1);
  fur(wood, CS1, 26.15, -4.0, -0.15, 1.45, 2.15); fur(wood, 26.15, 27.0, -0.5, -0.15, 1.45, 2.15); fur(wood, 27.8, 28.6, -0.5, -0.15, 1.45, 2.15);
  for (let o = -3.6; o < -0.3; o += 0.6) fur(steel, 26.4, 26.42, o - 0.12, o + 0.12, 0.72, 0.74);
  for (let s = 26.8; s < 28.5; s += 0.6) fur(steel, s - 0.12, s + 0.12, -0.75, -0.77, 0.72, 0.74);
  fur(black, CS1 + 0.05, 26.35, -2.5, -1.9, 0.9, 0.905);
  for (const o of [-2.35, -2.05]) cb.cyl(paintMat('#55585c', 0.4, 0.6), F, 26.08, o, 0.09, 0.09, F2 + 0.905, F2 + 0.91, 16);
  fur(steel, 27.05, 27.75, -0.65, -0.25, 0.86, 0.905); fur(steel, 27.38, 27.42, -0.22, -0.3, 0.9, 1.18);
  fur(paintMat('#8e9194', 0.35, 0.5), 28.3, 28.88, -2.45, -1.8, 0, 1.85, true);                  // fridge
  fur(steel, 28.33, 28.36, -1.8, -1.77, 1.0, 1.6);
  cb.cyl(whiteF, F, 29.45, -2.27, 0.22, 0.22, F2 + 1.35, F2 + 2.25, 20);                              // termoacumulador
  fur(steel, 29.43, 29.47, -2.27, -2.03, 1.1, 1.35);
  fur(wood, 28.0, 28.88, -4.35, -3.0, 0.72, 0.76, true);                                              // table
  for (const [s, o] of [[28.05, -4.3], [28.83, -4.3], [28.05, -3.05], [28.83, -3.05]] as const) fur(walnut, s - 0.025, s + 0.025, o - 0.025, o + 0.025, 0, 0.72);
  for (const o of [-4.05, -3.65, -3.25]) prop('dining_chair_02', 27.6, o, [1, 0], { h: 0.95, keep: true });
  tv(false, 28.9, -1, -3.6, 0.7, 1.25);
  for (const [s, k] of [[29.92, 0], [30.55, 1]] as const) {   // washer, dryer
    fur(paintMat('#b9bcbf', 0.35, 0.3), s, s + 0.6, -0.77, -0.17, 0, 0.85, true);
    cb.geo(paintMat('#2b3036', 0.15, 0.4), new THREE.CylinderGeometry(0.19, 0.19, 0.02, 24).rotateX(Math.PI / 2), F, s + 0.3, -0.775, F2 + 0.45, 0);
    fur(paintMat('#3a3e44', 0.4, 0.3), s + 0.05, s + 0.3 + k * 0.1, -0.77, -0.775, 0.74, 0.8);
  }
  prop('wall_clock', 27.8, -4.4, [0, 1], { w: 0.35, y: 1.9 });
  for (const [s, o] of [[27.2, -2.4], [30.0, -1.3]] as const) lampAt(s, o);
  // casa de banho: bathtub with a glass screen along the back, the vanity on the west wall, the toilet by the cozinha
  rbox(ceramic, 29.01, 30.75, -4.41, -3.7, 0, 0.56, 0.04); fur(paintMat('#e4eef2', 0.1, 0), 29.11, 30.65, -4.31, -3.8, 0.5, 0.565);
  cb.solid(F, 29.01, 30.75, -4.41, -3.7, F2, F2 + 0.56);
  fur(clear, 29.9, 30.75, -3.7, -3.71, 0.56, 1.95); fur(steel, 29.15, 29.18, -4.39, -4.36, 0.56, 1.95);
  {
    const bowl = new THREE.LatheGeometry([[0.0, 0], [0.13, 0], [0.15, 0.08], [0.16, 0.22], [0.19, 0.36], [0.2, 0.4], [0.17, 0.41], [0.15, 0.3], [0.04, 0.22]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
    cb.geo(ceramic, bowl, F, 30.2, -2.95, F2, 0, 1, 1, 1.25);
    cb.geo(ceramic, new THREE.CylinderGeometry(0.185, 0.185, 0.02, 28), F, 30.2, -2.95, F2 + 0.43, 0, 1, 1, 1.25);
    rbox(ceramic, 30.01, 30.39, -2.57, -2.75, 0.38, 0.82, 0.04);
    cb.solid(F, 29.98, 30.42, -3.3, -2.57, F2, F2 + 0.45);
  }
  fur(wood, 29.02, 29.47, -2.7, -3.45, 0.25, 0.8, true); fur(ceramic, 29.02, 29.49, -2.7, -3.45, 0.8, 0.86);
  fur(black, 29.02, 29.12, -3.05, -3.1, 0.86, 1.08); fur(paintMat('#cfd8db', 0.05, 0.6), 29.02, 29.03, -2.72, -3.43, 1.1, 1.85);
  lampAt(30.0, -3.4);
  lampAt(31.9, -2.3);   // the corridor
  // quarto 1: wardrobe on the west wall, the bed with its head on the south wall, the TV on the north wall, the window
  fur(walnut, 31.65, 32.25, -9.5, -7.6, 0, 2.2, true);
  fur(paintMat('#5a3f27', 0.6, 0), 32.25, 32.255, -8.56, -8.54, 0.05, 2.15); for (const o of [-8.7, -8.4]) fur(steel, 32.25, 32.28, o - 0.012, o + 0.012, 0.9, 1.4);
  bed(33.7, 35.5, -6.95, -8.85, false, coverA);
  tv(true, -D + WT, 1, 33.4, 1.0, 1.1);
  lampAt(34.0, -8.2);
  // quarto 2, the gamer's: bed under the north wall, white wardrobe on the gable, the white desk on the south wall
  // with the dual monitors, the PC and nº 15's racing chair
  bed(33.15, 34.7, -6.8, -4.85, false, coverC, false);
  prop('side_table_01', 34.95, -6.55, [0, 1], { w: 0.42, col: [0.42, 0.42, 0.55] });
  fur(whiteF, 35.8, L - WT, -6.8, -5.15, 0, 2.2, true); fur(paintMat('#dcdad4', 0.5, 0), 35.795, 35.8, -5.98, -5.97, 0.05, 2.15);
  for (const o of [-6.1, -5.85]) fur(steel, 35.77, 35.795, o - 0.012, o + 0.012, 0.85, 1.45);
  {
    const ds0 = 34.55, ds1 = L - WT - 0.02, do0 = -3.36, do1 = -4.08;
    rbox(whiteF, ds0, ds1, do1, do0, 0.72, 0.76, 0.01); cb.solid(F, ds0, ds1, do1, do0, F2, F2 + 0.76);
    for (const s of [ds0 + 0.05, ds1 - 0.08]) fur(whiteF, s, s + 0.04, do0 - 0.05, do1 + 0.05, 0, 0.72);
    fur(paintMat('#151518', 0.95, 0), ds0 + 0.2, ds1 - 0.2, do1 + 0.05, do0 - 0.1, 0.76, 0.765);
    const desktop = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveIntensity: 0.35, emissiveMap: textTex(512, 288, (x) => {
      const g = x.createLinearGradient(0, 0, 512, 288); g.addColorStop(0, '#0f3b5f'); g.addColorStop(0.6, '#1f7a8c'); g.addColorStop(1, '#f2a541'); x.fillStyle = g; x.fillRect(0, 0, 512, 288);
      x.fillStyle = 'rgba(10,10,14,0.85)'; x.fillRect(0, 270, 512, 18);
    }) });
    for (const [a, b] of [[34.85, 35.5], [35.55, 36.2]] as const) {
      rbox(black, a, b, -3.5, -3.53, 0.92, 1.3, 0.008); fur(desktop, a + 0.012, b - 0.012, -3.531, -3.532, 0.935, 1.285);
      fur(black, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, -3.46, -3.5, 0.765, 1.05); fur(black, (a + b) / 2 - 0.12, (a + b) / 2 + 0.12, -3.42, -3.62, 0.765, 0.775);
    }
    rbox(black, 35.15, 35.9, -3.75, -3.9, 0.765, 0.785, 0.008);
    fur(new THREE.MeshStandardMaterial({ color: '#00c8ff', emissive: '#00b4ff', emissiveIntensity: 1.2 }), 35.14, 35.91, -3.74, -3.91, 0.766, 0.768);
    cb.geo(black, new THREE.SphereGeometry(0.03, 16, 10), F, 36.05, -3.83, F2 + 0.772, 0, 1.3, 0.6, 2.0);
    rbox(black, 36.0, 36.25, -3.4, -3.86, 0, 0.5, 0.01); cb.solid(F, 36.0, 36.25, -3.4, -3.86, F2, F2 + 0.5);
    const rgb = new THREE.MeshStandardMaterial({ color: '#7a3cff', emissive: '#6a2cff', emissiveIntensity: 1.4 });
    for (const h of [0.12, 0.25, 0.38]) cb.geo(rgb, new THREE.TorusGeometry(0.05, 0.008, 6, 20).rotateY(Math.PI / 2), F, 35.998, -3.63, F2 + h, 0);
    const ch = racingChair(), [x0, z0] = F.W(35.5, -4.75), [x1, z1] = F.W(35.5, -3.75);
    ch.position.set(x0, F2 + 0.012, z0); ch.rotation.y = Math.atan2(x1 - x0, z1 - z0); grp.add(ch);
    cb.solid(F, 35.2, 35.8, -4.45, -5.1, F2, F2 + 1.3);
  }
  lampAt(34.6, -5.1);
  // quarto 3: a single bed on the gable, a small wardrobe, a chair in the corner clear of the door
  bed(L - WT, 34.4, -2.95, -1.95, true, coverB);
  fur(wood, 32.7, 33.3, -3.18, -2.1, 0, 2.0, true);
  prop('modern_arm_chair_01', 35.85, -0.6, [-1, 0], { w: 0.75, col: [0.7, 0.7, 0.8] });
  lampAt(34.6, -1.7);
  // the stairwell: a light on each landing
  for (const y of [RC, F1, F2]) { cb.cyl(ceilLamp, F, CM, -3.8, 0.15, 0.15, y + 2.5, y + 2.53, 14); LAMPS.push(W3(CM, -3.8, y + 1.8)); }

  // ---------- commit: the block merged into a few meshes per tile; the props near ----------
  const built = cb.build('bloco-d');
  try { grp.add(mergeStatic(built, { tile: 40 })); } catch (e) { console.error('bloco-d merge failed', e); grp.add(built); }
  grp.add(inner);
  // lights: the two nearest lamps when the player is in the block (the rooms are deep and the sun does not reach)
  const slots = [0, 1].map(() => { const pl = new THREE.PointLight(0xffe6c0, 0, 8, 2); pl.castShadow = false; grp.add(pl); return pl; });
  const c0 = F.W(L / 2, -D / 2);
  grp.userData.update = (_t: number, cam?: THREE.Camera) => {
    if (!cam) return;
    const p = cam.position, dx = p.x - F.ox, dz = p.z - F.oz, s = dx * F.tx + dz * F.tz, o = dx * F.nx + dz * F.nz;
    const inside = s > 0 && s < L && o < 0.5 && o > -D && p.y > G - 1 && p.y < EAVE;
    inner.visible = Math.hypot(p.x - c0[0], p.z - c0[1]) < 40;
    const near = inside ? LAMPS.map((v) => ({ v, d: v.distanceToSquared(p) + (Math.abs(v.y - p.y) > 2 ? 400 : 0) })).sort((a, b) => a.d - b.d) : [];
    slots.forEach((pl, i) => { if (near[i]) { pl.position.copy(near[i].v); pl.intensity = 3.2; } else pl.intensity = 0; });
  };
  return grp;
}
