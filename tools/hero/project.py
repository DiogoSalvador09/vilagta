# Bake the reference photo onto the hero's face texture (camera projection from the front, photo aligned by pupils).
import bpy, math, os, sys
from mathutils import Vector as V
F=os.environ["HERO_DIR"]; O=F+"out/"
bpy.ops.wm.open_mainfile(filepath=O+"hero.blend")
me=[o for o in bpy.data.objects if o.type=='MESH'][0]; mw=me.matrix_world
S=339/137.5; MX=500.5; PY=401; RX=215.0; RY=260.6; RW,RH=415,738
hi=[i for i,m in enumerate(me.data.materials) if 'head' in m.name][0]
for pl in me.data.polygons: pl.use_smooth=True   # smooth normals: the blend follows the surface, not the triangles
uvl=me.data.uv_layers; base=uvl.active.name
pj=uvl.new(name="proj")
for poly in me.data.polygons:
    for li in poly.loop_indices:
        p=mw@me.data.vertices[me.data.loops[li].vertex_index].co
        px=500+p.x/0.0002; py=625-(p.z-1.640)/0.0002
        rx=RX+abs(px-MX)/S; ry=RY+(py-PY)/S          # right half of the photo, mirrored
        wm_=math.exp(-((p.x/0.060)**2+((p.z-1.6131)/0.011)**2))*(1.0 if p.y<-0.10 else 0.0)
        rx=RX+(rx-RX)/(1-0.16*wm_)                     # mouth geometry narrowed ~65->55 mm: its lips sample the photo's wider mouth
        vv=me.data.vertices[me.data.loops[li].vertex_index]; nz=(mw.to_3x3()@vv.normal).normalized().z
        if abs(p.x)<0.03 and 1.625<p.z<1.655 and nz<-0.2: ry-=10*min(1,(-nz-0.2)/0.4)   # under the nose: sample the skin above, not the nostril shadow
        pj.data[li].uv=(rx/RW, 1-ry/RH)
# face zone: only skin above his jaw line (chin bottom rising to the jaw angle) takes the photo; the under-jaw and neck
# keep the normal skin (they picked up the photo's cheek colour as a pale patch)
def _ss(a,b,x):
    t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
fz=me.data.color_attributes.new(name="fz",type='FLOAT_COLOR',domain='POINT')
for v in me.data.vertices:
    p=mw@v.co; zt=1.568+(min(p.y,-0.021)+0.107)*0.465
    w=_ss(zt-0.002,zt+0.005,p.z)*(1-_ss(-0.012,0.0,p.y))
    nfo=_ss(0.032,0.022,abs(p.x))*_ss(1.618,1.626,p.z)*(1-_ss(1.66,1.67,p.z))*_ss(-0.09,-0.11,p.y)   # nose: facing doesn't matter
    fz.data[v.index].color=(w,nfo,w,1)
uvl.active=uvl[base]
for u in uvl: u.active_render = (u.name==base)
def bake(src_img, out_name, mask_mode=False):
    img=bpy.data.images.new(out_name,2048,2048,alpha=False)
    m=me.data.materials[hi]; nt=m.node_tree
    for n in list(nt.nodes):
        if n.name.startswith('PJ_'): nt.nodes.remove(n)
    uvn=nt.nodes.new('ShaderNodeUVMap'); uvn.name='PJ_uv'; uvn.uv_map='proj'
    tx=nt.nodes.new('ShaderNodeTexImage'); tx.name='PJ_tx'; tx.image=bpy.data.images.load(src_img,check_existing=True); tx.extension='EXTEND'
    if mask_mode: tx.image.colorspace_settings.name='Non-Color'
    nt.links.new(uvn.outputs[0],tx.inputs[0])
    em=nt.nodes.new('ShaderNodeEmission'); em.name='PJ_em'
    if mask_mode:
        geo=nt.nodes.new('ShaderNodeNewGeometry'); geo.name='PJ_geo'
        dot=nt.nodes.new('ShaderNodeVectorMath'); dot.name='PJ_dot'; dot.operation='DOT_PRODUCT'; dot.inputs[1].default_value=(0,-1,0)
        nt.links.new(geo.outputs['Normal'],dot.inputs[0])
        mr=nt.nodes.new('ShaderNodeMapRange'); mr.name='PJ_mr'; mr.inputs[1].default_value=0.0; mr.inputs[2].default_value=0.10
        nt.links.new(dot.outputs['Value'],mr.inputs[0])
        mul=nt.nodes.new('ShaderNodeMath'); mul.name='PJ_mul'; mul.operation='MULTIPLY'
        at=nt.nodes.new('ShaderNodeAttribute'); at.name='PJ_at'; at.attribute_name='fz'
        sp=nt.nodes.new('ShaderNodeSeparateColor'); sp.name='PJ_sp'; nt.links.new(at.outputs['Color'],sp.inputs[0])
        mx=nt.nodes.new('ShaderNodeMath'); mx.name='PJ_mx'; mx.operation='MAXIMUM'
        mul2=nt.nodes.new('ShaderNodeMath'); mul2.name='PJ_mul2'; mul2.operation='MULTIPLY'
        nt.links.new(mr.outputs[0],mx.inputs[0]); nt.links.new(sp.outputs[1],mx.inputs[1])
        nt.links.new(tx.outputs[0],mul.inputs[0]); nt.links.new(mx.outputs[0],mul.inputs[1])
        nt.links.new(mul.outputs[0],mul2.inputs[0]); nt.links.new(sp.outputs[0],mul2.inputs[1]); nt.links.new(mul2.outputs[0],em.inputs[0])
    else: nt.links.new(tx.outputs[0],em.inputs[0])
    outn=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]; nt.links.new(em.outputs[0],outn.inputs[0])
    tgt=nt.nodes.new('ShaderNodeTexImage'); tgt.name='PJ_tgt'; tgt.image=img
    tbu=nt.nodes.new('ShaderNodeUVMap'); tbu.name='PJ_tuv'; tbu.uv_map=base; nt.links.new(tbu.outputs[0],tgt.inputs[0])
    for n in nt.nodes: n.select=False
    tgt.select=True; nt.nodes.active=tgt
    # other materials: give them a selected dummy target so the bake does not complain
    for j,mm in enumerate(me.data.materials):
        if j==hi: continue
        n2=[n for n in mm.node_tree.nodes if n.name=='PJ_dummy']
        d=n2[0] if n2 else mm.node_tree.nodes.new('ShaderNodeTexImage'); d.name='PJ_dummy'
        d.image=bpy.data.images.get('pj_dummy') or bpy.data.images.new('pj_dummy',16,16)
        for n in mm.node_tree.nodes: n.select=False
        d.select=True; mm.node_tree.nodes.active=d
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.device='CPU'
    sc.render.bake.margin=8; sc.render.bake.use_clear=True
    bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); bpy.context.view_layer.objects.active=me
    bpy.ops.object.bake(type='EMIT')
    img.filepath_raw=F+out_name+".png"; img.file_format='PNG'; img.save()
    print("BAKED",out_name)
bake(F+"ref.png","bake_photo")
bake(F+"ref_mask.png","bake_mask",True)
