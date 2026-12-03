# Bake the reference photo onto the hero's face texture (camera projection from the front, photo aligned by pupils).
import bpy, math, os, sys
from mathutils import Vector as V
F=os.environ["HERO_DIR"]; O=F+"out/"
bpy.ops.wm.open_mainfile(filepath=O+"hero.blend")
me=[o for o in bpy.data.objects if o.type=='MESH'][0]; mw=me.matrix_world
S=339/137.5; MX=500.5; PY=401; RX=215.0; RY=260.6; RW,RH=415,738
hi=[i for i,m in enumerate(me.data.materials) if 'head' in m.name][0]
uvl=me.data.uv_layers; base=uvl.active.name
pj=uvl.new(name="proj")
for poly in me.data.polygons:
    for li in poly.loop_indices:
        p=mw@me.data.vertices[me.data.loops[li].vertex_index].co
        px=500+p.x/0.0002; py=625-(p.z-1.640)/0.0002
        rx=RX+abs(px-MX)/S; ry=RY+(py-PY)/S          # right half of the photo, mirrored
        pj.data[li].uv=(rx/RW, 1-ry/RH)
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
        mr=nt.nodes.new('ShaderNodeMapRange'); mr.name='PJ_mr'; mr.inputs[1].default_value=0.20; mr.inputs[2].default_value=0.50
        nt.links.new(dot.outputs['Value'],mr.inputs[0])
        mul=nt.nodes.new('ShaderNodeMath'); mul.name='PJ_mul'; mul.operation='MULTIPLY'
        nt.links.new(tx.outputs[0],mul.inputs[0]); nt.links.new(mr.outputs[0],mul.inputs[1]); nt.links.new(mul.outputs[0],em.inputs[0])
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
