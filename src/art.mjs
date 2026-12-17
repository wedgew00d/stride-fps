import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export function randomSeed(seed){
  return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
}
export function paint(w,h,fn,tile=false){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  fn(c.getContext('2d'),w,h)
  const m=new T.CanvasTexture(c)
  m.colorSpace=T.SRGBColorSpace
  m.anisotropy=4
  if(tile)m.wrapS=m.wrapT=T.RepeatWrapping
  return m
}
export function label(str,fg='#f4f8f6',bg='',aspect=4,size=.77,italic=false){
  const w=Math.round(160*aspect)
  return paint(w,160,(g,w,h)=>{
    if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}
    g.fillStyle=fg
    g.textAlign='center'
    g.textBaseline='middle'
    g.font=(italic?'italic ':'')+'bold '+Math.round(h*size)+'px Barlow, sans-serif'
    g.fillText(str,w/2,h*.49,w*.965)
  })
}
export function noiseMap(){
  const rand=randomSeed(855)
  return paint(512,512,(g,w,h)=>{
    const p=g.createImageData(w,h)
    for(let i=0;i<p.data.length;i+=4){
      const x=rand()*255
      p.data[i]=p.data[i+1]=p.data[i+2]=x;p.data[i+3]=255
    }
    g.putImageData(p,0,0)
  },true)
}
export function surface(panel=false){
  const rand=randomSeed(panel?772:933)
  return paint(768,768,(g,w,h)=>{
    g.fillStyle=panel?'#ededed':'#e9e9e9';g.fillRect(0,0,w,h)
    for(let i=0;i<6000;i++){
      const d=rand()**4*44+.4,x=rand()*w,y=rand()*h
      g.fillStyle=rand()>.5?'#ffffff09':'#20202805'
      g.fillRect(x,y,d,d*(rand()+.03))
    }
    const image=g.getImageData(0,0,w,h)
    for(let i=0;i<image.data.length;i+=4){
      const r=rand()*23-11
      for(let c=0;c<3;c++)image.data[i+c]+=r
    }
    g.putImageData(image,0,0)
    for(let i=0;i<3400;i++){
      const x=rand()*w,y=rand()*h,n=rand()**6*74
      g.strokeStyle=i%3?'#101b2b10':'#ffffff38'
      g.lineWidth=rand()*1.7;g.beginPath();g.moveTo(x,y)
      g.lineTo(x+n*(rand()-.5)*.5,y+n);g.stroke()
    }
    if(panel){
      for(let i=0;i<2;i++){
        g.fillStyle='#374047';g.fillRect(0,0,w,3)
        g.fillStyle='#ffffff';g.fillRect(0,3,w,2)
        g.fillStyle='#7d8589';g.fillRect(0,h-1,w,1)
        for(let j=0;j<2;j++){
          g.fillStyle='#5c6266'
          g.fillRect(w*.5-17,j*h/2,34,5)
          for(const x of [22,w-22]){
            g.fillStyle='#6a6f74';g.beginPath()
            g.arc(x,22+j*(h-44),3.3,0,7);g.fill()
          }
        }
        g.translate(w,0);g.rotate(Math.PI/2)
      }
      for(let i=0;i<8;i++){g.fillStyle='#a1a6a6';g.fillRect(60+i*9,19,5,12)}
    }
  },true)
}
export function batch(root){
  // Bake transforms into solid batches, one draw per surface family.
  const buckets=new Map()
  function add(geo,x,y,z,color,mat,rot,uvScale=0){
    if(geo.index){const old=geo;geo=geo.toNonIndexed();old.dispose()}
    if(uvScale){
      const a=geo.attributes
      for(let i=0;i<a.position.count;i++){
        const u=Math.abs(a.normal.getX(i))>.5?a.position.getZ(i):a.position.getX(i)
        const v=Math.abs(a.normal.getY(i))>.5?a.position.getZ(i):a.position.getY(i)
        a.uv.setXY(i,u/uvScale+.5,v/uvScale+.5)
      }
    }
    if(rot)geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
    geo.translate(x,y,z)
    const c=new T.Color(color),arr=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<arr.length;i+=3){arr[i]=c.r;arr[i+1]=c.g;arr[i+2]=c.b}
    geo.setAttribute('color',new T.BufferAttribute(arr,3))
    if(!buckets.has(mat))buckets.set(mat,[])
    buckets.get(mat).push(geo)
  }
  function box(x,y,z,w,h,d,color,mat,rot,r=0,scale=0){
    add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,color,mat,rot,scale)
  }
  function rod(a,b,r,color,mat,r2=r,n=10){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),M=A.clone().lerp(B,.5)
    const axis=B.clone().sub(A)
    const geo=new T.CylinderGeometry(r2,r,axis.length(),n)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
    add(geo,...M.toArray(),color,mat)
  }
  function finish(shadow=true){
    for(const [m,geos] of buckets){
      const g=mergeGeometries(geos)
      const mesh=new T.Mesh(g,m)
      mesh.castShadow=shadow&&!m.transparent&&!m.isMeshBasicMaterial
      mesh.receiveShadow=shadow&&!m.isMeshBasicMaterial
      root.add(mesh)
      for(const geo of geos)geo.dispose()
    }
    buckets.clear()
  }
  return {box,add,rod,finish}
}
export function decal(root,map,x,y,z,w,h,rot=[0,0,0],lit=true,opacity=1){
  const opts={map,transparent:true,depthWrite:false,opacity,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}
  const m=lit?new T.MeshLambertMaterial(opts):new T.MeshBasicMaterial(opts)
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m)
  mesh.position.set(x,y,z);mesh.rotation.set(...rot)
  mesh.receiveShadow=lit
  root.add(mesh)
  return mesh
}
