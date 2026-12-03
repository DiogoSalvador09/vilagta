# VILA hero: Rocketbox Male_Adult_02 (MIT) reshaped toward the references, retextured, rendered, exported.
import bpy, mathutils, math, os, sys
from mathutils import Vector as V
D=os.environ.get("HERO_DIR", r"C:/Users/diogo/AppData/Local/Temp/claude/53293023dc29ecdf/0ccf2bbf-3b9b-4156-a03d-822d5e4d1d1b/scratchpad/m02/")
O=D+"out/"; args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
TAG=args[0] if args else 'v'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=D+"Male_Adult_02.fbx")
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
me=[o for o in bpy.data.objects if o.type=='MESH'][0]
mw=me.matrix_world; mwi=mw.inverted()
P0=[v.co.copy() for v in me.data.vertices]   # import positions: whatever moves later gets new normals
def g(p,c,r):
    d=(p-V(c)).length/r; return math.exp(-d*d*2.0)
def ge(p,c,r):  # ellipsoid radius (rx,ry,rz)
    d=V(((p.x-c[0])/r[0],(p.y-c[1])/r[1],(p.z-c[2])/r[2])).length; return math.exp(-d*d*2.0)
for v in me.data.vertices:
    p=mw@v.co
    if p.z<1.50: continue
    d=V((0,0,0))
    sx=1 if p.x>=0 else -1; ax=abs(p.x)
    front=p.y<-0.03
    if front:
        q=V((ax,p.y,p.z))
        # hollow cheeks (under the cheekbone, in front of the masseter)
        w=ge(q,(0.050,-0.100,1.628),(0.024,0.03,0.022)); d+=V((-sx*0.0075,0.005,0))*w
        # less jowl / soft lower-face mass
        w=ge(q,(0.046,-0.085,1.595),(0.022,0.03,0.018)); d+=V((-sx*0.0055,0.002,0.0))*w
        # cheekbones a touch higher/wider
        w=ge(q,(0.056,-0.092,1.668),(0.016,0.02,0.012)); d+=V((sx*0.0025,-0.0015,0.0015))*w
        # brow ridge forward and down (brooding, deep-set eyes)
        w=ge(q,(0.030,-0.118,1.703),(0.026,0.015,0.008)); d+=V((0,-0.0025,-0.0018))*w
        # longer, squarer chin
        w=ge(q,(0.0,-0.125,1.572),(0.028,0.03,0.018)); d+=V((0,-0.002,-0.006))*w
    # tighten under the chin (no double chin)
    w=ge(V((ax,p.y,p.z)),(0.0,-0.085,1.562),(0.045,0.035,0.018)); d+=V((0,0.009,0.004))*w
    # narrow the whole lower face slightly
    if p.y<0.0 and 1.60<p.z<1.68:
        t=math.sin(math.pi*(p.z-1.60)/0.08); d+=V((-p.x*0.035*t,0,0))
    if front:
        q=V((ax,p.y,p.z))
        w=ge(q,(0.060,-0.045,1.585),(0.018,0.03,0.02)); d+=V((sx*0.0012,0,-0.0015))*w        # jaw angle: defined, not flared
        w=ge(q,(0.016,-0.12,1.575),(0.012,0.02,0.015)); d+=V((sx*0.002,0,0))*w              # broader chin
        w=ge(q,(0.056,-0.092,1.672),(0.016,0.02,0.012)); d+=V((sx*0.0015,-0.001,0.0015))*w  # cheekbones higher
        w=ge(q,(0.0,-0.135,1.603),(0.022,0.012,0.006)); d+=V((0,-0.0016,-0.0008))*w         # fuller bottom lip
        w=ge(q,(0.0,-0.136,1.618),(0.02,0.012,0.005)); d+=V((0,-0.001,0))*w                # upper lip
        w=ge(q,(0.030,-0.118,1.703),(0.026,0.015,0.008)); d+=V((0,-0.001,-0.0008))*w        # heavier brow
        w=ge(q,(0.033,-0.112,1.692),(0.016,0.012,0.004)); d+=V((0,0.0004,-0.0016))*w        # upper lid lower: almond, hooded
        w=ge(q,(0.034,-0.111,1.678),(0.014,0.012,0.003)); d+=V((0,0,0.0007))*w              # lower lid up
        w=ge(q,(0.035,-0.115,1.700),(0.024,0.014,0.004)); d+=V((0,0,-0.0018))*w             # brows lower, straighter
        w=ge(q,(0.017,-0.128,1.645),(0.007,0.012,0.007)); d+=V((-0.0030,0.0004,0))*w        # slimmer nostril wings
        w=ge(q,(0.011,-0.135,1.668),(0.006,0.012,0.022)); d+=V((-0.0012,0,0))*w            # narrower, straighter bridge
        w=ge(q,(0.008,-0.142,1.652),(0.006,0.008,0.006)); d+=V((-0.0010,0,0))*w            # finer tip
        w=ge(q,(0.047,-0.103,1.687),(0.007,0.012,0.006)); d+=V((0,0,0.0013))*w             # positive canthal tilt: outer corner up
        w=ge(q,(0.019,-0.113,1.685),(0.005,0.010,0.005)); d+=V((0,0,-0.0004))*w            # inner corner a touch down
        if p.x>0:
            w=ge(p,(0.028,-0.12,1.611),(0.009,0.012,0.008)); d+=V((0.0008,0,0.0018))*w      # half smirk
    if d.length>0: v.co=mwi@(p+d)


