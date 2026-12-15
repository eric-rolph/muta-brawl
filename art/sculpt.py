"""Muta-Brawl • model and render all interchangeable monster parts in Blender.
Run in a dedicated environment with Python 3.13 and bpy==5.3.1.
Example: python art/sculpt.py Normal Toxic Volcanic Cybernetic
The game uses four small WebP atlases, no Blender install at runtime.
"""
import math
import os
from pathlib import Path
import sys

import bpy
from mathutils import Vector, Euler, Matrix

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'beasts'
OUT.mkdir(parents=True, exist_ok=True)
SPECIES = {
    # scales, raised scales, dark armor, soft belly, accents, iris, claws
    'Normal': ('e96522','ff9f35','56233a','ffdc95','f43435','ffc51b','ffefc6'),
    'Toxic': ('4db91e','a7ff23','0a443f','cbf33c','ed3f9a','ff441c','fff2b1'),
    'Volcanic': ('352639','614052','181628','ff4611','ff3103','ffed42','21172b'),
    'Cybernetic': ('1565cb','35c9ff','0c1835','d4edff','0bffff','1affff','c8eeff'),
}
PI = math.pi
TILE = 4.8
PIXELS = int(os.environ.get('MUTA_TILE',528))
SAMPLES = int(os.environ.get('MUTA_SAMPLES',20))
ATLAS = [
    'head', 'torso', 'tail',
    'a1', 'a2', 'fist',
    'b1', 'b2', 'paw',
    'leg', 'foot', 'jaw',
    'blink', 'crown', 'thigh', 'far_thigh'
]


def linear(h):
    return tuple((i / 255 / 12.92 if i < 11 else ((i / 255+.055) / 1.055)**2.4)
                 for i in bytes.fromhex(h))


def material(h, metal=0, rough=.36, glow=0):
    m = bpy.data.materials.new(h)
    if not m.node_tree: m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    rgb = (*linear(h),1)
    bsdf.inputs['Base Color'].default_value = rgb
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if glow:
        bsdf.inputs['Emission Color'].default_value = rgb
        bsdf.inputs['Emission Strength'].default_value = glow
    return m


