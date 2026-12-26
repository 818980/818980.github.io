import * as T from 'three'

const V=(x,y,z)=>new T.Vector3(x,y,z),rnd=()=>Math.random()-.5
const tint=new Map()
const tone=c=>{if(!tint.has(c))tint.set(c,new T.Color(c));return tint.get(c)}
// One instanced billboard batch for trails, luminous cores and flares
function batch(scene,smoke){
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const cap=smoke?750:7200
 const attr=(s,n)=>{let a=new T.InstancedBufferAttribute(new Float32Array(cap*n),n).setUsage(T.DynamicDrawUsage);g.setAttribute(s,a);return a}
 const pa=attr('origin',3),pb=attr('dest',3),pd=attr('dims',2),pc=attr('hue',4)
 let n=0
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:smoke?T.NormalBlending:T.AdditiveBlending,
 vertexShader:`
 attribute vec3 origin,dest;
 attribute vec2 dims;
 attribute vec4 hue;
 varying vec4 tint;
 varying vec2 coord;
 varying float kind;
 void main(){
  vec4 A=viewMatrix*vec4(origin,1.),B=viewMatrix*vec4(dest,1.);
  vec2 line=B.xy-A.xy;
  vec2 d=length(line)>.0001?normalize(line):vec2(0.,1.);
  vec4 p=mix(A,B,uv.y);
  p.xy+=dims.x*(vec2(d.y,-d.x)*position.x+d*position.y);
  gl_Position=projectionMatrix*p;
  coord=uv*2.-1.;kind=dims.y;tint=hue;
 }`,
 fragmentShader:`
 varying vec4 tint; varying vec2 coord; varying float kind;
 float hash(vec2 p){return fract(sin(dot(p,vec2(21.3,44.37)))*34231.23);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
  float r=length(coord);
  float alpha=pow(max(0.,1.-r),2.6);
  if(kind>.5)alpha=exp(-coord.x*coord.x*11.)*(1.-pow(abs(coord.y),6.));
  if(kind>1.5)alpha=exp(-abs(r-.77)*48.)*.77;
  if(kind>2.5)alpha=smoothstep(0.,.46,1.-r-.33*noise(coord*3.)-.15*noise(coord*8.))*(.41+.58*noise(coord*5.));
  gl_FragColor=vec4(tint.rgb,alpha*tint.a);
  #include <colorspace_fragment>
 }`})
 const obj=new T.Mesh(g,m);obj.frustumCulled=false;obj.renderOrder=smoke?2:3;scene.add(obj)
 return {add(a,b,w,c,o,k=0){
  if(n>=cap)return
  pa.setXYZ(n,a.x,a.y,a.z);pb.setXYZ(n,b.x,b.y,b.z);pd.setXY(n,w,k)
  const col=tone(c);pc.setXYZW(n,col.r,col.g,col.b,o);n++
 },flush(){
  g.instanceCount=n
  for(let a of [pa,pb,pd,pc]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  n=0
 }}
}
export function effects(scene){
 const stars=batch(scene,false),dust=batch(scene,true),parts=[],arcs=[]
 const add=stars.add
 const fragments=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshNormalMaterial(),480)
 fragments.material.dispose()
 fragments.material=new T.ShaderMaterial({
 vertexShader:`varying vec3 n;
 void main(){n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 n;
 void main(){float m=dot(n,normalize(vec3(1.,1.,.2)));
 gl_FragColor=vec4(m>0.56?vec3(.94,.4,.08)*m:vec3(.091,.13,.17)*(.65+m),1.);
 #include <colorspace_fragment>
 }`})
 const part=new T.Object3D()
 fragments.frustumCulled=false;fragments.count=0;scene.add(fragments)
 const emit=(p,v,color,w,life,kind=0)=>{if(parts.length<2200)parts.push({p:p.clone(),v,color,w,life,left:life,kind})}
 function hit(p,big=false,c=0xff660e){
  let size=big?1.85:.55
  if(big)for(let i=0;i<19;i++)emit(p,V(rnd(),rnd(),rnd()).multiplyScalar(32),0,(.14+Math.random()*.4),1.72+rnd(),4)
  for(let j=0;j<(big?57:11);j++){
   let v=V(rnd(),rnd(),rnd()).normalize().multiplyScalar(size*(3+Math.random()*19))
   emit(p,v,j%3?c:0xffefaa,(.055+Math.random()*.16)*size,(.18+Math.random()*.54)*size,1)
  }
  for(let j=0;j<(big?13:3);j++){
   let v=V(rnd(),rnd(),rnd()).multiplyScalar(8*size)
   emit(p,v,c,(1+rnd())*size*5,(.35+rnd()*.32)*size)
   if(big)emit(p,v.clone().multiplyScalar(.8),0x241e2a,(4+Math.random()*4)*size,.75+Math.random()*1.24,3)
  }
  emit(p,V(),0xffeee0,10*size,.17*size);emit(p,V(),c,21*size,.21*size,2)
 }
 function arc(a,b){
  let path=[a.clone()]
  let length=a.distanceTo(b),num=Math.max(4,Math.ceil(length/1.56))
  for(let i=1;i<num;i++){
   path.push(a.clone().lerp(b,i/num).add(V(rnd(),rnd(),rnd()).multiplyScalar(1.56)))
  }
  path.push(b.clone())
  arcs.push({path,t:.29})
 }
 function update(dt,travel,shots){
  let count=0;fragments.count=0
  for(let e of parts){
   e.left-=dt;if(e.left<=0)continue
   e.p.addScaledVector(e.v,dt).sub(travel)
   let f=e.left/e.life,p=e.p
   if(e.kind==4){
    e.v.y-=18*dt
    part.position.copy(p);part.rotation.set(e.v.x+e.left*6,e.v.z+e.left*5,e.left*4)
    part.scale.set(e.w,e.w*.35,e.w*2.48).multiplyScalar(Math.min(1,f*3))
    part.updateMatrix()
    if(fragments.count<480)fragments.setMatrixAt(fragments.count++,part.matrix)
   }else if(e.kind==1){
    e.v.y-=dt*8;e.v.multiplyScalar(1-dt*.94)
    let end=p.clone().addScaledVector(e.v,-.093)
    add(p,end,e.w*3,e.color,f*.61,1)
    add(p,end,e.w,0xffdcac,f,1)
   }else if(e.kind==3)dust.add(p,p,e.w*(1.35-f*.98),e.color,f*.73,3)
   else add(p,p,e.w*(e.kind==2?(1-f)*1.65+.2:.48+f*.52),e.color,f,e.kind)
   parts[count++]=e
  }
  parts.length=count
  for(let i=arcs.length-1;i>=0;i--){
   let a=arcs[i];a.t-=dt;if(a.t<=0){arcs.splice(i,1);continue}
   for(let j=0;j<a.path.length;j++){
    let p=a.path[j].sub(travel)
    if(j){
     let b=a.path[j-1],f=a.t/.29
     add(p,b,1.37,0x316eff,f*.35,1);add(p,b,.36,0x74ecff,f*.8,1);add(p,b,.126,0xffffff,1,1)
     if(j%3==0)add(p,p,4,0x3d9aff,.53*f)
    }
   }
  }
  for(let s of shots){
   let p=s.p,end=p.clone().addScaledVector(s.v,s.foe?-.102:-.041)
   let c=s.foe?0xff1338:s.rocket?0x23bcff:0xff6d0c
   let size=s.foe?1.47:1
   add(p,end,size*1.56,c,.54,1);add(p,end,size*.48,c,.87,1);add(p,end,size*.185,0xfffecc,1,1)
   add(p,p,size*2.87,c,.86)
  }
  fragments.instanceMatrix.needsUpdate=true;stars.flush();dust.flush()
 }
 return {emit,hit,arc,add,update,clear(){arcs.length=parts.length=0}}
}
export function sounds(){
 const fxData='AUDIOFILE', airData='FLIGHTFILE'
 let ctx,master,bank,air,wind,engine,enabled=false,failed=false
 const playing=new Set()
 const cues=[[.034,.65,.44],[1.97,1.63,.76],[4,.84,.69],[6.11,1.22,.65],[7.16,1.86,.58]]
 // Both bundled clips are 24 kHz mono PCM16. Load them synchronously so the first gesture is audible.
 function pcm(data){
  const raw=atob(data)
  const sound=ctx.createBuffer(1,(raw.length-44)/2,24000),dest=sound.getChannelData(0)
  for(let i=0,j=44;i<dest.length;i++,j+=2){
   let n=raw.charCodeAt(j)|(raw.charCodeAt(j+1)<<8)
   dest[i]=(n>32767?n-65536:n)/32768
  }
  return sound
 }
 function report(err){failed=true;console.warn('音频播放失败',err)}
 function unlock(){
  if(!enabled)return
  try{
   if(!ctx||ctx.state==='closed'){
    const Context=window.AudioContext||window.webkitAudioContext
    ctx=new Context()
    bank=pcm(fxData);air=pcm(airData)
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=8
    limiter.attack.value=.003;limiter.release.value=.15
    master=ctx.createGain();master.gain.value=.89;master.connect(limiter);limiter.connect(ctx.destination)
    wind=ctx.createGain();wind.gain.value=0;wind.connect(master)
    engine=ctx.createBufferSource();engine.buffer=air;engine.loop=true;engine.connect(wind);engine.start()
   }
   if(ctx.state!=='running')ctx.resume().then(()=>{failed=false},report)
   else failed=false
  }catch(e){report(e)}
 }
 function play(k,vol=1,rate=1){
  if(!enabled||!bank||!master||failed)return
  if(playing.size>=22)return
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=bank;source.playbackRate.value=rate*(1+rnd()*.1)
  source.connect(gain);gain.connect(master)
  let [t,d,v]=cues[k],now=ctx.currentTime,seconds=d/source.playbackRate.value
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(v*vol,now+.008)
  gain.gain.setValueAtTime(v*vol,now+seconds*.75)
  gain.gain.linearRampToValueAtTime(0,now+seconds)
  source.onended=()=>{playing.delete(source);source.disconnect();gain.disconnect()}
  playing.add(source);source.start(now,t,d)
 }
 function quiet(){
  if(!ctx||!master)return
  for(const source of playing)source.stop(ctx.currentTime+.035)
  playing.clear()
  wind.gain.cancelScheduledValues(ctx.currentTime)
  wind.gain.setTargetAtTime(0,ctx.currentTime,.03)
 }
 function init(on){
  enabled=on
  if(on)unlock()
  else quiet()
  if(master)master.gain.setTargetAtTime(on?.89:0,ctx.currentTime,.009)
 }
 let lastGain=-1,lastRate=-1
 function mix(mode,speed,thrust){
  if(!engine||failed)return
  const fly=enabled&&!document.hidden&&(mode==='fight'||mode==='inspect')
  let amp=fly?(mode==='inspect'?.38:.49+speed*.006+.18*thrust):0
  let rate=fly?.95+speed*.005+thrust*.16:1
  if(Math.abs(lastGain-amp)>.002||amp===0&&lastGain!==0){
   wind.gain.setTargetAtTime(amp,ctx.currentTime,amp?.11:.026)
   lastGain=amp
  }
  if(Math.abs(lastRate-rate)>.002){
   engine.playbackRate.setTargetAtTime(rate,ctx.currentTime,.14)
   lastRate=rate
  }
 }
 return {init,unlock,play,quiet,mix,get blocked(){return enabled&&(failed||ctx?.state==='suspended'||ctx?.state==='interrupted')}}
}