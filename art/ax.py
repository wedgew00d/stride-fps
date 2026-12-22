# STRIDE v0.4.3 • offline art source. Run via export.py (Blender).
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
S.cycles.samples= (6 if Q<60 else 54)
S.cycles.use_adaptive_sampling=True
S.cycles.adaptive_threshold=.061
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
geoSet="01   Textile"
def link(o):S.collection.objects.link(o);o["Set"]=geoSet;o["part"]=part[0];return o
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
  mix=n('ShaderNodeMixShader');mix.inputs[0].default_value= .72;ln(trans.outputs[0],mix.inputs[1]);ln(bs.outputs[0],mix.inputs[2]);ln(mix.outputs[0],t.nodes.get('Material Output').inputs['Surface'])
 return m
# Two independent art directions for the original STRIDE game props
if T:
 palette={'coat':by('cbc5ad','9b794d','a1b6bd'),'body':by('343a40','4d4a3b','2d4150'),'hood':by('ded2b7','726641','8da6af'),'gun':by('686b68','756653','586e80'),'accent':by('ff5420','efa62d','25cfdb'),'secondary':by('6b7579','665940','638997'),'black':by('22262a','252827','1e2c3f'),'soft':by('383a3b','514335','27394b'),'led':by('64c9ff','75e6ff','70f5fc')}
else:
 palette={'coat':by('f3f2e9','dfcaa1','eef7f9'),'body':by('323a42','45483c','233447'),'hood':by('e9eae6','f3d59e','f0f7f6'),'soft':by('313536','4d4235','2a414b'),'gun':by('5a6068','665946','395161'),'accent':by('fff216','ffb71a','eaff1f'),'secondary':by('90989a','b09260','9fd5d9'),'black':by('191b20','272620','121f28'),'led':by('fff761','ffc831','8ffff0'),'lens':by('383e56','624732','27585a')}


palette.update({'coat':'b7b9b6','gun':'455569','hood':'344152','black':'212d3c','armor':'566174','accent':'1597a6','wire':'13848c','led':'83ebef','body':'2c3748','lens':'1d535e'})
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
  mod=o.modifiers.new('Radius','BEVEL');mod.width=b*unit;mod.segments=min(n,2 if b>=1.75 else 1);mod.limit_method='ANGLE';mod.angle_limit=.45;mod.harden_normals=True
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


material('polywhite','bcbcb8',.43,.4,.8,0,.61)
material('trim','46546a',.69,.42,1.07,0,.55)
material('oxide','4e5a68',.7,.4,1.1,0,.56)
material('flame','f66b33',.19,.42,.78,0,.34)
# AX-04 / ORBIT • C-T exterior study, unscaled
unit=.005
from math import exp,sqrt,atan2
from mathutils import noise
ref=620
def px(x):return x-ref
def pz(v):return 317-v
def paint(t,c,me,ro,g=.7,chip=.35):
 return material(t,c,me,ro,g,0,chip)
paint('nylon','202c40',.013,.72,1.7,0)
paint('weft','111c2b',.01,.72,1.7,0)
paint('leather','212633',.036,.61,1.86,0)
paint('tie','10171f',.18,.54,1.4)
paint('plinth','1e2a3a',.63,.49,1.36)
paint('shell','acaba8',.83,.345,1.28,.59)
paint('honed','858889',.91,.37,1.36,.45)
paint('edge','b8b7b2',.85,.31,.89,.51)
paint('seam','434d5f',.01,.56,1)
paint('teal','267f88',.18,.48,1.03)
paint('braid','17636b',.09,.55,1.27)
paint('deep','0b393f',.13,.42,1.0)
paint('palm','36475d',.1,.55,1.2)
paint('clay','984027',.19,.43,.9)
paint('accentgray','767376',.75,.33,1.1)
# Cross threads, fine grooves, and pointiness mask are separate from dielectric colour.
def ripple(tag,steps,amt,weave):
 nt=mats[tag].node_tree;new=nt.nodes.new;ln=nt.links.new
 out=nt.nodes.get('Principled BSDF')
 t=new("ShaderNodeTexCoord").outputs["Object"]
 waves=[]
 def wave(n,v):
  r=new('ShaderNodeTexWave');r.wave_type='BANDS';r.bands_direction=n
  ln(t,r.inputs['Vector']);r.inputs['Scale'].default_value=v;r.inputs['Distortion'].default_value=1.7 if weave else .31;r.inputs['Detail Scale'].default_value=9
  return r.outputs['Fac']
 def times(a,b,op='MULTIPLY'):
  m=new('ShaderNodeMath');m.operation=op;ln(a,m.inputs[0]);ln(b,m.inputs[1]);return m.outputs[0]
 f=wave('Z',steps)
 if weave:
  f=times(times(f,wave('X',steps*1.1)),times(wave('Y',steps*.86),wave('X',steps*1.38)),'ADD')
 b=new("ShaderNodeBump");b.inputs['Distance'].default_value=.00063;b.inputs['Strength'].default_value=amt
 ln(out.inputs['Normal'].links[0].from_socket,b.inputs['Normal']);ln(f,b.inputs['Height']);ln(b.outputs[0],out.inputs['Normal'])
