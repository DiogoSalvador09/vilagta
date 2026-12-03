# Repaint Rocketbox m003 into the VILA hero: black hair, Mediterranean tan skin, carved cheeks/jaw, heavy brows,
# pale grey-blue eyes, all-black clothes. Writes hero_*.jpg/png next to this script (out/).
import json, os, numpy as np
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__)); T=D+'/Textures/'; O=D+'/out/'; os.makedirs(O,exist_ok=True)
uv=json.load(open(D+'/uvs.json')); N=2048
def px(k): u,v=uv[k]; return u*N,(1-v)*N
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
def blob(cx,cy,rx,ry,ang=0):
    c,s=np.cos(ang),np.sin(ang); dx,dy=xx-cx,yy-cy
    a=(dx*c+dy*s)/rx; b=(-dx*s+dy*c)/ry
    return np.exp(-(a*a+b*b)*2.2)
def rgb2hsv(a):
    import colorsys
    r,g,b=a[...,0],a[...,1],a[...,2]; mx=a.max(-1); mn=a.min(-1); d=mx-mn+1e-6
    return mx, d/(mx+1e-6)
# ---------- head ----------
h=np.asarray(Image.open(T+'m003_head_color.tga').convert('RGB')).astype(np.float32)/255
lum=h@[0.299,0.587,0.114]; mx,sat=rgb2hsv(h)
skinref=np.array([0.80,0.62,0.52])
# hair = darker than skin, in the top/side head area (not the eye/mouth tiles at the bottom)
hairm=np.clip((0.42-lum)/0.12,0,1)*(yy<1400)
hairm=np.maximum(hairm, np.clip((0.5-lum)/0.2,0,1)*(yy<1400)*((xx<620)|(xx>1430)|(yy<330)))
hairm=np.clip(hairm,0,1)[...,None]
g=lum[...,None]
hair_new=np.clip(0.018+(g**1.3)*0.28,0,1)*np.array([1.0,0.97,0.98])   # near-black scalp under the cards, so gaps read as hair
# skin: warm Mediterranean tan (olive-golden, a couple of shades down from the base)
TAN=np.array([1.00,0.93,0.85])
skin=(h*0.9+g*0.1)*TAN
skin=np.clip(skin,0,1)
out=skin*(1-hairm)+hair_new*hairm
# contour: hollow cheeks, jaw shadow, under-cheekbone line, darker under-chin, a hint of eye socket
sh=np.zeros((N,N),np.float32)
for k,sx in (('cheekR',-1),('cheekL',1)):
    cx,cy=px(k); sh+=0.16*blob(cx+sx*10,cy+15,95,150,sx*0.35)
for k,sx in (('jawR',-1),('jawL',1)):
    cx,cy=px(k); sh+=0.14*blob(cx,cy+40,70,170,sx*-0.5)
cx,cy=px('underchin'); sh+=0.22*blob(cx,cy+30,260,90)
for k in ('browR','browL'):
    cx,cy=px(k); sh+=0.18*blob(cx,cy+90,85,45)          # deep-set eyes
sh=np.clip(sh,0,0.45)[...,None]*(1-hairm)
out=out*(1-sh*np.array([0.85,1.0,0.95]))
# cheekbone highlight
hl=np.zeros((N,N),np.float32)
for k,sx in (('cheekR',-1),('cheekL',1)):
    cx,cy=px(k); hl+=0.10*blob(cx-sx*15,cy-110,110,55,sx*0.3)
out=np.clip(out+hl[...,None]*(1-hairm),0,1)
# heavier, darker brows
br=np.zeros((N,N),np.float32)
for k,sx in (('browR',-1),('browL',1)):
    cx,cy=px(k); br+=blob(cx+sx*30,cy,130,26,sx*-0.12)
br=np.clip(br*1.3,0,1)*np.clip((0.75-lum)/0.35,0,1)  # only darken where the brow hair already is
out=out*(1-0.72*br[...,None])
# reference brows (Diogo, 3 Dec): thick, straight, dense. Only the brow hairs themselves (dark texels inside each brow,
# above the lid) are copied a few texels up and down (darkest wins), so the brows get thicker and keep their texture.
bb=np.zeros((N,N),np.float32); src=np.zeros((N,N),bool)
for k,sx in (('browR',-1),('browL',1)):
    cx,cy=px(k); bl=blob(cx+sx*25,cy-2,150,28,0.0); bb+=bl
    src|=(bl>0.25)&(yy<cy+14)
