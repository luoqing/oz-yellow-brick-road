"""Run with Blender 4.5: blender -b -P build_cast.py."""
from pathlib import Path
from math import sin, cos, pi, radians
import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parent / 'models'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.context.preferences.filepaths.save_version = 0
scene.frame_start, scene.frame_end = 1, 40
scene.render.fps = 16
palette = {
    'ink':'282732','hair':'633827','chestnut':'95553a','skin':'f2b994',
    'blush':'db8c77','cream':'fff0d3','blue':'597e95','check':'93bac5',
    'navy':'334e64','gold':'e9b952','straw':'f4cf79','sack':'cf9f69',
    'tin':'9dafb0','edge':'dbe3d9','joint':'566c71','copper':'ba865b',
    'fur':'c38648','honey':'e2aa65','mane':'965330','darkmane':'77412c',
    'black':'36343c','smoke':'514c51','leaf':'78925d','red':'ba4e39'}
materials = {}
for name, value in palette.items():
    rgb = [int(value[i:i+2],16)/255 for i in (0,2,4)]
    color = [((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in rgb] + [1]
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Metallic'].default_value = .33 if name in ('tin','edge','joint') else 0
    shader.inputs['Roughness'].default_value = .72
    # Bake the pigment variation into portable UV textures for the GLB models.
    if name not in ('ink', 'edge', 'joint', 'cream'):
        import numpy as np
        import struct, zlib
        rng = np.random.default_rng(89)
        yy, xx = np.mgrid[:128, :128]
        grain = rng.normal(1, .039, (128, 128))
        hatch = ((xx + 2 * yy) % 17 < 1) & (np.sin(xx / 11) + np.cos(yy / 9) > .25)
        shade = grain - .105 * hatch + .025 * np.cos(xx * np.pi / 16)
        bitmap = np.uint8(np.clip(shade[...,None] * np.array(rgb) * 255, 0, 255))
        raw = b''.join(bytes(1) + row.tobytes() for row in bitmap)
        def segment(tag, body):
            return struct.pack('>I',len(body))+tag+body+struct.pack('>I',zlib.crc32(tag+body)&0xffffffff)
        blob = bytes.fromhex('89504e470d0a1a0a') + segment(b'IHDR',struct.pack('>2I5B',128,128,8,2,0,0,0)) + segment(b'IDAT',zlib.compress(raw)) + segment(b'IEND',b'')
        pigment = bpy.data.images.new(name+' pigment',width=128,height=128)
        pigment.pack(data=blob,data_len=len(blob))
        pigment.source='FILE'
        texture=mat.node_tree.nodes.new('ShaderNodeTexImage')
        texture.image=pigment
        mat.node_tree.links.new(texture.outputs['Color'], shader.inputs['Base Color'])
    materials[name] = mat

def group(name, xyz, parent=None):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = xyz
    return obj

def finish(name, mat):
    o = bpy.context.object
    o.name = name
    o.parent = pivot
    o.data.materials.append(materials[mat])
    for face in o.data.polygons:
        face.use_smooth = True
    return o

def oval(name, loc, scale, mat, tilt=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=loc)
    o = finish(name,mat)
    o.scale = scale
    o.rotation_euler.y = tilt
    return o

def taper(name, a, b, r1, r2, mat):
    a,b = Vector(a),Vector(b)
    d = b-a
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r1,radius2=r2,depth=d.length,location=(a+b)/2)
    o=finish(name,mat)
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return o

def stroke(name,points,radius,mat):
    curve=bpy.data.curves.new(name,'CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=radius
    curve.bevel_resolution=2
    spline=curve.splines.new('POLY')
    spline.points.add(len(points)-1)
    for vertex,p in zip(spline.points,points):
        vertex.co=(*p,1)
    o=bpy.data.objects.new(name,curve)
    scene.collection.objects.link(o)
    o.parent=pivot
    o.data.materials.append(materials[mat])
    return o

def animate(o,axis,angles):
    for frame,angle in zip((1,11,21,31,41),angles):
        o.rotation_euler[axis]=radians(angle)
        o.keyframe_insert(data_path='rotation_euler',frame=frame)
    scene.frame_set(1)

def eyes(x,y,z,size):
    for s in (-1,1):
        oval('Ink eye',(s*x,y,z),(size,.027,size*1.22),'ink')
        oval('Eye glint',(s*x-size*.25,y-.024,z+size*.35),(size*.26,.009,size*.26),'cream')

def smile(y,z,w,mat='hair'):
    stroke('Smile',[(w*t,y+.018*t*t,z+.042*t*t) for t in (-1,-.6,0,.6,1)],.012,mat)


def dorothy():
    global pivot
    for s in (-1,1):
        x=s*.135
        taper('Stocking',(x,0,.13),(x,0,.71),.064,.088,'cream')
        oval('Silver slipper',(x,-.067,.097),(.11,.19,.085),'edge')
    segments=96; rings=11; points=[]; faces=[]
    for j in range(rings):
        t=j/(rings-1)
        for i in range(segments):
            a=2*pi*i/segments
            pleat=(.022*cos(13*a+t*.75)+.012*sin(8*a-t*.8))*(1-t)**.7
            r=.184+.185*(1-t)**.84+pleat
            points.append((r*cos(a),r*.90*sin(a),.52+.50*t+.016*cos(13*a)*(1-t)))
            if j: faces.append(((j-1)*segments+i,(j-1)*segments+(i+1)%segments,j*segments+(i+1)%segments,j*segments+i))
    mesh=bpy.data.meshes.new('Pleated gingham');mesh.from_pydata(points,[],faces);mesh.update()
    dress=bpy.data.objects.new('Gingham skirt',mesh);scene.collection.objects.link(dress);dress.parent=pivot;mesh.materials.append(materials['blue'])
    uv=mesh.uv_layers.new()
    for poly in mesh.polygons:
        poly.use_smooth=True
        i=poly.index%segments;j=poly.index//segments
        for k,li in enumerate(poly.loop_indices):
            uv.data[li].uv=((i+(k in (1,2)))/segments,(j+(k>=2))/(rings-1))
    # Painted checks are assigned directly to the skirt mesh so they survive export.
    pattern=bpy.data.materials.new('Woven gingham')
    pattern.use_nodes=True
    nodes=pattern.node_tree.nodes
    links=pattern.node_tree.links
    # Use a packed image for the export and for the preview.
    import struct, zlib
    colors=[(71,109,135),(142,170,177),(235,231,208)]
    n=384
    data=b''.join(b'\0'+b''.join(bytes(max(0,min(255,int(channel*(.95+.035*cos(x*pi)+.018*sin(y*pi*.5))))) for channel in colors[(x//10%2)+(y//28%2)]) for x in range(n)) for y in range(n))
    def chunk(tag,body):
        return struct.pack('>I',len(body))+tag+body+struct.pack('>I',zlib.crc32(tag+body)&0xffffffff)
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',n,n,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(data))+chunk(b'IEND',b'')
    image=bpy.data.images.new('Gingham',width=n,height=n)
    image.pack(data=png,data_len=len(png))
    image.source='FILE'
    it=nodes.new('ShaderNodeTexImage'); it.image=image
    links.new(it.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
    pattern.diffuse_color=materials['check'].diffuse_color
    dress.data.materials[0]=pattern
    oval('Pinafore',(0,0,1.07),(.225,.17,.26),'blue')
    for z in (.545,.559):
        t=(z-.52)/.50; hem=[]
        for i in range(97):
            a=i*2*pi/96
            r=.186+.185*(1-t)**.84+(.022*cos(13*a+t*.75)+.012*sin(8*a-t*.8))*(1-t)**.7
            hem.append((r*cos(a),r*.9*sin(a),z+.016*cos(13*a)*(1-t)))
        stroke('Stitched hem',hem,.0035,'cream')
    for s in (-1,1):
        oval('Back apron bow',(s*.086,.167,.944),(.101,.033,.054),'cream',s*.37)
        oval('Collar',(s*.077,-.115,1.251),(.103,.063,.040),'cream',s*.27)
        oval('Slipper strap',(s*.135,-.081,.163),(.106,.025,.018),'tin')
        oval('Puffed sleeve',(s*.22,0,1.18),(.11,.12,.12),'cream')
        end=(s*.31,-.08, .87 if s<0 else .98)
        taper('Forearm',(s*.24,0,1.15),end,.071,.048,'skin')
        oval('Hand',end,(.065,.06,.072),'skin')
    oval('Wicker basket',(-.34,-.08,.64),(.20,.14,.14),'copper')
    for i in range(3):
        stroke('Basket weave',[(-.34+.19*cos(a*pi/12),-.08+.137*sin(a*pi/12),.60+i*.038) for a in range(25)],.011,'sack')
    stroke('Basket handle',[(-.34+.16*cos(i*pi/12),-.08,.69+.21*sin(i*pi/12)) for i in range(13)],.018,'hair')
    head=group('Dorothy | curious tilt',(0,0,1.47),pivot); pivot=head
    head.scale=(.83,.86,.91)
    oval('Face',(0,-.058,.044),(.268,.221,.262),'skin')
    def hairpoint(a,t,extra=0):
        edge=1.64+.63*sin(a)
        phi=.025+t*edge
        a=a+.24*(1-t)+.08*sin(t*pi)
        r=1+.015*cos(40*a+phi*2)+extra
        return (.287*r*sin(phi)*cos(a),-.025+.244*r*sin(phi)*sin(a),.048+.278*r*cos(phi))
    vs=[];fs=[]
    for j in range(22):
        for i in range(96):
            vs.append(hairpoint(i*pi/48,j/21))
            if j:fs.append(((j-1)*96+i,j*96+i,j*96+(i+1)%96,(j-1)*96+(i+1)%96))
    mesh=bpy.data.meshes.new('Swept hair');mesh.from_pydata(vs,[],fs);mesh.update()
    cap=bpy.data.objects.new('Combed hair',mesh);scene.collection.objects.link(cap);cap.parent=head;mesh.materials.append(materials['hair'])
    for poly in mesh.polygons:poly.use_smooth=True
    for i in range(70):
        a=i*2*pi/70;stroke('Hair strand',[hairpoint(a,.12+j*.043,.005) for j in range(21)],.0018 if i%4 else .0026,'chestnut')
    for side in (-1,1):
        for k in range(9):
            t=k/8;w=.071-.022*t
            for j in range(2):
                oval('Braided lock',(side*(.23+.034*t+.026*sin(k*2+j*pi)),.079+.048*t+.022*cos(k*2+j*pi),.049-.034*k),(w*.72,w,.061),'hair' if j else 'chestnut',side*(.30 if k%2 else -.30))
        for sign in (-1,1):oval('Braid ribbon',(side*.269+sign*.032,.128,-.21),(.045,.030,.023),'navy',sign*.4)
        stroke('Eyebrow',[(side*.063,-.258,.131),(side*.098,-.249,.147),(side*.139,-.23,.135)],.007,'hair')
    for i in range(7):
        x=(i-3)*.073
        oval('Swept fringe',(x,-.19,.235-.085*(abs(x)/.23)**2),(.085,.065,.105),'chestnut',-.45)
    for s in (-1,1):
        oval('Side lock',(s*.262,-.032,.005),(.065,.13,.16),'hair',s*.1)
        oval('Cheek',(s*.155,-.231,.006),(.044,.019,.023),'blush')
    eyes(.092,-.264,.082,.032)
    oval('Nose',(0,-.277,.028),(.044,.04,.042),'skin')
    smile(-.267,-.043,.078)
    oval('Mouth opening',(0,-.268,-.046),(.046,.008,.019),'hair')
    base=head.parent
    # Bind geometry in place around anatomical pivots before merging static detail.
    def bind(name,at,parent,pieces):
        joint=group(name,at,parent)
        for obj in pieces:
            obj.parent=joint
            obj.location-=Vector(at)
        return joint
    for sign,suffix in [(-1,'L'),(1,'R')]:
        def parts(parent,names):
            return [obj for obj in parent.children if obj.name.startswith(names) and obj.location.x*sign>0]
        shoulder=bind('Shoulder'+suffix,(sign*.22,0,1.18),base,parts(base,('Puffed sleeve','Forearm','Hand')))
        bind('Wrist'+suffix,(sign*.09,-.08,-.31 if sign<0 else -.20),shoulder,parts(shoulder,('Hand',)))
        leg=bind('Hip'+suffix,(sign*.135,0,.69),base,parts(base,('Stocking','Silver slipper','Slipper strap')))
        bind('Ankle'+suffix,(0,0,-.55),leg,[o for o in leg.children if o.name.startswith(('Silver slipper','Slipper strap'))])
        bind('Eye'+suffix,(sign*.092,-.264,.082),head,parts(head,('Ink eye','Eye glint')))
    bind('Jaw',(0,-.268,-.046),head,[o for o in head.children if o.name.startswith('Mouth opening')])


def scarecrow():
    global pivot
    for s in (-1,1):
        x=s*.15
        oval('Patched breeches',(x,0,.55),(.14,.14,.41),'navy',s*.06)
        oval('Leather boot',(x,-.075,.12),(.135,.215,.105),'hair')
        for i in range(5):
            taper('Loose straw',(x+(i-2)*.025,-.08,.28),(x+(i-2)*.043,-.115,.18),.014,.003,'gold')
    oval('Stuffed coat',(0,0,1.08),(.29,.20,.40),'blue',-.10)
    oval('Twine belt',(0,0,.92),(.27,.198,.034),'sack')
    for i in range(3): oval('Button',(0,-.19,1.02+i*.12),(.023,.018,.023),'gold')
    for s in (-1,1):
        elbow=(s*.41,0,1.12); hand=(s*.50,-.08,1.48 if s>0 else .93)
        taper('Sleeve',(s*.18,0,1.34),elbow,.123,.094,'blue')
        taper('Sleeve cuff',elbow,hand,.099,.075,'navy')
        oval('Mitten',hand,(.074,.07,.085),'sack')
        for i in range(4):
            x,y,z=hand
            taper('Wrist straw',(x+(i-1.5)*.023,y-.034,z),(x+(i-1.5)*.040,y-.045,z+.115),.011,.002,'straw')
    head=group('Scarecrow | pondering',(0,0,1.64),pivot); pivot=head
    oval('Burlap head',(0,0,.02),(.255,.22,.277),'sack')
    for i in range(12):
        a=2*pi*i/12
        taper('Straw hair',(.18*cos(a),.16*sin(a),.20),(.29*cos(a),.24*sin(a),.02+.035*cos(3*a)),.029,.001,'gold')
    eyes(.094,-.204,.058,.033)
    taper('Cloth nose',(0,-.204,.025),(0,-.284,.002),.048,.008,'copper')
    smile(-.198,-.067,.127)
    for i in (-2,-1,0,1,2):
        x=i*.048
        stroke('Smile stitch',[(x-.009,-.207,-.082+.023*abs(i)),(x+.006,-.209,-.045+.021*abs(i))],.007,'hair')
    oval('Floppy brim',(0,0,.225),(.35,.282,.042),'navy',-.10)
    taper('Hat crown',(0,0,.22),(-.06,0,.51),.192,.093,'navy')
    taper('Bent hat tip',(-.06,0,.50),(-.26,.015,.47),.093,.012,'navy')
    animate(head,1,[-5,10,12,0,-5])

def tinman():
    global pivot
    for s in (-1,1):
        x=s*.155
        for z,h,r in [(.18,.35,.085),(.54,.34,.102)]:
            taper('Articulated leg',(x,0,z),(x,0,z+h),r,r*1.1,'tin')
        oval('Hinge',(x,0,.53),(.11,.108,.10),'joint')
        oval('Boot',(x,-.07,.115),(.13,.218,.108),'tin')
    taper('Riveted trunk',(0,0,.86),(0,0,1.50),.24,.31,'tin')
    for z in (.89,1.46):
        taper('Rolled rim',(0,0,z),(0,0,z+.035),.25 if z<1 else .317,.25 if z<1 else .317,'edge')
    for i in range(5): oval('Rivet',(.04,-(.25+i*.011),.99+i*.094),(.022,.018,.022),'copper')
    for s in (-1,1):
        elbow=(s*.43,-.01,1.13); palm=(s*.30,-.235,1.33)
        for a,b in [((s*.28,0,1.45),elbow),(elbow,palm)]: taper('Arm tube',a,b,.078,.068,'tin')
        oval('Elbow hinge',elbow,(.09,.09,.085),'joint')
        oval('Palm',palm,(.11,.10,.05),'edge')
    oval('Leaf',(.29,-.24,1.395),(.113,.064,.016),'leaf')
    oval('Ladybug',(.29,-.24,1.42),(.045,.034,.031),'red')
    oval('Ladybug head',(.33,-.24,1.42),(.018,.023,.020),'ink')
    head=group('Woodman | careful nod',(0,0,1.60),pivot); pivot=head
    taper('Tin face',(0,0,-.06),(0,0,.31),.172,.228,'tin')
    eyes(.083,-.195,.158,.029)
    taper('Pointed nose',(0,-.18,.10),(0,-.31,.074),.052,.008,'tin')
    smile(-.184,.010,.084,'joint')
    oval('Funnel rim',(0,0,.32),(.262,.255,.030),'copper')
    taper('Funnel',(0,0,.33),(.038,0,.55),.234,.053,'tin')
    taper('Spout',(.038,0,.54),(.052,0,.635),.054,.051,'edge')
    animate(head,0,[5,16,21,12,5])

def animal(lion):
    global pivot
    f=1 if lion else .48
    pivot.scale=(f,f,f)
    pivot.rotation_euler.z=radians(28 if lion else -18)
    coat='fur' if lion else 'black'
    oval('Body',(0,.16,.79),(.39,.64,.36),coat)
    for x in (-.235,.235):
        for y in (-.20,.52):
            taper('Leg',(x,y,.13),(x,y,.77),.083,.128,coat)
            oval('Paw',(x,y-.058,.12),(.133,.175,.104),'honey' if lion else coat)
    tail=group('Tail | swish',(0,.68,.82),pivot)
    base=pivot; pivot=tail
    pts=[(0,0,0),(.09,.22,.05),(.22,.32,.23),(.29,.35,.38)]
    stroke('Tail',pts,.041 if lion else .055,coat)
    oval('Tail tuft',pts[-1],(.075,.069,.136),'darkmane' if lion else 'smoke',.33)
    animate(tail,2,[-13,13,18,-9,-13])
    pivot=group('Face | listens',(0,-.32,1.12),base); head=pivot
    if lion:
        for i in range(14):
            a=i*2*pi/14
            oval('Carved mane lock',(.32*sin(a),.018,.35*cos(a)),(.137,.18,.24),'mane' if i%3 else 'darkmane',a)
    if not lion:
        for i in range(15):
            a=i*2*pi/15
            taper('Scruffy ruff',(.225*cos(a),-.10,.07+.195*sin(a)),(.33*cos(a),-.08,.012+.27*sin(a)),.063,.004,'black' if i%3 else 'smoke')
    else:
        for i in range(18):
            a=i*2*pi/18
            taper('Mane tip',(.31*sin(a),.045,.35*cos(a)),(.472*sin(a+.085),.06,.48*cos(a+.085)),.098,.012,'darkmane' if i%4==0 else 'mane')
    oval('Face',(0,-.09,.04),(.305,.25,.29), 'honey' if lion else coat)
    for s in (-1,1):
        if lion:
            oval('Ear',(s*.244,-.068,.265),(.093,.061,.10),'fur')
            oval('Inner ear',(s*.244,-.116,.27),(.054,.022,.058),'darkmane')
        else:
            taper('Alert ear',(s*.192,-.058,.22),(s*.252,-.02,.46 if s>0 else .37),.106,.008,'smoke')
            for i in range(3):
                oval('Whiskery cheek',(s*(.19+.025*i),-.237,-.022+.046*i),(.081,.09,.13),'smoke',-s*.55)
        oval('Muzzle',(s*.078,-.309,-.027),(.106,.10,.081),'cream' if lion else 'smoke')
        stroke('Brow',[(s*.063,-.314,.175),(s*.16,-.284,.14)],.018,'darkmane' if lion else 'smoke')
    eyes(.104,-.313,.096,.036)
    oval('Nose',(0,-.398,.024),(.077,.055,.051),'ink')
    animate(head,1,[0,-7,4,7,0] if lion else [-9,9,16,-5,-9])

actors=[('Dorothy',dorothy,-2.73),('Toto',lambda:animal(False),-1.79),('Scarecrow',scarecrow,-.73),('Tin-Woodman',tinman,.68),('Cowardly-Lion',lambda:animal(True),2.24)]
for name,build,x in actors:
    if '--dorothy' in __import__('sys').argv and name!='Dorothy':continue
    root=group(name,(0,0,0)); pivot=root
    build()
    if name=='Dorothy':
        # Merge static trim per pivot; keep animated parts individually addressable.
        for parent in [root,*[o for o in root.children_recursive if o.type=='EMPTY']]:
            parts=[o for o in parent.children if o.type in ('CURVE','MESH') and not o.name.startswith(('Silver slipper','Stocking','Slipper strap'))]
            if not parts: continue
            bpy.ops.object.select_all(action='DESELECT')
            for obj in parts:obj.select_set(True)
            bpy.context.view_layer.objects.active=parts[0]
            bpy.ops.object.convert(target='MESH')
            bpy.ops.object.join()
    scene.frame_set(1)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in [root,*root.children_recursive]: obj.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),use_selection=True,export_animations=True,export_animation_mode='SCENE',export_frame_range=True)
    root.location.x=x