for tag in ['nylon','weft','seam']:ripple(tag,69,.52,True)
for tag in ['honed','shell','edge']:ripple(tag,175,.2,False)
def at(P,u):
 if u<=P[0][0]:return P[0][1:]
 if u>=P[-1][0]:return P[-1][1:]
 i=next(i for i in range(len(P)-1) if P[i][0]<=u<P[i+1][0])
 a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
 dx=c[0]-b[0];t=(u-b[0])/dx
 return [(1-t*t*(3-2*t))*b[k]+t*t*(3-2*t)*c[k]+dx*t*(1-t)*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0])) for k in range(1,len(b))]
body=[(52,275,94,96),(71,275,112,109),(96,274,124,116),(146,275,125,119),(220,293,105,109),(281,302,99,101),(335,308,98,99),(411,311,104,107),(497,311,104,104),(602,312,99,99),(800,310,87,86),(900,309,78,77),(976,308,71,71),(1020,304,68,68),(1082,305,68,66),(1100,305,65,65)]
def rad(x,v):
 c,h,r=at(body,x);return r*sqrt(max(.065,1-((v-c)/h)**2))
def depth(x,v):
 c,h,r=at(body,x)
 k=min(1,abs((v-c)/h))
 return r*(1-.507*k*k-.186*k**6)
def fabric(tag,start,end,n,m,offset,wrinkle=0):
 pts=[];faces=[]
 for i in range(n+1):
  f=i/n;x=start+(end-start)*f;c,h,r=at(body,x)
  for j in range(m):
   a=2*pi*j/m
   gain=exp(-((x-264)/122)**2)*8.5+exp(-((x-940)/94)**2)*2.3+1.1
   ripple=(.61*sin(.124*x+3.58*cos(a+1)+1.76*sin(x*.045+4*a))+.41*cos(.079*x+4*sin(3*a+1)+.009*x)+.26*sin(.263*x+6*a))
   dr=offset+gain*wrinkle*ripple*(.29+.7*max(0,cos(a)*.82+sin(a)*.73))
   pts.append((px(x),-(r+dr)*cos(a),pz(c)+(h+dr)*sin(a)))
  if i:faces+=joins((i-1)*m,i*m,m,True)
 faces+= [list(range(m)),list(range(n*m,(n+1)*m))[::-1]]
 return geom('Contour / '+tag,pts,faces,tag,.0,2,True)
fabric('nylon',60,1080,128,40,0,1)
def trim(x,rows,m,n=54):
 pts=[];faces=[]
 for i,(xx,add) in enumerate(rows):
  xx+=x;c,h,r=at(body,xx)
  for j in range(n):
   a=2*pi*j/n
   pts.append((px(xx),-(r+add)*cos(a),pz(c)+(h+add)*sin(a)))
  if i:faces+=joins((i-1)*n,i*n,n,True)
 faces+= [list(range(n)),list(range((len(rows)-1)*n,len(rows)*n))[::-1]]
 return geom('Wrap '+m,pts,faces,m,.47,2,True)
trim(64,[(-6,-4),(-5,3),(4,6),(12,5),(14,2),(19,-3)],'leather')
trim(1028,[(-20,-4),(-16,2),(-10,4),(6,5),(12,5),(15,3),(36,4),(54,7),(67,5),(76,2),(80,-7)],'leather')
for x,r in [(1015,6),(1023,7),(1077,8),(1093,8)]:
 trim(x,[(-4,r-5),(-2,r),(2,r),(4,r-6)],'teal' if x==1023 else 'tie')
trim(1054,[(-25,4),(-24,9),(-19,11),(18,11),(23,9),(24,6)],'plinth')
trim(1056,[(-16,8),(-15,12),(-11,14),(7,14),(12,11),(14,7)],'shell')
def wire3(name,pts,thick,material,n=6):
 verts=[];faces=[];norm=Vector((0,-1,0))
 for i,point in enumerate(pts):
  v=(Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(i-1,0)])).normalized()
  perp=v.cross(norm).normalized()
  norm=perp.cross(v).normalized()
  for j in range(n):
   a=j*pi*2/n
   verts.append(tuple(Vector(point)+(norm*cos(a)+perp*sin(a))*thick))
  if i:faces+=joins((i-1)*n,i*n,n)
 faces+=[list(range(n))[::-1],list(range((len(pts)-1)*n,len(pts)*n))]
 return geom(name,verts,faces,material,0,2,True)
