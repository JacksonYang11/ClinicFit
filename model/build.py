"""ClinicFit measured in approximate metres. +Y points in from the storefront."""
import bpy, math, random, json, os
from math import sin, cos, pi
from mathutils import Vector
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
root=Path(__file__).resolve().parent
web=root.parent/'web'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.render.film_transparent=True
random.seed(9)
def linear(v):
    c=v/255
    return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
materials={}
def mat(name,color,metal=0,rough=.65,alpha=1,texture=None):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    tree=m.node_tree
    p=tree.nodes.get('Principled BSDF')
    c=tuple(linear(int(color[i:i+2],16)) for i in (0,2,4))+(1,)
    m.diffuse_color=c[:3]+(alpha,)
    for key,val in [('Base Color',c),('Metallic',metal),('Roughness',rough),('Alpha',alpha)]:
        p.inputs[key].default_value=val
    if texture:
        t=tree.nodes.new('ShaderNodeTexImage')
        t.image=bpy.data.images.load(str(texture))
        t.image.pack()
        tree.links.new(t.outputs[0],p.inputs['Base Color'])
    materials[name]=m
for name,c in dict(wall='f4f1e9',cap='fffdf5',base='adaea6',slab='ede9e0',trim='543b2a',oak='b78855',walnut='6a4030',seat='916044',brass='6a422a',dark='343c3c',green='126257',sea='30867c',linen='478f87',pale='e2eee5',edge='eef4e8',pillow='425260',yellow='e3c58d',band='cf9951',teak='56362a',blue='345680',ice='ecf4f3',leaf='387355',bud='79a659',clay='bc7450',bark='785441',screen='2c3a3c',paper='fffdf4',soap='8fb3a1',brown='713f35',tile='dadad4').items(): mat(name,c)
mat('steel','b4bfc2',.45,.32)
mat('gold','d3aa73',.34,.33)
mat('clear','95cccb',0,.25,.17)
mat('mist','e1ddca',0,.65,.9)
mat('frost','f0e9db',0,.71,.74)
mat('water','78ada9',0,.22,.32)
mat('bronze','ca9855',.26,.33)
mat('parchment','efe6d1')
mat('porch','e3d6bc',0,.7,.9)
mat('glow','ffe1ac')
lamp=materials['glow'].node_tree.nodes.get('Principled BSDF')
lamp.inputs['Emission Color'].default_value=(1,.64,.265,1)
lamp.inputs['Emission Strength'].default_value=1.2
mat('privacy','ded6c1')
for path in sorted((root/'art').glob('*.jpg')):mat(path.stem,'ffffff',texture=path)
part='Shell'
groups={}
def geom(m,v,f,b=0,smooth=False,uv=None):
    key=(part,m,b,smooth)
    a,faces,tex=groups.setdefault(key,([],[],[]))
    k=len(a)
    a.extend(v)
    faces.extend([tuple(i+k for i in p) for p in f])
    if uv:tex.extend(uv)
def box(m,x,y,z,w,d,h,b=0):
    v=[(x+i*w/2,y+j*d/2,z+k*h/2) for k in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    geom(m,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],b)
def rod(m,a,b,r,t=None,n=12):
    a,b=Vector(a),Vector(b)
    u=(b-a).normalized()
    e=u.orthogonal().normalized()
    f=u.cross(e)
    pts=[p+R*(cos(2*pi*i/n)*e+sin(2*pi*i/n)*f) for p,R in [(a,r),(b,t or r)] for i in range(n)]
    geom(m,pts,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,n*2))])
def cyl(m,x,y,z,r,h,t=None,n=24):rod(m,(x,y,z),(x,y,z+h),r,t,n)
def ring(m,x,y,z,rx,ry,r,rz=None):
    v=[];f=[]
    for i in range(36):
        a=i*pi/18
        for j in range(12):
            t=j*pi/6
            v.append((x+(rx+r*cos(t))*cos(a),y+(ry+r*cos(t))*sin(a),z+(rz or r)*sin(t)))
            a0=i*12+j;a1=i*12+(j+1)%12
            f.append((a0,(a0+12)%432,(a1+12)%432,a1))
    geom(m,v,f,smooth=True)
bounds=[]
shadows=[]
def block(x,y,w,d,strength=90,kind='fixture'):
    bounds.append([x,y,w,d,kind])
    shadows.append([x,y,w,d,strength])
def quad(m,v):geom(m,v,[(0,1,2,3)],uv=[(0,0),(1,0),(1,1),(0,1)])
def face(m,x,y,z,w,h):
    quad(m,[(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2)])
def panel(m,side,x,y,z,w,h):
    a,b=y+side*w/2,y-side*w/2
    quad(m,[(x,a,z-h/2),(x,b,z-h/2),(x,b,z+h/2),(x,a,z+h/2)])
H=2.85
# Left side only. The washroom wall stays on the existing y=9.70 line.
twin_start=6.54
twin_door_end=7.72
store_door=(5.28,6.32)
# Mid-corridor pivot door, separate from the front entrance of the four-bed room.
# VID_155837 00:51–01:01, 01:17–01:19 and VID_152534 00:32–00:37.
therapy_gap=(5.63,6.65)
pivot_x,pivot_y=.77,therapy_gap[0]+.066
box('base',0,6,-.195,8.24,12.24,.15,.043)
box('slab',0,6,-.065,8.32,12.32,.12,.024)
for side,x,y,w,d in [('Left',-4.068,6,.136,12.23),('Right',4.068,6,.136,12.23),('Back',0,12.065,8,.13)]:
    part='Outer'+side
    box('wall',x,y,H/2,w,d,H,.012)
    box('cap',x,y,H+.014,w+.012,d+.012,.03,.005)
    box('trim',x,y,.052,w+.035,d+.035,.104)
    shadows.append([x,y,w,d,130])
def partition(x1,y1,x2,y2,glass='clear',frame='trim',tag='Partition',handle=False):
    global part
    part=tag
    x,y=(x1+x2)/2,(y1+y2)/2
    dx,dy=abs(x2-x1),abs(y2-y1)
    block(x,y,dx or .06,dy or .06,88,'wall')
    box(glass,x,y,H/2,dx or .025,dy or .025,H-.07)
    for z in [.038,H-.038]:box(frame,x,y,z,dx+.07,dy+.07,.076,.008)
    n=math.ceil((dx+dy)/1.35)
    for i in range(n+1):
        a,b=x1+(x2-x1)*i/n,y1+(y2-y1)*i/n
        r=.068 if i in (0,n) else .018
        box(frame if r>.02 or tag=='Shop' else 'steel',a,b,H/2,r,r,H,.004)
    if handle:
        a=x1+.14*(x2-x1)/(dx+dy); b=y1+.14*(y2-y1)/(dx+dy)
        for s in [-1,1]:
            px,py=a+(.07*s if dy else 0),b+(.07*s if dx else 0)
            cyl('gold',px,py,.69,.019,.83)
            for z in [.78,1.43]:rod('gold',(a,b,z),(px,py,z),.014)
for a,b in [(-4,-.05),(.05,1.03),(2.67,4)]:partition(a,0,b,0,'clear','brass','Shop',a==2.67)
part='Shop'
box('wall',0,0,1.425,.34,.32,H)
box('brass',0,0,2.83,8.1,.11,.12)
for x,w in [(-1.49,5.02),(3.335,1.33)]:
    box('walnut',x,0,.08,w,.095,.16)
part='Front'
# Paved apron for viewing the facade from outside
box('tile',0,-9.2,-.103,44,18.08,.12)
box('trim',0,-.78,-.031,8.29,1.56,.057,.009)
for i in range(-22,23):box('base',i,-9.2,-.043,.009,18.08,.002)
for i in range(2,19):box('base',0,-i,-.043,44,.009,.002)
for i in range(-4,5):box('base',i,-.82,-.002,.008,1.47,.001)
for x in [-4.12,4.12]:
    box('base',x,-.068,1.405,.22,.29,2.81,.009)
def sign(name,label,x,y,z,w,h,bg,fg):
    img=Image.new('RGB',(int(w*270),int(h*270)),bg)
    draw=ImageDraw.Draw(img)
    font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',round(h*186))
    draw.text((img.width/2,img.height*.48),label,fg,font=font,anchor='mm')
    path=root/(name+'.png')
    img.save(path)
    mat(name,'ffffff',texture=path)
    quad(name,[(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2)])