# ---------- face fit to the reference (Diogo, 3 Dec): measured, not guessed ----------
# Landmarks marked on his reference portrait and on an orthographic front render of the model, both in units of the
# pupil distance (IPD = 63.8 mm here). Nose length, cheek and jaw widths already matched; these did not:
#   pupil->chin 1.85 IPD on the model vs 1.70 in the ref (chin 9.5 mm too low), mouth 1.08 vs 0.99 and 0.83 vs 0.91 IPD
#   wide, brow underside 0.22 vs 0.10 IPD above the pupils, eye opening 0.125 vs 0.09 IPD tall, chin flatter/broader.
def lerp_tab(z,tab):
    if z<=tab[0][0]: return tab[0][1]
    for (z0,a),(z1,b) in zip(tab,tab[1:]):
        if z<=z1: return a+(b-a)*(z-z0)/(z1-z0)
    return tab[-1][1]
def sstep(a,b,x):
    t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
EYE={1:V((0.0319,-0.094,1.686)),-1:V((-0.0319,-0.094,1.686))}
# eyeballs: islands near the eye centres that stay inside the eyeball radius; they never move
import bmesh as _bm
_b=_bm.new(); _b.from_mesh(me.data); _b.verts.ensure_lookup_table()
eyeball=set()
seen=set()
for v0 in _b.verts:
    p0=mw@v0.co
    if v0.index in seen or min((p0-c).length for c in EYE.values())>0.022: continue
    comp=[];st=[v0];seen.add(v0.index)
    while st:
        v=st.pop();comp.append(v.index)
        for e in v.link_edges:
            o=e.other_vert(v)
            if o.index not in seen: seen.add(o.index); st.append(o)
    dd=[min(((mw@me.data.vertices[i].co)-c).length for c in EYE.values()) for i in comp]
    if len(comp)<500 and max(dd)-min(dd)<0.003: eyeball.update(comp)   # a spherical cap round the eye pivot
_b.free()
print("FACEFIT eyeball verts",len(eyeball))
opac=[i for i,m in enumerate(me.data.materials) if 'opac' in m.name][0]
hairv=set(i for pl in me.data.polygons if pl.material_index==opac for i in pl.vertices if (mw@me.data.vertices[i].co).z>1.715)
ZN=1.641; ZC=1.568; ZC_T=1.5775; S=(ZN-ZC_T)/(ZN-ZC)
moved=0
for v in me.data.vertices:
    if v.index in eyeball or v.index in hairv: continue
    p=mw@v.co
    if p.z<1.50 or p.z>1.75: continue
    ax=abs(p.x); sx=1 if p.x>=0 else -1
    d=V((0,0,0))
    # 1) lower face shorter: nose base fixed, everything below it compressed so the chin rises 9.5 mm;
    #    the under-chin follows up and fades into the neck; full on the face, fading toward the ears/back.
    fr=sstep(0.01,-0.05,p.y)
    if p.z<ZN:
        if p.z>=ZC: dz=-(1-S)*(ZN-p.z)
        else: dz=-(1-S)*(ZN-ZC)*sstep(1.535,ZC,p.z)
        d.z-=dz*fr
    # 2) mouth up another 3.5 mm and 2.5 mm wider each side (corners), lips only
    wm=ge(V((ax,p.y,p.z)),(0.0,-0.125,1.616),(0.075,0.04,0.012))*sstep(-0.07,-0.10,p.y)   # wide: corners lift as much as the middle
    d.z+=0.0035*wm
    d.z+=0.0010*ge(V((ax,p.y,p.z)),(0.028,-0.115,1.616),(0.010,0.03,0.008))               # corners a hair up: flat, not a frown
    wc=ge(V((ax,p.y,p.z)),(0.026,-0.118,1.616),(0.014,0.03,0.010))*sstep(-0.07,-0.10,p.y)
    d.x+=sx*0.0025*wc
    # 3) chin broader and flatter at the bottom
    wch=ge(V((ax,p.y,p.z)),(0.0,-0.115,1.572),(0.035,0.04,0.014))
    d.x+=p.x*0.18*wch
    # 4) brows down onto the eyes (underside 0.22 -> 0.10 IPD above the pupils), upper lid lower, lower lid up
    if p.y<-0.06 and ax<0.075:
        fx=1-sstep(0.055,0.075,ax); fy=sstep(-0.06,-0.09,p.y)
        fin=0.35+0.65*sstep(0.010,0.030,ax)   # inner brows less: straight brows, not knitted into a frown
        dz=lerp_tab(p.z,[(1.6800,0),(1.6916,-0.0016),(1.7000,-0.0077*fin),(1.7120,-0.0077*fin),(1.7400,0)])
        dz+=lerp_tab(p.z,[(1.6680,0),(1.6764,0.0006),(1.6830,0)])
        d.z+=dz*fx*fy
    if d.length>0: v.co=mwi@(p+d); moved+=1
