// Rua José Barão 39 - 48 and Rua Doutor Manuel d'Arriaga 4 - 12, from Diogo's photos (Street View 2026-05), on the
// align.json outlines. Openings in the order the photos show them.
//  - Manuel d'Arriaga 12 (OSM 287037320), west front (s from the north): white over a grey plinth, two windows with dark
//    brown frames under grey lintels, a lantern on the corner.
//  - José Barão 39 (374252319): the corner of the modern house next door (nº 8): grey pilaster strips through the
//    parapet; on Manuel d'Arriaga the wide window behind dark roller shutters and a white casement; on José Barão a grey
//    crenellated parapet and the window behind grey louvres.
//  - José Barão 41 (287037325), east front (s from the south): white, grey corner pilaster and parapet moulding: two
//    windows with roller shutters and the white grille door, in grey frames.
//  - José Barão 46 (287033937), Manuel d'Arriaga 4 (287033942) and 6 (374252317): a demolished lot behind a fence hung
//    with green netting; a ruined gable wall of stone and brick left standing.
//  - José Barão 48 (287033939), west front (s from the north): white, two storeys over a dark marble plinth: the white
//    grille door "48" and the window with its roller shutter in grey frames; windows upstairs.
import * as THREE from 'three';
import { Fr, type P, paintMat, textTex } from './kit';
import type { CB } from './kit';
import type { RefModule } from './index';
import { house, mats } from './facade';

const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

