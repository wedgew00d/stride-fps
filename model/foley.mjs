// STRIDE v0.5.0. Original stereo synthesis. No fetches, random device state, or DOM.
// A source is the whole acoustic event. A casing ring is allowed to outlive the shot.
export const HZ=48000
export const types=['shot','raise','lower','reload','magOut','pouch','magIn','rack','release','swap','equip','plate','steel','dust']
const tau=2*Math.PI
const frames=t=>Math.round(HZ*t)
const peaks={shot:.89,raise:.209,lower:.152,reload:.238,magOut:.379,pouch:.241,
 magIn:.552,rack:.454,release:.506,swap:.324,equip:.383,plate:.43,steel:.249,dust:.151}
const len={shot:.866,raise:.156,lower:.19,reload:.271,magOut:.267,pouch:.206,
 magIn:.238,rack:.219,release:.239,swap:.208,equip:.25,plate:.52,steel:.358,dust:.323}
export const keyOf=({type,slot=0,variant=0})=>type+'/'+slot+'/'+(type==='shot'?variant%4:0)
export function renderVoice({type,slot=0,variant=0}){
 if(!types.includes(type))throw Error(type)
 const shot=type==='shot',p=!!slot
 let seed=(721+Math.imul(variant%4*(+shot),41137)+7821*slot+19*types.indexOf(type))>>>0
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const n=frames(len[type]),left=new Float32Array(n),right=new Float32Array(n)
 const k=(p?1.19:.96)*(.985+.039*rand())
 // Noise shaped between two poles. Compensate narrow bands before mixing.
 function grain(at,attack,tail,lo,hi,gain,pan=0,texture=0){
   const a=1-Math.exp(-tau*hi/HZ),b=1-Math.exp(-tau*lo/HZ)
   const offset=frames(at),end=Math.min(n,offset+frames(attack+tail*7))
   const decay=Math.exp(-1/(HZ*tail)),rise=Math.exp(-1/(HZ*attack))
   let l=0,h=0,en=1,inn=1,ripple=.7
   const norm=gain*Math.sqrt(HZ/Math.max(80,hi-lo))*.955
   const L=norm*Math.sqrt(1-pan),R=norm*Math.sqrt(1+pan)
   for(let i=offset;i<end;i++){
     h+=a*(rand()*2-1-h);l+=b*(h-l)
     if(!(i%131))ripple=rand()*1.5+.22
     const x=(h-l)*(1-inn)*en*(1+texture*(ripple-1))
     left[i]+=x*L;right[i]+=x*R
     inn*=rise;en*=decay
   }
 }
 function mode(at,freq,decay,gain,pan=0,bend=0){
   const offset=frames(at),end=Math.min(n,offset+frames(decay*6))
   const L=gain*Math.sqrt(1-pan),R=gain*Math.sqrt(1+pan)
   let amp=1,phi=0,detune=bend*tau/HZ
   const f=freq*tau/HZ,d=Math.exp(-1/(HZ*decay)),r=Math.exp(-4.8/(HZ*decay))
   for(let i=offset;i<end;i++){
     phi+=f+detune
     const x=Math.sin(phi)*amp
     left[i]+=x*L;right[i]+=x*R
     amp*=d;detune*=r
   }
 }
 function click(at,mass,gain,pan=0,metal=1){
   const f=k/mass
   grain(at,.00012,.0022,1270*f,12200,gain*.82,pan)
   grain(at+.001,.0004,.007*mass,137*f,1700*f,gain*.69,pan)
   mode(at,297*f,.013*mass,gain*.73,pan,232*f)
   mode(at,679*f,.008*mass,gain*.31,pan,240*f)
   for(const [hz,t,g] of [[1728,.021,.145],[2437,.012,.11],[4683,.009,.087],[6744,.015,.048]])
    mode(at+.0007,hz*f,t*mass*1.47,gain*g*metal*1.33,pan)
 }
 function fabric(at,t,gain,pan=0){
   grain(at,t*.35,t*.55,94,868,gain,pan,.37)
   grain(at+.007,t*.46,t*.52,1100,6100,gain*.41,pan,.53)
   grain(at+t*.23,.004,.014,470,1560,gain*.35,pan)
 }
 function spring(at,t,gain,pan){
   grain(at,.003,t*.39,511,4890,gain,pan,.72)
   for(let j=0;j<8;j++)click(at+t*(j/8+.024*rand()),.69+.32*rand(),gain*(.11+.19*rand()),pan,.6)
 }
 function ring(at,base,gain,pan){
   grain(at,.00005,.002,1810,15100,gain*.88,pan)
   for(const [f,q,l] of [[1,.048,.74],[1.72,.053,.38],[2.47,.033,.25],[3.13,.022,.27]]){
     mode(at,base*f,q,gain*l,pan)
   }
 }
 if(shot){
   // Broad crack into the long low pressure lobe. Several short transients keep it dry.
   const r=.97+rand()*.066
   grain(0,.000055,.0032,1550,14800,p?1.21:1.08)
   grain(0,.000155,p?.014:.018,350,7600,p?.765:.595)
   grain(.001,.0005,p?.025:.034,170,p?3910:2650,.78)
   grain(.002,.0008,p?.031:.051,69,p?670:432,p?.51:.845)
   mode(.0001,(p?126:85)*r,.027,.928,0,p?256:155)
   mode(.0021,(p?74:53)*r,p?.036:.054,p?.77:1.16,0,p?110:71)
   mode(.0005,(p?332:243)*r,.012,.46,0,p?331:192)
   grain(.004,.00018,.0065,2120,12400,.67,.11)
   // Receiver rings, mechanical stops and return spring.
   click(.001,.94,.451,.13,1.1)
   click(.018+.002*rand(),p?.78:1.05,.39,.27,1.38)
   spring(.025,p?.048:.03,.166,.21)
   click(p?.075:.062,p?.88:1.12,p?.51:.43,.18,1.4)
   click(p?.085:.069,.67,.138,.08)
   // Early reflections off the walls of the alpine range and a diffuse stereo tail.
   for(const [t,pan,level] of [[.019,-.63,.202],[.031,.70,.225],[.067,-.56,.119],[.091,.39,.081],[.145,-.33,.061],[.21,.56,.047]]){
     grain(t+.003*rand(),.001,.021,148,3900,level,pan)
     grain(t+.003,.001,.034,65,710,level*.92,pan)
   }
   for(const pan of [-.82,.82]){
     grain(.028,.023,p?.103:.135,154,1850,.159,pan)
     grain(.048,.023,p?.096:.138,61,437,.129,pan)
   }
   // A diffuse second bounce. Keep it behind the next trigger.
   grain(.154,.008,.098,177,1690,.083,-.66,.24)
   grain(.178,.012,.081,225,2121,.066,.77,.24)
   grain(.321,.028,.11,136,1190,.039,.17,.39)
   const at=.39+rand()*.093,base=(p?3750:2835)*r
   ring(at,base,.032,.77);ring(at+.086,base*1.026,.017,.81);ring(at+.134,base*.93,.009,.76)
 }else if(type==='magOut'){
   click(0,.67,.44,-.17,1.53);click(.016,1.19,.53,-.24)
   spring(.021,p?.056:.081,.292,-.24)
   click(p?.079:.10,.95,.275,-.42)
   mode(.025,1038*k,.031,.122,-.19,412)
   fabric(.051,.102,.198,-.56)
 }else if(type==='magIn'){
   click(0,1.65,.91,-.12,.81)
   grain(.0001,.0003,.021,68,806,.63,-.052)
   mode(0,p?131:97,.029,.703,0,89)
   click(.011,.86,.59,-.13,1.65)
   click(.029,.71,.46,.15,1.9);mode(.031,1384*k,.041,.073,-.24);mode(.001,782*k,.038,.138,-.22)
   grain(.034,.003,.015,607,4822,.149,.19,.5)
   fabric(.022,.046,.198,-.31)
 }else if(type==='release'||type==='rack'){
   const dry=type==='release',t=dry?.044:p?.059:.069
   click(0,dry?.58:1.11,.56,.13,1.5)
   spring(.005,t-.006,.437,.18)
   click(t,1.21,dry?.92:.761,.13,1.42)
   click(t+.012,.72,.353,.07,1.48)
   mode(t,156*k,.028,.412,.13,191)
   mode(t+.005,1886*k,.043,.154,.18);mode(t,698*k,.034,.16,.07)
   fabric(t,.047,.21,-.23)
 }else if(type==='pouch'){
   fabric(0,.048,.62,-.62);spring(.018,.08,.18,-.43)
   click(.042,.58,.20,-.53,.5);click(.067,1.15,.34,-.38,.57)
 }else if(type==='raise'||type==='lower'||type==='reload'||type==='swap'||type==='equip'){
   const up=type==='raise'||type==='equip',big=type==='swap'||type==='equip'
   const pan=up?.23:-.29
   fabric(0,big?.082:.056,.56,pan)
   grain(.004,.019,big?.037:.026,46,422,.411,pan)
   click(.011,1.42,.12,pan,.26)
   click(up?(big?.135:.073):.052,big?1.29:.92,up?.454:.218,pan,.51)
   click(up?(big?.151:.086):.074,.72,up?.244:.12,-pan,1.22)
   if(type==='reload'){fabric(.056,.111,.413,-.34);click(.157,1.12,.31,-.46,.741)}
 }else if(type==='plate'||type==='steel'){
   const plate=type==='plate'
   grain(.001,.0002,.019,987,8721,.8,-.1)
   for(const f of [761,1268,2310,3465,5077])mode(.001,f*(plate?1:.74),.121-f*.000017,311/f,.09)
   click(.012,1.21,.29,.19);grain(.03,.004,.083,659,3290,.092,-.22)
 }else{
   grain(0,.00072,.041,158,3790,.52,.11,.65)
   for(let j=0;j<14;j++)grain(rand()*.155,.0004,.006,729,9304,rand()*.247,rand()-.5)
 }
 // High-pass DC, soft knee for transient density, linked peak normalization.
 let peak=0
 for(const channel of [left,right]){
   let dc=0,prior=0
   for(let i=0;i<n;i++){
     dc+=.00286*(channel[i]-dc)
     prior+=.75*((channel[i]-dc)-prior)
     const x=prior*(shot?1.06:.89)
     const y=x/Math.sqrt(1+x*x)*Math.min(1,(n-i)/588)
     channel[i]=y;peak=Math.max(peak,Math.abs(y))
   }
 }
 const gain=peaks[type]/Math.max(.001,peak)
 for(let i=0;i<n;i++){left[i]*=gain;right[i]*=gain}
 return [left,right]
}
export function ceiling(x){
 const a=Math.abs(x)
 return a<.458?x:Math.sign(x)*(.458+.163*Math.tanh((a-.458)/.163))
}
export function level(volume){return Math.min(1,Math.max(0,volume))*.679}
export function playback(cue){
 return cue.type==='shot'?1:1+((cue.variant||0)*17%9-4)*.005
}
