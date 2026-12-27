"""Re-import a baked module's FBX files and check them. Usage: python3 tools/check_game.py GauntletController"""
import bpy
import sys
from pathlib import Path

import numpy as np

NAME = sys.argv[1]
OUT = Path(__file__).resolve().parent.parent.parent / 'game' / NAME
GRID = 1024
bad = []


def expect(ok, text):
    print(('  ok    ' if ok else '  FAIL  ') + text)
    if not ok:
        bad.append(text)


bounds = []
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
for s in ('BC', 'N', 'ORM', 'E'):
    p = OUT / f'T_PS1_{NAME}_{s}.png'
    im = bpy.data.images.load(str(p))
    w, h = im.size
    expect(w == h and w & (w - 1) == 0, f'{p.name} {w} x {h}')
sys.exit(1 if bad else 0)
