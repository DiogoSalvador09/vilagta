// Places to eat and drink: every café, pastelaria, restaurant, bar, kebab and bakery in town (foodData.ts, baked from
// OSM + Diogo's VRSA place list by tools/bake-food.mjs) gets its shopfront on the real wall, under the fascia the
// building pass letters there (buildings.ts): a glazed front on a tiled riser with its door, the awning, and the
// projecting "CAFÉ" lightbox every Portuguese café has (generic, no brand). Colours from the street photos where we
// have them (data/refs/food), else the type's: a café dark with a red or green awning, a pastelaria cream and gold,
// a kebab red and yellow, a pizzeria green, a tasca in wood. Places the list lacks get their fascia here too. The
// terraces in front are streetlife.ts's.
import * as THREE from 'three';
import type { World } from '../data';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { CB, Fr, type P, glassMat, letters, paintMat, stoneMat, textTex } from './civicKit';
import { FOOD_PLACES, type FoodPlace } from './foodData';

/** Plain lettered name boards over shops (the place list's names, photo-read names): off at Diogo's call (4 Dec 2026,
 *  "that doesn't happen anywhere"). Real signage is built per shop from photos (landmarks/photoFronts.ts etc.). */
export const NAME_BOARDS = false;

type Kind = 'cafe' | 'pastry' | 'restaurant' | 'bar' | 'kebab' | 'pizza' | 'tasca' | 'icecream' | 'grill';
const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/** The place's type from its kind and its name (a "Pastelaria" tagged café is a pastelaria). */
export function foodKind(kind: string, name: string | null): Kind | null {
  const k = kind.toLowerCase(), n = norm(name ?? '');
  if (!/cafe|restaurant|bar|pub|bakery|pastry|ice.?cream|confectionery|fast.?food/.test(k)) return null;
  if (/kebab|kebaab|doner|shawarma/.test(n)) return 'kebab';
  if (/pizz/.test(n)) return 'pizza';
  if (/gelat|ice.?cream/.test(n + k)) return 'icecream';
  if (/pastel|padaria|panific|confeit|boca.?doce|salaodecha|saudades/.test(n) || /bakery|pastry|confectionery/.test(k)) return 'pastry';
  if (/tasca|taska|tasquinha|taberna/.test(n)) return 'tasca';
  if (/churrasc|grill|frango/.test(n)) return 'grill';
  if (/^bar$|pub/.test(k) || /^bar|capitulo|somaisuma/.test(n)) return 'bar';
  if (/restaurant|fast.?food/.test(k)) return 'restaurant';
  return 'cafe';
}
const STYLE: Record<Kind, { bg: string; fg: string; frame: string; awnings: (string | null)[]; blade?: string }> = {
  cafe: { bg: '#1f2a24', fg: '#f1e6c8', frame: '#2b2e31', awnings: ['#8c2320', '#1f4a33', '#2b2e31', '#8a6a3a', null], blade: 'CAFÉ' },
  pastry: { bg: '#f1e6c8', fg: '#7a5a1e', frame: '#e9e2cf', awnings: ['#e9dcae', '#c9a46a', '#7a5532'], blade: 'PASTELARIA' },
  restaurant: { bg: '#26352a', fg: '#f1e6c8', frame: '#3a2a22', awnings: ['#5a1f22', '#2b3a2a', '#3a2a22', null] },
  bar: { bg: '#141414', fg: '#e8c36a', frame: '#1c1c1c', awnings: [null, null, '#1c1c1c'], blade: 'BAR' },
  kebab: { bg: '#c8102e', fg: '#ffd23f', frame: '#2b2e31', awnings: ['#c8102e'] },
  pizza: { bg: '#1e5b34', fg: '#ffffff', frame: '#2b2e31', awnings: ['#1e5b34', '#8c2320'] },
  tasca: { bg: '#5a3a22', fg: '#f1e6c8', frame: '#5a3a22', awnings: [null, '#5a3a22'] },
  icecream: { bg: '#f6d6e2', fg: '#7a2e4e', frame: '#f4f4f1', awnings: ['#f6d6e2', '#bfe3e8'], blade: 'GELADOS' },
  grill: { bg: '#7a1f12', fg: '#ffd9a0', frame: '#3a2a22', awnings: ['#7a1f12', null] },
};
const PHOTO_SIGN = new Map<string, [string, string]>();
for (const p of FOOD_PLACES) if (p.name && p.look?.bg && p.look.fg) PHOTO_SIGN.set(norm(p.name), [p.look.bg, p.look.fg]);
/** Fascia colours for a food place's sign (buildings.ts): the photo's, else its type's; null for other shops. */
export function foodSignColours(kind: string, text: string): [string, string] | null {
  const ph = PHOTO_SIGN.get(norm(text)); if (ph) return ph;
  const k = foodKind(kind, text); return k ? [STYLE[k].bg, STYLE[k].fg] : null;
}

