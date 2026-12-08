"""Render the seven journal objects on transparent backgrounds with Blender."""
import bpy
from mathutils import Vector
from math import sin, cos, pi, exp
from pathlib import Path
from random import Random

game = Path(__file__).resolve().parents[1]
rng = Random(491)
def material(name, rgb, metal=0, rough=.45):
    m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
    return m
def apply(o,m):
    o.data.materials.append(m)
    return o
def oval(name,pos,scale,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,location=pos)
    o=bpy.context.object;o.name=name;o.scale=scale
    for face in o.data.polygons:face.use_smooth=True
    return apply(o,m)
def cord(name,pts,r,m):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=8;c.bevel_depth=r;c.bevel_resolution=3
    s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for p,co in zip(s.bezier_points,pts):p.co=co;p.handle_left_type=p.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);return apply(o,m)
def sheet(name,nu,nv,coord,m,thickness=.005):
    verts=[coord(i/nu,j/nv) for i in range(nu+1) for j in range(nv+1)]
    idx=lambda i,j:i*(nv+1)+j
    faces=[(idx(i,j),idx(i+1,j),idx(i+1,j+1),idx(i,j+1)) for i in range(nu) for j in range(nv)]
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);apply(o,m)
    for f in data.polygons:f.use_smooth=True
    solid=o.modifiers.new('Thin edges','SOLIDIFY');solid.thickness=thickness
    return o
def lathe(name,profile,m):
    return sheet(name,64,len(profile)-1,lambda u,v:(profile[round(v*(len(profile)-1))][0]*cos(u*2*pi),profile[round(v*(len(profile)-1))][0]*sin(u*2*pi),profile[round(v*(len(profile)-1))][1]),m)
def ring(name,cx,cy,cz,rx,ry,rz,r,m):
    return cord(name,[(cx+rx*cos(k*pi/12),cy+ry*sin(k*pi/12),cz+rz*sin(k*pi/12)) for k in range(25)],r,m)
def slippers():
    bpy.ops.import_scene.gltf(filepath=str(game/'src/models/Dorothy.glb'))
    keep=[o for o in bpy.context.scene.objects if o.type=='MESH' and ('slipper' in o.name.lower() or 'strap' in o.name.lower())]
    assert len(keep)>=2
    poses=[o.matrix_world.copy() for o in keep]
    for o,matrix in zip(keep,poses):o.parent=None;o.matrix_world=matrix
    for o in list(bpy.context.scene.objects):
        if o not in keep:bpy.data.objects.remove(o,do_unlink=True)
    for o in keep:o.data.materials.clear();apply(o,silver)
def straw():
    for i in range(39):
        a=i*2.399;r=.16*(i/39)**.5;x=r*cos(a);y=r*sin(a)
        tip=1.16+rng.uniform(-.19,.28)
        cord('Oat straw',[(x*2.45-.20,y*2,-.88+rng.uniform(-.15,.12)),(x,y,-.16),(x*1.72+.17,y*1.5,tip)],rng.uniform(.011,.021),rng.choice(wheat))
        if i%3==0:
            for j in range(6):
                side=1 if j%2 else -1
                grain=oval('Grain',(x*1.72+.17+side*.045,y*1.5,tip-.32+j*.064),(.04,.027,.11),wheat[j%3]);grain.rotation_euler.y=side*.38
    for z in [-.22,-.18,-.14]:ring('Linen binding',0,0,z,.191,.185,.014,.024,sage)
    cord('Ribbon',[(.03,-.17,-.15),(.30,-.16,-.05),(.46,-.18,-.36)],.039,sage)
def feather():
    pt=lambda t:(-.33+.74*t*t,.10*sin(pi*t),-.98+2.12*t)
    cord('Quill',[pt(t/8) for t in range(9)],.027,gold)
    for side in [-1,1]:
        for j in range(83):
            t=.105+.85*j/83;w=.34*sin(pi*(t-.07)/.97)**.70*(.80 if side<0 else 1)
            x,y,z=pt(t);w*=.82 if j in (14,15,46,47,65) else 1
            sheet('Feather barb',5,1,lambda u,v:(x+side*w*u,y-.045*sin(pi*u)+.048*u,z+.34*u*(1-.39*t)+(.03+.011*sin(j))*v*(1-.92*u)),ivory if j%5 else pearl,.001)
def poppy():
    cord('Curved stem',[(-.33,0,-1.04),(-.24,.03,-.49),(.04,.02,.12),(.02,0,.44)],.025,sage)
    for j in range(5):
        a=2*pi*j/5
        def petal(u,v):
            theta=a+(v-.5)*1.80;r=.047+u*(.54+.055*cos(3*v*pi+j))
            return (r*cos(theta),r*sin(theta),.44+.29*u*u+.036*sin(9*v*pi+j)*u**1.6)
        sheet('Silk-thin petal',16,26,petal,red[j%2],.006)
    oval('Centre',(0,0,.48),(.12,.12,.115),dark)
    for n in range(32):
        a=n*2.399;r=.15;oval('Anther',(r*cos(a),r*sin(a),.52+.033*sin(n)),(.017,.017,.026),gold)
    sheet('Leaf',16,4,lambda t,v:(-.22+.51*t,-.045+(v-.5)*.13*sin(t*pi),-.47+.30*t+.04*sin(t*pi)),sage)
