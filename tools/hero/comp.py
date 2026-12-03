import numpy as np
from PIL import Image, ImageFilter
src=Image.open('out/hero_head_color_paint.jpg').convert('RGB'); N=src.width
old=np.asarray(src,np.float32)/255
ph=np.asarray(Image.open('bake_photo.png').convert('RGB').resize((N,N)),np.float32)/255
mk=np.asarray(Image.open('bake_mask.png').convert('L').resize((N,N)),np.float32)/255
mk=np.clip((mk-0.05)/0.9,0,1)
yy,xx=np.mgrid[0:N,0:N]
mk[yy>1150]=0                                   # eyeballs, mouth interior and lid tiles keep their own texture                        # mouth interior / lid tiles keep their own texture
# stubble off the old skin round the jaw, chin and neck (the reference is clean-shaven): dark specks -> local skin
sm=np.asarray(src.filter(ImageFilter.GaussianBlur(7)),np.float32)/255
lum=old.mean(2); slum=sm.mean(2)
skin=(slum>0.30)&(yy>560)&(yy<1150)&(xx>250)&(xx<1800)
dark=np.clip((slum-lum)/0.08,0,1)*skin
old2=old*(1-dark[...,None])+np.maximum(old,sm)*dark[...,None]
# photo toned to the existing skin (keeps the photo's shapes and shading, no colour seam)
core=(mk>0.9)&(yy<1150)&(ph.mean(2)>0.45)&(old2.mean(2)>0.45)   # clean skin both sides (no brows, eyes, shadows)
gain=np.median(old2[core],0)/np.maximum(np.median(ph[core],0),1e-3); print('gain',gain.round(3),int(core.sum()))
out=old2*(1-mk[...,None])+np.clip(ph*gain,0,1)*mk[...,None]
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save('out/hero_head_color_proj.jpg',quality=93)
