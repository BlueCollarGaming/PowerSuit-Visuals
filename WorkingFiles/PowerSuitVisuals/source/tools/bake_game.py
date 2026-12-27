"""Bake a module's full-detail mesh onto its game mesh and export it for Unreal.

Usage: python3 tools/bake_game.py GauntletController [--size 2048] [--preview]
Needs Blender's Python (pip install -r requirements.txt). Run tools/export_game.js for the module first.

Writes to ../game/<module>/:
  SM_PS1_<module>_LOD0..2.fbx   one material slot, shared UVs; paired modules get _L and _R files that share textures.
                                See-through glass goes in a second slot, M_PS1_Glass
  T_PS1_<module>_BC / _N / _ORM / _E.png
      BC base colour (sRGB), N normal (DirectX green), ORM occlusion-roughness-metallic, E emissive (sRGB)
  SM_PS1_<module>.blend         the same meshes with the textures applied
"""
import argparse
import math
from pathlib import Path

import bpy  # must come first: it makes bmesh and mathutils importable
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument('module')
ap.add_argument('--size', type=int, default=2048)
ap.add_argument('--threads', type=int, default=0, help='CPU threads to use, 0 for all; set it when baking several modules at once')
ap.add_argument('--preview', action='store_true', help='render full detail and game mesh side by side')
args = ap.parse_args()
NAME, SIZE = args.module, args.size
OUT = HERE.parent.parent / 'game' / NAME
OUT.mkdir(parents=True, exist_ok=True)
PAIRED = {'Pauldron', 'UpperArmLame', 'ThighBrace', 'ShinGuard', 'BootRig'}
GAP = 12 / 2048                  # space between UV islands: 12 px at 2K. Fixed, so every bake size gets the same layout
FLOOR = 20                       # no separate piece is simplified below this, or thin parts collapse
LODS = [1.0, 0.55, 0.28]         # share of LOD0 triangles
DRIFT = [0, 0.003, 0.007]        # metres each LOD's surface may move from LOD0
TINY = [0, 0, 0.02]              # metres; pieces smaller than this are left out of that LOD
CAGE, REACH = 0.012, 0.030       # metres: how far detail may stand proud of the game mesh, and total ray length

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.unit_settings.system = 'METRIC'
if args.threads:
    sc.render.threads_mode, sc.render.threads = 'FIXED', args.threads
bpy.ops.import_scene.gltf(filepath=str(HERE / '.cache' / 'game' / f'{NAME}.glb'))
high, low = bpy.data.objects['HIGH'], bpy.data.objects['LOW']
body_v, body_t = [], []
for o in list(bpy.data.objects):
    if o.name.startswith('BODY_'):
        base = len(body_v)
        body_v += [tuple(o.matrix_world @ v.co) for v in o.data.vertices]
        body_t += [tuple(base + i for i in p.vertices) for p in o.data.polygons]
    if o not in (high, low):
        bpy.data.objects.remove(o)
body = BVHTree.FromPolygons(body_v, body_t)


def only(*objs):
    bpy.context.view_layer.update()  # drops objects deleted since the last refresh
    for o in sc.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[-1]


def pieces(me):
    a = np.empty(len(me.vertices), np.float32)
    me.attributes['_PIECE'].data.foreach_get('value', a)
    return np.rint(a).astype(int)


def coords(me):
    a = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


# see-through pieces: they hide nothing, cast no baked shadow, and need their own material
hp0 = pieces(high.data)
GLASS = {int(hp0[p.vertices[0]]) for p in high.data.polygons if high.data.materials[p.material_index].name == 'Glass_Amber'}

# ---- game mesh: weld inside each piece, unwrap, then keep hard edges only where the UVs are split ----
bm = bmesh.new()
bm.from_mesh(low.data)
lay = bm.verts.layers.float['_PIECE']
groups = {}
for v in bm.verts:
    groups.setdefault(round(v[lay]), []).append(v)
for vs in groups.values():
    bmesh.ops.remove_doubles(bm, verts=vs, dist=1e-6)
bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
bmesh.ops.triangulate(bm, faces=bm.faces)
# faces sealed inside other pieces are never seen: remove them
bm.verts.index_update()
solid = [[v.index for v in f.verts] for f in bm.faces if round(f.verts[0][lay]) not in GLASS]
shell = BVHTree.FromPolygons([v.co.copy() for v in bm.verts], solid)
RAYS = []
for i in range(40):              # even spread over a hemisphere
    z = (i + .5) / 40
    a, r = i * 2.39996, math.sqrt(1 - z * z)
    RAYS.append(Vector((r * math.cos(a), r * math.sin(a), z)))


