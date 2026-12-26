import * as T from 'three'
import {rng,sun} from './sky'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const vec=a=>a.isVector3?a:V(...a)
const mix=(a,b,t)=>vec(a).clone().lerp(vec(b),t)
export const group=(p,x=0,y=0,z=0)=>{const m=new T.Group();if(p)p.add(m);m.position.set(x,y,z);return m}
export function texture(n,draw){
 let c=document.createElement('canvas');c.width=c.height=n
 draw(c.getContext('2d'),n)
 let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
const metal=texture(1024,(c,n)=>{
 const r=rng(751),d=c.createImageData(n,n)
 for(let i=0;i<n*n;i++){
  const x=i%n,y=i>>10
  let thin=x%128<3||y%256<3||y%256>251||x%128>125
  const s=thin?70:165+r()*55+Math.sin(y*6)*8+Math.sin(x*.12+y*.04)*5
  d.data.set([s,s,s,255],i*4)
 }
 c.putImageData(d,0,0)
 for(let i=0;i<6000;i++){
  let x=r()*n,y=r()*n
  c.fillStyle=r()>.5?'#fff3':'#0a0b1438'
  c.fillRect(x,y,r()*55,.3+r())
 }
 for(let x=0;x<n;x+=128)for(let y=0;y<n;y+=256){
  c.strokeStyle='#ffffffc0';c.strokeRect(x+4,y+4,120,248)
  for(let i of [12,116])for(let j of [12,244]){
   c.fillStyle='#13171a';c.beginPath();c.arc(x+i,y+j,4,0,7);c.fill()
   c.fillStyle='#999';c.fillRect(x+i-2,y+j-2,4,2)
  }
  if(r()<.5)for(let k=0;k<6;k++){
   c.fillStyle='#161a2280';c.fillRect(x+23,y+28+k*10,82,5)
  }
 }
})
export const haze={flare:{value:0},map:{value:null},size:{value:new T.Vector2()}}
const surface=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:{flare:haze.flare,skyPass:haze.map,viewport:haze.size,steel:{value:metal},lightDir:{value:sun}},
 vertexShader:`
 attribute vec4 paint;
 varying vec4 mat;
 varying vec3 N,W;varying vec2 tex;
 void main(){
  N=mat3(modelMatrix)*normal;
  mat=paint;tex=uv;
  vec4 wp=modelMatrix*vec4(position,1.);
  W=wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
 }`,
 fragmentShader:`
 uniform sampler2D steel,skyPass;uniform vec2 viewport;
 uniform vec3 lightDir;uniform float flare;
 varying vec4 mat;varying vec3 N,W; varying vec2 tex;
 void main(){
  vec3 n=normalize(N),V=normalize(cameraPosition-W);
  if(dot(n,V)<0.)n=-n;
  vec3 R=reflect(-V,n);
  float fres=pow(1.-abs(dot(V,n)),3.);
  float up=R.y;
  vec3 env=mix(vec3(.075,.11,.174),vec3(.83,1.04,1.28),smoothstep(.0,.15,up))* (1.-.55*max(0.,up));
  env+=vec3(.43,.46,.53)*exp(-abs(up+.28)*10.);
  float spec=max(0.,dot(R,lightDir));
  float l=max(0.,dot(n,lightDir));
  float sc=texture2D(steel,tex).r;
  float key=.13+.075*n.y+.89*l;
  vec3 base=mat.rgb;
  vec3 c=base*key*(.16+1.08*sc*sc)*vec3(1.03,1.,1.);
  c+=env*mix(base,vec3(.32,.37,.43),.17)*(.26+fres*1.15)*sc;
  c+=vec3(1.,.9,.72)*(pow(spec,62.)*1.18+pow(spec,11.)*.25)*sc;
  c+=vec3(.34,.52,.68)*fres*.29;
  if(mat.a<.1){
   float edge=min(fract(tex.x*8.),fract(tex.y*4.));
   c+=smoothstep(.93,.98,edge)*.08;
   c+=vec3(1.,.39,.081)*pow(max(0.,sin(tex.x*25.1327)),18.)*.056;
  }
  if(abs(flare)>.001){
    vec3 source=cameraPosition-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)*23.-vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*1.7;
    vec3 delta=source-W;
    float l2=abs(flare)*max(.0,dot(n,normalize(delta)))*7./(2.+dot(delta,delta));
    c+=l2*(flare>0.?vec3(1.,.22,.026):vec3(.09,.61,1.));
  }
  c=mix(c,base,mat.a);
  float d=distance(W,cameraPosition);
  if(d>145.){
    vec3 sky=texture2D(skyPass,gl_FragCoord.xy/viewport).rgb;
    float mist=smoothstep(120.,540.,d);
    float cloudy=smoothstep(.28,.8,sky.r)*smoothstep(2.,85.,-W.y);
    c=mix(c,vec3(.27,.47,.73),mist*.44);
    c=mix(c,sky,clamp(.55*mist+.56*cloudy+.31*smoothstep(50.,135.,-W.y),0.,.985));
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`})
const soft=texture(128,(c,n)=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 for(let [x,v] of [[0,1],[.09,.85],[.2,.47],[.45,.15],[.7,.05],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+v+')')
 c.fillStyle=g;c.fillRect(0,0,n,n)
})
let sprites={}
export function glow(p,pos,color,size,h=size){
 if(!sprites[color])sprites[color]=new T.SpriteMaterial({map:soft,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const o=new T.Sprite(sprites[color]);o.position.copy(vec(pos));p.add(o);o.scale.set(size,h,1);return o
}
const gun=0x27303e,steel=0x536071,black=0x101420,gold=0xc48442,brass=0x855032,silver=0x97a8b6,red=0x962024
const hot='#ff620b',core='#fff0a3',pink='#ff2345',cyan='#37ffda'
const colors=new Map()
class Hull{
 constructor(){this.p=[];this.t=[];this.u=[]}
 tri(a,b,c,color,uv=[0,0,0,.25,.25,.25]){
  this.p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
  if(!colors.has(color))colors.set(color,[...new T.Color(color).toArray(),typeof color=='string'?1:0])
  const k=colors.get(color);this.t.push(...k,...k,...k);this.u.push(...uv)
 }
 quad(a,b,c,d,col,u=0,v=0,s=.25,t=.25){
  this.tri(a,b,c,col,[u,v,s,v,s,t]);this.tri(a,c,d,col,[u,v,s,t,u,t])
 }
 // Each loft is defined by an ordered set of rings, with independent width, depth and surface trim.
 loft(rings,col,n=8,ref=[0,1,0],phase=Math.PI/n){
  let prev,len=0,old
  let cross=vec(rings.at(-1)[0]).clone().sub(vec(rings[0][0])).normalize().cross(vec(ref))
  if(cross.lengthSq()<.0001)cross.set(0,0,1)
  cross.normalize()
  for(let i=0;i<rings.length;i++){
   let [point,w,h=w,paint=col]=rings[i],o=vec(point),ring=[]
   const axis=vec(rings[Math.min(i+1,rings.length-1)][0]).clone().sub(vec(rings[Math.max(0,i-1)][0])).normalize()
   const normal=cross.clone().cross(axis).normalize(),across=axis.clone().cross(normal)
   for(let j=0;j<n;j++){
    let a=j*2*Math.PI/n+phase
    ring.push(o.clone().addScaledVector(across,w*Math.cos(a)).addScaledVector(normal,h*Math.sin(a)))
   }
   if(prev){
    const l=len+o.distanceTo(old)*.47
    for(let j=0;j<n;j++){
     const k=(j+1)%n
     this.quad(prev[j],prev[k],ring[k],ring[j],paint,j/n,len,(j+1)/n,l)
    }
    len=l
   }
   if(i==0||i==rings.length-1)for(let j=1;j<n-1;j++)this.tri(ring[0],ring[j],ring[j+1],paint)
   prev=ring;old=o
  }
 }
 bar(a,b,r,s,col,n=8,h=1,ref){
  this.loft([[a,r,r*h],[b,s,s*h]],col,n,ref)
 }
 plate(a,b,w,h,col,edge=brass,ref){
  this.loft([[a,w*.63,h*.58],[mix(a,b,.14),w,h,edge],[mix(a,b,.54),w*.87,h*.91],[mix(a,b,.92),w*.24,h*.26],[b,.002,.002,edge]],col,6,ref,0)
 }
 joint(p,r,col,s=1){
  let a=vec(p);this.loft([[-1,.34],[-.65,.8],[0,1],[.65,.8],[1,.34]].map(([y,k])=>[a.clone().add(V(0,r*s*y,0)),k*r]),col,10,[0,0,1])
 }
 mesh(p){
  const g=new T.BufferGeometry()
  for(let [k,a,n] of [['position',this.p,3],['uv',this.u,2],['paint',this.t,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.computeVertexNormals()
  const obj=new T.Mesh(g,surface);p.add(obj);return obj
 }
}
function armor(h,a,b,w,r,color=gun,ref){
 h.loft([[a,w*.79,r*.81],[mix(a,b,.1),w*.88,r*.94,gold],[mix(a,b,.17),w,r,black],[mix(a,b,.24),w*.99,r*.98,hot],[mix(a,b,.3),w*1.07,r*1.05,brass],[mix(a,b,.8),w*.89,r*.81],[mix(a,b,.96),w*.73,r*.7,steel],[b,w*.68,r*.7,black]],color,8,ref)
}
function motor(h,p,x,y,z,r,c=hot){
 let q=(l)=>[x,y,z+l*r]
 h.loft([[q(-3.9),r*.4],[q(-3.1),r,undefined,brass],[q(-.6),r],[q(-.45),r*1.08,undefined,gold],[q(-.2),r],[q(0),r*.9,undefined,steel],[q(.02),r*.7,undefined,black],[q(.04),r*.62,undefined,c],[q(.05),r*.4,undefined,'#fffada']],gun,12)
 for(let j=0;j<8;j++){
  let a=j*Math.PI/4,tx=Math.sin(a)*r,ty=Math.cos(a)*r
  h.plate([x+tx*.85,y+ty*.85,z-2.7*r],[x+tx*1.12,y+ty*1.12,z+.45*r],r*.21,r*.19,steel,gold)
 }
 glow(p,q(.15),c,r*7.3);glow(p,q(.2),c,r*11,r*.78)
}
function dragonWing(parent){
 const arm=group(parent,.54,.19,-.88),h=new Hull()
 h.joint([.08,0,0],.46,brass)
 const elbow=[1.68,.83,.32],knuckle=[3.58,1.98,-.96]
 armor(h,[0,0,0],elbow,.42,.34)
 h.bar([0,-.17,-.27],[1.5,.4,.01],.13,.105,steel)
 h.bar([.32,-.15,.17],[1.65,.53,.45],.12,.06,gold)
 h.plate([.17,.26,0],[1.48,.95,.97],.39,.21,steel,gold)
 h.plate([.51,.39,.04],[1.86,1.17,.91],.3,.17,gun,brass)
 h.joint(elbow,.35,gun)
 armor(h,elbow,knuckle,.36,.27,steel)
 h.bar([1.76,.68,.54],[3.66,1.88,-.74],.1,.088,gold)
 h.bar([1.67,.76,.57],[3.57,1.96,-.69],.045,.032,core)
 for(let j=0;j<4;j++){
  let a=mix(elbow,knuckle,j*.22+.02)
  h.plate(a.clone().add(V(0,.17,-.05)),a.clone().add(V(.81,.67,.19)),.32-j*.025,.17,gun,gold)
 }
 h.joint(knuckle,.31,gold)
 h.plate([3.29,1.9,-1.05],[3.98,2.92,-1.56],.235,.18,gun,gold)
 h.plate([3.24,1.87,-.85],[3.55,2.46,-1.97],.14,.14,brass,steel)
 motor(h,arm,1.47,.69,.76,.235)
 // Nested vanes between the shoulder and the wrist
 for(let j=0;j<6;j++){
  let a=[.38+j*.408,.08+j*.236,.0-j*.062]
  let b=[.86+j*.567,-.46+.17*j,3.03+.15*j]
  h.plate(a,b,.45,.124,j%2?gun:black,steel)
  h.bar(mix(a,b,.44).add(V(.11,.085,0)),mix(a,b,.92).add(V(.04,.037,0)),.037,.008,j%2?gold:hot)
 }
 h.mesh(arm)
 const hand=group(arm,...knuckle),f=new Hull()
 let wrist=[0,0,0],tip=[3.64,1.15,2.45]
 const ribs=[
  [wrist,[1.62,.88,.15],tip],
  [wrist,[1.99,.51,1.3],[3.35,-.09,3.8]],
  [wrist,[1.77,.03,1.68],[2.56,-.92,4.62]],
  [wrist,[1.32,-.38,2.02],[1.6,-1.59,5.05]],
  [wrist,[.42,-.72,2.14],[.4,-1.83,5.18]],
  [wrist,[-.29,-.96,2.08],[-.87,-2.16,4.68]],
  [wrist,[-1.1,-.79,1.47],[-2.17,-2.16,4.28]]
 ]
 let at=(i,t)=>{let [a,b,c]=ribs[i];return mix(mix(a,b,t),mix(b,c,t),t)}
 for(let i=0;i<ribs.length;i++){
  const point=(t,x=0,y=0)=>at(i,t).add(V(x,y,0))
  if(i){
   // Scalloped tensioned metal membrane with an illuminated trailing edge
   function panel(t,k){
    let u=t-(i==1?.22:.16)*t*t*t*Math.sin(Math.PI*k)
    return mix(at(i-1,u),at(i,u),k).add(V(0,-.12*Math.sin(k*Math.PI)*Math.sin(t*Math.PI),0))
   }
   let seg=[.04,.135,.24,.41,.61,.79,.875,.914,.927,.965,1]
   for(let l=0;l<seg.length-1;l++)for(let j=0;j<6;j++){
    let a=seg[l],b=seg[l+1],x=j/6,z=(j+1)/6
    let mat=l==6?hot:l==7?core:l==8?brass:(j==0||j==5?black:(l==3&&j==2?0x4c3940:0x2b2430))
    f.quad(panel(a,x),panel(a,z),panel(b,z),panel(b,x),mat,x*.31,a,z*.31,b)
   }
   for(let k of [.24,.7]){
    for(let l=2;l<9;l++){
     const a=panel(seg[l],k),b=panel(seg[l+1],k)
     f.bar(a,b,.014,.012,l==7?gold:steel,4)
    }
   }
  }
  f.loft([0,.23,.5,.74,.96,1].map(t=>[at(i,t),.18*(1.-t)+.022,.2*(1-t)+.014]),black,7)
  for(let j=0;j<(i==0?6:4);j++){
   let t=i==0?j*.147:j*.215+.055,sc=(1-t*.52)*(i==0?1:.65)
   let a=point(t,0,.048),b=point(Math.min(t+(i==0?.34:.31),1.05),0,.04)
   f.plate(a,b,.32*sc,.175*sc,i==0?steel:gun,gold)
   f.bar(point(t,0,.208*sc),point(t+.178,0,.19*sc),.045*sc,.024*sc,j%3==1?core:hot,5)
   if(i&&j>=1)glow(hand,point(t+.1,0,.217*sc),0xff4e06,.76)
   if(i&&j==3)glow(hand,point(.88,0,.07),0xff5c0b,1.18,.82)
   if(i==0)f.plate(point(t,0,.14),point(t+.39,.18,.34),.17*sc,.09*sc,gun,gold)
  }
  f.plate(point(.7),point(1.06),.12,.104,steel,gold)
  f.bar(point(.64,.012,.098),point(1,.012,.032),.036,.006,hot)
 }
 f.mesh(hand)
 glow(hand,[.19,.13,.23],hot,1)
 return {arm,hand}
}export function dragon(parent){
 const root=group(parent),body=new Hull(),wings=[],tail=[],feet=[]
 body.loft([[ [0,.35,-2.1],.32,.37],[[0,.14,-1.18],.76,.74],[[0,0,-.48],.8,.79],[[0,-.03,.49],.63,.56],[[0,-.04,1.49],.37,.38]],black,12)
 const neck=group(root,0,.21,-1.17),n=new Hull()
 for(let j=0;j<6;j++){
  const p=[0,j*.14,-j*.37]
  const r=.46-j*.033
  armor(n,p,[0,p[1]+.17,p[2]-.47],r,r*1.12,steel)
  n.plate([0,p[1]+r,p[2]-.2],[0,p[1]+r+.48,p[2]+.42],r*.4,.13,gun,gold)
  for(let s of [-1,1])n.plate([s*r*.81,p[1]+.12,p[2]-.33],[s*r*1.28,p[1]+.38,p[2]+.26],.13,.13,gun,brass)
 }
 n.mesh(neck)
 const head=group(neck,0,.86,-2.25),skull=new Hull()
 skull.loft([[[0,0,.31],.32,.32],[[0,.13,-.19],.53,.41],[[0,.06,-.67],.41,.25],[[0,.03,-1.2],.34,.19],[[0,.03,-1.37],.23,.135,brass]],gun,8)
 skull.plate([0,.44,-.06],[0,.15,-1.36],.41,.17,steel,gold)
 skull.plate([0,.37,-.44],[0,.94,.55],.17,.15,gun,gold)
 for(let s of [-1,1]){
  const at=(x,y,z)=>[s*x,y,z]
  skull.plate(at(.42,.22,-.45),at(.83,.47,.72),.19,.16,steel,gold)
  skull.bar(at(.44,.155,-.59),at(.52,.203,-.19),.053,.079,core)
  skull.plate(at(.32,.24,-.75),at(.63,.54,.02),.12,.11,brass,gold)
  skull.plate(at(.37,-.06,-.65),at(.72,.06,.47),.19,.125,steel,gold)
  skull.loft([[at(.33,.33,-.32),.213],[at(.49,.6,.08),.17,undefined,brass],[at(.52,.65,.16),.165,undefined,hot],[at(.56,.71,.23),.16,undefined,gold],[at(.76,.99,.68),.092],[at(1.08,1.45,1.21),.003,undefined,gold]],gun,7)
  skull.plate(at(.244,.073,-1.29),at(.37,.16,-.92),.065,.037,black,gold)
  skull.bar(at(.33,.01,-1.18),at(.41,.082,-.68),.021,.035,hot)
  skull.plate(at(.26,.32,-.28),at(.36,1.02,.8),.14,.14,gun,steel)
  glow(head,at(.48,.172,-.57),hot,.78)
  for(let j=0;j<5;j++)skull.bar(at(.3,-.04,-1.19+j*.11),at(.318,-.2,-1.14+j*.11),.047,.002,gold,5)
 }
 skull.mesh(head)
 const jaw=group(head,0,-.143,-.27),chin=new Hull()
 chin.bar([0,0,0],[0,0,-1.07],.28,.19,steel,6,.4)
 chin.bar([0,.082,0],[0,.081,-1.04],.19,.2,hot,6,.44);chin.mesh(jaw)
 const mouth=group(head,0,-.09,-1.45)
 for(let s of [-1,1]){
  const side=group(root);side.scale.x=s
  const w=dragonWing(side);wings.push(w)
  const a=(x,y,z)=>[s*x,y,z]
  for(let j=0;j<6;j++){
   let z=j*.36-1.45,r=j<3?.61:.49
   body.plate(a(r*.67,r*.77,z),a(r*1.56,r*.75+.12,z+.78),.26,.145,j%2?steel:gun,gold)
   body.bar(a(r*.68,r*.94,z),a(r*1.38,r*.84+.14,z+.62),.037,.014,hot)
  }
  motor(body,root,.66*s,.22,1.52,.27)
  motor(body,root,.96*s,.34,.9,.2)
  for(let j=0;j<2;j++){
   const g=group(side,.46,-.14,j?.6:-1.14),leg=new Hull();feet.push(g)
   const knee=[.64,-.33,j?.35:-.35],ankle=[.82,-.52,j?1.49:.74]
   armor(leg,[0,0,0],knee,.38,.39,steel)
   leg.joint(knee,.225,brass);
   const cap=vec(knee).add(V(.25,0,0));leg.bar(knee,cap,.172,.157,steel)
   leg.bar(cap,cap.clone().add(V(.018,0,0)),.104,.104,black)
   leg.bar(cap,cap.clone().add(V(.024,0,0)),.05,.05,hot);armor(leg,knee,ankle,.26,.21)
   leg.plate(knee,[.89,-.47,ankle[2]+.16],.18,.14,steel,brass)
   for(let k=-1;k<=1;k++){
    let a=[.89+k*.16,-.72,ankle[2]+.34]
    leg.bar(ankle,a,.115,.094,gun)
    leg.bar(ankle,[.87+k*.13,-.69,ankle[2]+.22],.116,.105,brass)
    leg.plate(a,[.91+k*.235,-1.11,ankle[2]+.66],.09,.09,gold,silver)
   }
   leg.mesh(g)
  }
 }
 for(let j=0;j<8;j++){
  const z=-1.49+j*.36,y=.77-.045*j
  body.plate([0,y,z],[0,y-.067,z+.72],.44-.02*j,.153,gun,gold)
  body.plate([0,y+.044,z],[0,y+.55-.045*j,z+.65],.136,.128,steel,gold)
  body.bar([0,y+.234,z+.07],[0,y+.47-.039*j,z+.54],.043,.016,hot)
 }
 body.mesh(root)
 let last=root
 for(let j=0;j<11;j++){
  const t=group(last,0,j?0:-.04,j?.396:1.21),tailPart=new Hull(),r=.415-j*.028
  armor(tailPart,[0,0,0],[0,0,.54],r,r,gun)
  tailPart.plate([0,r*.78,0],[0,r*1.8,.61],r*.48,r*.44,steel,gold)
  tailPart.bar([0,r*1.06,0],[0,r*1.59,.5],.04,.016,hot)
  for(let s of [-1,1])tailPart.plate([r*.7*s,r*.38,.05],[r*1.58*s,r*.59,.63],r*.4,r*.25,steel,brass)
  if(j==10){
   tailPart.plate([0,0,.21],[0,0,1.31],.38,.12,steel,gold)
   tailPart.bar([0,.12,.19],[0,.03,1.33],.065,.009,hot)
   for(let s of [-1,1])tailPart.plate([.09*s,0,.21],[.51*s,.08,.88],.15,.07,gun,brass)
  }
  tailPart.mesh(t);tail.push(t);last=t
 }
 return {root,mouth,wings,animate(t,bank,fire,boost,idle){
   let f=t*3.65
   root.position.y=Math.sin(f-.5)*.105
   neck.rotation.x=Math.sin(f-.85)*.036+.018*fire
   head.rotation.x=-.06+.064*Math.sin(t*2)
   head.rotation.y=bank*.39+Math.sin(t*1.7)*.08
   jaw.rotation.x=-fire*.33
   for(let i=0;i<2;i++){
    const {arm,hand}=wings[i]
    let beat=idle?.053*Math.sin(t*1.8):.206*Math.sin(f)
    arm.rotation.z=beat-.129-boost*.18
    arm.rotation.y=-boost*.25+.038*Math.cos(f)
    hand.rotation.z=(idle?.085:.202)*Math.sin((idle?t*1.8:f)-1.08)-.066+boost*.13
    hand.rotation.x=.09*Math.cos(f-.72)
   }
   feet.forEach((g,i)=>g.rotation.x=.11*Math.cos(t*3+i)+boost*.4)
   tail.forEach((g,i)=>{
    g.rotation.y=.046*Math.sin(t*2.5-i*.38)+bank*.145
    g.rotation.x=.026*Math.cos(t*3.6-i*.38)+.008
   })
 }}
}
// Enemy craft face positive Z. Share geometry and textures across all instances.
const templates=[]
function enemyTemplate(kind){
 const root=group(),h=new Hull()
 let ship=kind!=1
 if(ship){
  h.loft([[[0,0,-3.9],.71,.57],[[0,0,-3],1.32,.82],[[0,0,-1],1.4,1.01,steel],[[0,0,.36],1.19,.77],[[0,-.19,2.87],.68,.54],[[0,-.17,3.34],.55,.43,red],[[0,-.18,3.39],.39,.28,black],[[0,-.18,3.47],.32,.21,pink]],gun)
  h.plate([0,1,-2.2],[0,.61,2.36],.76,.54,black,red)
  h.plate([0,.68,-.7],[0,.9,-4.7],.84,.68,steel,red)
  for(let j=0;j<4;j++)h.bar([-.54,1.21-j*.056,-.58+j*.44],[.54,1.21-j*.056,-.58+j*.44],.055,.055,pink,5)
  h.bar([0,1,-2.77],[0,2.47,-3.5],.29,.04,red,5)
  for(let s of [-1,1]){
   let x=(a,y,z)=>[s*a,y,z]
   h.plate(x(.68,0,.27),x(5.37,.67,-3.05),1.77,.34,gun,red)
   h.plate(x(1,.27,-.28),x(5.1,1.1,-3.36),.86,.35,steel,brass)
   h.bar(x(.94,.12,1.43),x(5.11,.61,-2.86),.08,.03,pink,5)
   h.plate(x(.54,.07,-1.56),x(1.05,-.18,3.66),.66,.62,gun,red)
   for(let j=0;j<3;j++)h.plate(x(1.28,.28,-2+j),x(1.58,.02,.53+j),.31,.31,j==1?red:steel,black)
   h.plate(x(3.62,.27,-2.18),x(4.21,2.5,-3.8),.64,.18,red,steel,[1,0,0])
   h.plate(x(3.46,.46,-1.11),x(4.73,-1.27,-2.64),.64,.15,steel,red,[1,0,0])
   motor(h,root,2.82*s,.1,1.36,.77,pink)
   h.bar(x(2.82,.09,1.42),x(2.82,.09,1.56),.25,.238,'#fff1dd')
   h.bar(x(3.1,-.36,.32),x(3.1,-.47,2.92),.175,.127,steel)
   h.bar(x(3.1,-.47,2.51),x(3.1,-.47,2.85),.171,.168,red)
   motor(h,root,1.1*s,-.79,1.38,.34,pink)
   h.bar(x(.22,.59,2.28),x(.87,.5,1.76),.12,.079,pink)
   glow(root,x(.64,.62,2.1),pink,1.58)
   glow(root,x(2.83,.1,1.66),pink,5,.5)
  }
  glow(root,[0,-.18,3.65],pink,2.6)
  if(kind===2){
   for(let s of [-1,1]){
    let x=(a,y,z)=>[s*a,y,z]
    h.plate(x(.7,.5,-.55),x(2.25,2.53,-3.6),.7,.47,steel,brass)
    h.plate(x(.9,-.13,-.2),x(2.34,-2.52,-1.7),.6,.38,red,steel)
    h.plate(x(2.76,.81,-1.85),x(3.18,.73,2.21),.88,.48,red,gun)
    for(let j=0;j<3;j++){
     h.plate(x(2.4+.33*j,.98,-2.21),x(2.7+.33*j,1.14,1.33),.185,.14,steel,brass)
     h.bar(x(3.44+.17*j,.37*j-.41,.16),x(3.64+.17*j,.37*j-.41,1.78),.102,.128,steel)
    }
    h.plate(x(2.15,.09,-2.76),x(5.97,1.14,-.37),.78,.35,black,brass)
    h.plate(x(4.52,.39,-1.27),x(5.39,.52,1.83),.42,.31,red,steel)
    h.bar(x(1.59,-.35,1.1),x(1.53,-.35,3.14),.223,.177,steel)
    h.bar(x(1.53,-.35,3.12),x(1.53,-.35,3.2),.144,.143,pink)
   }
   h.plate([0,-.58,-.3],[0,-1.39,2.63],.99,.41,red,steel)
  }
 }else{
  h.loft([[[0,.3,-3.45],.04],[[0,.31,-2.3],.39],[[0,.07,.11],.88,.75],[[0,.1,1.37],.58,.63,red],[[0,-.03,1.99],.22,.27]],black)
  h.plate([0,.5,.88],[0,1.79,-1.66],.48,.36,red,gun)
  for(let s of [-1,1]){
   let x=(a,y,z)=>[s*a,y,z],w=group(root,.5*s,.24,.02);w.name='w'+s
   h.loft([[x(.31,.32,.93),.29],[x(.71,.79,.75),.2,undefined,red],[x(.95,1.54,.24),.088],[x(.98,1.86,.11),.01,undefined,brass]],gun,6)
   h.bar(x(.14,.24,1.99),x(.49,.44,1.67),.123,.089,pink)
   h.plate(x(.43,.03,1.47),x(.27,-.75,1.87),.25,.16,brass,gun)
   glow(root,x(.32,.33,2),pink,2.36,.93)
   for(let i=0;i<3;i++){
    let k=x(.98+i*.11,-.56,.81-i*.65)
    h.bar(x(.41,0,.23-i*.5),k,.28,.18,red,6)
    h.plate(k,x(1.13+i*.21,-1.36,1.48-i*.47),.15,.18,gun,brass)
   }
   const wing=new Hull()
   const f=[x(0,0,0),x(1.84,1.36,.48),x(3.31,1.23,.07),x(5.48,1.8,-1.05),x(3.1,-.39,-1.91),x(1.93,-.96,-2.33),x(.65,-.72,-2.58),x(-.36,-.19,-1.46)]
   let mid=vec(f[1])
   for(let i=0;i<f.length;i++){
    if(i<3){
     wing.plate(f[i],mix(f[i],f[i+1],1.23),.42,.284,gun,red)
     wing.plate(f[i+1],vec(f[i+1]).add(V(s*.58,1,-.68)),.22,.145,red,black)
    }
    if(i==1||i==2)continue
    let a=vec(f[i]),b=vec(f[(i+1)%f.length])
    let prev=a
    for(let j=1;j<=6;j++){
     let q=mix(a,b,j/6).lerp(mid,.2*Math.sin(j*Math.PI/6))
     wing.tri(mid,prev,q,j==1||j==6?0x59112d:0xb41939)
     wing.bar(prev,q,.047,.041,pink,4)
     prev=q
    }
    wing.plate(mid,a,.15,.18,black,red)
    wing.bar(mid.clone().add(V(0,0,.22)),a,.05,.02,pink,4)
   }
   wing.mesh(w)
  }
  glow(root,[0,.16,1.98],0xff0c26,3.7)
 }
 h.mesh(root)
 return root
}
export function enemy(kind){
 if(!templates[kind])templates[kind]=enemyTemplate(kind)
 let model=templates[kind].clone(),wings=[model.getObjectByName("w1"),model.getObjectByName("w-1")]
 let size=kind==2?1.54:kind==1?.82:1
 model.scale.setScalar(size)
 return {model,size,wings}
}
export const drops=['#4bffba','#52cdff','#ffb535','#cf8bff']
export function crystal(parent,k){
 const g=group(parent),h=new Hull(),c=drops[k]
 h.loft([[[0,-1.35,0],.03],[[0,-.27,0],.72],[[0,.23,0],.87,undefined,'#f6ffff'],[[0,1.36,0],.02]],c,5,[0,0,1])
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5
  let f=t=>[Math.sin(t)*1.35,Math.cos(t)*1.67,0]
  h.bar(f(a),f(a+Math.PI*.5),.1,.088,gold,5)
  h.bar(f(a),f(a+.4),.13,.053,c,5)
 }
 h.mesh(g);glow(g,[0,0,0],c,6.8);glow(g,[0,0,0],c,8,.64)
 return g
}
function island(seed){
 let g=group(),r=rng(seed),h=new Hull()
 const rock=0x202133
 for(let i=0;i<36;i++){
  let a=r()*6.28,d=r()**.67*8.7,x=Math.cos(a)*d,z=Math.sin(a)*d,w=1.12+2.21*r(),l=(16-d)*(.77+r())
  h.loft([[[x*.47,-l,z*.58],.08],[[x*.95,-l*.38,z],w*.68],[[x,.3,z],w],[[x,r()*3+.65,z],w*.7,undefined,steel]],i%3?rock:gun,6,[0,0,1])
 }
 for(let i=0;i<26;i++){
  let a=r()*6.28,d=i?r()**.46*8:0,x=Math.sin(a)*d,z=Math.cos(a)*d,k=(10-d)*(.55+r()),w=r()*.75+.41
  if(!i){k=18;w=1.56}
  const p=(y)=>[x,y,z]
  h.loft([[p(0),w*1.4],[p(k*.69),w],[p(k*.74),w*1.15,undefined,brass],[p(k*.81),w],[p(k),w*.75,undefined,black],[p(k+.15),w,undefined,gold],[p(k*1.54),.01]],rock,6,[0,0,1])
  for(let j=0;j<4;j++){
   let dir=Math.PI*.5*j,dx=Math.cos(dir)*w,dz=Math.sin(dir)*w
   h.bar([x+dx,.1,z+dz],[x+dx*.74,k*1.28,z+dz*.74],w*.29,.03,black,5)
   h.bar([x+dx*.93,k*.58,z+dz*.93],[x+dx*.9,k*.72,z+dz*.9],.067,.055,'#ffcf69',4)
  }
 }
 for(let i=0;i<28;i++){
  let x=r()*38-19,y=-1-r()*24,z=r()*16-8
  h.bar([x,y,z],[x+.24,y+r()*2,z],.05,.74*r(),gun,5)
 }
 for(let i=0;i<80;i++){
  let a=i*Math.PI/40,p=a=>[Math.sin(a)*12,7+Math.cos(a)*12,-3]
  h.bar(p(a),p(a+Math.PI/40),.167,.162,brass,6)
  if(i%5==0)h.joint(p(a),.37,gold)
 }
 h.mesh(g);return g
}
export function islands(scene){
 let base=island(801),list=[]
 for(let [x,y,z,s] of [[-223,-52,-362,3.63],[245,-76,-379,2.28],[-137,-55,-464,1.46],[104,-80,-513,1.25],[325,-43,76,2.8],[-313,-56,207,3.7],[165,-34,389,2.9],[-89,-29,465,1.9]]){
  let obj=base.clone();obj.scale.setScalar(s);obj.rotation.y=x*.101;scene.add(obj)
  list.push({obj,p:V(x,y,z)})
 }
 return (pos)=>{
  for(let {obj,p} of list){
   let v=obj.position.copy(p).sub(pos)
   for(let k of ['x','z'])v[k]-=Math.round(v[k]/1200)*1200
   let d=v.length()
   obj.visible=d<644&&d>158
   obj.scale.y=obj.scale.x*Math.min(1,(d-158)/80,(644-d)/64)
  }
 }
}