# Projecting timber canopy, fluted piers and lanterns.
box('rosewood',0,-.39,3.26,8.44,.79,1.045,.027)
face('fascia',0,-.79,3.26,8.24,1.01)
for z in (2.73,3.79):
    box('bronze',0,-.403,z,8.55,.845,.06,.012)
    box('teak',0,-.42,z+.045,8.63,.89,.05,.008)
    box('glow',0,-.845,z-.008,8.5,.02,.012)
box('rosewood',0,-.4,2.662,8.4,.76,.083,.012)
box('teak',0,-.043,2.58,8.11,.123,.26)
for i in range(95):box('timber',(i-47)*.084,-.123,2.572,.036,.047,.206,.004)
for i in range(8):
    cyl('bronze',i-3.5,-.49,2.60,.071,.024)
    cyl('glow',i-3.5,-.49,2.59,.051,.019)
for x in [-3.99,0,3.99]:
    box('rosewood',x,-.116,1.32,.36,.228,2.64,.009)
    for i in range(-3,4):box('timber',x+i*.047,-.239,1.4,.027,.045,2.36,.003)
    for z in [.154,2.48]:
        box('teak',x,-.132,z,.42,.292,.264,.012)
        box('bronze',x,-.132,z+.11,.43,.305,.024,.005)
    box('glow',x,-.343,1.74,.153,.132,.53,.011)
    for z in [1.457,2.022]:box('teak',x,-.343,z,.205,.192,.044,.008)
    for a in [-1,1]:box('bronze',x+.075*a,-.413,1.74,.012,.01,.536)
    box('bronze',x,-.413,1.74,.159,.013,.012)
for x,w in [(-2,3.57),(.62,.8),(3.22,1.105)]:
    box('parchment',x,-.025,1.075,w,.016,.182)
    if x<0:face('entryband',x,-.034,1.075,1.57,.182)
    for z in [.975,1.175]:box('bronze',x,-.037,z,w,.007,.01)
    box('rosewood',x,0,2.36,w,.092,.072)
    for i in range(round(w/.38)):
        box('teak',x-w*.5+.19+i*.38,0,2.075,.022,.049,.52)
    box('teak',x,0,1.81,w,.043,.031)
# A continuous warm ceiling, with timber borders and suspended square lanterns.
part='Ceiling'
box('parchment',0,6,H+.06,8.2,12.2,.12)
for x in [-3.93,-.72,.72,3.93]:
    box('rosewood',x,5.96,2.787,.107,11.94,.116)
    box('glow',x+(-.071 if x>0 else .071),5.96,2.8,.027,11.94,.023)
for y in [.12,2.55,4.4,twin_start,9.7,11.94]:
    box('timber',0,y,2.804,8,.088,.085)
for x in [-3,-1.8,1.8,3]:
    for y in [1.39,3.85,6.2,8.54,11.12]:
        cyl('bronze',x,y,2.828,.095,.02)
        cyl('glow',x,y,2.815,.074,.02)
for y in [1.16,3.43,5.86,8.33,10.35]:
    box('teak',0,y,2.802,.235,.235,.082)
    box('bronze',0,y,2.73,.031,.031,.111)
    box('glow',0,y,2.546,.33,.33,.263,.012)
    for z in [2.407,2.684]:box('rosewood',0,y,z,.391,.391,.034,.005)
    for s in [-1,1]:
        for t in [-1,1]:box('teak',s*.163,y+t*.163,2.55,.022,.022,.27)
    box('glow',0,y,2.386,.302,.302,.012)

# Framed prints face the aisle. Side is the wall side viewed from the entrance.
def framed(m,side,x,y,z,w,h):
    for depth,extra,color in [(.025,.092,'rosewood'),(.046,.055,'bronze'),(.054,.039,'teak'),(.063,.018,'paper')]:
        box(color,x-side*depth,y,z,.019,w+extra,h+extra,.004)
    panel(m,side,x-side*.075,y,z,w,h)
part='Gallery'
# Offset the two prints as one grouping. Keep the entry-side end for a silk pendant.
for y,m in [(1.105,'code'),(1.811,'care')]:
    box('timber',3.963,y,1.603,.051,.612,.853,.014)
    box('parchment',3.935,y,1.603,.013,.584,.825,.006)
    panel(m,1,3.926,y,1.603,.542,.779)
for j in range(13):
    box('oak',3.963,.099+j*.045,1.42,.065,.032,2.84,.008)
box('timber',3.978,1.575,.35,.043,1.859,.70)
box('glow',3.947,1.575,.712,.021,1.859,.014)
lampX,lampY=3.516,.333
cyl('teak',lampX,lampY,2.793,.068,.057)
cyl('walnut',lampX,lampY,1.60,.006,1.21)
cyl('bronze',lampX,lampY,1.693,.029,.098)
for i in range(28):
    a,b=pi*(i-14)/36,pi*(i-13)/36
    r=.174*cos(a)**.69
    cyl('glow',lampX,lampY,1.56+.145*sin(a),r,.145*(sin(b)-sin(a)),.174*cos(b)**.69,n=48)
    if i%2==0:ring('parchment',lampX,lampY,1.56+.145*sin(a),r,r,.0019)
for z in (1.415,1.695):cyl('timber',lampX,lampY,z,.086,.014,n=48)
cyl('bronze',lampX,lampY,1.392,.021,.027)
for side,y,m in [(-1,3.36,'apricot'),(1,4.68,'senses'),(-1,4.844,'herbs'),(1,7.485,'virtue'),(-1,8.72,'seasons')]:
    framed(m,side,.747*side,y,1.641,.482,.692)
# Cream etched bands with brass rules. Each section stops before the door opening.
for side,a,b in [(-1,.03,1.14),(-1,2.34,4.36),(-1,4.44,store_door[0]-.04),(-1,twin_door_end+.04,9.66),(1,3.71,therapy_gap[0]-.04),(1,therapy_gap[1]+.04,8.16),(1,8.16,9.66)]:
    x=side*.77
    length=b-a
    y=(a+b)*.5
    box('parchment',x,y,.569,.035,length,1.015)
    if int(a*7)%2 or a==.03:
        panel('mist'+str(int(a*7)%3),side,x-side*.019,y,.551,length,.924)
    box('paper',x,y,1.05,.04,length,.173)
    panel('band',side,x-side*.023,y,1.05,min(length,1.42),.171)
    for z in [.103,.95,1.151]:box('bronze',x,y,z,.041,length,.016)
    if side==1:box('timber',x,b,1.425,.062,.044,2.85)
for side,y,m in [(-1,1.74,'office'),(-1,sum(store_door)/2,'store'),(-1,(twin_start+twin_door_end)/2,'physio'),(1,3.11,'treatment')]:
    x=side*.77
    box('rosewood',x,y,2.557,.083,1.19 if m=='physio' else 1.138,.508)
    framed(m,side,x-.04*side,y,2.549,.84,.293)
# Artwork across the front of the treatment room, between the entry and the beds.
face('mist2',2.38,2.523,.641,3.12,1.16)
box('bronze',2.38,2.51,1.225,3.129,.016,.025)
box('bronze',2.38,2.51,.106,3.129,.016,.025)
# The 90 cm unit faces the desk. Its rear edge clears the shared partition trim.
part='Cabinet'
cab_x,cab_w,cab_back=-1.88,.90,4.36
block(cab_x,cab_back-.21,cab_w,.42,125)
box('rosewood',cab_x,4.184,.517,.872,.352,1.018,.011)
box('timber',cab_x,4.177,.055,.849,.341,.104,.009)
for side in (-1,1):
    x=cab_x+side*.211
    box('timber',x,3.99,.389,.414,.043,.572,.006)
    box('rosewood',x,3.966,.389,.349,.009,.501,.004)
    box('timber',x,3.959,.389,.325,.009,.474,.004)
    k=cab_x+side*.057
    rod('bronze',(k,3.957,.554),(k,3.925,.554),.023,n=24)
    for z in [.77,.932]:
        box('timber',x,3.988,z,.414,.043,.153,.006)
        box('bronze',x,3.96,z,.115,.015,.051,.006)
        box('teak',x,3.953,z,.098,.009,.035)
        box('bronze',x,3.935,z,.081,.015,.012,.003)
