# Build an MPFB male with given macros + slider values (JSON), save shape.blend, render front / 3-4 / side.
import bpy, os, sys, json, math
from mathutils import Vector as V
F=os.environ['FITDIR']; cfg=json.load(open(F+'/'+os.environ.get('CFG','cfg.json')))
bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils; addon_utils.enable("bl_ext.blender_org.mpfb", default_set=True)
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService
from bl_ext.blender_org.mpfb.services.locationservice import LocationService
h=HumanService.create_human(macro_detail_dict=cfg['macro'])
TD=LocationService.get_mpfb_data("targets")
for name,val in cfg['sliders'].items():
    # name like "nose/nose-greek" ; val in [-1,1] -> incr/decr (or up/down etc.)
    cat,stem=name.split('/')
    sides=['l','r'] if '{s}' in stem else ['']
    for s_ in sides:
        st=stem.format(s=s_)
        for pos,neg in (('incr','decr'),('up','down'),('forward','backward'),('out','in'),('convex','concave'),('uncompress','compress')):
            fp=os.path.join(TD,cat,f"{st}-{pos}.target.gz"); fn=os.path.join(TD,cat,f"{st}-{neg}.target.gz")
            if os.path.exists(fp) and os.path.exists(fn):
                f=fp if val>0 else fn; TargetService.load_target(h,f,weight=abs(val),name=os.path.basename(f)[:-10]); break
        else:
            f=os.path.join(TD,cat,f"{st}.target.gz")
            if os.path.exists(f): TargetService.load_target(h,f,weight=max(val,0),name=st)
            else: print("MISSING",name)
bpy.ops.wm.save_as_mainfile(filepath=F+'/shape.blend')
import numpy as np
gi_={g.index:g.name for g in h.vertex_groups}
for mo in h.modifiers: mo.show_viewport=False
dg=bpy.context.evaluated_depsgraph_get(); me_=h.evaluated_get(dg).to_mesh()
mw_=h.matrix_world
P=np.array([tuple(mw_@v.co) for v in me_.vertices])
body=set(v.index for v in h.data.vertices if any(gi_[g.group]=='body' for g in v.groups))
F_=[list(p.vertices) for p in me_.polygons if all(i in body for i in p.vertices)]
eL=np.array([P[v.index] for v in h.data.vertices if any(gi_[g.group]=='helper-l-eye' for g in v.groups)]).mean(0)
eR=np.array([P[v.index] for v in h.data.vertices if any(gi_[g.group]=='helper-r-eye' for g in v.groups)]).mean(0)
tri=[]
for f in F_:
    for k in range(1,len(f)-1): tri.append((f[0],f[k],f[k+1]))
np.savez(F+'/'+os.environ.get('TAG','s')+'_surface.npz',P=P,T=np.array(tri),eL=eL,eR=eR)
print("EXPORT",len(P),len(tri),eL,eR)
for mo in h.modifiers: mo.show_viewport=True
sc=bpy.context.scene; sc.render.engine='BLENDER_EEVEE'; sc.render.resolution_x=600; sc.render.resolution_y=750; sc.view_settings.view_transform='AgX'
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(0.12,0.13,0.15,1); w.node_tree.nodes["Background"].inputs[1].default_value=0.6
mat=bpy.data.materials.new("skin"); mat.use_nodes=True; b=mat.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value=(0.80,0.62,0.52,1); b.inputs["Roughness"].default_value=0.55
h.data.materials.clear(); h.data.materials.append(mat)
for n,e,r in (("key",3.0,(55,0,-35)),("fill",0.8,(70,0,50)),("rim",2.0,(-50,0,160))):
    l=bpy.data.objects.new(n,bpy.data.lights.new(n,'SUN')); l.data.energy=e; l.rotation_euler=[math.radians(a) for a in r]; sc.collection.objects.link(l)
cam=bpy.data.objects.new("C",bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=85
dg=bpy.context.evaluated_depsgraph_get(); e=h.evaluated_get(dg)
gi={g.index:g.name for g in h.vertex_groups}
ey=[h.matrix_world@v.co for v in h.data.vertices if any(gi[g.group]=='helper-l-eye' for g in v.groups)]
for mo in h.modifiers: mo.show_viewport=False
dg=bpy.context.evaluated_depsgraph_get(); em_=h.evaluated_get(dg).to_mesh()
ids=[v.index for v in h.data.vertices if any(gi[g.group]=='helper-l-eye' for g in v.groups)]
ez=sum((h.matrix_world@em_.vertices[i].co).z for i in ids)/len(ids)
for mo in h.modifiers: mo.show_viewport=True
T=V((0,-0.11,ez-0.03)); print("EYEZ",ez)
tag=os.environ.get('TAG','s')
for name,yaw,pitch in (("front",0,0),("q",35,0),("side",90,4)):
    a=math.radians(yaw); p=math.radians(pitch); d=0.62
    cam.location=T+V((math.sin(a)*d,-math.cos(a)*d,math.sin(p)*d))
    cam.rotation_euler=(T-cam.location).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=F+f'/{tag}_{name}.png'; bpy.ops.render.render(write_still=True)
