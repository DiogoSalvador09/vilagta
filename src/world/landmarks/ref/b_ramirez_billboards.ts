// The calçada square on Av. Engenheiro Sebastião Ramirez by the pines (no OSM way), from Google Street View at its pano
// (63.2, 775.4) looking 165 (2026-05, reference only; data/sv-look rs12, 9 Dec 2026): two big roadside billboards on
// steel posts ~20 m back (one a car advert, one a pet-care advert: drawn as generic posters, not copies), a red sign
// totem on a white plinth ~12 m out. The square's calçada is roadFixes.ts' plaza.
import * as THREE from 'three';
import type { CB, P } from './kit';
import type { RefModule } from './index';
import { paintMat, textTex } from './kit';

const PANO: P = [63.2, 775.4], HD = 165 * Math.PI / 180;
const fx = Math.sin(HD), fz = -Math.cos(HD), rx = -fz, rz = fx;   // forward, right
const at = (fwd: number, right: number): P => [PANO[0] + fx * fwd + rx * right, PANO[1] + fz * fwd + rz * right];

function board(cb: CB, c: P, w: number, h: number, y0: number, tex: THREE.Texture) {
  const g = cb.base([c]), steel = paintMat('#5a5e62', 0.5, 0.6), face = Math.atan2(-fx, -fz);   // facing the road (back toward the pano)
  for (const s of [-w * 0.3, w * 0.3]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, y0 + h * 0.5, 8), steel); m.position.set(c[0] + rx * s, g + (y0 + h * 0.5) / 2, c[1] + rz * s); cb.extras.push(m); }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.18), paintMat('#3a3c3e', 0.6, 0.3)); frame.position.set(c[0], g + y0 + h / 2, c[1]); frame.rotation.y = face; cb.extras.push(frame);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); pic.position.set(c[0] - fx * 0.1, g + y0 + h / 2, c[1] - fz * 0.1); pic.rotation.y = face; cb.extras.push(pic);
}

function build(cb: CB) {
  board(cb, at(20, 0.5), 5.6, 2.6, 1.9, textTex(512, 238, (x) => { const gr = x.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#2a2c30'); gr.addColorStop(1, '#5a5e66'); x.fillStyle = gr; x.fillRect(0, 0, 512, 238);
    x.fillStyle = '#d9dadc'; x.fillRect(250, 120, 170, 50); x.fillStyle = '#ffffff'; x.font = 'bold 30px Arial'; x.fillText('EX30', 24, 150); x.font = '16px Arial'; x.fillText('Desde 23 900 €', 24, 180); }));
  board(cb, at(20, 7.0), 5.8, 2.7, 1.9, textTex(512, 238, (x) => { x.fillStyle = '#f2efe8'; x.fillRect(0, 0, 512, 238); x.fillStyle = '#e8822a'; x.fillRect(16, 60, 190, 34); x.fillRect(16, 100, 160, 34); x.fillRect(16, 140, 170, 34);
    x.fillStyle = '#ffffff'; x.font = 'bold 22px Arial'; x.fillText('COM A PULGA', 24, 86); x.fillText('ATRÁS', 24, 126); x.fillText('DA ORELHA?', 24, 166); x.fillStyle = '#1f3f7a'; x.font = 'bold 24px Arial'; x.fillText('FRONTPRO', 20, 40);
    x.fillStyle = '#d9a24a'; x.beginPath(); x.ellipse(330, 130, 70, 80, 0, 0, 7); x.fill(); }));
  // the red totem on its white plinth
  const tc = at(12, 5.6), g = cb.base([tc]), face = Math.atan2(-fx, -fz);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.7, 0.5), paintMat('#ecebe6', 0.8, 0)); plinth.position.set(tc[0], g + 1.35, tc[1]); plinth.rotation.y = face; cb.extras.push(plinth);
  const red = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.9), new THREE.MeshStandardMaterial({ map: textTex(128, 286, (x) => { x.fillStyle = '#d42f2a'; x.fillRect(0, 0, 128, 286); x.fillStyle = '#ffffff'; x.fillRect(14, 40, 100, 6); x.fillRect(14, 60, 70, 6); }), roughness: 0.6 }));
  red.position.set(tc[0] - fx * 0.26, g + 1.55, tc[1] - fz * 0.26); red.rotation.y = face; cb.extras.push(red);
}

const mod: RefModule = { name: 'ramirez-billboards', ids: [], build };
export default mod;
