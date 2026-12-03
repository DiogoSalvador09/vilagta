# Procedural hair groom for the VILA hero (run inside build.py after the face/body edits, before materials).
# Replaces Rocketbox's flat hair panels with ~650 thin cards that follow guide paths over the scalp in three layers,
# shaded with the head's own normals so the cards read as one volume. Cards use the "opacity" material slot, whose
# texture paint.py now fills with an 8-column strand atlas (root at v=1, tip at v=0).
import bpy, bmesh, math, random
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree

def groom(me, arm):
    mw = me.matrix_world
    mats = list(me.data.materials)
    oi = [i for i, m in enumerate(mats) if 'opac' in m.name][0]
    hi = [i for i, m in enumerate(mats) if 'head' in m.name][0]
    # 1. delete the old hair panels
    bm = bmesh.new(); bm.from_mesh(me.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == oi], context='FACES')
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bm.to_mesh(me.data); bm.free(); me.data.update()
    # 2. head surface (world space) for projection
    hb = bmesh.new(); hb.from_mesh(me.data); hb.transform(mw)
    bmesh.ops.delete(hb, geom=[f for f in hb.faces if f.material_index != hi], context='FACES')
    tree = BVHTree.FromBMesh(hb)
    C = V((0.0, -0.015, 1.665))

    def surf(p, off):
        d = (p - C).normalized()
        hit = tree.ray_cast(C + d * 0.35, -d)
        if hit[0] is None:
            return None, None
        n = hit[1]
        if n.dot(d) < 0: n = -n
        return hit[0] + n * off, n

    PART = 0.028   # parting on his left
    def zend(p):
        if p.y > 0.035: return 1.585                       # back: to the nape
        if p.y > -0.045: return 1.672 if abs(p.x) > 0.06 else 1.60   # sides: to mid-ear
        return 1.735                                          # front/temples: stop well above the brows

    def flow(p, n, fringe, k):
        if fringe:
            f = V((-0.75, -0.55, -1.0))                       # forward-down, swept to his right
        else:
            side = 1 if p.x >= PART else -1
            f = V((0.55 * side, 1.0, -0.25))                  # swept back, away from the part
        f += V((math.sin(k * 1.7 + p.z * 40), math.cos(k * 2.3 + p.x * 40), 0)) * 0.18
        t = f - n * f.dot(n)
        return t.normalized() if t.length > 1e-6 else V((0, 1, 0))

    def is_scalp(r):
        if r.z < 1.62: return False
        if r.y < -0.045 and r.z < 1.80 - 0.25 * abs(r.x): return False   # forehead (hairline follows the painted one)
        if r.y < -0.02 and abs(r.x) > 0.055 and r.z < 1.745: return False   # temples
        if abs(r.x) > 0.07 and -0.05 < r.y < 0.04 and r.z < 1.70: return False  # ears
        return True


    # 2b. the solid hair volume: the scalp lifted off the head (opaque, head material, so it carries the painted
    #     near-black strand texture). Thick on top/back, tapering to nothing at the hairline, ears and nape.
    cb = bmesh.new(); cb.from_mesh(me.data)
    cb.verts.ensure_lookup_table(); cb.faces.ensure_lookup_table()
    sel = [f for f in cb.faces if f.material_index == hi and is_scalp(mw @ f.calc_center_median())]
    selv = set(v for f in sel for v in f.verts)
    # rings from the region boundary (0 = on the edge), for the taper
    edge = set(v for v in selv if any(lf not in set(sel) for lf in v.link_faces))
    ring = {v: (0 if v in edge else 99) for v in selv}
    selset = set(sel)
    for it in range(5):
        for v in selv:
            if ring[v] == 99:
                nb = [ring[e.other_vert(v)] for e in v.link_edges if e.other_vert(v) in selv]
                if nb and min(nb) == it: ring[v] = it + 1
    def thick(p):
        t = 0.010 + 0.006 * max(0.0, min(1.0, (p.z - 1.70) / 0.09))      # more on top
        if p.y > 0.0: t += 0.006 * max(0.0, min(1.0, p.y / 0.08))        # fuller at the back
        if abs(p.x) > 0.06 and p.z < 1.74: t *= 0.75                     # flatter over the ears
        return t
    taper = {0: 0.0, 1: 0.35, 2: 0.65, 3: 0.88}
    off = {}
    for v in selv:
        pw = mw @ v.co
        off[v] = thick(pw) * taper.get(ring[v], 1.0)
    for it in range(4):                                                   # smooth the lift so the shape is clean
        new = {}
        for v in selv:
            nb = [off[e.other_vert(v)] for e in v.link_edges if e.other_vert(v) in selv]
            new[v] = off[v] if ring[v] == 0 else 0.5 * off[v] + 0.5 * (sum(nb) / len(nb) if nb else off[v])
        off = new
    nrm_w = mw.to_3x3().inverted().transposed()
    ccap = bmesh.new()
    uvl_src = cb.loops.layers.uv.active
    uvl_dst = ccap.loops.layers.uv.new(me.data.uv_layers.active.name)
    dl = ccap.verts.layers.deform.verify(); sl = cb.verts.layers.deform.verify()
    vmap = {}
    for v in selv:
        pw = mw @ v.co; nw = (nrm_w @ v.normal).normalized()
        nv = ccap.verts.new(pw + nw * off[v])
        for gi, w in v[sl].items(): nv[dl][gi] = w
        vmap[v] = nv
    for f in sel:
        nf = ccap.faces.new([vmap[v] for v in f.verts])
        nf.material_index = hi; nf.smooth = True
        for la, lb in zip(f.loops, nf.loops): lb[uvl_dst].uv = la[uvl_src].uv
    capm = bpy.data.meshes.new("haircap"); ccap.to_mesh(capm)
    for m_ in mats: capm.materials.append(m_)
    capo = bpy.data.objects.new("haircap", capm); bpy.context.scene.collection.objects.link(capo)
    for g in me.vertex_groups: capo.vertex_groups.new(name=g.name)
    sub = capo.modifiers.new("sub", 'SUBSURF'); sub.levels = 2; sub.render_levels = 2
    bpy.ops.object.select_all(action='DESELECT'); capo.select_set(True); bpy.context.view_layer.objects.active = capo
    bpy.ops.object.modifier_apply(modifier="sub")
    for pl in capo.data.polygons: pl.use_smooth = True
    # cards now sit on the (smoothed) cap, not on the scalp
    cbm = bmesh.new(); cbm.from_mesh(capo.data); tree = BVHTree.FromBMesh(cbm)
    print("CAP faces", len(sel), flush=True)

    rnd = random.Random(7)
    verts, faces, uvs, nors = [], [], [], []
    layers = [(0.0025, 280, 0.016), (0.0060, 180, 0.018)]
    for li, (off, count, width) in enumerate(layers):
        made = 0; tries = 0
        while made < count and tries < count * 40:
            tries += 1
            # random direction on the upper/back half of a sphere around the head
            th = rnd.uniform(0, 2 * math.pi); zc = rnd.uniform(-0.45, 1.0)
            d = V((math.sqrt(1 - zc * zc) * math.cos(th), math.sqrt(1 - zc * zc) * math.sin(th), zc))
            r, n = surf(C + d * 0.1, 0.0)
            if r is None or not is_scalp(r): continue
            fringe = False and r.y < -0.045 and r.z > 1.755 and False
            p, n = surf(r, off)
            pts = [(p.copy(), n.copy())]; L = 0.0
            maxlen = rnd.uniform(0.05, 0.10)
            k = rnd.random() * 10
            steps = 0
            while L < maxlen and steps < 40:
                steps += 1
                t = flow(p, n, fringe, k + L * 30)
                q = p + t * 0.007
                s = L / maxlen
                q2, n2 = surf(q, off)
                if q2 is None: break
                if q2.z < zend(q2) - 0.012: break
                if (q2 - p).length < 0.002: break
                L += (q2 - p).length; p, n = q2, n2
                pts.append((p.copy(), n.copy()))
            if len(pts) < 4: continue
            col = rnd.randrange(8)
            u0, u1 = col / 8 + 0.004, (col + 1) / 8 - 0.004
            base = len(verts)
            m = len(pts)
            for j, (pp, nn) in enumerate(pts):
                tj = (pts[min(j + 1, m - 1)][0] - pts[max(j - 1, 0)][0]).normalized()
                side = nn.cross(tj).normalized() * (width * (1.9 if fringe else 1.0) * 0.5 * (1 - 0.55 * j / (m - 1)))
                verts += [pp - side, pp + side]
                v = 1 - j / (m - 1)
                uvs += [(u0, v), (u1, v)]
                nors += [nn, nn]
            for j in range(m - 1):
                a = base + 2 * j
                faces.append((a, a + 1, a + 3, a + 2))
            made += 1
        print("HAIR layer", li, "cards", made, flush=True)
    # 3. one mesh object, bound to the head bone, joined into the avatar mesh
    hm = bpy.data.meshes.new("hair")
    hm.from_pydata([tuple(v) for v in verts], [], faces)
    hm.update()
    uvl = hm.uv_layers.new(name=me.data.uv_layers.active.name)
    for poly in hm.polygons:
        for li_ in poly.loop_indices:
            uvl.data[li_].uv = uvs[hm.loops[li_].vertex_index]
    hm.materials.append(mats[oi])
    hm.normals_split_custom_set_from_vertices([tuple(n) for n in nors])
    ho = bpy.data.objects.new("hair", hm)
    bpy.context.scene.collection.objects.link(ho)
    vg = ho.vertex_groups.new(name="Bip01 Head")
    vg.add(list(range(len(verts))), 1.0, 'REPLACE')
    bpy.ops.object.select_all(action='DESELECT')
    ho.select_set(True); capo.select_set(True); me.select_set(True)
    bpy.context.view_layer.objects.active = me
    bpy.ops.object.join()
    print("HAIR verts", len(verts))