print("FACEFIT moved",moved)


# ---------- landmark warp to the reference (Diogo, 3 Dec, pass 2) ----------
# Points marked on the reference photo and on an ortho front render of the model (0.2 mm/px), the photo scaled by the
# VISIBLE pupil distance (339 px on the render). Each point is ray-cast onto the face to get its 3D spot, then a
# Gaussian RBF moves every face vertex so each point lands exactly on its photo position; anchors at the forehead,
# temples, ears and neck stay put. Symmetric (the photo's small head tilt is not copied).
# (model X from the midline, Y below the pupils) -> (photo X, Y) in render px
LM=[('eye_out',(241,-6),(272,8)),('eye_in',(97.5,0),(97,8)),('lid_up',(169.5,-18.5),(169.5,-9)),('lid_lo',(169.5,18),(169.5,21)),
    ('brow_bot',(169.5,-32),(169.5,-25)),('brow_top',(169.5,-65),(169.5,-57)),('brow_in',(92.5,-48.5),(86,-32)),('brow_out',(288,-38.5),(289,-20)),
    ('alar',(82.5,201.5),(89,232)),('subnasale',(0,226.5),(0,258)),('lip_top',(0,291.5),(0,321)),('lip_line',(0,314),(0,358)),('lip_line_u',(0,311),(0,355)),('lip_line_l',(0,317),(0,361)),
    ('corner',(145,313.5),(155,348)),('lip_bot',(0,366.5),(0,427)),('chin',(0,557),(0,590)),('chin_side',(70,544),(116,570)),
    ('jaw794',(326,393),(312,393)),('face696',(336,295),(330,295)),('jaw868',(318,467),(278,467)),
    ('lip_top2',(75,294),(75,325)),('lip_line2',(75,314),(75,356)),('lip_line2u',(75,311),(75,353)),('lip_line2l',(75,317),(75,359)),('lip_bot2',(75,364),(75,421)),('chin_mid',(40,554),(45,588)),
    ('brow_mid2',(230,-31),(230,-24)),('chin_mid2',(85,544),(85,580)),('chin_flat',(25,556),(25,590))]
import numpy as _np
from mathutils.bvhtree import BVHTree as _BVH
_bm2=_bm.new(); _bm2.from_mesh(me.data); _bm2.transform(mw); _bm2.verts.ensure_lookup_table()
_skip=set(eyeball)|set(i for pl in me.data.polygons if pl.material_index==opac for i in pl.vertices)
_bm.ops.delete(_bm2,geom=[f for f in _bm2.faces if any(v.index in _skip for v in f.verts)],context='FACES')
_tree=_BVH.FromBMesh(_bm2)
def px2w(X,Y): return 0.0001+X*0.0002, 1.6848-Y*0.0002
C=[];Dv=[]
for name,(mx,my),(tx,ty) in LM:
    for sg in ((1,-1) if mx>0 else (1,)):
        x,z=px2w(mx,my); hit=None; xx=x
        for k in range(12):
            h=_tree.ray_cast(V((sg*xx,-0.5,z)),V((0,1,0)))
            if h[0] is not None: hit=h[0]; break
            xx-=0.0004
        if hit is None: print("LM miss",name); continue
        C.append((hit.x,hit.y,hit.z)); Dv.append((sg*(tx-mx)*0.0002,0.0,-(ty-my)*0.0002))
