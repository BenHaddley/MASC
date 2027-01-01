"""Build the original Nautilus cutaway in metres. Run from the repository root in a new Blender process."""
import math as m
import os
import bpy as b

b.ops.wm.read_factory_settings(use_empty=True)
pi=m.pi
def paint(name,col,metal=.24,rough=.29):
    mat=b.data.materials.new(name)
    mat.use_nodes=True
    node=mat.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=(*col,1)
    node.inputs['Metallic'].default_value=metal
    node.inputs['Roughness'].default_value=rough
    return mat
yellow=paint('Safety amber',(1,.58,.006))
white=paint('Ceramic',(.83,.91,.93))
black=paint('Graphite',(.012,.028,.047),.5)
steel=paint('Titanium',(.38,.53,.61),.78)
blue=paint('Optical coating',(.008,.13,.22),.6,.08)
red=paint('Recovery',(.95,.065,.01))
green=paint('Beacon',(.03,1,.46))
groups={}
def group(name,x=0,y=0,z=0):
    global parent
    parent=b.data.objects.new(name,None)
    b.context.scene.collection.objects.link(parent)
    parent.location=(x,y,z)
    groups[name]=parent
def finish(mat,smooth=True):
    obj=b.context.object
    obj.data.materials.append(mat)
    obj.parent=parent
    if smooth:
        for p in obj.data.polygons:p.use_smooth=True
    return obj
def ball(x,y,z,rad,mat):
    b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=(x,y,z))
    o=finish(mat)
    o.scale=rad if isinstance(rad,tuple) else (rad,)*3
    return o
def cyl(x,r,l,mat,y=0,z=0,up=False,r2=None):
    b.ops.mesh.primitive_cone_add(vertices=48,radius1=r,radius2=r if r2 is None else r2,depth=l,location=(x,y,z),rotation=(0,0,0) if up else (0,pi/2,0))
    obj=finish(mat)
    for p in obj.data.polygons:
        if len(p.vertices)>4:p.use_smooth=False
    return obj
def box(x,y,z,dims,mat,bevel=.003):
    b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=finish(mat,False)
    o.dimensions=dims
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Edge','BEVEL')
    mod.width=bevel
    mod.segments=2
    b.ops.object.modifier_apply(modifier=mod.name)
    return o

group('Hull')
cyl(-.025,.136,1.47,steel)
ball(.705,0,0,(.22,.147,.147),yellow)
cyl(-.76,.048,.34,yellow,r2=.144)
for a,d,mat in [(-.575,.175,yellow),(-.32,.307,yellow),(.055,.425,white),(.42,.277,yellow),(.635,.14,yellow)]:
    cyl(a,.15,d,mat)
for x in (-.61,-.47,-.16,.27,.56):
    cyl(x,.152,.018,black)
    cyl(x-.01,.151,.003,steel)
    for i in range(12):
        ang=i*pi/6
        ball(x,.151*m.sin(ang),.151*m.cos(ang),.004,steel)
for s in (-1,1):
    for x in (-.325,.42):
        box(x,s*.147,0,(.19,.008,.064),black,.004)
        box(x,s*.149,0,(.186,.008,.06),yellow,.004)
        for u in (-.086,.086):
            for v in (-.022,.022):ball(x+u,s*.153,v,.003,steel)
    for label,h,z in [('MASC-01',.067,.023),('OCEAN RESEARCH',.022,-.031)]:
        b.ops.object.text_add(location=(.055,s*.151,z),rotation=(pi/2,0,0 if s<0 else pi))
        o=b.context.object
        o.data.body=label
        o.data.align_x=o.data.align_y='CENTER'
        o.data.size=h
        o.data.extrude=.0006
        o.data.resolution_u=3
        b.ops.object.convert(target='MESH')
        finish(black,False)

group('Motor',-.936)
cyl(0,.035,.105,black)
cyl(.012,.04,.056,steel)
b.ops.mesh.primitive_torus_add(major_radius=.112,minor_radius=.009,major_segments=48,minor_segments=10,rotation=(0,pi/2,0),location=(-.02,0,0))
finish(yellow).scale.z=3.2
for a in (0,pi/2,pi,3*pi/2):
    box(.004,.06*m.cos(a),.06*m.sin(a),(.018,.098,.006),black).rotation_euler.x=a
group('Propeller',-.971)
for i in range(5):
    a=i*2*pi/5
    blade=ball(0,.061*m.cos(a),.061*m.sin(a),(.011,.044,.02),black)
    blade.rotation_euler=(a,0,0)
    blade.rotation_euler.rotate_axis('Y',.49)
cyl(-.007,.026,.035,yellow)
for name,hor in [('Rudder',False),('Planes',True)]:
    group(name,-.74)
    for s in (-1,1):
        fin=box(-.02,.16*s if hor else 0,0 if hor else .16*s,(.119,.164 if hor else .014,.014 if hor else .164),yellow,.006)
        fin.rotation_euler[2 if hor else 1]=s*(.23 if hor else -.23)
group('Thruster',-.33)
for s in (-1,1):
    cyl(0,.064,.025,black,0,s*.145,True)
    cyl(0,.047,.028,steel,0,s*.145,True)
    for x in range(-3,4):box(x*.011,0,s*.16,(.006,.062,.003),black)
group('Science',.43)
cyl(0,.058,.042,steel,0,-.154,True)
for x in (-.02,0,.02):
    cyl(x,.008,.047,black,0,-.19,True)
    cyl(x,.006,.018,steel,0,-.22,True)
group('Sonar',.92)
cyl(0,.062,.026,black)
ball(.014,0,0,(.025,.052,.052),blue)
group('Cameras',.82)
for s in (-1,1):
    cyl(.033,.023,.055,steel,.077*s,-.05)
    ball(.06,.077*s,-.05,.018,blue)
    ball(.05,.084*s,.048,.017,white)
group('Modem',.36)
cyl(0,.041,.04,black,0,.154,True)
ball(0,0,.17,(.04,.04,.035),blue)
group('Navigation',.025)
cyl(0,.062,.047,black,0,-.152,True)
for x in (-.021,.021):
    for y in (-.021,.021):cyl(x,.016,.014,steel,y,-.18,True)
cyl(0,.037,.016,white,0,.15,True)
group('Radio',-.48)
cyl(0,.014,.17,black,0,.205,True)
ball(0,0,.29,.014,green)
group('Recovery',-.09)
box(0,0,.151,(.084,.072,.034),red,.009)
box(0,0,.17,(.018,.075,.006),white)
group('Battery',-.24)
for i in range(6):
    for j in range(3):cyl(0,.018,.28,blue,(i-2.5)*.038,(j-1)*.041)
group('Computer',.21)
for z in (-.04,0,.04):
    box(0,0,z,(.23,.16,.007),green)
    for x in (-.07,.02):box(x,0,z+.01,(.05,.07,.016),black)
# One mesh per material group, preserving engineering pivots.
for root in groups.values():
    b.ops.object.select_all(action='DESELECT')
    for ob in root.children:ob.select_set(True)
    b.context.view_layer.objects.active=root.children[0]
    if len(root.children)>1:b.ops.object.join()
    b.context.object.name=root.name+'-mesh'
b.ops.export_scene.gltf(filepath=os.path.abspath('public/nautilus.glb'),export_format='GLB',export_yup=True,export_animations=False)

