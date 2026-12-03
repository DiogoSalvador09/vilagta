// Realistic human (CC0 Quaternius Universal Base Character + Universal Animation Library), dressed in the
// shader from rest-pose position, with hair rebound to the rig. Shared by the player and pedestrians.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export interface Outfit { skin: string; top: string; bottom: string; shoes: string; hair: string; sleeves?: number; shorts?: boolean; female?: boolean; hairStyle?: number }

type Assets = { body: GLTF; anims: GLTF; hair: GLTF | null; tee?: GLTF | null; jeans?: GLTF | null; longs?: GLTF | null; shorts?: GLTF | null;
  /** Women (Quaternius Superhero_Female, same rig): body + long hair / buns. */
  female?: GLTF | null; femaleHair?: (GLTF | null)[] };
let assets: Promise<Assets> | null = null;
export function loadHumanAssets() {
  const l = new GLTFLoader();
  return (assets ??= Promise.all([
    l.loadAsync('/assets/chars/hero/Superhero_Male_FullBody.gltf'),
    l.loadAsync('/assets/chars/anims.glb'),
    l.loadAsync('/assets/chars/hero/hair/Hair_SimpleParted.gltf').catch(() => null),
    l.loadAsync('/assets/chars/hero/clothes/tee.glb').catch(() => null),
    l.loadAsync('/assets/chars/hero/clothes/jeans.glb').catch(() => null),
    l.loadAsync('/assets/chars/hero/clothes/longsleeve.glb').catch(() => null),
    l.loadAsync('/assets/chars/hero/clothes/shorts.glb').catch(() => null),
    l.loadAsync('/assets/chars/hero/female/Superhero_Female_FullBody.gltf').catch(() => null),
    l.loadAsync('/assets/chars/hero/hair/Hair_Long.gltf').catch(() => null),
    l.loadAsync('/assets/chars/hero/hair/Hair_Buns.gltf').catch(() => null),
  ]).then(([body, anims, hair, tee, jeans, longs, shorts, female, long, buns]) => ({ body, anims, hair, tee, jeans, longs, shorts, female, femaleHair: [long, buns] })));
}