const hash = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const inPoly = ([x, y]: P, poly: P[]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

let bladeCache = new Map<string, THREE.MeshStandardMaterial>();
/** The lightbox face (one material per design, so all of them batch into a few draw calls). */
function bladeMat(cb: CB, text: string, bg: string): THREE.MeshStandardMaterial {
  const k = text + bg; let m = bladeCache.get(k); if (m) return m;
  const t = textTex(256, 256, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.strokeRect(10, 10, 236, 236);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    // a coffee cup over the word
    if (text === 'CAFÉ') { x.beginPath(); x.moveTo(92, 70); x.lineTo(164, 70); x.lineTo(156, 126); x.lineTo(100, 126); x.closePath(); x.fill(); x.lineWidth = 9; x.beginPath(); x.arc(170, 92, 14, -1.4, 1.4); x.stroke(); x.fillRect(80, 132, 96, 8); }
    let px = text.length > 6 ? 38 : 58; x.font = `bold ${px}px Arial, sans-serif`;
    while (x.measureText(text).width > 220 && px > 20) { px -= 2; x.font = `bold ${px}px Arial, sans-serif`; }
    x.fillText(text, 128, text === 'CAFÉ' ? 186 : 128);
  });
  m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.35 });
  cb.b.setUV(m, 1, true);
  bladeCache.set(k, m);
  return m;
}

export function buildFood(world: World, terrain: Terrain, phys: Physics): THREE.Group {
  const g = new THREE.Group(); g.name = 'food';
  const cb = new CB(terrain, phys);
  const byId = new Map(world.buildings.map((b) => [b.id, b]));
  const used = new Map<string, number>();   // wall -> shopfronts already on it (two places on one wall share it out)
  let n = 0;
  for (const p of FOOD_PLACES) {
    try { if (front(cb, p, byId.get(p.id), terrain, used)) n++; } catch (e) { console.warn('food', p.name, e); }
  }
  g.add(cb.build('food-fronts'));
  console.info(`food: ${n} shopfronts`);
  bladeCache = new Map();
  return g;
}

