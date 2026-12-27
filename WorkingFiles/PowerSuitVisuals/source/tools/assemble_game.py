"""Put every exported game mesh on the mannequin, from the FBX and texture files alone.

Usage: python3 tools/assemble_game.py [--lod 0] [--render FOLDER]
Needs Blender's Python (pip install -r requirements.txt). Reads ../blender/PowerSuit_T1_Rev3.blend for the socket positions.
Saves ../game/PowerSuit_T1_Game.blend for LOD0. With --render, also writes detailed and game versions side by side.
"""
import argparse
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parent.parent.parent
GAME = ROOT / 'game'
ap = argparse.ArgumentParser()
ap.add_argument('--lod', type=int, default=0)
ap.add_argument('--render')
args = ap.parse_args()

bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'blender' / 'PowerSuit_T1_Rev3.blend'))
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples, sc.cycles.use_denoising = 32, True


def render(tag):
    for cam in [o for o in sc.objects if o.type == 'CAMERA']:
        sc.camera = cam
        sc.render.filepath = str(Path(args.render) / f'{tag}_{cam.name}.png')
        bpy.ops.render.render(write_still=True)


def material(name):
    """Opaque material wired the way UNREAL_HANDOFF.md describes, plus the green flip Blender needs."""
    mat = bpy.data.materials.new(f'M_PS1_{name}')
    nt = mat.node_tree
    nt.nodes.clear()
    N, L = nt.nodes.new, nt.links.new

    def img(suffix, srgb):
        n = N('ShaderNodeTexImage')
        n.image = bpy.data.images.load(str(GAME / name / f'T_PS1_{name}_{suffix}.png'))
        n.image.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
        return n.outputs[0]

    def split(s):
        n = N('ShaderNodeSeparateColor')
        L(s, n.inputs[0])
        return n.outputs
    b, out = N('ShaderNodeBsdfPrincipled'), N('ShaderNodeOutputMaterial')
    L(b.outputs[0], out.inputs[0])
    L(img('BC', True), b.inputs['Base Color'])
    orm, nor = split(img('ORM', False)), split(img('N', False))
    L(orm[1], b.inputs['Roughness'])
    L(orm[2], b.inputs['Metallic'])
    L(img('E', True), b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 1
    flip, join, nm = N('ShaderNodeMath'), N('ShaderNodeCombineColor'), N('ShaderNodeNormalMap')
    flip.operation = 'SUBTRACT'
    flip.inputs[0].default_value = 1
    L(nor[1], flip.inputs[1])
    L(nor[0], join.inputs[0])
    L(flip.outputs[0], join.inputs[1])
    L(nor[2], join.inputs[2])
    L(join.outputs[0], nm.inputs['Color'])
    L(nm.outputs[0], b.inputs['Normal'])
    return mat


if args.render:
    render('detailed')
glass = bpy.data.materials.new('M_PS1_Glass')
g = next(n for n in glass.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
g.inputs['Base Color'].default_value, g.inputs['Roughness'].default_value, g.inputs['Alpha'].default_value = (1, .527, .07, 1), .05, .26
mats, total = {}, 0
for o in [o for o in sc.objects if o.name.startswith('SM_PS1_')]:
    module = o.name.removeprefix('SM_PS1_').removesuffix('_L').removesuffix('_R')
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=str(GAME / module / f'{o.name}_LOD{args.lod}.fbx'))
    new = (set(bpy.data.objects) - before).pop()
    new.data.transform(new.matrix_world)
    if module not in mats:
        mats[module] = material(module)
    for i, m in enumerate([mats[module], glass][:len(new.data.materials)]):
        new.data.materials[i] = m
    o.data = new.data              # keeps the object's name, socket and collection
    o.data.name = o.name
    bpy.data.objects.remove(new)
    total += len(o.data.polygons)
print(f'whole suit at LOD{args.lod}: {total:,} triangles')
if args.render:
    render(f'lod{args.lod}')
if args.lod == 0:
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    for im in bpy.data.images:     # link the shipped textures instead of storing copies
        if im.filepath and im.packed_file:
            im.unpack(method='REMOVE')
    bpy.ops.wm.save_as_mainfile(filepath=str(GAME / 'PowerSuit_T1_Game.blend'), compress=True, relative_remap=True)
    for img in bpy.data.images:  # relative texture paths, so the file works on any computer
        if img.source == 'FILE' and img.filepath:
            img.filepath = bpy.path.relpath(img.filepath)
    bpy.ops.wm.save_mainfile()
