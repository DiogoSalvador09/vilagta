// Headlight beams in the rain: the light the car's headlights scatter off the falling rain and the haze, seen as
// soft cones. Per pixel, march the view ray from the eye to what it hits (N8AO's depth, so the beam stops at a
// wall or the road instead of cutting a hard line through it), 16 jittered steps (TAA smooths the jitter), and
// gather each headlight's light at every step: its cone (rain/shared.ts uRainSpot*, set by rain.ts from the
// car's SpotLights), the inverse square (softened near the lamp), and a mildly forward-peaked phase (Henyey-Greenstein, g 0.25: rain
// throws a little more light on along the beam than back). Added over the lit HDR frame, before TAA and grading.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { rainUniforms, RAIN_SPOTS } from '../world/rain/shared';

export class BeamPass extends Pass {
  /** 0 = nothing; set every frame (night x rain). */
  strength = 0;
  private quad: FullScreenQuad;
  private frame = 0;
  constructor(private depth: () => THREE.Texture | null, private camera: THREE.PerspectiveCamera) {
    super();
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null }, tDepth: { value: null }, uK: { value: 0 }, uFrame: { value: 0 },
        uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
        uRainSpotP: rainUniforms.uRainSpotP, uRainSpotD: rainUniforms.uRainSpotD, uRainSpotC: rainUniforms.uRainSpotC,
      },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        #define SPOTS ${RAIN_SPOTS}
        uniform sampler2D tDiffuse; uniform highp sampler2D tDepth; uniform float uK; uniform float uFrame;
        uniform mat4 uProjInv; uniform mat4 uViewInv; uniform vec3 uCam;
        uniform vec4 uRainSpotP[SPOTS]; uniform vec4 uRainSpotD[SPOTS]; uniform vec3 uRainSpotC[SPOTS];
        varying vec2 vUv;
        void main() {
          vec3 base = texture2D(tDiffuse, vUv).rgb;
          float z = texture2D(tDepth, vUv).r;
          vec4 vp = uProjInv * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
          vec3 wp = (uViewInv * vec4(vp.xyz / vp.w, 1.0)).xyz;
          vec3 rd = wp - uCam;
          float L = length(rd);
          rd /= max(L, 1e-4);
          L = min(L, 40.0);
          const int N = 16;
          float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFrame * 5.588238, vec2(0.06711056, 0.00583715))));
          float ds = L / float(N);
          vec3 sum = vec3(0.0);
          const float g = 0.25;
          // Never into your eyes: a lamp you stand in front of (looking back at the car, or on foot ahead of it)
          // gives no beam; only lamps pointing away from the eye do, the way you see them from the driver's seat.
          float away[SPOTS];
          for (int s = 0; s < SPOTS; s++)
            away[s] = 1.0 - smoothstep(0.4, 0.8, dot(normalize(uCam - uRainSpotP[s].xyz), uRainSpotD[s].xyz));
          for (int i = 0; i < N; i++) {
            vec3 p = uCam + rd * (ds * (float(i) + j));
            for (int s = 0; s < SPOTS; s++) {
              vec3 Lv = p - uRainSpotP[s].xyz;
              float d2 = dot(Lv, Lv);
              vec3 l = Lv * inversesqrt(d2);
              float cone = smoothstep(uRainSpotP[s].w, uRainSpotD[s].w, dot(l, uRainSpotD[s].xyz));
              float c = dot(l, -rd);
              float ph = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
              sum += uRainSpotC[s] * (away[s] * cone * cone * ph / (d2 + 2.5));   // (squared: brightest along the axis)
            }
          }
          // (soft-capped: looking straight into the lamps must not white the screen out)
          vec3 add = sum * ds * uK;
          gl_FragColor = vec4(base + add / (1.0 + max(add.r, max(add.g, add.b)) / 0.5), 1.0);
        }`,
      depthTest: false, depthWrite: false,
    }));
  }
  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    const u = (this.quad.material as THREE.ShaderMaterial).uniforms, d = this.depth();
    u.tDiffuse.value = read.texture; u.tDepth.value = d;
    u.uK.value = d ? this.strength : 0;
    u.uFrame.value = (this.frame = (this.frame + 1) % 64);
    u.uProjInv.value.copy(this.camera.projectionMatrixInverse);
    u.uViewInv.value.copy(this.camera.matrixWorld);
    u.uCam.value.setFromMatrixPosition(this.camera.matrixWorld);
    r.setRenderTarget(this.renderToScreen ? null : write);
    this.quad.render(r);
  }
  dispose() { this.quad.material.dispose(); this.quad.dispose(); }
}