function front(cb: CB, p: FoodPlace, b: World['buildings'][number] | undefined, terrain: Terrain, used: Map<string, number>): boolean {
  if (!b || b.landmark || b.shell) return false;
  const kind = foodKind(p.kind, p.name); if (!kind) return false;
  const st = STYLE[kind], look = p.look ?? {};
  const n = b.pts.length / 2, pts: P[] = [];
  for (let i = 0; i < n; i++) pts.push([b.pts[i * 2], b.pts[i * 2 + 1]]);
  const a = pts[p.edge], c = pts[(p.edge + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  if (L < 2.6) return false;
  // the wall frame with o > 0 outside; s runs a -> c (flip if the outward frame runs the other way)
  let F = Fr.on(a, c), flip = false;
  if (inPoly(F.W(L / 2, 0.3), pts)) { F = Fr.on(c, a); flip = true; }
  // the same ground and fascia the building pass uses (buildings.ts): lowest terrain under the footprint
  let ground = Infinity; for (const q of pts) ground = Math.min(ground, terrain.heightAt(q[0], q[1]));
  if (ground < -0.5) ground = Math.max(ground, -0.5);
  const height = Math.max(3, p.h);
  const text = p.name ?? '';
  const signW = Math.min(L - 0.3, Math.max(1.8, text.length * 0.27), 5.5), signH = THREE.MathUtils.clamp(signW / 7.3, 0.32, 0.6);
  const tc = THREE.MathUtils.clamp(p.t * L, signW / 2 + 0.1, L - signW / 2 - 0.1);
  const sCentre = flip ? L - tc : tc;
  const signY = ground + Math.min(3.15, height - 0.6);
  const top = signY - signH / 2 - 0.1;                    // the shopfront stops under the fascia
  if (top - ground < 2.1) return false;
  // a second place on the same wall: keep the fronts apart
  const wk = p.id + ':' + p.edge, k = used.get(wk) ?? 0; used.set(wk, k + 1);
  const fw = THREE.MathUtils.clamp(Math.max(signW, 2.8), 2.0, Math.min(5.5, L - 0.6));
  const s0 = THREE.MathUtils.clamp(sCentre, fw / 2 + 0.3, L - fw / 2 - 0.3);
  const frame = paintMat(look.frame ?? st.frame, 0.45, 0.35), glass = glassMat('#1b2429'), riser = stoneMat('#b9b3a6', true);
  const sl = s0 - fw / 2, sr = s0 + fw / 2;
  // the painted ground floor (Capítulo's red), then the front: riser, door at one end, glazed bays
  if (look.paint) cb.box(paintMat(look.paint, 0.85, 0), F, sl - 0.6, sr + 0.6, 0, 0.015, ground - 0.2, signY + signH / 2 + 0.15);
  cb.box(frame, F, sl - 0.08, sr + 0.08, 0, 0.07, top - 0.05, top + 0.04);          // head
  cb.box(frame, F, sl - 0.08, sl, 0, 0.07, ground, top); cb.box(frame, F, sr, sr + 0.08, 0, 0.07, ground, top);   // jambs
  const doorLeft = hash(p.id * 7 + p.edge + k) < 0.5, dw = 1.05;
  const d0 = doorLeft ? sl : sr - dw, d1 = d0 + dw;
  cb.win(F, (d0 + d1) / 2, ground + 0.02, dw - 0.06, top - ground - 0.12, { frame, glass, cols: 1, rows: 1, ft: 0.07 });
  cb.box(paintMat('#c9ced2', 0.3, 0.9), F, doorLeft ? d1 - 0.2 : d0 + 0.14, doorLeft ? d1 - 0.14 : d0 + 0.2, 0.07, 0.1, ground + 0.95, ground + 1.35);   // handle
  const w0 = doorLeft ? d1 + 0.06 : sl, w1 = doorLeft ? sr : d0 - 0.06;
  if (w1 - w0 > 0.6) {
    cb.box(riser, F, w0, w1, 0, 0.06, ground - 0.2, ground + 0.5);
    cb.win(F, (w0 + w1) / 2, ground + 0.5, w1 - w0, top - ground - 0.6, { frame, glass, cols: Math.max(1, Math.round((w1 - w0) / 1.3)), rows: 1, ft: 0.06 });
  }
  // the awning: the photo's colour, else one of the type's (some places have none)
  const aw = look.awning !== undefined ? look.awning : st.awnings[Math.floor(hash(p.id * 13 + p.edge) * st.awnings.length)];
  if (aw && top - ground > 2.35) awning(cb, F, sl - 0.15, sr + 0.15, top + 0.02, aw, look.valance);
  // the projecting lightbox beside the front (cafés, pastelarias, bars, gelatarias)
  if (st.blade) {
    // past the end of the front AND of the fascia (a long name's board is wider than the front): never over the letters
    const side = doorLeft ? Math.max(sr, sCentre + signW / 2) + 0.45 : Math.min(sl, sCentre - signW / 2) - 0.45;
    if (side > 0.4 && side < L - 0.4) {
      const by = signY + 0.15, mat = bladeMat(cb, st.blade, kind === 'pastry' ? '#7a5a1e' : kind === 'bar' ? '#1c1c1c' : '#b3261e');
      cb.box(paintMat('#2b2e31', 0.5, 0.6), F, side - 0.02, side + 0.02, 0, 0.8, by + 0.3, by + 0.34);   // bracket
      const Fb = F.sub(side, 0.5, 1);
      cb.box(paintMat('#e9e9e6', 0.5, 0.2), Fb, -0.3, 0.3, -0.04, 0.04, by - 0.3, by + 0.3);
      cb.geo(mat, new THREE.PlaneGeometry(0.56, 0.56), Fb, 0, 0.045, by);
      cb.geo(mat, new THREE.PlaneGeometry(0.56, 0.56), Fb, 0, -0.045, by, Math.PI);
    }
  }
  // places missing from the place list: their own fascia (the listed ones are lettered by buildings.ts)
  if (NAME_BOARDS && !p.signed && text) {
    const [bg, fg] = look.bg && look.fg ? [look.bg, look.fg] : [st.bg, st.fg];
    cb.box(paintMat(bg, 0.6, 0.05), F, sCentre - signW / 2, sCentre + signW / 2, 0, 0.08, signY - signH / 2, signY + signH / 2);
    const th = Math.min(signH * 0.8, (signW - 0.2) / 8), tw = th * 8;
    cb.plane(letters(text.toUpperCase(), { color: fg, font: 'bold {px}px Arial, sans-serif', w: 1024, h: 128 }), F, sCentre, 0.085, signY, tw, th, { transparent: true });
  }
  return true;
}

/** A fold-out canvas awning from the wall at y, sloping 0.45 m down over 1.3 m, with a valance and side arms. */
function awning(cb: CB, F: Fr, s0: number, s1: number, y: number, colour: string, valance?: string) {
  const out = 1.3, drop = 0.45, P0 = F.W(s0, 0.05), P1 = F.W(s1, 0.05), Q1 = F.W(s1, out), Q0 = F.W(s0, out);
  const pos = [P0[0], y, P0[1], P1[0], y, P1[1], Q1[0], y - drop, Q1[1], Q0[0], y - drop, Q0[1]];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]);   // both faces
  geo.computeVertexNormals();
  const cloth = paintMat(colour, 0.9, 0);
  cb.b.add(cloth, geo);
  const v = valance ?? '#' + new THREE.Color(colour).multiplyScalar(0.7).getHexString();
  cb.box(paintMat(v, 0.9, 0), F, s0, s1, out - 0.02, out + 0.02, y - drop - 0.25, y - drop);
  for (const s of [s0 + 0.05, s1 - 0.05]) cb.box(paintMat('#3a3d40', 0.5, 0.6), F, s - 0.02, s + 0.02, 0.05, out, y - drop - 0.02, y - drop + 0.02);
}