def openness(f, blockers):
    a, b, c = (v.co for v in f.verts)
    n = max(2, min(7, int(math.sqrt(f.calc_area()) / .004) + 1))
    q = f.normal.to_track_quat('Z', 'Y')
    seen = total = 0
    for i in range(n):
        for j in range(n - i):
            u, v = (i + 1 / 3) / n, (j + 1 / 3) / n
            p = a + (b - a) * u + (c - a) * v + f.normal * 3e-4
            for d in RAYS:
                w = q @ d
                total += 1
                seen += not any(t.ray_cast(p, w, 2.0)[0] for t in blockers)
    return seen / total


bm.faces.ensure_lookup_table()
before = len(bm.faces)


def visible(f):
    """True as soon as any point on the face, sampled every 1.2 mm right up to its edges, sees out."""
    a, b, c = (v.co for v in f.verts)
    mid = (a + b + c) / 3
    a, b, c = (p + (mid - p) * .01 for p in (a, b, c))
    n = max(2, min(60, math.ceil(max((b - a).length, (c - a).length, (c - b).length) / .0012)))
    q = f.normal.to_track_quat('Z', 'Y')
    dirs = [q @ d for d in RAYS]
    for i in range(n + 1):
        for j in range(n + 1 - i):
            p = a + (b - a) * (i / n) + (c - a) * (j / n) + f.normal * 1e-4
            if any(shell.ray_cast(p, d, 2.0)[0] is None for d in dirs):
                return True
    return False


sealed = [f for f in bm.faces if round(f.verts[0][lay]) not in GLASS and not visible(f)]
bmesh.ops.delete(bm, geom=sealed, context='FACES')
print(f'{NAME}: removed {len(sealed)} sealed faces of {before}')
bm.to_mesh(low.data)
bm.free()
me = low.data
for n in ('custom_normal', 'sharp_face', 'sharp_edge'):
    if n in me.attributes:
        me.attributes.remove(me.attributes[n])
while me.uv_layers:
    me.uv_layers.remove(me.uv_layers[0])
me.uv_layers.new(name='UVMap')
only(low)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.0, area_weight=0.6)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
bm = bmesh.new()
bm.from_mesh(me)
uv = bm.loops.layers.uv.active


def joined(e):
    if len(e.link_loops) != 2:
        return False
    a, b = e.link_loops
    return (a[uv].uv - b.link_loop_next[uv].uv).length < 1e-5 and (a.link_loop_next[uv].uv - b[uv].uv).length < 1e-5


# islands that only face the body get less texture
done, small = set(), 0
for f in bm.faces:
    if f in done:
        continue
    isle, todo = [], [f]
    done.add(f)
    while todo:
        g = todo.pop()
        isle.append(g)
        for e in g.edges:
            if joined(e):
                for h in e.link_faces:
                    if h not in done:
                        done.add(h)
                        todo.append(h)
    size = sum(g.calc_area() for g in isle)
    if sum(openness(g, [shell, body]) * g.calc_area() for g in isle) < .10 * size:
        small += 1
        mid = sum((l[uv].uv for g in isle for l in g.loops), Vector((0, 0))) / sum(len(g.loops) for g in isle)
        for g in isle:
            for l in g.loops:
                l[uv].uv = mid + (l[uv].uv - mid) * .4
bm.to_mesh(me)
bm.free()
print(f'{NAME}: {small} body-facing UV islands shrunk')
only(low)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=GAP)
bpy.ops.object.mode_set(mode='OBJECT')
bm = bmesh.new()
bm.from_mesh(me)
uv = bm.loops.layers.uv.active
for f in bm.faces:
    f.smooth = True
for e in bm.edges:
    split = not joined(e)
    e.smooth = not (split and (len(e.link_faces) != 2 or e.calc_face_angle(0) > math.radians(28)))
bm.to_mesh(me)
bm.free()

# ---- match every full-detail piece to the game piece it belongs to; loose detail goes to the nearest one ----
lp, hp = pieces(low.data), pieces(high.data)
lc, hc = coords(low.data), coords(high.data)
kept = sorted(set(lp))
tris = np.array([p.vertices[:] for p in low.data.polygons])
trees = {k: BVHTree.FromPolygons(lc.tolist(), tris[lp[tris[:, 0]] == k].tolist()) for k in kept}
owner, detail = {}, 0
for k in sorted(set(hp)):
    if k in trees:
        owner[k] = k
        continue
    pts = [Vector(p) for p in hc[hp == k]]
    owner[k] = min(kept, key=lambda q: sum(trees[q].find_nearest(p)[3] for p in pts) / len(pts))
    detail += 1
