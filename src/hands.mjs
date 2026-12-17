import * as T from 'three'
import {batch} from './art.mjs'
import {clamp} from '../kit/controller.mjs'

// Two articulated gloves. Finger pads meet the ledge in world space; wrists move independently.
export function climbingHands(){
  const scene=new T.Scene(),mount=new T.Group()
  const key=new T.DirectionalLight(0xffebdb,2.62)
  key.position.set(4,6,2)
  scene.add(mount,key,new T.HemisphereLight(0xd3f0ff,0x8e8e92,1.97))
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.75})
  const graphite=0x182535,pad=0x415466,dark=0x0e1724,amber=0xf9571d
  const Y=new T.Vector3(0,1,0),start=new T.Vector3(),to=new T.Vector3()
  const arms=[-1,1].map(side=>{
    const hand=new T.Group(),arm=new T.Group()
    mount.add(hand,arm)
    const h=batch(hand),b=batch(arm)
    const block=(x,y,z,w,d,l,c,r=.004,rot=null)=>h.box(x,y,z,w,d,l,c,cloth,rot,r)
    block(0,.009,-.015,.107,.044,.116,graphite,.017)
    block(0,.032,-.009,.087,.015,.069,pad,.006)
    block(0,.04,.003,.079,.005,.022,graphite,.002)
    for(let i=0;i<4;i++){
      const x=side*(i-1.5)*.025
      const len=[.043,.052,.044,.035][i]
      block(x,.029,-.052,.021,.024,.034,dark,.005)
      block(x,.04,-.054,.017,.008,.019,pad,.003)
      block(x,.003,-.068-len*.42,.023,.031,len+.013,graphite,.009,[.09,0,0])
      block(x,.016,-.072-len*.52,.018,.008,len*.77,pad,.003)
      block(x,-.003,-.077-len,.021,.023,.028,dark,.006,[-.3,0,0])
    }
    block(-side*.059,.005,-.018,.032,.038,.074,graphite,.01,[.08,side*.52,0])
    block(-side*.079,-.003,-.054,.026,.027,.042,dark,.008,[-.1,side*.1,0])
    block(0,.002,.047,.113,.059,.056,dark,.016)
    block(0,.002,.056,.116,.061,.012,amber,.006)
    h.finish(false)
    b.rod([0,0,0],[0,.76,0],.083,0x324456,cloth,.059,12)
    b.rod([0,.74,0],[0,1,0],.062,graphite,cloth,.047,12)
    b.rod([0,.64,0],[0,.68,0],.067,amber,cloth,.066,12)
    b.rod([0,.70,0],[0,.76,0],.067,dark,cloth,.061,12)
    b.finish(false)
    return {side,hand,arm}
  })
  return (renderer,camera,s,t)=>{
    const p=s.climb
    if(!p)return
    const f=p.fraction,dx=Math.sign(p.tx-p.ax),dz=Math.sign(p.tz-p.az)
    mount.position.set(p.ax+dx*(t.radius+.018),0,p.az+dz*(t.radius+.018))
    mount.rotation.y=Math.atan2(-dx,-dz)
    const reach=p.ladder?.78:.63
    for(const {hand,arm,side} of arms){
      const offset=side<0?0:.058
      const grab=clamp((f-.045-offset)/.18),release=clamp((f-reach+.13-offset)/.19)
      const a=grab*(1-release),phase=2*Math.PI*f*3.5+side*Math.PI/2
      const rail=p.ladder?clamp((p.ty-s.y-1.1)/.8):0
      const above=p.ty+.016
      const targetY=above+(s.y+1.47+.18*Math.sin(phase)-above)*rail
      const yd=targetY-(1-a)*.78
      hand.position.set(side*(.163+.039*(1-a)+rail*.012),yd,.028+(1-a)*.25+rail*(.15+.05*Math.cos(phase)))
      hand.rotation.set(rail*1.27+(1-a)*.41,side*.16,side*.08)
      start.set(side*.35,camera.position.y-.46,.345)
      to.copy(hand.position).add(new T.Vector3(0,-.015,.04)).sub(start)
      arm.scale.y=to.length()
      arm.quaternion.setFromUnitVectors(Y,to.normalize())
      // Rod starts at the elbow and extends along local +Y.
      arm.position.copy(start)
      arm.visible=hand.visible=a>.02
    }
    renderer.render(scene,camera)
  }
}
