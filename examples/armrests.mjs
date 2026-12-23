// STRIDE v0.7.0 • ready-to-use pilot sockets for a cockpit hull.
// The host updates the seat in metres; it can be attached to a moving vehicle.
// Input samples are two signed stick axes. Supply a 120 Hz contact track, not render time.
import {Vector3,Quaternion,Euler} from 'three'
import {contactPose,pilotView,pilotControls,pilotSeat} from '../portable/Stride-Arms-v070.mjs'
export function createArmrestRig(seat,layout=pilotSeat){
 const {sticks,hands,drive}=pilotControls(seat,layout)
 const clip={latch:78,end:139,hold:true}
 const head=new Vector3(),rotation=new Quaternion(),angles=new Euler(0,0,0,'YXZ')
 function sample(camera,track,u=0,v=0){
    if(!track)return null
    drive(u,v)
    const eye=pilotView({y:1.666,pitch:-.265,roll:0,fov:70.53},track,0,layout)
    seat.updateWorldMatrix(true,false)
    head.set(0,eye.y,layout.setback).applyMatrix4(seat.matrixWorld)
    seat.getWorldQuaternion(rotation)
    rotation.multiply(new Quaternion().setFromEuler(angles.set(eye.pitch,0,eye.roll)))
    if(camera.parent){
       camera.parent.worldToLocal(head)
       rotation.premultiply(camera.parent.getWorldQuaternion(new Quaternion()).invert())
    }
    camera.position.copy(head)
    camera.quaternion.copy(rotation)
    camera.fov=eye.fov
    camera.updateProjectionMatrix()
    camera.updateWorldMatrix(true,false)
    return contactPose(camera,track,hands)
 }
 return {sticks,clip,sample}
}
