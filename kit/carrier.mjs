// STRIDE v0.8.0 | Local deck ↔ host. Right-handed rotation around Y, then local Z.
// All linear quantities are in metres and seconds. No graphics / DOM dependencies.
function rigid(p){
 const {x=0,y=0,z=0,yaw=0,bank=0}=p
 const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(bank),b=Math.sin(bank)
 function direction(v){
   const r=a*v.x-b*v.y
   return {x:c*r+s*v.z,y:b*v.x+a*v.y,z:c*v.z-s*r}
 }
 function world(v){const q=direction(v);return {x:x+q.x,y:y+q.y,z:z+q.z}}
 function local(v){
   const u=v.x-x,h=v.y-y,w=v.z-z,r=c*u-s*w
   return {x:r*a+b*h,y:a*h-b*r,z:s*u+c*w}
 }
 return {local,world,direction}
}
export function carrierFrame(p={},previous=null,dt=1/120){
 const {local,world,direction}=rigid(p)
 function velocity(at,relative={x:0,y:0,z:0}){
   const v=direction(relative)
   if(previous&&dt>0){
     const before=previous.world(at),now=world(at)
     for(const k of ['x','y','z'])v[k]+=(now[k]-before[k])/dt
   }
   return v
 }
 // Pass a snapshot rather than the previous frame's closures to avoid retaining a chain.
 return {world,local,direction,velocity,snapshot:{world}}
}
// BaySpace.move returns eye height. STRIDE stores the feet. Adapt horizontal contacts only.
export function bayDeck(bay,r=.305,eye=1.65){
 const floor=(x,_,z)=>bay.floorAt(x,z)
 return {floor,moveXZ(pos,dx,dz){
   const {x,z}=bay.move({x:pos.x,z:pos.z},dx,dz,r,eye)
   return {x,y:floor(x,0,z),z}
 }}
}
// One authoritative driver. Release must be idempotent, without resetting the vehicle.
export function driverLink(host,flush=()=>{}){
 let driver=null,armed=false
 function set(next){
   if(next===driver)return false
   flush();armed=false;host.setDriver(next);driver=next;return true
 }
 return {get driver(){return driver},set,release:()=>set(null),
   read(input){
     if(!driver)return null
     if(!armed)armed=Math.abs(input.right||0)<.06&&Math.abs(input.forward||0)<.06&&!input.fire
     return armed?input:{}
   }}
}
