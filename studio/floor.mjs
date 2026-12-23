import * as T from 'three'
// Localised instrument floor. Grid phase follows world coordinates even while orbiting.
export function inspectionFloor(){
 const u={phase:{value:new T.Vector2()},sole:{value:[new T.Vector3(),new T.Vector3()]}}
 const mesh=new T.Mesh(new T.PlaneGeometry(4,4).rotateX(-Math.PI/2),new T.ShaderMaterial({
   uniforms:u,transparent:true,depthWrite:false,
   vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;uniform vec2 phase;uniform vec3 sole[2];
   void main(){
     float r=length(p);
     vec2 grid=abs(fract((p+phase)*4.-.5)-.5)/max(fwidth((p+phase)*4.),vec2(.001));
     float line=1.-min(1.,min(grid.x,grid.y));
     float ring=1.-smoothstep(.002,.009,abs(r-.85));
     vec3 col=vec3(.098,.15,.188)+line*.068+vec3(.04,.34,.32)*ring;
     for(int i=0;i<2;i++){
       vec2 d=(p-sole[i].xz)*vec2(6.,3.);
       col*=1.-.84*exp(-dot(d,d))*clamp(1.-sole[i].y,0.,1.);
     }
     gl_FragColor=vec4(col,1.-smoothstep(.78,1.86,r));
   }`}))
 mesh.matrixAutoUpdate=false
 return {root:mesh,pose(figure,o,cam,pilot){
   const p=o.body,h=pilot?0:o.plan?p.y:0
   mesh.visible=!o.plan
   mesh.matrix.copy(cam.matrixWorldInverse).multiply(new T.Matrix4().makeTranslation(p.x,h-.002,p.z));mesh.matrixWorldNeedsUpdate=true
   u.phase.value.set(p.x,p.z)
   figure.legs.forEach((l,i)=>u.sole.value[i].set(0,-.096,-.075).applyQuaternion(l.shoe.quaternion).add(l.shoe.position).setY(p.y-h+l.shoe.position.y-.096))
 }}
}
