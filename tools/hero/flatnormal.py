import numpy as np, json
from PIL import Image, ImageFilter
src=Image.open('Textures/m003_head_normal.tga').convert('RGB') if __import__('os').path.exists('Textures/m003_head_normal.tga') else Image.open('out/hero_head_normal.jpg').convert('RGB')
n=np.asarray(src,np.float32)/255; N=n.shape[0]
m=np.asarray(Image.open('bake_mask.png').convert('L').resize((n.shape[1],N)),np.float32)/255
yy,xx=np.mgrid[0:N,0:n.shape[1]]
m[yy>N*1150/2048]=0
m=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(N/80)),np.float32)/255
flat=np.array([0.5,0.5,1.0],np.float32)
k=np.clip(m*1.4,0,1)[...,None]*0.8
out=n*(1-k)+flat*k
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save('out/hero_head_normal.jpg',quality=92)
print('flattened', float(k.mean()))
