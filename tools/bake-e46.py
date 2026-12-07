# Bake the player's BMW E46 (public/assets/vehicles/car/e46.glb) from the detailed Sketchfab model
# "BMW 3 Series (E46) 1998-2002" by szymonpasterczyk (CC-BY 4.0, data/sketchfab/7846a8c9431648c1857546632c8ffa3c).
#
#   blender.exe -b --python tools/bake-e46.py -- <model.glb> <out.glb>
#
# The source is a parts pack: one saloon plus alternative rims, a diesel dash, trim variants and duplicate panels, with
# no textures (flat materials only). This keeps one of each part, places four wheels on the hubs, gives the four doors
# hinge pivots, cuts the heavy meshes down, folds ~80 materials into a few named ones, and writes the measurements the
# game needs (wheel hubs, door hinges and handles, seat, steering wheel, dial centres) into the root's extras ('vila').
#
# Frames: Blender here is x = the car's left (driver's side, left-hand drive), y = back, z = up; the glTF export turns
# that into the game's x = left, y = up, z = forward. Ground at z = 0, the car centred on x and y.
import bpy, bmesh, sys, math, json, mathutils
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
# --cabin: only the inside (dashboard, seats, bench, headliner, door cards, wheel, shifter), uncut, for fitting into
# another E46 body (the game's car keeps its own textured body; Diogo 7 Dec)
CABIN = '--cabin' in argv

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
root = next(o for o in bpy.data.objects if o.name.startswith('GLTF_SceneRootNode'))
T = {t.name.rsplit('_', 1)[0]: t for t in root.children}   # 'DesireFX_ME_paint_01.012_91' -> without the import index

def P(n): return 'priekines duru paneles.' + n
# ---- what to keep -------------------------------------------------------------------------------------------------
BODY = ['DesireFX_ME_black_01.041', 'DesireFX_ME_body_05.028', 'DesireFX_ME_body_01.005', 'DesireFX_ME_gum_02.022',
        'DesireFX_ME_logo_01', 'DesireFX_ME_body_01.012', 'DesireFX_ME_body_01.017', 'DesireFX_ME_gum_33.047',
        'DesireFX_ME_chrome_01.063', 'DesireFX_ME_chrome_01.056', 'DesireFX_ME_o_glass_01', 'DesireFX_ME_o_glass_01.001',
        'DesireFX_ME_chrome_15.104', 'DesireFX_ME_chrome_15.130', 'DesireFX_ME_glass_07.003', 'DesireFX_ME_glass_07.009',
        'DesireFX_ME_d_glass_02', 'DesireFX_ME_d_glass_03', 'DesireFX_ME_body_05.029', 'Plane.001',
        'coupe.004', 'coupe.034', 'coupe.038', 'coupe.058', 'coupe.001', 'coupe.005', 'coupe.006', 'coupe.007',
        'coupe.017', 'coupe.018', 'coupe.021', 'coupe.022', 'coupe.023', 'coupe.024', 'coupe.025', 'coupe.026',
        'coupe.029', 'coupe.037', 'coupe.040', 'coupe.041', 'coupe.056']
INTERIOR = ['podwozie i nadwozie.124', 'podwozie i nadwozie.085', 'kanapa.002', 'fotele.013', 'fotele.019',
            'android.007', 'android.003', 'android.001', 'android.004']
STEERING, SHIFTER = 'sweel', 'android.002'
# doors: (name, hinge x, hinge y, parts). Hinge = the front edge of each door, just inside the skin.
DOORS = [
    ('doorFL', 0.80, -0.69, ['DesireFX_ME_black_01.044', 'DesireFX_ME_d_glass_01.002', P('014'), P('001'), 'DesireFX_ME_body_01.008', 'DesireFX_ME_body_03.001']),
    ('doorFR', -0.80, -0.69, ['DesireFX_ME_black_01.051', 'DesireFX_ME_d_glass_01.006', P('006'), P('009'), 'DesireFX_ME_body_01.016', 'DesireFX_ME_body_03']),
    ('doorRL', 0.80, 0.36, ['DesireFX_ME_body_01.003', 'DesireFX_ME_d_glass_01.001', P('843'), P('004'), 'DesireFX_ME_body_01.010']),
    ('doorRR', -0.80, 0.36, ['DesireFX_ME_body_01.006', 'DesireFX_ME_d_glass_01.003', P('534'), P('008'), 'DesireFX_ME_body_01.018']),
]
WHEEL = ['wheel.016', '1k_michelin_pilot_sport', 'disc_1_07.591']
HANDLE = {'doorFL': 'DesireFX_ME_body_01.008'}

