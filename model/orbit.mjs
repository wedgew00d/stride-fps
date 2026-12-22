// STRIDE v0.4.4 • AX-04 ORBIT, elbow space, -Z towards wrist.
import {piece} from './packed.mjs'
import ax from './ct-ax.mjs'
import {node,batch} from './shapes.mjs'
export function orbit(fore,twist,surface,s){
 const shell=node(fore,'ORBIT • 04')
 shell.rotation.z=s<0?-3.11:1.99
 shell.scale.x=-s*1.11; shell.scale.y=s*1.12
 piece(ax,'base',shell,surface,'AX-04 / woven service line, split guard & cuff')
 const ink=piece(ax,'mark',shell,surface,'04')
 const seal=batch(twist,surface,'Orbit / flex')
 seal.oval(0,0,6,33.3,36,36,'band')
 seal.finish()
}
