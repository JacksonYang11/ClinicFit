"""Original printed finishes for ClinicFit. Rebuild with a Ma Shan Zheng TTF path.
The model builder consumes the finished artwork, so no custom font is needed there.
"""
import argparse, json, math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from math import sin,cos,pi
rng=random.Random(57)
noise=np.random.default_rng(7)
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description='Generate anonymous publication artwork or ignored local preview artwork.')
parser.add_argument('font',nargs='?',help='Optional calligraphy TTF; local preview can use the system font.')
parser.add_argument('--local',action='store_true',help='Read local identity and write only into ignored local/preview-art/.')
options=parser.parse_args()
out=root/'local'/'preview-art' if options.local else root/'model'/'art'
out.mkdir(exist_ok=True)
ink='#3c3023'
gold='#dbb476'
red='#a44630'
# Publication artwork uses aliases only. Real identity is kept in ignored local/.
region='地区A'
practitioner='医师A'
if options.local:
    identity=json.loads((root/'local'/'clinic-identity.json').read_text())
    region=identity['region']
    practitioner=identity['practitioner']
    if not all(isinstance(s,str) and 0<len(s.strip())<=20 for s in (region,practitioner)):
        raise ValueError('本地身份的 region 和 practitioner 应为 1 至 20 个字符')
local_font=root/'local'/'preview-font.ttf'
brush_path=options.font or (str(local_font) if options.local and local_font.is_file() else '/System/Library/Fonts/Supplemental/Songti.ttc')
def font(size,b=0):
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/Songti.ttc',size,index=b)
def brush(size):return ImageFont.truetype(brush_path,size)
required='中医诊所杏林春暖望闻问切本草拾遗大医精诚四时养生'
missing=[c for c in required if not brush(64).getmask(c).getbbox()]
if missing:raise ValueError('书法字体缺少中文字形：'+''.join(missing))
def txt(d,pos,text,face,color):d.text(pos,text,fill=color,font=face,anchor='mm')
def save(img,name,grain=3):
    a=np.asarray(img,dtype=float)
    a+=noise.normal(0,grain,(*a.shape[:2],1))
    Image.fromarray(a.clip(0,255).astype('uint8')).save(out/(name+'.jpg'),quality=94,subsampling=0)
def hills(im,start,strong=False):
    w,h=im.size
    d=ImageDraw.Draw(im,'RGBA')
    for i in range(5):
        f=rng.random()*5
        for x in range(w):
            u=x/w
            shape=.5+.25*sin(8*u+f)+.14*cos(19*u+f)+.07*sin(50*u+f)+.03*sin(118*u+f)+.015*rng.random()
            y=int(h-(h-start)*((1-i*.16)*shape+.045))
            for j in range(8):
                z=y+int((h-start)*j*.04)
                if z<h:d.line((x,z,x,z+int((h-start)*.04)),fill=(36,67,60,int((37+15*i)*(1.38 if strong else 1)*(1-j/9))))
    for i in range(6):
        x=int(w*(.28+rng.random()*.2));y=start+rng.randint(5,48)
        d.line([(x-9,y-4),(x-3,y-3),(x,y),(x+4,y-5),(x+9,y-6)],fill=(52,51,41,176),width=2)
def stamp(d,x,y,s):
    d.rounded_rectangle((x-s,y-s,x+s,y+s),radius=5,fill=red)
    d.rectangle((x-s+4,y-s+4,x+s-4,y+s-4),outline='#ebdbb1',width=2)
    txt(d,(x,y),'医',font(int(s*1.42),1),'#ffebcb')
