"""Re-import a baked module's FBX files and check them. Usage: python3 tools/check_game.py GauntletController

Exits with an error if anything fails. Needs Blender's Python (pip install -r requirements.txt).
"""
import bpy  # must come first: it makes bmesh and mathutils importable
import bmesh
import math
import sys
from pathlib import Path

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform

NAME = sys.argv[1]
OUT = Path(__file__).resolve().parent.parent.parent / 'game' / NAME
GRID = 1024
# LOD0 triangle limits. With both sides of the paired parts the whole suit stays near 33,000 (target 35,000 to 45,000).
BUDGET = {'PowerPack': 4600, 'ChestCarapace': 2600, 'ShoulderYoke': 2300, 'Pauldron': 850, 'SensorPod': 1150, 'UpperArmLame': 800,
          'WaistBellows': 1100, 'HipBelt': 1150, 'ThighBrace': 2350, 'ShinGuard': 3100, 'BootRig': 1050, 'ArmConduit': 600,
          'GauntletController': 1500, 'ToolBracer': 1550}
SHARE = [1, .62, .42]             # each LOD's limit as a share of LOD0
bad = []

# the module as designed, and the mannequin wearing it, if export_game.js has been run
target, body = None, None
src = Path(__file__).resolve().parent / '.cache' / 'game' / f'{NAME}.glb'
if src.exists():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(src))
    verts, faces = [], []
    for o in bpy.data.objects:
        if o.name == 'LOW':
            c = np.array([o.matrix_world @ v.co for v in o.data.vertices])
            target = (c.min(0), c.max(0))
        elif o.name.startswith('BODY_'):
            k = len(verts)
            verts += [tuple(o.matrix_world @ v.co) for v in o.data.vertices]
            faces += [tuple(k + i for i in p.vertices) for p in o.data.polygons]
    body = BVHTree.FromPolygons(verts, faces)


def inside_out(tree, centre, size):
    """Share of the visible surface, from 60 directions, that shows its back. Unreal draws those as holes."""
    seen = back = 0
    half = size * .6
    for i in range(60):
        z = 1 - 2 * (i + .5) / 60
        r = math.sqrt(1 - z * z)
        d = Vector((r * math.cos(i * 2.39996), r * math.sin(i * 2.39996), z))
        u = d.orthogonal().normalized()
        w = d.cross(u)
        for a in np.linspace(-half, half, 81):
            for b in np.linspace(-half, half, 81):
                p = centre - d * 3 + u * a + w * b
                _, n, _, dist = tree.ray_cast(p, d, 6)
                if n is None or (body and (body.ray_cast(p, d, 6)[3] or 9) < dist):
                    continue
                seen += 1
                back += n.dot(d) > 0
    return back / max(1, seen)


def expect(ok, text):
    print(('  ok    ' if ok else '  FAIL  ') + text)
    if not ok:
        bad.append(text)


def surface(o):
    """Triangles in world space with their UVs, plus the connected piece each belongs to."""
    me, uv = o.data, o.data.uv_layers[0].data
    root = list(range(len(me.vertices)))

    def find(i):
        while root[i] != i:
            root[i] = root[root[i]]
            i = root[i]
        return i
    for e in me.edges:
        root[find(e.vertices[0])] = find(e.vertices[1])
    co = [o.matrix_world @ v.co for v in me.vertices]
    return [([co[i] for i in p.vertices], [Vector((*uv[k].uv, 0)) for k in p.loop_indices], find(p.vertices[0])) for p in me.polygons]


def colour(uv):
    return paint[min(len(paint) - 1, max(0, int(uv[1] * len(paint)))), min(len(paint) - 1, max(0, int(uv[0] * len(paint))))]


def worst_piece(tris):
    """Largest share of any one piece whose colour matches nothing nearby on the same piece of LOD0."""
    def boxes(ts):
        out = {}
        for co, _, k in ts:
            out.setdefault(k, []).extend(co)
        return {k: np.concatenate([np.min(v, 0), np.max(v, 0)]) for k, v in out.items()}
    base = boxes(first)
    same = {k: min(base, key=lambda q: np.abs(base[q] - b).sum()) for k, b in boxes(tris).items()}
    trees = {}
    for q in base:
        own = [t for t in first if t[2] == q]
        trees[q] = own, BVHTree.FromPolygons([c for t in own for c in t[0]], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(own))])
    total, bad = {}, {}
    for co, uv, piece in tris:
        n = (co[1] - co[0]).cross(co[2] - co[0])
        own, tree = trees[same[piece]]
        off = 0
        for i in range(8):
            for j in range(8 - i):
                u, v = (i + 1 / 3) / 8, (j + 1 / 3) / 8
                p = co[0] + (co[1] - co[0]) * u + (co[2] - co[0]) * v
                c = colour(uv[0] + (uv[1] - uv[0]) * u + (uv[2] - uv[0]) * v)
                near = [h for h in tree.find_nearest_range(p, .006) if h[1].dot(n) > 0]
                off += bool(near) and min(np.abs(colour(barycentric_transform(h[0], *own[h[2]][0], *own[h[2]][1])) - c).max() for h in near) > .25
        total[piece] = total.get(piece, 0) + n.length
        bad[piece] = bad.get(piece, 0) + n.length * off / 36
    return max(bad[k] / max(total[k], 1e-12) for k in total)


