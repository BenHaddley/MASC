"""MASC-01 in metres. Run blender -b --factory-startup --python scripts/nautilus.py."""
import math as m
from pathlib import Path
import bpy as b
import bmesh
from mathutils import Vector, Matrix

web=Path('public/models/nautilus').resolve()
source=Path('assets/models/nautilus').resolve()
for d in [web,source]: d.mkdir(parents=True,exist_ok=True)
pi=m.pi
sin,cos=m.sin,m.cos

def paint(name,col,metal=.18,rough=.29,glow=0,alpha=1):
    mat=b.data.materials.new(name)
    mat.use_nodes=True
    node=mat.node_tree.nodes.get('Principled BSDF')
    for key,value in [('Base Color',(*col,1)),('Metallic',metal),('Roughness',rough),('Alpha',alpha),('Emission Color',(*col,1)),('Emission Strength',glow)]:
        node.inputs[key].default_value=value
    return mat

def group(name,x=0,y=0,z=0,inside='MASC_01_ROOT'):
    global parent
    parent=b.data.objects.new(name,None)
    parent.empty_display_size=.035
    b.context.scene.collection.objects.link(parent)
    if inside:parent.parent=groups[inside]
    parent.location=(x,y,z)
    groups[name]=parent

def mesh(name,verts,faces,mat,smooth=True):
    data=b.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    obj=b.data.objects.new(name,data)
    b.context.scene.collection.objects.link(obj)
    obj.parent=parent
    data.materials.append(mat)
    if smooth:data.polygons.foreach_set('use_smooth',[True]*len(faces))
    return obj

def revolve(profile,mat,n=0,origin=(0,0,0),axis=(1,0,0),name='Turned part'):
    n=n or N
    verts=[];faces=[]
    a=Vector(axis).normalized()
    u=Vector((0,1,0)) if abs(a.y)<.8 else Vector((0,0,1))
    v=a.cross(u).normalized()
    u=v.cross(a)
    for t,r in profile:
        for i in range(n):
            ang=2*pi*i/n
            verts.append(Vector(origin)+a*t+r*(u*cos(ang)+v*sin(ang)))
    for i in range(len(profile)-1):
        for j in range(n):
            k=i*n+j;l=i*n+(j+1)%n
            faces.append((k,l,l+n,k+n))
    return mesh(name,verts,faces,mat)