def branch(d,x,y,a,l,depth,kind):
    p=(x,y)
    for j in range(6):
        a+=rng.uniform(-.22,.22)
        x+=cos(a)*l/6;y+=sin(a)*l/6
        d.line([p,(x,y)],fill='#5e5142',width=depth**2+1)
        p=(x,y)
        if depth==1:
            if kind==0:
                for t in range(5):
                    X=x+9*cos(t*pi*.4);Y=y+9*sin(t*pi*.4)
                    d.ellipse((X-7,Y-7,X+7,Y+7),fill=rng.choice(['#c75f40','#ad4b37','#d18162']))
                d.ellipse((x-4,y-4,x+4,y+4),fill='#f5ca80')
            else:
                t=a+rng.uniform(-1.22,1.22)
                L=rng.uniform(30,90)
                d.polygon([(x,y),(x+L*.4*cos(t+.18),y+L*.4*sin(t+.18)),(x+L*cos(t),y+L*sin(t)),(x+L*.4*cos(t-.23),y+L*.4*sin(t-.23))],rng.choice(['#75836a','#465d4d','#425042','#818971']))
        elif j in [2,5]:branch(d,x,y,a+(.61 if j==2 else -.46),l*.74,depth-1,kind)

def poster(name,heading,lines,k):
    im=Image.new('RGB',(780,1120),'#f7edda')
    d=ImageDraw.Draw(im)
    d.ellipse((284,764,406,886),'#dca57c')
    hills(im,817,True)
    txt(d,(390,116),region+'   ·   '+practitioner+' 中 医 诊 所',font(24,1),'#886649')
    d.line((172,164,608,164),fill='#af9263',width=2)
    if k<2:
        txt(d,(390,258),heading,font(72),ink)
        for j,line in enumerate(lines):
            txt(d,(390,394+j*84),line,font(37,6),'#473a2e')
        stamp(d,592,836,31)
    else:
        for j,c in enumerate(heading):txt(d,(554,264+j*104),c,brush(106),ink)
        for j,line in enumerate(lines):
            for n,c in enumerate(line):txt(d,(414-66*j,242+45*n),c,font(36,6),ink)
        stamp(d,555,696,33)
    branch(d,5,935,-.69,163,4,k%2)
    for i,c in [(26,'#967748'),(35,'#c2a378')]:d.rectangle((i,i,780-i,1120-i),outline=c,width=3)
    save(im,name,3)
posters=[
('code','中医门诊准则',['以人为本　平等相待','耐心问诊　细致记录','尊重意愿　说明诊疗方案','一人一诊　保护患者隐私','文明行医　恪守医德']),
('care','门诊卫生公约',['诊室整洁　定时通风','勤洗双手　保持清洁','咳嗽喷嚏　掩住口鼻','废物分类　定点投放','公共场所　请勿吸烟']),
('apricot','杏林春暖',['相传董奉为人治病','不收财物，请人种杏','日久成林，杏林便成了','人们对医界的美称']),
('senses','望闻问切',['望，观察神色形态','闻，听声音辨气味','问，了解病情起居','切，诊脉与按察']),
('herbs','本草拾遗',['古人以本草为名','记录药材形态与产地','山川草木、虫鱼矿石','皆可在本草中读到']),
('virtue','大医精诚',['唐代医家孙思邈','以精与诚论行医之道','精，在勤学与钻研','诚，在体恤病家之苦']),
('seasons','四时养生',['春生、夏长、秋收、冬藏','古人从草木的荣枯里','读出四季流转的节律','也把它写进起居之道'])]
for n,args in enumerate(posters):poster(*args,n)
for i in range(3):
    im=Image.new('RGB',(1536,640),'#eee5d2')
    d=ImageDraw.Draw(im)
    d.ellipse((950,138,1084,272),'#cc9067')
    hills(im,95,True)
    save(im,'mist'+str(i))