print(f'{NAME}: {len(kept)} game pieces, {detail} detail pieces baked onto them')

# ---- full-detail materials rebuilt as flat channel outputs, so each map is one emission bake ----
WEAR = {'Paint_Orange': (.54, (.17, .17, .18), .7), 'Paint_Orange_Light': (.4, (.20, .20, .21), .7),
        'Steel_Gunmetal': (.55, (.30, .315, .34), .95), 'Steel_Spring': (.3, (.5, .52, .55), 1.), 'Ceramic_White': (.42, (.24, .245, .25), .2)}
switch = []                      # (emission node, {channel: socket}) per material


def build(mat):
    nt = mat.node_tree
    L, N = nt.links.new, nt.nodes.new
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    tex = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)

    def val(x):
        n = N('ShaderNodeValue')
        n.outputs[0].default_value = x
        return n.outputs[0]

    def rgb(c):
        n = N('ShaderNodeRGB')
        n.outputs[0].default_value = (*c[:3], 1)
        return n.outputs[0]

    def m(op, *xs):
        n = N('ShaderNodeMath')
        n.operation = op
        for i, x in enumerate(xs):
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                L(x, n.inputs[i])
        return n.outputs[0]

    def mix(f, a, c):
        n = N('ShaderNodeMix')
        n.data_type = 'RGBA'
        L(f, n.inputs[0]); L(a, n.inputs[6]); L(c, n.inputs[7])
        return n.outputs[2]

    base = tex.outputs['Color'] if tex else rgb(b.inputs['Base Color'].default_value)
    rough, metal = val(b.inputs['Roughness'].default_value), val(b.inputs['Metallic'].default_value)
    ec, es = b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value
    emit = rgb([min(1, c * es) for c in ec[:3]] if es else (0, 0, 0))
    if mat.name in WEAR:
        amt, chip_c, chip_m = WEAR[mat.name]
        pos = N('ShaderNodeAttribute'); pos.attribute_name = 'BakePos'
        wear = N('ShaderNodeAttribute'); wear.attribute_name = '_WEAR'
        wear = wear.outputs['Fac']

        def noise(scale):
            n = N('ShaderNodeTexNoise')
            n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = scale, 0
            L(pos.outputs['Vector'], n.inputs['Vector'])
            return m('ADD', m('MULTIPLY', m('SUBTRACT', n.outputs[0], .5), 1.6), .5)
        a = noise(14)
        fine = m('ADD', m('MULTIPLY', noise(95), .6), m('MULTIPLY', noise(230), .4))
        x = m('SUBTRACT', m('ADD', m('MULTIPLY', m('MULTIPLY', wear, amt), m('ADD', m('MULTIPLY', a, .95), .2)), m('MULTIPLY', fine, .4)), .04)
        chip = N('ShaderNodeMapRange')
        chip.interpolation_type = 'SMOOTHSTEP'
        L(x, chip.inputs['Value'])
        chip.inputs['From Min'].default_value, chip.inputs['From Max'].default_value = .60, .68
        chip = m('MULTIPLY', chip.outputs[0], m('GREATER_THAN', wear, .02))
        shade = N('ShaderNodeVectorMath'); shade.operation = 'SCALE'
        L(base, shade.inputs[0])
        L(m('MULTIPLY', m('ADD', m('MULTIPLY', a, .13), .93), m('ADD', m('MULTIPLY', wear, .0875), 1)), shade.inputs['Scale'])
        base = mix(chip, shade.outputs[0], rgb(chip_c))
        inv = m('SUBTRACT', 1, chip)
        rough = m('ADD', m('MULTIPLY', m('MULTIPLY', rough, m('ADD', m('MULTIPLY', a, .36), .82)), inv), m('MULTIPLY', chip, .42))
        metal = m('ADD', m('MULTIPLY', metal, inv), m('MULTIPLY', chip, chip_m))
    em = N('ShaderNodeEmission')
    switch.append((nt, em, {'BC': base, 'R': rough, 'M': metal, 'E': emit}, out, b))


for mat in high.data.materials:
    build(mat)
