# STRIDE v0.4.4 • offline art source. Run via export.py (Blender).
part=["base"]
# STRIDE v0.4.2 — static design maquettes, external game silhouettes in abstract art units
import bpy as B, math,sys,os,random
from mathutils import Vector
from math import pi,cos,sin
from pathlib import Path
K,PROP,VIEWS,Q=sys.argv[sys.argv.index('--')+1:][:4]
code=K; K=code[0]; T=code[1]=="T"; E=not T
Q=int(Q);A=K=='A';F=K=='B';C=K=='C'; rifle=PROP=='SR'
def by(a,b,c): return a if A else b if F else c
B.ops.wm.read_factory_settings(use_empty=True)
S=B.context.scene
S.render.engine='CYCLES'
S.cycles.samples= (4 if Q<60 else 38 if T else 32)
S.cycles.use_adaptive_sampling=True
S.cycles.adaptive_threshold=.088
S.cycles.max_bounces=3
S.cycles.glossy_bounces=2
S.cycles.diffuse_bounces=2
S.cycles.transparent_max_bounces=8
S.cycles.use_denoising=False
S.render.resolution_percentage=Q
S.render.image_settings.file_format='PNG'
S.render.film_transparent=False
S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast'
S.view_settings.exposure=.12
S.render.use_persistent_data=True
random.seed(17)
unit=.01
def rgb(h):
 if type(h)!=str:return h
 return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in [int(h[i:i+2],16)/255 for i in (0,2,4)])+(1,)
def scale(p):return tuple(v*unit for v in p)
def link(o):S.collection.objects.link(o);o["part"]=part[0];return o
mats={}