lum2=out.mean(axis=2)
src&=lum2<0.30
hairs=np.where(src[...,None],out,1.0)
thick=np.ones_like(out)
for dy in (-7,-5,-3,-1,0,1,3,5):
    thick=np.minimum(thick,np.roll(hairs,dy,axis=0))
bb=np.clip(bb*1.4,0,1)[...,None]
out=np.minimum(out, out*(1-bb)+thick*bb)
# eyes: pale grey-blue iris with a darker limbal ring (the reference's eyes)
ex,ey=px('eyeR'); r=np.hypot(xx-ex,yy-ey)
irisR=36
im=np.clip((irisR-r)/6,0,1)*(r>9)   # leave the pupil
il=out@[0.299,0.587,0.114]
iris=np.stack([il*0.40+0.34,il*0.42+0.36,il*0.43+0.38],-1); iris=np.clip(iris,0,1)   # pale grey-blue (reference, 3 Dec)
ring=np.clip(1-np.abs(r-irisR+4)/6,0,1)[...,None]*0.7
iris=iris*(1-ring)
out=out*(1-im[...,None])+iris*im[...,None]
Image.fromarray((out*255).astype(np.uint8)).save(O+'hero_head_color.jpg',quality=92)
# ---------- hair cards: 8-column strand atlas (root at top v=1, tips at the bottom) ----------
from PIL import ImageDraw
A=Image.new('RGBA',(2048,2048),(0,0,0,0)); dr=ImageDraw.Draw(A)
hr=np.random.default_rng(3)
for col in range(8):
    x0=col*256
    for k in range(150):
        cx=x0+128+hr.normal(0,46); cx=min(max(cx,x0+10),x0+246)
        tip=2048*hr.uniform(0.70,1.0)                       # strand length (tips ragged)
        amp=hr.uniform(2,9); ph=hr.uniform(0,6.3); fq=hr.uniform(0.004,0.009)
        c=hr.uniform(0.02,0.085); w=int(hr.integers(2,5))
        pts=[(cx+amp*np.sin(ph+y*fq)+ (y/2048)*hr.uniform(-12,12), y) for y in np.linspace(0,tip,40)]
        a=int(255*hr.uniform(0.75,1.0))
        rgb=tuple(int(255*v) for v in (c,c*0.97,c*1.02))
        dr.line(pts,fill=rgb+(a,),width=w)
o=np.asarray(A).astype(np.float32)/255
# fill: dark under-colour wherever strands are dense, so cards never look see-through grey
from PIL import ImageFilter
al=np.asarray(A.split()[3].filter(ImageFilter.GaussianBlur(3))).astype(np.float32)/255
rgb=o[...,:3]; rgb=np.where(o[...,3:]>0.05,rgb,0.025)
o=np.dstack([rgb,np.clip(np.maximum(o[...,3],al*1.1),0,1)])
o=np.flipud(o)   # Blender UV v=1 is the top row: roots at v=1
Image.fromarray((o*255).astype(np.uint8)).save(O+'hero_opacity_color.png')
# ---------- body ----------
b=np.asarray(Image.open(T+'m003_body_color.tga').convert('RGB')).astype(np.float32)/255
bl=b@[0.299,0.587,0.114]; bmx,bs=rgb2hsv(b)
hands=(yy>1650)&((xx<560)|(xx>1490))
skinlike=hands & (b[...,0]-b[...,1]>0.07) & (bl>0.35)
gl=bl[...,None]
# everything not hand-skin goes black: knit top (keeps its ribs), trousers, shoes
dark=np.clip(0.010+gl*0.085,0,1)*np.array([1,1,1.05])
bo=np.where(skinlike[...,None], np.clip(b*0.9+gl*0.1,0,1)*TAN, dark)
Image.fromarray((np.clip(bo,0,1)*255).astype(np.uint8)).save(O+'hero_body_color.jpg',quality=92)
for n in ('head','body'):
    Image.open(T+f'm003_{n}_normal.tga').convert('RGB').save(O+f'hero_{n}_normal.jpg',quality=92)
for n in ('head','body'):
    Image.open(O+f'hero_{n}_color.jpg').resize((768,768)).save(D+f'/prev_hero_{n}.png')
print('ok')
