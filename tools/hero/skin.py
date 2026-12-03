# Smoother, cleaner skin + dark blue eyes (Diogo, 3 Dec: "looks like somebody smeared dirt on his face").
# Texture-only: the shape stays. Works on the finished head texture (after haircap.py).
#  - low-frequency blotches (photo/old-skin patchwork, brown smudges on the cheeks and jaw) evened toward one skin tone
#  - fine dirt and leftover stubble specks smoothed out
#  - brows, eyes, nostrils, lips and ears protected so the features stay crisp
#  - the face/neck part of the normal map flattened (it still carried the stock face's skin bumps)
#  - iris repainted dark blue with a darker limbal ring
import json, sys, numpy as np
from PIL import Image, ImageFilter
col_in, nrm_in, col_out, nrm_out = sys.argv[1:5]
im=Image.open(col_in).convert('RGB'); a=np.asarray(im,np.float32)/255; N=a.shape[0]; s=N/2048
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
def blur(arr,r):
    if arr.ndim==2: return np.asarray(Image.fromarray((np.clip(arr,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r*s)),np.float32)/255
    return np.asarray(Image.fromarray((np.clip(arr,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r*s)),np.float32)/255
def box(x0,y0,x1,y1,f=12):
    m=((xx>x0*s)&(xx<x1*s)&(yy>y0*s)&(yy<y1*s)).astype(np.float32)
    return blur(m,f)
lum=a@np.array([0.299,0.587,0.114],np.float32)
# 0) fill stubble clumps / dark specks on the lower face and neck with the skin round them (normalized blur)
zone=(xx>600*s)&(xx<1450*s)&(yy>880*s)&(yy<1350*s)
dark=((lum<blur(lum,25)-0.05)&zone).astype(np.float32)
dark=(blur(dark,4)>0.15).astype(np.float32)
keep=1-dark
num=blur(a*keep[...,None],25); den=blur(keep,25)[...,None]
fill=num/np.maximum(den,1e-3)
a=a*(1-dark[...,None])+fill*dark[...,None]
im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
lum=a@np.array([0.299,0.587,0.114],np.float32)
# skin: the face/neck block, bright enough to be skin (not hair), not the bottom tiles (eyeballs, mouth inside)
tiles=(xx<760*s)&(yy>1170*s)                            # eyeballs / mouth-inside tiles
skin=((lum>0.28)&(xx>380*s)&(xx<1670*s)&~tiles).astype(np.float32)
skin=(blur(skin,10)>0.55).astype(np.float32)            # close small holes: stubble specks count as skin to clean
skin=blur(skin,4)
neck=1-np.clip((yy-1050*s)/(330*s),0,1)                 # fade out down the neck so it meets the body skin
prot=np.maximum.reduce([box(770,470,1280,640),      # brows + eyes
                        box(950,700,1100,770,8),    # nostrils
                        box(875,800,1175,900,10),   # lips
                        box(380,560,600,880),       # ear L
                        box(1450,560,1670,880)])    # ear R
w=np.clip(skin*(1-prot),0,1)[...,None]
wt=(w[...,0]*neck)[...,None]          # tone evening weight (detail cleanup uses w)
# 1) tone: replace the low-frequency patchwork with a gentle version of itself pulled toward one skin colour
low=blur(a,22)
ref=np.median(a[(skin>0.9)&(prot<0.05)&(yy>650*s)&(yy<1000*s)],0)
low2=low*0.6+ref*0.4
# 2) detail: keep only a little of the fine texture (pores read as dirt at game distance); median kills specks
med=np.asarray(im.filter(ImageFilter.MedianFilter(5)),np.float32)/255
# dark specks / stubble clumps bigger than the median: anything clearly darker than the skin round it is replaced
mlum=med@np.array([0.299,0.587,0.114],np.float32); around=blur(mlum,18)
spot=blur(np.clip((around-mlum-0.035)/0.05,0,1),3)[...,None]*(w>0.5)
med=med*(1-spot)+blur(med,18)*spot
fine=blur(med,1.5)-blur(med,6)
smooth_tone=np.clip(low2+fine*0.35,0,1)          # evened tone + light detail
smooth_keep=np.clip(low+fine*0.35,0,1)           # own tone, light detail (neck)
smooth=smooth_tone*(wt/np.maximum(w,1e-4))+smooth_keep*(1-wt/np.maximum(w,1e-4))
out=a*(1-w)+smooth*w
# 3) iris: dark blue (his earlier pick), darker limbal ring, pupil kept
uv=json.load(open('uvs.json'))
for k in ('eyeR','eyeL'):
    if k not in uv: continue
    ex,ey=uv[k][0]*N,(1-uv[k][1])*N
    r=np.hypot(xx-ex,yy-ey); irisR=36*s
    m=np.clip((irisR-r)/(6*s),0,1)*(r>9*s)
    il=out@np.array([0.299,0.587,0.114],np.float32)
    iris=np.stack([il*0.18+0.05,il*0.22+0.09,il*0.30+0.18],-1)
    ring=np.clip(1-np.abs(r-irisR+4*s)/(6*s),0,1)[...,None]*0.7
    iris=iris*(1-ring)
    out=out*(1-m[...,None])+iris*m[...,None]
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(col_out,quality=93)
# 4) normal map: flatten the skin area (keep the protected features and ears)
n=np.asarray(Image.open(nrm_in).convert('RGB').resize((N,N)),np.float32)/255
k=(w*0.85)
n2=n*(1-k)+np.array([0.5,0.5,1.0],np.float32)*k
Image.fromarray((np.clip(n2,0,1)*255).astype(np.uint8)).save(nrm_out,quality=92)
print('skin ref colour',(ref*255).round().tolist(),'skin texels',int((w[...,0]>0.5).sum()))
