"""Turn the exported GLB into an organised .blend. Usage: python tools/make_blend.py [--render]

Needs Blender's Python: pip install -r requirements.txt, or blender -b -P tools/make_blend.py. Run export_glb.js first.
"""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
OUT=HERE.parent.parent/'blender'
meta=json.loads((HERE/'.cache'/'meta.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.unit_settings.system='METRIC'
bpy.ops.import_scene.gltf(filepath=str(OUT/'PowerSuit_T1_Rev3.glb'),merge_vertices=True)
def coll(n,p=None):
    c=bpy.data.collections.new(n);(p or sc.collection).children.link(c);return c
def move(o,c):
    for x in list(o.users_collection):x.objects.unlink(o)
    c.objects.link(o)
suit=coll('PS1_Suit');L={'pack':'Back Pack + Core','chest':'Chest + Shoulders','legs':'Leg Braces','wrist':'Wrist Controller'};LC={k:coll(v,suit) for k,v in L.items()}
skt=coll('PS1_Sockets');flex=coll('PS1_Flexible (cable, not rigid)');ref=coll('REF_Mannequin (do not export)');rig=coll('Studio')
sm=0
for o in list(bpy.data.objects):
    if o.type=='EMPTY':
        o.empty_display_type='ARROWS';o.empty_display_size=0.06;move(o,skt)
    elif o.name in meta:
        m=meta[o.name];move(o,LC[m['layer']]);o['module']=m['module'];o['socket']=m['socket'];o['upgrade_note']=m['upgrade'];o['layer']=m['layer'];sm+=1
    elif o.name.startswith('REF'):move(o,ref);o.hide_select=True
    elif o.name.startswith('FLEX'):move(o,flex)
    if o.type=='MESH':
        o.data.name=o.name
        a=o.data.attributes.get('_WEAR')
        if a:a.name='Wear'
for c in list(bpy.data.collections):
    if c.name!="Studio" and not c.objects and not c.children:bpy.data.collections.remove(c)
# edge-wear mask drives paint chips
for n,amt in (('Paint_Orange',1),('Paint_Orange_Light',1),('Ceramic_White',.8)):
    m=bpy.data.materials.get(n)
    if not m:continue
    nt=m.node_tree;b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED');N=nt.nodes.new
    at=N('ShaderNodeAttribute');at.attribute_name='Wear';nz=N('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=90;tc=N('ShaderNodeTexCoord');nt.links.new(tc.outputs['Object'],nz.inputs['Vector'])
    mu=N('ShaderNodeMath');mu.operation='MULTIPLY';nt.links.new(at.outputs['Fac'],mu.inputs[0]);nt.links.new(nz.outputs[0],mu.inputs[1])
    r=N('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.50/amt;r.color_ramp.elements[1].position=.54/amt;nt.links.new(mu.outputs[0],r.inputs['Fac'])
    mx=N('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[6].default_value=b.inputs['Base Color'].default_value;mx.inputs[7].default_value=(.10,.11,.13,1);nt.links.new(r.outputs[0],mx.inputs[0]);nt.links.new(mx.outputs[2],b.inputs['Base Color'])
    for i,x in enumerate((tc,nz,at,mu,r,mx)):x.location=(-1300+i*200,0 if i%2 else -250)
# studio
w=bpy.data.worlds.new('Studio');sc.world=w;w.use_nodes=True;bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground');bg.inputs[0].default_value=(.32,.35,.40,1);bg.inputs[1].default_value=.55
def area(n,loc,e,sz):
    d=bpy.data.lights.new(n,'AREA');d.energy=e;d.size=sz;o=bpy.data.objects.new(n,d);rig.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area('Key',(2.2,-3,3),130,1.6);area('Fill',(-3,-2,1.6),45,2.2);area('Rim',(-1,3,2.6),110,1.5)
cams={}
for n,loc,t in (('Cam_3Q',(2.7,-3.8,1.55),(0,0,.92)),('Cam_Back',(-2.4,-0-(-4.0),1.5),(0,0,.95))):
    d=bpy.data.cameras.new(n);d.lens=50;d.sensor_fit='VERTICAL';d.sensor_height=24;o=bpy.data.objects.new(n,d);rig.objects.link(o);o.location=loc;o.rotation_euler=(Vector(t)-Vector(loc)).to_track_quat('-Z','Y').to_euler();cams[n]=o
sc.camera=cams['Cam_3Q'];sc.render.resolution_x=750;sc.render.resolution_y=950;sc.view_settings.view_transform='Standard'
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'PowerSuit_T1_Rev3.blend'),compress=True)
print('SM objects',sm,'tris',sum(len(p.vertices)-2 for o in bpy.data.objects if o.name in meta for p in o.data.polygons));print('mats',sorted(m.name for m in bpy.data.materials));print('neg scale',[o.name for o in bpy.data.objects if min(o.matrix_world.to_scale())<0.999])
print([c.name+':'+str(len(c.objects)) for c in bpy.data.collections])
if '--render' in sys.argv:
    sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False
    for n,c in cams.items():
        sc.camera=c;sc.render.filepath=str(HERE/'.cache'/('blender_'+n+'.png'));bpy.ops.render.render(write_still=True)
