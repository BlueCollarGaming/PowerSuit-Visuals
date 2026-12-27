"""List detail the game mesh leaves out that stands too proud to be faked by the normal map.

Usage: python3 tools/check_shape.py [ModuleId ...]. Needs Blender's Python; run tools/export_game.js first.
"""
import bpy
import sys
from pathlib import Path

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

PROUD = 0.007  # metres; bolt heads are 5 mm and may be baked
found = 0
for f in sorted((Path(__file__).resolve().parent / '.cache' / 'game').glob('*.glb')):
    if len(sys.argv) > 1 and f.stem not in sys.argv[1:]:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(f))
    high, low = bpy.data.objects['HIGH'].data, bpy.data.objects['LOW'].data
    tree = BVHTree.FromPolygons([v.co.copy() for v in low.vertices], [tuple(p.vertices) for p in low.polygons])
    piece = np.empty(len(high.vertices), np.float32)
    high.attributes['_PIECE'].data.foreach_get('value', piece)
    piece = np.rint(piece).astype(int)
    lost = {}
    for i, v in enumerate(high.vertices):
        d = tree.find_nearest(Vector(v.co))[3]
        if d > PROUD:
            lost.setdefault(int(piece[i]), []).append((d, v.co))
    print(f'{f.stem}: {len(lost)} pieces lose visible shape')
    for k, pts in lost.items():
        found += 1
        c = np.mean([p for _, p in pts], 0) * 100
        print(f'   piece {k}: up to {max(d for d, _ in pts) * 1000:.0f} mm, viewer xyz cm ({c[0]:.1f}, {c[2]:.1f}, {-c[1]:.1f})')
sys.exit(1 if found else 0)
