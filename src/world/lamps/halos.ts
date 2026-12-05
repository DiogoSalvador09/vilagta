// Camera-facing lamp halos, one instanced draw for every lamp in town (near and far). Each halo is a hot
// core (> 1 so the Bloom pass catches it), a soft glow and a faint 6-ray starburst. Up close it has a
// world size; far away it holds a minimum on-screen size and loses energy instead, so the distant town
// reads as a field of small bright points, dimmed by the fog.
import * as THREE from 'three';
import type { LampSpot } from './place';

export interface Halos { mesh: THREE.Mesh; uniforms: Record<string, THREE.IUniform>; vis: THREE.InstancedBufferAttribute }

const SIZE = [0.95, 1.15, 1.15, 1.1]; // world radius per kind (modern = classic: same light, Diogo)

export function buildHalos(lamps: LampSpot[]): Halos {
  const base = new THREE.PlaneGeometry(2, 2);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute('position', base.attributes.position);
  const n = lamps.length;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), vis = new Float32Array(n).fill(1);
  lamps.forEach((l, i) => {
    pos.set([l.lx, l.ly, l.lz], i * 3);
    col.set([l.r, l.g, l.b, SIZE[l.kind] * l.scale], i * 4);
  });
  g.setAttribute('aLight', new THREE.InstancedBufferAttribute(pos, 3));
  g.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 4));
  const visAttr = new THREE.InstancedBufferAttribute(vis, 1);
  visAttr.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aVis', visAttr);
  g.instanceCount = n;

  const uniforms = {
    uOn: { value: 0 },
    uPx: { value: 600 }, // pixels per unit of tan(angle): viewport height / (2 tan(fov/2))
    uFog: { value: 0.0007 },
    /** The rain's extinction per metre (rain/shared.ts lampFog): lights carry through it much farther than the haze. */
    uExt: { value: 0 },
    uGain: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aLight; attribute vec4 aCol; attribute float aVis;
      uniform float uOn; uniform float uPx; uniform float uFog; uniform float uExt; uniform float uGain;
      varying vec2 vUv; varying vec3 vCol; varying float vRes;
      void main() {
        vec4 mv = modelViewMatrix * vec4(aLight, 1.0);
        float d = max(0.3, -mv.z);
        float bright = uOn * aVis * uGain;
        if (mv.z > -0.3 || bright < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        // Pull the sprite toward the camera so it isn't buried in its own lantern or wall.
        float pull = min(1.1, d * 0.45);
        float k = (d - pull) / d;
        mv.xyz *= k;
        float pxR = aCol.a / d * uPx;         // on-screen radius if world-sized
        float minPx = 7.5;
        float rPx = max(pxR, minPx);
        float R = rPx / uPx * d * k;
        float res = clamp(pxR / minPx, 0.0, 1.0);   // 1 = fully resolved halo, 0 = distant point
        float fog = exp(-uFog * uFog * d * d * 0.6 - uExt * d);
        vRes = res;
        vCol = aCol.rgb * bright * fog * mix(0.32, 1.0, sqrt(res));
        mv.xy += position.xy * R;
        vUv = position.xy;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vCol; varying float vRes;
      void main() {
        float r2 = dot(vUv, vUv);
        if (r2 > 1.0) discard;
        float r = sqrt(r2);
        float core = exp(-r2 * 70.0) * 2.6;
        float glow = exp(-r2 * 9.0) * 0.32;
        float wide = (1.0 - r) * (1.0 - r) * 0.07;
        float a = atan(vUv.y, vUv.x);
        float rays = pow(abs(cos(a * 3.0 + 0.52)), 90.0) * pow(1.0 - r, 3.0) * 0.5 * vRes;
        float i = core + (glow + wide + rays) * mix(0.6, 1.0, vRes);
        gl_FragColor = vec4(vCol * i, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.name = 'lamp-halos';
  return { mesh, uniforms, vis: visAttr };
}
