import * as T from 'three'
import {sky} from './sky'
import {haze,enemy,islands,crystal,dragon,group,drops} from './model'
import {effects,sounds} from './effects'
import {interfaceHUD} from './hud'
const game=document.getElementById('game'),hud=document.getElementById('hud')
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),zero=V(),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),rand=(a,b)=>a+(b-a)*Math.random()
let renderer
try{renderer=new T.WebGLRenderer({canvas:game,antialias:true,powerPreference:'high-performance'})}catch(e){
 document.body.innerHTML='<div style="margin:15vh auto;width:80%;text-align:center">需要 WebGL 2 才能启动游戏。请在 Chrome 或 Edge 开启图形加速后重新打开。</div>';throw e
}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.14,1800)
const drawSky=sky(renderer,scene),terrain=islands(scene),fx=effects(scene),audio=sounds()
haze.map.value=drawSky.texture
const rig=group(scene),dr=dragon(rig)
const WAVE=300,healNames=['纳米修复','离子护盾','火力过载','极速连射']
const s={
 mode:'ready',wave:1,clock:0,hp:1200,maxHP:1200,hurt:0,flash:0,kills:0,boost:100,
 level:[0,0,0,0,0,0],q:0,e:0,main:0,dash:0,buffs:[0,0,0,0],
 yaw:0,pitch:0,bank:0,speed:16,pos:V(),shake:0,hit:0,deflect:0,thrust:0,
 enemies:[],drops:[],shots:[],floating:[],aim:{x:.5,y:.46},keys:{},muted:false,
 notice:'',noticeTime:0,quality:2,best:0,touch:matchMedia('(pointer:coarse)').matches
}
const keys=s.keys
try{s.best=+localStorage.emberRecord||0;s.muted=localStorage.emberMuted=='1'}catch{}
let repaint=false,t=0,last=0,spawn=0,nextDrop=7,roll=0,forward=V(),right=V(),up=V(),velocity=V(),lost=0
const hangar=new T.Scene()
let preview,orbit=-2.29,elevation=.29,zoom=1,drag=null,previewTime=0
hangar.background=drawSky.texture
function inspect(dt){
 haze.flare.value=0
 if(!preview)preview=dragon(hangar)
 if(!drag)orbit+=dt*.142
 previewTime+=dt
 const distance=16.9*Math.max(1,1.33/camera.aspect)*zoom
 camera.fov=46
 camera.position.setFromSphericalCoords(distance,Math.PI*.5-elevation,orbit)
 camera.lookAt(0,.4,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 preview.animate(previewTime,0,0,.08,false)
 drawSky(camera,zero,previewTime,innerWidth,innerHeight,s.quality)
 renderer.render(hangar,camera)
}
let shooting=false,mouseActive=false,flyInput=null,aimInput=null
const h=interfaceHUD(hud,s,action)
function resize(){
 repaint=true
 let w=innerWidth,hh=innerHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,2120/w,1320/hh))
 renderer.setSize(w,hh,false);renderer.getDrawingBufferSize(haze.size.value);camera.aspect=w/hh;h.resize(w,hh)
}
addEventListener('resize',()=>{resize();if(s.mode=='ready'){while(enemies.length)remove(enemies,0,stash[enemies[0].kind]);while(loot.length)remove(loot,0,crystals[loot[0].k]);seed()}});resize()
const enemies=s.enemies,shots=s.shots,loot=s.drops,stash=[[],[],[]],crystals=[[],[],[],[]]
function addEnemy(kind,p,angle=0){
 const obj=stash[kind].pop()||enemy(kind)
 const {model,size}=obj
 scene.add(model);model.position.copy(p);model.lookAt(zero);model.rotateZ(angle)
 let hp=Math.round([142,98,320][kind]*(1+.14*(s.wave-1)))
 const e={...obj,p:model.position,kind,hp,max:hp,dead:0,phase:rand(0,6.28),age:0,angle,spin:rand(-1,1),fire:rand(2.3,5.4),range:rand(37,79),lane:rand(-.54,.54),alt:rand(-.16,.16),v:V(),impact:0,radius:size*(kind==1?2.8:2.57)}
 const occupied=new Set(enemies.filter(x=>!x.dead).map(x=>x.slot))
 const open=[-2,2,0,1,-1,-3,3].filter(x=>!occupied.has(x))
 e.slot=open.length?open[Math.floor(Math.random()*open.length)]:Math.floor(rand(-3,4))
 e.lane=e.slot*.173
 e.alt=(Math.abs(e.slot)%2?.114:-.05)+rand(-.054,.05)
 enemies.push(e);return e
}
function addDrop(k,p){
 let obj=crystals[k].pop()||crystal(scene,k)
 scene.add(obj);obj.position.copy(p);loot.push({model:obj,p:obj.position,k,life:21,attract:false})
}
function remove(arr,i,pool){const {model,wings,size}=arr[i];pool.push(arr==enemies?{model,wings,size}:model);scene.remove(arr[i].model);arr.splice(i,1)}
function seed(){
 const aspect=clamp(camera.aspect/1.62,.24,1.26)
 for(let [x,y,z,k,a] of [[-33,4,-57,2,-.23],[-19,11,-89,1,.29],[7,3,-100,0,.09],[20,4,-42,1,-.19],[52,10,-82,0,.26]])addEnemy(k,V(x*aspect,y,z),a)
 addDrop(0,V(-13*aspect,-1.1,-54))
}
seed()
function project(p){
 let q=p.clone().project(camera)
 return {x:q.x*.5+.5,y:.5-q.y*.5,depth:q.z,visible:q.z<1&&q.z>0&&Math.abs(q.x)<1&&Math.abs(q.y)<1}
}
function announce(str,time=1.66){s.notice=str;s.noticeTime=time}
function attack(e,damage,p){
 if(e.dead)return
 const dmg=Math.ceil(damage*(1+.32*s.level[0])*(s.buffs[2]?1.86:1))
 e.hp-=dmg;e.impact=.19;s.hit=.145
 s.floating.push({p:p.clone(),str:dmg,c:'#fff4d0',size:17,left:.82})
 if(e.hp>0){fx.hit(p,false);return}
 e.dead=.001;e.v.copy(velocity).multiplyScalar(.58).add(V(rand(-8,8),rand(2,6),rand(-7,7)))
 e.spin=rand(1.5,3.1)*Math.sign(e.spin)
 s.kills++;fx.hit(e.p,true);s.shake=Math.max(s.shake,.092);audio.play(1,.66,rand(.84,1.18))
 if(loot.length<7&&Math.random()<.19)addDrop(Math.random()<.45?0:Math.floor(rand(1,4)),e.p)
 if(s.kills%12===0){announce('击落 '+s.kills+' 架  ·  机体修复 +90');s.hp=Math.min(s.hp+90,s.maxHP)}
}
function damage(val){
 if(s.mode!='fight'||s.hurt>0)return
 if(s.buffs[1]>0||s.thrust>.45||Math.random()<1-.88**s.level[1]){
  s.deflect=.71;s.hurt=.13;return
 }
 s.hp=Math.max(0,s.hp-Math.ceil(val/(1+s.level[2]*.26)))
 s.hurt=.38;s.shake=.24;audio.play(1,.43,1.47)
 if(!s.hp){
  s.mode='down';hud.style.cursor='default';lost=0;release();fx.hit(V(),true);audio.play(1,1,.75)
  s.best=Math.max(s.kills,s.best);try{localStorage.emberRecord=s.best}catch{}
 }
}
function getDrop(d){
 let i=d.k
 if(i==0)s.hp=Math.min(s.maxHP,s.hp+320)
 else s.buffs[i]=[0,11,17,16][i]
 announce(healNames[i]+(i==0?'  +320':'  ·  '+s.buffs[i]+' 秒'))
 audio.play(4);fx.hit(d.p,false,drops[i])
}
function muzzle(){return dr.mouth.getWorldPosition(V())}
function screenDistance(p){
 const q=project(p)
 return q.visible?Math.hypot((q.x-s.aim.x)*camera.aspect,q.y-s.aim.y):10
}
function getTargets(all=false){
 return enemies.filter(e=>!e.dead&&(all||screenDistance(e.p)<.095+1.4*e.size/(e.p.length()+18))).sort((a,b)=>screenDistance(a.p)-screenDistance(b.p)||a.p.length()-b.p.length())
}
function bullet(p,v,foe,dmg,target=null,rocket=false){
 if(shots.length>=1900)shots.splice(0,60)
 shots.push({p:p.clone(),v,foe,dmg,target,rocket,ttl:rocket?3.2:foe?5.25:1.69})
}
function fire(){
 let p=muzzle(),target=getTargets()[0]
 let q=V(s.aim.x*2-1,1-s.aim.y*2,.7).unproject(camera).sub(camera.position).normalize()
 let base=target?target.p.clone():camera.position.clone().addScaledVector(q,120)
 s.main+=.154/(1+.23*s.level[3])/(s.buffs[3]?1.85:1)
 s.flash=.121
 for(let i=0;i<=s.level[4];i++){
  let f=Math.ceil(i/2)*(i%2?1:-1),v=base.clone().sub(p).normalize()
  if(i)v.addScaledVector(right,f*.057).normalize()
  bullet(p,v.multiplyScalar(172+s.speed),false,i?18:31,i?null:target)
 }
 fx.emit(p,V(),0xff7014,2.35,.122);audio.play(0,.83)
}
function skill(k){
 if(s.mode!='fight')return
 const targets=getTargets(true)
 if(!targets.length){announce('射程内没有敌人');return}
 if(k=='q'&&s.q<=0){
  s.q=9;s.flash=.36;audio.play(2);s.shake=.18
  let a=muzzle()
  for(let i=0;i<Math.min(targets.length,5);i++){
   let e=targets[i];fx.arc(a,e.p);fx.arc(a,e.p);attack(e,138,e.p);a=e.p
  }
 }else if(k=='e'&&s.e<=0){
  audio.play(3,.82,1.37);s.e=15;s.shake=.17
  for(let i=0;i<10;i++){
   let sign=i%2?1:-1
   let p=right.clone().multiplyScalar(sign*(1.6+i*.17)).addScaledVector(up,1.43)
   let v=right.clone().multiplyScalar(sign*rand(13,44)).addScaledVector(up,rand(14,33)).addScaledVector(forward,rand(8,33)+s.speed)
   bullet(p,v,false,79,targets[i%Math.min(5,targets.length)],true)
  }
 }
}
function spawnOne(){
 let side=rand(-.63,.63)*Math.min(1,camera.aspect/1.45),height=rand(-.17,.16)
 const far=rand(92,150)
 const p=V(side*far,height*far,-far).applyQuaternion(rig.quaternion)
 if(Math.random()<.13)p.copy(V((Math.random()<.5?1:-1)*rand(60,94),rand(-15,25),rand(-16,42)).applyQuaternion(rig.quaternion))
 addEnemy(Math.random()<.19?2:Math.random()<.48?1:0,p)
}
function enemiesStep(dt,travel){
 const count=enemies.reduce((a,e)=>a+(!e.dead),0)
 spawn-=dt
 if(count<5+2*s.wave&&spawn<=0){spawnOne();spawn=clamp(1.23/(1+.135*(s.wave-1)),.082,1.23)}
 for(let i=enemies.length-1;i>=0;i--){
  let e=enemies[i],p=e.p,obj=e.model
  p.sub(travel);e.age+=dt;e.impact=Math.max(0,e.impact-dt)
  if(e.dead){
   e.dead+=dt;p.addScaledVector(e.v,dt);e.v.y-=25*dt
   obj.rotateZ(e.spin*dt);obj.rotateX(-1.56*dt)
   if(Math.random()<dt*26){
    fx.emit(p,V(0,3,0),0x181320,rand(5,9),1.35,3)
    fx.emit(p,V(rand(-2,2),2,0),0xff530b,rand(2,6),.57)
   }
   if(e.dead>1.83){fx.hit(p,true);remove(enemies,i,stash[e.kind])}
   continue
  }
  let d=p.length(),f=p.dot(forward),u=e.age+e.phase,k=e.kind
  if(d>200||f< -62||(f<0&&e.age>8)){remove(enemies,i,stash[k]);continue}
  const lane=(e.lane+.097*Math.sin(u*.64)+.05*Math.cos(u*.27))*Math.min(1.27,camera.aspect*.63)
  let v=forward.clone().multiplyScalar(clamp((e.range-f+6*Math.sin(u*.6))*.62,-26,26))
  v.addScaledVector(velocity,.77)
  v.addScaledVector(right,clamp((lane*(e.range+7)-p.dot(right))*.61,-19,19))
  v.addScaledVector(up,clamp((e.alt*e.range-p.dot(up))*.68+Math.cos(u*1.19)*5,-17,17))
  for(let other of enemies){
   if(e===other||other.dead)continue
   const dist=p.distanceTo(other.p)
   if(dist<13&&dist>.01)v.addScaledVector(p.clone().sub(other.p),(13-dist)*1.45/dist)
  }
  e.v.lerp(v,1-Math.exp(-dt*2.4));p.addScaledVector(e.v,dt)
  if(d<6){damage(68);p.addScaledVector(right,dt*23)}
  obj.lookAt(zero);obj.rotateZ(e.angle+Math.cos(u*.72)*.35+e.impact*e.spin*.49)
  obj.rotateX(e.impact*.97);e.fire-=dt
  if(e.fire<=0&&d<119&&d>8){
   e.fire=rand(3.5,6.4)/(1+.025*(s.wave-1))
   let speed=rand(36,47)+s.wave*1.42
   let a=zero.clone().addScaledVector(velocity,d/(speed+s.speed)*rand(.44,1.02)).addScaledVector(right,rand(-2.05,2.05)).addScaledVector(up,rand(-1.7,1.7))
   bullet(p,a.sub(p).normalize().multiplyScalar(speed),true,(k==2?49:35)*(1+.21*(s.wave-1)))
   fx.emit(p,V(),0xff1737,5,.34)
  }
 }
}
function bulletsStep(dt,travel){
 const closest=V()
 for(let i=shots.length-1;i>=0;i--){
  let a=shots[i];a.ttl-=dt
  let old=a.p.clone()
  if(a.rocket&&a.target?.dead)a.target=getTargets(true)[0]
  if(a.target&&!a.target.dead){
   const delta=a.target.p.clone().sub(a.p),speed=a.rocket?126+s.speed:a.v.length()
   let follow=a.rocket?(a.ttl>3?1.7:7.2):5.2
   a.v.lerp(delta.clone().normalize().multiplyScalar(speed),1-Math.exp(-follow*dt))
   if(delta.length()<14)a.v.copy(delta).normalize().multiplyScalar(speed)
  }
  if(a.rocket){fx.emit(a.p,V(),0x50607a,1.7,.51,3);fx.emit(a.p,V(),0x57aaff,1.3,.28)}
  a.p.addScaledVector(a.v,dt).sub(travel)
  const line=new T.Line3(old,a.p)
  if(a.foe){
   line.closestPointToPoint(zero,true,closest)
   if(closest.length()<2.34){damage(a.dmg);a.ttl=0;fx.hit(closest,false,0xff172e)}
  }else for(let e of enemies){
   if(e.dead)continue
   line.closestPointToPoint(e.p,true,closest)
   if(closest.distanceTo(e.p)<e.radius){attack(e,a.dmg,closest);a.ttl=0;break}
  }
  if(a.ttl<=0||a.p.length()>300)shots.splice(i,1)
 }
}
function dropsStep(dt,travel){
 nextDrop-=dt
 if(nextDrop<0){
  nextDrop=rand(7,12)
  let k=Math.floor(Math.random()*4)
  if(s.hp<s.maxHP*.41&&Math.random()<.62)k=0
  addDrop(k,V(rand(-19,19),rand(-6,7),-83).applyQuaternion(rig.quaternion))
 }
 for(let i=loot.length-1;i>=0;i--){
  let d=loot[i],p=d.p
  p.sub(travel);d.life-=dt
  if(p.length()<12||screenDistance(p)<.063)d.attract=true
  if(d.attract)p.multiplyScalar(Math.max(0,1-dt*3.41))
  if(p.length()<4.6){getDrop(d);d.life=0}
  if(d.life<=0||p.length()>193||p.dot(forward)<-32)remove(loot,i,crystals[d.k])
 }
}
function release(){
 shooting=false;mouseActive=false;flyInput=aimInput=null;s.joy=null
 for(let k in keys)keys[k]=false
}
function action(k){
 if(k=='inspect'&&s.mode=='pause'){
  audio.init(!s.muted);s.mode='inspect';orbit=-2.57;elevation=.355;zoom=1;previewTime=0;drag=null;return
 }
 if(k=='back'&&s.mode=='inspect'){s.mode='pause';repaint=true;drag=null;return}
 if(k=='mute'){
  s.muted=!s.muted;audio.init(!s.muted)
  if(!s.muted)audio.play(3,.8,1.15)
  announce(s.muted?'已静音 · 按 M 开启声音':'声音已开启')
  try{localStorage.emberMuted=s.muted?'1':'0'}catch{}
 }else if(k=='pause'&&(s.mode=='fight'||s.mode=='ready')){
  audio.quiet();s.before=s.mode;s.mode='pause';hud.style.cursor='default';release()
 }else if(k=='quality'){s.quality=(s.quality+1)%3;s.manual=true;repaint=true}
 else if(k=='full'){
  if(document.fullscreenElement)document.exitFullscreen()
  else document.documentElement.requestFullscreen?.().catch(()=>{})
 }else if(k=='start'){
  audio.init(!s.muted);audio.play(3,1,.95)
  if(s.muted)announce('已静音 · 点右上角扬声器开启声音',4)
  s.mode='fight';s.aim.x=.5;s.aim.y=.46;hud.style.cursor='none'
 }else if(k=='restart'){
  for(let i=enemies.length-1;i>=0;i--)remove(enemies,i,stash[enemies[i].kind])
  for(let i=loot.length-1;i>=0;i--)remove(loot,i,crystals[loot[i].k])
  shots.length=s.floating.length=0;fx.clear();release()
  Object.assign(s,{level:[0,0,0,0,0,0],clock:0,wave:1,hp:1200,maxHP:1200,kills:0,boost:100,hurt:0,flash:0,deflect:0,noticeTime:0,yaw:0,pitch:0,speed:16,bank:0,thrust:0,hit:0,shake:0,q:0,e:0,main:0,buffs:[0,0,0,0]})
  nextDrop=7;spawn=0;lost=0;roll=0;t=0;velocity.set(0,0,0);s.pos.set(0,0,0);seed();action('start')
 }else if(k=='resume'&&s.mode=='pause'){audio.init(!s.muted);s.mode=s.before;hud.style.cursor=s.mode=='fight'?'none':'default';s.aim.x=.5;s.aim.y=.46}
 else if(k.startsWith('upgrade')&&s.mode=='upgrade'){
  let i=+k.slice(-1);s.level[i]++
  if(i==5){s.maxHP+=320;s.hp+=320}
  s.wave++;s.mode='fight';hud.style.cursor='none';s.hp=Math.min(s.hp+200,s.maxHP)
  s.aim={x:.5,y:.46}
  announce('第 '+s.wave+' 波   ·   敌军增援抵达',2.25);audio.play(4)
 }else if(k=='q'||k=='e')skill(k)
}
function setAim(x,y){
 s.aim.x=clamp(x/innerWidth,0,1);s.aim.y=clamp(y/innerHeight,0,1)
}
hud.addEventListener('pointerdown',e=>{
 if(e.button!=0)return
 if(audio.blocked)audio.unlock()
 hud.setPointerCapture(e.pointerId)
 let key=h.click(e.clientX,e.clientY)
 if(key=='shoot'&&s.mode=='fight'){shooting=true;return}
 if(key=='boost'&&s.mode=='fight'){keys.shift=true;return}
 if(key){if(s.mode=='ready'&&['shoot','boost','q','e'].includes(key))action('start');else action(key);return}
 if(s.mode=='inspect'){drag={x:e.clientX,y:e.clientY};return}
 if(s.mode=='ready'){action('start');return}
 if(s.mode!='fight')return
 if(e.pointerType=='touch'){
  s.touch=true
  if(e.clientX<innerWidth*.36){
   flyInput=e.pointerId;s.joy={x:e.clientX,y:e.clientY,dx:0,dy:0};return
  }
  aimInput=e.pointerId
 }
 shooting=mouseActive=true;setAim(e.clientX,e.clientY)
})
hud.addEventListener('pointermove',e=>{
 const x=e.clientX,y=e.clientY,over=h.click(x,y)
 hud.style.cursor=over||s.mode=='ready'?'pointer':s.mode=='fight'?'none':s.mode=='inspect'?'grab':'default'
 if(s.mode=='inspect'&&drag){orbit-=(x-drag.x)*.009;elevation=clamp(elevation+(y-drag.y)*.006,-1.09,1.31);drag={x,y};return}
 if(s.mode!='fight')return
 if(e.pointerId==flyInput&&s.joy){
  s.joy.dx=clamp((x-s.joy.x)/50,-1,1);s.joy.dy=clamp((y-s.joy.y)/50,-1,1);return
 }
 if(e.pointerType=='touch'&&e.pointerId!=aimInput)return
 mouseActive=!over||shooting
 if(mouseActive)setAim(x,y)
})
hud.addEventListener('wheel',e=>{if(s.mode=='inspect')zoom=clamp(zoom*Math.exp(e.deltaY*.0008),.51,1.52)})
function lift(e){
 drag=null
 if(e.pointerId==flyInput){flyInput=s.joy=null;return}
 shooting=false
 if(e.pointerType=='touch'){keys.shift=false;aimInput=null;mouseActive=false;s.aim.x=.5;s.aim.y=.46}
}
hud.addEventListener('pointerup',lift);hud.addEventListener('pointercancel',lift)
hud.addEventListener('pointerleave',()=>{mouseActive=false})
hud.addEventListener('contextmenu',e=>e.preventDefault())
function name(e){return e.code.replace(/^Key|^Digit/,'').replace(/^(Shift|Control)(Left|Right)$/,'$1').toLowerCase()}
addEventListener('keydown',e=>{
 const k=name(e)
 if(audio.blocked)audio.unlock()
 if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
 if(k=='space'||k.startsWith('arrow'))e.preventDefault()
 if(k=='escape'||k=='p'){action(s.mode=='inspect'?'back':s.mode=='pause'?'resume':'pause');return}
 if(k=='m'){action('mute');return}
 if(s.mode=='upgrade'&&/^[1-6]$/.test(k)){action('upgrade'+(+k-1));return}
 if(k=='enter'){
  if(s.mode=='ready')action('start')
  else if(s.mode=='dead')action('restart')
  else if(s.mode=='pause')action('resume')
  return
 }
 if(s.mode!='fight')return
 keys[k]=true
 if(k=='q'||k=='e')skill(k)
})
addEventListener('keyup',e=>keys[name(e)]=false)
function background(){if(s.mode=='fight')action('pause');else audio.quiet();release()}
addEventListener('blur',background)
document.addEventListener('visibilitychange',()=>{if(document.hidden)background()})
const axis=(a,b)=>Number(!!keys[a])-Number(!!keys[b])
function flight(dt){
 let steer=(x,z)=>Math.sign(x)*Math.max(0,(Math.abs(x)-z)/(.5-z))
 let turn=axis('arrowright','arrowleft')+(mouseActive?steer(s.aim.x-.5,.195):0)
 let lift=axis('arrowup','arrowdown')+(mouseActive?steer(.47-s.aim.y,.155):0)
 let strafe=axis('d','a')+(s.joy?.dx||0)
 s.yaw-=clamp(turn,-1,1)*dt*1.67
 s.pitch=clamp(s.pitch+clamp(lift,-1,1)*dt*1.12,-1.22,1.22)
 s.bank=T.MathUtils.damp(s.bank,-turn*.47-strafe*.48,4.2,dt)
 let boost=keys.shift&&s.boost>0&&s.dash==0
 if(boost&&s.thrust<.03)audio.play(3,.77,1.5)
 s.thrust=T.MathUtils.damp(s.thrust,boost?1:0,7.7,dt)
 s.boost=clamp(s.boost+(boost?-30:12)*dt,0,100)
 if(s.boost==0)s.dash=2.6
 s.speed=T.MathUtils.damp(s.speed,16+(keys.w?13:0)-(keys.s?12:0)+36*s.thrust,3,dt)
 rig.rotation.set(s.pitch,s.yaw,0,'YXZ')
 forward.set(0,0,-1).applyQuaternion(rig.quaternion)
 right.set(1,0,0).applyQuaternion(rig.quaternion)
 up.set(0,1,0).applyQuaternion(rig.quaternion)
 velocity.copy(forward).multiplyScalar(s.speed).addScaledVector(right,strafe*19)
 velocity.y+=(axis('space','c')-(s.joy?.dy||0))*15
 let movement=velocity.clone().multiplyScalar(dt)
 // Continuous flight through the altitude band with a soft upper and lower bound
 movement.y=clamp(movement.y,-106-s.pos.y,203-s.pos.y)
 s.pos.add(movement)
 return movement
}
function step(dt){
 for(let k of ['q','e','hurt','flash','shake','hit','deflect','noticeTime','dash'])s[k]=Math.max(0,s[k]-dt)
 s.buffs=s.buffs.map(v=>Math.max(v-dt,0))
 let travel=V()
 if(s.mode=='down'){
  lost+=dt
  dr.root.position.y=-lost*lost*7;dr.root.rotation.z+=2*dt
  if(lost>1.57)s.mode='dead'
 }else if(s.mode=='fight'){
  s.clock+=dt
  if(s.clock>=s.wave*WAVE){
   audio.quiet();s.clock=s.wave*WAVE;s.mode='upgrade';hud.style.cursor='default';release()
   return travel
  }
  travel=flight(dt)
  enemiesStep(dt,travel)
  dropsStep(dt,travel)
  s.main-=dt
  if(shooting||keys.j){while(s.main<=0)fire()}else s.main=Math.max(0,s.main)
  bulletsStep(dt,travel)
  if(s.mode=='down')dr.root.position.y=0
 }
 for(let i=s.floating.length-1;i>=0;i--){
  let f=s.floating[i];f.left-=dt;f.p.sub(travel)
  if(f.left<0)s.floating.splice(i,1)
 }
 return travel
}
function transform(){
 rig.rotation.set(s.pitch,s.yaw,0,'YXZ')
 haze.flare.value=(s.q>8.64?-1:1)*Math.min(1,s.flash*9)
 camera.fov=48+6.8*s.thrust
 let distance=18.9*Math.max(1,1.37/camera.aspect)
 let shift=s.shake*.45
 camera.position.set(rand(-shift,shift),distance*(s.mode=='ready'?.303:.316)+rand(-shift,shift),distance).applyQuaternion(rig.quaternion)
 camera.quaternion.copy(rig.quaternion)
 camera.rotateX(-.116);camera.rotateZ(s.bank*.084);camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
 dr.root.rotation.y=s.bank*.32
 if(s.mode!='down'&&s.mode!='dead'){
  dr.root.rotation.z=s.bank*.83
  dr.animate(t,s.bank,Math.min(1,s.flash*9),s.thrust,s.mode=='ready')
 }
 rig.updateMatrixWorld()
}
function decorate(dt,travel){
 let idle=s.mode=='ready'
 if(!idle)s.lock=getTargets()[0]
 for(let e of enemies){
  let u=t+e.phase
  if(idle){e.model.rotation.z=e.angle+.057*Math.sin(u*1.9)}
  if(e.fire<.73&&e.fire>0&&!e.dead&&e.p.length()<119){
   const v=e.p.clone().multiplyScalar(.92)
   fx.add(v,v,(e.fire*7+1)*e.size,0xff2b26,1,2)
   fx.add(v,v,4*e.size,0xff1529,1-e.fire)
  }
  if(e.kind==1&&!e.dead){
   e.wings[0].rotation.z=.42*Math.sin(u*5)
   e.wings[1].rotation.z=-e.wings[0].rotation.z
  }
 }
 for(let d of loot)d.model.rotation.y=t*1.67
 if(s.flash>0){
  let p=muzzle()
  fx.add(p,p,3.2,0xff5804,s.flash*6)
 }
 if(s.mode!='down'){
  for(let side of [-1,1]){
   let a=V(.66*side,.22,1.6).applyMatrix4(dr.root.matrixWorld)
   let b=V(.66*side,.21,2.22+1.95*s.thrust+.12*Math.sin(t*45)).applyMatrix4(dr.root.matrixWorld)
   fx.add(a,b,.55,0xff5a0a,.98,1);fx.add(a,b,.255,0xffdb81,.95,1)
   fx.add(b,b,1.32,0xff5006,.55)
   if(Math.random()<dt*25){
    let v=V(rand(-.73,.73),rand(-.79,.8),rand(3,6)).applyQuaternion(rig.quaternion)
    fx.emit(b,v,0xff7523,.037,.27,1)
   }
  }
 }
 if(!idle&&Math.random()<dt*(19+s.speed)){
  const side=Math.random()>.5?-1:1
  fx.emit(V(side*rand(6,16),rand(-6,10),-20).applyQuaternion(rig.quaternion),forward.clone().multiplyScalar(-s.speed-8),0xc3eaff,.026,.96,1)
 }
 fx.update(dt,travel,shots)
}
function render(dt){
 let travel=V()
 let active=['fight','down','ready'].includes(s.mode)
 if(s.mode=='inspect')inspect(dt)
 else if(active){
  t+=dt
  let n=Math.max(1,Math.ceil(dt/.023))
  for(let i=0;i<n;i++)travel.add(step(dt/n))
  transform();terrain(s.pos);decorate(dt,travel)
  drawSky(camera,s.pos,t,innerWidth,innerHeight,s.quality)
  renderer.render(scene,camera)
 }
 if(['pause','upgrade','dead'].includes(s.mode)&&repaint){transform();terrain(s.pos);drawSky(camera,s.pos,t,innerWidth,innerHeight,s.quality);renderer.render(scene,camera)}
 repaint=false
 audio.mix(s.mode,s.speed,s.thrust)
 s.audioBlocked=audio.blocked
 h.draw(t,project,rig)
}
let fpsStart=0,frames=0
function loop(now){
 let dt=last?Math.min(.13,Math.max(.001,(now-last)*.001)):.016
 last=now;render(dt)
 if(now-fpsStart>3500){
  s.fps=Math.round(frames*1000/(now-fpsStart))
  if(s.fps<(s.quality===2?36:27)&&s.quality>0&&fpsStart>0&&!s.manual&&['ready','fight'].includes(s.mode))s.quality--
  fpsStart=now;frames=0
 }
 frames++
}
renderer.setAnimationLoop(loop)
if(TEST)window.lab={s,action,step,render,damage,addDrop,attack,renderer,project,fx,dr,rig}