// STRIDE v0.7.3 • hide the chest in the first-person pass. All distances in metres.
// Call once after rig.pose({upper:false}) with the CURRENT world projection.
// This moves the whole presentation rig along the deck. Never write back to the
// motor, leg solver, grip targets or camera. Return a matching basis for shadow arms.
import * as T from 'three'
export function createLegFraming(){
 const clip=new T.Matrix4(),edge=new T.Plane(),shift=new T.Matrix4(),basis=new T.Matrix4()
 const axis=new T.Vector3(),before=new T.Vector3()
 return (rig,camera)=>{
   const {root,bib,core,legs}=rig
   bib.visible=core.head.visible=core.waist.visible=core.torso.visible=false
   clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld)
   // On the bottom edge clip.y + clip.w is zero. Transform this single plane into
   // body space, rather than using a pitch cutoff that breaks on phones or in ADS.
   const m=clip.elements
   edge.setComponents(m[1]+m[3],m[5]+m[7],m[9]+m[11],m[13]+m[15]).normalize()
   if(edge.normal.z>=-.25)return camera.matrixWorld
   let extent=-Infinity
   for(const leg of legs){
     // The trouser opening is a ring at +20 mm along the thigh. A sphere around
     // the hip alone would push the knees too low when sliding, especially in portrait.
     const dot=axis.setFromMatrixColumn(leg.thigh.matrix,1).normalize().dot(edge.normal)
     const radial=.114*Math.sqrt(Math.max(0,1-dot*dot))
     extent=Math.max(extent,edge.distanceToPoint(leg.state.hip)+.020*dot+radial)
   }
   // A C1 approach avoids a hard hitch when a seam first nears the lower edge.
   // The 18 mm margin also shields the stitches next to it from the near plane.
   const d=extent+.018,blend=.15
   if(d<=-blend)return camera.matrixWorld
   const setback=(d<blend?(d+blend)**2/(4*blend):d)/-edge.normal.z
   before.setFromMatrixPosition(root.matrixWorld)
   root.matrix.multiply(shift.makeTranslation(0,0,setback))
   root.matrixWorldNeedsUpdate=true
   root.updateMatrixWorld(true)
   axis.setFromMatrixPosition(root.matrixWorld).sub(before)
   basis.copy(camera.matrixWorld)
   const a=basis.elements
   a[12]+=axis.x;a[13]+=axis.y;a[14]+=axis.z
   return basis
 }
}
