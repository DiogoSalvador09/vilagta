// Banco Montepio, Av. Min. Duarte Pacheco 50 on the corner of R. São Gonçalo de Lagos (OSM 377271874), rebuilt from
// Ricardo's Street View shots (May 2026) and the floor plan he drew. Walkable inside.
//
// Outside: the pink four-storey block. On the avenue the ground floor stands back behind an arcade of round pink
// columns on beige bases; the yellow Banco Montepio band runs along the beam and round the corner down the side
// street, where the ground floor is clad in beige stone with blue-framed windows. Upstairs: white-framed windows with
// roller shutters, balconies with white rails on the avenue, a cornice at each floor, the air-conditioner on the side.
//
// Inside, from the plan (entrance on the avenue, so the plan's left is north):
//  - the lobby: the outer doors slide open as you come close; on the left the cash machine pair (screen ATM + the
//    coin/cheque deposit unit, as in Montepio's own photo) against a wall in a yellow niche, a paper bin on its right;
//    a chair and a plant by the front window. Then a glass screen with an automatic sliding door, the same.
//  - the hall: the long counter on the left (marble top and front) with the tellers' desks and cabinets behind,
//    two advisers' desks with chairs at the back, a plant between them, waiting chairs and plants down the right
//    (the side-street windows).
//  - at the back: the meeting room (oval table, eight chairs, screen) and the manager's office; their doors swing
//    either way when you walk into them, stay open while you lean on them and swing shut a second after.
//  - the vault, in the north-east corner: a round steel door (shut: it does not open), and inside walls of safe
//    deposit boxes with brass hinges, shelves of gold bars, bricks of euro notes on a trolley and on a steel table.
// Lights: ceiling panels everywhere, which come on with the night (the rooms are lit by a few shader lights of this
// module only: no scene lights added, nothing recompiles).
//
// Poly Haven (CC0): modern_arm_chair_01, dining_chair_02, drawer_cabinet, modern_wooden_cabinet, pachira_aquatica_01,
// potted_plant_02, modern_ceiling_lamp_01, projector_screen, fancy_picture_frame_01, wall_clock,
// korean_fire_extinguisher_01, security_camera_02, industrial_storage_cart, exterior_aircon_unit, side_table_01;
// textures marble_01 (counter, stone cladding), granite_tile (floors), white_plaster_02 (walls).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Terrain } from '../ground';
import type { Physics } from '../../sim/physics';
import { CB, Fr, textTex, type P } from './civicKit';
import { nightUniforms } from '../lighting';
import type { ChurchCtx } from './church';

const BASE = import.meta.env.BASE_URL;
/** The OSM building this module draws (data.ts makes it a landmark). */
export const MONTEPIO_BUILDINGS = [377271874];
const RING: P[] = [[-150.5, 419.8], [-167.5, 424.1], [-170.6, 410.5], [-155.4, 406.7], [-154.6, 409.6], [-153.2, 409.2]];
const A: P = [-170.6, 410.5], B: P = [-167.5, 424.1], C: P = [-150.5, 419.8];   // NW, SW, SE corners

// levels (m over the pavement)
const FL = 0.12, CEIL = 3.2, SLAB = 3.65, STOREY = 3.0, ROOF = SLAB + 3 * STOREY;
// the plan in the avenue front's frame: s from the north corner along the front, d in from the front
const SN = 0.25, SS = 13.7;                 // inner faces of the north and south walls
const DF = 2.4;                             // the shop front, behind the arcade
const DV = 6.4;                             // the glass screen between the lobby and the hall
const LW = 4.2;                             // the lobby's north side: a wall, nothing behind it (Ricardo 5 Dec)
const LE = 9.05;                            // the lobby's south end: a glass screen across, just past the door (Ricardo 5 Dec)
const DR = 13.95;                           // the wall of the back rooms
const DE = 17.15, DEN = 15.5, SNOTCH = 2.75; // back wall (and the notch north of s = 2.75)
const YEL = '#ffd000', NAVY = '#1e2a55', BLUE = '#1f4f9f';

// ---------- materials ----------
const tl = new THREE.TextureLoader();
function phTex(id: string, kind: 'diff' | 'nor' | 'rough'): THREE.Texture {
  const dir = id === 'plastered_wall_03' ? 'hotelaria' : 'montepio';
  const t = tl.load(`${BASE}assets/tex/${dir}/${id}_${kind}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (kind === 'diff') t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function phMat(id: string, r: number, g: number, b: number, nScale = 0.6, rough = 1): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map: phTex(id, 'diff'), normalMap: phTex(id, 'nor'), roughnessMap: phTex(id, 'rough'), normalScale: new THREE.Vector2(nScale, nScale), roughness: rough, metalness: 0 });
  m.color.setRGB(r, g, b);
  return m;
}
const mat = (color: THREE.ColorRepresentation, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// ---------- the rooms' own lights (shader-only) ----------
const NL = 10;
const IL = {
  uILP: { value: Array.from({ length: NL }, () => new THREE.Vector3(0, -1e4, 0)) },
  uILC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  uILOn: { value: 0.3 },
};
const litDone = new WeakSet<THREE.Material>();
/** Adds the module's ceiling lights to a material (its own materials only: never a town-wide shared one). */
function lit<T extends THREE.Material>(m: T): T {
  if (litDone.has(m)) return m;
  litDone.add(m);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, IL);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIwp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvIwp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vIwp; uniform vec3 uILP[${NL}]; uniform vec3 uILC[${NL}]; uniform float uILOn;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz); vec3 acc = vec3(0.0);
  for (int i = 0; i < ${NL}; i++) { vec3 dl = uILP[i] - vIwp; float r2 = dot(dl, dl);
    float nd = max(dot(nW, dl * inversesqrt(r2 + 1e-4)), 0.0);
    acc += uILC[i] * (0.18 + 0.82 * nd) / (1.0 + 0.42 * r2); }
  totalEmissiveRadiance += diffuseColor.rgb * acc * uILOn; }`);
  };
  m.customProgramCacheKey = () => 'montepio-il';
  return m;
}