def tile(name):
    global offset
    k = ATLAS.index(name)
    offset = Vector(((k%4-1.5)*TILE,0,(1.5-k//4)*TILE))


def mount(o,p,m,r=None):
    o.location = Vector(p)+offset
    if r is not None:
        o.rotation_mode='QUATERNION'
        o.rotation_quaternion = Euler(r).to_quaternion() if isinstance(r,tuple) else r
    o.data.materials.append(m)
    for f in o.data.polygons:
        f.use_smooth=True
    return o


def ball(p,d,m,r=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18)
    o = mount(bpy.context.object,p,m,r)
    o.scale=(d,d,d) if isinstance(d,(int,float)) else d
    return o


def box(p,d,m,bevel=.08,r=None):
    bpy.ops.mesh.primitive_cube_add()
    o = mount(bpy.context.object,p,m,r)
    o.data.transform(Matrix.Diagonal((*d,1)))
    bevelled(o,min(bevel,min(d)*.95))
    return o


def bevelled(o,w):
    b=o.modifiers.new('Radiused corners','BEVEL')
    b.width=w
    b.segments=4
    b.harden_normals=True
    o.modifiers.new('Polish','WEIGHTED_NORMAL')


def spike(a,b,r,m,tip=.008,segments=24,edge=.014):
    v=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=segments,radius1=r,radius2=tip,depth=v.length)
    o=mount(bpy.context.object,(Vector(a)+Vector(b))/2,m,v.to_track_quat('Z','Y'))
    if edge: bevelled(o,edge)
    return o


def tube(path,m,sides=18):
    """Tapered curved mesh, including horns, dorsal ridges and tails."""
    verts=[]
    faces=[]
    last=Vector((0,1,0))
    for i,(*p,w) in enumerate(path):
        along=(Vector(path[min(len(path)-1,i+1)][:3])-Vector(path[max(0,i-1)][:3])).normalized()
        side=last.cross(along).normalized()
        last=along.cross(side)
        for j in range(sides):
            a=2*PI*j/sides
            verts.append(Vector(p)+w*(math.cos(a)*side+math.sin(a)*last))
            ix=i*sides
            n=(j+1)%sides
            if i:
                faces.append((ix+j-sides,ix+n-sides,ix+n,ix+j))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple(range(len(verts)-sides,len(verts))))
    mesh=bpy.data.meshes.new('taper')
    mesh.from_pydata(verts,[],faces)
    o=bpy.data.objects.new('sweep',mesh)
    bpy.context.collection.objects.link(o)
    mount(o,(0,0,0),m)
    return o


def shape(p,d,m,r=None):
    if bot: return box(p,d,m,.22,r)
    if lava: return box(p,d,m,.26,r)
    return ball(p,d,m,r)


def plate(p,d,m,ang=0):
    return box(p,d,m,min(d)*.75,(0,ang,0))


def sculpt_head(blink=False):
    tile('blink' if blink else 'head')
    if bot:
        # Swept fins on the back of the helmet, a luminous cyclops visor.
        for x,y in ((.48,.44),(-.72,-.45)):
            plate((x-.36,y,.88),(.20,.15,.87),high,-.53)
            plate((x-.26,y-.11,.79),(.12,.12,.56),shell,-.53)
        shape((0,0,.15),(1.1,.83,.89),shell)
        plate((-.18,0,.91),(.7,.7,.18),high,.05)
        for i in (-1,0,1):
            plate((-.15+i*.25,-.75,.95),(.064,.09,.11),dark,.32)
        plate((.34,-.67,.16),(.95,.31,.50),dark,.04)
        plate((.43,-.96,.16),(.84,.088,.027 if blink else .11),accent,-.02)
        if not blink:
            ball((.50,-1.05,.16),(.25,.09,.27),ink)
            ball((.50,-1.14,.16),(.16,.08,.18),eye)
        plate((-.30,-.065,.84),(.064,.84,.31),dark,.41)
        plate((-.30,-.15,.84),(.026,.78,.30),accent,.41)
        for i in range(2):
            s=1 if i==0 else -1
            plate((.45-.52*s,-.94,.54),(.62 if i==0 else .38,.19,.16),high,.32*s)
        spike((-.86,-.9,.06),(-.86,-1.16,.06),.43,dark,.43,8)
        spike((-.86,-1.16,.06),(-.86,-1.19,.06),.31,high,.31,8)
        spike((-.86,-1.19,.06),(-.86,-1.24,.06),.19,dark,.19,8)
        spike((-.86,-1.24,.06),(-.86,-1.27,.06),.10,accent,.10,8)
        plate((.46,-.84,-.46),(.80,.24,.24),bone,.03)
        for i in range(5):
            plate((.16+i*.22,-1.08,-.46),(.061,.03,.16),dark,-.20)
        if blink: return
        tile('jaw')
        plate((.36,-.56,-.73),(.79,.45,.23),shell,.02)
        plate((.51,-.93,-.76),(.37,.14,.13),high,.02)
        return

    # Large upper skull, undercut cheeks, dark face mask.
    shape((-.05,0,.11),(1.12,.83,.98),shell)
    if lava:
        tube([(-.72,-.83,1.02,.048),(-.56,-.83,.78,.054),(-.39,-.83,.94,.06),
              (-.19,-.83,.69,.044),(.11,-.83,1.14,.068)],accent,8)
        tube([(-.95,-.99,.45,.042),(-.86,-.99,.12,.05),(-.76,-.99,.2,.051),
              (-.68,-.99,-.09,.058)],accent,8)
        for i in range(4):
            x=-1.10+i*.53
            spike((x,0,.72),(x-.36,0,1.42+.25*math.sin(i)),.31,dark,.15,5,.035)
            spike((x-.24,0,1.08),(x-.51,0,1.68+.25*math.sin(i)),.241,accent,.047,5)
        for x,y,s in ((-.86,-.52,-1),(.83,.06,1)):
            spike((x,y,.20),(x+.7*s,y,1.68),.4,accent,.045,6)
            spike((x,y,.29),(x+.54*s,y,1.35),.43,dark,.19,6,.04)
            plate((x,y-.34,.07),(.20,.18,.52),high,.52*s)
    elif toxic:
        for i in range(5):
            x=-.93+i*.36
            spike((x,0,.70),(x-.55,0,1.1+.18*i),.27,dark,.018,12)
            spike((x,-.096,.84),(x-.523,-.125,1.16+.18*i),.16,accent,.007,12)
        ball((-.92,-.36,-.10),(.55,.41,.48),dark)
        for i in range(3):
            x=-1.16+i*.195
            ball((x,-.751,-.087-i*.084),(.102,.061,.115),accent)
        for i in range(3):
            spike((-.84,-.26,.47-i*.34),(-1.6+i*.13,-.24,.63-i*.53),.29,high)
    else:
        # Two horns curve up and forward. Dark bases carry warm bands.
        for x,y,s in ((.68,.06,1),(-.84,-.44,-1)):
            ball((x,y,.67),(.44,.44,.40),dark)
            spike((x,y,.68),(x+s*.32,y,.9),.405,high,.38,20)
            tube([(x+s*.26,y,.86,.34),(x+s*.5,y,1.1,.29),
                  (x+s*.64,y,1.42,.21),(x+s*.65,y,1.74,.11),
                  (x+s*.55,y,2.01,.009)],bone)
        for i in range(3):
            spike((-.55+i*.39,.01,.86),(-.86+i*.39,.02,1.30+i*.02),.235,dark)
        ball((-.79,-.4,-.14),(.45,.42,.51),high)
        for i in range(2):
            spike((-.94,-.55,.08-i*.24),(-1.46+i*.19,-.48,.26-i*.58),.20,shell)
    # Eyes with downsloping brow and a single sharp specular highlight.
    for far in (True,False):
        x,y,sgn=(.94,-.53,1) if far else (-.08,-.82,-1)
        w=.28 if far else .46
        tilt=(0,-.36*sgn,0)
        ball((x,y,.18),(w+.12,.22,.405),ink,tilt)
        if not blink: ball((x+.042,y-.13,.171),(w,.16,.286),eye,tilt)
        pupil=x+(.075 if far else .14)
        if blink:
            ball((x+.042,y-.18,.208),(w+.09,.156,.286),shell,tilt)
            ball((x+.045,y-.337,.136),(w,.026,.042),ink,tilt)
        elif not lava:
            ball((pupil,y-.27,.137),(.073 if toxic else .119,.046,.183),ink,(0,.16,0))
            ball((pupil+.05,y-.308,.215),.046,white)
        ball((x-.04,y-.16,.49),(w+.155,.22,.192),high if not lava else dark,(0,-.42*sgn,0))
        ball((x-.05,y-.1,.59),(w+.095,.185,.146),shell,(0,-.42*sgn,0))

    # Jaw hinge and gumline. The lower mandible gets a separate animation track.
    ball((.32,-.58,-.45),(.98,.57,.465),ink)
    ball((.36,-.97,-.64),(.72,.20,.245),red)
    shape((.83 if toxic else .66,-.84,-.217),(1.055 if toxic else .876,.49,.303),
          high if not lava else shell,(0,.024,0))
    if lava:
        plate((.58,-1.338,-.34),(.65,.035,.041),accent)
        for j in range(3):
            plate((.27+j*.19,-1.337,-.202),(.048,.036,.105),dark,.24)
    for x in ((1.55,1.27) if toxic else (1.21,.84)):
        ball((x,-1.26 if x<1 else -1.18,-.14),(.082,.038,.066),dark,(0,.42,0))
    if toxic:
        spike((1.45,-.96,-.078),(1.63,-1.0,.42),.164,bone)
    for i in range(7):
        x=-.42+i*(.326 if toxic else .271)
        z=-.381-.056*math.sin(i*.56)
        y=-1.22+(.24 if i==0 else .10 if i in (1,6) else 0)
        spike((x,y,z),(x+.022,y-.034,z-(.38 if i in (1,5) else .218)),.135,ivory,.025,10)
    for i in range(3):
        ball((-.76+.12*i,-.87,-.19+.049*i),.048,dark)
    if blink: return
    tile('jaw')
    shape((.51 if toxic else .376,-.63,-.838),(1.10 if toxic or lava else .973,.55,.291),
          belly if not lava else dark,(0,.046,0))
    if lava:
        for x in (-.373,1.17):
            spike((x,-.93,-.74),(x-.15,-1.141,-.11),.211,ivory,.032,7)
        tube([(-.51,-1.093,-.75,.041),(-.173,-1.194,-.91,.06),(.278,-1.194,-.80,.05),
              (.39,-1.194,-1.117,.051)],accent,8)
    if toxic:
        tube([(.67,-1.08,-.79,.112),(1.2,-1.147,-.81,.084),(1.63,-1.217,-.71,.07),
              (1.96,-1.322,-.88,.016)],accent,14)
    for x in (-.331,.08,.51,.94,1.209):
        spike((x,-1.092,-.76),(x+.04,-1.173,-.54 if x>.1 else -.406),.14,ivory,.025,12)
    if not toxic:
        for i in range(3):
            spike((.05+i*.34,-.77,-1.0),(.05+i*.34,-.77,-1.26+.035*i),.13,dark)


def sculpt_torso():
    tile('torso')
    shape((-.10,0,-.43),(.92,.76,.98),dark)
    shape((-.08,0,.13),(1.24,.87,1.17),shell)
    shape((.33,-.6,.24),(.96,.35,.84),belly if not lava else dark)
    for i in range(3):
        w=.71-i*.07
        z=.01-i*.35
        shape((.34,-.76,z),(w,.255,.275),belly if not lava else shell)
    for x in (-.44,.88):
        shape((x,-.69,.47),(.718 if x<0 else .53,.38,.5),high)
    if bot or lava:
        for w,y,col in ((.445,-1,dark),(.35,-1.08,accent),(.27,-1.13,shell),(.17,-1.18,accent)):
            spike((.31,y+.07,.41),(.31,y-.06,.41),w,col,w,6)
        plate((.14,-.75,-.84),(.81,.175,.16),dark)
        plate((.34,-.92,-.84),(.25,.09,.18),high)
    else:
        for i in range(3):
            x=.48+i*.175
            ball((x,-1.049,.528),(.045,.041,.206),dark,(0,.43,0))
    for i in range(4):
        z=-.56+i*.45
        x=-.87-.18*math.sin(i*.91)
        spike((x,0,z),(x-.53,0,z+.51),.304,accent if lava else dark,.012,7)
        if toxic: ball((x-.09,-.32,z),(.17,.21,.15),high)


def sculpt_arm(back):
    # Render biceps, forearm and gauntlet separately for pose-dependent IK.
    tile('b1' if back else 'a1')
    shape((0,0,0),(.516,.52,.73),dark)
    shape((0,0,.29),(.657,.666,.649),shell)
    if bot or lava:
        plate((-.079,-.02,.446),(.72,.643,.48),high,-.286)
        if lava:
            tube([(-.61,-.67,.84,.056),(-.14,-.67,.36,.055),(.08,-.67,.61,.061),
                  (.35,-.67,.36,.068),(.27,-.67,-.013,.061)],accent,8)
            tube([(-.14,-.67,.36,.056),(-.47,-.67,.213,.04),(-.41,-.67,.058,.061)],accent,8)
        else:
            for i in range(3):
                plate((-.32+i*.248,-.678,.419),(.056,.031,.22),accent,.22)
    else:
        ball((-.06,-.21,.48),(.654,.516,.483),high)
        for i in range(3):
            ball((-.297+i*.17,-.719,.402+.058*i),(.061,.036,.088),dark,(0,.24,0))
    for i in range(2 if not bot else 0):
        spike((-.39+i*.43,-.037,.68),(-.89+i*.76,-.02,1.09+i*.225),.202,ivory if not lava else dark)
    tile('b2' if back else 'a2')
    shape((0,0,0),(.457,.413,.751),shell)
    spike((0,0,-.388),(0,0,.366),.534,dark,.588,12,.034)
    for z in (-.321,.302):
        spike((0,0,z-.067),(0,0,z+.074),.628,accent if lava or bot else high,.628,16,.033)
    for i in range(4):
        a=-2.68+.77*i
        v=Vector((math.cos(a),math.sin(a),0))
        spike(v*.511,v*.692,.139,ivory,.069,7)
    tile('paw' if back else 'fist')
    shape((0,0,0),(.628,.509,.592),shell)
    for i in range(3):
        z=-.351+i*.353
        shape((.29,-.225,z),(.391,.372,.222),high)
        if toxic or lava:
            spike((.532,-.34,z),(.843,-.31,z-.118),.14,ivory if toxic else accent,.012,7)
        elif bot:
            plate((.553,-.48,z),(.128,.11,.092),belly)
    shape((-.254,-.485,.129),(.263,.237,.383),high,(0,-.671,0))
    if not bot:
        spike((-.161,-.681,.078),(.009,-.688,-.153),.141,ivory,.034,10)


def sculpt_leg(back):
    tile('far_thigh' if back else 'thigh')
    shape((0,0,0),(.561,.626,.724),shell)
    if lava:
        plate((-.05,-.62,.021),(.051,.026,.34),accent,.5)
    tile('foot' if back else 'leg')
    shape((0,0,-.066),(.427,.47,.57),dark)
    shape((.143,-.23,.017),(.399,.422,.414),high)
    shape((.109,-.027,-.572),(.709,.635,.392),shell)
    for i in range(3):
        x=-.172+.387*i
        y=-.53+.103*i
        shape((x,y,-.617),(.268,.369,.309),high if not lava else shell)
        spike((x+.095,y-.268,-.602),(x+.414,y-.49,-.80),.174,ivory,.037,9)
    if bot:
        plate((.089,0,-.823),(.745,.651,.097),dark)
        plate((.089,-.647,.046),(.201,.035,.059),accent)
    if lava:
        tube([(-.121,-.648,.325,.053),(.151,-.648,.044,.059),(.31,-.648,.156,.044),
              (.437,-.648,-.165,.052)],accent,8)


def sculpt_tail():
    tile('tail')
    tube([(1.56,0,.47,.485),(1.24,0,.203,.473),(.83,0,-.19,.418),
          (.318,0,-.465,.378),(-.182,0,-.503,.297),(-.69,0,-.37,.231),
          (-1.11,0,-.022,.194),(-1.29,0,.513,.112),(-1.33,0,.885,.022)],shell)
    for i,(x,z) in enumerate(((.77,.09),(.26,-.212),(-.225,-.36),(-.7,-.24))):
        spike((x,0,z),(x-.296,0,z+.51-i*.064),.202,accent if toxic or lava else high)
    if bot or lava:
        shape((-1.27,0,.393),(.426,.36,.44),dark)
        ball((-1.27,-.356,.393),.182,accent)
        for i in range(5):
            a=PI*.25+i*PI*.261
            spike((-1.27,0,.393),(-1.27+.757*math.cos(a),0,.393+.757*math.sin(a)),.234,high,.016,6)
    else:
        tube([(-1.104,0,-.04,.199),(-1.332,0,.359,.253),
              (-1.33,0,.705,.188),(-1.107,0,1.098,.013)],accent if toxic else bone)


def sculpt_crown():
    tile('crown')
    gold=material('ffb623',.49,.267,.12)
    gem=material('ff0f58',.10,.25,.64)
    plate((0,0,-.11),(.80,.14,.153),gold)
    for i in range(5):
        x=(i-2)*.31
        spike((x,0,-.076),(x*1.46,0,.52 if i!=2 else .78),.206,gold,.036,6)
    plate((0,-.19,.03),(.142,.104,.142),gem,.785)
    for x in (-.576,.576):
        ball((x,-.166,-.098),.087,gem)


def shadows():
    # Bake the cool shadows on the two far limbs into the atlas.
    subdued={}
    for o in bpy.context.scene.objects:
        if o.type!='MESH': continue
        col=round(o.location.x/TILE+1.5)
        row=round(1.5-o.location.z/TILE)
        if ATLAS[row*4+col] not in ('b1','b2','paw','foot','far_thigh'): continue
        m=o.data.materials[0]
        if m not in subdued:
            subdued[m]=m.copy()
            socket=subdued[m].node_tree.nodes.get('Principled BSDF').inputs['Base Color']
            socket.default_value=tuple(v*k for v,k in zip(socket.default_value,(.56,.59,.71,1)))
        o.data.materials[0]=subdued[m]


def setup(name):
    global bot, lava, toxic, shell, high, dark, belly, accent, eye, bone, ink, ivory, white, red
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    bot=name=='Cybernetic'
    lava=name=='Volcanic'
    toxic=name=='Toxic'
    shell, high, dark, belly, accent, eye, bone = [
        material(h,.35 if bot and i<4 else .09 if lava else 0,
                 .43 if lava else .345, 2.1 if i==5 or i==4 and (lava or bot) else 0)
        for i,h in enumerate(SPECIES[name])]
    ink=material('160c1a',0,.65)
    ivory=material('ffdc97' if lava else 'fff2d6',0,.31,.35 if lava else .04)
    white=material('ffffff',0,.22,1)
    red=material('e22c46',0,.45)
    sculpt_head()
    sculpt_head(blink=True)
    sculpt_crown()
    sculpt_torso()
    sculpt_tail()
    for back in (False, True):
        sculpt_arm(back)
        sculpt_leg(back)
    shadows()
    bpy.ops.object.camera_add(location=(0,-30,0),rotation=(PI/2,0,0))
    cam=bpy.context.object
    cam.data.type='ORTHO'
    cam.data.ortho_scale=TILE*4
    s.camera=cam
    s.world=bpy.data.worlds.new('Twilight')
    s.world.color=(.26,.235,.35)
    # Distant softboxes keep neighboring atlas tiles lit consistently.
    for p,strength,h,size in (
            ((32,-43,55),104000,'ffe6c6',43),
            ((-48,-23,15),32000,'92aaff',30),
            ((-28,35,35),190000,'70ceff',27),
            ((38,30,19),146000,'ff9455',17)):
        bpy.ops.object.light_add(type='AREA',location=p)
        lamp=bpy.context.object
        lamp.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
        lamp.data.shape='DISK'
        lamp.data.size=size
        lamp.data.energy=strength
        lamp.data.color=linear(h)
    s.view_settings.view_transform='Khronos PBR Neutral'
    s.render.engine='CYCLES'
    prefs=bpy.context.preferences.addons['cycles'].preferences
    if any(kind[0]=='OPTIX' for kind in prefs.get_device_types(bpy.context)):
        prefs.compute_device_type='OPTIX'
        prefs.refresh_devices()
        if any(d.type=='OPTIX' for d in prefs.devices):
            for d in prefs.devices: d.use=d.type=='OPTIX'
            s.cycles.device='GPU'
    s.cycles.samples=SAMPLES
    s.cycles.max_bounces=3
    s.cycles.use_denoising=True
    s.cycles.use_auto_tile=False
    s.render.film_transparent=True
    s.render.resolution_percentage=100
    s.render.resolution_x=PIXELS*4
    s.render.resolution_y=PIXELS*4
    s.render.image_settings.file_format='WEBP'
    s.render.image_settings.color_mode='RGBA'
    s.render.image_settings.quality=94
    s.render.filepath=str(OUT/(name+'.webp'))
    bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    for name in (sys.argv[1:] or SPECIES):
        setup(name)
