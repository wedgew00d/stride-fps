// Static AABBs, vertically aligned cylindrical player. floor and ceiling tests are swept.
// Call add() in world units with a box CENTRE, full extents and an optional surface tag.
const EPS=1e-6, cell=5
const dist=(v,min,max)=>v<min?v-min:v>max?v-max:0
const top=(b,x,z)=>b.heightAt?b.heightAt(x,z):b.hi
function overlap(b,x,z,r){
  const dx=dist(x,b.l,b.r),dz=dist(z,b.n,b.f)
  return dx*dx+dz*dz<r*r-EPS
}
export function boxWorld(maxRadius=.6){
  const cells=new Map(),boxes=[],empty=[]
  const key=(i,j)=>i*1048576+j
  function add(x,y,z,w,h,d,material='stone'){
    const b={l:x-w/2,r:x+w/2,n:z-d/2,f:z+d/2,lo:y-h/2,hi:y+h/2,material}
    boxes.push(b)
    for(let i=Math.floor((b.l-maxRadius)/cell);i<=Math.floor((b.r+maxRadius)/cell);i++)
    for(let j=Math.floor((b.n-maxRadius)/cell);j<=Math.floor((b.f+maxRadius)/cell);j++){
      const id=key(i,j)
      if(!cells.has(id))cells.set(id,[])
      cells.get(id).push(b)
    }
    return b
  }
  function near(x,z){return cells.get(key(Math.floor(x/cell),Math.floor(z/cell)))||empty}
  function clear(x,y,z,r,h){
    for(const b of near(x,z)){
      if(top(b,x,z)>y+EPS&&b.lo<y+h-EPS&&overlap(b,x,z,r))return false
    }
    return true
  }
  function move(s,t,dt){
    const r=t.radius,y=s.y,h=s.height
    if(r>maxRadius)throw new RangeError('Increase boxWorld(maxRadius) to cover the body radius')
    let x=s.x+s.vx*dt,z=s.z+s.vz*dt
    const maxStep=y+(s.grounded?t.stepUp:0)+EPS
    // Resolve along the contact normal only. A tangent keeps its velocity, including at corners.
    for(let pass=0;pass<4;pass++){
      let changed=false
      for(const b of near(x,z)){
        if(top(b,x,z)<=y+EPS||b.lo>=y+h-EPS)continue
        let dx=dist(x,b.l,b.r),dz=dist(z,b.n,b.f)
        const len2=dx*dx+dz*dz
        if(len2>=r*r-EPS)continue
        let support=top(b,x,z)
        if(b.heightAt&&support<=maxStep){
          // At the seam use the highest reachable support under the capsule, then
          // check the entire remaining headroom. A second tread can overlap the ramp.
          for(const o of near(x,z)){
            const level=top(o,x,z)
            if(level>support&&level<=maxStep&&overlap(o,x,z,r))support=level
          }
        }
        if(support<=maxStep&&clear(x,support,z,r,h))continue
        const len=Math.sqrt(len2)
        if(len<EPS){x=s.x;z=s.z;s.vx=s.vz=0;break}
        dx/=len
        dz/=len
        x+=(r-len+EPS)*dx
        z+=(r-len+EPS)*dz
        const into=Math.min(0,s.vx*dx+s.vz*dz)
        s.vx-=dx*into
        s.vz-=dz*into
        changed=true
      }
      if(!changed)break
    }
    let ground=-Infinity,ceil=Infinity,mat='none'
    for(const b of near(x,z)){
      if(!overlap(b,x,z,r))continue
      if(top(b,x,z)<=maxStep&&top(b,x,z)>ground){ground=top(b,x,z);mat=b.material}
      if(b.lo>=y+h-EPS)ceil=Math.min(ceil,b.lo-h)
    }
    s.ceiling=ceil+h
    s.x=x
    s.z=z
    const vy=s.vy-t.gravity*dt
    let foot=y+(s.vy+vy)*dt*.5
    s.vy=vy
    if(foot>ceil){foot=ceil;s.vy=0}
    if(s.vy<=0&&foot<=ground+(s.grounded?t.stepDown:0)+EPS){
      s.y=ground
      s.vy=0
      s.grounded=true
      s.material=mat
    }else{
      s.y=foot
      s.grounded=false
      s.material="air"
    }
  }
  
  return {add,boxes,clear,move}
}
// The kit does not assume an infinite invisible floor. Use this helper only for metrics/tests.
export function flatWorld(){
  const w=boxWorld()
  w.add(0,-.5,0,128,1,128)
  return w
}
