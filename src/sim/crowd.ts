// The town's people: 10 distinct Microsoft Rocketbox avatars (MIT, same Bip01 skeleton as the hero), each with its
// own face, hair, clothes, height and build. Walk / jog / idle are Rocketbox mocap (made for this skeleton); sitting,
// chatting, flinches and the fall are Quaternius UAL clips (CC0) retargeted per avatar. Every NPC is a
// SkeletonUtils clone of one of the 10 templates (shared geometry, materials and textures).
// Assets: tools/fetch-rocketbox.py -> public/assets/chars/rocketbox/npc/.
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { retargetClips } from '../vrsa/retarget.js';
import { prepareClips } from '../vrsa/locomotion.js';

const BASE = '/assets/chars/rocketbox/';
const NPC = BASE + 'npc/';

/** The 10: avatar, texture code, standing height (m), build (1 = as modelled; >1 broader torso and limbs);
 *  cards: false = Rocketbox ships no opacity (lashes / hair cards) map for it. */
export const ROSTER: { fbx: string; tex: string; h: number; build: number; female: boolean; cards?: boolean }[] = [
  { fbx: 'Female_Adult_01', tex: 'f001', h: 1.66, build: 0.95, female: true },   // blonde, pink shirt, jeans
  { fbx: 'Female_Adult_03', tex: 'f003', h: 1.58, build: 0.92, female: true },   // black hair, purple top
  { fbx: 'Female_Adult_11', tex: 'f011', h: 1.70, build: 1.0, female: true },    // brunette, brown dress, boots
  { fbx: 'Female_Adult_13', tex: 'f019', h: 1.62, build: 1.14, female: true },   // short platinum hair, older
  { fbx: 'Female_Adult_15', tex: 'f018', h: 1.74, build: 0.94, female: true },   // auburn, blue blouse, skirt
  { fbx: 'Male_Adult_01', tex: 'm002', h: 1.78, build: 0.95, female: false },    // brown hair, striped tee, shorts
  { fbx: 'Male_Adult_03', tex: 'm004', h: 1.72, build: 1.16, female: false },    // grey hair, tweed jacket, older
  { fbx: 'Male_Adult_04', tex: 'm006', h: 1.86, build: 1.06, female: false },    // curly hair, leather jacket
  { fbx: 'Male_Adult_05', tex: 'm009', h: 1.69, build: 1.2, female: false },     // moustache, vest, stocky
  { fbx: 'Male_Adult_16', tex: 'm019', h: 1.91, build: 0.93, female: false, cards: false },    // blond, blue tee, tall and lean
];

/** Rocketbox mocap (male set; the skeleton is shared, so it drives the women too). */
const MOCAP: Record<string, string> = { Walk_Loop: 'm_walk_neutral_01', Jog_Fwd_Loop: 'm_run_slow_01', Idle_Loop: 'm_idle_breathe_01' };
/** Quaternius UAL clips retargeted onto each avatar. */
const UAL = ['Idle_Talking_Loop', 'Sitting_Idle_Loop', 'Sitting_Talking_Loop', 'Death01', 'Hit_Head', 'Hit_Chest'];
/** Retargeted after the game has started, one avatar at a time (only needed once someone is knocked down / fights):
 *  doing them at load added ~0.4 s. */
const LATE = ['Crouch_Idle_Loop', 'Punch_Jab', 'Sitting_Exit'];
let ualLate: { scene: THREE.Object3D; animations: THREE.AnimationClip[] } | null = null;
/** Resolves once every template has the LATE clips. */
export function retargetLate(ts: CrowdTemplate[]): Promise<void> {
  return (async () => {
    if (!ualLate) return;
    // one clip on one avatar per slice (~10 ms each), so no frame of play hitches; the crouch is a near-still loop,
    // 10 samples a second is plenty
    for (const t of ts) for (const n of LATE) {
      await new Promise((r) => setTimeout(r, 150));
      try {
        const extra = retargetClips(ualLate.scene, ualLate.animations, t.model, [n], n === 'Crouch_Idle_Loop' ? 10 : 30, { root: { [n]: 'inplace' } }) as Record<string, THREE.AnimationClip>;
        for (const [k, c] of Object.entries(extra)) { c.name = k; t.clips[k] = c; }
      } catch (e) { console.warn('crowd late retarget', e); }
    }
  })();
}