bp = high.data.attributes.new('BakePos', 'FLOAT_VECTOR', 'POINT')
bp.data.foreach_set('vector', hc.ravel())


def channel(ch):
    for nt, em, socks, out, b in switch:
        src = b.outputs[0] if ch is None else em.outputs[0]
        if ch:
            nt.links.new(socks[ch], em.inputs['Color'])
        nt.links.new(src, out.inputs['Surface'])


# ---- bake: pieces are moved apart so neighbours cannot bleed into each other ----
game_mat = bpy.data.materials.new(f'M_PS1_{NAME}')
low.data.materials.clear()
low.data.materials.append(game_mat)
if GLASS:
    low.data.materials.append(bpy.data.materials.new('M_PS1_Glass'))
low.data.polygons.foreach_set('material_index', [int(lp[p.vertices[0]] in GLASS) for p in low.data.polygons])
targets = []
for mat in low.data.materials:
    targets.append(mat.node_tree.nodes.new('ShaderNodeTexImage'))
    mat.node_tree.nodes.active = targets[-1]
nt = game_mat.node_tree
slot = {k: i for i, k in enumerate(kept)}


def spread(on, away=0):
    for o, c, p, q in ((low, lc, [slot[k] for k in lp], lp), (high, hc, [slot[owner[k]] for k in hp], hp)):
        c = c.copy()
        if on:
            c[:, 0] += np.array(p)
        else:
            c[np.isin(q, list(GLASS)), 0] += away
        o.data.vertices.foreach_set('co', c.ravel())
        o.data.update()


sc.render.engine = 'CYCLES'
sc.cycles.use_denoising = False
bk = sc.render.bake
bk.use_selected_to_active, bk.margin, bk.use_clear = True, SIZE // 8, True
bk.cage_extrusion, bk.max_ray_distance = CAGE, REACH
bk.normal_space, bk.normal_r, bk.normal_g, bk.normal_b = 'TANGENT', 'POS_X', 'NEG_Y', 'POS_Z'


def bake(tag, kind, samples, srgb=False):
    im = bpy.data.images.new(tag, SIZE, SIZE, alpha=False, float_buffer=False)
    im.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    for t in targets:
        t.image = im
    sc.cycles.samples = samples
    only(high, low)
    bpy.ops.object.bake(type=kind)
    a = np.empty(SIZE * SIZE * 4, np.float32)
    im.pixels.foreach_get(a)
    return im, a.reshape(-1, 4)


def save(im, suffix):
    im.filepath_raw = str(OUT / f'T_PS1_{NAME}_{suffix}.png')
    im.file_format = 'PNG'
    im.name = f'T_PS1_{NAME}_{suffix}'
    im.save()
    return im


spread(True)
channel(None)
n_im = save(bake('N', 'NORMAL', 8)[0], 'N')
channel('BC'); bc_im = save(bake('BC', 'EMIT', 4, True)[0], 'BC')
channel('E'); e_im = save(bake('E', 'EMIT', 4, True)[0], 'E')
channel('R'); _, r = bake('R', 'EMIT', 4)
channel('M'); _, mt = bake('M', 'EMIT', 4)
spread(False, away=50)           # shadows are baked in place, with the glass out of the way
channel(None)
bk.cage_extrusion = 0.008
sc.world = bpy.data.worlds.new('AO')
_, ao = bake('AO', 'AO', 48)
spread(False)
orm = np.ones_like(r)
orm[:, 0], orm[:, 1], orm[:, 2] = ao[:, 0], r[:, 0], mt[:, 0]
o_im = bpy.data.images.new('ORM', SIZE, SIZE, alpha=False)
o_im.colorspace_settings.name = 'Non-Color'
o_im.pixels.foreach_set(orm.ravel())
save(o_im, 'ORM')

# ---- game material, wired from the shipped files so the preview tests exactly what Unreal will get ----
nt.nodes.clear()
N, L = nt.nodes.new, nt.links.new
out, b = N('ShaderNodeOutputMaterial'), N('ShaderNodeBsdfPrincipled')
L(b.outputs[0], out.inputs[0])


def img(i):
    n = N('ShaderNodeTexImage')
    n.image = i
    return n.outputs[0]


def sep(s):
    n = N('ShaderNodeSeparateColor')
    L(s, n.inputs[0])
    return n.outputs