for name,title in [('entryband','中 医 诊 所'),('band','杏 林 春 暖'),('toilet','卫 生 间'),('wash','洗 手 区'),('toiletLeft','← 卫生间'),('trashRight','医疗垃圾处理室 →'),('store','储 藏 室'),('treatment','针 灸'),('physio','理 疗'),('office','问 诊')]:
    band=name in ['band','entryband']
    w,h=(1536,180) if band else (1032 if name=='trashRight' else 720,264)
    im=Image.new('RGB',(w,h),'#f3e8cf' if band else '#4c291e')
    d=ImageDraw.Draw(im)
    if band:hills(im,55)
    for pad in [6,12]:d.rectangle((pad,pad,w-pad,h-pad),outline='#c39a60',width=2)
    txt(d,(w/2,h*.486),title,font(94 if band else 106 if name=="trashRight" else 127,1),ink if band else '#ffe0a5')
    if band:stamp(d,1102,90,30)
    save(im,name)
# Warm-grained walnut, vertical on cabinetry.
y,x=np.mgrid[:1024,:1024]
grain=x+9*np.sin(y*.008+x*.016)+3*np.sin(y*.013+x*.043)+6*np.sin(x*.07+y*.002)
f=7*np.sin(grain*.19)+4*np.cos(grain*.43)+2*np.sin(grain*1.4)+4*np.sin(grain*.025)+noise.normal(0,3,(1,1024))
for name,rgb in [('timber',[123,74,44]),('rosewood',[83,46,30])]:
    save(Image.fromarray(np.clip(np.array(rgb)+f[:,:,None]*[1,.8,.55],0,255).astype('uint8')),name)
# Fascia lettering with a fine brass cloud border.
w,h=4096,512
y,x=np.mgrid[:h,:w]
t=9*np.cos(y/130)+4*np.sin(y*.48+np.sin(x*.004)*2)+5*np.sin(.07*y+np.sin(x*.002))+12*np.exp(-y/60)
im=Image.fromarray((np.array([71,40,27])+t[:,:,None]*[1,.73,.49]).astype('uint8'))
d=ImageDraw.Draw(im)
for p in [16,28]:
    d.rectangle((p,p,w-p,h-p),outline='#c09a63',width=4 if p==16 else 2)
for s in [1,-1]:
    for n in range(3):
        for offset in [0,16]:
            X=75+n*94
            Y=168+88*n+offset
            line=[(X,Y),(X+199,Y)]
            for i in range(101):
                a=pi*i/100
                line.append((X+199+27*sin(a),Y+27*(1-cos(a))))
            line.extend([(X+125,Y+54),(X+73,Y+54)])
            d.line([(int(x if s==1 else w-x),int(y)) for x,y in line],fill=gold,width=4)
for r in [118,128]:d.ellipse((744-r,256-r,744+r,256+r),outline=gold,width=5)
for j in [-1,0,1]:
    a=j*.81-pi/2
    L=88 if not j else 78
    X=744+32*j;Y=272
    d.polygon([(744,319),(X+42*cos(a-.67),Y+42*sin(a-.67)),(X+L*cos(a),Y+L*sin(a)),(X+52*cos(a+.68),Y+52*sin(a+.68))],gold)
    d.line((744,319,X+L*.69*cos(a),Y+L*.69*sin(a)),fill='#573325',width=5)
for y,string in [(181,region),(328,practitioner)]:txt(d,(1180,y),string,font(120,1),'#edcd97')
d.line((1458,115,1458,398),fill=gold,width=4)
for i,c in enumerate('中医诊所'):
    for off,fill in [(12,'#2b1307'),(5,'#b98046'),(0,'#ffe7b7')]:
        txt(d,(1740+458*i+off,237+off),c,brush(344),fill)
stamp(d,3504,326,65)
save(im,'fascia')
# Keep the legacy storefront texture anonymized as well.
if not options.local:
    im.save(out.parent/'Storefront.png')
else:
    names=['fascia','care','code','apricot','senses','herbs','virtue','seasons']
    (out/'identity.json').write_text(json.dumps({
        'region':region,'practitioner':practitioner,
        'textures':{name:'./__local__/'+name+'.jpg' for name in names}
    },ensure_ascii=False))