ANCH=[(0,-0.112,1.745),(0.035,-0.105,1.745),(-0.035,-0.105,1.745),(0.066,-0.075,1.715),(-0.066,-0.075,1.715),
      (0.078,0.005,1.665),(-0.078,0.005,1.665),(0.075,0.010,1.625),(-0.075,0.010,1.625),(0.0319,-0.094,1.686),(-0.0319,-0.094,1.686),
      (0,-0.055,1.50),(0.045,-0.030,1.50),(-0.045,-0.030,1.50),(0,0.06,1.65),(0.06,0.04,1.58),(-0.06,0.04,1.58)]
for a in ANCH: C.append(a); Dv.append((0,0,0))
C=_np.array(C);Dv=_np.array(Dv);SIG=0.013
K=_np.exp(-(((C[:,None,:]-C[None,:,:])**2).sum(-1))/SIG**2)
Wt=_np.linalg.solve(K+1e-4*_np.eye(len(C)),Dv)
print("RBF points",len(C),"max move mm",round(float(_np.abs(Dv).max())*1000,1))
nmv=0
for v in me.data.vertices:
    if v.index in eyeball or v.index in hairv: continue
    p=mw@v.co
    if p.z<1.47 or p.z>1.78: continue
    P=_np.array((p.x,p.y,p.z)); ph=_np.exp(-((C-P)**2).sum(-1)/SIG**2); d=ph@Wt
    if abs(d).max()<1e-5: continue
    q=p+V((float(d[0]),float(d[1]),float(d[2])))
    for c in EYE.values():   # lids never sink into the eyeball
        r=(q-c).length
        if r<0.0186 and q.y<c.y: q=c+(q-c).normalized()*0.0186
    v.co=mwi@q; nmv+=1
print("RBF moved",nmv)
_bm2.free()


# ---------- profile to the side reference (Diogo, 3 Dec) ----------
# Measured from the side photo relative to the base of the nose (pupil->chin scale): nose tip +6.5 mm forward,
# higher bridge, lips ~3 mm forward, chin 7-8 mm forward (strong chin). Depth-only moves on the midline, RBF-spread.
_bm3=_bm.new(); _bm3.from_mesh(me.data); _bm3.transform(mw)
_bm.ops.delete(_bm3,geom=[f for f in _bm3.faces if any(v.index in _skip for v in f.verts)],context='FACES')
_tree3=_BVH.FromBMesh(_bm3)
SIDE=[(0,1.705,-0.003),(0,1.690,-0.005),(0,1.670,-0.006),(0,1.655,-0.0065),(0,1.645,-0.0065),(0.008,1.645,-0.005),(-0.008,1.645,-0.005),
      (0.018,1.640,-0.002),(-0.018,1.640,-0.002),(0,1.623,-0.005),(0,1.615,-0.005),(0.012,1.617,-0.004),(-0.012,1.617,-0.004),(0,1.603,-0.0025),(0,1.5895,-0.002),
      (0,1.576,-0.007),(0.015,1.576,-0.006),(-0.015,1.576,-0.006),(0,1.567,-0.008),(0.015,1.568,-0.007),(-0.015,1.568,-0.007),(0.025,1.571,-0.005),(-0.025,1.571,-0.005)]
SANC=[(0.045,1.62),(-0.045,1.62),(0.038,1.66),(-0.038,1.66),(0,1.745),(0.03,1.74),(-0.03,1.74),(0.058,1.59),(-0.058,1.59),(0.062,1.64),(-0.062,1.64)]
C2=[];D2=[]
for x,z,dy in SIDE+[(a,b,0.0) for a,b in SANC]:
    h=_tree3.ray_cast(V((x,-0.5,z)),V((0,1,0)))
    if h[0] is None: print("SIDE miss",x,z); continue
    C2.append(tuple(h[0])); D2.append((0,dy,0))
for a in [(0.0319,-0.094,1.686),(-0.0319,-0.094,1.686),(0,-0.05,1.52),(0.05,-0.02,1.55),(-0.05,-0.02,1.55),(0.075,0.0,1.62),(-0.075,0.0,1.62)]:
    C2.append(a); D2.append((0,0,0))
