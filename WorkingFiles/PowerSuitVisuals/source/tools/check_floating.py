"""List pieces that touch nothing else in their module. Needs Blender's Python; run tools/export_game.js first."""
import bpy
import sys
from pathlib import Path

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

# Groups that are meant to be separate: held by the body or by another module.
EXPECTED = {'BootRig': 'toe cap, strap and heel cradle each sit on the boot', 'ShoulderYoke': 'left and right yokes join at the pack',
            'WaistBellows': 'rings are sewn to the undersuit'}
GAP = 0.0006  # metres; anything further away than this is not attached
found = 0
for f in sorted((Path(__file__).resolve().parent / '.cache' / 'game').glob('*.glb')):
    if len(sys.argv) > 1 and f.stem not in sys.argv[1:]:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(f))
    me = bpy.data.objects['HIGH'].data
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    pc = np.empty(len(me.vertices), np.float32); me.attributes['_PIECE'].data.foreach_get('value', pc); pc = np.rint(pc).astype(int)
    tri = np.array([p.vertices[:] for p in me.polygons]); own = pc[tri[:, 0]]
    ids = sorted(set(own)); T, V, lo, hi = {}, {}, {}, {}
    for k in ids:
        t = tri[own == k]; T[k] = BVHTree.FromPolygons(co.tolist(), t.tolist()); V[k] = co[np.unique(t)]
        lo[k], hi[k] = V[k].min(0) - GAP, V[k].max(0) + GAP
    parent = {k: k for k in ids}

    def root(k):
        while parent[k] != k:
            k = parent[k]
        return k

    def near(a, b):
        return any(T[b].find_nearest(Vector(p), GAP)[0] is not None for p in V[a] if (p >= lo[b]).all() and (p <= hi[b]).all())
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if root(a) != root(b) and (lo[a] <= hi[b]).all() and (lo[b] <= hi[a]).all() and (T[a].overlap(T[b]) or near(a, b) or near(b, a)):
                parent[root(a)] = root(b)
    sets = {}
    for k in ids:
        sets.setdefault(root(k), []).append(k)
    sets = sorted(sets.values(), key=lambda s: -sum(len(V[k]) for k in s))
    note = EXPECTED.get(f.stem)
    print(f'{f.stem}: {len(ids)} pieces, {len(sets) - 1} loose groups' + (f' (expected: {note})' if note else ''))
    for s in sets[1:] if not note else []:
        a = np.concatenate([V[k] for k in s]); mats = {me.materials[me.polygons[i].material_index].name for i in np.nonzero(np.isin(own, s))[0]}
        c, d = a.mean(0), a.max(0) - a.min(0)
        if all(m.startswith('Decal_') for m in mats):
            continue  # flat labels sit just proud of their plate
        found += 1
        gap, to = min((T[k].find_nearest(Vector(p))[3], k) for k in ids if k not in s for p in a[::max(1, len(a) // 150)])
        print(f'   pieces {[int(k) for k in s[:6]]} {gap * 1000:.1f} mm from piece {to}, at viewer xyz ({c[0]:.3f}, {c[2]:.3f}, {-c[1]:.3f}) size cm {np.round(d[[0, 2, 1]] * 100, 1)} {sorted(mats)}')
sys.exit(1 if found else 0)
