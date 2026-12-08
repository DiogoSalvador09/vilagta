// Tiling PBR detail for the ground, packed into one texture array so the terrain shader stays within
// the sampler budget. Each layer: R = albedo relative to the layer mean (0.5 = mean, linear light),
// G/B = normal xy (OpenGL convention), A = roughness. The mean colour of each layer (linear) is kept
// separately so shaders can rebuild albedo = mean * rel, or tint it with photo/class colour instead.
import * as THREE from 'three';

// (8 Dec 2026, Diogo: the floor from Poly Haven: forestfloor = forrest_sand_01 (sand and pine needles, the Mata),
//  sand = coast_sand_01, drygrass = grass_ground (the dry grass and dead thatch of the verges and pinewood scrub))
export const DETAIL_LAYERS = ['asphalt', 'grass', 'dirt', 'sand', 'forestfloor', 'concrete', 'drygrass'] as const;
export const L_ASPHALT = 0, L_GRASS = 1, L_DIRT = 2, L_SAND = 3, L_FOREST = 4, L_CONCRETE = 5, L_DRYGRASS = 6;

const SIZE = 1024;

export const groundShared = {
  tDetail: { value: null as THREE.DataArrayTexture | null },
  uDetailMean: { value: DETAIL_LAYERS.map(() => new THREE.Vector3(0.2, 0.2, 0.2)) },
};

async function pixels(url: string): Promise<Uint8ClampedArray> {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, { resizeWidth: SIZE, resizeHeight: SIZE, resizeQuality: 'high' });
  const cv = new OffscreenCanvas(SIZE, SIZE);
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  bmp.close();
  return g.getImageData(0, 0, SIZE, SIZE).data;
}

const toLin = (() => { const t = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; t[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); } return t; })();

export async function loadGroundDetail(anisotropy: number): Promise<THREE.DataArrayTexture> {
  if (groundShared.tDetail.value) return groundShared.tDetail.value;
  const n = DETAIL_LAYERS.length, px = SIZE * SIZE;
  const data = new Uint8Array(px * 4 * n);
  await Promise.all(DETAIL_LAYERS.map(async (name, L) => {
    const base = `/assets/tex/${name}/`;
    const [c, nm, r] = await Promise.all([pixels(base + 'color.jpg'), pixels(base + 'normal.jpg'), pixels(base + 'rough.jpg')]);
    let sr = 0, sg = 0, sb = 0;
    const lum = new Float32Array(px);
    for (let i = 0; i < px; i++) {
      const R = toLin[c[i * 4]], G = toLin[c[i * 4 + 1]], B = toLin[c[i * 4 + 2]];
      sr += R; sg += G; sb += B;
      lum[i] = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    }
    const mr = sr / px, mg = sg / px, mb = sb / px;
    const ml = 0.2126 * mr + 0.7152 * mg + 0.0722 * mb;
    groundShared.uDetailMean.value[L].set(mr, mg, mb);
    const o = L * px * 4;
    for (let i = 0; i < px; i++) {
      data[o + i * 4] = Math.min(255, Math.round((lum[i] / ml) * 0.5 * 255));
      data[o + i * 4 + 1] = nm[i * 4];
      data[o + i * 4 + 2] = nm[i * 4 + 1];
      data[o + i * 4 + 3] = r[i * 4];
    }
  }));
  const t = new THREE.DataArrayTexture(data, SIZE, SIZE, n);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = anisotropy;
  t.needsUpdate = true;
  groundShared.tDetail.value = t;
  return t;
}