keep = set(BODY + INTERIOR + [STEERING, SHIFTER] + WHEEL + [p for d in DOORS for p in d[3]])
missing = [k for k in keep if k not in T]
if missing: raise SystemExit(f'missing parts: {missing}')
for name, t in list(T.items()):
    if name not in keep:
        for o in [t] + list(t.children_recursive): bpy.data.objects.remove(o, do_unlink=True)

# Flatten: every kept mesh straight under the scene, transforms applied (no parent chains to carry around).
def meshes(top): return [o for o in [top] + list(top.children_recursive) if o.type == 'MESH']
groups = {n: meshes(T[n]) for n in keep}
for objs in groups.values():
    for o in objs:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.objects:
    o.select_set(True)
bpy.context.view_layer.objects.active = bpy.data.objects[0]
bpy.ops.object.make_single_user(object=True, obdata=True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

def bbox(objs):
    mn = Vector((1e9,) * 3); mx = -mn
    for o in objs:
        for v in o.data.vertices:
            mn = Vector(map(min, mn, v.co)); mx = Vector(map(max, mx, v.co))
    return mn, mx

# stray pieces parked off the car in the source (bits of the body pack sit 1-3 m to the side)
for n in BODY + INTERIOR:
    for o in list(groups[n]):
        mn, mx = bbox([o])
        c = (mn + mx) / 2
        if abs(c.x) > 1.0 or not (-2.3 < c.y < 2.5) or c.z > 1.6:
            groups[n].remove(o); bpy.data.objects.remove(o, do_unlink=True)

# ---- materials: ~80 flat source materials -> a few named ones (the game tints 'paint', lights 'tail'/'brake') -------
def mat(name, col, rough, metal=0.0, alpha=1.0, emit=None):
    m = bpy.data.materials.get('vila_' + name) or bpy.data.materials.new('vila_' + name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 0.0
    m.name = name
    return m
M = {
    'paint': mat('paint', (0.36, 0.36, 0.36), 0.25, 0.45),
    'black': mat('black', (0.025, 0.025, 0.027), 0.55),
    'trim': mat('trim', (0.012, 0.012, 0.013), 0.35),
    'leather': mat('leather', (0.045, 0.045, 0.047), 0.75),
    'cloth': mat('cloth', (0.07, 0.07, 0.075), 0.95),
    'carpet': mat('carpet', (0.03, 0.03, 0.032), 1.0),
    'silver': mat('silver', (0.55, 0.56, 0.58), 0.35, 1.0),
    'chrome': mat('chrome', (0.8, 0.8, 0.82), 0.08, 1.0),
    'glass': mat('glass', (0.04, 0.05, 0.055), 0.03, 0.0, alpha=0.35),
    'lamp': mat('lamp', (0.85, 0.87, 0.9), 0.05, 0.0, alpha=0.55),
    'tail': mat('tail', (0.55, 0.02, 0.02), 0.15, 0.0, alpha=0.85, emit=(1.0, 0.05, 0.03)),
    'amber': mat('amber', (0.9, 0.35, 0.02), 0.15, 0.0, alpha=0.85),
    'tyre': mat('tyre', (0.025, 0.025, 0.025), 0.9),
    'rim': mat('rim', (0.62, 0.63, 0.65), 0.3, 1.0),
    'disc': mat('disc', (0.3, 0.3, 0.31), 0.5, 1.0),
    'mirror': mat('mirror', (0.9, 0.9, 0.9), 0.02, 1.0),
    'dial': mat('dial', (0.02, 0.02, 0.022), 0.5),
    'satin': mat('satin', (0.09, 0.09, 0.095), 0.4, 0.6),
}
def pick(src):
    n = src.name.lower()
    if 'paint' in n: return 'paint'
    if 'tire' in n: return 'tyre'
    if 'rim' in n or 'logo' in n: return 'rim'
    if 'gauges_' in n: return 'dial'
    if 'mirror' in n and 'glass' not in n: return 'mirror'
    if any(k in n for k in ('redglass', 'tailight', 'taillight', 'chmsl', 'red')): return 'tail'
    if any(k in n for k in ('orange', 'signal')): return 'amber'
    if any(k in n for k in ('lowbeam', 'highbeam', 'reverselight', 'foglight', 'glassfoggy')): return 'lamp'
    if 'glass' in n: return 'glass'
    if 'carpet' in n: return 'carpet'
    if 'leather' in n or 'salonas' in n: return 'leather'
    if any(k in n for k in ('silver', 'metalichromy', 'exhaust')): return 'silver'
    if 'chrome' in n: return 'chrome'
    if 'disc' in n: return 'disc'
    if any(k in n for k in ('glossy', 'wood', 'airbag', 'buttons', 'plastic_gauges', 'plasticgauges', 'shifter')): return 'trim'
    return 'black'
for o in bpy.data.objects:
    for i, s in enumerate(o.data.materials):
        if s is not None and not s.name.startswith('vila_') and s.name not in M:
            o.data.materials[i] = M[pick(s)]
# inside, the silver trim pieces are the dark satin strip of the 328i (bright silver read as a white slab)
for n in INTERIOR + [SHIFTER, STEERING]:
    for o in groups[n]:
        for i, m in enumerate(o.data.materials):
            if m is M['silver']: o.data.materials[i] = M['satin']
# the brake disc's own materials read as one metal
for o in groups['disc_1_07.591']:
    for i in range(len(o.data.materials)): o.data.materials[i] = M['disc']

# ---- measurements (before anything moves) -------------------------------------------------------------------------
def pca_normal(objs):
    pts = [v.co.copy() for o in objs for v in o.data.vertices]
    c = sum(pts, Vector()) / len(pts)
    C = [[0.0] * 3 for _ in range(3)]
    for p in pts:
        d = p - c
        for i in range(3):
            for j in range(3): C[i][j] += d[i] * d[j]
    m = mathutils.Matrix(C)
    # smallest-variance axis by power iteration on (trace*I - C)
    t = m[0][0] + m[1][1] + m[2][2]
    A = mathutils.Matrix.Identity(3) * t - m
    v = Vector((0.3, -0.9, 0.3))
    for _ in range(80): v = (A @ v).normalized()
    return c, v

sw_c, sw_n = pca_normal(groups[STEERING])
if sw_n.y > 0: sw_n = -sw_n            # the column points forward (-y) from the rim
mn, mx = bbox(groups[STEERING]); sw_r = max(mx.x - mn.x, mx.z - mn.z) / 2

# the economy gauge's little needle at the foot of the rev counter (it read as a second needle on the dial): out
ECO = Vector((0.282, -0.479, 0.866))
for o in groups['android.007']:
    bm = bmesh.new(); bm.from_mesh(o.data)
    dead = [f for f in bm.faces if o.data.materials[f.material_index] is not M['dial'] and (f.calc_center_median() - ECO).length < 0.016]
    if dead: bmesh.ops.delete(bm, geom=dead, context='FACES'); bm.to_mesh(o.data)
    bm.free()
# the two big dial faces (speedometer on the left, rev counter on the right): their pieces split into a left and a
# right group by x (2-means), each one's box centre in the face's plane, half its width, and its normal
pieces = []
for o in groups['android.007']:
    for p in o.data.polygons:
        if o.data.materials[p.material_index] is M['dial']:
            pieces.append((Vector(p.center), p.normal.copy() * p.area, [o.data.vertices[i].co.copy() for i in p.vertices]))
xs = sorted(c.x for c, _, _ in pieces); k = [xs[0], xs[-1]]
for _ in range(20):
    g0 = [c.x for c, _, _ in pieces if abs(c.x - k[0]) <= abs(c.x - k[1])]; g1 = [c.x for c, _, _ in pieces if abs(c.x - k[0]) > abs(c.x - k[1])]
    k = [sum(g0) / len(g0), sum(g1) / len(g1)]
dials = []
for j in (1, 0):   # +x first (the driver's left)
    grp = [(c, n, vs) for c, n, vs in pieces if (abs(c.x - k[0]) <= abs(c.x - k[1])) == (j == 0)]
    vs = [v for _, _, l in grp for v in l]
    mn = Vector(map(min, *vs)); mx = Vector(map(max, *vs))
    n = sum((n for _, n, _ in grp), Vector()).normalized()
    if n.y > 0: n = -n
    dials.append({'c': (mn + mx) / 2, 'r': (mx.x - mn.x) / 2, 'n': n})
print('DIALS', [([round(v, 3) for v in d['c']], round(d['r'], 3), [round(v, 2) for v in d['n']]) for d in dials])

seat_mn, seat_mx = bbox(groups['fotele.013'])
shift_mn, shift_mx = bbox(groups[SHIFTER])

# ---- wheels: four copies of the chosen rim + tyre + disc on the hubs ----------------------------------------------
wheel_objs = [o for n in WHEEL for o in groups[n]]
wmn, wmx = bbox([o for o in groups['1k_michelin_pilot_sport']])
tyre_c = (wmn + wmx) / 2; tyre_r = (wmz := (wmx.z - wmn.z) / 2)
# hub places: E46 saloon wheelbase 2.725 m, track 1.48 m; the axles found from the wheel arches of the body below
AX_F, AX_R, TRACK = -1.290, 1.435, 0.740
hubs = {'FL': (TRACK, AX_F), 'FR': (-TRACK, AX_F), 'RL': (TRACK, AX_R), 'RR': (-TRACK, AX_R)}
wheel_nodes = {}
for key, (x, y) in hubs.items():
    piv = bpy.data.objects.new('wheel' + key, None); bpy.context.scene.collection.objects.link(piv)
    piv.location = (x, y, tyre_r)
    for src in wheel_objs:
        o = src.copy(); o.data = src.data.copy(); bpy.context.scene.collection.objects.link(o)
        o.location = (0, 0, 0)
        # the source wheel's outer face is at +x: turn it round (180 deg about up) for the right side
        for v in o.data.vertices:
            v.co -= tyre_c
            if x < 0: v.co.x = -v.co.x; v.co.y = -v.co.y
        o.parent = piv
        o.name = f'wheel{key}_{src.name}'
    wheel_nodes[key] = piv
for o in wheel_objs: bpy.data.objects.remove(o, do_unlink=True)

# ---- doors on hinge pivots ----------------------------------------------------------------------------------------
door_info = {}
for name, hx, hy, parts in DOORS:
    objs = [o for p in parts for o in groups[p]]
    mn, mx = bbox(objs)
    piv = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(piv)
    piv.location = (hx, hy, (mn.z + mx.z) / 2)
    bpy.context.view_layer.update()   # the pivot's matrix_world, before children are parented to it
    for o in objs:
        mw = o.matrix_world.copy(); o.parent = piv; o.matrix_world = mw
    info = {'hinge': [hx, hy], 'rear': mx.y if hy < 0 else mx.y, 'z': [mn.z, mx.z]}
    if name in HANDLE:
        hmn, hmx = bbox(groups[HANDLE[name]]); info['handle'] = list((hmn + hmx) / 2)
    door_info[name] = info

# ---- steering wheel + shifter on their own pivots -----------------------------------------------------------------
st = bpy.data.objects.new('steering', None); bpy.context.scene.collection.objects.link(st)
st.location = sw_c
st.rotation_mode = 'QUATERNION'; st.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(sw_n)   # local z = column axis toward the dash
bpy.context.view_layer.update()
for o in groups[STEERING]:
    mw = o.matrix_world.copy(); o.parent = st; o.matrix_world = mw
sh = bpy.data.objects.new('shifter', None); bpy.context.scene.collection.objects.link(sh)
sh.location = ((shift_mn.x + shift_mx.x) / 2, (shift_mn.y + shift_mx.y) / 2, shift_mn.z - 0.12)
bpy.context.view_layer.update()
for o in groups[SHIFTER]:
    mw = o.matrix_world.copy(); o.parent = sh; o.matrix_world = mw

# ---- merge each static group into few meshes (fewer draw calls) ---------------------------------------------------
def join(objs, name):
    objs = [o for o in objs if o.name in bpy.data.objects]
    if not objs: return None
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = name; objs[0].data.name = name
    return objs[0]
join([o for n in BODY for o in groups[n]], 'body')
join([o for n in INTERIOR for o in groups[n]], 'interior')
bmn, bmx = bbox([bpy.data.objects['body']])   # the body's box (the centring), before a cabin bake drops the body
if CABIN:
    cards = {P(n) for n in ('014', '001', '006', '009', '843', '004', '534', '008')}
    for o in list(bpy.data.objects):
        if o.type != 'MESH': continue
        src = next((n for n, l in groups.items() if o in l), None)
        if o.name == 'body' or o.name.startswith('wheel') or (o.parent and o.parent.name.startswith('door') and src not in cards):
            bpy.data.objects.remove(o, do_unlink=True)
    for n in ('wheelFL', 'wheelFR', 'wheelRL', 'wheelRR'):
        e = bpy.data.objects.get(n)
        if e: bpy.data.objects.remove(e, do_unlink=True)

# ---- decimate the heavy meshes -------------------------------------------------------------------------------------
before = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    me = o.data
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    n = len(me.polygons)
    painted = any(m is M['paint'] for m in me.materials)
    budget = 3500 if painted else 1800
    if o.name.startswith('wheel'): budget = 1600
    if o.name == 'body': budget = 70000
    if o.name == 'interior': budget = 60000   # (cut harder, the instrument hood folded down over the dials)
    if CABIN: budget = 30000   # the inside up close: only the very heavy pieces are cut
    if n > budget:
        mod = o.modifiers.new('dec', 'DECIMATE'); mod.ratio = max(budget / n, 0.12); mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier='dec')
after = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')

# ---- centre on the body, root node with the measurements -----------------------------------------------------------
car = bpy.data.objects.new('E46', None); bpy.context.scene.collection.objects.link(car)
for o in bpy.data.objects:
    if o is not car and o.parent is None:
        mw = o.matrix_world.copy(); o.parent = car; o.matrix_world = mw
cy = (bmn.y + bmx.y) / 2
car.location = (0, -cy, 0)
def g(v, dy=True):   # blender point -> game frame (x left, y up, z forward), after the centring
    return [round(v[0], 4), round(v[2], 4), round(-(v[1] - (cy if dy else 0)), 4)]
car['vila'] = json.dumps({
    'length': round(bmx.y - bmn.y, 3), 'width': round(bmx.x - bmn.x, 3), 'height': round(bmx.z, 3),
    'tyreR': round(tyre_r, 4),
    'wheels': {k: g((x, y, tyre_r)) for k, (x, y) in hubs.items()},
    'doors': {k: {'hinge': g((v['hinge'][0], v['hinge'][1], 0))[0::2], 'z': [round(z, 3) for z in v['z']], **({'handle': g(v['handle'])} if 'handle' in v else {})} for k, v in door_info.items()},
    'seat': {'min': g(seat_mn), 'max': g(seat_mx)},
    'steering': {'c': g(sw_c), 'axis': [round(sw_n.x, 4), round(sw_n.z, 4), round(-sw_n.y, 4)], 'r': round(sw_r, 4)},
    'shifter': g(sh.location),
    'dials': [{'c': g(d['c']), 'r': round(d['r'], 4), 'n': [round(d['n'].x, 4), round(d['n'].z, 4), round(-d['n'].y, 4)]} for d in dials],
})
print('VILA', car['vila'])
print('TRIS', before, '->', after)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_extras=True, export_yup=True, export_apply=True)
