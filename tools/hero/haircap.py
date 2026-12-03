# Hair cap: one even matte black-brown. The game shades a texel as hair by how dark it is (player.ts hairMask: full
# below luminance 0.10); the old strand paint ran 0.03-0.2, so lighter strands got a grey sheen next to matte black
# ones (patches seen from above). Every hair texel is pulled under 0.09 keeping a faint strand pattern.
import numpy as np
from PIL import Image, ImageFilter
im=Image.open('out/hero_head_color.jpg').convert('RGB'); a=np.asarray(im,np.float32)/255; N=a.shape[0]
lum=a@np.array([0.299,0.587,0.114],np.float32)
yy,xx=np.mgrid[0:N,0:N]
s=N/2048
hair=(lum<0.30)&(yy<1150*s)
hair&=~((xx>560*s)&(xx<1490*s)&(yy>330*s)&(yy<830*s))          # face block (brows, lashes, eyes, nostrils, mouth)
hm=np.asarray(Image.fromarray((hair*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3*s)),np.float32)/255
blur=np.asarray(Image.fromarray((np.clip(lum,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10*s)),np.float32)/255
detail=np.clip(lum/np.maximum(blur,0.02),0.5,1.6)
base=np.array([0.055,0.042,0.034],np.float32)
cap=base*(0.8+0.25*(detail[...,None]-1.0)+0.2)
out=a*(1-hm[...,None])+cap*hm[...,None]
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save('out/hero_head_color.jpg',quality=93)
print('hair texels',int(hair.sum()),'max lum after',float((cap@np.array([0.299,0.587,0.114])).max()))