C2=_np.array(C2);D2=_np.array(D2)
K2=_np.exp(-(((C2[:,None,:]-C2[None,:,:])**2).sum(-1))/SIG**2)
W2=_np.linalg.solve(K2+1e-4*_np.eye(len(C2)),D2)
n2=0
for v in me.data.vertices:
    if v.index in eyeball or v.index in hairv: continue
    p=mw@v.co
    if p.z<1.47 or p.z>1.78: continue
    P=_np.array((p.x,p.y,p.z)); d=_np.exp(-((C2-P)**2).sum(-1)/SIG**2)@W2
    if abs(d).max()<1e-5: continue
    v.co=mwi@(p+V((float(d[0]),float(d[1]),float(d[2])))); n2+=1
print("SIDE moved",n2)
_bm3.free()


# chin bottom flat like the reference (the V came from the underside of the chin): lower it either side of the middle
nf=0
for v in me.data.vertices:
    if v.index in eyeball or v.index in hairv: continue
    p=mw@v.co
    if not (p.z<1.59 and p.z>1.54 and p.y<-0.045 and abs(p.x)<0.06): continue
    ax=abs(p.x)
    w=math.exp(-((ax-0.026)/0.018)**2)*sstep(1.59,1.572,p.z)*sstep(-0.045,-0.08,p.y)
    if w>1e-3: v.co=mwi@(p+V((0,0,-0.008*w))); nf+=1
print("CHINFLAT",nf)


# ---------- bone structure from the side reference (Diogo, 3 Dec: "focus on the bone structure") ----------
# His side photo: a long, sharp jaw line rising to a high, defined angle under the ear, a tight clean angle under the
# jaw (no soft sag into the neck), a strong forward chin, a fuller brow ridge over deep-set eyes. RBF on 3D points:
# under-jaw points lifted and pulled back, jaw angle out and up, chin and brow ridge forward; neck, ears, cheeks still.
_bm4=_bm.new(); _bm4.from_mesh(me.data); _bm4.transform(mw)
_bm.ops.delete(_bm4,geom=[f for f in _bm4.faces if any(v.index in _skip for v in f.verts)],context='FACES')
_t4=_BVH.FromBMesh(_bm4)
C4=[];D4=[]
def put(org,dirn,dv):
    h=_t4.ray_cast(V(org),V(dirn))
    if h[0] is None: print("JAW miss",org); return
    C4.append(tuple(h[0])); D4.append(dv)
def zT(y): return 1.568+(y+0.107)*0.465          # his jaw border: chin bottom (y -0.107, 1.568) rising to the angle (-0.021, 1.608)
for sx in (1,-1):
    for x,y in ((0.052,-0.050),(0.056,-0.035),(0.058,-0.020),(0.060,-0.008)):   # back half only: the chin keeps its broad bottom
        h=_t4.ray_cast(V((sx*x,y,1.545)),V((0,0,1)),0.10)
        if h[0] is None: print("JAW miss",x,y); continue
        dz=0.6*max(0.0,zT(y)-h[0].z); C4.append(tuple(h[0])); D4.append((sx*0.002,0.0015,dz))   # 60%: a defined angle, not a ledge   # lift the jaw border to his line, angle a touch out
    for x,y,z in ((0.036,-0.040,1.515),(0.040,-0.020,1.525),(0.042,0.000,1.535),(0.030,-0.060,1.510)):
        h=_t4.ray_cast(V((sx*0.2,y,z)),V((-sx,0,0)))
        if h[0] is not None: C4.append(tuple(h[0])); D4.append((0,0,0))                     # neck under the angle stays: the step is the angle
    put((sx*0.2,0.0,1.64),(-sx,0,0),(0,0,0))                         # cheek/ear front stays
    put((sx*0.03,-0.5,1.705),(0,1,0),(0,-0.005,0))                   # brow ridge over the eyes (deep-set look)
    put((sx*0.045,-0.5,1.702),(0,1,0),(0,-0.004,0))
