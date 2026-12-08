"""Hero head colour map: lips that match the model (texture only, the face SHAPE is untouched).

Diogo (8 Dec 2026): "it looks like he has two mouths overlapping each other, the two lips". The head's normal map and
mesh are Rocketbox's (m003): full lips, mouth corners at x ~926 / ~1119, seam at y ~831. The painted lips (from the
face-photo pipeline) were thin and wide: a dark slit from x ~887 to ~1165, so the lighting drew one mouth (the normal
map's) and the paint another, wider one round it.

The lips are taken from Rocketbox's own m003 colour map (painted for that normal map, so they sit exactly on it),
shifted to the hero's skin tone (per channel, from the skin ring round the mouth in both maps) and blended in with a
soft elliptical mask that also covers the old slit's ends (they get the matched skin round the stock lips).

Usage: uv run --no-project --with numpy --with pillow python tools/hero/fixlips.py HERO_IN.jpg M003_HEAD_COLOR.tga OUT.jpg
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, stock, dst = sys.argv[1:4]
h = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
m = np.asarray(Image.open(stock).convert('RGB')).astype(np.float32)
H, W = h.shape[:2]
CX, CY = 1022.0, 832.0          # the mouth (stock lips' centre)
AX, AY_UP, AY_DN = 192.0, 44.0, 46.0   # the mask's half sizes: wide enough for the old slit's ends (x 887..1165)
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
ay = np.where(ys < CY, AY_UP, AY_DN)
r = np.sqrt(((xs - CX) / AX) ** 2 + ((ys - CY) / ay) ** 2)
mask = np.clip((1.0 - r) / 0.22, 0, 1); mask = mask * mask * (3 - 2 * mask)   # soft edge over the outer 22%
# the skin ring just outside the mask, in both maps: the colour shift (per channel ratio)
ring = (r > 1.05) & (r < 1.45)
k = h[ring].mean(0) / np.maximum(m[ring].mean(0), 1)
# stock has stubble / pores round the lips; the hero's skin is smooth: soften the stock outside the lips themselves
rl = np.sqrt(((xs - CX) / 112) ** 2 + ((ys - CY) / np.where(ys < CY, 38.0, 35.0)) ** 2)
lw = np.clip((1 - rl) / 0.3, 0, 1); lw = (lw * lw * (3 - 2 * lw))[..., None]   # the lips sharp, easing into soft skin
soft = np.asarray(Image.fromarray(np.clip(m, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(7))).astype(np.float32)
ms = m * lw + soft * (1 - lw)
rep = np.clip(ms * k, 0, 255)
out = h * (1 - mask[..., None]) + rep * mask[..., None]
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(dst, quality=95)
print('lips from stock, colour x', np.round(k, 3))
