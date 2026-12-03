# VILA hero: Rocketbox Male_Adult_02 (MIT) reshaped toward the references, retextured, rendered, exported.
# Pipeline: paint.py -> build.py (wrap onto mpfb/mpfb_surface.npz + ratio pass) -> mask.py + project.py (bake photo) -> comp.py -> flatnormal.py -> haircap.py -> copy out/hero_head_color.jpg -> build.py export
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
P0=[v.co.copy() for v in me.data.vertices]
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


# ---------- WRAP the face onto the MPFB head fitted to Diogo's references (3 Dec) ----------
# MPFB (MakeHuman for Blender, CC0 output) gives a clean, anatomical head shaped with its own sliders (jaw, chin,
# cheekbones, brow, nose, lips, hooded eyes) to his front + side photos. Its surface is lined up with this head by the
# eyes (scale from eye spacing and eye->chin), then every face vertex here is pulled onto it, fading out at the
# hairline, ears and neck, and the move is relaxed so nothing creases. Eyeballs never move; lids stay outside them.
import numpy as _np, bmesh as _bm
from mathutils.bvhtree import BVHTree as _BVH
_S=_np.load(os.environ.get('MPFB_SURFACE', D+'mpfb_surface.npz'))
_P=_S['P']; _T=_S['T']; _eL=_S['eL']; _eR=_S['eR']
EYE={1:V((0.0319,-0.094,1.686)),-1:V((-0.0319,-0.094,1.686))}
_b=_bm.new(); _b.from_mesh(me.data); _b.verts.ensure_lookup_table()
eyeball=set(); seen=set()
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
    if len(comp)<500 and max(dd)-min(dd)<0.003: eyeball.update(comp)
_b.free()
opac=[i for i,m in enumerate(me.data.materials) if 'opac' in m.name][0]
hairv=set(i for pl in me.data.polygons if pl.material_index==opac for i in pl.vertices if (mw@me.data.vertices[i].co).z>1.715)
# alignment: eyes to eyes; scale = mean of (eye spacing ratio, eye->chin ratio)
_emM=(_eL+_eR)/2; _emR=_np.array((0.0,-0.094,1.686))
_mid=_P[(_np.abs(_P[:,0])<0.003)&(_P[:,1]<_emM[1]+0.01)]
_menM=_mid[(_mid[:,2]<_emM[2]-0.07)&(_mid[:,2]>_emM[2]-0.16)]
_menM=_menM[_menM[:,1]<_np.percentile(_menM[:,1],60)]
_zM=_emM[2]-_menM[:,2].min()
_sc=0.5*(0.0638/_np.linalg.norm(_eL-_eR)+0.118/_zM)
_Q=( _P-_emM)*_sc+_emR
print("WRAP scale",round(float(_sc),3),"mpfb eye->chin",round(float(_zM),4))
_tree=_BVH.FromPolygons([tuple(map(float,q)) for q in _Q],[tuple(map(int,t)) for t in _T])
def _ss(a,b,x):
    t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
_D={}; _free=set()
_bo=_bm.new(); _bo.from_mesh(me.data); _bo.transform(mw)
_bm.ops.delete(_bo,geom=[f for f in _bo.faces if f.material_index==opac or any(v.index in eyeball for v in f.verts)],context='FACES')
_own=_BVH.FromBMesh(_bo)
_vn=[ (mw.to_3x3()@v.normal).normalized() for v in me.data.vertices ]
for v in me.data.vertices:
    if v.index in eyeball or v.index in hairv: continue
    p=mw@v.co
    if p.z<1.50 or p.z>1.78 or p.y>0.02: continue
    w=_ss(0.02,-0.03,p.y)                      # fade out toward the ears / back
    w*=1-_ss(1.722,1.745,p.z)                  # under the hairline only
    w*=_ss(1.535,1.565,p.z)                    # neck below the jaw stays
    w*=1-_ss(0.064,0.080,abs(p.x))             # ears out
    if w<=0: continue
    n=_vn[v.index]
    near_eye=min((p-c).length for c in EYE.values())<0.029
    def _ell(c,r): return ((p.x-c[0])/r[0])**2+((p.y-c[1])/r[1])**2+((p.z-c[2])/r[2])**2<1
    near_eye=near_eye or _ell((0,-0.125,1.6135),(0.033,0.035,0.0145)) or _ell((0,-0.130,1.6405),(0.023,0.03,0.0075))   # lips, nostrils ride along
    cavity=_own.ray_cast(p+n*0.0008,n,0.012)[0] is not None      # nostril / mouth lining: something of the head right in front
    outward=n.dot((p-V((0,0.0,1.64))).normalized())>0.15
    hit=_tree.find_nearest(p)
    if near_eye or cavity or not outward or hit[0] is None or hit[3]>0.03:
        _free.add(v.index); continue                               # moves with the skin around it, never snapped
    _D[v.index]=(hit[0]-p)*w
