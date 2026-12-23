// STRIDE v0.8.0 | Shoulder pivot shared by the solved hands, magazine and gun.
// Positive Z points towards the wearer. No camera movement or opacity animation.
import * as T from 'three'
const euler=new T.Euler(),axis=new T.Quaternion(),delta=new T.Vector3()
export function stowTransform(out,amount,slot=0){
  const u=Math.min(1,Math.max(0,amount))
  const v=u*(.39+.61*u*u),arc=Math.sin(Math.PI*u),small=slot===1
  // First roll the receiver out of the sight line, then let the muzzle lead.
  const drop=small?.72:.79
  axis.setFromEuler(euler.set(-drop*v,(small?.085:.115)*arc+.03*u,
    -(small?.12:.19)*arc-.055*v,'YXZ'))
  const x=small?.126:.097,y=-.178,z=.065
  delta.set(x,y,z).applyQuaternion(axis)
  delta.set(x-delta.x+.067*v+.029*arc,y-delta.y-(small?.159:.158)*v+.009*arc,z-delta.z+.036*v-.017*arc)
  return out.makeRotationFromQuaternion(axis).setPosition(delta)
}
export function moveAssembly(obj,matrix){
  obj.updateMatrix()
  obj.applyMatrix4(matrix)
  obj.updateMatrixWorld(true)
}