put((0,-0.5,1.597),(0,1,0),(0,0.005,0))                                                      # deep groove under the lower lip
put((0,-0.5,1.608),(0,1,0),(0,0,0)); put((0,-0.5,1.618),(0,1,0),(0,0,0))                     # both lips held: mouth stays closed
put((0.015,-0.5,1.609),(0,1,0),(0,0,0)); put((-0.015,-0.5,1.609),(0,1,0),(0,0,0))
put((0,-0.5,1.583),(0,1,0),(0,0.003,0))                                                      # chin front back a little (it was pushed too far)
put((0,-0.5,1.707),(0,1,0),(0,-0.004,0))                                                     # glabella
put((0,-0.5,1.672),(0,1,0),(0,-0.0025,0)); put((0,-0.5,1.660),(0,1,0),(0,-0.002,0))          # straight, higher bridge
put((0,-0.5,1.649),(0,1,0),(0,0.003,0)); put((0.007,-0.5,1.646),(0,1,0),(0,0.002,0)); put((-0.007,-0.5,1.646),(0,1,0),(0,0.002,0))   # finer tip, a little less projection
for a in [(0.0319,-0.094,1.686),(-0.0319,-0.094,1.686),(0,-0.04,1.50),(0.04,-0.02,1.50),(-0.04,-0.02,1.50),(0,-0.065,1.515),
          (0.075,0.0,1.62),(-0.075,0.0,1.62),(0.06,0.03,1.56),(-0.06,0.03,1.56),(0,-0.135,1.62)]:
    C4.append(a); D4.append((0,0,0))
C4=_np.array(C4);D4=_np.array(D4);SJ=0.016
K4=_np.exp(-(((C4[:,None,:]-C4[None,:,:])**2).sum(-1))/SJ**2)
W4=_np.linalg.solve(K4+1e-4*_np.eye(len(C4)),D4)
n4=0
for v in me.data.vertices:
    if v.index in eyeball or v.index in hairv: continue
    p=mw@v.co
    if p.z<1.46 or p.z>1.78: continue
    d=_np.exp(-((C4-_np.array((p.x,p.y,p.z)))**2).sum(-1)/SJ**2)@W4
    if abs(d).max()<1e-5: continue
    v.co=mwi@(p+V((float(d[0]),float(d[1]),float(d[2])))); n4+=1
print("JAW moved",n4); _bm4.free()

# ---------- smooth the whole reshaping as one field (no creases) ----------
# The face went through several warps; their sum had local kinks that showed as creases on the nose sides, eye
# corners and under the chin. The displacement (not the shape) is relaxed over the mesh, seams welded by position,
# eyeballs held; the fitted landmarks barely move because their neighbours moved the same way.
_md=me.data; _key=lambda co:(round(co.x,5),round(co.y,5),round(co.z,5))
_kid={}; _vk=[]
for v in _md.vertices:
    k=_key(P0[v.index]) if v.index<len(P0) else None
    _vk.append(_kid.setdefault(k,len(_kid)) if k is not None else -1)
_nb=[set() for _ in range(len(_kid))]
for e in _md.edges:
    a,b=_vk[e.vertices[0]],_vk[e.vertices[1]]
    if a>=0 and b>=0 and a!=b: _nb[a].add(b); _nb[b].add(a)
_D=[V((0,0,0)) for _ in range(len(_kid))]; _cnt=[0]*len(_kid)
for v in _md.vertices:
    k=_vk[v.index]
    if k>=0: _D[k]+= (v.co-P0[v.index]); _cnt[k]+=1
_D=[d/max(c,1) for d,c in zip(_D,_cnt)]
_hold=set(_vk[i] for i in eyeball)
_act=set(k for k,d in enumerate(_D) if d.length>1e-6)
_zone=set()
for k in _act: _zone.add(k); _zone.update(_nb[k])
for it,lam in enumerate((0.5,-0.53,0.5,-0.53,0.5,-0.53)):   # Taubin: removes kinks without shrinking the fit
    nd=list(_D)
    for k in _zone:
        if k in _hold or not _nb[k]: continue
        avg=sum((_D[j] for j in _nb[k]),V((0,0,0)))/len(_nb[k])
        nd[k]=_D[k]+(avg-_D[k])*lam
    _D=nd
for v in _md.vertices:
    k=_vk[v.index]
    if k>=0 and k in _zone and v.index not in hairv: v.co=P0[v.index]+_D[k]
print("SMOOTHED",len(_zone))

# ---------- aesthetic frame: V-taper, chest, delts, traps, arms, neck (weights blend it, no seams) ----------
gname={g.index:g.name for g in me.vertex_groups}
bw=lambda b: (arm.matrix_world@arm.data.bones[b].head_local)
def bell(x,c,r): return math.exp(-((x-c)/r)**2)
def radial(p,a,b,s):
    ax_=(b-a).normalized(); proj=a+ax_*(p-a).dot(ax_); return proj+(p-proj)*s