# 1) eyes: shift the whole fitted shape so the skin ringing the eyes stays where the eyeballs are (no stretched lids)
def _ring(c,r0,r1):
    return [i for i in _D if r0<((mw@me.data.vertices[i].co)-c).length<r1]
_er=_ring(EYE[1],0.029,0.045)+_ring(EYE[-1],0.029,0.045)
_g=sum((_D[i] for i in _er),V((0,0,0)))/max(len(_er),1)
for i in _D: _D[i]=_D[i]-_g
print("WRAP eye-ring shift mm",[round(c*1000,1) for c in _g])
# 2) lips and nostrils move as rigid pieces with the skin around them
def _inell(p,c,r,k=1.0): return ((p.x-c[0])/r[0])**2+((p.y-c[1])/r[1])**2+((p.z-c[2])/r[2])**2<k*k
_zones=[((0,-0.125,1.6135),(0.033,0.035,0.0145)),((0,-0.130,1.6405),(0.023,0.03,0.0075))]
_rigid={}
for c,r in _zones:
    ring=[i for i in _D if _inell(mw@me.data.vertices[i].co,c,r,1.7)]
    d=sum((_D[i] for i in ring),V((0,0,0)))/max(len(ring),1)
    for i in list(_free):
        if _inell(mw@me.data.vertices[i].co,c,r): _rigid[i]=d
for i,d in _rigid.items(): _D[i]=d; _free.discard(i)
for c,r in _zones:                                       # blend shell: rigid piece eases into the reshaped skin, no torn rims
    ring=[i for i in _D if _inell(mw@me.data.vertices[i].co,c,r,1.7)]
    d0=sum((_D[i] for i in ring),V((0,0,0)))/max(len(ring),1)
    for i in list(_D):
        if i in _rigid: continue
        p_=mw@me.data.vertices[i].co
        k=math.sqrt(((p_.x-c[0])/r[0])**2+((p_.y-c[1])/r[1])**2+((p_.z-c[2])/r[2])**2)
        if k<2.2: t=_ss(1.0,2.2,k); _D[i]=d0*(1-t)+_D[i]*t
for i in list(_free):                                   # eye zone (lids, socket lining) stays: 0 after the shift
    if min(((mw@me.data.vertices[i].co)-c).length for c in EYE.values())<0.029: _D[i]=V((0,0,0)); _free.discard(i)
for i in list(_D):                                      # ...and the skin round it eases in over 16 mm: no step, no dark ring
    r=min(((mw@me.data.vertices[i].co)-c).length for c in EYE.values())
    if 0.029<=r<0.060: _D[i]=_D[i]*_ss(0.029,0.060,r)
print("WRAP snapped",len(_D),"carried",len(_free))
# relax the move over the mesh (Taubin), seams welded by position, eyeballs held
_key=lambda co:(round(co.x,5),round(co.y,5),round(co.z,5))
_kid={};_vk=[]
for v in me.data.vertices: _vk.append(_kid.setdefault(_key(v.co),len(_kid)))
_nb=[set() for _ in range(len(_kid))]
for e in me.data.edges:
    a,b=_vk[e.vertices[0]],_vk[e.vertices[1]]
    if a!=b: _nb[a].add(b); _nb[b].add(a)
_K=[V((0,0,0)) for _ in range(len(_kid))]; _c=[0]*len(_kid)
for i,d in _D.items(): _K[_vk[i]]+=d; _c[_vk[i]]+=1
_K=[k/max(c,1) for k,c in zip(_K,_c)]
_hold=set(_vk[i] for i in eyeball)
_fixed=set(_vk[i] for i in _D)
_fz=set(_vk[i] for i in _free)-_fixed
for it in range(120):                       # free vertices take the average move of their neighbours (harmonic fill)
    nk=list(_K)
    for k in _fz:
        if _nb[k]: nk[k]=sum((_K[j] for j in _nb[k]),V((0,0,0)))/len(_nb[k])
    _K=nk
_zone=set(_vk[i] for i in _D)|_fz; 
for k in list(_zone): _zone.update(_nb[k])
for lam in (0.5,-0.53,0.5,-0.53,0.5,-0.53,0.5,-0.53):
    nk=list(_K)
    for k in _zone:
        if k in _hold or not _nb[k]: continue
        avg=sum((_K[j] for j in _nb[k]),V((0,0,0)))/len(_nb[k]); nk[k]=_K[k]+(avg-_K[k])*lam
    _K=nk
