import * as T from 'three'
import {finishes} from './surfaces.mjs'
export const V=(...a)=>new T.Vector3(...a), D=Math.PI/180
export function node(parent,name,x=0,y=0,z=0){
 const g=new T.Group();g.name=name;g.position.set(x/1000,y/1000,z/1000);parent?.add(g);return g
}
const rounded=(w,h,r)=>{
 const x=w/2,y=h/2,p=new T.Shape()
 p.moveTo(-x+r,-y);p.lineTo(x-r,-y);p.quadraticCurveTo(x,-y,x,-y+r)
 p.lineTo(x,y-r);p.quadraticCurveTo(x,y,x-r,y);p.lineTo(-x+r,y)
 p.quadraticCurveTo(-x,y,-x,y-r);p.lineTo(-x,-y+r);p.quadraticCurveTo(-x,-y,-x+r,-y)
 return p
}
function extrude(poly,depth,b){
 b=Math.min(b,depth*.45)
 const shape=poly instanceof T.Shape?poly:new T.Shape(poly.map(([x,y])=>new T.Vector2(x,y)))
 return new T.ExtrudeGeometry(shape,{depth:depth-2*b,bevelEnabled:b>0,bevelSegments:1,bevelThickness:b,bevelSize:b,curveSegments:3}).translate(0,0,b-depth/2)
}
// A rigid group is packed once. Articulated parts keep separate pivots.
// Authoring units are mm. All output coordinates and rig transforms are metres.
export function batch(parent,surface,name='surface'){
 const P=[],N=[],UV=[],C=[],W=[],F=[],I=[]
 const mat=surface.mat||surface
 function add(geom,x,y,z,m,angles,ao=1,edge=0){
   const color=finishes[m]||m
   const [rgb,r,metal,id=0,cloth=0,chips=0]=color,c=new T.Color(rgb)
   if(angles)geom.applyQuaternion(angles.isQuaternion?angles:new T.Quaternion().setFromEuler(new T.Euler(...angles)))
   const pos=geom.attributes.position,n=geom.attributes.normal,idx=geom.index?.array,start=P.length/3
   const uv=geom.attributes.mapping,shade=geom.attributes.shade
   for(let i=0;i<pos.count;i++){
    const a=pos.getX(i),b=pos.getY(i),d=pos.getZ(i)
    const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i)
    P.push((x+a)/1000,(y+b)/1000,(z+d)/1000);N.push(nx,ny,nz)
    if(uv)UV.push(uv.getX(i),uv.getY(i))
    else if(Math.abs(nx)>.57)UV.push((d+z)/57,(b+y)/57)
    else if(Math.abs(ny)>.57)UV.push((a+x)/57,(d+z)/57)
    else UV.push((a+x)/57,(b+y)/57)
    C.push(c.r,c.g,c.b);F.push(r,metal,id,cloth)
    const bevel=Math.min(1,(1-Math.max(Math.abs(nx),Math.abs(ny),Math.abs(nz)))*4)
    W.push(chips*edge*bevel,ao*(shade?shade.getX(i):1))
   }
   if(idx)for(let j=0;j<idx.length;j++)I.push(start+idx[j])
   else for(let j=0;j<pos.count;j++)I.push(start+j)
   geom.dispose()
 }
 function box(x,y,z,w,h,d,m,r=0,rot=null,ao=1){
   r=Math.min(w*.4,h*.4,d*.4,r)
   if(r===0)return add(new T.BoxGeometry(w,h,d),x,y,z,m,rot,ao)
   const e=Math.min(r*.52,1.8)
   add(extrude(rounded(w-2*e,h-2*e,Math.max(.01,r-e)),d,e),x,y,z,m,rot,ao,1)
 }
 // Arbitrary bevelled side profile defined by [z, y] pairs.
 function side(x,pts,width,m,b=.7,ao=1){add(extrude(pts,width,b),x,0,0,m,[0,-Math.PI/2,0],ao,1)}
 function face(z,pts,depth,m,b=.7){add(extrude(pts,depth,b),0,0,z,m,null,1,1)}
 function oval(x,y,z,w,h,d,m,rot=null,ao=1,n=14){
  add(new T.SphereGeometry(1,n,Math.ceil(n*.66)).scale(w,h,d),x,y,z,m,rot,ao)
 }
 function rod(a,b,r,m,r2=r,n=12,ao=1){
   const v=V(...b).sub(V(...a)),c=V(...a).add(V(...b)).multiplyScalar(.5)
   add(new T.CylinderGeometry(r2,r,v.length(),n),...c.toArray(),m,new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()),ao,.22)
 }
 function seam(pts,r,m,closed=false,steps=0){
  add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p)),closed),steps||pts.length*2,r,5,closed),0,0,0,m)
 }
 // Sections [distance along -Z, radius X/Y, offset X/Y, occlusion, superellipse exponent].
 function loft(rings,m,span=24,fold=null){
  const p=[],idx=[],uv=[],ao=[]
  const rad=(a,s)=>Math.sign(a)*Math.pow(Math.abs(a),s)
  for(let i=0;i<rings.length;i++){
    const [z,w,h,x=0,y=0,light=1,s=.87]=rings[i]
    for(let j=0;j<=span;j++){
      const a=j*Math.PI*2/span
      let [f,d,k]=fold?.(a,z,i)||[1,0,1]
      p.push(x+w*rad(Math.cos(a),s)*f,y+h*rad(Math.sin(a),s)*f,-z+d)
      ao.push(light*k);uv.push(j/span*Math.ceil(rings[Math.floor(rings.length/2)][1]*.15),z/41)
      const v=i*(span+1)+j
      if(j<span&&i+1<rings.length)idx.push(v,v+span+1,v+1,v+1,v+span+1,v+span+2)
    }
  }
  const end=(rings.length-1)*(span+1)
  for(let j=1;j<span-1;j++)idx.push(0,j,j+1,end,end+j+1,end+j)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
  const normals=g.attributes.normal
  for(let i=0;i<rings.length;i++){
   const k=i*(span+1),nn=V().fromBufferAttribute(normals,k).add(V().fromBufferAttribute(normals,k+span)).normalize()
   for(let q of [k,k+span])normals.setXYZ(q,nn.x,nn.y,nn.z)
  }
  g.setAttribute('mapping',new T.Float32BufferAttribute(uv,2));g.setAttribute('shade',new T.Float32BufferAttribute(ao,1))
  add(g,0,0,0,m)
 }
 function finish(){
   if(!I.length)return
   const g=new T.BufferGeometry()
   for(const [key,a,size] of [['position',P,3],['normal',N,3],['color',C,3],['uv',UV,2],['finish',F,4],['wear',W,2]])
     g.setAttribute(key,new T.Float32BufferAttribute(a,size))
   g.setIndex(I);g.computeBoundingSphere()
   const mesh=new T.Mesh(g,mat);mesh.name=name;parent.add(mesh);return mesh
 }
 return {add,box,rod,face,side,oval,seam,loft,finish}
}
export function print(g,xyz,width,height,angle,draw){
 if(typeof document==='undefined')return
 const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*height/width)
 const ctx=c.getContext('2d');ctx.textBaseline='middle';draw(ctx,c.width,c.height)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const obj=new T.Mesh(new T.PlaneGeometry(width/1000,height/1000),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.FrontSide}))
 obj.rotation.set(...angle);obj.position.fromArray(xyz).multiplyScalar(.001);obj.name='ink';g.add(obj);return {tex,ctx,obj}
}
