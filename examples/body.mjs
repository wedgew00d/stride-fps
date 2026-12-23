// STRIDE v0.7.0 • hips, legs and torso with the optional Three.js layer.
// The first person hands and external arm rig are independent of this example.
import {createHumanFPS,createBodyMotion,deckProbe} from '../portable/Stride-v070.mjs'
import {createBodyRig} from '../portable/Stride-Arms-v070.mjs'

export function createPilot(world,scene,{origin={},floor=world.boxes?deckProbe(world):undefined,firstPerson=false}={}){
  const player=createHumanFPS(world,{name:'FLOW'},origin)
  const motion=createBodyMotion({floor})
  const suit=createBodyRig()
  scene.add(suit.root)
  let frame=motion.step(player.body,player.view)
  function render(){
    suit.pose(frame,{upper:!firstPerson,includeSeat:!firstPerson&&frame.seat>0,eye:player.camera().y-frame.y})
    return frame
  }
  render()
  return {player,suit,get frame(){return frame},
    update(input,seconds,getTrack=()=>null){
      player.update(input,seconds,s=>{
        frame=motion.step(s,player.view,getTrack())
      })
      return render()
    },
    reset(at=origin){
      player.reset(at)
      motion.reset()
      frame=motion.step(player.body,player.view)
      return render()
    },
    dispose(){suit.dispose()}
  }
}