for v in me.data.vertices:
    if v.index in eyeball or v.index in hairv: continue
    k=_vk[v.index]
    if k not in _zone: continue
    q=mw@v.co+_K[k]
    for c in EYE.values():
        r=(q-c).length
        if r<0.0186 and q.y<c.y: q=c+(q-c).normalized()*0.0186
    v.co=mwi@q



# ---------- ratio pass (Diogo, 3 Dec: the ideal-proportions list he sent) ----------
# Measured on the ortho renders (0.2 mm/px) and moved toward the ideal ranges without breaking the others:
# chin/philtrum 2.64 -> ~2.1 (chin 9 mm shorter, mouth 2.5 mm lower: also brings the eye-mouth-eye angle to ~49.5),
# mouth/nose width 1.97 -> ~1.6 (mouth 65 -> ~57 mm, nose wings +2 mm each side), cheekbone/jaw width 1.14 -> ~1.3
# (jaw angles 7 mm in each side, cheekbones 2 mm out), FWHR 1.74 -> ~1.8 (cheekbones out, brows 2 mm down).
def _g(p,c,r):
    return math.exp(-(((p.x-c[0])/r[0])**2+((p.y-c[1])/r[1])**2+((p.z-c[2])/r[2])**2))
for v in me.data.vertices:
    if v.index in eyeball or v.index in hairv: continue
    p=mw@v.co
    if p.z<1.53 or p.z>1.74 or p.y>0.03: continue
    sx=1 if p.x>=0 else -1; ax=abs(p.x); d=V((0,0,0))
    # chin 9 mm shorter: everything from below the lower lip to the chin bottom (and the under-chin) moves up, fading out
    fr=_ss(0.02,-0.03,p.y)*(1-_ss(0.055,0.075,ax))
    if p.z<1.605: d.z+=0.009*_ss(1.605,1.575,p.z)*fr*(1 if p.z>1.565 else _ss(1.540,1.565,p.z))
    # mouth 2.5 mm lower and ~55 mm wide (was 65)
    wm=_g(p,(0,-0.125,1.6156),(0.060,0.035,0.011))*_ss(-0.09,-0.11,p.y)
    d.z-=0.0025*wm; d.x-=p.x*0.16*wm
    # nose wings 2 mm out each side (mouth/nose ~1.57)
    d.x+=sx*0.002*_g(V((ax,p.y,p.z)),(0.0165,-0.12,1.642),(0.008,0.015,0.007))
    # jaw angles 7 mm in each side (bigonial), fading toward the chin and the ear
    d.x-=sx*0.007*_ss(0.030,0.055,ax)*math.exp(-((p.z-1.592)/0.02)**2)*_ss(-0.075,-0.045,p.y)*(1-_ss(0.0,0.025,p.y))
    # cheekbones 2 mm out
    d.x+=sx*0.002*_g(V((ax,p.y,p.z)),(0.066,-0.05,1.668),(0.012,0.025,0.014))
    # brows 2 mm lower (above the lids only)
    if p.y<-0.06 and ax<0.068 and p.z>1.693: d.z-=0.002*_ss(1.693,1.700,p.z)*(1-_ss(1.712,1.735,p.z))*(1-_ss(0.055,0.068,ax))
    if d.length>0:
        q=p+d
        for c in EYE.values():
            r=(q-c).length
            if r<0.0186 and q.y<c.y: q=c+(q-c).normalized()*0.0186
        v.co=mwi@q

# lids: a touch hooded (upper margin 1 mm lower, lower lid 0.5 mm up) -> eye length/height ~3.4 (ideal 3.0-3.5)
for v in me.data.vertices:
    if v.index in eyeball or v.index in hairv: continue
    p=mw@v.co
    if p.y>-0.06: continue
    ax=abs(p.x)
    if ax<0.008 or ax>0.065: continue
    c=EYE[1 if p.x>=0 else -1]
    if (p-c).length>0.032: continue
    fx=1-_ss(0.052,0.065,ax)
    dz=0.0
    if p.z>c.z: dz=-0.0010*max(0,1-abs(p.z-(c.z+0.0055))/0.0085)
    else: dz=0.0005*max(0,1-abs(p.z-(c.z-0.0095))/0.006)
    q=p+V((0,0,dz*fx))
    r=(q-c).length
    if r<0.0186 and q.y<c.y: q=c+(q-c).normalized()*0.0186
    v.co=mwi@q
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