const FACE = /^Bip01_[LRM]?(Eye|EyeBlink|InnerEyebrow|OuterEyebrow|MiddleEyebrow|Cheek|Mouth|Upperlip|UpperLip|BottomLip|Jaw|Nose|Tongue|Ear)/;
const BLANK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

export interface CrowdTemplate { model: THREE.Group; clips: Record<string, THREE.AnimationClip>; female: boolean; walkSpeed: number }

/** Bones whose surroundings get broader / slimmer with the build (torso strongest, limbs a little). */
const BUILD_BONES: Record<string, number> = {
  Bip01_Pelvis: 1, Bip01_Spine: 1, Bip01_Spine1: 1, Bip01_Spine2: 0.85,
  Bip01_L_Thigh: 0.7, Bip01_R_Thigh: 0.7, Bip01_L_Calf: 0.35, Bip01_R_Calf: 0.35,
  Bip01_L_UpperArm: 0.6, Bip01_R_UpperArm: 0.6, Bip01_L_Forearm: 0.3, Bip01_R_Forearm: 0.3, Bip01_Neck: 0.4,
};

/** Broaden (k > 1) or slim (k < 1) the body around each bone's own axis (Biped bones run along local X), in bind
 *  space, blended by the skin weights: smooth, no seams, nothing moves along the limbs (joints stay put). */
function applyBuild(mesh: THREE.SkinnedMesh, k: number) {
  if (Math.abs(k - 1) < 0.01) return;
  const sk = mesh.skeleton, g = mesh.geometry;
  const pos = g.attributes.position as THREE.BufferAttribute;
  const si = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute;
  // vertex (mesh space) -> bind space -> bone local (boneInverse) -> scale Y/Z -> back
  const toBone = sk.bones.map((b, i) => {
    const amt = BUILD_BONES[b.name];
    if (!amt) return null;
    const inv = sk.boneInverses[i].clone().multiply(mesh.bindMatrix);
    const s = 1 + (k - 1) * amt;
    const m = new THREE.Matrix4().copy(mesh.bindMatrixInverse).multiply(sk.boneInverses[i].clone().invert())
      .multiply(new THREE.Matrix4().makeScale(1, s, s)).multiply(inv);
    return m;
  });
  const p = new THREE.Vector3(), q = new THREE.Vector3(), acc = new THREE.Vector3();
  for (let v = 0; v < pos.count; v++) {
    p.fromBufferAttribute(pos, v);
    acc.set(0, 0, 0);
    let wsum = 0;
    for (let j = 0; j < 4; j++) {
      const w = sw.getComponent(v, j), m = toBone[si.getComponent(v, j)];
      if (!w || !m) continue;
      q.copy(p).applyMatrix4(m).sub(p);
      acc.addScaledVector(q, w); wsum += w;
    }
    if (wsum) pos.setXYZ(v, p.x + acc.x, p.y + acc.y, p.z + acc.z);
  }
  pos.needsUpdate = true;
  g.computeBoundingSphere();
}