L(img(bc_im), b.inputs['Base Color'])
ch = sep(img(o_im))
L(ch[1], b.inputs['Roughness']); L(ch[2], b.inputs['Metallic'])
L(img(e_im), b.inputs['Emission Color'])
b.inputs['Emission Strength'].default_value = 1
ns = sep(img(n_im))              # flip green back for Blender only
flip = N('ShaderNodeMath'); flip.operation = 'SUBTRACT'; flip.inputs[0].default_value = 1
L(ns[1], flip.inputs[1])
join, nm = N('ShaderNodeCombineColor'), N('ShaderNodeNormalMap')
L(ns[0], join.inputs[0]); L(flip.outputs[0], join.inputs[1]); L(ns[2], join.inputs[2])
L(join.outputs[0], nm.inputs['Color']); L(nm.outputs[0], b.inputs['Normal'])

if GLASS:                        # stand-in; Unreal needs a translucent material here
    g = low.data.materials[1].node_tree
    g.nodes.clear()
    go, gb = g.nodes.new('ShaderNodeOutputMaterial'), g.nodes.new('ShaderNodeBsdfPrincipled')
    g.links.new(gb.outputs[0], go.inputs[0])
    gb.inputs['Base Color'].default_value, gb.inputs['Roughness'].default_value, gb.inputs['Alpha'].default_value = (1, .527, .07, 1), .05, .26

# ---- LODs ----
for n in ('_PIECE', '_WEAR'):
    if n in low.data.attributes:
        low.data.attributes.remove(low.data.attributes[n])


def uv_corners(me):
    uv = me.uv_layers[0].data
    return [[Vector((*uv[k].uv, 0)) for k in p.loop_indices] for p in me.polygons]


def strayed(me, piece, atlas, owner_of):
    """Share of the surface that reads another piece's texture: simplifying can drag a face across a UV seam."""
    total = bad = 0
    for p, uv in zip(me.polygons, uv_corners(me)):
        off = 0
        for i in range(8):
            for j in range(8 - i):
                q = uv[0] + (uv[1] - uv[0]) * ((i + 1 / 3) / 8) + (uv[2] - uv[0]) * ((j + 1 / 3) / 8)
                off += owner_of[atlas.find_nearest(q)[2]] != piece
        total += p.area
        bad += p.area * off / 36
    return bad / max(total, 1e-12)


def misshapen(res, full, ref, tol):
    """True if the simplified piece strays from the original's surface, turns inside out, or loses part of it."""
    def off(tris, tree, reach):
        total = bad = 0
        for co in tris:
            n = (co[1] - co[0]).cross(co[2] - co[0])
            for u, v in ((1 / 3, 1 / 3), (.1, .1), (.8, .1), (.1, .8)):
                p = co[0] + (co[1] - co[0]) * u + (co[2] - co[0]) * v
                total += n.length
                bad += n.length * (not any(h[1].dot(n) > .1 * n.length for h in tree.find_nearest_range(p, reach)))
        return bad / max(total, 1e-12)
    tris = [[res.vertices[i].co.copy() for i in p.vertices] for p in res.polygons]
    if not tris or off(tris, ref, tol) > .005:
        return True
    tree = BVHTree.FromPolygons([c for t in tris for c in t], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(tris))])
    return off(full, tree, tol * 1.5) > .02


def simplified(src, ratio, name, tol, tiny):
    """Decimate each connected piece on its own, keeping enough of it that its shape and texture survive."""
    bm = bmesh.new()
    bm.from_mesh(src.data)
    part, count = {}, []
    for v in bm.verts:
        if v in part:
            continue
        part[v], todo, faces = len(count), [v], set()
        while todo:
            u = todo.pop()
            faces.update(u.link_faces)
            for e in u.link_edges:
                w = e.other_vert(u)
                if w not in part:
                    part[w] = len(count)
                    todo.append(w)
        count.append(len(faces))
    ids = [part[v] for v in bm.verts]
    uv = uv_corners(src.data)
    atlas = BVHTree.FromPolygons([c for t in uv for c in t], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(uv))])
    owner_of = [ids[p.vertices[0]] for p in src.data.polygons]
    bm.free()
    out = bmesh.new()
    for k, n in enumerate(count):
        one = bmesh.new()
        one.from_mesh(src.data)
        bmesh.ops.delete(one, geom=[v for v, q in zip(list(one.verts), ids) if q != k], context='VERTS')
        me = src.data.copy()
        one.to_mesh(me)
        one.free()
        box = coords(me)
        if (box.max(0) - box.min(0)).max() < tiny:
            bpy.data.meshes.remove(me)
            continue
        full = [[me.vertices[i].co.copy() for i in p.vertices] for p in me.polygons]
        ref = BVHTree.FromPolygons([c for t in full for c in t], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(full))])
        tmp = bpy.data.objects.new('piece', me)
        sc.collection.objects.link(tmp)
        d = tmp.modifiers.new('lod', 'DECIMATE')
        d.use_collapse_triangulate = True
        want = max(ratio, FLOOR / n)
        while True:
            d.ratio = min(1, want)
            res = tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
            if want >= 1 or (strayed(res, k, atlas, owner_of) < .001 and not misshapen(res, full, ref, tol)):
                break
            want *= 1.2
        out.from_mesh(res)
        bpy.data.objects.remove(tmp)
        bpy.data.meshes.remove(me)
    bmesh.ops.delete(out, geom=[f for f in out.faces if f.calc_area() < 1e-9], context='FACES')
    bmesh.ops.delete(out, geom=[v for v in out.verts if not v.link_faces], context='VERTS')
    me = src.data.copy()
    out.to_mesh(me)
    out.free()
    o = bpy.data.objects.new(name, me)
    me.name = name
    sc.collection.objects.link(o)
    return o


