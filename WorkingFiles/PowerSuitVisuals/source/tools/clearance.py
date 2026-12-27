"""Report which meshes intersect in each pose. Needs Blender's Python (pip install -r requirements.txt, or blender -b -P).

Counts are intersecting triangle pairs. Parts that are bolted together always touch, so posed results list
only pairs that got clearly worse than in the stand pose. Run dump_poses.js first.
"""
import bpy  # noqa: F401  (makes mathutils importable)
import itertools
import json
from pathlib import Path

import numpy as np
from mathutils.bvhtree import BVHTree

data = json.loads((Path(__file__).resolve().parent / '.cache' / 'poses.json').read_text())
MESH = {n: (np.array(m['p']).reshape(-1, 3), np.array(m['i']).reshape(-1, 3).tolist()) for n, m in data['meshes'].items()}


def placed(pose, names):
    out = {}
    for n in names:
        m = np.array(data['poses'][pose][n]).reshape(4, 4).T
        p = MESH[n][0] @ m[:3, :3].T + m[:3, 3]
        out[n] = (p.min(0), p.max(0), BVHTree.FromPolygons(p.tolist(), MESH[n][1]))
    return out


def hits(a, b):
    if (a[0] > b[1]).any() or (b[0] > a[1]).any():
        return 0
    return len(a[2].overlap(b[2]))


base = {}
for pose in ('stand', 'stride', 'crouch', 'reach'):
    t = placed(pose, MESH)
    print(f'\n{pose}')
    for a, b in itertools.combinations(MESH, 2):
        if a.startswith('REF') and b.startswith('REF'):
            continue
        n = hits(t[a], t[b])
        if pose == 'stand':
            base[a, b] = n
        elif n > base[a, b] * 1.6 + 15:
            print(f'  {n:5d} (stand {base[a, b]:4d})  {a} / {b}')
    if pose == 'stand':
        print(f'  {sum(1 for n in base.values() if n)} pairs in contact at rest (baseline)')

ARM = ['SM_PS1_UpperArmLame_L', 'SM_PS1_ArmConduit', 'REF_arm_l']
TORSO = ['SM_PS1_Pauldron_L', 'SM_PS1_SensorPod', 'SM_PS1_ShoulderYoke', 'SM_PS1_PowerPack']
print('\nLeft arm raise: moving arm parts against shoulder parts, and sensor pod against helmet')
for way in ('forward', 'sideways'):
    for deg in range(0, 141, 10):
        t = placed(f'{way} {deg}', ARM + TORSO + ['REF_head'])
        bad = [(f'{a}/{b}', hits(t[a], t[b])) for a in ARM for b in TORSO] + [('SensorPod/helmet', hits(t['SM_PS1_SensorPod'], t['REF_head']))]
        bad = [f'{k} {n}' for k, n in bad if n]
        print(f'  {way:8s} {deg:3d} deg  ' + ('clear' if not bad else ', '.join(bad)))
