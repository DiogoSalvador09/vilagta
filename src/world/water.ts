// The Guadiana, the marina and the salt pans: one flat surface at water level with animated ripples.
import * as THREE from 'three';
import type { World } from './data';
import { WATER_LEVEL } from './ground';

export const waterUniforms = { uTime: { value: 0 } };

export function buildWater(world: World): THREE.Mesh {
  const shapes: THREE.Shape[] = [];
  for (const a of world.areas) {
    if (a.kind !== 'water') continue;
    const s = new THREE.Shape();
    const ring = (path: THREE.Path, p: Float32Array) => { path.moveTo(p[0], -p[1]); for (let i = 2; i < p.length; i += 2) path.lineTo(p[i], -p[i + 1]); };
    ring(s, a.pts);
    for (const h of a.holes) { const hp = new THREE.Path(); ring(hp, h); s.holes.push(hp); }
    shapes.push(s);
  }
  // Shapes are built in x/-z so ShapeGeometry's +z normal becomes +y after rotating -90° about x.
  const geo = new THREE.ShapeGeometry(shapes, 1);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, WATER_LEVEL, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x1d3a40, roughness: 0.1, metalness: 0.05 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = waterUniforms.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWwp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWwp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uTime; varying vec3 vWwp;
float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(wh(i), wh(i+vec2(1,0)), f.x), mix(wh(i+vec2(0,1)), wh(i+vec2(1,1)), f.x), f.y); }
float waves(vec2 p){
  return wn(p * 0.35 + vec2(uTime * 0.12, uTime * 0.05)) * 0.5
       + wn(p * 0.9 - vec2(uTime * 0.2, -uTime * 0.13)) * 0.3
       + wn(p * 2.3 + vec2(-uTime * 0.31, uTime * 0.27)) * 0.2;
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec2 p = vWwp.xz;
  float e = 0.15;
  float h0 = waves(p), hx = waves(p + vec2(e, 0.0)), hz = waves(p + vec2(0.0, e));
  float fade = 1.0 - smoothstep(40.0, 320.0, length(vViewPosition));
  float k = 0.32 * fade + 0.03;
  vec3 wn3 = normalize(vec3(-(hx - h0) / e * k, 1.0, -(hz - h0) / e * k));
  normal = normalize((viewMatrix * vec4(wn3, 0.0)).xyz);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= 0.85 + 0.3 * wn(vWwp.xz * 0.02);`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'water';
  return mesh;
}
