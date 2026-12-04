// The lamp map: light thrown on the ground by every near lamp, painted on the GPU as one instanced draw of
// additive pool quads into half-float render targets (lighting.ts contract). Two cascades: a coarse 2 m/px
// map of the whole near box (painted once) and a sharp 0.4 m/px window that follows the camera.
// Pools follow the cosine law of a point source at the lamp's height (E ∝ h / d³), are cut behind the
// wall for wall lanterns, and carry the faint radiating shadows of the lantern's corner posts.
import * as THREE from 'three';
import type { Box } from '../data';
import type { LampSpot } from './place';

const PEAK = [1.7, 1.55, 1.25, 1.45]; // per kind: WALL, CLASSIC, MODERN, GLOBE

export class LampMapPainter {
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mat: THREE.ShaderMaterial;
  private clear = new THREE.Color();

  constructor(lamps: LampSpot[], groundAt: (x: number, z: number) => number) {
    const near = lamps.filter((l) => l.near);
    const base = new THREE.PlaneGeometry(2, 2);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    const a = new Float32Array(near.length * 4), b = new Float32Array(near.length * 4), c = new Float32Array(near.length * 2);
    near.forEach((l, i) => {
      const ht = Math.max(2.5, l.ly - groundAt(l.lx, l.lz));
      const rmax = Math.min(ht * 3.8, 32);
      a.set([l.lx, l.lz, ht, rmax], i * 4);
      const p = PEAK[l.kind];
      b.set([l.r * p, l.g * p, l.b * p, l.kind], i * 4);
      c.set([Math.cos(l.yaw), -Math.sin(l.yaw)], i * 2);
    });
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4));
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4));
    g.setAttribute('aO', new THREE.InstancedBufferAttribute(c, 2));
    g.instanceCount = near.length;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uBox: { value: new THREE.Vector4(0, 0, 1, 1) } },
      vertexShader: /* glsl */ `
        attribute vec4 aA; attribute vec4 aB; attribute vec2 aO;
        uniform vec4 uBox;
        varying vec2 vD; varying vec4 vA; varying vec4 vB; varying vec2 vO;
        void main() {
          vD = position.xy * aA.w;
          vec2 w = aA.xy + vD;
          vec2 uv = (w - uBox.xy) / uBox.zw;
          vA = aA; vB = aB; vO = aO;
          // Row 0 (v = 0) is z = maxz, matching the sampling at v = 1 - uv.y in lighting.ts.
          gl_Position = vec4(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vD; varying vec4 vA; varying vec4 vB; varying vec2 vO;
        void main() {
          float r2 = dot(vD, vD), rmax = vA.w;
          if (r2 > rmax * rmax) discard;
          float h = vA.z, r = sqrt(r2), kind = vB.w;
          float e = h * h * h / pow(r2 + h * h, 1.5);
          e *= 1.0 - smoothstep(0.6, 1.0, r / rmax);
          if (kind < 0.5) {
            // Wall lantern: nothing behind the facade (the lantern sits 0.52 m in front of it).
            float d = dot(vD, vO) + 0.52;
            if (d < 0.0) discard;
            e *= min(1.0, d / 0.3);
          }
          if (kind < 1.5) {
            // Corner-post shadows of the hexagonal lantern.
            float a = atan(vD.y, vD.x) - atan(-vO.y, vO.x);
            float c = abs(cos(a * 3.0));
            e *= 1.0 - 0.32 * pow(c, 40.0) * smoothstep(1.2, 4.2, r);
          } else {
            // LED optics throw a little more along the arm (over the road) than behind the pole.
            float along = dot(vD, vO) / (r + 0.001);
            e *= 0.86 + 0.14 * along * smoothstep(0.0, 4.0, r);
          }
          gl_FragColor = vec4(vB.rgb * e, 1.0);
        }`,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    const mesh = new THREE.Mesh(g, this.mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  static target(w: number, h: number): THREE.WebGLRenderTarget {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false,
      magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false,
    });
    rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    return rt;
  }

  /** Paint every pool overlapping `box` into `rt`. Safe to call from inside another render. */
  paint(renderer: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget, box: Box) {
    this.mat.uniforms.uBox.value.set(box.minx, box.minz, box.maxx - box.minx, box.maxz - box.minz);
    const prevRT = renderer.getRenderTarget();
    const prevAlpha = renderer.getClearAlpha();
    renderer.getClearColor(this.clear);
    const prevAuto = renderer.autoClear;
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 1);
    renderer.clear(true, false, false);
    renderer.render(this.scene, this.cam);
    renderer.setRenderTarget(prevRT);
    renderer.setClearColor(this.clear, prevAlpha);
    renderer.autoClear = prevAuto;
    renderer.shadowMap.autoUpdate = prevShadow;
  }
}