box('timber',cab_x,4.149,1.043,cab_w,.418,.051,.008)
box('bronze',cab_x,3.937,1.032,.88,.009,.008)
box('rosewood',cab_x,4.337,1.609,.864,.04,1.106)
for x in [cab_x-.414,cab_x+.414]:
    box('timber',x,4.186,1.608,.036,.34,1.11,.006)
for z in [1.419,1.778,2.137]:
    box('timber',cab_x,4.18,z,.859,.35,.031,.004)
    box('glow',cab_x,4.058,z-.019,.785,.012,.008)
box('rosewood',cab_x,4.161,2.18,cab_w,.391,.058,.009)
box('bronze',cab_x,3.962,2.17,.883,.009,.009)
books=random.Random(32)
for i,col in enumerate(['874433','4f6456','32414d','d4b677','b89a74','7e6946']):mat('book'+str(i),col)
for k,z in enumerate([1.07,1.436,1.795]):
    x=cab_x-.365+(.264 if k==1 else 0)
    for i in range([13,9,11][k]):
        w=books.uniform(.032,.049)
        h=books.uniform(.21,.308)
        bx=x+w/2
        box('book'+str((2*k+i//4)%6),bx,4.159,z+h/2,w,.216,h,.003)
        for dz in [.019,h-.031,h-.041]:box('gold',bx,4.049,z+dz,w*.88,.004,.003)
        box('parchment',bx,4.048,z+h*.604,w*.57,.005,.069)
        x+=w+.005
    if k==1:
        cyl('soap',cab_x-.244,4.153,z,.059,.119,.088)
        cyl('soap',cab_x-.244,4.153,z+.119,.088,.078,.038)
        cyl('soap',cab_x-.244,4.153,z+.197,.038,.038)

# Left consultation room, equipment, twin beds. Right acupuncture room.
for a,b in [(0,1.18),(2.3,4.4),(4.4,store_door[0]),(store_door[1],twin_start)]:partition(-.77,a,-.77,b,'privacy' if a>=4.4 else 'clear',handle=a in [2.3,store_door[1]])
partition(-4,4.4,-.77,4.4,'privacy')
partition(-4,twin_start,-.77,twin_start,'privacy')
partition(-.77,twin_door_end,-.77,9.70,'frost',handle=True)
partition(.77,2.55,4,2.55,'frost')
partition(.77,3.67,.77,therapy_gap[0],'frost',handle=True)
partition(.77,therapy_gap[1],.77,9.70,'frost')
# Clear floor at the threshold, fixed header and a stainless floor spring.
part='Partition'
box('steel',pivot_x,pivot_y,.003,.113,.208,.006,.003)
part='Upper'
box('teak',pivot_x,6.14,2.574,.075,1.016,.552,.006)
framed('treatment',1,.731,6.14,2.549,.78,.286)
box('bronze',pivot_x,6.14,2.301,.085,1.016,.018,.004)
# Model the moving hardware and the frosted leaf around a common vertical pivot.
part='TherapyDoor'
mat('doorFrost','d1dfd7',rough=.78,alpha=.88)
mat('doorEdge','77918b',.16,.38)
mat('pull','c4c7bf',.54,.24)
end=therapy_gap[1]-.044
start=pivot_y-.021
width=end-start
box('doorFrost',pivot_x,(start+end)/2,1.156,.016,width,2.262,.003)
for y in (start,end):
    box('doorEdge',pivot_x,y,1.156,.018,.006,2.26,.002)
for z in (.026,2.284):
    box('doorEdge',pivot_x,(start+end)/2,z,.018,width,.006,.002)
for z in (.064,2.246):
    box('pull',pivot_x,pivot_y+.058,z,.047,.154,.073,.006)
    cyl('steel',pivot_x,pivot_y,z-.054,.014,.108)
for side in (-1,1):
    x=pivot_x+side*.064
    cyl('pull',x,end-.111,.751,.019,.755,n=24)
    for z in (.839,1.417):
        rod('pull',(pivot_x,end-.111,z),(x,end-.111,z),.012,n=16)
        rod('steel',(pivot_x,end-.111,z),(pivot_x+.017*side,end-.111,z),.023,n=20)
# The glass marker follows the leaf. No static poster or solid panel spans the opening.
box('parchment',pivot_x,(start+end)/2,1.05,.018,width-.014,.148)
for z in (.973,1.127):
    box('bronze',pivot_x,(start+end)/2,z,.019,width-.014,.006)
partition(.77,9.70,4,9.70,'frost')
# The section behind the vanity is screened from the beds by a wall covering.
partition(-4,9.70,-.77,9.70,'privacy')
part='Upper'
box('teak',2.38,9.65,2.59,3.22,.09,.48)
sign('Acupuncture','针    灸',2.38,9.598,2.59,2.94,.47,'#56362a','#fffdf4')
def bed(i,s,y):
    global part
    part='Bed'+str(i)
    x=2.78*s
    cloth='green'
    block(x,y,2.04,.78,175)
    for a in [-.8,.8]:
        for b in [-.29,.29]:
            cyl('steel',x+a,y+b,.025,.04,.24)
            cyl('dark',x+a,y+b,.01,.05,.05)
    box(cloth,x,y,.382,2.02,.758,.51,.055)
    box('pale',x,y,.208,2.03,.77,.036,.013)
    box(cloth,x,y,.65,2.04,.79,.145,.053)
    box('pale',x+.74*s,y,.746,.37,.56,.065,.029)
    for k in range(2):box('sea' if k else 'green',x+.71*s,y+.014*k,.82+.069*k,.339,.49,.084,.038)
    ring('pillow',x-.69*s,y,.766,.119,.144,.055,.047)
    box('gold',x+.25*s,y-.225,.725,.105,.052,.004)
    # articulating lamp
    a=x+.95*s
    cyl('steel',a,y+.32,.68,.016,.51)
    rod('steel',(a,y+.32,1.18),(a-.3*s,y+.26,1.32),.014)
    cyl('dark',a,y+.32,1.15,.027,.058)
    cyl('steel',a-.3*s,y+.26,1.197,.094,.139,.042)
    cyl('paper',a-.3*s,y+.26,1.188,.084,.01)
def curtain(s,y):
    global part
    part='Rails'
    rod('steel',(s*.88,y,H-.106),(s*3.97,y,H-.106),.019)
    part='Drapes'
    vs=[];fs=[]
    for i in range(81):
        u=i/80
        for k in range(13):
            v=k/12
            vs.append((s*(3.97-u*(.56+.08*cos(v*5))),y+.049*sin(14*pi*u+.6*v),.14+2.58*v+.017*sin(u*14*pi)*(1-v)))
            j=i*13+k
            if i*k:fs.append((j-14,j-13,j,j-1))
    geom('yellow',vs,fs,smooth=True)
    shadows.append([s*3.68,y,.61,.14,58])
for i,y in enumerate([3.43,4.95,6.47,7.99]):bed(i+1,1,y)
for y in [2.77,4.19,5.71,7.23,8.67]:curtain(1,y)
# IMG_154324 and VID_155837 01:41–01:54. Bed heads are against the outer wall.
# Dimensions inferred from relative bed widths, ceiling grid and aisle clearances.
mat('quilt','579699',rough=.89)
mat('pleats','4b898e',rough=.88)
mat('seam','275458')
mat('rose','be7c87')
mat('moss','679052')
mat('indigo','294998')
def treatment_bed(i,y):
    global part
    part='Bed'+str(i)
    x=-2.975
    length,width=1.94,.76
    cloth='green' if i==5 else 'quilt'
    block(x,y,length,width,160)
    for sx in [-1,1]:
        for sy in [-1,1]:
            cyl('dark',x+sx*.8,y+sy*.285,.015,.035,.146)
    if i==5:
        box('green',x,y,.37,length-.016,width-.012,.56,.072)
        box('pale',x,y,.215,length-.012,width-.009,.034,.016)
    else:
        # Gathered fabric hangs around all four sides of the second bed.
        points=[];faces=[]
        corners=[(.939,.35),(-.939,.35),(-.939,-.35),(.939,-.35)]
        for side,(u,v) in enumerate(corners):
            a,b=corners[(side+1)%4]
            n=16 if side%2==0 else 6
            for j in range(n*10+1):
                t=j/(n*10)
                wave=sin(2*pi*n*t)
                for k in range(7):
                    drop=k/6
                    flare=1+drop*(.064+.041*wave)
                    points.append((x+(u+t*(a-u))*(1+.45*(flare-1)),y+(v+t*(b-v))*flare,.633-drop*(.548+.008*wave)))
                    r=len(points)-1
                    if j and k:faces.append((r-8,r-1,r,r-7))
        geom('pleats',points,faces,smooth=True)
    box(cloth,x,y,.652,length,width,.113,.036)
    box('seam',x,y,.67,length+.001,width+.001,.004,.002)
    box('pale',x-.706,y,.729,.34,.505,.054,.022)
    for k,m in enumerate(['green','sea'] if i==5 else ['green','sea','moss','pillow','rose']):
        box(m,x-.709-.012*k,y+.017*sin(k*5),.787+.061*k,.344-.024*k,.498-.036*k,.076,.031)
    ring('pillow',x+.685,y,.75,.113,.144,.049,.042)
    box('gold',x+.226,y-.028,.712,.109,.062,.005)
    # Mobile heat lamp at the head, with a twin head for the green bed.
    px,py=(-3.325,7.872) if i==5 else (-3.741,9.48)
    block(px,py,.27,.231,55)
    for a in range(4):
        rod('dark',(px,py,.064),(px+.137*cos(a*pi/2),py+.104*sin(a*pi/2),.042),.018)
    cyl('steel',px,py,.048,.015,1.174)
    box('paper',px,py,.894,.083,.066,.167,.013)
    rod('dark',(px,py,1.21),(-3.507,y+.153,1.29),.013)
    for offset in ([-.092,.092] if i==5 else [0]):
        rod('steel',(-3.507,y+.153,1.29),(-3.388+offset*.4,y+.058+offset,1.227),.011)
        cyl('steel' if i==5 else 'bronze',-3.388+offset*.4,y+.058+offset,1.123,.086,.105,.037)
        ring('steel',-3.388+offset*.4,y+.058+offset,1.121,.085,.085,.006)

treatment_bed(5,7.35)
treatment_bed(6,9.00)
curtain(-1,7.995)
curtain(-1,9.605)
# The blue cabinet opens toward the foot of the beds. Its front clears the curtain.
part='TwinCabinet'
block(-3.648,8.34,.555,.52,98)
box('paper',-3.648,8.34,.368,.555,.52,.731,.035)
box('indigo',-3.648,8.34,.751,.566,.535,.042,.014)
for z,h in [(.286,.435),(.621,.172)]:
    box('indigo',-3.358,8.34,z,.032,.473,h,.012)
    box('steel',-3.333,8.34,z+h*.32,.027,.21,.013,.005)
box('paper',-3.983,8.34,1.16,.02,.176,.084)
part='Upper'
box('teak',-2.38,9.653,2.605,3.22,.068,.433)
face('physio',-2.38,9.615,2.603,1.04,.382)

def table(x,y,w,d,h):
    block(x,y,w,d,54)
    box('walnut',x,y,h-.061,w-.05,d-.05,.09,.013)
    box('seat',x,y,h,w,d,.051,.009)
    for i in [-1,1]:
        for j in [-1,1]:box('walnut',x+i*(w/2-.05),y+j*(d/2-.05),h/2,.052,.052,h,.007)
def chair(x,y,a):
    block(x,y,.56,.53,62)
    def pt(u,v,z):return x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z
    box('seat',x,y,.44,.52,.52,.06,.02)
    for i in [-1,1]:
        for j in [-1,1]:rod('walnut',pt(i*.228,j*.222,.013),pt(i*.206,j*.213,.685 if j<0 else .815),.023)
    for i in range(-6,7):
        u=i/28
        rod('walnut',pt(u,.223,.46),pt(u,.265,.86-.85*u*u),.015 if i%3==0 else .009)
    prev=None
    for i in range(25):
        t=i*pi/24
        p=pt(.25*cos(t),.49*sin(t)-.22,.69+.18*sin(t))
        if prev:rod('walnut',prev,p,.024)
        prev=p
def plant(x,y,z=0,size=1):
    if not z:block(x,y,.4,.4,100)
    cyl('paper',x,y,z,.138*size,.36*size,.205*size)
    cyl('bark',x,y,z+.36*size,.189*size,.014)
    for i in range(34):
        a=i*2.4
        vec=Vector((cos(a),sin(a),0));u=Vector((-sin(a),cos(a),0))
        p=Vector((x,y,z))+Vector((0,0,.38))*size
        mid=p+(vec*random.uniform(.06,.23)+Vector((0,0,random.uniform(.14,.57))))*size
        rod('leaf',p,mid,.006*size,n=6)
        v=[];f=[]
        for k in range(9):
            t=k/8
            for j in [-1,0,1]:
                v.append(mid+size*(vec*t*.248+Vector((0,0,.08*sin(pi*t)-.084*t*t-.027*abs(j)))+u*j*.072*sin(t*pi)))
                b=len(v)-1
                if k and j>-1:f.append((b-4,b-3,b,b-1))
        geom('bud' if i%4==0 else 'leaf',v,f,smooth=True)
part='Consultation'
for y in [1.13,1.87]:chair(-3.59,y,pi/2)
# Keep the desk and its two chairs together, leaving 78 cm in front of the cabinet.
desk_y=2.78
table(-2.54,desk_y,1.68,.77,.77)
chair(-2.71,desk_y+.8,0)
chair(-2.31,desk_y-.75,pi)
box('green',-2.62,desk_y+.02,.806,.67,.388,.014,.004)
box('paper',-2.68,desk_y-.01,.819,.217,.29,.013)
box('teak',-2.48,desk_y+.03,.83,.012,.176,.012)
for i in range(4):box(['blue','paper','oak','paper'][i],-3.12,desk_y+.07,.814+i*.04,.28,.21,.038)
cyl('paper',-1.95,desk_y+.07,.8,.055,.124)
cyl('walnut',-1.95,desk_y+.07,.924,.049,.002)
ring('paper',-1.95,desk_y+.07,.927,.053,.053,.005)
box('base',-3.978,1.42,2.18,.055,.45,.31,.015)
box('ice',-3.944,1.42,2.18,.018,.418,.27)
for i in range(6):box('trim',-3.93,1.29+.05*i,2.21,.019,.033,.086)

table(-3.55,.44,.62,.51,.73)
plant(-3.55,.44,.759,.75)
plant(-1.18,.59)
part='Entry'
block(.49,.46,.45,.39)
box('ice',.49,.46,.942,.45,.39,1.884,.044)
box('screen',.49,.665,1.28,.43,.018,.108)
for i in range(9):box('base',.49,.665,1.44+i*.04,.35,.021,.016)
# Continuous upholstered settee facing across the lobby. Clear of the entry door.
part='Waiting'
mat('flax','dfccac',rough=.94)
mat('oat','e9dabe',rough=.95)
mat('welt','be9e77')
mat('sage','718776',rough=.95)
mat('claySilk','c27d55',rough=.93)
mat('celadon','95a998',rough=.38)
mat('twig','726041')
mat('olive','5e7842')
mat('sprout','93a85f')
# Rounded upholstery, with a raked back and gently curved wings.
def soft(m,center,radii,ex=.32,ey=.32,rake=0,tilt=0,wrap=0):
    def power(a,p):return math.copysign(abs(a)**p,a)
    v=[];f=[]
    nx,ny=72,32
    for j in range(ny+1):
        lat=pi*(j/ny-.5)
        for i in range(nx):
            a=i*2*pi/nx
            x=radii[0]*power(cos(lat),ey)*power(cos(a),ex)
            y=radii[1]*power(cos(lat),ey)*power(sin(a),ex)
            z=radii[2]*power(sin(lat),ey)
            x+=z*rake-wrap*(y/radii[1])**6
            v.append((center[0]+x,center[1]+y*cos(tilt)-z*sin(tilt),center[2]+z*cos(tilt)+y*sin(tilt)))
            if j:
                k=j*nx+i;l=j*nx+(i+1)%nx
                f.append((k-nx,l-nx,l,k))
    geom(m,v,f,smooth=True)
    # Fine sewn welts follow the cushion contours.
    if m=='flax':
        for i in range(nx):
            rod('welt',v[24*nx+i],v[24*nx+(i+1)%nx],.0028,n=8)
    if m=='claySilk':
        # Follow the bowed front of the cushion for the stitched reed motif.
        def stitch(y,z):
            u=(1-abs(z/radii[2])**(2/ey))**(ey/2)
            x=-radii[0]*(u**(2/ex)-abs(y/radii[1])**(2/ex))**(ex/2)
            return (center[0]+x+rake*z-.0015,center[1]+y*cos(tilt)-z*sin(tilt),center[2]+z*cos(tilt)+y*sin(tilt))
        for i in range(6):
            a=-.126+i*.044
            rod('parchment',stitch(a,.042-.45*(a+.12)**2),stitch(a+.044,.042-.45*(a+.164)**2),.002,n=7)
            for sign in (-1,1):
                z=.042-.45*(a+.12)**2
                b=a+.034
                rod('parchment',stitch(a,z),stitch(b,z+.018*sign),.0015,.006,n=8)
                rod('parchment',stitch(b,z+.018*sign),stitch(b+.016,z+.028*sign),.006,.0006,n=8)
mid=1.302
block(3.54,mid,.685,1.547,120)
for s in (-1,1):
    for t in (-1,1):
        x,y=3.544+s*.242,mid+t*.655
        cyl('bronze',x,y,0,.021,.026)
        rod('timber',(x,y,.025),(x-s*.034,y-t*.049,.274),.021,.035,n=20)
        shadows.append([x,y,.055,.055,185])
for y in (mid-.74,mid+.74):
    cyl('bronze',3.326,y,.531,.027,.012)
box('walnut',3.552,mid,.244,.534,1.34,.081,.024)
box('timber',3.55,mid,.292,.626,1.498,.069,.031)
box('oak',3.55,mid,.313,.625,1.492,.015,.006)
soft('flax',(3.515,mid,.385),(.31,.726,.078),.25,.39)
soft('oat',(3.761,mid,.644),(.099,.735,.242),.34,.345,.197,wrap=.099)
# Steam-bent wood armrests wrap around the sides and rise into the back.
for side in (-1,1):
    y=mid+side*.74
    rod('timber',(3.344,y-side*.035,.292),(3.323,y,.564),.021,.026,n=18)
    rod('timber',(3.726,y-side*.035,.284),(3.691,y,.677),.023,.029,n=18)
    points=[]
    for j in range(37):
        t=j/36
        points.append((3.284+.478*t,y-side*.048*t**4,.565+.028*sin(pi*t)+.168*t**3))
    for a,b in zip(points,points[1:]):rod('timber',a,b,.026,n=20)
    soft('timber',points[0],(.026,.026,.026),1,1)
# A small cluster of loose cushions leaves most of the seat open.
soft('sage',(3.593,1.793,.638),(.106,.193,.207),.43,.435,.29,-.18)
soft('claySilk',(3.468,1.653,.553),(.084,.177,.112),.44,.54,.225,.094)
# Round end table and a small ceramic planter nearest the glazing.
part='Entry'
block(lampX,lampY,.376,.376,90)
cyl('timber',lampX,lampY,.005,.124,.038,.121,n=40)
cyl('oak',lampX,lampY,.043,.097,.345,.052,n=40)
cyl('timber',lampX,lampY,.388,.052,.073,.15,n=40)
cyl('timber',lampX,lampY,.46,.186,.031,n=48)
ring('bronze',lampX,lampY,.489,.183,.183,.002)
def planter(x,y,z,r,h,m):
    cyl(m,x,y,z,.72*r,.14*h,.89*r,n=40)
    cyl(m,x,y,z+.14*h,.89*r,.55*h,r,n=40)
    cyl(m,x,y,z+.69*h,r,.31*h,.94*r,n=40)
    cyl('bark',x,y,z+.973*h,.89*r,.029*h,n=40)
    ring(m,x,y,z+h,r*.934,r*.934,r*.035)
planter(lampX+.022,lampY-.029,.491,.082,.114,'celadon')
# Tall, light canopy at the far end. Bend foliage away from the glass.
treeX,treeY=3.506,2.295
block(treeX,treeY,.362,.361,104)
planter(treeX,treeY,0,.174,.358,'parchment')
leaves=random.Random(28)
def sprig(p,length,angle,pitch):
    v=[];f=[]
    for i in range(9):
        u=i/8
        along=Vector((cos(angle),sin(angle),0))
        cross=Vector((-sin(angle),cos(angle),0))
        for j in (-1,0,1):
            q=Vector(p)+length*(along*u+cross*j*.20*sin(pi*u)+Vector((0,0,pitch*u+.174*sin(u*pi)-.065*abs(j)*sin(u*pi))))
            q.y=min(q.y,2.49)
            v.append(tuple(q))
            k=len(v)-1
            if i and j>-1:f.append((k-4,k-3,k,k-1))
    geom(leaves.choice(['olive','olive','sprout','leaf']),v,f,smooth=True)
for i in range(22):
    sprig((lampX+.022,lampY-.029,.6),leaves.uniform(.061,.128),i*2.4,leaves.uniform(.13,1.34))
for i,(dx,dy,h) in enumerate([(-.114,.014,1.243),(.019,-.06,1.518),(.088,-.13,1.115)]):
    prev=Vector((treeX+.028*(i-1),treeY,.347))
    for j in range(1,12):
        t=j/11
        end=Vector((treeX+dx*t+.046*sin(t*5+i),treeY+dy*t+.034*sin(t*6+i),.35+t*(h-.35)))
        rod('twig',prev,end,.014-.01*t,.013-.01*t,n=9)
        prev=end
        if j<4:continue
        a=j*2.4+i
        tip=end+Vector((.124*cos(a),.091*sin(a),leaves.uniform(.056,.138)))
        rod('twig',end,tip,.004,.002,n=7)
        for k in range(6):
            sprig(tip,leaves.uniform(.064,.139),a+k*2.4,leaves.uniform(-.49,.67))

part='Equipment'
def cart(x,y,front=-1):
    block(x,y,.5,.47)
    box('paper',x,y,.39,.51,.47,.76,.04)
    for z in [.21,.57]:
        box('blue',x,y,z,.52,.48,.332,.02)
        box('steel',x,y+front*.245,z+.102,.31,.021,.018)
    box('blue',x,y,.8,.544,.5,.04,.015)
cart(3.56,5.71)
for x in [-1.855,-1.27]:cart(x,4.815,1)
chair(-2.822,6.174,0)
for x in [-2.92,-2.38]:
    block(x,4.87,.41,.52)
    box('ice',x,4.87,.255,.4,.51,.49,.048)
    for i in range(8):box('trim',x,4.61,.14+.03*i,.26,.012,.011)
    prev=(x,4.94,.49)
    for i in range(1,19):
        a=i/18
        end=(x+.22*sin(3*a),4.94-.225*a*a,.49+.79*a)
        rod('dark',prev,end,.057,.065)
        prev=end
    cyl('steel',*end,.078,.086,.137)
# Storage and changing share the open floor. No fitted furniture in this room.
# The tall mirror, hanging rail and chair face the open centre.
part='Changing'
mat('mirror','bacdcc',.17,.26)
mat('basket','b9956d')
mat('screenCloth','9da994',rough=.94)
box('timber',-3.95,5.902,1.102,.064,.601,1.865,.027)
box('bronze',-3.915,5.902,1.102,.012,.549,1.814,.005)
box('mirror',-3.905,5.902,1.102,.009,.528,1.794,.004)
box('glow',-3.917,5.902,2.061,.031,.588,.021,.005)
box('timber',-3.949,5.012,1.697,.066,1.008,.115,.009)
for i in range(4):
    y=4.665+i*.231
    rod('bronze',(-3.925,y,1.682),(-3.827,y,1.719),.014)
    cyl('bronze',-3.827,y,1.704,.021,.034)
    if i in (0,2):
        rod('bronze',(-3.846,y,1.72),(-3.846,y,1.622),.006)
        for s in (-1,1):rod('oak',(-3.846,y,1.622),(-3.846,y+s*.188,1.532),.011)
        rod('oak',(-3.846,y-.188,1.532),(-3.846,y+.188,1.532),.007)
# Short, open wall shelf with lidded storage boxes above the existing equipment.
box('timber',-1.979,4.636,1.666,1.998,.39,.044,.006)
for x in (-2.813,-1.149):box('bronze',x,4.55,1.549,.022,.203,.194,.006)
for i,x in enumerate([-2.717,-2.224,-1.731,-1.238]):
    box('basket' if i%2 else 'flax',x,4.63,1.84,.428,.331,.291,.019)
    box('oat',x,4.63,1.986,.444,.35,.039,.011)
    box('walnut',x,4.803,1.846,.119,.019,.045,.005)
    box('paper',x,4.814,1.846,.087,.005,.023)
# The rail sits just inside the door. The fabric stacks at the rear jamb.
# Side returns keep the room screened from oblique views down the corridor.
for y in (5.174,6.469):
    box('teak',-.856,y,1.17,.157,.03,2.34,.005)
box('teak',-.845,5.823,2.342,.121,1.347,.071,.005)
part='Rails'
rod('bronze',(-.894,5.155,2.321),(-.894,6.48,2.321),.018)
part='ChangingCurtain'
vs=[];fs=[]
for i in range(169):
    u=i/168
    for k in range(9):
        t=k/8
        vs.append((-.894+.046*cos(24*pi*u)*(.88+.12*t),6.48-.16*u,.044+t*2.277+.008*sin(24*pi*u)*(1-t)))
        j=len(vs)-1
        if i and k:fs.append((j-10,j-1,j,j-9))
geom('screenCloth',vs,fs,smooth=True)

# Rear cross-passage. References: VID_155837 02:03–02:50, VID_152534 00:46–01:03.
# The toilet and waste room enter from opposite sides of the passage.
mat('alloy','e8e9e6',.14,.36)
mat('enamel','fafafa',.02,.28)
mat('chrome','c4c9c9',.42,.26)
mat('porcelain','cad4d5',.09,.37)
mat('honey','e1b565')
mat('bin','f7bf0a',0,.42)
mat('berry','a41645')
mat('red','ba3432')
mat('basin','477dd4',.02,.32)
mat('charcoal','29272e',.2,.32)
mat('felt','767475')
mat('glassEdge','709591',.1,.33)
part='RearGlass'
for a,b in [(-1.35,-.53),(.37,1.32)]:
    block((a+b)/2,10.78,b-a,.022,65,'wall')
    box('mist',(a+b)/2,10.78,1.26,b-a,.018,2.52)
    for x in [a,b]:box('glassEdge',x,10.78,1.26,.006,.02,2.52)
box('trim',-.015,10.78,2.54,2.7,.052,.072,.005)
# White sliding screen with a fixed opaque return and a high vent over the entry.
block(-1.35,11.39,.06,1.22,85,'wall')
box('privacy',-1.35,11.39,1.1,.015,1.2,2.14)
for y in [9.73,10.81,11.36,11.965]:
    box('alloy',-1.35,y,1.1,.061,.048,2.2,.005)
for z in [.04,2.18]:box('alloy',-1.35,10.85,z,.077,2.3,.069,.005)
for z in [.092,2.135]:box('trim',-1.35,11.39,z,.036,1.11,.015)
for z in [2.48,2.81]:box('alloy',-1.35,11.39,z,.06,1.22,.055)
box('privacy',-1.35,10.85,2.505,.016,2.3,.66)
for j in range(12):box('timber',-1.33,10.85,2.235+.05*j,.035,2.3,.026)
# Frame the wash area at the end of the gallery. Keep a clear central opening.
part='Gallery'
for x in [-1.325,-.54,.38,1.29]:
    box('teak',x,10.769,1.28,.048,.055,2.56)
for x,w in [(-.94,.74),(.844,.88)]:
    face('mist2',x,10.759,.557,w,.913)
    for h in [.09,1.034,1.099,2.248]:box('bronze',x,10.749,h,w,.034,.017)
    width=w-(.21 if x<0 else .06)
    box('rosewood',x,10.75,1.688,width,.029,.227,.009)
    face('toiletLeft' if x<0 else 'trashRight',x,10.728,1.688,width-.014,.216)
box('rosewood',-.016,10.754,2.401,2.702,.085,.288)
face('wash',-.08,10.709,2.403,.665,.246)
box('glow',0,10.7,2.255,2.62,.023,.013)
part='RearGlass'
# Opaque return on the waste room side, labelled on its inside face.
block(1.32,11.39,.018,1.22,58,'wall')
box('privacy',1.32,11.39,1.267,.014,1.22,2.53)
box('trim',1.32,11.39,2.54,.045,1.23,.059)
box('glassEdge',1.32,11.39,.008,.019,1.22,.016)
part='Upper'
box('trim',1.32,10.23,2.54,.045,1.09,.059)
box('teak',1.32,10.85,2.70,.079,2.30,.265)
part='RearGlass'
for i,(title,bg,fg) in enumerate([('生活垃圾','#524c4a','white'),('感染性废物','#f6ce0f','black'),('损伤性废物','#f6ce0f','black')]):
    # Scale the small type from a high-resolution texture.
    m='Sticker'+str(i)
    im=Image.new('RGB',(432,110),bg)
    dr=ImageDraw.Draw(im)
    dr.rectangle((4,4,427,105),outline=fg,width=3)
    dr.text((216,55),title,fg,font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',66),anchor='mm')
    path=root/(m+'.png')
    im.save(path)
    mat(m,'ffffff',texture=path)
    y=10.84+.316*i
    quad(m,[(1.33,y,1.08),(1.33,y+.31,1.08),(1.33,y+.31,1.16),(1.33,y,1.16)])
for s in [-1,1]:
    cyl('steel',1.58,9.7+s*.065,.78,.017,.64)
    for z in [.86,1.34]:rod('steel',(1.58,9.7,z),(1.58,9.7+s*.065,z),.014)

def tap(x,y,h,dy=-1):
    cyl('chrome',x,y,h,.026,.035)
    cyl('chrome',x,y,h,.011,.18)
    last=(x,y,h+.18)
    for i in range(1,15):
        a=pi*i/16
        end=(x,y+dy*.073*(1-cos(a)),h+.18+.073*sin(a))
        rod('chrome',last,end,.011)
        last=end
    rod('chrome',last,(x,y+dy*.146,h+.188),.014)
def bowl(x,y,w,d,h,material):
    # Rounded rectangular lip, recessed walls and drain.
    v=[];f=[]
    for j,(inset,z) in enumerate([(0,-.14),(0,0),(.037,0),(.057,-.02),(.075,-.123)]):
        for k in range(48):
            a=pi*k/24
            def rounded(t):return math.copysign(abs(t)**.37,t)
            v.append((x+(w/2-inset)*rounded(cos(a)),y+(d/2-inset)*rounded(sin(a)),h+z))
            if j:
                i=48*j+k
                n=48*j+(k+1)%48
                f.append((i-48,n-48,n,i))
    f.append(tuple(range(192,240)))
    f.append(tuple(reversed(range(48))))
    geom(material,v,f)
    cyl('steel',x,y,h-.123,.035,.005)
    cyl('dark',x,y,h-.118,.018,.003)

# Opaque sliding leaf. Its travel and collision state are linked in the viewer.
part='Door'
box('privacy',-1.39,10.254,1.101,.032,1.092,2.13)
for y in [9.73,10.77]:box('rosewood',-1.39,y,1.101,.062,.06,2.145)
for z in [.065,2.132]:box('rosewood',-1.39,10.254,z,.06,1.095,.064)
for x in [-1.438,-1.342]:
    box('bronze',x,9.86,1.086,.025,.033,.371,.009)
panel('mist1',-1,-1.372,10.254,.555,.97,.87)
panel('toilet',-1,-1.369,10.254,1.55,.468,.172)
part='Wash'
# Photo 154351. Washer tucked between the toilet screen and the freestanding sink.
block(-.975,11.625,.63,.675)
box('charcoal',-.975,11.625,.455,.63,.675,.91,.035)
box('screen',-.975,11.635,.918,.603,.599,.054,.018)
box('charcoal',-.975,11.68,.953,.54,.457,.024,.012)
box('dark',-.975,11.35,.952,.595,.092,.014)
for k in range(9):box('steel',-1.2+k*.054,11.35,.96,.02,.017,.004)
box('blue',-.744,11.284,.775,.1,.01,.137)
box('paper',-.744,11.277,.76,.084,.006,.085)
block(-.27,11.67,.79,.62,55)
for x in [-.59,.05]:
    for y in [11.48,11.92]:
        cyl('dark',x,y,.002,.024,.035)
        cyl('chrome',x,y,.03,.018,.808)
    for z in [.105,.794]:rod('chrome',(x,11.48,z),(x,11.92,z),.015)
for z in [.105,.59,.79]:
    for y in [11.48,11.92]:rod('chrome',(-.59,y,z),(.05,y,z),.014)
for x in [-.46,-.27,-.08]:rod('chrome',(x,11.48,.1),(x,11.92,.1),.013)
bowl(-.27,11.68,.703,.47,.844,'chrome')
box('chrome',-.27,11.911,.83,.68,.102,.03,.01)
tap(-.51,11.915,.844)
box('felt',-.268,11.438,.734,.331,.022,.242,.011)
for i in [-1,1]:box('dark',-.268+i*.165,11.434,.734,.01,.026,.238)
rod('dark',(-.27,11.69,.712),(-.56,11.87,.415),.019)
cyl('paper',-.56,11.87,.05,.03,.385)
cyl('basin',-.292,11.68,.13,.108,.103,.166)
ring('basin',-.292,11.68,.233,.165,.165,.012)
cyl('blue',-.292,11.68,.232,.143,.002)
cyl('bin',-.035,11.65,.124,.034,.177)
cyl('red',-.035,11.65,.3,.017,.03)
cyl('berry',.213,11.782,0,.092,.374)
cyl('berry',.213,11.782,.374,.092,.054,.056)
cyl('berry',.213,11.782,.428,.058,.062)
block(.213,11.782,.18,.18)
cyl('red',1.086,11.79,0,.103,.237,.137)
ring('paper',1.086,11.79,.224,.139,.139,.009)
block(1.086,11.79,.265,.265)
# Timber doors conceal the plumbing and storage shelf. Round mirror on the sightline.
box('rosewood',-.27,11.413,.406,.727,.041,.795,.007)
for x in [-.446,-.094]:
    box('timber',x,11.384,.426,.346,.034,.706,.006)
    box('bronze',x+(.121 if x<-.27 else -.121),11.356,.604,.015,.034,.135,.005)
box('teak',.102,11.686,.411,.036,.539,.806)
box('parchment',-.27,11.41,.833,.795,.096,.046,.009)
part='Gallery'
for m,y,r in [('glow',11.974,.416),('rosewood',11.96,.398),('bronze',11.946,.38),('glassEdge',11.931,.372),('ice',11.916,.367)]:
    rod(m,(-.213,y,1.602),(-.213,y-.019,1.602),r,n=72)
box('timber',-.206,11.901,1.146,.905,.166,.038,.008)
box('glow',-.206,11.89,1.12,.867,.026,.012)
cyl('soap',.091,11.852,1.165,.051,.132)
cyl('gold',.091,11.852,1.297,.017,.034)
box('gold',.067,11.852,1.33,.064,.019,.012)
part='Wash'
for x in [-.84,.49,1.93]:
    box('paper',x,11.99,1.35,.245,.022,.087,.005)
    for k in range(3):box('ice',x+(k-1)*.072,11.975,1.35,.057,.012,.066,.004)

# Backing behind the vanity, visible in 154354. Omit unverified poster text.
part='RearGlass'
box('wall',-3.42,9.731,1.4,1.15,.022,2.77)
box('trim',-3.42,9.753,2.44,1.15,.036,.04)
part='Restroom'
# Left as viewed through the open white slider.
block(-3.51,9.99,.83,.49)
box('honey',-3.51,9.99,.352,.79,.46,.702,.015)
box('enamel',-3.51,9.80,.788,.79,.102,.12,.012)
bowl(-3.51,10.025,.78,.427,.85,'enamel')
tap(-3.52,9.813,.855,1)
box('dark',-3.13,10.239,.71,.086,.021,.028)
cyl('leaf',-3.764,9.84,.85,.038,.113)
cyl('cap',-3.764,9.84,.963,.018,.037)
# Toilet with raised lid, flush tank and low utility basin on rear wall.
block(-3.52,11.54,.48,.79)
box('enamel',-3.52,11.826,.505,.423,.224,.552,.054)
box('paper',-3.52,11.826,.792,.44,.235,.046,.021)
cyl('steel',-3.52,11.81,.816,.025,.007)
box('ice',-3.52,11.519,.132,.288,.543,.254,.071)
cyl('enamel',-3.52,11.422,.164,.135,.19,.202,36)
box('enamel',-3.52,11.485,.31,.38,.58,.121,.056)
cyl('porcelain',-3.52,11.409,.363,.132,.011)
ring('paper',-3.52,11.409,.393,.156,.218,.048,.025)
box('paper',-3.52,11.671,.595,.376,.056,.441,.027)
rod('ice',(-3.52,11.626,.6),(-3.52,11.654,.6),.166)
block(-2.62,11.738,.56,.438)
bowl(-2.62,11.738,.56,.432,.39,'enamel')
for x in [-2.82,-2.42]:
    for y in [11.59,11.885]:cyl('ice',x,y,.001,.03,.265)
box('enamel',-2.62,11.929,.452,.536,.048,.205,.022)
cyl('paper',-2.62,11.95,.465,.013,.502)
rod('steel',(-2.62,11.95,.946),(-2.62,11.783,.946),.018)
cyl('steel',-2.62,11.783,.876,.018,.079)
part='Upper'
box('ice',-3.963,10.831,2.309,.066,.345,.345,.022)
rod('base',(-3.93,10.831,2.309),(-3.91,10.831,2.309),.142,n=32)
for k in range(15):
    z=(k-7)*.018
    box('paper',-3.898,10.831,2.309+z,.01,2*math.sqrt(.142**2-z**2),.008)
rod('felt',(-3.911,10.966,2.18),(-3.93,10.966,1.79),.002)

part='RearPier'
# Recess at the far end, two yellow pedal bins and empty wheeled support.
box('wall',3.813,10.007,H/2,.374,.61,H)
box('trim',3.801,10.016,.046,.396,.63,.092)
block(3.813,10.007,.374,.61,100,'wall')
part='Waste'
for x,y in [(1.518,11.006),(3.723,11.737)]:
    block(x,y,.315,.295)
    box('bin',x,y,.189,.28,.256,.347,.023)
    box('bin',x,y,.37,.313,.293,.053,.015)
    box('bin',x-.155,y,.04,.059,.134,.038,.009)
    box('brass',x-.141,y,.246,.005,.136,.099)
    box('bin',x-.145,y,.246,.005,.124,.088)
    for j in range(3):
        a=2*pi*j/3
        rod('dark',(x-.149,y+.021*cos(a),.246+.021*sin(a)),(x-.151,y+.021*cos(a),.246+.021*sin(a)),.015)
    box('dark',x,y,.398,.027,.11,.002)
block(2.102,11.615,.61,.61,35)
for x in [1.858,2.346]:
    for y in [11.371,11.859]:
        cyl('dark',x,y,0,.037,.063)
        box('felt',x,y,.09,.123,.123,.068,.009)
    box('steel',x,11.615,.084,.037,.502,.038)
for y in [11.371,11.859]:box('steel',2.102,y,.084,.502,.037,.038)
# Midea HFY20Y in wall orientation. U is viewer's right, V projects into the
# room. A sloping front grille faces down. Brackets bridge the frame posts,
# never the glass. The three rigid housings follow the tracks in calibrate.js.
mat('porcelain','f5f6f6',rough=.36)
mat('meshBlack','17191d',rough=.82)
mat('perforation','36383c',.23,.51)
mat('nickel','a8acb2',.68,.26)
mat('rail','716458',.42,.43)
def heater(index,side,centre,start,end):
    global part
    def pos(u,v,z):
        return (side*(.77+v),centre+side*u,2.145+z)
    def bar(m,a,b,r,n=10):
        rod(m,pos(*a),pos(*b),r,n=n)
    part='HeaterRail'+str(index)
    box('rail',side*.82,(start+end)/2,2.225,.032,end-start,.048,.003)
    for y in (start,end):
        box('rail',side*.812,y,2.225,.022,.055,.114,.003)
        for z in (2.186,2.264):
            rod('nickel',(side*.823,y,z),(side*.827,y,z),.005)
    part='Heater'+str(index)
    for u in (-.0825,.0825):
        bar('nickel',(u,.065,.08),(u,.079,.08),.006)
    # Rounded rectangles lofted from back to front. Each section is
    # (depth, width, height, corner radius, slope, vertical offset).
    def shell(m,*sections):
        verts=[];faces=[]
        steps=10
        count=4*steps
        for j,(v,w,h,r,tilt,cz) in enumerate(sections):
            for i,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
                for k in range(steps):
                    a=(i+k/(steps-1))*pi/2
                    u=sx*(w/2-r)+r*cos(a)
                    z=sz*(h/2-r)+r*sin(a)
                    verts.append(pos(u,v+tilt*z,z+cz))
            if j:
                for k in range(count):
                    a=(j-1)*count+k;b=(j-1)*count+(k+1)%count
                    faces.append((a,b,b+count,a+count))
        faces.extend([tuple(reversed(range(count))),tuple(range(len(verts)-count,len(verts)))])
        geom(m,verts,faces,smooth=True)
    shell('porcelain',(.073,.303,.229,.045,0,0),(.078,.319,.247,.054,0,0),
          (.086,.324,.253,.056,0,0),(.154,.324,.253,.056,.22,0),
          (.160,.321,.25,.055,.22,0),(.162,.315,.244,.053,.22,0))
    shell('nickel',(.162,.311,.24,.05,.22,0),(.164,.309,.238,.049,.22,0))
    shell('meshBlack',(.164,.307,.236,.048,.22,0),(.166,.304,.233,.047,.22,0))
    for i in range(-32,33):
        u=i*.0046
        z=.069+math.sqrt(max(0,.046**2-max(0,abs(u)-.104)**2))
        bar('perforation',(u,.166-.22*z,-z),(u,.166+.22*z,z),.00068,5)
    for i in range(-24,25):
        z=i*.0046
        u=.104+math.sqrt(max(0,.046**2-max(0,abs(z)-.069)**2))
        bar('perforation',(-u,.166+.22*z,z),(u,.166+.22*z,z),.0006,5)
    shell('porcelain',(.167,.083,.064,.012,.22,0),(.17,.081,.062,.012,.22,0))
    # Inlaid wordmark and status indicator.
    def stroke(points):
        for (a,b),(c,d) in zip(points,points[1:]):
            bar('rail',(a/1000,.171+.00022*b,b/1000),(c/1000,.171+.00022*d,d/1000),.00068,6)
    stroke([(-20,-5),(-19,5),(-15,-2),(-11,5),(-10,-5)])
    stroke([(-7,-5),(-7,2)]);stroke([(-7,4),(-7,5)])
    stroke([(-4,-1),(2,0),(1,2),(-3,2),(-5,0),(-5,-3),(-3,-5),(2,-4)])
    stroke([(10,6),(10,-5),(5,-5),(4,-1),(6,2),(10,2)])
    stroke([(18,-5),(18,2),(14,2),(12,-1),(13,-4),(16,-5),(18,-3)])
    bar('dark',(0,.133,-.121),(0,.137,-.121),.002)
    # Side selector and a folded stainless support.
    for a,b,r,m in ((.161,.165,.031,'steel'),(.165,.179,.021,'porcelain')):
        bar(m,(a,.119,0),(b,.119,0),r,36)
    for i in range(4):
        a=(.18+i*.23)*pi
        bar('dark',(.165,.119+.024*cos(a),.024*sin(a)),(.166,.119+.028*cos(a),.028*sin(a)),.001)
    bar('rail',(.179,.121,.012),(.179,.122,.019),.001)
    for side_u in (-1,1):
        u=side_u*.151
        bar('nickel',(u,.191,.101),(u,.15,-.09),.0023)
        bar('nickel',(u,.15,-.09),(.136*side_u,.145,-.107),.0023)
        bar('nickel',(u,.191,.101),(.128*side_u,.2017,.119),.0023)
        bar('nickel',(.128*side_u,.2017,.119),(.04*side_u,.2017,.119),.0023)
    bar('nickel',(-.136,.145,-.107),(.136,.145,-.107),.0023)
heater(1,1,4.95,3.67,therapy_gap[0])
heater(2,1,7.95,therapy_gap[1],9.70)
heater(3,-1,8.8,twin_door_end,9.70)
# Baked contact shading and tile joints.
R=160
pix=lambda x,y:(round((4+x)*R),round((12-y)*R))
floor=Image.new('RGB',(8*R,12*R),'#f3f1eb')
d=ImageDraw.Draw(floor)
for i in range(16):
    for j in range(10):
        a=random.randint(231,240)
        d.rectangle((128*j,128*i,128*j+127,128*i+127),fill=(a+2,a+1,a-3),outline=(212,211,206))
for blur,mul in [(30,.73),(7,.67)]:
    mask=Image.new('L',floor.size,255)
    d=ImageDraw.Draw(mask)
    for x,y,w,l,v in shadows:
        d.rectangle((pix(x-w/2,y+l/2),pix(x+w/2,y-l/2)),fill=255-round(v*mul))
    mask=mask.filter(ImageFilter.GaussianBlur(blur))
    floor=ImageChops.multiply(floor,mask.convert('RGB'))
floor.save(root/'Floor.jpg',quality=95)
part='Floor'
mat('ceramic','ffffff',rough=.46,texture=root/'Floor.jpg')
quad('ceramic',[(-4,0,0),(4,0,0),(4,12,0),(-4,12,0)])
collections={}
for (name,m,b,smooth),(v,f,uv) in groups.items():
    if name not in collections:
        collections[name]=bpy.data.collections.new(name)
        scene.collection.children.link(collections[name])
    mesh=bpy.data.meshes.new(name+'_'+m)
    mesh.from_pydata(v,[],f)
    mesh.materials.append(materials[m])
    mesh.update()
    if m in ('timber','rosewood'):
        layer=mesh.uv_layers.new()
        for poly in mesh.polygons:
            axis=max(range(3),key=lambda i:abs(poly.normal[i]))
            for index in poly.loop_indices:
                x,y,z=mesh.vertices[mesh.loops[index].vertex_index].co
                u,v=((y,z),(x,z),(y,x))[axis]
                if name=='Front' and axis==1:u,v=v,u
                layer.data[index].uv=(u*.94,v*.57)
    if smooth:
        for p in mesh.polygons:p.use_smooth=True
    if uv:
        layer=mesh.uv_layers.new()
        for l in mesh.loops:layer.data[l.index].uv=uv[l.vertex_index]
    obj=bpy.data.objects.new(name+'_'+m,mesh)
    collections[name].objects.link(obj)
    if name=='TherapyDoor':
        obj.location=(pivot_x,pivot_y,0)
        for vertex in mesh.vertices:vertex.co-=obj.location
        mesh.update()
    if b:
        mod=obj.modifiers.new('Rounded edges','BEVEL')
        mod.width=b
        mod.segments=4 if b>.02 else 2
        mod.harden_normals=True
        obj.modifiers.new('Normals','WEIGHTED_NORMAL')
scene.world=bpy.data.worlds.new('Daylight')
scene.world.color=(.71,.73,.76)
for a in bpy.context.screen.areas if bpy.context.screen else []:
    if a.type=='VIEW_3D':
        a.spaces.active.region_3d.view_location=(0,6,1)
        a.spaces.active.region_3d.view_distance=17
        a.spaces.active.shading.color_type='MATERIAL'
        a.spaces.active.shading.show_cavity=True
bpy.context.preferences.filepaths.save_version=0
bpy.ops.export_scene.gltf(filepath=str(web/'ClinicFit.glb'),export_format='GLB',export_apply=True,export_yup=True)
for name in ['Ceiling','Front','Rails','Upper','Gallery']:
    collections[name].hide_viewport=True
bpy.ops.wm.save_as_mainfile(filepath=str(root/'ClinicFit.blend'))
(web/'layout.json').write_text(json.dumps(bounds))