def pipe(m,P,d,r,n=80,base=depth):
 pts=[]
 for i in range(n+1):
  x=P[0][0]+(P[-1][0]-P[0][0])*i/n;z=at(P,x)[0]
  pts.append((px(x),-base(x,z)-d,pz(z)))
 wire3('Piping',pts,r,m,10)
def panelstrip(m,P,d=10,thick=5,rise=3,b=1.35,edge=True):
 n=max(6,int((P[-1][0]-P[0][0])/8));ts=[0,.075,.29,.58,.83,.965,1];r=len(ts)
 pts=[];faces=[]
 for i in range(n+1):
  x=P[0][0]+(P[-1][0]-P[0][0])*i/n
  t,f=at(P,x)
  for z in range(2):
   for j,k in enumerate(ts):
    u=f+(t-f)*k
    a=depth(x,u)+d+(min(.97,(f-t)/25)*rise*min(k/.58,(1-k)/.42) if z==0 else -thick)
    pts.append((px(x),-a,pz(u)))
  s=i*r*2
  if i:
   for j in range(r-1):
    v=s+j;w=v+r
    faces+=[(v-2*r,v,v+1,v-2*r+1),(w-2*r,w-2*r+1,w+1,w)]
   faces+=[(s-2*r,s-r,s+r,s),(s-r-1,s+r-1,s+2*r-1,s-1)]
  if i==0 or i==n:
   for j in range(r-1):
    u=s+j
    faces.append((u,u+1,u+r+1,u+r) if i==0 else (u,u+r,u+r+1,u+1))
 g=geom('Arc / '+m,pts,faces,m,b,3,True)
 if edge:g.data.materials.append(mats['edge']);g.modifiers[0].material=1
 return g
def disc(m,x,v,d,r,l,n=36,b=.62):tube(m,px(x),-(depth(x,v)+d),pz(v),r,l,'Y',n,b)
def stud(x,y,d=28,r=3):
 for k,m,t in [(1.65,'tie',-1.4),(1.24,'edge',-.54),(1,'gun',.23),(.59,'ink',.9)]:disc(m,x,y,d+t,k*r,1.6,6 if k<.8 else 24,.22)
def inset(m,x,y,d,w,h,length=4,r=2,shear=0):
 box(m,px(x),-(depth(x,y)+d),pz(y),w,length,h,min(r,length*.42),r,shear)
geoSet='02   Liner'
back=[(218,353,362),(263,307,406),(339,276,411),(433,265,410),(534,240,396),(625,231,389),(751,239,379),(842,249,369),(919,253,347),(1007,288,305)]
panelstrip('tie',back,6.4,12,2.5,2.8,False)
panelstrip('plinth',[(247,342,357),(295,300,393),(397,273,393),(547,253,374),(734,247,374),(858,255,359),(927,261,340),(996,287,299)],11,7.5,2,1.9,False)
panelstrip('black2',[(397,352,367),(458,306,380),(532,279,367),(705,258,337),(789,272,345),(855,260,352),(973,282,310)],14,3.5,1,.92,False)
for p in [[(192,368),(231,317),(343,282),(423,263),(515,232),(598,228),(716,232),(888,245),(963,252),(1014,279)],[(240,394),(386,409),(515,405),(722,387),(890,361),(967,328),(1002,310)]]:
 pipe('weft',p,2,4.5,110,rad)
 pipe('teal' if p[0][0]==192 else 'seam',p,4.8,1.9,110,rad)
for j in range(3):
 P=[(76,210+16*j),(115,234+13*j),(170,257+10*j),(248,260+12*j),(329,226+9*j),(374,228+7*j)]
 pipe('weft' if j==0 else 'nylon',P,1.5,3.6,72,rad)
geoSet='03   Braided cord'
# Woven service braid
curve=[(367,365),(486,346),(566,327),(627,316),(731,302)]
pipe('deep',curve,19,9,100)
for handed in (1,-1):
 for j in range(7):
  points=[]
  for i in range(156):
   x=369+i*2.30;z=at(curve,x)[0];u=x*.096*handed+j*(pi*2/7)
   ro=8.88+handed*.67*sin(.096*x*7*2)
   points.append((px(x),-depth(x,z)-19-ro*cos(u),pz(z)+ro*sin(u)))
  wire3('Braid',points,2.29,('teal' if handed>0 else 'deep'),5)
for x in [421,511,611,714]:
 y=at(curve,x)[0]
 for m,ww,dd in [('tie',17,25),('honed',13,27)]:
  inset(m,x,y,dd,ww,34,9,3,2.6)

