import * as T from 'three'
export function createFlash(scene){
 const light=new T.PointLight(0xff8b3f,0,.68,1.4)
 const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 uniforms:{power:{value:0},phase:{value:0}},
 vertexShader:'varying vec2 xy;void main(){xy=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 xy;uniform float power,phase;
 void main(){
  float d=length(xy),a=atan(xy.x,xy.y)+phase;
  float l=.15+.24*pow(abs(cos(3.*a)),15.)+.068*sin(15.*a);
  float glow=.32*exp(-8.*d)+1.25*pow(1.-smoothstep(.0,l,d),2.);
  gl_FragColor=vec4(vec3(1.,.44,.11)+vec3(.36,.48,.62)*(1.-smoothstep(.0,.08,d)),power*glow);
 }`})
 const sprite=new T.Mesh(new T.PlaneGeometry(.245,.245),mat)
 sprite.name='Muzzle / impulse';light.name='Muzzle / spill';scene.add(sprite,light)
 return {sprite,light,update(w,power,camera){
  sprite.visible=light.visible=power>.005
  if(!sprite.visible)return
  w.muzzle.getWorldPosition(sprite.position);sprite.quaternion.copy(camera.quaternion)
  light.position.copy(sprite.position);light.intensity=.62*power
  mat.uniforms.power.value=power;mat.uniforms.phase.value=(w.pistol?12:30)-w.root.userData.ammo
 }}
}
