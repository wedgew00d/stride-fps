// STRIDE 0.6 • sockets are rigid world transforms. Seekable, independent of the weapon.
import * as T from 'three'
import {V} from './shapes.mjs'
import {target,rot,gripTarget,blendTarget,ease,recoveredHand} from './interaction.mjs'
import {blendPose} from './fingers.mjs'

const point=[[51,-25,-24,22],[4,5,2,1],[48,82,43,0],[54,91,49,0],[54,95,47,-4]]
// Calibrate against the distal index joint of the actual glove. Save and restore the pose.
export function fingerTip(hand,pose=point,pad=.0087){
 const previous=hand.digits.map(d=>d.joints.map(j=>j.quaternion.clone()))
 const old=hand.digits.map(d=>d.angles),base=hand.digits[0].joints[0].position.clone()
 const i=hand.digits[1]
 hand.pose(pose)
 const p=V(0,0,-i.lengths[2]*.001-pad)
 for(let k=2;k>=0;k--)p.applyQuaternion(i.joints[k].quaternion).add(i.joints[k].position)
 hand.digits.forEach((d,n)=>{d.joints.forEach((j,k)=>j.quaternion.copy(previous[n][k]));d.angles=old[n]})
 hand.digits[0].joints[0].position.copy(base)
 return p
}
// A socket describes either the centre of a grip or the contact surface of a button.
export function contactTarget(socket,camera,side,{tip=null,pose=tip?point:'stick',twist=rot(0,.12*side,0)}={}){
 socket.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false)
 const q=socket.getWorldQuaternion(new T.Quaternion()).multiply(twist)
 const p=tip?socket.getWorldPosition(V()).sub(tip.clone().applyQuaternion(q)):gripTarget(socket,side,pose,V(),twist).pos
 return target(p.applyMatrix4(camera.matrixWorldInverse),camera.getWorldQuaternion(new T.Quaternion()).invert().multiply(q),pose)
}
// Contact stays in world projection from before closing the fingers until after release.
// Entries use independent reach/close/return timings for each hand.
export function contactPose(camera,track,hands){
 const {tick:t,clip:{end}}=track
 const enter=ease(0,25,t),leave=1-ease(end-25,end,t)
 const result={stash:enter*leave,projection:ease(13,36,t)*(1-ease(end-34,end-13,t))}
 for(const [i,key] of ['left','right'].entries()){
   const s=i*2-1,item=hands[key],rest=recoveredHand(s)
   result[key]=rest
   if(!item)continue
   const {socket,start=19,touch=56,open=end-42,clear=end-11}=item
   const press=!!item.tip
   const dst=contactTarget(socket,camera,s,item)
   const reach=ease(start,touch,t)*(1-ease(open,clear,t))
   const curl=ease(start+(touch-start)*(press?.14:.58),touch,t)*(1-ease(open,open+13,t))
   const path=blendTarget(rest,dst,reach)
   const arc=4*reach*(1-reach)
   path.pos.x+=s*.048*arc;path.pos.y+=.056*arc;path.pos.z+=.058*arc
   path.pose=blendPose(blendPose('relax','open',ease(.02,.5,reach)),dst.pose,curl)
   result[key]=path
 }
 return result
}