geoSet='04   Shell'
# Split overlapping silver dorsal leaves
plate1=[(426,342,345),(463,304,328),(503,266,307),(553,243,284),(622,238,263),(683,244,255),(706,248,250)]
plate2=[(623,311,316),(675,271,310),(733,235,290),(788,238,271),(854,246,261),(907,251,259),(955,254,257)]
plate3=[(432,406,409),(511,371,405),(619,342,392),(708,333,366),(777,342,360),(849,359,362)]
for j,P in enumerate([plate1,plate3,plate2]):
 P=[(x,t-(f-t)*.103,f+(f-t)*.098) for x,t,f in P]
 panelstrip('ink',P,23,15,3,1.45,False)
 panelstrip('shell' if j!=1 else 'honed',P,27.8+2.7*j,6+2.7*j,5,1.6)
# Thin trim around dark gaps
for P in [[(460,309),(515,274),(545,251),(593,246),(652,246)],[(460,401),(523,375),(618,349),(690,341),(727,341)]]:
 pipe('accentgray',P,29,1.14)
for x,v,z in [(467,316,32),(501,389,30),(617,251,33),(680,284,38),(792,249,37),(899,256,33)]:stud(x,v,z,2.6)
geoSet='05   Emblem'
# main marked insert
panelstrip('honed',[(852,256,264),(895,254,305),(952,260,303),(1005,287,295)],23,14,2.2,1.52)
panelstrip('shell',[(867,262,264),(901,259,301),(949,263,300),(1001,285,292)],26,5,1.88,1.13)
stud(981,288,28.9,2.64)
part[0]='mark'
# type in the curved marking patch
obj=label('ink',px(924),-(depth(924,282)+31.6),pz(282),'04',28)
obj.scale.x=1.53;obj.scale.y=.95;obj.rotation_euler[2]=.108;obj.rotation_euler[0]=pi/2-.346
part[0]='base'
geoSet='06   Inserts'
# two shallow circular medallions
for x,y,rr in [(844,312,1),(364,361,1.43)]:
 for m,r,d,h in [('tie',36,16,14),('plinth',33.5,20,10),('ink',31,26,5),('edge',27,28,4),('tie',24,31,3.6),('honed',21.2,31.5,3),('black2',20,33,3.4),('plinth',18,34,2.9)]:
  shift=(4 if x<500 else 0)
  disc(m,x,y,d+shift,r*rr,h,40,min(1.35,h/3))
 for j in range(36 if x>500 else 22):
  a=j*math.tau/(36 if x>500 else 22)
  tube('edge' if x>500 else 'gun',px(x)+26.9*rr*cos(a),-(depth(x,y)+(30.07 if x>500 else 34)),pz(y)+26.9*rr*sin(a),1.22*rr,2,'Y',8,.32)
for j in range(2):
 inset('tie',777,305+j*11,20,43,8,5,2.23,1.7)
 inset('led',777,305+j*11,22.72,33,3.7,.83,1.52,1.3)
geoSet='07   Elbow'
panelstrip('honed',[(238,349,365),(264,326,388),(307,303,350),(342,284,315),(402,275,299),(452,276,291),(486,272,276)],26.8,16.3,6,2)
panelstrip('shell',[(263,322,360),(302,300,337),(349,283,304),(389,273,287),(425,269,275)],32,10.8,4,2)
panelstrip('honed',[(282,380,388),(304,391,409),(350,398,411),(416,376,395),(442,381,383)],24.3,19,5,2)
stud(302,313,36.6,3.3)
inset('black2',420,279,33,77,24,13,5,6)
inset('clay',420,268,38,60,16,14,4.6,-2)
inset('flame',420,264,44,54,12,6,2.61,-2.3)
for j in range(5):inset('clay',412+j*6,264,47.4,2,8,1.67,.65,-1.8)
geoSet='08   Wrist'
# wrist clasp
panelstrip('oxide',[(1019,244,247),(1047,251,276),(1063,257,323),(1077,274,315)],16,9,5,1)
panelstrip('honed',[(1022,364,366),(1042,340,370),(1061,303,350),(1078,297,329)],16,9.2,5,1.44)
stud(1046,362,21.67,4.1)
inset('honed',1068,305,14,34,59,13,5)
inset('edge',1068,305,20,26,49,3.77,3.83)
inset('tie',1068,305,22,24,47,2.23,3.1)
inset('glass2',1068,305,23.3,19,39,1.46,2.2)
inset('wire',1068,305,24.2,14,32,1.1,2)
inset('led',1068,305,24.95,10,26,1,1.62)
for j in (0,1):stud(1065,278+j*53,21,1.77)

panelstrip('plinth',[(714,312,320),(728,294,327),(756,287,321),(765,290,322)],28,15,1.5,1.2,False)
pipe('weft',[(548,384),(589,378),(649,363),(735,350),(831,357)],11,3)