for v in me.data.vertices:
    p=mw@v.co
    if p.z>1.56: continue
    W={gname[g.group]:g.weight for g in v.groups}
    spine=sum(W.get(n,0) for n in ('Bip01 Spine','Bip01 Spine1','Bip01 Spine2','Bip01 Pelvis'))
    sx=1 if p.x>=0 else -1; S='L' if p.x>=0 else 'R'
    q=p.copy()
    if spine>0:
        lat=1+0.10*bell(p.z,1.30,0.10)+(0.03*bell(p.z,1.30,0.10) if p.y>0 else 0)
        waist=1-0.075*bell(p.z,1.03,0.08)
        q.x=p.x+(p.x*(lat*waist)-p.x)*spine
        if p.y<-0.04: q.y+=(0.008*bell(p.z,1.03,0.08)-0.013*bell(p.z,1.345,0.06)*max(0,1-abs(p.x)/0.15))*spine
    ua=W.get(f'Bip01 {S} UpperArm',0); fa=W.get(f'Bip01 {S} Forearm',0); nk=W.get('Bip01 Neck',0)
    if ua: q=q+(radial(q,bw(f'Bip01 {S} UpperArm'),bw(f'Bip01 {S} Forearm'),1.14)-q)*ua
    if fa: q=q+(radial(q,bw(f'Bip01 {S} Forearm'),bw(f'Bip01 {S} Hand'),1.07)-q)*fa
    if nk: q=q+(radial(q,V((0,0.01,1.45)),V((0,0.0,1.60)),1.08)-q)*nk
    c=V((sx*0.13,0.02,1.39)); g_=ge(V((p.x,p.y,p.z)),(sx*0.20,0.02,1.43),(0.07,0.08,0.07))
    q+= (p-c).normalized()*0.012*g_                                              # round delts
    q.z+=0.009*ge(p,(sx*0.10,0.035,1.485),(0.045,0.05,0.035))                     # traps
    if (q-p).length>0: v.co=mwi@q
# ---------- fringe: pull the front hair pieces down over the forehead, kept off the skin ----------
from mathutils.bvhtree import BVHTree
import bmesh
hi=[i for i,m in enumerate(me.data.materials) if 'head' in m.name][0]
oi=[i for i,m in enumerate(me.data.materials) if 'opac' in m.name][0]
bm=bmesh.new(); bm.from_mesh(me.data); bm.transform(mw)
bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index!=hi],context='FACES')
tree=BVHTree.FromBMesh(bm)
hv=set(i for pl in me.data.polygons if pl.material_index==oi for i in pl.vertices)
moved=0
for i in hv:
    v=me.data.vertices[i]; p=mw@v.co
    if True: continue
    f=min(1,max(0,(-p.y)/0.06))*min(1,max(0,(p.z-1.68)/0.03))
    if f<=0: continue
    nz=max(p.z-0.024*f, 1.714+(p.z-1.68)*0.25)
    q=V((p.x-0.007*f, p.y, nz))
    hit=tree.ray_cast(V((q.x,-0.4,q.z)),V((0,1,0)))
    if hit[0] is not None and q.y>hit[0].y-0.005: q.y=hit[0].y-0.005
    v.co=mwi@q; moved+=1
print("FRINGE moved",moved)
exec(open(D+'hair.py').read())
groom(me, arm)
me=[o for o in bpy.data.objects if o.type=='MESH'][0]
hv_=[ (me.matrix_world@v.co).z for v in me.data.vertices]
print("TOPS hair",max(hv_))
# ---------- normals for everything that moved (Diogo, 3 Dec: "buggy" nose/chin/eye folds) ----------
# The FBX carries custom normals from the stock face; after reshaping they still pointed the old way, so the moved
# areas lit as triangle patches. Moved vertices get area-weighted face normals, averaged over every copy of the vertex
# at the same spot (UV seams), so no seam shows; untouched vertices keep their original normals.
me=[o for o in bpy.data.objects if o.type=='MESH'][0]
if len(me.data.vertices)>=len(P0):
    md=me.data; N=len(P0)
    moved=[ i<N and (md.vertices[i].co-P0[i]).length>1e-7 for i in range(len(md.vertices)) ]   # hair cards (appended by hair.py) keep theirs
    key=lambda co:(round(co.x,5),round(co.y,5),round(co.z,5))
    # geometric vertex normals before (import positions) and after the reshape, welded over seams by position
    g0={}; g1={}
    for pl in md.polygons:
        vs=list(pl.vertices)
        if any(i>=N for i in vs): continue
        a0,b0,c0=P0[vs[0]],P0[vs[1]],P0[vs[2]]; n0=(b0-a0).cross(c0-a0)
        a1,b1,c1=md.vertices[vs[0]].co,md.vertices[vs[1]].co,md.vertices[vs[2]].co; n1=(b1-a1).cross(c1-a1)
        for i in vs:
            k=key(P0[i]); g0[k]=g0.get(k,V((0,0,0)))+n0; g1[k]=g1.get(k,V((0,0,0)))+n1
    old_n=[V((0,0,0)) for _ in md.vertices]
    for li,l in enumerate(md.loops): old_n[l.vertex_index]+=V(md.corner_normals[li].vector)
    newn=[]
    for i,v in enumerate(md.vertices):
        o=old_n[i].normalized() if old_n[i].length>0 else V((0,0,1))
        if moved[i]:
            k=key(P0[i]); a_=g0.get(k); b_=g1.get(k)
            if a_ is not None and a_.length>0 and b_.length>0:
                o=a_.normalized().rotation_difference(b_.normalized())@o   # the stock normal, turned as far as its surface turned
        newn.append(o)
    md.normals_split_custom_set_from_vertices([tuple(n) for n in newn])
    print("NORMALS turned with the surface for",sum(moved),"moved verts")