bounds, lod0, first = [], 0, None
for lod in range(3):
    f = OUT / f'SM_PS1_{NAME}_LOD{lod}.fbx'
    print(f.name)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(f))
    obs = list(bpy.data.objects)
    expect(len(obs) == 1 and obs[0].type == 'MESH' and obs[0].name == f.stem, 'one mesh, named like the file')
    o = obs[0]
    me = o.data
    co = np.array([o.matrix_world @ v.co for v in me.vertices])
    bounds.append((co.min(0), co.max(0)))
    d = co.max(0) - co.min(0)
    print(f'        {len(me.polygons)} triangles, {d[0] * 100:.1f} x {d[1] * 100:.1f} x {d[2] * 100:.1f} cm')
    n = len(me.polygons)
    lod0 = lod0 or n
    cap = BUDGET.get(NAME, 5000) if lod == 0 else int(lod0 * SHARE[lod])
    expect(n <= cap, f'within the {cap:,} triangle limit')
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.transform(o.matrix_world)
    bm.normal_update()
    expect(all(len(e.link_faces) < 3 for e in bm.edges), 'no edge shared by three or more faces')
    expect(all(e.is_contiguous for e in bm.edges if len(e.link_faces) == 2), 'neighbouring faces point the same way')
    expect(all(f.calc_area() > 1e-9 for f in bm.faces) and all(v.link_faces for v in bm.verts), 'no zero-area faces or stray points')
    back = inside_out(BVHTree.FromBMesh(bm), Vector(((co.min(0) + co.max(0)) / 2).tolist()), float(np.linalg.norm(d)))
    expect(back < .0005, f'no inside-out surface visible ({back * 100:.2f}%)')
    bm.free()
    tris = surface(o)
    if first is None:
        first = tris
        im = bpy.data.images.load(str(OUT / f'T_PS1_{NAME}_BC.png'))
        paint = np.empty(im.size[0] * im.size[1] * 4, np.float32)
        im.pixels.foreach_get(paint)
        paint = paint.reshape(im.size[1], im.size[0], 4)[..., :3]
    else:
        slip = worst_piece(tris)
        expect(slip < .01, f'no piece shows another piece\'s texture (worst {slip * 100:.1f}%)')
    expect(not o.modifiers, 'no leftover modifiers')
    expect(o.matrix_world.translation.length < 1e-6, 'origin kept on the joint')
    expect(len(me.materials) == 1, 'one material slot')
    expect(all(len(p.vertices) == 3 for p in me.polygons), 'triangulated')
    expect(len(me.uv_layers) == 1, 'one UV set')
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers[0].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 3, 2)
    expect(uv.min() >= 0 and uv.max() <= 1, 'UVs inside 0 to 1')
    hits = np.zeros((GRID, GRID), np.uint8)
    for t in uv * GRID:               # count how many triangles cover each pixel centre
        a, b, c = t
        area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(area) < 1e-6:
            continue
        x0, y0 = np.floor(t.min(0)).astype(int).clip(0, GRID - 1)
        x1, y1 = np.ceil(t.max(0)).astype(int).clip(0, GRID - 1)
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        w0 = ((b[0] - X) * (c[1] - Y) - (b[1] - Y) * (c[0] - X)) / area
        w1 = ((c[0] - X) * (a[1] - Y) - (c[1] - Y) * (a[0] - X)) / area
        hits[y0:y1 + 1, x0:x1 + 1] += (w0 > 1e-4) & (w1 > 1e-4) & (1 - w0 - w1 > 1e-4)
    over = (hits > 1).sum() / max(1, (hits > 0).sum())
    print(f'        {(hits > 0).mean() * 100:.0f}% of the texture used, {over * 100:.2f}% overlapping')
    expect(over < (.002 if lod == 0 else .02), 'no meaningful UV overlap')
drift = max(np.abs(np.array(b) - np.array(bounds[0])).max() for b in bounds)
expect(drift < .006, f'LODs match in size (largest difference {drift * 1000:.1f} mm)')
if target:
    off = max(np.abs(bounds[0][i] - target[i]).max() for i in (0, 1))
    expect(off < .001, f'same size and position as the design ({off * 1000:.2f} mm off)')
for s in ('BC', 'N', 'ORM', 'E'):
    p = OUT / f'T_PS1_{NAME}_{s}.png'
    im = bpy.data.images.load(str(p))
    w, h = im.size
    expect(w == h and w & (w - 1) == 0, f'{p.name} {w} x {h}')
sys.exit(1 if bad else 0)