// ---------- canvas textures ----------
// The real logo (Wikimedia Commons, "Banco Montepio logo.svg", public domain): the yellow square with the white pelican
// and the navy "Banco Montepio", 1280 x 217 px, the square is its first 217 px. Canvas textures that draw it are drawn
// again once it has loaded.
const LOGO = new Image();
let logoReady = false;
const redraws: (() => void)[] = [];
LOGO.onload = () => { logoReady = true; for (const r of redraws.splice(0)) r(); };
LOGO.src = `${BASE}assets/tex/montepio/logo_full.png`;
function textTexL(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const t = textTex(w, h, draw);
  if (!logoReady) redraws.push(() => { const c = t.image as HTMLCanvasElement, x = c.getContext('2d')!; x.clearRect(0, 0, c.width, c.height); draw(x); t.needsUpdate = true; });
  return t;
}
/** The whole logo (pelican square + name) at height S: returns false while the image is still loading. */
function fullLogo(x: CanvasRenderingContext2D, X: number, Y: number, S: number): boolean {
  if (!logoReady) return false;
  x.drawImage(LOGO, X, Y, S * (1280 / 217), S);
  return true;
}
function logo(x: CanvasRenderingContext2D, X: number, Y: number, S: number) {
  if (logoReady) { x.drawImage(LOGO, 0, 0, 217, 217, X, Y, S, S); return; }
  // the white square with the yellow folded sail
  const g = x.createLinearGradient(X, Y, X + S, Y + S); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fff4c4');
  x.fillStyle = g; x.fillRect(X, Y, S, S);
  x.fillStyle = YEL;
  x.beginPath(); x.moveTo(X + S * 0.18, Y + S * 0.86); x.lineTo(X + S * 0.5, Y + S * 0.14); x.lineTo(X + S * 0.62, Y + S * 0.4); x.lineTo(X + S * 0.4, Y + S * 0.86); x.closePath(); x.fill();
  x.fillStyle = '#f2b900';
  x.beginPath(); x.moveTo(X + S * 0.44, Y + S * 0.86); x.lineTo(X + S * 0.64, Y + S * 0.44); x.lineTo(X + S * 0.84, Y + S * 0.86); x.closePath(); x.fill();
}
/** The yellow band: `marks` = where the logo + name sit, as fractions of its length. */
function bandTex(len: number, marks: { at: number; logoLeft: boolean }[]): THREE.CanvasTexture {
  const H = 128, Wd = Math.round(len * 170);
  return textTexL(Wd, H, (x) => {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffe23a'); g.addColorStop(0.5, YEL); g.addColorStop(1, '#f0c400');
    x.fillStyle = g; x.fillRect(0, 0, Wd, H);
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, H - 4, Wd, 4); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, 0, Wd, 3);
    for (const m of marks) {
      x.font = '600 96px "Segoe UI", "Myriad Pro", Arial, sans-serif'; x.textBaseline = 'middle';
      const tw = x.measureText('Banco Montepio').width, cx = m.at * Wd;
      const lx = m.logoLeft ? cx - (tw + 130) / 2 : cx + (tw + 130) / 2 - 110;
      if (fullLogo(x, cx - (110 * 1280 / 217) / 2, 9, 110)) continue;
      logo(x, lx, 9, 110);
      x.fillStyle = NAVY; x.textAlign = 'left';
      x.fillText('Banco Montepio', m.logoLeft ? lx + 130 : lx - 20 - tw, H / 2 + 4);
    }
  });
}
function atmScreenTex(): THREE.CanvasTexture {
  return textTexL(256, 340, (x) => {
    x.fillStyle = '#f7f3e2'; x.fillRect(0, 0, 256, 340);
    x.fillStyle = YEL; x.fillRect(0, 0, 256, 34); logo(x, 8, 5, 24); x.fillStyle = NAVY; x.font = '600 15px "Segoe UI", Arial'; x.fillText('Banco Montepio', 40, 23);
    x.fillStyle = NAVY; x.font = '20px "Segoe UI", Arial'; x.textAlign = 'center'; x.fillText('Conheça a nova Chave24', 128, 66);
    x.font = 'bold 15px Arial'; x.fillText('Aqui pode', 128, 92);
    for (let i = 0; i < 4; i++) { x.fillStyle = '#f5c400'; x.beginPath(); x.arc(70 + (i % 2) * 116, 125 + Math.floor(i / 2) * 50, 18, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(62 + (i % 2) * 116, 118 + Math.floor(i / 2) * 50, 16, 12); }
    x.fillStyle = '#333'; x.font = '12px Arial'; x.textAlign = 'left';
    ['Levantar notas e moedas', 'Entregar cheques', 'Consultar saldos e movimentos'].forEach((t, i) => { x.fillStyle = YEL; x.fillRect(22, 214 + i * 18, 8, 8); x.fillStyle = '#333'; x.fillText(t, 36, 222 + i * 18); });
    const g = x.createLinearGradient(0, 270, 256, 340); g.addColorStop(0, '#ffd400'); g.addColorStop(1, '#9cc3e0');
    x.fillStyle = g; x.fillRect(12, 274, 232, 58); x.fillStyle = NAVY; x.font = 'bold 18px Arial'; x.fillText('MARCA', 24, 298); x.fillText('SUPERBRAND', 24, 320);
  });
}
/** Safe deposit boxes: a 2 x 2 m tile, colour + a bump map (gaps down, hinges up). */
function depositTex(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const S = 1024, cols = 8, cw = S / cols;
  const rows = [0.15, 0.15, 0.15, 0.15, 0.15, 0.15, 0.15, 0.15, 0.15, 0.15, 0.25, 0.25].map((h) => h * (S / 2));
  const draw = (x: CanvasRenderingContext2D, bump: boolean) => {
    x.fillStyle = bump ? '#202020' : '#15181a'; x.fillRect(0, 0, S, S);
    let n = 201;
    for (let c = 0; c < cols; c++) {
      let y = 0;
      for (const h of rows) {
        const X = c * cw + 3, Y = y + 3, Wc = cw - 6, Hc = h - 6;
        if (bump) { x.fillStyle = '#909090'; x.fillRect(X, Y, Wc, Hc); }
        else {
          const g = x.createLinearGradient(X, Y, X + Wc, Y); g.addColorStop(0, '#8d9396'); g.addColorStop(0.45, '#c3c8ca'); g.addColorStop(1, '#868c8f');
          x.fillStyle = g; x.fillRect(X, Y, Wc, Hc);
          x.globalAlpha = 0.06; for (let k = 0; k < 40; k++) { x.fillStyle = k % 2 ? '#fff' : '#000'; x.fillRect(X, Y + Math.random() * Hc, Wc, 1); } x.globalAlpha = 1;
          x.fillStyle = '#2a2a2a'; x.font = '13px Arial'; x.textAlign = 'right'; x.fillText(String(n), X + Wc - 8, Y + 18);
        }
        // brass hinge strip down the left and the key lock
        x.fillStyle = bump ? '#f0f0f0' : '#c9a24a'; x.fillRect(X + 2, Y + 4, 7, Hc - 8);
        if (!bump) { x.fillStyle = '#7a5a1c'; for (let k = 0; k < 3; k++) x.fillRect(X + 2, Y + 4 + ((Hc - 8) * (k + 0.5)) / 3, 7, 2); }
        x.fillStyle = bump ? '#ffffff' : '#d8b25a'; x.beginPath(); x.arc(X + Wc - 22, Y + Hc / 2, 7, 0, 7); x.fill();
        if (!bump) { x.fillStyle = '#3a2a10'; x.fillRect(X + Wc - 23, Y + Hc / 2 - 3, 2, 6); }
        y += h; n++;
      }
    }
  };
  const map = textTexL(S, S, (x) => draw(x, false)), bump = textTexL(S, S, (x) => draw(x, true));
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  bump.colorSpace = THREE.NoColorSpace;
  return { map, bump };
}
const NOTES: [string, string, string][] = [['50', '#e48a3c', '#f6c79a'], ['20', '#3d6fb5', '#a9c4e8'], ['100', '#3f9a55', '#b5dfb9'], ['10', '#d9534f', '#f1b2ae']];
/** Euro notes, top view of a banded bundle: one per atlas column. */
function noteTex(): THREE.CanvasTexture {
  return textTexL(1024, 256, (x) => {
    NOTES.forEach(([v, c, l], i) => {
      const X = i * 256;
      const g = x.createLinearGradient(X, 0, X + 256, 256); g.addColorStop(0, l); g.addColorStop(0.5, c); g.addColorStop(1, l);
      x.fillStyle = g; x.fillRect(X, 0, 256, 256);
      x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 3; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(X + 70, 130, 30 + k * 12, Math.PI, 0); x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = 'bold 70px Arial'; x.textAlign = 'right'; x.fillText(v, X + 246, 76);
      x.font = 'bold 24px Arial'; x.fillText('EURO', X + 246, 236);
      x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.ellipse(X + 190, 150, 34, 44, 0, 0, 7); x.fill();
      // the paper band
      x.fillStyle = '#efe9d8'; x.fillRect(X + 108, 0, 44, 256); x.fillStyle = '#2a2a2a'; x.font = 'bold 13px Arial'; x.save(); x.translate(X + 136, 128); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillText(`${Number(v) * 100} €`, 0, 0); x.restore();
    });
  });
}
function edgeTex(): THREE.CanvasTexture {
  return textTexL(256, 64, (x) => {
    x.fillStyle = '#e6e0cf'; x.fillRect(0, 0, 256, 64);
    for (let y = 0; y < 64; y += 2) { x.fillStyle = `rgba(90,80,60,${0.15 + Math.random() * 0.2})`; x.fillRect(0, y, 256, 1); }
    x.fillStyle = '#d9cfb4'; x.fillRect(110, 0, 36, 64);
  });
}
function shutterTex(): THREE.CanvasTexture {
  const t = textTexL(64, 128, (x) => { x.fillStyle = '#ecebe6'; x.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 8) { x.fillStyle = '#b9b8b2'; x.fillRect(0, y, 64, 1); x.fillStyle = '#fbfbf8'; x.fillRect(0, y + 1, 64, 1); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function blindTex(): THREE.CanvasTexture {
  const t = textTexL(64, 128, (x) => { x.fillStyle = '#dfe2e2'; x.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 6) { x.fillStyle = '#a9aeb0'; x.fillRect(0, y, 64, 1); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function posterTex(kind: number): THREE.CanvasTexture {
  return textTexL(256, 384, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, kind ? '#1e2a55' : '#ffd000'); g.addColorStop(1, kind ? '#3a5b9c' : '#ffe76a');
    x.fillStyle = g; x.fillRect(0, 0, 256, 384);
    x.fillStyle = kind ? '#fff' : NAVY; x.textAlign = 'left'; x.font = 'bold 30px "Segoe UI", Arial';
    const lines = kind ? ['Crédito', 'Habitação', 'à sua medida'] : ['Poupar', 'nunca foi', 'tão simples'];
    lines.forEach((l, i) => x.fillText(l, 20, 70 + i * 38));
    x.fillStyle = kind ? '#ffd000' : '#fff'; x.beginPath(); x.arc(170, 260, 60, 0, 7); x.fill();
    x.fillStyle = kind ? NAVY : '#1e2a55'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.fillText(kind ? 'TAN' : '+', 170, 270);
    logo(x, 18, 330, 40); x.fillStyle = kind ? '#fff' : NAVY; x.font = '600 18px "Segoe UI", Arial'; x.textAlign = 'left'; x.fillText('Banco Montepio', 66, 356);
  });
}
function screenTex(kind: number): THREE.CanvasTexture {
  return textTexL(256, 160, (x) => {
    x.fillStyle = kind === 2 ? '#0e1a33' : '#eef2f6'; x.fillRect(0, 0, 256, 160);
    if (kind === 2) { x.fillStyle = YEL; x.font = 'bold 26px "Segoe UI", Arial'; x.fillText('Senha', 20, 50); x.fillStyle = '#fff'; x.font = 'bold 64px Arial'; x.fillText('A 047', 20, 128); return; }
    x.fillStyle = YEL; x.fillRect(0, 0, 256, 18); x.fillStyle = '#c8d3df'; x.fillRect(0, 18, 50, 142);
    x.fillStyle = '#7d8ea3'; for (let k = 0; k < 7; k++) x.fillRect(60, 30 + k * 17, 120 + ((k * 37) % 60), 6);
    x.fillStyle = kind ? '#2f6fb3' : '#e0a400'; x.fillRect(200, 40, 40, 90);
  });
}

// ---------- the module ----------
export function buildMontepio(terrain: Terrain, phys: Physics | null): THREE.Group {
  const grp = new THREE.Group(); grp.name = 'montepio';
  const cb = new CB(terrain, phys);
  const F = Fr.on(A, B);   // t: north -> south along the avenue front; n: west, out to the avenue
  // the floor sits on the highest ground inside the footprint (the paving's camber came up through it), the pavement
  // round it is drawn down to the lowest
  let g = -1e9;
  for (let s = 0.3; s < 13.9; s += 0.5) for (let d = 0.2; d < 17.3; d += 0.5) { const [x, z] = F.W(s, -d); g = Math.max(g, cb.ground([x, z])); }
  const Y = (y: number) => g + y;
  const W = (s: number, d: number): P => F.W(s, -d);
  const DIR = { W: [F.nx, F.nz], E: [-F.nx, -F.nz], S: [F.tx, F.tz], N: [-F.tx, -F.tz] } as const;
  type Face = keyof typeof DIR;
  /** A frame at (s, d) facing `f`: its s runs to the right seen from in front, its o comes out toward the viewer. */
  const at = (s: number, d: number, f: Face | number): Fr => {
    let vx: number, vz: number;
    if (typeof f === 'number') { const c = Math.cos(f), sn = Math.sin(f); vx = c * F.tx - sn * F.nx; vz = c * F.tz - sn * F.nz; }   // angle from +s toward +d
    else [vx, vz] = DIR[f];
    const [x, z] = W(s, d);
    return new Fr(x, z, vz, -vx);
  };
  const bx = (m: THREE.Material, s0: number, s1: number, d0: number, d1: number, y0: number, y1: number) => cb.box(m, F, s0, s1, -d1, -d0, Y(y0), Y(y1));
  const solid = (s0: number, s1: number, d0: number, d1: number, y0 = 0, y1 = CEIL) => cb.solid(F, s0, s1, -d1, -d0, Y(y0), Y(y1));
  const wall = (m: THREE.Material, s0: number, s1: number, d0: number, d1: number, y0 = 0, y1 = CEIL) => { bx(m, s0, s1, d0, d1, y0, y1); solid(s0, s1, d0, d1, y0, y1); };
  /** A flat picture on a wall: centre (s, d, y), facing f, size w x h. */
  const pic = (m: THREE.Material | THREE.Texture, f: Face | number, s: number, d: number, y: number, w: number, h: number) => {
    const mm = m instanceof THREE.Material ? m : lit(new THREE.MeshStandardMaterial({ map: m, roughness: 0.5 }));
    const fr = at(s, d, f);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mm);
    p.position.set(fr.ox, Y(y), fr.oz); p.rotation.y = fr.face; cb.extras.push(p); return p;
  };
  /** A tiled panel (repeating texture) on a wall. */
  const tiled = (m: THREE.Material, f: Face, s: number, d: number, y0: number, w: number, h: number, tile: number) => {
    const pg = new THREE.PlaneGeometry(w, h), uv = pg.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * w) / tile, (uv.getY(k) * h) / tile);
    const fr = at(s, d, f), p = new THREE.Mesh(pg, m);
    p.position.set(fr.ox, Y(y0 + h / 2), fr.oz); p.rotation.y = fr.face; cb.extras.push(p); return p;
  };

  // materials
  const pink = phMat('white_plaster_02', 2.45, 1.86, 1.66, 0.3);
  const stone = phMat('marble_01', 1.32, 1.34, 1.36, 0.4, 0.9);
  const marble = lit(phMat('marble_01', 1.3, 1.28, 1.25, 0.3, 0.35));
  const floorM = lit(phMat('granite_tile', 1.55, 1.55, 1.58, 0.35, 0.55));
  const arcFloor = phMat('marble_01', 0.95, 0.94, 0.92, 0.3, 0.8);
  const plaster = lit(mat('#efede7', 0.85));
  const yellowW = lit(mat('#f7c600', 0.8));
  const vaultFloor = lit(phMat('granite_tile', 0.75, 0.76, 0.78, 0.4, 0.6));
  cb.b.setUV(pink, 3); cb.b.setUV(stone, 2.2); cb.b.setUV(marble, 4.5); cb.b.setUV(floorM, 2.4); cb.b.setUV(arcFloor, 2.0);
  cb.b.setUV(plaster, 2.5); cb.b.setUV(yellowW, 2.5); cb.b.setUV(vaultFloor, 2.4);
  const white = mat('#f4f3ef', 0.5), whiteI = lit(mat('#f2f1ec', 0.5)), ceilM = lit(mat('#f3f2ee', 0.9));
  const blue = lit(mat(BLUE, 0.35, 0.4)), alu = lit(mat('#b9bec2', 0.3, 0.8)), steel = lit(mat('#8c9297', 0.32, 0.85));
  const darkSteel = lit(mat('#3c4145', 0.45, 0.7)), black = lit(mat('#16181a', 0.4, 0.2)), wood = lit(mat('#8a5a36', 0.55, 0));
  const yellowLac = lit(mat(YEL, 0.35, 0.05));
  const glass = lit(new THREE.MeshStandardMaterial({ color: '#cfe0e6', roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  const glassUp = new THREE.MeshStandardMaterial({ color: '#2c3a44', roughness: 0.06, metalness: 0.5 });
  const glassLit = new THREE.MeshStandardMaterial({ color: '#2c3a44', roughness: 0.06, metalness: 0.5, emissive: '#ffcf8a', emissiveIntensity: 0 });
  const panelM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e8', emissiveIntensity: 0.4, roughness: 0.6 });
  const shut = mat('#ffffff', 0.6); shut.map = shutterTex(); cb.b.setUV(shut, 1, true);
  const blinds = lit(mat('#ffffff', 0.6)); blinds.map = blindTex(); cb.b.setUV(blinds, 1, true);

  // ================= exterior =================
  // pavement under the arcade, the floor inside
  bx(arcFloor, 0, 13.95, -0.05, DF, -1.2, 0.04);
  bx(floorM, SN - 0.05, SS + 0.05, DF, DE + 0.1, -1.2, FL);
  // and they carry you: the arcade floor stands a step over the pavement, the bank's floor over that
  solid(0, 13.95, -0.05, DF, -1.2, 0.04); solid(SN - 0.05, SS + 0.05, DF, DE + 0.1, -1.2, FL);
  bx(vaultFloor, SN, 2.9, 12.45, DE, FL, FL + 0.005); bx(vaultFloor, 2.9, 4.45, 13.95, DE, FL, FL + 0.005);
  // upper storeys: the footprint's mass from the ground-floor slab to the roof
  cb.mass(pink, RING, Y(SLAB), Y(ROOF));
  // the ceiling over the arcade, the beam along it (the band on its face)
  bx(pink, 0, 13.95, 0, DF, 3.0, SLAB);
  // arcade columns: round pink shafts on beige bases
  for (const s of [0.45, 4.55, 9.1, 13.55]) {
    bx(stone, s - 0.3, s + 0.3, 0.05, 0.65, -1, 0.5);
    cb.cyl(pink, F, s, -0.35, 0.23, 0.23, Y(0.5), Y(3.0), 20);
    cb.cyl(white, F, s, -0.35, 0.27, 0.27, Y(2.9), Y(3.0), 20);
    solid(s - 0.3, s + 0.3, 0.05, 0.65, 0, 3.0);
  }
  // the shop front under the arcade (d = DF): beige stone, blue-framed glazing, the doorway
  const FW0 = DF, FW1 = DF + 0.25;
  bx(stone, SN - 0.25, 13.95, FW0, FW1, -1, 0); bx(stone, SS, 13.95, DF, DE + 0.25, -1, 0);   // footing down to the pavement
  wall(stone, SN - 0.25, 5.6, FW0, FW1);
  wall(stone, 10.4, 11.2, FW0, FW1); wall(stone, 13.2, 13.95, FW0, FW1);
  bx(stone, 11.2, 13.2, FW0, FW1, 0, 0.9); solid(11.2, 13.2, FW0, FW1, 0, 0.9);
  bx(stone, 5.6, 13.2, FW0, FW1, 2.6, CEIL);
  bx(stone, SN - 0.25, 13.95, FW0, FW1, CEIL, 3.0 + 0.001);
  /** A blue aluminium frame round an opening on the front at s0..s1, y0..y1, glass inside (fixed if `pane`). */
  const frontFrame = (s0: number, s1: number, y0: number, y1: number, pane: boolean, d = FW0 + 0.06) => {
    const t = 0.07;
    bx(blue, s0, s1, d, d + 0.1, y1 - t, y1); bx(blue, s0, s1, d, d + 0.1, y0, y0 + t);
    bx(blue, s0, s0 + t, d, d + 0.1, y0, y1); bx(blue, s1 - t, s1, d, d + 0.1, y0, y1);
    if (pane) { bx(glass, s0 + t, s1 - t, d + 0.045, d + 0.055, y0 + t, y1 - t); solid(s0, s1, d, d + 0.1, y0, y1); }
  };
  // the cash machine set in the stone between the first two columns, then plain stone, the door and the window
  // (Street View 2026-05; Ricardo 5 Dec: the space behind it is closed, the lobby starts at s = LW)
  wall(stone, 5.6, 7.0, FW0, FW1);
  {
    const atmM = mat('#3b3e42', 0.45, 0.4), steelM = mat('#9da2a6', 0.35, 0.7);
    bx(atmM, 2.3, 3.3, FW0 - 0.05, FW0 + 0.02, 0.75, 2.35);                    // the dark surround
    bx(steelM, 2.4, 3.2, FW0 - 0.16, FW0 - 0.05, 0.95, 1.12);                  // the shelf and keypad deck
    bx(black, 2.6, 2.95, FW0 - 0.17, FW0 - 0.15, 1.06, 1.1);                   // keypad
    bx(black, 3.02, 3.14, FW0 - 0.07, FW0 - 0.05, 1.28, 1.33);                 // card slot
    bx(black, 2.55, 3.05, FW0 - 0.07, FW0 - 0.05, 0.85, 0.9);                  // cash slot
    pic(atmScreenTex(), 'W', 2.8, FW0 - 0.06, 1.55, 0.42, 0.5);
    pic(textTexL(256, 96, (x) => { x.fillStyle = YEL; x.fillRect(0, 0, 256, 96); logo(x, 10, 12, 72); x.fillStyle = NAVY; x.font = '600 34px "Segoe UI", Arial'; x.fillText('Chave24', 96, 58); }), 'W', 2.8, FW0 - 0.06, 2.12, 0.8, 0.3);
  }
  frontFrame(9.0, 10.4, FL, 2.6, true); frontFrame(11.2, 13.2, 0.9, 2.6, true);
  bx(blue, 7.0, 9.0, FW0 + 0.06, FW0 + 0.16, 2.53, 2.6);   // the doorway's head
  pic(posterTex(1), 'W', 12.2, FW0 + 0.05, 1.75, 0.6, 0.9);   // a poster behind the window
  pic(posterTex(0), 'W', 6.3, FW0 - 0.01, 1.55, 0.55, 0.82);   // and one on the stone, left of the door
  // the side-street front (s = 13.95): stone below the band, blue-framed windows in three groups
  const SW0 = SS, SW1 = 13.95;
  const sideOpen: [number, number, number][] = [[3.0, 3.9, 0.9], [4.05, 5.05, FL], [5.2, 6.1, 0.9], [8.0, 9.1, 0.9], [9.25, 10.35, FL], [10.5, 11.6, 0.9], [14.4, 15.5, 0.9], [15.65, 16.75, 0.9]];
  { let d = DF; for (const [d0, d1, y0] of sideOpen) { wall(stone, SW0, SW1, d, d0); bx(stone, SW0, SW1, d0, d1, 0, y0); solid(SW0, SW1, d0, d1, 0, y0); bx(stone, SW0, SW1, d0, d1, 2.6, CEIL); d = d1; } wall(stone, SW0, SW1, d, DE + 0.25); }
  bx(stone, SW0, SW1, DF, DE + 0.25, CEIL, SLAB);
  for (const [d0, d1, y0] of sideOpen) {
    const t = 0.07, s0 = SW1 - 0.16, s1 = SW1 - 0.06;
    bx(blue, s0, s1, d0, d1, 2.6 - t, 2.6); bx(blue, s0, s1, d0, d1, y0, y0 + t);
    bx(blue, s0, s1, d0, d0 + t, y0, 2.6); bx(blue, s0, s1, d1 - t, d1, y0, 2.6);
    bx(glass, s0 + 0.045, s0 + 0.055, d0 + t, d1 - t, y0 + t, 2.6 - t);
    solid(s0, s1, d0, d1, y0, 2.6);
    if (d0 > 14) bx(blinds, SW0 - 0.06, SW0 - 0.04, d0 + 0.05, d1 - 0.05, 1.1, 2.5);   // the office's blinds
  }
  pic(posterTex(0), 'N', SW0 - 0.02, 9.8, 1.5, 0.6, 0.9);   // poster in the side door, read from the street through the glass
  // walls on the north and east (neighbours)
  wall(pink, 0, SN, DF, DEN + 0.2); wall(pink, 0, SNOTCH, DEN, DEN + 0.2); wall(pink, SNOTCH - 0.2, SNOTCH, DEN, DE);
  wall(pink, SNOTCH - 0.2, 13.95, DE, DE + 0.3);
  // the yellow band along the beam and round the corner
  const bandM = new THREE.MeshStandardMaterial({ map: bandTex(9.6, [{ at: 0.2, logoLeft: true }]), roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.05 });
  bandM.emissiveMap = bandM.map;
  const bandS = new THREE.MeshStandardMaterial({ map: bandTex(17.0, [{ at: 0.17, logoLeft: true }, { at: 0.78, logoLeft: true }]), roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.05 });
  bandS.emissiveMap = bandS.map;
  bx(mat('#e9c200', 0.4), 4.35, 13.97, -0.1, 0.02, 2.82, 3.58);
  bx(mat('#e9c200', 0.4), 13.93, 14.05, -0.1, 17.0, 2.82, 3.58);
  pic(bandM, 'W', 9.15, -0.105, 3.2, 9.6, 0.76);
  pic(bandS, 'S', 14.055, 8.45, 3.2, 17.1, 0.76);
  // cornice over the ground floor, white
  bx(white, -0.1, 14.05, -0.12, 0.0, SLAB - 0.05, SLAB + 0.12); bx(white, 13.95, 14.07, -0.12, DE + 0.3, SLAB - 0.05, SLAB + 0.12);

  // ---------- upper floors ----------
  const FA = F, FS = Fr.on(B, C);   // avenue front (out = west), side-street front (out = south)
  /** A window on a front frame Fx at s (width w): white surround, glass, shutter box, shutter part down, sill. */
  const upWin = (Fx: Fr, s: number, y0: number, w: number, h: number, french: boolean, k: number) => {
    const f = 0.12, o = 0.06;
    cb.box(white, Fx, s - w / 2 - f, s + w / 2 + f, 0, o, Y(y0 + h), Y(y0 + h + f));
    cb.box(white, Fx, s - w / 2 - f, s - w / 2, 0, o, Y(y0), Y(y0 + h)); cb.box(white, Fx, s + w / 2, s + w / 2 + f, 0, o, Y(y0), Y(y0 + h));
    cb.box(white, Fx, s - w / 2 - f - 0.04, s + w / 2 + f + 0.04, -0.02, 0.1, Y(y0 - 0.06), Y(y0));   // sill
    const gl = (k * 7 + Math.round(s * 3)) % 3 === 0 ? glassLit : glassUp;
    cb.box(gl, Fx, s - w / 2, s + w / 2, 0.0, 0.01, Y(y0), Y(y0 + h));
    cb.box(white, Fx, s - 0.025, s + 0.025, 0.0, 0.03, Y(y0), Y(y0 + h));   // the mullion
    const down = 0.15 + (((k * 5 + Math.round(s * 7)) % 6) / 6) * 0.6;
    cb.box(shut, Fx, s - w / 2, s + w / 2, 0.01, 0.035, Y(y0 + h * (1 - down)), Y(y0 + h));
    cb.box(white, Fx, s - w / 2 - f, s + w / 2 + f, 0, 0.16, Y(y0 + h + f), Y(y0 + h + f + 0.2));   // the shutter box
    if (french) {   // white bars across the lower part
      cb.box(white, Fx, s - w / 2, s + w / 2, 0.0, 0.05, Y(y0 + 1.0), Y(y0 + 1.05));
      for (let x = s - w / 2 + 0.1; x < s + w / 2; x += 0.12) cb.box(white, Fx, x - 0.012, x + 0.012, 0.0, 0.04, Y(y0 + 0.05), Y(y0 + 1.0));
    }
  };
  /** A balcony on front Fx from s0 to s1: slab, white bar rail. */
  const balcony = (Fx: Fr, s0: number, s1: number, y: number, dep: number) => {
    cb.box(white, Fx, s0, s1, 0, dep, Y(y - 0.15), Y(y));
    cb.box(white, Fx, s0, s1, dep - 0.05, dep, Y(y + 0.98), Y(y + 1.04));
    for (const sx of [s0, s1 - 0.05]) cb.box(white, Fx, sx, sx + 0.05, 0, dep, Y(y + 0.98), Y(y + 1.04));
    for (let x = s0 + 0.08; x < s1; x += 0.12) cb.box(white, Fx, x - 0.012, x + 0.012, dep - 0.04, dep - 0.015, Y(y), Y(y + 0.98));
    for (let o = 0.1; o < dep; o += 0.12) for (const sx of [s0 + 0.03, s1 - 0.03]) cb.box(white, Fx, sx - 0.012, sx + 0.012, o - 0.012, o + 0.012, Y(y), Y(y + 0.98));
    cb.solid(Fx, s0, s1, 0, dep, Y(y - 0.15), Y(y + 1.04));
  };
  for (let k = 0; k < 3; k++) {
    const y0 = SLAB + k * STOREY;
    // avenue: a balcony across the two north windows, French windows with rails on the others
    balcony(FA, 0.6, 6.4, y0 + 0.02, 1.05);
    for (const s of [1.9, 5.1]) upWin(FA, s, y0 + 0.05, 1.1, 2.2, false, k);
    for (const s of [8.8, 12.2]) upWin(FA, s, y0 + 0.05, 1.0, 2.2, true, k);
    // side street: windows with sills, the white slab ledge
    for (const s of [1.8, 5.2, 8.6, 12.0, 15.6]) upWin(FS, s, y0 + 0.9, 1.15, 1.4, false, k + 1);
    cb.box(white, FS, 0, FS.len(C), 0, 0.08, Y(y0 + STOREY - 0.12), Y(y0 + STOREY));
    cb.box(white, FA, 0, 13.95, 0, 0.08, Y(y0 + STOREY - 0.12), Y(y0 + STOREY));
  }
  // the vertical white strip at the corner
  cb.box(white, FA, 13.65, 13.95, 0, 0.07, Y(SLAB), Y(ROOF));
  cb.box(white, FS, 0, 0.3, 0, 0.07, Y(SLAB), Y(ROOF));
  // parapet with white coping on every edge of the roof
  const cen: P = [RING.reduce((a, p) => a + p[0], 0) / RING.length, RING.reduce((a, p) => a + p[1], 0) / RING.length];
  for (let i = 0; i < RING.length; i++) {
    const a = RING[i], b = RING[(i + 1) % RING.length], Fe = Fr.out(a, b, cen), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    cb.box(pink, Fe, 0, L, -0.25, 0, Y(ROOF), Y(ROOF + 0.85));
    cb.box(white, Fe, -0.03, L + 0.03, -0.3, 0.05, Y(ROOF + 0.85), Y(ROOF + 0.95));
  }
  cb.mass(mat('#c9c6bf', 0.95), RING, Y(ROOF), Y(ROOF + 0.04), false);
  bx(mat('#b8b4ac', 0.9), 6, 9, 9, 12, ROOF, ROOF + 2.4);   // the stair housing on the roof
  bx(white, 5.9, 9.1, 8.9, 12.1, ROOF + 2.4, ROOF + 2.5);

  // ================= inside =================
  // the ceiling, the light panels
  bx(ceilM, SN, SS, DF + 0.25, DE, CEIL - 0.05, CEIL);
  const lightsAt: [number, number][] = [[3.2, 4.4], [10.6, 4.4], [6.2, 8.6], [11.2, 8.6], [1.6, 8.6], [6.4, 11.8], [11.2, 11.8], [6.8, 15.6], [11.4, 15.6], [2.0, 14.0]];
  lightsAt.forEach(([s, d], i) => {
    IL.uILP.value[i].set(...((): [number, number, number] => { const [x, z] = W(s, d); return [x, Y(CEIL - 0.3), z]; })());
    const warm = i === 9 ? [3.2, 3.3, 3.6] : [3.1, 2.95, 2.7];
    IL.uILC.value[i].set(warm[0], warm[1], warm[2]);
    if (i >= 7) return;   // the back rooms and the vault get their own fittings
    for (const ds of i < 2 ? [-1.2, 1.2] : [0]) bx(panelM, s + ds - 0.3, s + ds + 0.3, d - 0.3, d + 0.3, CEIL - 0.07, CEIL - 0.05);
  });
  bx(panelM, 1.5, 2.6, 13.6, 14.4, CEIL - 0.07, CEIL - 0.05);   // the vault's panel

  // lining: the lobby's yellow walls, white elsewhere
  bx(yellowW, SN, SN + 0.02, FW1, DV, FL, CEIL - 0.05);
  bx(plaster, SN, SN + 0.02, DV, 12.15, FL, CEIL - 0.05);
  { let d = FW1; for (const [d0, d1, y0] of sideOpen) { bx(d0 < DV ? yellowW : plaster, SS - 0.02, SS, d, d0, FL, CEIL - 0.05); bx(d0 < DV ? yellowW : plaster, SS - 0.02, SS, d0, d1, 2.6, CEIL - 0.05); if (y0 > FL) bx(d0 < DV ? yellowW : plaster, SS - 0.02, SS, d0, d1, FL, y0); d = d1; }
    bx(plaster, SS - 0.02, SS, d, DE, FL, CEIL - 0.05); }
  bx(plaster, SNOTCH, SS, DE - 0.02, DE, FL, CEIL - 0.05);
  bx(plaster, SN, 13.95 - 0.25, FW1, FW1 + 0.02, CEIL - 0.05, CEIL);   // (hidden: keeps the lobby's top edge clean)
  bx(yellowW, SN, 7.0, FW1, FW1 + 0.02, FL, CEIL - 0.05); bx(yellowW, 10.4, 11.2, FW1, FW1 + 0.02, FL, CEIL - 0.05); bx(yellowW, 13.2, SS, FW1, FW1 + 0.02, FL, CEIL - 0.05);
  // skirting
  for (const [s0, s1, d0, d1] of [[SN, SN + 0.03, DV, 12.15], [SS - 0.03, SS, FW1, DE], [SNOTCH, SS, DE - 0.03, DE]] as const) bx(black, s0, s1, d0, d1, FL, FL + 0.08);

  // ---------- lobby ----------
  // the cash machine niche on the left (yellow), the pair of machines against its back wall, the bin on their right
  // the closed space north of the lobby: a yellow wall towards the lobby (the cash machines against it)
  wall(yellowW, LW - 0.12, LW, FW1, DV + 0.05, FL - 0.2, CEIL);
  { const ATMD = (FW1 + DV) / 2, Fa = at(LW, ATMD, 'S');   // s' runs along -d?: frame facing +s; its s' axis = (fz,-fx) of +s dir
    // Fa: o' out of the wall into the lobby (+s), s' to the right seen from the front (toward -d... any: it is symmetric)
    const scr = atmScreenTex();
    const head = (s0: number, s1: number, deposit: boolean) => {
      cb.box(yellowLac, Fa, s0, s1, 0, 0.58, Y(FL), Y(0.85));
      cb.box(steel, Fa, s0, s1, 0, 0.6, Y(0.85), Y(1.08));
      cb.box(alu, Fa, s0 + 0.03, s1 - 0.03, 0.45, 0.72, Y(1.0), Y(1.06));   // the shelf
      cb.box(steel, Fa, s0, s1, 0, 0.32, Y(1.08), Y(1.98));
      cb.box(darkSteel, Fa, s0 + 0.08, s1 - 0.08, 0.58, 0.6, Y(0.9), Y(0.98));   // cash / coin slot
      if (!deposit) {
        const sg = new THREE.PlaneGeometry(s1 - s0 - 0.12, 0.58).rotateX(-0.28);
        cb.geo(new THREE.MeshStandardMaterial({ map: scr, emissive: '#ffffff', emissiveMap: scr, emissiveIntensity: 0.55, roughness: 0.2 }), sg, Fa, (s0 + s1) / 2, 0.34, Y(1.56));
        cb.box(black, Fa, (s0 + s1) / 2 - 0.12, (s0 + s1) / 2 + 0.06, 0.6, 0.72, Y(1.06), Y(1.075));   // keypad
        cb.box(black, Fa, s1 - 0.14, s1 - 0.05, 0.6, 0.62, Y(1.14), Y(1.18));   // card slot
        cb.box(lit(mat('#3cc8ff', 0.3, 0, { emissive: '#30b8ff', emissiveIntensity: 0.8 })), Fa, s1 - 0.13, s1 - 0.06, 0.6, 0.625, Y(1.19), Y(1.2));
        for (const sx of [s0 + 0.02, s1 - 0.05]) cb.box(alu, Fa, sx, sx + 0.03, 0.32, 0.38, Y(1.3), Y(1.45));
      } else {
        cb.box(black, Fa, s0 + 0.08, s1 - 0.08, 0.32, 0.33, Y(1.75), Y(1.8));   // cheque slot
        pic(textTexL(256, 64, (x) => { x.fillStyle = '#d9dcdd'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#1e2a55'; x.font = 'bold 30px Arial'; x.fillText('ATEC AP', 70, 42); }), 'S', LW + 0.33, ATMD - (s0 + s1) / 2, 1.62, 0.3, 0.075);
        pic(textTexL(128, 64, (x) => { x.fillStyle = '#2a2d30'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#fff'; x.font = '12px Arial'; x.fillText('LEVANTAMENTO', 10, 26); x.fillText('MOEDAS', 10, 44); x.fillStyle = '#1f4f9f'; x.fillRect(88, 10, 30, 44); }), 'S', LW + 0.33, ATMD - (s0 + s1) / 2, 1.2, 0.32, 0.16);
      }
    };
    head(-0.62, 0.02, false); head(0.06, 0.62, true);
    cb.solid(Fa, -0.65, 0.65, 0, 0.75, Y(0), Y(2.0));
    // the paper bin on their right (seen from the front: toward +d)
    cb.cyl(darkSteel, F, LW + 0.35, -(DV - 0.45), 0.16, 0.15, Y(FL), Y(0.55), 20);
    cb.cyl(black, F, LW + 0.35, -(DV - 0.45), 0.165, 0.165, Y(0.53), Y(0.56), 20);
  }
  // Montepio wall graphic and a screen in the lobby
  pic(textTexL(512, 256, (x) => { x.fillStyle = YEL; x.fillRect(0, 0, 512, 256); logo(x, 30, 40, 120); x.fillStyle = NAVY; x.font = '600 54px "Segoe UI", Arial'; x.fillText('Chave24', 180, 110); x.font = '28px "Segoe UI", Arial'; x.fillText('Aberto 24 horas', 180, 160); }), 'E', 5.4, FW1 + 0.03, 2.0, 1.4, 0.7);
  // the chair and the plant by the south window
  // ---------- the glass screen and its sliding door ----------
  const DVS0 = 7.0, DVS1 = 8.8;
  const screenPane = (s0: number, s1: number) => {
    for (const s of [s0, s1 - 0.05]) bx(alu, s, s + 0.05, DV - 0.04, DV + 0.04, FL, CEIL - 0.05);
    bx(alu, s0, s1, DV - 0.04, DV + 0.04, CEIL - 0.12, CEIL - 0.05); bx(alu, s0, s1, DV - 0.04, DV + 0.04, FL, FL + 0.06);
    bx(glass, s0 + 0.05, s1 - 0.05, DV - 0.006, DV + 0.006, FL + 0.06, CEIL - 0.12);
    bx(lit(mat('#ffffff', 0.7, 0, { transparent: true, opacity: 0.75 })), s0 + 0.05, s1 - 0.05, DV - 0.008, DV + 0.008, 1.05, 1.17);   // frosted band
    solid(s0, s1, DV - 0.05, DV + 0.05, 0, CEIL);
  };
  // the hall side of the closed space is a white wall, glass from the lobby on
  wall(plaster, SN, LW, DV - 0.05, DV + 0.05); screenPane(LW, DVS0); screenPane(DVS1 + 0.05, LE);
  // the screen across the lobby's south end (s = LE, d FW1..DV): beyond it the hall runs up to the front windows
  for (const d of [FW1 + 0.02, (FW1 + DV) / 2, DV - 0.05]) bx(alu, LE - 0.04, LE + 0.04, d, d + 0.05, FL, CEIL - 0.05);
  bx(alu, LE - 0.04, LE + 0.04, FW1, DV, CEIL - 0.12, CEIL - 0.05); bx(alu, LE - 0.04, LE + 0.04, FW1, DV, FL, FL + 0.06);
  bx(glass, LE - 0.006, LE + 0.006, FW1, DV, FL + 0.06, CEIL - 0.12);
  bx(lit(mat('#ffffff', 0.7, 0, { transparent: true, opacity: 0.75 })), LE - 0.008, LE + 0.008, FW1 + 0.07, DV - 0.05, 1.05, 1.17);
  solid(LE - 0.05, LE + 0.05, FW1, DV, 0, CEIL);
  bx(alu, DVS0 - 1.9, DVS1 + 0.05, DV - 0.1, DV - 0.04, CEIL - 0.3, CEIL - 0.05);   // the door's track box
  for (const s of [5.6, 10.0, 12.5]) pic(textTexL(128, 128, (x) => { x.clearRect(0, 0, 128, 128); logo(x, 14, 14, 100); }), 'W', s, DV - 0.01, 1.11, 0.12, 0.12);

  // ---------- the hall ----------
  // the counter: long marble counter on the left, the tellers' desk behind it, cabinets on the wall, the advisers' desk end
  bx(marble, 2.8, 3.62, 6.9, 10.3, FL, 1.05);
  bx(marble, 2.7, 3.72, 6.85, 10.35, 1.05, 1.1);
  bx(lit(mat('#ffd000', 0.4, 0, { emissive: '#ffc400', emissiveIntensity: 0.6 })), 3.62, 3.64, 6.9, 10.3, FL + 0.05, FL + 0.09);   // the yellow light strip at its foot
  bx(whiteI, 2.0, 2.8, 6.9, 10.3, 0.72, 0.76);   // the tellers' worktop
  bx(lit(mat('#d9d6cf', 0.6)), 2.75, 2.8, 6.9, 10.3, FL, 0.72);
  for (const d of [6.95, 8.55, 10.2]) bx(lit(mat('#d9d6cf', 0.6)), 2.0, 2.75, d, d + 0.05, FL, 0.72);
  solid(2.0, 3.72, 6.85, 10.35, 0, 1.1);
  bx(marble, 2.75, 3.95, 10.3, 11.9, 0.72, 0.77); bx(lit(mat('#d9d6cf', 0.6)), 3.9, 3.95, 10.35, 11.85, FL, 0.72); bx(lit(mat('#d9d6cf', 0.6)), 2.8, 3.9, 11.85, 11.9, FL, 0.72);
  solid(2.75, 3.95, 10.3, 11.9, 0, 0.77);
  // monitors (backs to the customers), keyboards, PIN pads
  const monitor = (s: number, d: number, y: number, f: Face, kind: number) => {
    const Fm = at(s, d, f);
    cb.box(black, Fm, -0.27, 0.27, -0.03, 0.0, Y(y + 0.12), Y(y + 0.47));
    cb.box(black, Fm, -0.03, 0.03, -0.1, -0.03, Y(y), Y(y + 0.2)); cb.box(black, Fm, -0.12, 0.12, -0.16, 0.0, Y(y), Y(y + 0.012));
    const st = screenTex(kind), sm = pic(new THREE.MeshStandardMaterial({ map: st, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: 0.6, roughness: 0.2 }), f, s, d, y + 0.295, 0.5, 0.31);
    sm.position.x += DIR[f][0] * 0.003; sm.position.z += DIR[f][1] * 0.003;
    cb.box(lit(mat('#2b2d30', 0.6)), Fm, -0.22, 0.22, 0.12, 0.28, Y(y), Y(y + 0.02));   // keyboard
  };
  monitor(2.95, 7.7, 1.1, 'N', 0); monitor(2.95, 9.4, 1.1, 'N', 1); monitor(3.1, 11.1, 0.77, 'N', 0);
  for (const d of [7.4, 9.1]) bx(black, 3.3, 3.42, d, d + 0.18, 1.1, 1.14);
  // the cabinets on the wall behind the tellers, the tellers' chairs
  // the advisers' desks at the back, their plant
  const desk = (s0: number, s1: number, d0: number, d1: number) => {
    bx(whiteI, s0, s1, d0, d1, 0.72, 0.76);
    bx(lit(mat('#5a5f65', 0.5, 0.3)), s0 + 0.03, s0 + 0.06, d0 + 0.05, d1 - 0.05, FL, 0.72); bx(lit(mat('#5a5f65', 0.5, 0.3)), s1 - 0.06, s1 - 0.03, d0 + 0.05, d1 - 0.05, FL, 0.72);
    bx(lit(mat('#e2e0da', 0.6)), s0 + 0.06, s1 - 0.06, d1 - 0.08, d1 - 0.05, 0.35, 0.72);   // modesty panel
    solid(s0, s1, d0, d1, 0, 0.76);
  };
  desk(6.1, 8.4, 12.0, 12.8); desk(10.6, 12.9, 12.0, 12.8);
  monitor(7.0, 12.5, 0.76, 'E', 1); monitor(11.5, 12.5, 0.76, 'E', 0);
  // the ticket screen on the rooms' wall
  { const st = screenTex(2); bx(black, 7.6, 8.5, DR - 0.08, DR, 2.2, 2.75); pic(new THREE.MeshStandardMaterial({ map: st, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: 0.7 }), 'W', 8.05, DR - 0.081, 2.475, 0.84, 0.5); }
  pic(posterTex(1), 'S', SN + 0.03, 11.3, 1.75, 0.7, 1.05);
  pic(posterTex(0), 'N', SS - 0.03, 12.9, 1.75, 0.7, 1.05);

  // ---------- the back rooms' wall, the meeting room, the manager's office ----------
  const RW0 = DR - 0.08, RW1 = DR + 0.08;
  const DOOR1: [number, number] = [4.85, 5.75], DOOR2: [number, number] = [9.3, 10.2];
  wall(plaster, 4.45, DOOR1[0], RW0, RW1); wall(plaster, DOOR1[1], DOOR2[0], RW0, RW1); wall(plaster, DOOR2[1], SS, RW0, RW1);
  for (const [d0, d1] of [DOOR1, DOOR2]) { bx(plaster, d0, d1, RW0, RW1, 2.15, CEIL); solid(d0, d1, RW0, RW1, 2.15, CEIL); for (const s of [d0 - 0.06, d1]) bx(whiteI, s, s + 0.06, RW0 - 0.02, RW1 + 0.02, FL, 2.21); bx(whiteI, d0 - 0.06, d1 + 0.06, RW0 - 0.02, RW1 + 0.02, 2.15, 2.21); }
  wall(plaster, 9.0, 9.16, RW1, DE);   // between the two rooms
  wall(plaster, 4.45, 4.75, 13.9, DE);  // between the vault and the meeting room
  // meeting room: oval table
  { const tg = new THREE.CylinderGeometry(1, 1, 0.05, 40).scale(1.45, 1, 0.62);
    cb.geo(wood, tg, F, 6.9, -15.6, Y(0.72)); cb.cyl(darkSteel, F, 6.3, -15.6, 0.06, 0.06, Y(FL), Y(0.72), 10); cb.cyl(darkSteel, F, 7.5, -15.6, 0.06, 0.06, Y(FL), Y(0.72), 10);
    cb.cyl(darkSteel, F, 6.3, -15.6, 0.3, 0.3, Y(FL), Y(FL + 0.02), 20); cb.cyl(darkSteel, F, 7.5, -15.6, 0.3, 0.3, Y(FL), Y(FL + 0.02), 20);
    solid(5.5, 8.3, 15.05, 16.15, 0, 0.75); }
  // manager's office: the desk
  bx(wood, 10.55, 12.45, 15.25, 16.05, 0.72, 0.77);
  bx(wood, 10.6, 10.65, 15.3, 16.0, FL, 0.72); bx(wood, 12.35, 12.4, 15.3, 16.0, FL, 0.72); bx(wood, 10.65, 12.35, 15.3, 15.35, 0.3, 0.72);
  solid(10.55, 12.45, 15.25, 16.05, 0, 0.77);
  monitor(11.2, 15.8, 0.77, 'E', 1);
  // the rooms' ceilings get a pendant each (Poly Haven, loaded below)

  // ---------- the vault ----------
  // walls: toward the hall (d = 12.45), the diagonal with the round door, the side toward the meeting room
  const V1: [number, number] = [2.9, 12.45], V2: [number, number] = [4.45, 13.95];
  wall(lit(mat('#9ea3a6', 0.8)), SN, V1[0], 12.15, 12.45);
  bx(plaster, SN, V1[0], 12.13, 12.15, FL, CEIL - 0.05);   // its hall face
  const Pw1 = W(V1[0], V1[1]), Pw2 = W(V2[0], V2[1]);
  const Fd = Fr.out(Pw1, Pw2, W(2, 14));   // n out into the hall
  const LD = Math.hypot(Pw2[0] - Pw1[0], Pw2[1] - Pw1[1]);
  cb.box(plaster, Fd, -0.15, LD + 0.15, -0.35, 0, Y(0), Y(CEIL));
  cb.solid(Fd, -0.15, LD + 0.15, -0.35, 0.1, Y(0), Y(CEIL));
  // the round door: frame ring, the door, bolts, the hub and its three-spoke wheel, the hinge block, the keypad
  { const mid = LD / 2, yc = 1.22, rr = 0.8;
    const ring = new THREE.TorusGeometry(0.9, 0.08, 14, 56);
    cb.geo(steel, ring, Fd, mid, 0.04, Y(yc));
    const disc = new THREE.CylinderGeometry(rr, rr, 0.22, 56).rotateX(Math.PI / 2);
    cb.geo(lit(mat('#a7adb1', 0.28, 0.9)), disc, Fd, mid, 0.11, Y(yc));
    for (const [r, tb] of [[0.62, 0.025], [0.38, 0.02]] as const) cb.geo(darkSteel, new THREE.TorusGeometry(r, tb, 10, 48), Fd, mid, 0.22, Y(yc));
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; cb.geo(darkSteel, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10).rotateX(Math.PI / 2), Fd, mid + Math.cos(a) * 0.72, 0.235, Y(yc + Math.sin(a) * 0.72)); }
    cb.geo(steel, new THREE.CylinderGeometry(0.13, 0.15, 0.16, 24).rotateX(Math.PI / 2), Fd, mid, 0.3, Y(yc));
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4, sp = new THREE.CylinderGeometry(0.025, 0.025, 0.5, 10).rotateZ(Math.PI / 2).translate(0.25, 0, 0).rotateZ(a);
      cb.geo(alu, sp, Fd, mid, 0.36, Y(yc));
      cb.geo(alu, new THREE.SphereGeometry(0.045, 12, 8), Fd, mid + Math.cos(a) * 0.5, 0.36, Y(yc + Math.sin(a) * 0.5));
    }
    cb.box(darkSteel, Fd, mid + rr - 0.05, mid + rr + 0.18, 0, 0.2, Y(yc - 0.55), Y(yc + 0.55));   // hinge block
    for (const dy of [-0.35, 0.35]) cb.geo(steel, new THREE.CylinderGeometry(0.06, 0.06, 0.24, 16), Fd, mid + rr + 0.12, 0.2, Y(yc + dy - 0.12));
    cb.box(darkSteel, Fd, mid - rr - 0.32, mid - rr - 0.16, 0, 0.05, Y(1.25), Y(1.55));   // keypad box
    { const kp = textTexL(64, 96, (x) => { x.fillStyle = '#222'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#3f3'; x.fillRect(8, 8, 48, 14); x.fillStyle = '#aaa'; for (let i = 0; i < 12; i++) x.fillRect(8 + (i % 3) * 17, 30 + Math.floor(i / 3) * 16, 13, 12); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.28), lit(new THREE.MeshStandardMaterial({ map: kp, emissive: '#ffffff', emissiveMap: kp, emissiveIntensity: 0.3 })));
      const [x, z] = Fd.W(mid - rr - 0.24, 0.052); m.position.set(x, Y(1.4), z); m.rotation.y = Fd.face; cb.extras.push(m); }
    cb.geo(darkSteel, new THREE.CylinderGeometry(rr, rr, 0.06, 40).rotateX(Math.PI / 2), Fd, mid, -0.38, Y(yc));   // its back, inside
  }
  // inside: the deposit-box walls (with a bump map), the gold shelves, the trolley and the table of money
  { const dt = depositTex(), dm = lit(new THREE.MeshStandardMaterial({ map: dt.map, bumpMap: dt.bump, bumpScale: 2.5, roughness: 0.38, metalness: 0.75 }));
    const top = CEIL - 0.25;
    tiled(dm, 'S', SN + 0.02, 13.975, FL, 3.0, top - FL, 2);             // north wall, d 12.45..15.5
    tiled(dm, 'S', SNOTCH + 0.02, 16.325, FL, 1.6, top - FL, 2);         // the notch's face
    tiled(dm, 'E', 1.5, 12.47, FL, 2.5, top - FL, 2);                    // toward the hall
    tiled(dm, 'W', 1.5, DEN - 0.02, FL, 2.5, top - FL, 2);               // the back
    const fz = lit(mat('#6d7275', 0.6, 0.5)); bx(fz, SN, 2.9, 12.45, DE, top, CEIL - 0.05); bx(fz, 2.9, 4.45, 13.95, DE, top, CEIL - 0.05);   // steel frieze over them
    const gold = lit(mat('#f3b94c', 0.24, 1.0));
    const barG = new THREE.BoxGeometry(0.26, 0.045, 0.08); { const p = barG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * 0.86, p.getY(i), p.getZ(i) * 0.72); barG.computeVertexNormals(); }
    /** A pyramid of bars on frame Fx at (s, o, y): n along s, m deep, `layers` high (crossing layer by layer). */
    const golds = (Fx: Fr, s: number, o: number, y: number, n: number, m: number, layers: number) => {
      for (let l = 0; l < layers; l++) {
        const nn = n - l, mm = m - (l % 2);
        for (let i = 0; i < nn; i++) for (let j = 0; j < mm; j++) cb.geo(gold, barG, Fx, s + (i - (nn - 1) / 2) * 0.28, o + (j - (mm - 1) / 2) * 0.09, Y(y + l * 0.045), (l % 2) * 0.04);
      }
    };
    const noteT = noteTex(), edge = edgeTex();
    const noteM = lit(new THREE.MeshStandardMaterial({ map: noteT, roughness: 0.75 })), edgeM = lit(new THREE.MeshStandardMaterial({ map: edge, roughness: 0.8 }));
    cb.b.setUV(noteM, 1, true); cb.b.setUV(edgeM, 1, true);
    const brickG = new THREE.BoxGeometry(0.16, 0.06, 0.075);
    const noteGs = NOTES.map((_, i) => { const pg = new THREE.PlaneGeometry(0.16, 0.075).rotateX(-Math.PI / 2), uv = pg.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 4); return pg; });
    let nk = 0;
    /** A block of banded bundles on frame Fx at (s, o, y): a x b x c bricks. */
    const money = (Fx: Fr, s: number, o: number, y: number, a: number, b: number, c: number, note = -1) => {
      for (let l = 0; l < c; l++) for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
        const ss = s + (i - (a - 1) / 2) * 0.165, oo = o + (j - (b - 1) / 2) * 0.08, yy = Y(y + l * 0.06);
        cb.geo(edgeM, brickG, Fx, ss, oo, yy + 0.03);
        if (l === c - 1) cb.geo(noteM, noteGs[note >= 0 ? note : (nk++ % 4)], Fx, ss, oo, yy + 0.0605);
      }
    };
    // heavy steel shelves along the east side (facing the room), gold on them
    const Fsh = at(4.45, 15.55, 'N');   // facing -s (into the vault); its s' runs along -d.. use local
    for (const sx of [-1.55, -0.55, 0.45, 1.45]) cb.box(darkSteel, Fsh, sx - 0.03, sx + 0.03, 0, 0.5, Y(FL), Y(2.4));
    [0.35, 0.85, 1.35, 1.85].forEach((y, li) => {
      cb.box(steel, Fsh, -1.58, 1.48, 0, 0.5, Y(y - 0.03), Y(y));
      for (const sx of [-1.05, -0.05, 0.95]) {
        if ((li + Math.round(sx)) % 3 === 2) money(Fsh, sx, 0.25, y, 5, 5, 3);
        else golds(Fsh, sx, 0.25, y, 3, 5, 3);
      }
    });
    cb.solid(Fsh, -1.6, 1.5, 0, 0.5, Y(0), Y(2.4));
    // shelves on the back of the recess: money
    const Fbk = at(3.6, DE, 'W');
    for (const sx of [-0.8, 0.8]) cb.box(darkSteel, Fbk, sx - 0.03, sx + 0.03, 0, 0.45, Y(FL), Y(2.2));
    [0.4, 0.95, 1.5, 2.05].forEach((y) => { cb.box(steel, Fbk, -0.83, 0.83, 0, 0.45, Y(y - 0.03), Y(y)); money(Fbk, 0, 0.22, y, 9, 5, 4); });
    cb.solid(Fbk, -0.85, 0.85, 0, 0.45, Y(0), Y(2.2));
    // the steel table in the middle: money and gold on it
    const Ft = at(1.45, 13.95, 'E');
    cb.box(steel, Ft, -0.7, 0.7, -0.4, 0.4, Y(0.86), Y(0.9));
    for (const [sx, ox] of [[-0.65, -0.35], [0.65, -0.35], [-0.65, 0.35], [0.65, 0.35]]) cb.box(darkSteel, Ft, sx - 0.025, sx + 0.025, ox - 0.025, ox + 0.025, Y(FL), Y(0.86));
    cb.box(steel, Ft, -0.65, 0.65, -0.35, 0.35, Y(0.25), Y(0.27));
    money(Ft, -0.3, 0, 0.9, 4, 7, 2); golds(Ft, 0.42, -0.1, 0.9, 2, 4, 2); money(Ft, 0.0, 0, 0.27, 6, 7, 2, 2);
    cb.solid(Ft, -0.7, 0.7, -0.4, 0.4, Y(0), Y(0.95));
  }

  // ================= props (Poly Haven) =================
  const loader = new GLTFLoader(), cache = new Map<string, Promise<THREE.Group>>();
  const prop = (id: string, s: number, d: number, face: Face | number, size: { w?: number; h?: number; k?: number }, y = FL, o: { keep?: (n: string) => boolean; collide?: [number, number]; then?: (m: THREE.Object3D, top: number) => void } = {}) => {
    let p = cache.get(id);
    if (!p) { p = loader.loadAsync(`${BASE}assets/props/${id}/${id}.gltf`).then((gl) => gl.scene); cache.set(id, p); }
    const fr = at(s, d, face);
    if (o.collide && phys) cb.solid(fr, -o.collide[0] / 2, o.collide[0] / 2, -o.collide[1] / 2, o.collide[1] / 2, Y(y), Y(y + 1.0));
    p.then((sc) => {
      const m = sc.clone(true);
      if (o.keep) for (const c of [...m.children]) if (!o.keep(c.name)) m.remove(c);
      const bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3());
      const k = size.k ?? (size.w ? size.w / Math.max(sz.x, sz.z) : size.h ? size.h / sz.y : 1);
      m.scale.setScalar(k); m.position.set(-ct.x * k, -bb.min.y * k, -ct.z * k);
      m.traverse((n) => { const mm = n as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; mm.material = Array.isArray(mm.material) ? mm.material.map((q) => lit(q)) : lit(mm.material); } });
      const h = new THREE.Group(); h.add(m);
      h.position.set(fr.ox, Y(y), fr.oz); h.rotation.y = fr.face;
      grp.add(h);
      o.then?.(h, sz.y * k);
    }).catch((e) => console.warn('montepio prop', id, e));
  };
  // lobby: chair and plant by the window, fire extinguisher, camera
  prop('modern_arm_chair_01', 12.1, 3.15, 'N', { h: 1.0 }, FL, { collide: [0.8, 0.8] });
  prop('potted_plant_02', 13.2, 3.0, 'W', { h: 1.3 });
  prop('korean_fire_extinguisher_01', LW + 0.35, DV - 0.15, 'W', { h: 0.62 });
  prop('security_camera_02', 13.4, 2.8, 'N', { w: 0.28 }, CEIL - 0.45);
  // hall: cabinets behind the tellers, their chairs, the customers' chairs at the desk end
  for (const d of [7.3, 8.6, 9.9]) prop('drawer_cabinet', SN + 0.26, d, 'S', { w: 1.15 }, FL, { collide: [1.15, 0.5] });
  for (const d of [7.7, 9.4]) prop('modern_arm_chair_01', 1.55, d, 'S', { h: 1.0 });
  prop('modern_arm_chair_01', 2.25, 11.1, 'S', { h: 1.0 });
  for (const d of [10.75, 11.45]) prop('dining_chair_02', 4.45, d, 'N', { h: 0.95 });
  // the advisers: their chairs (backs to the wall), two chairs each for customers, the plant between
  for (const s of [7.25, 11.75]) { prop('modern_arm_chair_01', s, 13.35, 'W', { h: 1.0 }); for (const ds of [-0.45, 0.45]) prop('dining_chair_02', s + ds, 11.5, 'E', { h: 0.95 }); }
  prop('pachira_aquatica_01', 9.0, 12.45, 0.4, { h: 1.75 }, FL, { keep: (n) => n.endsWith('_b') });
  // waiting chairs and the side table down the right, plants in the corners
  for (const d of [7.7, 9.3, 11.0]) prop('modern_arm_chair_01', 13.0, d, 'N', { h: 1.0 }, FL, { collide: [0.8, 0.8] });
  prop('side_table_01', 13.15, 10.15, 'N', { h: 0.55 });
  prop('potted_plant_02', 13.2, 6.85, 'W', { h: 1.3 }); prop('potted_plant_02', 13.2, 13.4, 'W', { h: 1.3 });
  prop('potted_plant_02', 0.7, 11.9, 'S', { h: 1.2 });
  prop('wall_clock', 5.3, DR - 0.09, 'W', { w: 0.42 }, 2.25);
  prop('security_camera_02', 0.5, 6.7, 'E', { w: 0.28 }, CEIL - 0.45);
  prop('security_camera_02', 13.3, 13.6, 'W', { w: 0.28 }, CEIL - 0.45);
  // meeting room
  for (const s of [6.0, 6.9, 7.8]) { prop('dining_chair_02', s, 14.75, 'E', { h: 0.95 }); prop('dining_chair_02', s, 16.45, 'W', { h: 0.95 }); }
  prop('dining_chair_02', 5.25, 15.6, 'S', { h: 0.95 }); prop('dining_chair_02', 8.55, 15.6, 'N', { h: 0.95 });
  prop('projector_screen', 6.9, DE - 0.35, 'W', { h: 1.75 });
  for (const s of [6.3, 7.5]) prop('modern_ceiling_lamp_01', s, 15.6, 'W', { h: 0.85 }, CEIL - 0.85);
  // manager's office
  prop('modern_arm_chair_01', 11.5, 16.6, 'W', { h: 1.05 });
  for (const s of [11.0, 12.0]) prop('dining_chair_02', s, 14.7, 'E', { h: 0.95 });
  prop('modern_wooden_cabinet', SS - 0.3, 15.55, 'N', { w: 2.3 }, FL, { collide: [2.3, 0.6] });
  prop('drawer_cabinet', 9.43, 16.3, 'S', { w: 1.0 }, FL, { collide: [1.0, 0.5] });
  prop('potted_plant_02', 13.3, 14.35, 'W', { h: 1.2 });
  prop('fancy_picture_frame_01', 11.5, DE - 0.03, 'W', { w: 0.9 }, 1.55);
  prop('modern_ceiling_lamp_01', 11.5, 15.6, 'W', { h: 0.85 }, CEIL - 0.85);
  prop('hanging_picture_frame_01', 6.9, RW1 + 0.03, 'E', { w: 0.8 }, 1.45);
  // the vault: the trolley of money as in the reference, a camera
  prop('industrial_storage_cart', 3.5, 14.5, 'N', { h: 1.0 }, FL, { collide: [1.1, 0.75], then: (h, top) => {
    // bricks of notes on its top shelf
    const sub = new CB(terrain, null);
    const hf = new Fr(h.position.x, h.position.z, Math.cos(-h.rotation.y), Math.sin(-h.rotation.y));
    const noteT = noteTex(), edge = edgeTex();
    const nm = lit(new THREE.MeshStandardMaterial({ map: noteT, roughness: 0.75 })), em = lit(new THREE.MeshStandardMaterial({ map: edge, roughness: 0.8 }));
    sub.b.setUV(nm, 1, true); sub.b.setUV(em, 1, true);
    const bg = new THREE.BoxGeometry(0.16, 0.06, 0.075);
    const pg = new THREE.PlaneGeometry(0.16, 0.075).rotateX(-Math.PI / 2), uv = pg.attributes.uv as THREE.BufferAttribute; for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) / 4);
    for (let l = 0; l < 3; l++) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const ss = (i - 2.5) * 0.165, oo = (j - 1.5) * 0.08, yy = h.position.y + top + l * 0.06;
      sub.geo(em, bg, hf, ss, oo, yy + 0.03);
      if (l === 2) sub.geo(nm, pg, hf, ss, oo, yy + 0.0605);
    }
    grp.add(sub.build('montepio-cart-money'));
  } });
  prop('security_camera_02', 0.45, 15.3, 'S', { w: 0.28 }, CEIL - 0.45);
  // outside: the air-conditioner on the side wall (second floor) and two on the roof
  prop('exterior_aircon_unit', 14.25, 10.4, 'S', { w: 0.85 }, SLAB + STOREY + 0.55);
  prop('exterior_aircon_unit', 4.0, 13.5, 'W', { w: 0.9 }, ROOF);
  prop('exterior_aircon_unit', 4.0, 14.6, 'W', { w: 0.9 }, ROOF);

  // ================= doors =================
  const doors: { update(t: number, dt: number, p: THREE.Vector3 | null): void }[] = [];
  const toSD = (p: THREE.Vector3): [number, number] => { const dx = p.x - A[0], dz = p.z - A[1]; return [dx * F.tx + dz * F.tz, -(dx * F.nx + dz * F.nz)]; };
  const collider = (s0: number, s1: number, d0: number, d1: number, y0: number, y1: number) => {
    if (!phys) return null;
    const [x, z] = W((s0 + s1) / 2, (d0 + d1) / 2), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, F.rot, 0));
    return phys.world.createCollider(phys.R.ColliderDesc.cuboid((s1 - s0) / 2, (y1 - y0) / 2, (d1 - d0) / 2).setTranslation(x, Y((y0 + y1) / 2), z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  };
  /** A glazed leaf in a group: x 0..w along the wall, y 0..h, z its thickness; blue or alu frame. */
  const leafMesh = (w: number, h: number, frameM: THREE.Material, handle = false) => {
    const lg = new THREE.Group(), t = 0.06;
    const add = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = true; b.receiveShadow = true; lg.add(b); };
    add(frameM, 0, w, 0, t, -0.025, 0.025); add(frameM, 0, w, h - t, h, -0.025, 0.025); add(frameM, 0, t, 0, h, -0.025, 0.025); add(frameM, w - t, w, 0, h, -0.025, 0.025);
    add(glass, t, w - t, t, h - t, -0.005, 0.005);
    if (handle) add(alu, w - 0.16, w - 0.12, 0.85, 1.45, -0.06, 0.06);
    return lg;
  };
  /** Automatic sliding door: leaves slide along the wall at d (each from its shut s to s + travel) when you are near. */
  const sliding = (d: number, leaves: { s: number; w: number; travel: number; dz: number }[], gap: [number, number], frameM: THREE.Material, h: number) => {
    const meshes = leaves.map((l) => { const m = leafMesh(l.w, h, frameM, true); m.rotation.y = F.rot; grp.add(m); return m; });
    const col = collider(gap[0], gap[1], d - 0.06, d + 0.06, 0, h + FL);
    let k = 0;
    const place = () => leaves.forEach((l, i) => { const [x, z] = W(l.s + l.travel * k, d + l.dz); meshes[i].position.set(x, Y(FL), z); });
    place();
    const mid = (gap[0] + gap[1]) / 2;
    doors.push({ update(_t, dt, p) {
      let want = 0;
      if (p) { const [s, dd] = toSD(p); if (Math.hypot(s - mid, dd - d) < 1.7 && Math.abs(p.y - Y(FL)) < 2) want = 1; }
      const nk = THREE.MathUtils.clamp(k + Math.sign(want - k) * dt * 1.6, 0, 1);
      if (nk !== k) { k = nk; place(); }
      col?.setEnabled(k < 0.35);
    } });
  };
  // the street doors: two blue leaves part to the sides
  sliding(FW0 + 0.11, [{ s: 7.0, w: 1.0, travel: -0.95, dz: 0 }, { s: 8.0, w: 1.0, travel: 0.95, dz: 0 }], [7.0, 9.0], blue, 2.45);
  // the lobby's glass door: one leaf slides north behind the fixed glass
  sliding(DV - 0.09, [{ s: DVS0, w: 1.85, travel: -1.8, dz: 0 }], [DVS0, DVS1 + 0.05], alu, CEIL - 0.3 - FL);
  /** A swing door the player pushes open (either way), held while touched, shut a second after. */
  const swing = (s0: number, s1: number, d: number) => {
    const w = s1 - s0, pivot = new THREE.Group();
    const leaf = new THREE.Group();
    const wm = lit(mat('#efece5', 0.45));
    const add = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = true; b.receiveShadow = true; leaf.add(b); };
    add(wm, 0.01, w - 0.01, 0, 2.02, -0.02, 0.02);
    add(glass, 0.18, w - 0.18, 1.1, 1.9, -0.025, 0.025);
    for (const z of [-0.05, 0.05]) add(alu, w - 0.2, w - 0.08, 1.0, 1.03, z - 0.01, z + 0.01);
    for (const z of [-0.035, 0.035]) add(alu, w - 0.1, w - 0.08, 0.98, 1.05, z - 0.015, z + 0.015);
    pivot.add(leaf);
    const [hx, hz] = W(s0, d); pivot.position.set(hx, Y(FL), hz);
    grp.add(pivot);
    const col = collider(s0, s1, d - 0.05, d + 0.05, 0, 2.15);
    let ang = 0, dir = 0, last = -1e9;
    doors.push({ update(t, dt, p) {
      let touch = false, side = 0;
      if (p && Math.abs(p.y - Y(FL)) < 2) {
        const [s, dd] = toSD(p), u = s - s0, v = dd - d;
        const cx = Math.cos(ang), sx = Math.sin(ang);
        const along = THREE.MathUtils.clamp(u * cx + v * sx, 0, w), px = cx * along - u, pz = sx * along - v;
        touch = Math.hypot(px, pz) < 0.62 && u * cx + v * sx > -0.35;
        side = -u * sx + v * cx;   // < 0: on the hall side of the leaf
      }
      if (touch) {
        last = t;
        if (dir === 0 || Math.abs(ang) < 0.08) dir = side < 0 ? 1 : -1;
        else if (Math.sign(side) === Math.sign(dir) && Math.abs(ang) < 1.4) dir = -dir;   // pushed from the other face: it goes back the other way
      }
      const target = touch || t - last < 1 ? dir * 1.48 : 0;
      const sp = target === 0 ? 1.4 : 2.0;
      if (ang !== target) { const st = dt * sp * Math.sign(target - ang); ang = Math.abs(target - ang) <= Math.abs(st) ? target : ang + st; }
      if (target === 0 && ang === 0) dir = 0;
      pivot.rotation.y = F.rot + ang;
      col?.setEnabled(Math.abs(ang) < 0.03 && !touch);
    } });
  };
  swing(DOOR1[0], DOOR1[1], DR); swing(DOOR2[0], DOOR2[1], DR);

  // ================= per frame =================
  let lastT = -1;
  grp.userData.update = (t: number, _cam?: THREE.Camera, ctx?: ChurchCtx) => {
    const dt = lastT < 0 ? 0 : Math.min(0.1, t - lastT); lastT = t;
    const night = nightUniforms.uNight.value, on = THREE.MathUtils.smoothstep(night, 0.2, 0.6);
    IL.uILOn.value = 0.28 + 0.12 * on;
    panelM.emissiveIntensity = 0.35 + 0.8 * on;
    bandM.emissiveIntensity = bandS.emissiveIntensity = 0.04 + 0.75 * on;
    glassLit.emissiveIntensity = 1.4 * on;
    const p = ctx && ctx.onFoot ? ctx.pos : null;
    for (const d of doors) d.update(t, dt, p);
  };

  grp.add(cb.build('montepio-body'));
  return grp;
}
