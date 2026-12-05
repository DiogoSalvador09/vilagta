// Poly Haven PBR textures (CC0, public/assets/tex/ph_<id>/: diff, nor_gl, rough at 1k) as materials, one per id/repeat.
import * as THREE from 'three';

const BASE = import.meta.env.BASE_URL;
const tl = new THREE.TextureLoader();
const cache = new Map<string, THREE.MeshStandardMaterial>();

/** `rep`: texture repeats per unit of the geometry's UVs (box faces from cb.b.setUV are in metres). */
export function phMat(id: string, rep = 1, opts: { color?: string; metalness?: number; rough?: number } = {}): THREE.MeshStandardMaterial {
  const key = `${id}|${rep}|${opts.color ?? ''}|${opts.metalness ?? 0}|${opts.rough ?? ''}`;
  let m = cache.get(key);
  if (m) return m;
  const t = (k: string, srgb: boolean) => {
    const x = tl.load(`${BASE}assets/tex/ph_${id}/${k}.jpg`);
    x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rep, rep); x.anisotropy = 8;
    if (srgb) x.colorSpace = THREE.SRGBColorSpace;
    return x;
  };
  m = new THREE.MeshStandardMaterial({ map: t('diff', true), normalMap: t('nor_gl', false), roughnessMap: t('rough', false), roughness: opts.rough ?? 1, metalness: opts.metalness ?? 0, color: opts.color ?? '#ffffff' });
  cache.set(key, m);
  return m;
}
