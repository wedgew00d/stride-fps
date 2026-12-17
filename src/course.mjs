import { boxWorld } from '../kit/world.mjs'
export const START={z:16,pitch:-.064}
export const CLOSE={x:-4.65,z:8.24,pitch:-.01}
export const WALL={x:6.75,z:13.9,pitch:.006}
export const checkpoints=[
  {z:11,w:3.5,name:'START',help:'中央の白線を通過'},
  {z:0,w:2.55,name:'SLIDE',help:'ゲートをくぐる'},
  {z:-14,w:2.55,name:'JUMP',help:'障害物を越える'},
  {z:-30,w:3.35,name:'FINISH',help:'ゴールを通過'}
]
export const plates=[
  [-4.65,1.65,6.6],[4.38,1.68,2.12],[-6.75,2.06,-6.1],
  [5.3,2.4,-12],[-4.8,1.75,-22.3],[4.6,1.74,-31.5]
]
// The course uses only these solids. All trim, floor markings and scenery are optional.
export function course(){
  const world=boxWorld()
  const solid=[]
  const block=(id,x,y,z,w,h,d,mat='steel')=>{
    const hit=world.add(x,y,z,w,h,d,mat)
    if(id==='crate'||id==='climb'||id==='roof')hit.climbable=true
    if(id==='high'){hit.climbable='ladder';hit.ladderAxis='x';hit.ladderHalfWidth=.5}
    solid.push({id,x,y,z,w,h,d})
  }
  block('deck',0,-.5,-10,36,1,64,'stone')
  for(const side of [-1,1]){
    world.add(8.7*side,4.03,-8,.76,8.06,.98,"steel")
    for(const [zc,length] of (side===1?[[-8.5,18]]:[[-1,3],[-11.5,12]])){
      world.add(12.7+3.39*side,2.74,zc,.12,1.28,length,'steel')
    }
    // A jump from the upper deck can clear the painted perimeter rail.
    world.add(side*18.15,7,-10,.30,14,64.6,'steel')
    world.add(0,7,-10+side*32.15,36.6,14,.30,'steel')
    block('fence',side*17.85,0.68,-10,.3,1.36,64)
    block('fence',0,0.68,-10+side*31.85,36,1.36,.3)
    block('post',side*2.96,1.94,0,.8,3.88,1.42)
    block('finish',side*3.75,2.45,-30,.8,4.9,1.32)
    block('marker',side*2.85,.78,-14,.58,1.56,.86)
    for(const [z,len] of [[3.7,3.6],[-6.5,5],[-19.8,5.4]]){
      block('divider',3.22*side,.36,z,.56,.72,len)
    }
  }
  block('slide',0,1.94,0,5.12,1.26,1.11)
  block('beam',0,4.45,-30,6.7,.9,1.04)
  block('jump',0,.36,-14,5.12,.72,.52)
  block('hangar',-13.86,4.4,-1.5,8.28,8.8,16,'stone')
  block('hangar',-14.3,2.83,-31.5,7.4,5.66,14,'stone')
  block('hangar',13.5,3.55,-34.25,9,7.1,8,'stone')
  block('climb',6.75,1.025,8.25,3.8,2.05,2.6)
  block('high',6.75,2.1,5.6,3.8,4.2,2.7)
  block('roof',12.7,1.05,-8.5,7,2.1,18,'steel')
  for(const s of [1,-1]){
    for(let i=0;i<10;i++){
      const h=(10-i)*.21
      block('stair',12.7,h/2,-8.5+s*(9.25+i*.5),5,h,.5)
    }
  }
  for(const [x,z,w,h,d] of [[-12,13,2.3,1.6,2.3],[14.8,11.7,2.2,1.32,2.25],[-12,-15,3.2,1.55,3.2],[-7,-19.1,2.5,1.1,2.5],[10,-26,2.4,1.52,2.4],[-6,-37,3.2,1.1,2.3]]){
    block('crate',x,h*.5,z,w,h,d)
  }
  for(const [x,y,z] of plates)block('pedestal',x,(y-.52)/2,z,.24,y-.52,.24)
  return {world,solid}
}
export function freshRun(){
  return {next:0,start:0,finish:0,time:0,invalid:false}
}
export function race(r,s,previousZ){
  if(r.finish)return
  if(r.next>0)r.time=(s.tick-r.start)/120
  const gate=checkpoints[r.next]
  if(!gate||s.z>gate.z||previousZ<=gate.z)return
  if(Math.abs(s.x)>gate.w+1e-6||r.next===1&&s.y>.12||r.next===2&&s.y<.71)return
  if(r.next===0)r.start=s.tick
  if(++r.next===checkpoints.length)r.finish=s.tick
  return gate.name
}