else: print("NORMALS skipped: vertex count changed",len(me.data.vertices),len(P0))
def mat(name,col,nrm,alpha=False):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes["Principled BSDF"]
    t=nt.nodes.new("ShaderNodeTexImage"); t.image=bpy.data.images.load(O+col); nt.links.new(t.outputs[0],b.inputs["Base Color"])
    b.inputs["Roughness"].default_value=0.85 if "opac" in col else 0.7
    if alpha: nt.links.new(t.outputs[1],b.inputs["Alpha"])
    if nrm:
        n=nt.nodes.new("ShaderNodeTexImage"); n.image=bpy.data.images.load(O+nrm); n.image.colorspace_settings.name='Non-Color'
        nm=nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(n.outputs[0],nm.inputs[1]); nt.links.new(nm.outputs[0],b.inputs["Normal"])
    return m
mats={'body':mat('hero_body','hero_body_color.jpg','hero_body_normal.jpg'),'head':mat('hero_head','hero_head_color.jpg','hero_head_normal.jpg'),
      'opacity':mat('hero_opacity','hero_opacity_color.png',None,True)}
for i,m in enumerate(list(me.data.materials)):
    k='head' if 'head' in m.name else 'opacity' if 'opac' in m.name else 'body'
    me.data.materials[i]=mats[k]
me.name='hero_hipoly_81_bones_opacity'
bpy.ops.wm.save_as_mainfile(filepath=O+"hero.blend")
if 'export' in args:
    bpy.ops.export_scene.fbx(filepath=O+"Hero_Vila.fbx", use_selection=False, add_leaf_bones=False, bake_anim=False,
        path_mode='STRIP', apply_unit_scale=True, primary_bone_axis='Y', secondary_bone_axis='X', object_types={'ARMATURE','MESH'})
# ---------- renders ----------
sc=bpy.context.scene; sc.render.engine='BLENDER_EEVEE'; sc.eevee.taa_render_samples=16
sc.render.resolution_x=sc.render.resolution_y=700; sc.view_settings.view_transform='AgX'
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(0.06,0.06,0.07,1); w.node_tree.nodes["Background"].inputs[1].default_value=1
def light(n,t,e,rot,size=0.5):
    l=bpy.data.objects.new(n,bpy.data.lights.new(n,t)); l.data.energy=e; l.rotation_euler=rot
    if t=='AREA': l.data.size=size
    sc.collection.objects.link(l); return l
k=light("key",'SUN',3.2,(math.radians(60),0,math.radians(-35)))
f=light("fill",'SUN',0.7,(math.radians(75),0,math.radians(50)))
r=light("rim",'SUN',2.0,(math.radians(-60),0,math.radians(160)))
cam=bpy.data.objects.new("C",bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera=cam
H=V((0,-0.03,1.665))
def shot(name,yaw,dist=0.62,lens=85,tgt=H,zoff=0.0):
    a=math.radians(yaw); pos=tgt+V((math.sin(a)*dist,-math.cos(a)*dist,zoff))
    cam.location=pos; cam.data.lens=lens
    cam.rotation_euler=(tgt-pos).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=D+f"r_{TAG}_{name}.png"; bpy.ops.render.render(write_still=True)
shot("front",0); shot("q",35); shot("side",88)
shot("back",160)
shot("top",200,dist=0.45,zoff=0.5)
shot("backlow",180,dist=0.7,zoff=-0.1)
