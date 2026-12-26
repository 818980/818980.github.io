import * as T from "three"
export function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296}
function noise3(){
 const N=128, a=new Float32Array(N**3), rand=rng(395928)
 let total=0
 for(let k=4;k<=N;k*=2){
  const grid=Float32Array.from({length:k**3},rand), amp=(4/k)**.82, mask=k-1
  total+=amp
  let f=[],g=[],b=[]
  for(let i=0;i<N;i++){
   const u=i*k/N,t=u%1; f.push(t*t*(3-2*t));g.push(u|0);b.push((1+(u|0))&mask)
  }
  for(let z=0,p=0;z<N;z++)for(let y=0;y<N;y++){
   const y0=g[y]*k,y1=b[y]*k,z0=g[z]*k*k,z1=b[z]*k*k
   for(let x=0;x<N;x++,p++){
    let i=g[x],j=b[x],s=f[x],t=f[y],r=f[z]
    a[p]+=amp*((1-r)*((1-t)*((1-s)*grid[i+y0+z0]+s*grid[j+y0+z0])+t*((1-s)*grid[i+y1+z0]+s*grid[j+y1+z0]))+
     r*((1-t)*((1-s)*grid[i+y0+z1]+s*grid[j+y0+z1])+t*((1-s)*grid[i+y1+z1]+s*grid[j+y1+z1])))
   }
  }
 }
 const tex=new T.Data3DTexture(Uint8Array.from(a,v=>Math.min(255,Math.max(0,128+(v/total-.5)*390))),N,N,N)
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.format=T.RedFormat;tex.needsUpdate=true
 return tex
}
export const sun=new T.Vector3(.46,.13,-1).normalize()
export function sky(renderer,scene){
 const target=new T.WebGLRenderTarget(32,32,{depthBuffer:false})
 const screen=new T.Scene(),cam=new T.Camera()
 const u={field:{value:noise3()},sun:{value:sun},world:{value:new T.Vector3()},rot:{value:new T.Matrix3()},lens:{value:new T.Vector2()},steps:{value:80},wind:{value:0}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:u,depthTest:false,depthWrite:false,vertexShader:`
 varying vec2 v;
 void main(){v=position.xy;gl_Position=vec4(v,0.,1.);}
 `,fragmentShader:`
 precision highp sampler3D;
 uniform sampler3D field;
 uniform vec3 world,sun;
 uniform mat3 rot;
 uniform vec2 lens;
 uniform float steps,wind;
 varying vec2 v;
 float n(vec3 p){return texture(field,p).r;}
 float base(vec3 p){
  float h=p.y;
  float main=n(p*vec3(.00115,.00165,.00115)+vec3(.21,.33,.48));
  float bottom=.44-smoothstep(-195.,-36.,h)*.44;
  float top=.27*smoothstep(-100.,110.,h);
  float high=.18*smoothstep(185.,340.,h);
  return main-.626+bottom-top+high;
 }
 float cloud(vec3 p){
  float b=base(p);
  if(b<-.17)return b;
  float d=n(p*.0046+vec3(wind,0.,.31))-.5;
  d+=.42*(n(p.zxy*.015+vec3(.1,wind,0.))-.5);
  return b+.39*d+.056*(n(p*.048)-.52);
 }
 float light(vec3 p){
  float d=max(0.,cloud(p+sun*6.))*5.5;
  d+=max(0.,cloud(p+sun*18.))*6.;
  d+=max(0.,base(p+sun*43.))*9.;
  d+=max(0.,base(p+sun*90.))*7.;
  return exp(-d);
 }
 void main(){
  vec3 rd=normalize(rot*vec3(v*lens,-1.));
  float mu=clamp(dot(rd,sun),0.,1.);
  float a=1.-mu;
  float hor=exp(-max(rd.y,0.)*5.);
  vec3 bg=mix(vec3(.003,.055,.275),vec3(.12,.425,.79),hor);
  bg+=vec3(.019,.024,.033)*exp(-a*8.)+vec3(.44,.36,.21)*exp(-a*95.);
  bg+=vec3(1.,.96,.74)*(exp(-a*4800.)*2.);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 col=vec3(0.);
  float tr=1.;
  float dist=12.;
  float sunlight=0.;
  for(int i=0;i<160;i++){
   if(float(i)>=steps||tr<.015||dist>1450.)break;
   float ds=(3.6+dist*.025)*92./steps;
   float t=dist+ds*jitter;
   vec3 p=world+rd*t;
   float dens=cloud(p);
   dens=mix(dens,.35,1.-smoothstep(-305.,-145.,p.y));
   dens-=.23*(1.-smoothstep(25.,130.,t));
   if(dens>0.){
    float l=light(p);
    float silver=pow(mu,10.)*.78;
    float bright=clamp((p.y+150.)/310.,0.,1.);
    vec3 ambient=mix(vec3(.044,.113,.215),vec3(.26,.45,.73),bright);
    vec3 lit=ambient+(vec3(.84,.77,.655)+silver*vec3(1.,.79,.51))*l;
    lit+=vec3(.05,.065,.098)*exp(-max(dens,0.)*12.);
    float haze=1.-exp(-t*.00062);
    lit=mix(lit,bg,haze*.81);
    float opacity=1.-exp(-dens*ds*.34*smoothstep(14.,65.,t));
    col+=tr*opacity*lit;
    tr*=1.-opacity;
   }
   if(mu>.12&&t<650.){
    vec3 q=p+sun*(max(0.,(126.-p.y))/sun.y);
    float s=n(q*.0013)-.51+.29*(n(q*.009)-.5);
    sunlight+=ds*tr*(1.-smoothstep(-.06,.065,s))*.00135;
   }
   dist+=ds;
  }
  col+=tr*bg;
  col+=vec3(1.,.861,.633)*sunlight*(.015+.49*mu*mu);
  col+=vec3(1.,.78,.54)*(.035*exp(-a*13.)+.245*exp(-a*165.)+1.2*exp(-a*2900.));
  col=pow(clamp(col,0.,1.),vec3(1.32,1.28,1.09));
  gl_FragColor=vec4(col,1.);
 }
 `}))
 quad.frustumCulled=false;screen.add(quad)
 scene.background=target.texture
 const pass=function(camera,pos,time,w,h,quality){
  const k=Math.min([.47,.68,.92][quality],[470,780,1130][quality]/h)
  target.setSize(Math.floor(w*k),Math.floor(h*k))
  u.steps.value=[48,82,124][quality]
  u.rot.value.setFromMatrix4(camera.matrixWorld)
  const scale=Math.tan(camera.fov*Math.PI/360)
  u.lens.value.set(scale*camera.aspect,scale)
  u.world.value.copy(pos).multiplyScalar(.47)
  u.world.value.x+=time*.53
  u.world.value.y=pos.y*.68
  u.wind.value=time*.001
  renderer.setRenderTarget(target);renderer.render(screen,cam);renderer.setRenderTarget(null)
 }
 pass.texture=target.texture
 return pass
}