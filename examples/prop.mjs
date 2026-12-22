// Optional prop. Its grip is the parent transform. It never creates an arsenal slot.
import * as T from 'three'
import {node,batch,V} from '../model/shapes.mjs'
import {gripTarget} from '../model/index.mjs'
export function createTorch(model){
 const seat=node(model.scene,'Search light / grip',137,-126,-412)
 const b=batch(seat,model.surfaces,'Search light / housing')
 b.rod([0,-71,0],[0,62,0],17,'rubber',17,24)
 for(let i=0;i<11;i++)b.rod([0,-59+i*10,0],[0,-56+i*10,0],17.5,'grip',17.5,24)
 b.rod([0,-72,0],[0,-67,0],19,'oxide',19,24)
 b.rod([0,50,0],[0,69,0],19,'gun',21,24)
 b.rod([0,68,31],[0,68,-51],22,'coal',23,32)
 b.rod([0,68,29],[0,68,33],16,'gun',14,32)
 b.rod([0,68,33],[0,68,34],9,'accent',8,24)
 for(let i=0;i<6;i++)b.rod([0,68,16-i*6],[0,68,12-i*6],23,'oxide',23,32)
 b.rod([0,68,-26],[0,68,-29],23,'accent',23,32)
 b.rod([0,68,-39],[0,68,-64],23,'gun',33,32)
 b.rod([0,68,-64],[0,68,-79],33,'seal',33,32)
 b.rod([0,68,-79],[0,68,-81],31,'titan',31,32)
 b.rod([0,68,-81],[0,68,-82],28,'light',28,32)
 b.finish()
 const lamp=new T.SpotLight(0xd4fcff,5,12,.31,.42,1.5)
 lamp.position.set(0,.068,-.085);lamp.target.position.set(0,.013,-1);seat.add(lamp,lamp.target)
 seat.visible=false
 return function syncTorch(active,clock){
  seat.visible=active
  if(!active)return
  seat.rotation.set(-.14+Math.cos(clock*1.7)*.024,.17+Math.sin(clock*1.3)*.04,-.045)
  const right=model.arms.right
  right.solve(gripTarget(seat,1,'stick',V(),new T.Quaternion().setFromEuler(new T.Euler(.21,.10,0))))
  right.hand.contact.getWorldPosition(model.surfaces.u.contacts.value[1])
  return seat
 }
}
