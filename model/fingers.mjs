import {D} from './shapes.mjs'
// Hand space. -Z along the fingers, +Y toward index, +X is the back of the right hand.
// [MCP, PIP, DIP, spread] in degrees. Thumb row is opposition, MCP, IP, elevation.
export const DIGITS=['Thumb','Index','Middle','Ring','Little']
export const GRIPS={
 open:[[30,-16,-6,36],[4,7,4,9],[6,8,6,3],[7,10,6,-3],[11,13,9,-12]],
 relax:[[45,-22,-10,28],[14,25,12,6],[20,29,15,1],[26,33,16,-2],[31,38,22,-6]],
 fist:[[64,-22,-32,15],[54,101,58,1],[54,100,59,0],[55,99,60,0],[55,98,57,-1]],
 stick:[[72,-42,-33,14],[41,70,53,0],[38,69,53,0],[38,70,51,0],[41,68,49,0]],
 rifle:[[74,-46,-36,13],[10,35,48,7],[37,69,47,0],[37,69,49,0],[40,63,37,0]],
 pistol:[[73,-48,-39,11],[10,36,48,6],[37,69,48,0],[38,70,47,0],[40,63,37,0]],
 cradle:[[72,-17,-28,35],[1,12,39,1],[5,45,37,1],[9,48,46,-1],[14,47,46,-2]],
 fore:[[74,-45,-35,18],[32,72,45,1],[37,71,50,0],[37,72,49,0],[33,65,44,-1]],
 brace:[[12,-18,-13,29],[19,52,39,1],[21,55,48,0],[23,52,46,-2],[25,52,45,-4]],
 wrap:[[11.4,-16,-22,28],[8.5,31.1,36.1,-6],[14.7,46.2,35.8,-3.2],[18.9,43.2,29.3,-2.1],[17.6,45.2,32.4,-1.4]],
 vx:[[68,-25,-31,16],[8.7,40.8,47.3,5.6],[35.9,65.5,44.6,-1.9],[38.3,63,42.1,-.4],[38.2,49,29,-2.1]],
 carry:[[66,-36,-26,17],[32,66,44,2],[35,64,50,1],[37,63,49,-1],[35,59,42,-2]],
 mag:[[74,-42,-29,15],[29,66,49,0],[30,65,49,0],[29,66,48,0],[26,64,48,-1]],
 lip:[[33,-20,-7,32],[1,13,9,6],[1,13,7,0],[1,13,8,-4],[3,17,11,-9]]
}
export function fingerPose(name){return (GRIPS[name]||GRIPS.open).map(a=>a.slice())}
export function blendPose(a,b,t){
 a=typeof a==='string'?GRIPS[a]:a;b=typeof b==='string'?GRIPS[b]:b
 return a.map((p,i)=>p.map((v,j)=>v+(b[i][j]-v)*t))
}
export function curlFinger(chain,row,sign,index){
 const [a,b,c,s]=row
 chain[0].rotation.set(s*D,sign*a*D,0,'YXZ')
 chain[1].rotation.set(0,sign*b*D,0)
 chain[2].rotation.set(0,sign*c*D,0)
}
export function setFingerPose(hand,pose,offsets){
 if(typeof pose==='string')pose=fingerPose(pose)
 hand.digits.forEach((finger,i)=>{
   const angles=pose[i].map((a,j)=>a+(offsets?.[i]?.[j]||0))
   curlFinger(finger.joints,angles,hand.side,i)
   finger.angles=angles
 })
}