def material(tag,col,metal,rough,grain=1,em=0,chip=0):
 col=palette.get(tag,col);m=B.data.materials.new(tag);m.use_nodes=True;m.diffuse_color=rgb(col);m.metallic=metal;m.roughness=rough
 mats[tag]=m;t=m.node_tree;n=t.nodes.new;ln=t.links.new
 bs=t.nodes.get('Principled BSDF')
 def at(pin,a):bs.inputs[pin].default_value=a
 at('Base Color',rgb(col));at('Metallic',metal);at('Roughness',rough)
 coat=.19 if tag in ('coat','accent','secondary','hood','paint','gold') else .06
 at('Coat Weight',coat);at('Coat Roughness',rough*.8)
 if em:at('Emission Color',rgb(col));at('Emission Strength',em)
 if grain and (T or tag in ("rubber","body","soft","mach")):
  uv=n('ShaderNodeTexCoord')
  def noise(size,v,d=2):
   a=n('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=size;a.inputs['Detail'].default_value=d;a.inputs['Roughness'].default_value=.66
   ln(v,a.inputs['Vector']);return a.outputs['Fac']
  p=uv.outputs['Object']
  micro=noise(245 if grain<1.5 else 155,p,2)
  mid=noise(16,p,4)
  m1=n('ShaderNodeMapRange')
  for key,val in [('From Min',.2),('From Max',.8),('To Min',rough-.083*grain),('To Max',rough+.085*grain)]:m1.inputs[key].default_value=val
  ln(mid,m1.inputs[0]);ln(m1.outputs[0],bs.inputs['Roughness'])
  b=n('ShaderNodeBump');b.inputs['Strength'].default_value=.22*grain;b.inputs['Distance'].default_value=.00085*grain;ln(micro,b.inputs['Height']);ln(b.outputs[0],bs.inputs['Normal'])
  mult=n('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=.25*grain;mult.inputs[1].default_value=rgb(col);ln(mid,mult.inputs[2]);color=mult.outputs[0]
  if chip and T:
   geom=n('ShaderNodeNewGeometry')
   noise1=noise(76,p,2)
   def math2(op,aa,bb):
    f=n('ShaderNodeMath');f.operation=op
    for i,a in enumerate((aa,bb)):
     if type(a) in [float,int]: f.inputs[i].default_value=a
     else:ln(a,f.inputs[i])
    return f.outputs[0]
   peaky=math2('ADD',geom.outputs['Pointiness'],math2('MULTIPLY',noise1,.155))
   ch=n('ShaderNodeMapRange');ln(peaky,ch.inputs[0]);ch.inputs[1].default_value=.665;ch.inputs[2].default_value=.763;ch.inputs[4].default_value=chip
   exposed=n('ShaderNodeMixRGB');ln(ch.outputs[0],exposed.inputs[0]);ln(color,exposed.inputs[1]);exposed.inputs[2].default_value=rgb('b7b9bb');color=exposed.outputs[0]
  ln(color,bs.inputs['Base Color'])
 if tag=="lens":
  trans=n('ShaderNodeBsdfTransparent');trans.inputs[0].default_value=rgb('aecee0')
  mix=n('ShaderNodeMixShader');mix.inputs[0].default_value=.21;ln(trans.outputs[0],mix.inputs[1]);ln(bs.outputs[0],mix.inputs[2]);ln(mix.outputs[0],t.nodes.get('Material Output').inputs['Surface'])
 return m
# Two independent art directions for the original STRIDE game props
if T:
 palette={'coat':by('cbc5ad','9b794d','a1b6bd'),'body':by('343a40','4d4a3b','2d4150'),'hood':by('ded2b7','726641','8da6af'),'gun':by('686b68','756653','586e80'),'accent':by('ff5420','efa62d','25cfdb'),'secondary':by('6b7579','665940','638997'),'black':by('22262a','252827','1e2c3f'),'soft':by('383a3b','514335','27394b'),'led':by('64c9ff','75e6ff','70f5fc')}
else:
 palette={'coat':by('f3f2e9','dfcaa1','eef7f9'),'body':by('323a42','45483c','233447'),'hood':by('e9eae6','f3d59e','f0f7f6'),'soft':by('313536','4d4235','2a414b'),'gun':by('5a6068','665946','395161'),'accent':by('fff216','ffb71a','eaff1f'),'secondary':by('90989a','b09260','9fd5d9'),'black':by('191b20','272620','121f28'),'led':by('fff761','ffc831','8ffff0'),'lens':by('383e56','624732','27585a')}

palette.update({'coat':'bcbfbe','gun':'455569','hood':'344152','black':'212d3c','armor':'566174','accent':'1597a6','wire':'13848c','led':'83ebef','body':'2c3748','sash':'fb672d'})
material('ink','101519',.05,.58,1.0)
material('lip','1b2025',.09,.54,1.35)
material('soft',by('2e3439','34302c','1e2b37'),.075,.65,1.75)
material('rubber',by('21252c','282322','19242d'),.03,.72,2.05)
material('body',by('38414c','393934','344a60'),.67,.37,1.1,0,.42)
material('black',by('212a34','2e2b28','223046'),.56,.32,1.05,0,.44)
material('mach','5f6c79',.82,.27,.78,0,.38)
material('gun',by('45505a','51483f','425e73'),.79,.31,1,0,.5)
material('metal',by('86939b','998776','a5b9c5'),.88,.265,.68,0,.33)
material('silver','c6c8c7',.88,.23,.53)
material('gold',by('c89b61','d5a970','6eabc5'),.85,.24,.7)
material('coat',by('d7d7cc','877257','e5edee'),by(.16,.63,.2),by(.35,.39,.28),by(.86,1.4,.7),0,.33)
material('secondary',by('858e95','594a3b','8ea4b2'),.54,.32,1.1,0,.39)
material('hood',by('404a56','494238','dce8ec'),.52,.32,.94,0,.5)
material('accent',by('fc5919','efac42','24cfce'),.25,.305,.75)
material('print',by('e0e7e3','ddcdab','dceff4'),.09,.52,0)
material('darkprint','16202b',.16,.41,0)
material('led',by('68ffe6','ffb153','51efff'),.05,.28,0,2.0)
material('lens',by('244e6b','886041','305995'),.53,.13,0)
def geom(label,pts,faces,m,b=0,n=3,smooth=False):
 mesh=B.data.meshes.new(label)
 mesh.from_pydata([scale(v) for v in pts],[],faces)
 mesh.update()
 o=link(B.data.objects.new(label,mesh));mesh.materials.append(mats[m])
 if b or smooth:
  for p in mesh.polygons:p.use_smooth=True
 if b:
  mod=o.modifiers.new('Radius','BEVEL');mod.width=b*unit;mod.segments=min(n,2 if b>=.74 else 1);mod.limit_method='ANGLE';mod.angle_limit=.45;mod.harden_normals=True
  mod.use_clamp_overlap=True
 if b or smooth:
  mod=o.modifiers.new('Planes','WEIGHTED_NORMAL');mod.keep_sharp=True;mod.weight=49
 return o
def roundpath(P,rad=0,samples=3):
 q=[]
 for i,(x,z,*r) in enumerate(P):
  a=r[0] if r else rad
  if not a:q.append((x,z));continue
  v=Vector((x,z));u=Vector(P[i-1][:2])-v;w=Vector(P[(i+1)%len(P)][:2])-v
  u=u.normalized()*min(a,u.length*.47);w=w.normalized()*min(a,w.length*.47)
  for j in range(samples+1):
   t=j/samples;q.append(tuple(v+u*(1-t)**2+w*t*t))
 return q
def poly(m,P,th,y=0,b=.55,r=0,name='Flank'):
 P=roundpath(P,r)
 if sum(z*P[j-1][0]-x*P[j-1][1] for j,(x,z) in enumerate(P))<0:P=P[::-1]
 n=len(P)
 ps=[(x,k,z) for k in (y-th/2,y+th/2) for x,z in P]
 faces=[list(range(n)),list(reversed(range(n,2*n)))]+[(j,j+n,(j+1)%n+n,(j+1)%n) for j in range(n)]
 return geom(name+' '+m,ps,faces,m,b)
def pan(m,P,edge,t=2,b=.5,r=0):
 for s in (-1,1):poly(m,P,t,s*edge,b,r)
def rect(x,z,w,h,r=0,k=0):return [(x-w*.5+k,z+h*.5,r),(x+w*.5+k,z+h*.5,r),(x+w*.5-k,z-h*.5,r),(x-w*.5-k,z-h*.5,r)]
def box(m,x,y,z,w,d,h,b=.45,r=0,k=0):return poly(m,rect(x,z,w,h,r,k),d,y,b)
def side(m,x,z,w,h,e,t=2,b=.45,r=0,k=0):pan(m,rect(x,z,w,h,r,k),e,t,b)
def tube(m,x,y,z,r,L,axis='X',n=32,b=.23,r2=None,start=0):
 if r2==None:r2=r
 ps=[]
 for u,r0 in ((-L*.5,r),(L*.5,r2)):
  for j in range(n):
   a=2*pi*j/n+start;v,w=r0*cos(a),r0*sin(a)
   ps.append((x+u,y+v,z+w) if axis=='X' else (x+w,y+u,z+v) if axis=='Y' else (x+v,y+w,z+u))
 fs=[list(reversed(range(n))),list(range(n,2*n))]+[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]
 return geom('Round '+m,ps,fs,m,b,3,n>=14)
def pin(x,z,e,r=3.1,metal='mach',both=True):
 for s in ([-1,1] if both else [-1]):
  for m,off,rad,l,n in [('ink',0,r*1.27,.46,24),(metal,.36,r,.48,24),('black',.65,r*.64,.2,6),('ink',.77,r*.42,.09,6)]:
   tube(m,x,s*(e+off),z,rad,l,'Y',n,min(.10,l/4),start=.27)
def joins(l1,l2,n,flip=False):
 f=[(l1+i,l1+(i+1)%n,l2+(i+1)%n,l2+i) for i in range(n)]
 return [tuple(reversed(t)) for t in f] if flip else f
def form(m,rows,p=.4,n=32,b=.4):
 # Continuous profiles, x coordinate, center height, width-radius, height-radius
 ps=[]
 def qp(x):return math.copysign(abs(x)**p,x)
 for x,z,w,h in rows:
  for j in range(n):
   a=2*pi*j/n;ps.append((x,w*qp(cos(a)),z+h*qp(sin(a))))
 faces=[list(reversed(range(n))),list(range(len(ps)-n,len(ps)))]
 for j in range(len(rows)-1):faces+=joins(j*n,(j+1)*n,n)
 return geom('Contour '+m,ps,faces,m,b,3,True)
fonts=Path(__file__).resolve().parent
font=B.data.fonts.load(str(fonts/'../fonts/BarlowCondensed_700Bold.ttf'))
mono=B.data.fonts.load(str(fonts/'DMMono_400Regular.ttf'))
def label(m,x,y,z,txt,h,a='CENTER',number=False,dir='side'):
 c=B.data.curves.new('Ink','FONT');c.font=mono if number else font;c.body=txt;c.align_x=a;c.align_y='CENTER';c.resolution_u=3;c.size=h*unit*1.48
 if not number:c.shear=.085
 o=link(B.data.objects.new(txt,c));o.location=scale((x,y,z));c.materials.append(mats[m]);o.rotation_euler=(pi/2,0,0) if dir=='side' else (pi/2,0,pi/2) if dir=='back' else (0,0,0)
 return o
def ticks(x,z,e,n=5,m='metal',wide=1.6):
 for i in range(n):box(m,x+i*wide,-e,z,wide*.49,.095,2.9 if i%5==0 else 1.4,.02)
def insignia(x,z,y,k=1):
 for i in range(3):
  box('accent' if i==0 else ('print' if F else 'darkprint'),x+i*5.4*k,-y,z,3.2*k,.19,9*k,.04,0,2.3*k)

material('sash',by('f14819','bc3b23','fa6336') if T else by('f96527','f96225','17baa9'),.15,.4,.61)
material('armor',by('797873','69694e','587080') if T else by('e4e0cd','928462','c0d8de'),.5 if T else .18,.36,1.2,0,.6)
material('glass2',by('213441','51351a','11535c') if E else '234251',.63,.16,.22)
material('black2','0e1316',.24,.44,.72)
material('wire',by('ea581c','c79656','379599'),.1,.52,1.1)
material('band',by('4b504f','615c42','334e5c'),.04,.72,1.73)
material('chalk','ebebdd',.08,.41,.48)
def railpath(m,ps,e,r=1.7):
 # Jacketed raised trim from the STRIDE study
 for d in (-1,1):
  points=[Vector((x,e*d,z)) for x,z in ps]
  ring=[]
  for i,p in enumerate(points):
   v=points[min(i+1,len(points)-1)]-points[max(i-1,0)]
   v.normalize();w=Vector((-v.z,0,v.x));n=Vector((0,1,0))
   for j in range(12):
    a=j*pi/6;ring.append(list(p+r*(w*cos(a)-n*sin(a))))
  fs=[]
  for i in range(len(ps)-1):fs+=joins(i*12,(i+1)*12,12)
  geom("Round return",ring,fs,m,0,2,True)
def marker(x,z,e,k,sub='04'):
 for a,rr,t,dep in [('black2',1,1,.28),('mach',.91,.82,.91),('ink',.77,.53,1.34),('glass2',.66,.5,1.58),('led',.39,.35,1.85)]:
  for d in (-1,1):tube(a,x,d*(e+dep*k*.17),z,k*rr,t*k*.23,'Y',32,.14)
 for j in range(8):
  a=pi*j/4
  tube('chalk' if j%2==0 else 'gun',x+.823*k*cos(a),-(e+.246*k),z+.823*k*sin(a),k*.054,.36,'Y',10,.06)
def icon(x,z,e,w=10,m='print'):
 # asymmetrical split kite symbol
 for f in [1,-1]:
  pan(m,[(x+u*w*.5*f,z+v*w*.5*f) for u,v in [(-1,0),(0,1),(.72,.28),(.38,.28),(0,.6),(-.62,0)]],e,.29,.035)
def stripe(m,x,z,e,w=4,h=16,k=-5,n=3):
 for j in range(n):side(m,x+j*w*1.71,z,w,h,e,.55,.14,.16,k)
def inlay(x,z,e,w,h,dy=0):
 side('ink',x,z,w,h,e,1.6,.48,1.4,dy)
 side('glass2',x,z,w-3,h-2.9,e+.88,1.35,.38,1.3,dy*.85)
 side('led',x,z-1,w*.67,h*.24,e+1.67,.46,.16,.29,dy*.25)
def letter(x,z,e,s,h,m='print'):
 label(m,x,-e,z,s,h,number=True)
def codebar(x,z,e,k=1,m='darkprint'):
 for j in range(17):
  u=random.choice([.45,.6,.96]);side(m,x+j*1.31*k,z,u*k,6*k,e,.14,.02,.11)
def crest(x,z,e,span=1):
 p=lambda u,v:(x+u*span,z+v*span)
 pan('lip',[p(-16,-3),p(-10,12),p(9,12),p(17,-3),p(11,-12),p(-11,-12)],e,5,.87,2)
 pan('armor',[p(-14,-3),p(-9,10),p(8,10),p(15,-3),p(10,-10),p(-10,-10)],e+2.4,2,.65,1.3)
 marker(x,z,e+3.38,7*span)
 for v in [-1,1]:pin(*p(10*v,-4),e+3.61,1.67*span)
def star(x,z,e):
 for q in (1,-1):
  poly('accent',[(x-7,z),(x-1,z+1),(x,z+7),(x+1,z+1),(x+7,z),(x+1,z-1),(x,z-7),(x-1,z-1)],.4,q*e,.08)

# STRIDE / glove-compatible prop shapes, decorative relief only
def pads(x,z,width,height,shear,e):
 def p(u,v):return (u+x-v*shear,v+z)
 def cl(m,profile,r,t=2,b=.7,extra=0):pan(m,[p(u*width/2,v*height/2) for u,v in profile],e+extra,t,b,r)
 pp=[(-.65,1),(.72,1),(.94,.6),(1.07,-.6),(1.05,-.88),(.71,-1),(-.82,-1),(-1.04,-.69),(-.91,.52)]
 poly('body',[p(u*width*.54,v*height*.59) for u,v in pp],e*2,0,3.3,4)
 cl('lip',pp,4,2.7,1,.03)
 cl('rubber',[(-.62,.86),(.66,.86),(.811,.64),(.90,-.82),(-.70,-.86),(-.88,-.54),(-.80,.54)],4,1.95,.7,1)
 if C:
  for j in range(5):
   u,v=p(-4,(-.59+j*.23)*height/2)
   pan('soft',[(u-9,v-1),(u+12,v+4),(u+14,v+6),(u-9,v+1)],e+1.96,.72,.32,1)
  cl('secondary',[(.84,.89),(.97,.38),(1,-.61),(.89,-.66),(.66,.63)],2,1,.2,1.72)
 else:
  for j in range(12 if not F else 8):
   u,v=p(0,(-.52+j*(.094 if A else .14))*height/2)
   if A:side('soft',u,v,width*.62,1.7,e+2.1,.93,.32,.7)
   else:
    for a in range(-3,4):
     side('soft',u+a*width*.094,v+(a%2)*1.65,width*.09,4.2,e+2.1,.82,.25,1,.78)
 pin(*p(1,-height*.373),e+2,1.9 if width<45 else 2.5)
def badge(x,z,e,pistol=False):
 label('print' if F else 'darkprint',x,-e,z,'VX-9' if pistol else 'SR-17',10.4 if pistol else 13)
 label('print' if F else 'darkprint',x,-e,z-9 if pistol else z-11,'STRIDE  /  04' if pistol else 'STRIDE    /    '+by('ALPINE','BASALT','AURORA'),1.87 if pistol else 2.4,number=True)
def crests(x0,x1,z,w):
 box('ink', (x0+x1)*.5,0,z,x1-x0,w-2,3.7,.8)
 n=round((x1-x0)/12)
 for i in range(n):
  x=x0+(i+.5)*(x1-x0)/n
  box('gun',x,0,z+2,7.5,w,4.5,.75)
  box('black',x,0,z+4.1,3.7,w*.55,1.4,.56)
def vx():
 pads(3,-75,46,86,.21,16.8)
 poly('black',[(-31,-8),(-34,-18),(-24,-72),(-7,-123),(42,-123),(32,-51),(23,-31),(32,-24),(43,-20),(43,-12)],28,0,2.4,6)
 part[0]='mag'
 poly('ink',[(-33,-121),(41,-115),(45,-130),(-30,-134)],36,0,3.1,4)
 pan('secondary',[(-31,-120),(42,-115),(44,-123),(-29,-127)],18,1.8,.5,3)
 side('accent',21,-120,19,2,19.1,.55,.2,.8)
 for j in range(6):side('lip',-21+j*4,-125+j*.24,2,4,19.06,.64,.15,1,.3)
 part[0]='base'
 # Trigger guard graphic
 poly('body',[(-98,-15),(-90,-20),(-85,-41),(-79,-49),(-17,-49),(-16,-42),(-72,-43),(-78,-39),(-80,-21)],23,0,1.6,3.5)
 part[0]='trigger'
 poly('mach',[(-56,-18),(-54,-26),(-57,-33),(-67,-40),(-59,-39),(-48,-32),(-46,-16)],9,0,1.1,2)
 box('accent',-55,-4.58,-31,3,.7,7,.2,1,2)
 part[0]='base'
 # sculpted lower, index
 poly('body',[(-165,-1),(-168,-15),(-152,-22),(-116,-22),(-104,-27),(-82,-27),(-75,-23),(-42,-21),(-28,-31),(7,-32),(18,-25),(31,-25),(48,-17),(39,-2)],34,0,1.9,3)
 pan('black',[(-154,-11),(-122,-10),(-110,-12),(-54,-12),(-48,-7),(-9,-9),(4,-17),(-11,-28),(-27,-26),(-42,-18),(-83,-18),(-97,-23),(-150,-19)],17,2.7,.65,2)
 for j in range(5):side('gun',-149+j*10,-23,6.5,4,11,6,.75)
 side('lip',-113,-14,46,5.6,18.4,1.45,.5,1.75)
 side('accent',-112,-13.8,29,1.6,19.3,.41,.14,1)
 side('mach',-17,-16,24,7,18.85,4,1.4,1.9,1)
 for j in range(7):side('black',-26+j*2.7,-16,.9,5,21,.63,.16,.38,.6)
 side('gun',-24,-33,9,9,17.8,3,1,3.6)
 for x,z,r in [(-76,-14,3.3),(7,-16,3.3),(-7,-25,2)]:pin(x,z,18.24,r)
 # dark continuous base for slide
 part[0]='action'
 form('black',[(-187,11,16,14),(-181,12,18,17),(-145,12,18,17),(19,12,18,17),(38,11,17,15)],.32)
 for x,d,r,m in [(-183,4,13,'gun'),(-186,3,10,'gold'),(-187,4,9.4,'mach'),(-189,2.6,8,'ink')]:tube(m,x,0,9,r,d)
 box('lip',-73,0,-4,214,38,2.7,.67)
 box('gun',-31,0,28,91,22,3,.94)
 if A:
  poly('body',[(-187,0),(-187,20),(-178,30),(-31,30),(-17,32),(26,32),(40,21),(40,1),(17,-2),(-39,0)],37,0,1.7,2)
  pan('coat',[(-183,5),(-180,20),(-171,26),(-32,26),(-17,4),(-25,.8),(-176,.8)],18.6,3.35,.8,1.7)
  pan('accent',[(-35,26),(-29,26),(-13,2),(-19,2)],20.1,1.12,.26)
  for j in range(5):side('black',-166+j*8,13.2,4.5,14,20.25,1.1,.42,1,3.15)
  for j in range(6):side('mach',-8+j*7.55,14.7,5.2,23,18.7,4.1,.87,1.25,5.9)
  badge(-76,16,20.58,True);None
  pin(-47,9,20.32,2.17)
 if F:
  poly('gun',[(-187,0),(-187,23),(-175,33),(36,33),(42,25),(42,-1)],39,0,2.5,2.4)
  pan('coat',[(-183,7),(-179,30),(-128,30),(-122,27),(5,27),(19,21),(11,1),(-32,1),(-44,4),(-126,4),(-141,1),(-179,1)],19.6,3.9,1,2)
  side('black',-147,16.5,49,15,21.9,1.4,.42,3)
  for j in range(5):side('body',-163+j*8,16.5,4,13,22.87,1.95,.65,1.2,1.9)
  side('black',9,15,64,27,21.45,2,.7,2.6,1.1)
  for j in range(8):side('gun',-18+j*7.4,14,5,21.3,22.85,2.8,.96,1.05,1.1)
  for j in range(2):side('accent',-46+j*7,16,4,20,21.55,.56,.14,0,4)
  badge(-87,18,21.7,True);pin(-64,11,21.6,2.4)
  for i in range(6):box('soft',-118+i*10,0,33,6,31,2.5,.78)
 if C:
  form('coat',[(-190,11,16,12),(-187,12,19,15),(-163,13,20,16),(-81,14,20.8,18),(-32,15,21,19),(5,15,21,19),(25,14,20,17),(40,12,18,14)],.52,44)
  pan('black',[(-187,2),(-177,9),(-119,12),(-108,9),(-86,9),(-46,15),(-25,23),(22,27),(30,22),(11,4),(-29,3),(-80,-1),(-171,-1)],19.4,4,1.15,4)
  pan('secondary',[(-39,10),(-16,20),(14,22),(19,21),(12,14),(-10,10)],21.46,1.51,.54,4)
  pan('accent',[(-148,6),(-85,6),(-43,12),(-82,3),(-145,3)],21.6,.74,.17,1)
  for j in range(4):side('ink',18+j*5.8,13,2.9,14,19.9,3,.52,1.4,3.2)
  label('darkprint',-85,-21.1,20,'VX-9',8)
  None
 # little sight blocks
 for x in [-164,22]:
  tube('black',x,0,30,7,3.5,'Z',8)
 for s in (-1,1):
  box('black',22,s*9,33,16,8,10,1.5,2)
  box('led',30.1,s*9,34,.8,3.7,2,.32)
 box('black',-164,0,33,14,5,11,1.1,2)
 box('led',-157,0,34,.83,2.7,4,.26)
 part[0]='base'
 ticks(-97,-15,19.65,10)
 part[0]='action'
 for i in range(6):box('black',39.8,0,3+i*3.1,3,23,1.5,.55)
part[0]='base'
if not rifle: vx()
# STRIDE / SR-17 display prop, floating exterior artwork
def sight():
 def shape(w,h):
  if A:
   return roundpath([(-w+4,-h),(w-4,-h),(w,-h+5),(w,h-10),(w-10,h),(-w+10,h),(-w,h-10),(-w,-h+5)],1.6)
  if F:return roundpath([(-w,-h),(w,-h),(w,h),(-w,h)],6,10)
  def f(x):return math.copysign(abs(x)**.69,x)
  return [(w*f(cos(j*pi/32))*(1-.13*math.sin(j*pi/32)),h*f(sin(j*pi/32))) for j in range(64)]
 center=78
 def hood(m,x0,x1,w,h,i,bevel=.45):
  qs=shape(w,h);inside=shape(w-i,h-i);n=len(qs)
  pts=[(x+((z*.21) if C else 0),y,z+center) for x,rim in [(x0,qs),(x1,qs),(x1,inside),(x0,inside)] for y,z in rim]
  return geom('Hood '+m,pts,joins(0,n,n)+joins(n,2*n,n)+joins(2*n,3*n,n)+joins(3*n,0,n),m,bevel,3,True)
 # Floating window
 w,h=by(28,31,29),by(25,26,25)
 hood('black',-74,-12,w,h,6.1,1.0)
 hood('hood',-70,-19,w+1.9,h+1.9,3.2,.72)
 hood('accent',-64,-60,w+2,h+2,.8,.23)
 hood('mach',-17,-13,w+.28,h+.28,1.3,.32)
 hood('ink',-69,-15,w-4.6,h-4.6,3.2,.36)
 hood('metal',-13,-11.6,w-3.25,h-3.25,.5,.12)
 qs=shape(w-6,h-6)
 geom('Glass',[(-34,y,z+center) for y,z in qs],[list(range(len(qs)))],'lens')
 if not C:
  for j in range(5):box('black',-53+j*6.6,0,center+h+1.9,3.6,28,1.8,.48)
 else:
  box('secondary',-40,0,center+h+1.65,31,15,1.95,.75,2)
  box('accent',-35,0,center+h+2.7,18,3,.28,.05)
 # plinth and display
 box('black',-43,0,40,96,48,11,1.8,3)
 box('gun',-46,0,45,93,52,4,1.0,1)
 poly('body',[(-82,45),(-75,60),(-69,62),(-25,59),(-13,57),(4,55),(4,45)],51,0,1.4,2)
 for j in range(3):side('ink',-67+j*9,42,4.2,6,26.06,.65,.18,.45,1)
 side('black',-41,59,45,26,w-.2,6,1.2,3)
 side('secondary' if not F else 'coat',-41,60,42,23,w+2.65,2,.67,2.8)
 for m,y,r,t in [('lip',4.5,12.6,3.9),('metal',6.15,11,2.5),('black',7,10.5,2.5),('gun',8.25,8.4,2.6),('ink',9.55,6,.65)]:
  for s in [-1,1]:tube(m,-41,s*(w+y),60,r,t,'Y',32,.36)
 for j in range(18):
  t=pi*j/9
  tube('metal' if j!=5 else 'accent',-41+10.3*cos(t),-(w+7.4),60+10.3*sin(t),.77,2.1,'Y',9,.15)
 pin(-41,60,w+10.05,4.9,'metal')
 side('accent',-41,76,24,2.4,w+1.99,.48,.14,.6)
 label('print' if not C else 'darkprint',-41,-w-2.06,83.5,'OS   /   03',3.6,number=True)
 box('black',1,0,44,10,45,18,1.4,2)
 box('ink',6.12,0,44,.98,40,14,.37)
 box('body',6.5,0,44,.65,37,12,.28)
 box('ink',6.9,0,44,.25,35,11,.1)
 label('led',7.25,4,44.3,'30',10.4,dir='back')
 for j in range(4):box('led' if j<3 else 'ink',7.2,-13+j*2.25,43,.4,1.25,5,.14)
 for n in (-1,1):box('accent',-12,n*(w-3),71,.8,3.8,1.5,.23)
def heel():
 tube('black',86,0,0,19,88)
 for x,m,r,l in [(59,'mach',24,5.5),(65,'black',22,8),(84,'body',18,31),(96,'mach',20,6),(101,'accent',20,3)]:
  tube(m,x,0,0,r,l,'X',16,.63,start=pi/16)
 if A:
  poly('body',[(99,-14),(101,17),(123,24),(207,22),(227,13),(219,-6),(118,-14)],42,0,3,2)
  poly('soft',[(103,19),(120,31),(207,29),(225,22),(225,2),(128,5),(108,10)],47,0,2.4,4)
  pan('gun',[(110,14),(124,27),(193,25),(214,20),(216,7),(136,9)],23.5,2.6,1.1,2)
  pan('black',[(114,12),(143,8),(146,1),(202,-1),(198,-9),(133,-6)],22,3,.85,2)
  side('mach',168,1,36,3,23.55,.68,.2,.6,-1)
  poly('body',[(102,-9),(124,-10),(197,-51),(218,-58),(218,-73),(187,-68),(116,-23)],29,0,1.9,3)
  pan('black',[(127,-22),(192,-58),(202,-62),(190,-64)],14.7,1.65,.53,1)
  poly('gun',[(179,-2),(223,8),(224,-74),(192,-67),(190,-37)],36,0,2.1,3)
  pan('black',[(190,-8),(219,10),(220,-68),(202,-62)],19,2.5,.8,1)
  side('accent',214,-32,4,55,20.66,1.4,.36,1)
  side('accent',123,-5,5,9,22,3,.54,.7)
  pin(205,-14,20.45,3.6)
  side('accent',113,24,21,3.1,6,4,.51)
  poly('rubber',[(219,21),(235,16),(238,-72),(219,-76)],51,0,2.8,3)
 elif F:
  poly('body',[(85,-18),(96,28),(219,28),(228,18),(228,-71),(192,-75),(106,-34)],47,0,3,4)
  poly('rubber',[(90,19),(96,36),(198,36),(219,31),(222,9),(100,10)],53,0,3,5)
  pan('gun',[(87,9),(217,10),(218,-64),(195,-67),(116,-30),(88,-26)],24,4,1.2,3)
  pan('black',[(98,3),(208,3),(209,-55),(196,-56),(123,-25),(99,-20)],26.1,2.1,.85,4)
  pan('secondary',[(107,-2),(187,-2),(189,-43),(123,-20)],27.2,2.4,.75,2)
  for i in range(4):side('lip',146+i*12,-10-i*2.7,6,9+i*5,28.55,1.9,.72,2,1)
  side('coat',201,-26,7,42,27.6,3,.72,1)
  for j in range(2):side('accent',109+j*8,21,5,17,26.8,.37,.1,0,3.6)
  for x,z in [(113,-11),(200,-9),(199,-41)]:pin(x,z,28.7,3.4)
  poly('soft',[(218,29),(236,25),(237,-80),(218,-80)],58,0,3.9,3)
  for i in range(7):side('rubber',227,14-i*13,10,6,29.2,1.9,.62,1.3)
 else:
  form('black',[(54,-2,20,18),(80,2,20,16),(113,4,23,17),(169,5,24,18),(208,4,20,16),(226,-1,17,14)],.54)
  poly('coat',[(65,11),(105,30),(161,33),(201,29),(228,18),(230,2),(194,9),(110,11),(83,7)],49,0,2.2,8)
  poly('body',[(165,3),(224,14),(228,-60),(215,-71),(189,-41),(187,-6)],41,0,3,9)
  pan('coat',[(123,8),(181,16),(219,9),(223,-57),(214,-50),(205,-14),(187,0),(143,1)],22,4.9,1.1,6)
  pan('accent',[(84,6),(141,5),(172,11),(185,11),(144,2),(107,2)],24.65,1.12,.32,2)
  pan('secondary',[(195,0),(210,-8),(212,-47),(200,-32)],24.71,1,.32,5)
  poly('rubber',[(221,17),(234,8),(232,-40),(236,-63),(227,-73),(215,-71),(221,-54)],48,0,2.4,6)
  pin(213,-9,24.86,2.85)
 for j in range(8):box('lip',by(237,236,231),0,4-j*8,by(3.6,4.6,4),36,4.4,.9,1.15)
def nose():
 tube('black',-444,0,1,11,131)
 for x,m,w,r in [(-474,'gun',61,18),(-452,'gold',5,18.2),(-448,'black',4,18),(-461,'black',6,18.5),(-503,'body',10,19),(-509,'ink',4,15),(-432,'mach',18,12),(-410,'body',22,15),(-400,'black',16,23),(-399,'accent',5,24)]:
  tube(m,x,0,1,r,w,'X',by(24,12,40),.65,start=pi/12)
 for j in range(3):
  x=-492+j*11
  side('ink',x,1,7,15,17.47,1.69,.44,1.9,by(1.5,0,2.8))
  box('ink',x,0,18.75,7,12,1.6,.42)
 form('body',[(-397,0,21,22),(-382,0,23,26),(-271,0,25,26),(-166,0,25,26)],.36)
 box('black',-282,0,-24,212,45,7,1.44,1)
 if A:
  pan('coat',[(-396,11),(-384,26),(-170,26),(-169,8),(-202,5),(-383,5)],23.6,6,1.1,2.5)
  side('lip',-282,-4,207,26,24.4,1.9,.52,3)
  side('mach',-282,-12,203,4,25.6,1.5,.57,2)
  for j in range(8):
   x=-366+j*24
   side('black',x,17.25,15,6.4,26.7,1.44,.55,1.1)
   side('gun',x+1,-5,12.2,27,26,5,1,1.2,5.8)
   side('body',x-1,-5.2,3,26,28.32,.85,.26,.7,5.6)
  side('gun',-282,-21,216,10,24.7,6.2,.95,1.3)
  side('accent',-280,-18.2,193,2.65,28,1.33,.37,1.2)
  for j in range(7):side('ink',-359+j*11,-22,6,2.3,27.86,.64,.22,.64)
  pin(-381,-19,28,3);pin(-184,-19,28,3)
 elif F:
  poly('body',[(-394,25),(-380,32),(-168,32),(-164,-29),(-376,-29),(-394,-13)],55,0,2.3,5)
  side('secondary',-288,-3,212,49,27.4,3.5,.94,2)
  side('black',-287,1,188,31,29.33,2.2,.7,4)
  for j in range(3):
   x=-350+j*63
   side('ink',x,1,54,25,30.25,1.34,.42,2)
   for i in range(3):side('gun',x,9-8*i,50,4,31,2.7,.74,1)
   side('coat',x+29,1,8.6,40,30.25,6,1.14,2,2)
   pin(x+29,-12,33.38,2.3)
  side('gun',-278,23,223,8,28.6,4.7,.82,1.2)
  for j in range(9):side('black',-372+j*21.1,23,16,4.9,31,1.3,.47,.65,.85)
  for j in range(2):side('accent',-387+j*7,2,4.2,35,33,1,.15,0,3.7)
  side('lip',-278,-23.8,207,8.4,29,7,1,2)
 else:
  form('coat',[(-397,3,24,19),(-379,5,27,23),(-312,5,28,26),(-186,4,29,26),(-162,0,26,24)],.6)
  pan('black',[(-391,-8),(-377,7),(-337,13),(-290,8),(-262,10),(-180,20),(-179,-14),(-259,-16),(-331,-9)],26.1,6.4,1.45,7)
  for j in range(3):
   x=-384+j*63;z=[1,-3,2][j]
   pan('gun',[(x,z-5),(x+15,z+4),(x+66,z+7),(x+49,z-2)],29.23,1.9,.46,3)
   pan('ink',[(x+8,z-3),(x+17,z+2),(x+53,z+4),(x+46,z)],30.18,.52,.19,2)
  pan('accent',[(-373,-11),(-336,-9),(-239,-16),(-187,-11),(-238,-19),(-336,-12)],28.6,2,.58,2)
  pan('secondary',[(-359,7),(-343,14),(-321,18),(-270,15),(-302,13),(-335,14)],26.9,2.3,.5,4)
 if not C:
  crests(-375,-155,28,30)
  box('body',-367,0,39,20,18,16,1.4,2)
  box('ink',-364,0,49,12,7,8,1,1)
  box('led',-357.65,0,49,.9,4,4,.28)
 else:
  box('secondary',-291,0,27,168,24,8,1.6,4)
  box('body',-282,0,31,119,11,3,.7,2.7)
def lower():
 for x,z,w,h,s,e in [(7,-89,43,88,.19,17),(-246,-78,36,84,.095,15)]:
  pads(x,z,w,h,s,e)
  box('ink',x+s*h*.52,0,z-h*.55,1.12*w,e*2+6,10,2,2)
  side('gun',x+s*h*.52,z-h*.55,1.1*w,4.6,e+3.35,1,.4,1)
  side('accent',x+s*h*.52+w*.27,z-h*.55,w*.36,2.2,e+4.1,.63,.2,.63)
 box('black',-249,0,-32,52,45,16,2,3)
 side('gun',-249,-33,48,9,22.57,3,.8,1)
 for x in [-266,-232]:pin(x,-32,24.26,2.45)
 poly('black',[(-78,-43),(-71,-68),(-63,-72),(-12,-72),(-12,-65),(-58,-65),(-62,-61),(-64,-39)],26,0,1.1,3)
 poly('mach',[(-49,-38),(-43,-56),(-51,-63),(-44,-63),(-36,-57),(-36,-38)],8,0,.68,2)
 side('accent',-42,-54,3,9,4.15,1.1,.31,1,-.84)
 poly('black',[(-144,-32),(-87,-46),(-95,-104),(-118,-166),(-184,-151),(-157,-101)],39,0,3,6)
 pan('soft',[(-145,-56),(-95,-59),(-103,-105),(-121,-155),(-175,-144),(-153,-99)],19.7,2.65,.88,4)
 if A or C:
  for j in range(4):
   x=-167+j*13
   pan('body' if A else 'gun',[(x,-140-j*2.4),(x+17,-101),(x+26,-64),(x+33,-64),(x+24,-104),(x+8,-141-j*2.4)],21.3,2.37,.85,3)
  if C:pan('secondary',[(-140,-63),(-102,-64),(-107,-105),(-139,-149),(-128,-102)],22.9,2.1,.8,6)
  for j in range(5):tube('ink',-112-j*2.6,-24 if C else -22.65,-75-9*j,2.4,1.12,'Y',20,.22)
 else:
  for j in range(5):side('gun',-124-j*5,-75-j*14,47,7,21.4,2,.75,1.4,.92)
  pan('secondary',[(-114,-66),(-100,-67),(-107,-103),(-127,-148),(-144,-147),(-120,-100)],22.9,1.93,.63,3)
  label('print',-111,-24.1,-82,'04',6)
 poly('rubber',[(-181,-138),(-110,-154),(-116,-172),(-188,-156)],47,0,1.7,2)
 pan('accent',[(-178,-139),(-115,-153),(-116,-158),(-180,-144)],23.63,1.2,.38,1)
 pan('gun',[(-183,-147),(-116,-162),(-117,-168),(-185,-153)],23.59,1.2,.46,1)
 poly('body',[(-174,-23),(-161,-36),(-152,-61),(-74,-64),(-65,-48),(-25,-48),(-14,-55),(27,-55),(54,-30),(39,-10)],47,0,1.8,3)
 side('black',-116,-59,91,9,22.6,7,1.7,2,-1.13)
 side('gun',-118,-58,83,4,26.6,1.8,.32,1,-.5)
 side('mach',-87,-42,16,7,24.1,3.9,.92,1.6)
 for j in range(4):side('ink',-93+3.4*j,-42,1.6,5.9,26.02,.93,.3,.7)
 pin(-143,-41,23.7,3.53)
 label('print',-117,-23.8,-43,'AX   /   04',3.5,number=True)
 ticks(-131,-48,23.88,16,'mach')
 pin(13,-41,23.75,5.4)
 side('gun',0,-45,24,6,26,4,1.05,2,1.45)
 side('accent',-9,-45,5,4,28.14,.72,.2,.5,1)
def spine():
 poly('body',[(-196,21),(-175,30),(36,30),(61,17),(66,-13),(48,-34),(-111,-34),(-137,-30),(-183,-30)],54,0,2.1,3)
 poly('black',[(-186,18),(-170,33),(41,33),(60,16),(51,10),(-185,10)],51,0,1.96,1.5)
 crests(-177,46,34,32)
 if A:
  pan('black',[(-197,16),(-175,31),(40,31),(58,19),(57,-17),(39,-31),(-138,-31),(-185,-26)],27.15,3.8,.84,3)
  pan('coat',[(-190,14),(-174,27),(18,27),(4,-25),(-123,-25),(-136,-28),(-177,-23)],29.25,2.95,1.2,2.3)
  pan('accent',[(20,27),(30,27),(15,-25),(6,-25)],29.65,2.31,.58,.8)
  side('mach',40,-3,14,26,29,4,1.1,1.35,1)
  for j in range(5):side('black',40,-12+j*4.5,11,2.77,31.24,1.4,.44,.7)
  pan('black',[(-177,-12),(-163,7),(-105,7),(-82,-6),(-110,-11),(-132,-20),(-168,-17)],30.94,1.86,.66,2)
  for j in range(7):side('gun',-159+j*7,-5,3.8,12,32.14,1.5,.65,.71,2.39)
  side('mach',-129,15,79,3,30.82,.64,.2,1)
  side('accent',-126,15,27,3.1,31.24,.46,.11,1)
  badge(-49,10,30.93)
  insignia(-91,12,30.96,.92)
  pin(-173,15,30.96,3.17);pin(4,17,30.92,2.8);pin(39,17,29.26,3.05)
  side('lip',-61,-12,99,8,31.01,1.48,.4,2)
  side('mach',-63,-11,87,2,31.77,.94,.31,1)
  side('gun',-25,-12,22,12,33,4,1.05,1.35)
  for j in range(4):side('black',-32+j*4.6,-12,2,9,35.21,.83,.23,.75,.95)
  pin(-4,-17,31,3.15)
 if F:
  pan('gun',[(-199,23),(-185,30),(33,30),(52,17),(52,-23),(36,-32),(-156,-32),(-197,-23)],27.5,5,1.27,2)
  pan('coat',[(-192,25),(-126,25),(-119,20),(-9,20),(-1,26),(37,26),(46,18),(46,-21),(26,-21),(17,-13),(-77,-13),(-100,-23),(-192,-23)],30.42,3.7,1.3,2)
  side('black',-148,1,64,30,32.44,2.1,.72,2.8)
  for j in range(6):side('gun',-171+j*9.38,1,6,24,34,2,.68,1.1,2)
  badge(-79,7,32.36)
  for j in range(2):side('accent',-33+j*10,5,6.4,23,32.5,.69,.18,.4,4.62)
  pin(-186,-17,32.5,2.8);pin(-186,19,32.6,2.8)
  pin(-107,12,32.36,2.6)
  side('lip',17,2,42,34,32.6,2.7,.8,4)
  for j in range(4):side('secondary',16,13-j*7,31,4,34.22,2,.6,1)
  side('black',-44,-18,94,10,31.56,2.82,.58,2)
  side('mach',-50,-17,75,3.8,33.26,.88,.33,1.2)
  for j in range(5):side('gun',-46+j*5,-16,4,12,34.1,2.7,.72,.95,1)
  pin(-11,-17,33,2.7)
  for j in range(3):pin(-137+j*61,-26,30.4,2.5)
 else:
  if C:
   form('coat',[(-200,2,25,22),(-182,3,29,26),(-144,3,30,28),(-55,3,31,30),(12,4,30,29),(51,2,29,23),(74,2,22,16)],.44,48)
   pan('black',[(-204,11),(-167,12),(-119,0),(-103,-5),(-68,-6),(-10,1),(38,16),(64,8),(51,-13),(-22,-18),(-46,-27),(-118,-27),(-162,-16),(-204,-13)],29.4,4.96,1.32,6)
   pan('secondary',[(-51,-10),(-17,-3),(31,11),(48,11),(34,1),(3,-9)],32.28,2.24,.69,3)
   pan('body',[(-187,4),(-159,6),(-119,-5),(-132,-13),(-185,-9)],32.39,1.75,.63,4)
   for j in range(3):side('ink',-168+j*10,-4,6,9,33.55,.83,.29,1,3)
   pan('accent',[(-167,-11),(-116,-18),(-88,-18),(-33,-10),(-78,-22),(-114,-22)],32.24,1.1,.37,1.7)
   label('darkprint',-68,-31.41,13,'SR-17',13)
   insignia(-109,13,31.46,.91)
   pin(-122,11,30.66,2.4)
   pin(36,5,33.56,2.52)
   side('gun',2,0,42,3.6,33.83,1.36,.5,1.35,4.3)
 for i in range(2):
  s=(-1,1)[i]
  box('mach',29,s*19,29,36,6,4.7,1.11,2)
  box('accent',38,s*19,31.4,8,3,1.1,.18,.47)
 box('black',42,0,32,13,31,5,1.2,1)
 label('print',42,0,34.6,'04',5,dir='top')
def sr():
 heel();nose();lower();spine();box('black',-45,0,41,90,39,8,1,1)
 before=set(S.objects);sight()
 for p in set(S.objects)-before:p.location.z+=.058
if rifle:sr()
def dropV():
 # sensor cage, layered field housings
 m=by('coat','armor','secondary')
 part[0]='action'
 pan('body',[(-189,21),(-170,28),(-124,26),(-112,13),(-118,-10),(-143,-17),(-177,-16),(-190,-2)],21.9,5.7,1,3.7)
 if A:
  pan('coat',[(-190,14),(-174,30),(-141,30),(-130,6),(-145,-8),(-184,-4)],24.6,3.8,1,2.4)
  stripe('ink',-170,14,26.7,5.4,16,3.3,3)
  railpath('sash',[(-188,12),(-188,1),(-177,-9),(-141,-9),(-135,-3),(-126,-2)],26.2,2.8)
  pin(-181,5,26.7,2.5)
  poly('armor',[(-157,29),(-148,35),(-111,35),(-101,27)],37,0,1.6,2)
  inlay(-126,32,19.6,29,6)
  poly('lip',[(-173,-10),(-155,-26),(-126,-26),(-109,-11)],38,0,2,3)
 elif F:
  poly('armor',[(-197,25),(-189,35),(-165,35),(-147,24),(-135,6),(-141,-17),(-161,-21),(-190,-13),(-197,-8)],43,0,2.7,2)
  side('coat',-163,9,62,44,24.2,5,.9,4,2)
  side('lip',-162,10,47,29,27.5,2.2,.65,2)
  for j in range(3):side('gun',-161,18-j*8,41,4,29,2,.67,1)
  stripe('sash',-188,8,28.09,4,37,1,2)
  side('gun',-139,-15,61,18,21,5,1,3)
  poly('black',[(-187,-8),(-168,-29),(-111,-29),(-95,-18),(-110,-9)],43,0,2.5,3)
  box('band',-103,0,30,34,42,12,1.6,1)
  letter(-162,28,26.9,'S   T   R   D',2.7)
 else:
  poly('secondary',[(-194,13),(-185,25),(-151,32),(-105,34),(-134,14),(-174,1),(-189,1)],44,0,2.1,5)
  pan('coat',[(-197,8),(-177,27),(-112,34),(-97,30),(-127,21),(-148,-3),(-171,-11),(-190,-4)],23.9,6.6,1.6,6)
  pan('black',[(-189,9),(-166,23),(-130,27),(-147,18),(-172,6)],27.6,2.3,.76,2.9)
  pan('accent',[(-176,12),(-161,21),(-146,21),(-160,15)],29,.73,.2,2)
  pin(-157,4,27.5,3.1)
  part[0]='base'
  poly('gun',[(-167,-8),(-155,-26),(-108,-27),(-84,-18),(-92,-8)],40,0,2,4)
  railpath('wire',[(-146,-8),(-138,-17),(-107,-17),(-94,-11)],23.7,2.35)
 crest(-120,4,26,1.03) if not C else crest(-128,5,27,1.02)
 part[0]='action'
 # cabin spine
 box('black',-12,0,32,38,34,9,1.7,1)
 box('gun',-16,0,37,19,29,2,1.0)
 for j in range(4):box('ink',-22+j*4,0,38.1,2,18,.9,.24)
 side('rubber',14,14,46,30,22.62,5.7,1.3,4,2.1)
 side('armor',20,15,40,29,25.52,3,.75,3,3)
 side('ink',21,15,33,18,27.27,2.2,.71,2.1,3)
 for j in range(4):side('gun',10+j*7.42,15,4.1,15,28.51,1.84,.48,1,by(2,0,4))
 side('sash',.9,14,6,28,27,1,.25,.6,3)
 side('ink',20,1,22,5,26.67,1.91,.45,1.3)
 stripe('chalk',15,1,27.72,2,3.2,1,3)
 part[0]='base'
 inlay(-35,-7,23,36,9,1.4)
 railpath('wire',[(-119,-6),(-104,-13),(-91,-16),(-72,-16),(-61,-10),(-53,-9)],23.95,1.67)
 side('black',-66,-13,6,11,24.7,3,.64,1.4,-.66)
 pin(-85,-15,25.94,2.57)
 part[0]='action'
 for s in [-1,1]:
  box('armor',23,s*10,35,22,10,13,1.84,2)
  box('ink',34,s*10,36,1.7,8.1,9,1,1)
  box('led',35.1,s*10,36,.77,4.3,4,.36)
 box('body',41.9,0,9,7,35,24,1.41,3)
 box('ink',45.8,0,11,2,29,16,.77)
 part[0]='base'
 # strap, stamp and anchor
 side('band',6,-81,43,by(20,26,16),19.35,4.5,.9,2,by(-1,1,-3))
 side('black',0,-81,18,13,21.84,2.2,.7,2)
 letter(0,-81,23.11,'04',9)
 stripe('accent',13,-81,21.9,1.9,12,1.3,2)
 part[0]='mag'
 side('gun',13,-122,61,13,19,5,1.3,2)
 inlay(10,-122,21.6,29,7)
 pin(-11,-122,21.78,2.64)
 side('sash',32,-120,6,13,21.8,1,.34,1)
part[0]='base'
def surveyV():
 # folded over-shell and square marker
 poly('body',[(-131,18),(-116,34),(-70,37),(14,32),(41,24),(46,0),(10,-5),(-87,-6),(-165,2)],42,0,2.66,2)
 pan('black2',[(-191,11),(-175,27),(-122,31),(-109,26),(-90,29),(21,27),(39,20),(43,-1),(15,-4),(-89,-6),(-155,-14),(-190,-2)],21.8,6.2,1.13,2.6)
 if A:
  poly('coat',[(-191,13),(-172,32),(-135,32),(-112,29),(-93,6),(-105,3),(-180,-2)],51,0,1.55,1.35)
  pan('coat',[(-190,13),(-174,30),(-100,30),(-69,2),(-147,-5),(-172,-5)],26.32,3.04,.9,1.36)
  pan('accent',[(-189,12),(-177,24),(-158,24),(-130,-3),(-172,-3)],28.01,1,.33,.52)
  stripe('black2',-152,10,28.8,3,18,-9,2)
  pan('coat',[(-48,25),(-36,33),(16,31),(40,17),(40,8),(7,8),(-1,2),(-67,2)],25.2,4.5,.94,2)
  pan('sash',[(-51,28),(-43,28),(-63,3),(-71,3)],27.85,.4,.12)
  label('darkprint',-19,-27.61,18,'VX-9',15)
  letter(-113,14,28.13,'A / 04',3.8,'darkprint')
  icon(-168,10,28.86,11,'black2')
  inlay(-81,5,27.53,28,12,-5)
 else:
  if F:
   poly('coat',[(-198,22),(-189,35),(-130,35),(-116,26),(-40,26),(-21,8),(-39,0),(-114,0),(-157,-20),(-190,-16)],51,0,2.46,2)
   pan('coat',[(-197,22),(-189,34),(-127,34),(-115,29),(-56,29),(-32,8),(-137,-6),(-179,-15),(-197,-9)],26.6,4,.8,1.6)
   pan('ink',[(-186,22),(-175,29),(-124,29),(-104,5),(-142,5),(-186,-6)],28.7,1.86,.56,.92)
   side('glass2',-146,17,50,17,29.91,1.35,.48,2,-6)
   stripe('accent',-161,17,30.76,6,12,-4,4)
   pan('accent',[(-196,17),(-179,31),(-166,31),(-179,17),(-179,-12),(-193,-9)],30.3,2,.66)
   label('darkprint',-86,-28.81,18,'VX-9',13)
   side('accent',-38,17,31,30,26.5,4,.94,1.3,-12)
   icon(-38,17,28.6,17,'black2')
   letter(-18,5,25.21,'AX04',3.72)
  else:
   poly('coat',[(-196,19),(-170,31),(-117,36),(-36,37),(-8,30),(-48,20),(-128,9),(-179,1),(-198,-5)],51,0,2.1,4)
   pan('coat',[(-193,-6),(-195,16),(-163,32),(-23,35),(24,24),(0,20),(-40,21),(-75,12),(-104,11),(-164,-6)],26.45,4.9,1,4.5)
   pan('glass2',[(-177,3),(-158,17),(-100,23),(-128,7)],29,1.2,.4,2.1)
   pan('sash',[(-168,5),(-151,14),(-126,17),(-148,10)],29.84,.7,.21,2)
   pan('accent',[(-106,4),(-84,24),(-71,25),(-89,3)],29.81,1.1,.23,1)
   star(-137,12,30.38)
   label('darkprint',-47,-29.27,28,'VX-9',11)
   pan('coat',[(-87,-3),(-35,9),(-5,20),(27,17),(32,12),(-15,10),(-49,0)],26,2.5,.57,2)
   icon(-183,10,29.23,11,'black2')
 for j in range(3):side('gun',6+j*10,10,5,16,27.9,3.7,.68,.78,4.5)
 box('accent',-8,0,32,13,47,8,1.41,2,3)
 side('black',21,-4,25,7,23.66,4,.6,2)
 stripe('accent',17,-4,25.85,1.5,4,1,3)
 box('ink',41.1,0,11,10,39,26,2.7,1)
 box('accent',45.4,0,11,4,31,20,.87,1)
 box('black2',48.05,0,10,2,23,13,1)
 label('chalk',49.21,0,10,'04',11,dir='back')
 for s in (-1,1):
  box('black2',24,10*s,36,22,10,11,1.78,2.3)
  box('accent',34.52,10*s,36,2,7,4,.6)
 side('coat',6,-77,41,67,20.1,4.67,1.63,6,-7)
 pan('black',[(-15,-52),(11,-44),(27,-102),(15,-108),(-3,-95)],22.7,1.15,.31,2)
 pan('accent',[(5,-48),(13,-49),(26,-101),(18,-98)],23.46,.81,.26,.63)
 label('chalk',3,-23.67,-72,'04',13)
 side('black',6,-120,58,14,20,5.7,1.21,2)
 side('accent',10,-121,36,10,23,2,.54,1,-3)
 codebar(0,-121,24.14,.8)
 icon(-146,-16,22.76,8,'chalk') if not F else None
if not rifle:
 if T:dropV()
 else:surveyV()

