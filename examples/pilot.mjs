// A host supplies THREE.Object3D sockets, not mesh bounds. The seats point -Z, Y up, metres.
// The model is in camera space. For a host passing world sockets, express them in camera space once.
import * as T from 'three'
import {createArms,createSurfaces,gripTarget,blendTarget,freeHand} from '../model/index.mjs'
export function cabinHands(viewScene){
 const surface=createSurfaces({accent:'#69cfdd'})
 const arms=createArms(viewScene,surface)
 return function update(camera,sockets,weight){
  camera.updateWorldMatrix(true,false)
  for(const k of ['left','right']){
    const seat=sockets[k],arm=arms[k]
    seat.updateWorldMatrix(true,false)
    const local=new T.Object3D()
    const basis=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,seat.matrixWorld)
    basis.decompose(local.position,local.quaternion,new T.Vector3())
    const grip=gripTarget(local,arm.side,'stick')
    const goal=blendTarget(freeHand(arm.side,'open'),grip,weight)
    arm.solve(goal)
  }
  return arms
 }
}
// Mecha Action Lab owns the machine. Call this once at the hand-off, not on every frame.
export function transferPilot(session,machineDriver,keyboard,arsenal){
 keyboard.clear()
 arsenal.clearInput()
 session.setDriver(machineDriver)
}
export const heightToMetres=h=>h*18
