# STRIDE v0.4.4 • Blender 4.3, Blender --background --python art/export.py -- ax|sr|vx
import bpy,sys,math,time,zlib,base64,json
import numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path
base=Path(__file__).resolve().parent
tag=sys.argv[-1]
sys.argv=['blender','--','CT',tag.upper(),'none','40']
source=base/(tag+'.py')
exec(compile(source.read_text(),str(source),'exec'),{'__file__':str(source)})
deps=bpy.context.evaluated_depsgraph_get()
s=bpy.context.scene
allp=[];allf=[];parts={};palette={};start=0
M=Matrix(((0,.092,0,0),(0,0,.092,0),(-.0525,0,0,-.13842),(0,0,0,1))) if tag=='ax' else Matrix(((0,.1,0,0),(0,0,.1,0),(.1,0,0,0),(0,0,0,1)))
for o in s.objects:
 if o.type not in ('MESH','FONT'):continue
 obj=o.evaluated_get(deps)
 m=obj.to_mesh()
 m.calc_loop_triangles()
 if not len(m.loop_triangles):obj.to_mesh_clear();continue
 part=o.get('part','base')
 mat=m.materials[0]
 name=mat.name
 if name not in palette:palette[name]=[list(map(lambda x:round(x,6),mat.diffuse_color[:3])),round(mat.roughness,3),round(mat.metallic,3)]
 idx=list(palette.keys()).index(name)
 T=M@o.matrix_world
 xyz=[T@v.co for v in m.vertices]
 normal=T.to_3x3().inverted().transposed()
 flip=False
 if o.type=='MESH':
  import bmesh
  bm=bmesh.new();bm.from_mesh(m)
  flip=bm.calc_volume(signed=True)<-1e-12 and part!='lens'
  bm.free()
 if flip:normal=-normal
 rev=(T.determinant()<0)^flip
 normals=m.corner_normals
 vert=[(tuple(xyz[l.vertex_index]),tuple((normal@normals[l.index].vector).normalized()),idx) for l in m.loops]
 order=(0,2,1) if rev else (0,1,2)
 faces=[tuple(t.loops[i] for i in order) for t in m.loop_triangles]
 if part!='lens' and o.type!='FONT':
  allp.extend(xyz)
  allf.extend(tuple(v+start for v in t.vertices) for t in m.loop_triangles)
  start+=len(xyz)
 V,F=parts.setdefault(part,([],[]))
 off=len(V);V.extend(vert);F.extend([(a+off,b+off,c+off) for a,b,c in faces])
 obj.to_mesh_clear()
print('Bake',tag,[(p,len(v),len(f)) for p,(v,f) in parts.items()],flush=True)
bvh=BVHTree.FromPolygons(allp,allf,all_triangles=True)
N=14
rays=[Vector((math.sqrt(1-(z:=(j+.5)/N))*math.cos(j*2.39996),math.sqrt(1-z)*math.sin(j*2.39996),math.sqrt(z))) for j in range(N)]
def bake(p,n):
 n=Vector(n).normalized()
 center=Vector(p)+n*.00016
 x=n.orthogonal().normalized()
 y=n.cross(x)
 score=0
 for a,b,c in rays:
  dist=bvh.ray_cast(center,x*a+y*b+n*c,.023)[3]
  if dist!=None:score+=1/(1+dist*130)
 return 255-round(min(.82,score*1.32/N)*255)
result={}
for part,(v,f) in parts.items():
 pos,norm,idx=map(np.array,zip(*v))
 # Dedupe only across equal split normals. Retain sharp edges and UV boundaries.
 coord=np.rint(pos*60000).astype('<i2')
 nn=np.rint(norm*127).astype('i1')
 key=np.hstack([coord,nn,idx[:,None]]).astype('<i2')
 _,keep,inv=np.unique(key.view('V14').ravel(),return_index=True,return_inverse=True)
 order=np.argsort(keep)
 keep=keep[order]
 inv=np.argsort(order)[inv.ravel()]
 tris=inv[np.array(f)]
 tris=tris[(tris[:,0]!=tris[:,1])&(tris[:,1]!=tris[:,2])&(tris[:,0]!=tris[:,2])]
 # convex edge mask from normals on the one-ring, measured in local coordinates
 ps=pos[keep];ns=norm[keep]
 edge=np.zeros(len(ps))
 for a,b in [(0,1),(1,2),(2,0),(1,0),(2,1),(0,2)]:
  aa=tris[:,a];bb=tris[:,b];vec=ps[bb]-ps[aa]
  dot=np.sum(-vec*ns[aa],1)/(np.linalg.norm(vec,axis=1)+1e-8)
  np.maximum.at(edge,aa,dot)
 mask=(np.clip(edge*2.8-.08,0,1)*255).astype('u1')
 ao=np.array([bake(p,n) for p,n in zip(ps,ns)],'u1')
 indices=tris.ravel().astype('<i4' if len(ps)>65535 else '<i2')
 # Byte planes and delta prediction
 buf=b''.join(np.ascontiguousarray(a.T).tobytes() for a in [np.diff(coord[keep],axis=0,prepend=coord[keep][:1]*0),nn[keep],idx[keep].astype('u1'),mask,ao,np.diff(indices,prepend=indices[:1]*0)])
 assert len(buf)==12*len(ps)+len(indices)*indices.itemsize
 data=base64.b64encode(zlib.compress(buf,9)).decode()
 print(part,len(ps),len(indices)//3,len(data),ps.min(axis=0),ps.max(axis=0),flush=True)
 result[part]=[len(ps),len(indices),data]
file=base.parent/'model'/('ct-'+tag+'.mjs')
file.write_text('// STRIDE v0.4.4 C-T. Generated from art/'+tag+'.py by art/export.py.\nexport default '+json.dumps({'palette':palette,'parts':result},separators=(',',':'))+'\n')