let crowd: Promise<CrowdTemplate[]> | null = null;
export function loadCrowd(): Promise<CrowdTemplate[]> {
  return (crowd ??= (async () => {
    const manager = new THREE.LoadingManager();
    manager.setURLModifier((u) => (/\.tga$/i.test(u) ? BLANK_PNG : THREE.DefaultLoadingManager.resolveURL(u)));
    const fbx = new FBXLoader(manager);
    const tl = new THREE.TextureLoader();
    const mocapNames = Object.keys(MOCAP);
    const [ual, ...mocap] = await Promise.all([
      new GLTFLoader().loadAsync('/assets/chars/anims.glb'),
      ...mocapNames.map((n) => fbx.loadAsync(BASE + 'anim/' + MOCAP[n] + '.fbx')),
    ]);
    const models = await Promise.all(ROSTER.map((r) => fbx.loadAsync(NPC + r.fbx + '.fbx')));
    ualLate = ual;
    return models.map((model, idx) => {
      const r = ROSTER[idx];
      const stray: THREE.Object3D[] = [];
      model.traverse((o) => { if ((o as THREE.Light).isLight) stray.push(o); });
      for (const o of stray) o.removeFromParent();
      const tex = (n: string, srgb: boolean) => {
        const t = tl.load(NPC + 'Textures/' + n); t.flipY = true; t.anisotropy = 4;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const mk = (part: string) => new THREE.MeshStandardMaterial({ map: tex(`${r.tex}_${part}_color.jpg`, true), normalMap: tex(`${r.tex}_${part}_normal.jpg`, false), roughness: 0.75, metalness: 0 });
      const body = mk('body'), head = mk('head');
      // lashes and the hair cards (long hair is cards): cut out, not blended (no sorting, no halo)
      // (none shipped: no request for a file that isn't there; any card mesh it has stays hidden)
      const cards = r.cards === false ? new THREE.MeshBasicMaterial({ visible: false })
        : new THREE.MeshStandardMaterial({ map: tex(`${r.tex}_opacity_color.png`, true), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
      model.traverse((o) => {
        const m = o as THREE.SkinnedMesh;
        if (!m.isMesh) return;
        m.castShadow = true; m.receiveShadow = true;
        const pick = (mat: THREE.Material) => {
          const s = ((mat?.name || '') + ((mat as THREE.MeshStandardMaterial)?.map?.name || '')).toLowerCase();
          return /opac|lash|hair/.test(s) ? cards : /head/.test(s) ? head : body;
        };
        m.material = Array.isArray(m.material) ? m.material.map(pick) : pick(m.material);
        if (m.isSkinnedMesh) applyBuild(m, r.build);
      });
      // clips: mocap (made in place for walking) + retargeted UAL
      const raw: Record<string, THREE.AnimationClip> = {};
      mocap.forEach((a, i) => {
        const c = a.animations[0].clone();
        c.name = mocapNames[i];
        // Face bones (lids, brows, mouth, jaw, eyes) are animated by fixed POSITIONS measured on the mocap actor's
        // face: on these other faces (the women's are smaller) they pulled the lids wide open into a stare. NPCs keep
        // their own neutral face.
        c.tracks = c.tracks.filter((t) => !t.name.endsWith('.scale') && !t.name.startsWith('MotionExtractionHelper') && !t.name.startsWith('Bip01_Footsteps') && !FACE.test(t.name));
        raw[c.name] = c;
      });
      const { clips, meta } = prepareClips(model, raw, { Walk_Loop: 'loop', Jog_Fwd_Loop: 'loop' }) as { clips: Record<string, THREE.AnimationClip>; meta: Record<string, { speed?: number }> };
      try {
        const extra = retargetClips(ual.scene, ual.animations, model, UAL, 30, {
          root: { Idle_Talking_Loop: 'inplace', Sitting_Idle_Loop: 'inplace', Sitting_Talking_Loop: 'inplace', Hit_Head: 'inplace', Hit_Chest: 'inplace' },
        }) as Record<string, THREE.AnimationClip>;
        for (const [k, c] of Object.entries(extra)) { c.name = k; clips[k] = c; }
      } catch (e) { console.warn('crowd retarget', r.fbx, e); }
      model.position.set(0, 0, 0); model.rotation.set(0, 0, 0);
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const k = r.h / Math.max(0.1, box.max.y - box.min.y);
      model.scale.multiplyScalar(k);
      // the clip's ground speed was measured in the model's own units (Rocketbox: cm) before this scale
      const sp = (meta.Walk_Loop?.speed || 0) * k;
      return { model, clips, female: r.female, walkSpeed: sp > 0.6 && sp < 2.5 ? sp : 1.35 };
    });
  })());
}

/** One person: a clone of template `t` (its own skeleton + mixer), same API as human.ts makeHuman. */
export function makeCrowdPerson(t: CrowdTemplate) {
  const root = cloneSkinned(t.model) as THREE.Group;
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh) return;
    // fixed culling sphere around the rest pose (as human.ts): off-screen people cost nothing
    m.geometry.computeBoundingSphere();
    const s = m.geometry.boundingSphere!.clone(); s.radius *= 1.35;
    m.boundingSphere = s; m.frustumCulled = true;
  });
  const holder = new THREE.Group();
  holder.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const action = (name: string) => { const c = t.clips[name]; return c ? mixer.clipAction(c) : null; };
  return { object: holder, mixer, action, female: t.female, walkSpeed: t.walkSpeed };
}