function dress(mat: THREE.MeshStandardMaterial, o: Outfit, ys = 1) {
  const u = {
    uSkin: { value: new THREE.Color(o.skin) }, uTop: { value: new THREE.Color(o.top) },
    uBottom: { value: new THREE.Color(o.bottom) }, uShoes: { value: new THREE.Color(o.shoes) },
    uSleeve: { value: o.sleeves ?? 0.47 }, uLegEnd: { value: o.shorts ? 0.52 : 0.09 }, uYs: { value: ys },
  };
  mat.color.set('#ffffff');
  mat.roughness = 0.8;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;\nuniform vec3 uSkin, uTop, uBottom, uShoes; uniform float uSleeve, uLegEnd, uYs;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  // Rest pose: T-pose, y up, 1.81 m. Shoes, trousers/shorts, top with sleeves, skin elsewhere.
  // uYs rescales a shorter body (the woman's rest pose is 1.77 m) onto the 1.81 m bands.
  float y = vRest.y * uYs, ax = abs(vRest.x) * uYs;
  float n = fract(sin(dot(floor(vRest.xy * 180.0), vec2(12.9, 78.2))) * 43758.5);
  vec3 c = uSkin;
  if (y < 0.09) c = uShoes;
  else if (y < 1.0 && y > uLegEnd) c = uBottom * (0.88 + 0.12 * n);
  else if (y >= 1.0 && y < 1.56 && ax < uSleeve && !(y > 1.5 && ax < 0.06)) c = uTop * (0.92 + 0.08 * n);
  diffuseColor.rgb = c * (0.75 + 0.25 * diffuseColor.r / max(0.05, max(diffuseColor.g, diffuseColor.b) + 0.001));
}`);
  };
  mat.customProgramCacheKey = () => 'vila-human';
}

/** A dressed, rigged human scaled to `height` metres, plus its mixer and named actions. */
export function makeHuman(a: Assets, outfit: Outfit, height = 1.8) {
  const fem = !!(outfit.female && a.female);
  if (fem) height *= 0.95;                     // women ~8 cm shorter on average (PT: 1.63 vs 1.73 m)
  const root = cloneSkinned((fem ? a.female! : a.body).scene);
  let body: THREE.SkinnedMesh | null = null;
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.frustumCulled = false;
    const mat = (m.material as THREE.MeshStandardMaterial).clone();
    m.material = mat;
    if (mat.name.includes('Superhero')) { dress(mat, outfit, fem ? 1.81 / 1.767 : 1); if (m.isSkinnedMesh) body = m; }
  });
  // Modelled clothes (made in Blender from the body, same rig): rebind to this body's bones.
  const attach = (gl: GLTF | null | undefined, colour: string) => {
    if (!gl || !body) return;
    const byName = new Map((body as THREE.SkinnedMesh).skeleton.bones.map((b) => [b.name, b]));
    const r = cloneSkinned(gl.scene);
    const ms: THREE.SkinnedMesh[] = [];
    r.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) ms.push(o as THREE.SkinnedMesh); });
    for (const m of ms) {
      m.bind(new THREE.Skeleton(m.skeleton.bones.map((b) => byName.get(b.name) ?? b), m.skeleton.boneInverses), m.bindMatrix);
      m.castShadow = true; m.frustumCulled = false;
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.color.set(colour); mat.roughness = 0.92;
      m.material = mat;
      (body as THREE.SkinnedMesh).parent!.add(m);
    }
  };
  // The modelled clothes were cut from the man's body: women wear the shader-painted ones only.
  if (!fem) {
    attach((outfit.sleeves ?? 0.47) > 0.6 ? a.longs : a.tee, outfit.top);
    attach(outfit.shorts ? a.shorts : a.jeans, outfit.bottom);
  }
  const hairGl = fem ? (a.femaleHair?.[(outfit.hairStyle ?? 0) % 2] ?? a.femaleHair?.find((h) => h) ?? null) : a.hair;
  if (hairGl && body) {
    const bodySk = (body as THREE.SkinnedMesh).skeleton;
    const byName = new Map(bodySk.bones.map((b) => [b.name, b]));
    const hairRoot = cloneSkinned(hairGl.scene);
    const hairMeshes: THREE.SkinnedMesh[] = [];
    hairRoot.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) hairMeshes.push(o as THREE.SkinnedMesh); });
    hairMeshes.forEach((hm) => {
      hm.bind(new THREE.Skeleton(hm.skeleton.bones.map((b) => byName.get(b.name) ?? b), hm.skeleton.boneInverses), hm.bindMatrix);
      hm.castShadow = true; hm.frustumCulled = false;
      const hmat = (hm.material as THREE.MeshStandardMaterial).clone();
      hmat.color.set(outfit.hair);
      hm.material = hmat;
      (body as THREE.SkinnedMesh).parent!.add(hm);
    });
  }
  // Frustum culling for every skinned part: a fixed sphere around the rest pose (T-pose: arms out, so it
  // also covers walking, running and lying down), a little enlarged. Off-screen people then cost nothing
  // (no draw, no skinning). The sphere is computed once from the geometry, so it never depends on bone
  // matrices that haven't been updated yet.
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh) return;
    m.geometry.computeBoundingSphere();
    const s = m.geometry.boundingSphere!.clone();
    s.radius *= 1.35;
    m.boundingSphere = s;
    m.frustumCulled = true;
  });
  const box = new THREE.Box3().setFromObject(root);
  root.scale.setScalar(height / Math.max(0.1, box.max.y - box.min.y));
  root.position.y = -box.min.y * root.scale.y;
  const holder = new THREE.Group();
  holder.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const action = (name: string) => {
    const clip = a.anims.animations.find((c) => c.name === name);
    return clip ? mixer.clipAction(clip) : null;
  };
  return { object: holder, mixer, action };
}

const SKINS = ['#e0b9a0', '#c99a7d', '#a8785a', '#8a5c40', '#5e3d2a', '#f0cdb6'];
const TOPS = ['#1c1d20', '#2f5e8e', '#b03a2e', '#4f6a54', '#d8a23e', '#7a4f8a', '#55606b', '#0f3d3a', '#8a2f45', '#26324a'];
const BOTTOMS = ['#2a3a5c', '#1d1f23', '#4a5866', '#c9b997', '#6b5a48', '#33414f'];
const F_TOPS = ['#f2efe8', '#d9a3a8', '#e7d6b8', '#9db5c9', '#1c1d20', '#b8414a', '#6e7f5e', '#e0c25a', '#c97f5a', '#3d4a6b'];
const F_BOTTOMS = ['#7f97b5', '#2a3a5c', '#1d1f23', '#efe9dd', '#c9b997', '#5a3d3d'];
const HAIR = ['#1d140e', '#3a2a1e', '#5c432c', '#8c6a43', '#2b2b2b', '#b9b2a6'];
export function randomOutfit(seed: number): Outfit {
  const r = (k: number) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const pick = <T,>(a: T[], k: number) => a[Math.floor(r(k) * a.length)];
  if (r(8) < 0.5) {
    // Woman: lighter / brighter tops, light jeans or dark trousers, sandals or white trainers, long hair or buns.
    return { female: true, hairStyle: r(9) < 0.6 ? 0 : 1, skin: pick(SKINS, 1), top: pick(F_TOPS, 2), bottom: pick(F_BOTTOMS, 3), shoes: r(4) < 0.5 ? '#ece9e4' : '#6b4a32', hair: pick(HAIR, 5), sleeves: r(6) < 0.25 ? 0.9 : 0.42, shorts: r(7) < 0.3 };
  }
  return { skin: pick(SKINS, 1), top: pick(TOPS, 2), bottom: pick(BOTTOMS, 3), shoes: r(4) < 0.5 ? '#e8e8e8' : '#1b1b1d', hair: pick(HAIR, 5), sleeves: r(6) < 0.3 ? 0.9 : 0.47, shorts: r(7) < 0.3 };
}
