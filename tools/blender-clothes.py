# Headless Blender: makes rigged clothing (T-shirt, jeans) for the Quaternius base character by
# duplicating the body, keeping only the garment region, inflating it off the skin, and exporting it
# with the same armature weights. Usage:
#   blender -b --python tools/blender-clothes.py -- <in.gltf> <out_dir>
import bpy, bmesh, sys, os

args = sys.argv[sys.argv.index("--") + 1:]
src, out_dir = args[0], args[1]
os.makedirs(out_dir, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
body = max((o for o in bpy.context.scene.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))

# Rest-pose bounds in world space (T-pose, y up in glTF -> z up in Blender).
H = max((body.matrix_world @ v.co).z for v in body.data.vertices)

def garment(name, keep, inflate, color):
    g = body.copy(); g.data = body.data.copy(); g.name = name
    bpy.context.collection.objects.link(g)
    bm = bmesh.new(); bm.from_mesh(g.data)
    mw = g.matrix_world
    kill = [v for v in bm.verts if not keep(mw @ v.co)]
    bmesh.ops.delete(bm, geom=kill, context='VERTS')
    # push out along normals so it sits on the skin, like fabric
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * inflate
    bm.to_mesh(g.data); bm.free()
    mat = bpy.data.materials.new(name + "_mat")
    mat.use_nodes = True
    p = mat.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = 0.9
    g.data.materials.clear(); g.data.materials.append(mat)
    # keep parenting + armature modifier (vertex groups came with the copy)
    g.parent = arm
    return g

f = H / 1.81  # rig units per metre-ish
tee = garment("Tee", lambda c: (1.0 * f < c.z < 1.56 * f) and abs(c.x) < 0.5 * f and not (c.z > 1.5 * f and abs(c.x) < 0.065 * f), 0.012 * f, (0.12, 0.13, 0.16))
jeans = garment("Jeans", lambda c: (0.085 * f < c.z < 1.03 * f), 0.008 * f, (0.14, 0.2, 0.33))

longs = garment("LongSleeve", lambda c: (1.0 * f < c.z < 1.56 * f) and abs(c.x) < 0.8 * f and not (c.z > 1.5 * f and abs(c.x) < 0.065 * f), 0.013 * f, (0.3, 0.3, 0.32))
shorts = garment("Shorts", lambda c: (0.5 * f < c.z < 1.03 * f), 0.009 * f, (0.6, 0.55, 0.45))

for g, fname in ((tee, "tee.glb"), (jeans, "jeans.glb"), (longs, "longsleeve.glb"), (shorts, "shorts.glb")):
    bpy.ops.object.select_all(action='DESELECT')
    g.select_set(True); arm.select_set(True)
    bpy.context.view_layer.objects.active = g
    bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir, fname), use_selection=True, export_format='GLB',
                              export_skins=True, export_animations=False, export_apply=False)
    print("exported", fname, len(g.data.vertices), "verts")
