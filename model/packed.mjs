// STRIDE v0.4.3 • C-T. Delta/planar packed positions, split normals, indexed PBR palette and two baked masks.
import * as T from 'three'
import {unzlibSync} from 'three/examples/jsm/libs/fflate.module.js'
const bank=new WeakMap()
function decode(record,name){
 const [count,size,b64]=record.parts[name]
 const str=atob(b64),raw=new Uint8Array(str.length)
 for(let i=0;i<str.length;i++)raw[i]=str.charCodeAt(i)
 const bytes=unzlibSync(raw),v=new Int16Array(bytes.buffer,bytes.byteOffset,count*3),norm=new Int8Array(bytes.buffer,bytes.byteOffset+count*6,count*3)
 const I=count>65535?Uint32Array:Uint16Array
 const idx=new I(bytes.buffer,bytes.byteOffset+count*12,size)
 for(let i=1;i<size;i++)idx[i]+=idx[i-1]
 const geo=new T.BufferGeometry()
 function buffer(name,k){
   const a=new Float32Array(count*k)
   geo.setAttribute(name,new T.BufferAttribute(a,k))
   return a
 }
 const pos=buffer('position',3),n=buffer('normal',3),uv=buffer('uv',2),col=buffer('color',3),fin=buffer('finish',4),w=buffer('wear',2)
 const palette=Object.entries(record.palette).map(([key,[rgb,r,m]])=>{
   const c=new T.Color(...rgb)
   if(key==='coat')c.set(0xbdbdbb)
   if(key==='wire')c.set(0x107b82)
   const fabric=['nylon','weft','seam','band'].includes(key)
   const trim=key==='led'?2:key==='flame'||key==='sash'?1:0
   const wear= m>.45?.47:(key==='coat'||key==='polywhite')?.33:trim===1?.24:0
   return [c.toArray(),[r,m,trim,+fabric],wear]
 })
 for(let j=0;j<3;j++){
  for(let i=0,x=0;i<count;i++){
   const t=j*count+i
   x=(x+v[t])<<16>>16
   pos[i*3+j]=x/60000
   n[i*3+j]=norm[t]/127
  }
 }
 for(let i=0;i<count;i++){
   const [rgb,finish,wear]=palette[bytes[count*9+i]]
   col.set(rgb,3*i);fin.set(finish,4*i)
   const j=i*3,x=pos[j],y=pos[j+1],z=pos[j+2]
   // Oblique lay avoids per-vertex changes of planar projection across a bevel.
   uv[2*i]=(z+.47*x)/.049
   uv[2*i+1]=(y-.68*x)/.049
   w[2*i]=bytes[count*10+i]/255*wear
   w[2*i+1]=bytes[count*11+i]/255
 }
 geo.setIndex(new T.BufferAttribute(idx,1))
 geo.computeBoundingSphere()
 return geo
}
export function piece(record,name,parent,surface,label){
 const material=surface.mat||surface
 let cache=bank.get(material)
 if(!cache){cache=new Map();bank.set(material,cache)}
 const key=record.parts[name]
 if(!cache.has(key))cache.set(key,decode(record,name))
 const mesh=new T.Mesh(cache.get(key),material)
 mesh.name=label;parent.add(mesh)
 return mesh
}
