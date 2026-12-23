// STRIDE v0.8.0 • host example for Mecha Action Lab v0.3.3.
// Pass a live session, no package import or global session. Neither game owns the other's clock.
import {createBoarding,bayDeck,carrierFrame} from '../portable/Stride-v080.mjs'
export function pilotPort({session,bay,flush,emit,layout={},map=({right,forward})=>({x:right,z:forward})}){
  const board=createBoarding({...layout,host:session,flush,emit,driver:(pilot,tick)=>map(board.stick,pilot,tick)})
  let prev
  const ground=bayDeck(bay)
  return {board,ground,
    command(s,input,docked){
      if(input.interact)board.use(s,docked)
      return board.route({...input,interact:false})
    },
    // Run after human physics, once per fixed tick, before sampling both cameras.
    afterWalk(s,docked,pose){
      board.step(s,docked)
      if(board.driver)session.step() // no explicit input: the session invokes its driver
      const basis=carrierFrame(pose(),prev)
      prev=basis.snapshot
      return basis
    },
    detach(){board.reset();prev=undefined}
  }
}
