// STRIDE v0.4.3 • tiled micro-surface generator. RG normal, B relief, A wear.
import * as T from 'three'
export function micro(weave){
 const n=512,h=new Float32Array(n*n),texel=new Uint8Array(n*n*4),fade=new Float32Array(h.length)
 let seed=weave?378:413
 const noise=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const index=(x,y)=>(x&511)+((y&511)<<9)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=index(x,y),a=x*Math.PI/4,b=y*Math.PI/4
   const k=noise()-.5
   const lay=(Math.sin(a+b)>.0?1:-1)*.23
   h[i]=weave?(Math.cos(a*1.5+lay)*.27+Math.sin(b+lay)*.22+Math.cos((a-b)*.5)*.13+k*.42):k*.44+.034*Math.sin(a*.125+b*2)+.05*Math.cos(a*.125+b*.25)
   fade[i]=noise()*.86
 }
 if(!weave){
   // Sparse scuffs and discontinuous hairlines in batches with a shared direction of travel.
   for(let j=0;j<590;j++){
     const x=noise()*n,y=noise()*n,dir=noise()*6.28,len=2+54*noise()**5
     for(let k=0;k<(j%9===0?4:1);k++){
       const a=dir+.07*noise(),dx=Math.sin(a),dy=Math.cos(a),l=len*(.45+.55*noise()),offset=4*k*noise()
       for(let t=0;t<l;t++){
         const i=index(Math.floor(x+t*dx+offset*dy),Math.floor(y+t*dy-offset*dx))
         const v=Math.sin(t*Math.PI/l)*(.29+.71*noise())
         h[i]-=v*.42
         fade[i]=Math.min(1,fade[i]+v*.83)
       }
     }
   }
 }
 const pack=f=>Math.min(255,Math.max(0,Math.round(f)))
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=index(x,y)
   texel[i*4]=pack(128+146*(h[i]-h[index(x+1,y)]))
   texel[i*4+1]=pack(128+146*(h[i]-h[index(x,y+1)]))
   texel[i*4+2]=pack(128+164*h[i])
   texel[i*4+3]=pack(255*fade[i])
 }
 const tex=new T.DataTexture(texel,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.anisotropy=1;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
