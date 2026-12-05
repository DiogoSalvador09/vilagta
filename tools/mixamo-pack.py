# Pack Mixamo FBX animations into one small glb for the game (skeleton + one animation per clip, no mesh).
# Blender headless:
#   blender.exe -b --python tools/mixamo-pack.py -- <out.glb> Name=path/to/clip.fbx [Name=...]
# Each FBX's action is renamed to its Name and stacked as an NLA track on the first file's armature; the glTF
# exporter writes one animation per track. Bone names stay 'mixamorig:Hips' etc. (three's GLTFLoader turns them into
# 'mixamorigHips', which src/vrsa/retarget.js maps onto our Bip01 rig).
import sys
import bpy

argv = sys.argv[sys.argv.index('--') + 1:]
out, pairs = argv[0], [a.split('=', 1) for a in argv[1:]]

bpy.ops.wm.read_factory_settings(use_empty=True)
main = None
for name, path in pairs:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path, automatic_bone_orientation=False, ignore_leaf_bones=True)
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE')
    act = arm.animation_data.action if arm.animation_data else None
    if act is None:
        raise SystemExit(f'{path}: no animation')
    act.name = name
    act.use_fake_user = True
    if main is None:
        main = arm
        main.animation_data.action = None
    for o in new:
        if o is not main:
            bpy.data.objects.remove(o, do_unlink=True)
    tr = main.animation_data.nla_tracks.new()
    tr.name = name
    tr.strips.new(name, int(act.frame_range[0]), act)
    print(f'packed {name}: {path} frames {act.frame_range[:]}')

for o in list(bpy.data.objects):
    if o is not main and o.type == 'MESH':
        bpy.data.objects.remove(o, do_unlink=True)

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animation_mode='NLA_TRACKS',
                          export_skins=True, export_morph=False, export_materials='NONE', use_selection=False)
print('wrote', out)
