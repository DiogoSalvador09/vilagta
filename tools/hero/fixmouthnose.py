"""Hero head colour map: two texture-only fixes (the face SHAPE is untouched).

1. Nose: the nostrils painted in the colour map sit ~20 px (texture) below the real ones (the mesh and the normal
   map agree with each other), so lighting drew one nose and the paint another. The painted nose is slid up onto
   the real one with a smooth falloff (nothing outside the nose moves).
2. Mouth: under the lower lip the paint had a flat, hard-edged lighter patch shaped like a second lower lip (a
   pipeline leftover). It is filled from the skin round it (normalised convolution), feathered.

Usage: uv run --no-project --with numpy --with pillow python tools/hero/fixmouthnose.py IN.jpg OUT.jpg
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32)
H, W = a.shape[:2]

# ---- 1. nose: sample each pixel from DY below it, weighted by a smooth window round the nostrils
NX, NY, DY = 1024, 735, 20.0             # nostril centre (between the two) and how far the paint sits too low
RX, RY = 95.0, 75.0                      # window half sizes (px)
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
u = (xs - NX) / RX; v = (ys - NY) / RY
w = np.clip(1 - (u * u + v * v), 0, 1) ** 2            # 1 at the nose, 0 at the window edge, smooth
box = (slice(int(NY - RY - 2), int(NY + RY + 2)), slice(int(NX - RX - 2), int(NX + RX + 2)))
sy = ys[box] + DY * w[box]; sx = xs[box]
y0 = np.floor(sy).astype(int); fy = (sy - y0)[..., None]
y0 = np.clip(y0, 0, H - 2); x0 = np.clip(np.round(sx).astype(int), 0, W - 1)
a_out = a.copy()
a_out[box] = a[y0, x0] * (1 - fy) + a[y0 + 1, x0] * fy

# ---- 2. mouth: the flat patch under the lower lip
bx0, bx1, by0, by1 = 960, 1090, 868, 918
reg = a_out[by0:by1, bx0:bx1]
lum = reg @ np.array([0.299, 0.587, 0.114], np.float32)
# flat (no texture) and close to the patch's own colour: that's the patch
lp = Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8))
mean = np.asarray(lp.filter(ImageFilter.BoxBlur(2))).astype(np.float32)
sq = np.asarray(Image.fromarray(np.clip(lum * lum / 255, 0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(2))).astype(np.float32) * 255
std = np.sqrt(np.clip(sq - mean * mean, 0, None))
core = lum[18:28, 45:85].mean()                         # middle of the patch
m = ((np.abs(lum - core) < 6) & (std < 2.5)).astype(np.float32)
mask = np.zeros((H, W), np.float32); mask[by0:by1, bx0:bx1] = m
# keep only the patch's blob (drop stray flat skin pixels far from it), grow 3 px, feather
mimg = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3))
feather = np.asarray(mimg).astype(np.float32)[..., None] / 255
hard = (np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0).astype(np.float32)
# fill: blur of the image with the patch left out, divided by the blur of what's left in (float, on a window
# round the patch only)
def gblur(x, sig):
    r = int(sig * 3); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sig) ** 2); k /= k.sum()
    x = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, mode='edge'), k, 'valid'), 0, x)
    return np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, mode='edge'), k, 'valid'), 1, x)
P = 60
wy, wx = slice(by0 - P, by1 + P), slice(bx0 - P, bx1 + P)
keep = (1 - hard)[wy, wx]
den = gblur(keep, 16)
fill = a_out.copy()
for c in range(3):
    fill[wy, wx, c] = gblur(a_out[wy, wx, c] * keep, 16) / np.maximum(den, 1e-4)
a_out = a_out * (1 - feather) + fill * feather
print('patch pixels', int(m.sum()), 'nose window', box)
Image.fromarray(np.clip(a_out, 0, 255).astype(np.uint8)).save(dst, quality=95)