function build(cb: CB) {
  const W = mats.plaster('#f6f6f2'), gr = '#8f9496', grey = { c: gr, w: 0.2 };
  // ---- Manuel d'Arriaga 12 ----
  const h12 = house(cb, {
    a: [-33.9, -161.9], b: [-31.0, -151.5], ring: [[-33.9, -161.9], [-31.0, -151.5], [-23.6, -153.5], [-26.0, -162.6], [-26.4, -164.0]],
    eave: 3.8, wall: W, plinth: { y: 0.7, c: gr },
    openings: [
      { kind: 'win', s: 7.9, w: 0.75, y0: 1.0, h: 1.3, col: '#3a2a20', cols: 2, rows: 3, frame: { c: '#ecebe6', w: 0.06 } },
      { kind: 'win', s: 9.4, w: 0.8, y0: 1.0, h: 1.3, col: '#3a2a20', cols: 2, rows: 2, frame: { c: '#ecebe6', w: 0.06 } },
    ],
  });
  for (const s of [7.9, 9.4]) cb.box(paintMat(gr, 0.7, 0), h12.F, s - 0.55, s + 0.55, -0.01, 0.06, h12.g + 2.35, h12.g + 2.45);
  cb.geo(paintMat('#26282a', 0.5, 0.4), new THREE.BoxGeometry(0.24, 0.38, 0.24), h12.F, 10.4, 0.45, h12.g + 3.0);
  // ---- José Barão 39: the corner of the modern house ----
  const ring39: P[] = [[-12.0, -156.7], [-7.3, -157.9], [-9.7, -166.9], [-14.3, -165.7]];
  const s39 = house(cb, {
    a: ring39[0], b: ring39[1], ring: ring39, mass: false, eave: 3.8, parapet: 4.3, wall: W, plinth: { y: 0.45, c: gr },
    openings: [
      { kind: 'win', s: 1.5, w: 2.6, y0: 0.9, h: 1.6, col: '#4a4f52', fill: 'louvres', frame: { c: '#5c6164', w: 0.2 } },
      { kind: 'win', s: 3.6, w: 0.8, y0: 0.9, h: 1.6, col: '#efefea', cols: 1, rows: 1, frame: { c: '#5c6164', w: 0.2 } },
    ],
  });
  for (const s of [0.15, 4.7]) cb.box(paintMat(gr, 0.7, 0), s39.F, s - 0.15, s + 0.15, -0.01, 0.1, s39.g, s39.g + 4.65);
  const e39 = house(cb, {
    a: ring39[1], b: ring39[2], ring: ring39, mass: false, roof: false, eave: 3.8, parapet: 4.3, wall: W, plinth: { y: 0.45, c: gr },
    openings: [{ kind: 'win', s: 7.8, w: 1.5, y0: 0.9, h: 1.3, col: '#5c6164', fill: 'louvres', frame: grey }],
  });
  for (let s = 0.4; s < e39.L - 0.2; s += 0.9) cb.box(paintMat(gr, 0.7, 0), e39.F, s, s + 0.4, -0.2, 0.02, e39.g + 4.3, e39.g + 4.7);
  cb.mass(paintMat('#e3ded2', 0.9, 0), [s39.F.W(0, -0.3), s39.F.W(s39.L - 0.3, -0.3), e39.F.W(0.3, -0.3), e39.F.W(e39.L, -0.3), ring39[3]], s39.g - 0.5, s39.g + 3.8);
  // ---- José Barão 41 ----
  house(cb, {
    a: [-9.7, -166.9], b: [-12.0, -175.7], ring: [[-9.7, -166.9], [-12.0, -175.7], [-19.6, -173.8], [-18.4, -169.2], [-20.7, -168.6], [-19.6, -164.4], [-14.3, -165.7]],
    eave: 3.6, parapet: 4.1, wall: W, plinth: { y: 0.35, c: '#d6d3cb' }, cornice: '#a9adae',
    bands: [{ y0: 0, y1: 4.1, c: gr, s0: 8.8, s1: 9.1 }],
    openings: [
      { kind: 'win', s: 3.5, w: 0.75, y0: 1.0, h: 1.2, col: '#efefea', frame: grey, shutter: 0.7 },
      { kind: 'door', s: 5.3, w: 0.85, y0: 0.05, h: 2.3, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 4, frame: grey },
      { kind: 'win', s: 7.5, w: 1.0, y0: 1.0, h: 1.2, col: '#efefea', frame: grey, shutter: 0.9 },
    ],
  });
  // ---- the demolished lot (José Barão 46, Manuel d'Arriaga 4 / 6): netting fence along the street, a ruined gable ----
  const net = new THREE.MeshStandardMaterial({ color: '#2f5a3b', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  const post = paintMat('#7a6a55', 0.9, 0);
  const fence = (pts: P[]) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const F = Fr.on(pts[i], pts[i + 1]), L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), g = cb.ground(pts[i]);
      for (let s = 0; s <= L + 0.01; s += 2.0) cb.box(post, F, s - 0.04, s + 0.04, -0.04, 0.04, g, g + 2.1);
      cb.panel(net, F, 0, L, g + 0.05, g + 2.0);
      cb.solid(F, 0, L, -0.05, 0.05, g, g + 2.0);
    }
  };
  fence([[-1.3, -166.9], [0.4, -160.6], [8.3, -162.7], [11.8, -163.6], [22.5, -166.5], [21.1, -171.8]]);
  const rubble = new THREE.MeshStandardMaterial({ roughness: 0.95, map: rep(textTex(128, 128, (x) => { x.fillStyle = '#8a7a64'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 60; i++) { x.fillStyle = ['#a4553c', '#b9a58a', '#6f604f', '#c9b9a0'][i % 4]; x.fillRect((i * 37) % 120, (i * 53) % 120, 10 + (i % 3) * 6, 6 + (i % 2) * 4); } })) });
  cb.b.setUV(rubble, 1.2);
  const Fg = Fr.on([0.0, -166.0], [7.0, -167.8]), gg = cb.ground([3.5, -166.9]);
  const gable = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(7.2, 0), new THREE.Vector2(7.2, 3.6), new THREE.Vector2(3.6, 5.6), new THREE.Vector2(0, 3.6)]);
  cb.geo(rubble, new THREE.ExtrudeGeometry(gable, { depth: 0.3, bevelEnabled: false }), Fg, 0, -0.15, gg);
  cb.solid(Fg, 0, 7.2, -0.15, 0.15, gg, gg + 4.5);
  cb.geo(mats.plaster('#f2f1ec'), new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0.4, 3.6), new THREE.Vector2(3.6, 5.3), new THREE.Vector2(6.8, 3.6)])), Fg, 0, 0.17, gg);
  // ---- José Barão 48 ----
  house(cb, {
    a: [-2.5, -171.2], b: [-1.3, -166.9], ring: [[-2.5, -171.2], [-1.3, -166.9], [7.7, -169.2], [6.6, -173.6]],
    eave: 6.1, wall: W, plinth: { y: 0.6, c: '#5f6467', stone: true },
    openings: [
      { kind: 'door', s: 1.0, w: 0.8, y0: 0.05, h: 2.35, col: '#f3f3ef', fill: 'glass', cols: 2, rows: 5, frame: { c: gr, w: 0.12 } },
      { kind: 'win', s: 3.0, w: 0.85, y0: 1.0, h: 1.2, col: '#efefea', frame: { c: gr, w: 0.12 }, shutter: 0.9 },
      { kind: 'win', s: 1.0, w: 0.8, y0: 3.9, h: 1.2, col: '#efefea', frame: { c: gr, w: 0.12 }, shutter: 0.6 },
      { kind: 'win', s: 3.0, w: 0.85, y0: 3.9, h: 1.2, col: '#efefea', frame: { c: gr, w: 0.12 }, shutter: 0.6 },
    ],
  });
}

const mod: RefModule = { name: 'josebarao-39-48', ids: [287037320, 374252319, 287037325, 287033937, 287033942, 374252317, 287033939], build };
export default mod;
