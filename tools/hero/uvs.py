# Dump the UV (head atlas) of 3D face landmarks, so the texture paint can put shadows in the right place.
import bpy, json, mathutils
D=r"C:/Users/diogo/AppData/Local/Temp/claude/53293023dc29ecdf/0ccf2bbf-3b9b-4156-a03d-822d5e4d1d1b/scratchpad/m02/"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=D+"Male_Adult_02.fbx")
me=[o for o in bpy.data.objects if o.type=='MESH'][0]
hi=[i for i,m in enumerate(me.data.materials) if 'head' in m.name][0]
uv=me.data.uv_layers.active.data
pts=[]  # (world co, uv) for every head loop
for p in me.data.polygons:
    if p.material_index!=hi: continue
    for li in p.loop_indices:
        v=me.data.loops[li].vertex_index
        pts.append(((me.matrix_world@me.data.vertices[v].co), tuple(uv[li].uv)))
L={
 'cheekR':(-0.050,-0.105,1.632),'cheekL':(0.050,-0.105,1.632),
 'jawR':(-0.058,-0.07,1.595),'jawL':(0.058,-0.07,1.595),
 'underchin':(0,-0.10,1.567),'chin':(0,-0.13,1.582),
 'browR':(-0.035,-0.118,1.700),'browL':(0.035,-0.118,1.700),
 'eyeR':(-0.032,-0.11,1.686),'eyeL':(0.032,-0.11,1.686),
 'noseside':(0,-0.13,1.66),'temple':(0.07,-0.07,1.70),
}
out={}
for k,c in L.items():
    c=mathutils.Vector(c)
    # front-facing loops only (y < -0.04) to avoid picking the back of the head
    best=min((p for p in pts), key=lambda p:(p[0]-c).length)
    out[k]=best[1]; print(k, round((best[0]-c).length,4), best[1])
json.dump(out,open(D+"uvs.json","w"))