def mirrored(src, name):
    bm = bmesh.new()
    bm.from_mesh(src.data)
    for v in bm.verts:
        v.co.x = -v.co.x
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = src.data.copy()
    bm.to_mesh(me)
    bm.free()
    me.name = name
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    return o


SIDE = '_L' if NAME in PAIRED else ''
low.name = low.data.name = f'SM_PS1_{NAME}{SIDE}_LOD0'
lods = [low]
for i, ratio in enumerate(LODS[1:], 1):
    lods.append(simplified(low, ratio, f'SM_PS1_{NAME}{SIDE}_LOD{i}', DRIFT[i], TINY[i]))
right = [mirrored(o, o.name.replace('_L_LOD', '_R_LOD')) for o in lods] if SIDE else []
for o in lods + right:
    only(o)
    bpy.ops.export_scene.fbx(filepath=str(OUT / f'{o.name}.fbx'), use_selection=True, object_types={'MESH'}, mesh_smooth_type='FACE',
                             use_tspace=True, axis_forward='-Z', axis_up='Y', bake_anim=False, path_mode='STRIP')
    print(o.name, len(o.data.polygons), 'triangles')

if args.preview:
    w = sc.world
    w.color = (.35, .37, .40)
    for loc, e, s in (((.6, -.5, .7), 9, .5), ((-.7, -.4, .2), 4, .6), ((0, .8, .5), 6, .5)):
        ld = bpy.data.lights.new('L', 'AREA'); ld.energy, ld.size = e, s
        lo = bpy.data.objects.new('L', ld); sc.collection.objects.link(lo)
        lo.location = loc; lo.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    mid = Vector(((lc.min(0) + lc.max(0)) / 2).tolist())
    span = float(np.linalg.norm(lc.max(0) - lc.min(0)))
    cd = bpy.data.cameras.new('C'); cam = bpy.data.objects.new('C', cd); sc.collection.objects.link(cam); sc.camera = cam
    cd.lens = 70
    sc.render.resolution_x = sc.render.resolution_y = 700
    sc.cycles.samples = 16
    sc.view_settings.view_transform = 'Standard'
    prev = HERE / '.cache' / 'game'
    for o in right:
        o.hide_render = True
    for vn, d in (('a', (1, -1, .55)), ('b', (-1, .8, .3)), ('c', (.9, .15, -.5))):
        cam.location = mid + Vector(d).normalized() * span * 2.5
        cam.rotation_euler = (mid - cam.location).to_track_quat('-Z', 'Y').to_euler()
        for o in (high, lods[0], lods[2]):
            for q in [high] + lods:
                q.hide_render = q is not o
            sc.render.filepath = str(prev / f'{NAME}_{vn}_{"HIGH" if o is high else o.name[-4:]}.png')
            bpy.ops.render.render(write_still=True)
    for o in list(bpy.data.objects):
        if o.type in ('LIGHT', 'CAMERA'):
            bpy.data.objects.remove(o)

bpy.data.objects.remove(high)
for i, o in enumerate(lods):
    o.hide_render = False
    o.location.x = i * 0.3
for i, o in enumerate(right):
    o.hide_render = False
    o.location = (i * 0.3, 0.6, 0)
bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / f'SM_PS1_{NAME}.blend'), compress=True, relative_remap=True)
