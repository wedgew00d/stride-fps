// STRIDE v0.6.1 • pilot space: metres, Y up, facing -Z.
// The origin is on the floor between the armrests. No dependency on a specific machine.
import {Group} from 'three'
import {rot,ease} from './interaction.mjs'

export const pilotSeat=Object.freeze({
  side:.325, height:1.015, depth:.108, stem:.14, eye:1.594, setback:.48, lens:61
})

// Mount the art under each socket. The wrist target and the mesh inherit the same gimbal.
export function pilotControls(parent,layout=pilotSeat){
 const sticks=[-1,1].map(side=>{
   const pivot=new Group(),socket=new Group()
   pivot.position.set(side*layout.side,layout.height,layout.depth)
   socket.position.y=layout.stem
   parent.add(pivot);pivot.add(socket)
   return {side,pivot,socket}
 })
 const hands={
   left:{socket:sticks[0].socket,twist:rot(-.11,-.138,0),start:23,touch:54,open:83,clear:113},
   right:{socket:sticks[1].socket,twist:rot(-.11,.138,0),start:28,touch:60,open:87,clear:118}
 }
 function drive(u=0,v=0){
   for(const {pivot,side} of sticks){
     pivot.rotation.set(-.08-(side>0?.145:.265)*v,0,-(side>0?.263:.154)*u)
   }
 }
 drive()
 return {sticks,hands,drive}
}

// Evaluate from contact time, including when cancelling in reverse. Never edit player aim.
// 'eye' is an ephemeral sampleView() result, relative to the level station's world axes.
export function pilotView(eye,track,floor=0,layout=pilotSeat){
 const t=track.tick,end=track.clip.end,latch=track.clip.latch
 const engage=ease(3,40,t)*(1-ease(end-31,end,t))
 const look=ease(latch-29,latch,t)*(1-ease(latch+5,end-20,t))
 const lift=ease(9,47,t)*(1-ease(latch+1,end-28,t))
 const pitch=-.265-.165*lift
 eye.pitch+=((pitch*(1-look))-eye.pitch)*engage
 eye.roll*=1-engage
 eye.y+=(floor+layout.eye-eye.y)*engage
 eye.fov+=((66+(layout.lens-66)*look)-eye.fov)*engage
 return eye
}