def glasses():
    for x in [-.415,.415]:
        ring('Brass rim',x,0,.08,.366,0,.315,.028,gold)
        oval('Emerald lens',(x,0,.08),(.355,.028,.305),emerald)
        side=1 if x>0 else -1
        cord('Earpiece',[(x+side*.36,0,.10),(x+side*.39,.62,.14),(x+side*.26,1.08,-.05)],.021,gold)
    cord('Bridge',[(-.06,0,.11),(0,-.018,.158),(.06,0,.11)],.025,gold)
def silk():
    def pos(u,v):
        return ((u-.50)*1.70+.23*(v-.5), (v-.50)*1.52, .15*sin(1.7*pi*u+.7*v)+.35*v*v+.16*sin(7*v+1.4*u)*u+.11*(1-u)**2)
    colors=[sage,pearl,red[1]]
    for k in range(3):sheet('Balloon silk',16,20,lambda u,v,k=k:pos((k+u)/3,v),colors[k],.016)
    for k in [1,2]:
        for j in range(18):
            pts=[pos(k/3,(j+v)/18) for v in [.12,.60]]
            cord('Hand stitch',[(x,y,z+.014) for x,y,z in pts],.009,gold)
    end=pos(.69,.01);cord('Loose thread',[end,(.40,-.88,.07),(.73,-.83,.04),(.86,-.99,.01)],.011,gold)
def lamp():
    lathe('Brass foot',[(.29,-.78),(.33,-.735),(.32,-.68),(.20,-.63),(.24,-.52),(.26,-.43),(.12,-.35)],gold)
    lathe('Chimney',[(.17,-.37),(.28,-.22),(.29,-.07),(.245,.14),(.154,.30),(.136,.63),(.18,.70)],glass)
    oval('Wick',(.0,.0,-.20),(.056,.052,.13),amber)
    ring('Lamp guard',0,0,-.27,.239,.237,0,.024,gold)
    for side in [-1,1]:cord('Guard',[(side*.20,0,-.45),(side*.32,0,-.11),(side*.24,0,.26),(side*.16,0,.57)],.023,gold)
    cord('Bail',[(-.21,0,.43),(-.31,0,.69),(-.24,0,.94),(0,0,1.06),(.24,0,.94),(.30,0,.71),(.21,0,.43)],.021,dark)
def area(pos,power,size,target):
    data=bpy.data.lights.new('Softbox','AREA');data.energy=power;data.shape='DISK';data.size=size
    ob=bpy.data.objects.new('Softbox',data);bpy.context.collection.objects.link(ob);ob.location=pos;ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
for idx,build in enumerate([slippers,straw,feather,poppy,glasses,silk,lamp]):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    silver=material('Silver',(.58,.69,.78),.72,.24);gold=material('Old brass',(.58,.33,.108),.57,.31)
    sage=material('Sage green',(.113,.26,.165));pearl=material('Champagne silk',(.79,.67,.46),.13,.38)
    ivory=material('Goose feather',(.91,.86,.74));dark=material('Deep brown',(.07,.043,.025))
    red=[material('Vermilion',(.68,.063,.027)),material('Coral',(.86,.175,.069))]
    wheat=[material('Wheat',c) for c in [(.70,.41,.13),(.90,.66,.28),(.46,.265,.09)]]
    emerald=material('Green glass',(.024,.28,.154),.45,.13);glass=material('Amber chimney',(.97,.61,.22),.08,.18)
    glass.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.63
    amber=material('Flame',(1,.39,.04));amber.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.31,.045,1);amber.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=3
    build()
    scene=bpy.context.scene;bpy.context.view_layer.update()
    corners=[o.matrix_world@Vector(v) for o in scene.objects if o.type in ('MESH','CURVE') for v in o.bound_box]
    target=Vector([(min(p[i] for p in corners)+max(p[i] for p in corners))*.5 for i in range(3)])
    extent=max(max(p[i] for p in corners)-min(p[i] for p in corners) for i in range(3))
    world=bpy.data.worlds.new('Atelier');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.70,.73,.76,1);world.node_tree.nodes['Background'].inputs[1].default_value=.65
    cam=bpy.data.cameras.new('Object study');co=bpy.data.objects.new('Object study',cam);scene.collection.objects.link(co)
    view=Vector((.64,-1.9,1.42 if idx in (0,3,5) else .66)).normalized();co.location=target+view*extent*3
    co.rotation_euler=(target-co.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=extent*(1.43 if idx==0 else 1.22);cam.clip_start=.001;scene.camera=co
    for shift,power,size in [((-1.8,-2.1,2.6),150,2.6),((1.5,-.3,1.2),63,2.0),((.2,1.3,1.8),138,1.9)]:area(target+Vector(shift)*extent,power*extent**2,size*extent,target)
    scene.render.engine='CYCLES';scene.cycles.samples=14;scene.cycles.use_denoising=True
    scene.render.resolution_x=scene.render.resolution_y=464;scene.render.resolution_percentage=100
    scene.render.film_transparent=True;scene.render.image_settings.file_format='WEBP';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.quality=94
    scene.render.filepath=str(game/'assets'/f'keepsake-{idx}.webp');bpy.ops.render.render(write_still=True)