def tube(org,d,r,mat,axis=(1,0,0),n=0,bevel=.001):
    t=d*.5
    b=min(bevel,t*.6,r*.5)
    return revolve([(-t,0),(-t,r-b),(-t+b,r),(t-b,r),(t,r-b),(t,0)],mat,n or N//2,org,axis)

def rounded(x,y,z,dims,mat,bevel=.002):
    b.ops.mesh.primitive_cube_add(size=1)
    obj=b.context.object
    obj.dimensions=dims
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.parent=parent
    obj.location=(x,y,z)
    obj.data.materials.append(mat)
    mod=obj.modifiers.new('Radius','BEVEL')
    mod.width=bevel;mod.segments=1+lod
    b.ops.object.modifier_apply(modifier=mod.name)
    return obj

def cap(org,axis,r,length,mat,segments=0):
    k=4+lod*3
    return revolve([(length*sin(i*pi/2/k),r*cos(i*pi/2/k)) for i in range(k+1)],mat,segments or N//2,org,axis)

def fast(x,a,r):
    axis=(0,-cos(a),sin(a))
    org=Vector((x,axis[1]*r,axis[2]*r))
    n=[5,7,10][lod]
    revolve([(0,.0048),(.001,.0048),(.0017,.0034),(.0017,0)],steel,n,org,axis,'Fastener')
    if lod:revolve([(.00175,.0018),(.00175,0)],black,6,org,axis,'Hex socket')

def panels(x,w,sector,span):
    # Concentric strips with radiused corners conform to the cylindrical casing.
    for r,trim,mat in [(.15045,0,black),(.1516,.0022,yellow)]:
        k=6+5*lod;h=w/2-trim;arc=span-trim/r
        vs=[]
        for j in range(2*k+1):
            a=sector+arc*(j/k-1)
            z=max(0,.018-r*arc*(1-abs(j/k-1)))
            edge=h-.018+m.sqrt(max(0,.018**2-z**2))
            for dx in [-edge,edge]:vs.append((x+dx,-cos(a)*r,sin(a)*r))
        mesh('Conformal panel',vs,[(i,i+1,i+3,i+2) for i in range(0,4*k,2)],mat)
    for dx in [-1,1]:
        for k in [-1,1]: fast(x+dx*(w/2-.016),sector+k*(span-.08),.1517)

def text(s):
    b.ops.object.text_add()
    obj=b.context.object
    obj.data.body='MASC-01'
    path=Path('/System/Library/Fonts/Supplemental/Arial Narrow Bold.ttf')
    if path.exists():obj.data.font=b.data.fonts.load(str(path))
    obj.data.align_x=obj.data.align_y='CENTER'
    obj.data.size=.112
    obj.data.resolution_u=2+lod
    b.ops.object.convert(target='MESH')
    obj=b.context.object
    shape=bmesh.new()
    shape.from_mesh(obj.data)
    bmesh.ops.triangulate(shape,faces=list(shape.faces))
    bmesh.ops.subdivide_edges(shape,edges=list(shape.edges),cuts=[1,2,3][lod],use_grid_fill=True)
    shape.to_mesh(obj.data)
    shape.free()
    xs=[v.co.x for v in obj.data.vertices]
    ys=[v.co.y for v in obj.data.vertices]
    for v in obj.data.vertices:
        x,z,_=v.co
        a=((z-min(ys))/(max(ys)-min(ys))-.5)*.49+.15
        v.co=(s*((x-min(xs))/(max(xs)-min(xs))-.5)*.322,-s*.1511*cos(a),.1511*sin(a))
    obj.name='Hull identification'
    obj.parent=parent
    obj.data.materials.append(ink)

for lod,suffix,N in [(0,'-low',28),(1,'-medium',48),(2,'',88)]:
    b.ops.wm.read_factory_settings(use_empty=True)
    yellow=paint('Signal yellow enamel',(.87,.52,.002),.32,.26)
    white=paint('Porcelain white',(.66,.72,.76),.25,.33)
    black=paint('Graphite elastomer',(.009,.017,.024),.15,.45)
    ink=paint('Black stencil',(.001,.002,.003),.0,.79)
    composite=paint('Carbon reinforced nylon',(.012,.026,.036),.35,.29)
    steel=paint('Brushed stainless',(.32,.39,.42),.82,.26)
    blue=paint('Camera glass',(.004,.041,.067),.58,.09)
    glass=paint('Clear acrylic',(.51,.82,.94),.19,.085,0,.27)
    lamp=paint('Survey lamp',(.85,.96,1),.12,.13,2)
    green=paint('Starboard lamp',(.02,.87,.44),.15,.25,1)
    red=paint('Port lamp',(.98,.068,.012),.1,.25,1)
    groups={}
    group('MASC_01_ROOT',inside=None)
    group('Hull')
    revolve([(-.92,.023),(-.87,.03),(-.799,.06),(-.709,.098),(-.63,.127),(-.555,.145),(-.514,.149),(-.48,.15),(-.24,.15)],yellow)
    revolve([(-.52,.147),(.75,.147)],black)
    for lo,hi in [(-.47,-.245),(.245,.486),(.53,.708)]:
        revolve([(lo,.147),(lo+.004,.15),(hi-.003,.15),(hi,.147)],yellow)
        if lod: 
            for a in [0,pi]:panels((lo+hi)/2,hi-lo-.017,a+.19,.36)
    for x,w,r,mat in [(-.615,.021,.132,black),(-.49,.024,.15,black),(-.245,.012,.15,steel),(.245,.012,.15,steel),(.508,.048,.15,black),(.704,.004,.15,steel)]:
        revolve([(x-w/2,r-.008),(x-w/2,r),(x-w/2+.002,r+.002),(x+w/2-.002,r+.002),(x+w/2,r),(x+w/2,r-.008)],mat)
        if lod and mat!=black:
            for i in range(12):fast(x,2*pi*i/12,r+.002)
    for side in [-1,1]:
        if lod:
            for x in [-.43,-.3,.33,.45,.566,.664]:
                for a in [-.56,.91]:fast(x,a+(0 if side==1 else pi),.15)
        for x in [-.406,.407]:
            rounded(x,side*.04,.145,(.112,.047,.016),black)
            rounded(x,side*.04,.155,(.094,.044,.013),yellow,.005)
    group('EquipmentHousing',inside='Hull')
    revolve([(-.242,.148),(-.238,.15),(.238,.15),(.242,.148)],white)
    for side in [-1,1]:text(side)
    group('Nose',inside='Hull')
    revolve([(.7,.15),(.726,.1498),(.776,.147),(.821,.141),(.862,.133),(.901,.12),(.938,.103),(.965,.081),(.982,.058),(.99,.036),(.991,0)],yellow)
    if lod:
        for a in [0,pi]:
            for x,r in [(.74,.1494),(.856,.134)]:fast(x,a,r)
            vs=[]
            for x,r in [(.703,.15),(.726,.1498),(.776,.147),(.821,.141),(.862,.133),(.901,.12),(.938,.103),(.965,.081)]:
                for z in [-.001,.001]:vs.append((x,-cos(a)*(r+.0004),z))
            mesh('Nose split',vs,[(i,i+1,i+3,i+2) for i in range(0,14,2)],black)
    group('Sonar',.966)
    tube((0,0,0),.025,.032,black)
    group('Cameras',.973)
    group('CameraLens',inside='Cameras')
    for side in [-1,1]:
        optic=Vector((.765,.644*side,0))
        focus=Vector((-.024,.084*side,0))
        tube(focus,.029,.046,black,optic)
        tube(focus+optic*.014,.004,.04,composite,optic)
        tube(focus+optic*.016,.003,.031,ink,optic)
        cap(focus+optic*.018,optic,.027,.008,blue)
    group('Headlight',inside='Cameras')
    for side in [-1,1]:
        direction=Vector((.52,side*.84,-.19)).normalized()
        loc=Vector((-.149,.127*side,-.042))
        tube(loc,.022,.026,black,direction)
        tube(loc+direction*.011,.006,.022,steel,direction)
        cap(loc+direction*.014,direction,.017,.006,lamp)
        tube((-.071,.098*side,.047),.015,.008,composite,direction,12)
    group('Radio',.047,0,.146)
    group('Antenna',inside='Radio')
    up=(0,0,1)
    tube((0,0,0),.016,.022,steel,up)
    tube((0,0,.051),.094,.014,black,up)
    cap((0,0,.098),up,.014,.004,composite)
    group('Modem',.382,0,.14)
    tube((0,0,.008),.019,.061,black,up)
    tube((0,0,.022),.011,.057,steel,up)
    tube((0,0,.032),.012,.053,black,up)
    group('SensorDome',inside='Modem')
    tube((0,0,.044),.03,.029,composite,up)
    tube((0,-.024,.052),.017,.015,blue,(0,-1,0),12)
    cap((0,0,.038),up,.052,.054,glass)
    group('NavigationLights',inside='Hull')
    for i in [-1,1]:tube((-.334,i*.129,.076),.013,.007,green if i==-1 else red,(0,i,.59),10)
    group('Recovery',-.232,0,.151)
    for x in [0,.41]:
        rounded(x,0,.005,(.079,.046,.014),black)
        rounded(x,0,.014,(.049,.018,.016),steel,.006)
    group('Thruster',-.356)
    for sign in [-1,1]:
        tube((0,0,.145*sign),.018,.043,black,up)
        if lod:
            for i in range(-3,4):rounded(i*.009,0,.155*sign,(.004,.053,.003),steel,.0005)
    group('Navigation',-.046,0,-.14)
    tube((0,0,0),.028,.049,black,up)
    group('Science',.368,0,-.143)
    tube((0,0,0),.022,.046,steel,up)
    for x in [-.021,0,.021]:tube((x,0,-.012),.026,.006,black,up,10)
    group('Motor',-.898)
    tube((0,0,0),.114,.029,black)
    tube((-.025,0,0),.065,.031,steel)
    group('PropellerShroud',inside='Motor')
    revolve([(-.104,.134),(-.104,.14),(-.101,.143),(-.006,.143),(-.001,.139),(-.001,.133),(-.005,.13),(-.1,.13),(-.104,.134)],yellow)
    for i in range(3):
        a=i*2*pi/3
        rounded(-.011,.074*cos(a),.074*sin(a),(.021,.115,.008),composite).rotation_euler.x=a
    group('Propeller',-.967)
    for j in range(6):
        vs=[];fs=[]
        for i in range(10):
            u=i/9
            for q in [-1,1]:
                a=j*pi/3+u*u*.43+q*(.025+.28*sin(u*pi)**.6)
                r=.016+.11*u
                vs.append((q*.014*sin(u*pi),cos(a)*r,sin(a)*r))
                if i and q==1:fs.append((i*2-2,i*2-1,i*2+1,i*2))
        o=mesh('Twisted blade',vs,fs,composite)
        mod=o.modifiers.new('Blade thickness','SOLIDIFY');mod.thickness=.003
    tube((0,0,0),.049,.022,composite)
    cap((-.02,0,0),(-1,0,0),.02,.018,steel)
    for assembly,hor in [('Rudder',False),('Planes',True)]:
        group(assembly,-.724)
        for side in [-1,1]:
            group(('DivePlaneLeft' if side>0 else 'DivePlaneRight') if hor else ('RudderUpper' if side>0 else 'RudderLower'),inside=assembly)
            pts=[(-.106,.049),(.072,.049),(-.002,.245),(-.021,.254),(-.112,.254),(-.117,.246)]
            vs=[]
            for sign in [-1,1]:
                for x,y in pts:vs.append((x,side*y,sign*.009) if hor else (x,sign*.009,side*y))
            fs=[tuple(range(6)),tuple(range(11,5,-1))]+[(i,i+6,(i+1)%6+6,(i+1)%6) for i in range(6)]
            fin=mesh('Foil',vs,fs,yellow,False)
            if (hor and side<0) or (not hor and side>0):fin.data.flip_normals()
            mod=fin.modifiers.new('Foil radius','BEVEL');mod.width=.005;mod.segments=lod+1
            tube((0,.103*side,0) if hor else (0,0,.103*side),.059,.012,steel,(0,1,0) if hor else up,12)
    group('Battery',-.208)
    for j in range(4 if lod else 1):tube((0,(j-1.5)*.044,0),.24,.021,blue,n=10)
    group('Computer',.135)
    for z in [-.034,0,.034]:
        rounded(0,0,z,(.173,.124,.006),green)
        rounded(.02,0,z+.009,(.048,.045,.014),black)

    b.ops.object.select_all(action='DESELECT')
    for obj in b.context.scene.objects:
        if obj.type=='MESH':obj.select_set(True);b.context.view_layer.objects.active=obj
    b.ops.object.convert(target='MESH')
    if lod==2:
        b.context.preferences.filepaths.save_version=0
        b.ops.wm.save_as_mainfile(filepath=str(source/'MASC-01.blend'),compress=True)
    for root in groups.values():
        meshes=[ob for ob in root.children if ob.type=='MESH']
        if len(meshes)<2:continue
        b.ops.object.select_all(action='DESELECT')
        for ob in meshes:ob.select_set(True)
        b.context.view_layer.objects.active=meshes[0]
        b.ops.object.join()
        b.context.object.name=root.name+'-mesh'
    b.ops.export_scene.gltf(filepath=str(web/('MASC-01'+suffix+'.glb')),export_format='GLB',export_yup=True,export_animations=False)

