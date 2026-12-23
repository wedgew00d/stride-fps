import * as T from 'three'
import {createBodyMotion,deckProbe} from '../kit/body.mjs'
import {createBodyRig} from '../model/body.mjs'
import {createBodyShadow} from '../model/body-shadow.mjs'
export function createBodyDisplay({scene,world,renderer,weapon,small}){
 const motion=createBodyMotion({floor:deckProbe(world)})
 const mat=weapon.surfaces.mat.clone()
 mat.onBeforeCompile=weapon.surfaces.mat.onBeforeCompile
 mat.envMap=weapon.scene.environment;mat.envMapIntensity=1.16
 const rig=createBodyRig({surfaces:{...weapon.surfaces,mat}})
 const shadow=createBodyShadow({world,scene,small})
 const portraitCam=new T.PerspectiveCamera(31,1,.05,18)
 let pose
 const api={rig,shadow,get frame(){return pose},
   reset(s,v){motion.reset();pose=motion.step(s,v)},
   tick(s,v,track){pose=motion.step(s,v,track)},
   draw(camera,track,opts,hasHands){
     const display=opts.body,seat=track?.id==='pilot'
     const root=rig.root
     root.visible=!!display
     shadow.root.visible=false
     if(!display)return
     scene.add(root)
     rig.pose(pose,{upper:false,includeSeat:false,eye:camera.position.y-pose.y})
     // The shoulders pivot forward on deep downward looks. Apply the presentation offset
     // to the silhouette too. The sight ray, contact camera and collision capsule stay put.
     const flex=T.MathUtils.smoothstep(-pose.pitch,.58,1.41)*(1-.8*pose.glide)*(1-pose.low*.71)*(1-pose.seat)
     root.matrix.multiply(new T.Matrix4().makeTranslation(0,0,.16*flex))
     root.updateMatrixWorld(true)
     if(opts.bodyShadow&&!seat){
       shadow.draw(renderer,rig,pose,{armed:hasHands&&opts.weapon&&!track,rifle:weapon.gun,
          arms:hasHands?weapon.arms:null,orientation:camera.matrixWorld,pistol:!!weapon.gun?.pistol})
     }
     // Show the lower spine only. The helmet and chest shell surround the first-person eye.
     // Torso and flight pack stay in the shadow and in the external rig.
   },
   hide(){rig.root.visible=false;shadow.root.visible=false},
   portrait(aspect,state,v,eye){
     const m=weapon
     const cam=portraitCam
     cam.clearViewOffset()
     cam.aspect=aspect;cam.fov=aspect<.9?38:30
     cam.position.set(1.33,-.245,-1.68);cam.lookAt(0,-.352,-.08)
     cam.setViewOffset(1000*aspect,1000,(aspect<.9?.075:.23)*1000*aspect,aspect<.9?115:0,1000*aspect,1000)
     cam.updateMatrixWorld()
     m.illuminate('studio');m.scene.environmentRotation.set(0,-.3,0)
     m.pose({aspect,kind:'armed',time:.02,state,v,eye,motion:0})
     const pivot=new T.Group()
     pivot.position.set(0,-.205,.04);m.scene.add(pivot)
     const inset=new T.Group()
     inset.position.copy(pivot.position).negate();pivot.add(inset)
     const held=[m.arms.root,m.gun.root]
     for(const o of held)inset.add(o)
     pivot.rotation.set(-.61,-.39,-.11,'YXZ')
     m.scene.add(rig.root)
     rig.root.visible=true
     rig.pose(pose,{world:false,inverse:new T.Matrix4().makeTranslation(0,-1.666,0),headTurn:-.22})
     renderer.clearDepth()
     try{renderer.render(m.scene,cam)}
     finally{
       for(const o of held)m.scene.add(o)
       pivot.removeFromParent()
       rig.root.removeFromParent();api.hide()
     }
   }
 }
 return api
}
