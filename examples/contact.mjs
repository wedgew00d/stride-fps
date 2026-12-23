// STRIDE v0.7.0 • hold one world-space control. No dependence on Alpine Range.
import {createContactTrack,focusContact} from '../portable/Stride-v070.mjs'
import {contactPose} from '../portable/Stride-Arms-v070.mjs'

// socket is a THREE.Object3D at the centre of a vertical handle. +Z points out of the panel.
// Call offer() at display time and use() on a press. tick() follows the 120 Hz host clock.
// Only the host knows its walkable space, so it supplies canStand() and the visibility test.
export function connectControl(socket,canStand,visible,setDriver){
  const clip={latch:78,end:139,hold:true}
  const hands={right:{socket,touch:69,open:85}}
  let prompt=null,piloting=false
  const track=createContactTrack((ev)=>{
    if(ev==='commit'){piloting=true;setDriver('control')}
    if(ev==='release'){piloting=false;setDriver('none')}
    if(ev==='end')setDriver('human')
  })
  function select(eye){
    if(track.current||!canStand())return null
    socket.updateWorldMatrix(true,false)
    const p=socket.matrixWorld.elements
    return focusContact(eye,[{id:'stick',action:'grasp',owner:'walk',x:p[12],y:p[13],z:p[14],
      normal:{x:p[8],y:p[9],z:p[10]},range:.66}],{visible})
  }
  return {
    offer(eye){prompt=select(eye);return prompt},
    use(eye){
      if(track.current){track.release();return true}
      const ok=track.begin(prompt,select(eye),clip)
      prompt=null
      if(ok)setDriver('none')
      return ok
    },
    tick(){track.step()},
    get busy(){return !!track.current},
    get piloting(){return piloting},
    pose(camera){return track.current?contactPose(camera,track.current,hands):null},
    reset(){if(track.current)setDriver('human');track.reset();piloting=false;prompt=null}
  }
}
