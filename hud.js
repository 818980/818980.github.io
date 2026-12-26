import {drops} from './model'
const TAU=Math.PI*2,white='#fffef6',gold='#ffd58b',ink='#081628',blue='#72e7ff'
const pad=n=>(''+n).padStart(2,'0'),time=n=>pad(Math.floor(n/60))+':'+pad(Math.floor(n)%60)
const upgrade=[
 ['力量','主炮和技能伤害 +32%','M-16 15L-9 4L-14 0L-10 -4L-5 0L10 -16L18 -18L16 -9L1 6L5 10L1 14L-4 9Z'],
 ['闪避','受击概率降低 12%','M-17 -11L-5 0L-17 11L-6 11L5 0L-6 -11ZM-1 -11L10 0L-1 11L8 11L19 0L8 -11Z'],
 ['防御力','护甲 +26，降低所受伤害','M0 -18L15 -12L13 4L9 11L0 18L-9 11L-13 4L-15 -12ZM0 -12L0 11L8 4L10 -8Z'],
 ['射速','主炮射速 +23%','M2 -18L-14 3L-3 3L-9 19L14 -5L2 -5L12 -18Z'],
 ['多重散射','每轮额外发射 1 枚炮弹','M-16 -10L-17 2L-13 -1L-4 10L-11 -4L-7 -6ZM0 -18L-6 -8L-2 -8L0 12L2 -8L6 -8ZM16 -10L17 2L13 -1L4 10L11 -4L7 -6Z'],
 ['生命值','生命上限与当前生命 +320','M-5 -16H5V-5H16V5H5V16H-5V5H-16V-5H-5Z']
]
export function interfaceHUD(canvas,s){
 const c=canvas.getContext('2d')
 let w,h,u,px,W,H,cx,buttons=[],mx=-1,my=-1,small=false
 canvas.addEventListener('pointermove',e=>{mx=e.clientX/u;my=e.clientY/u})
 function resize(a,b){
  W=a;H=b;px=Math.min(devicePixelRatio,2)
  canvas.width=Math.round(a*px);canvas.height=Math.round(b*px)
  u=Math.min(a/1410,b/840)*1.015
  if(a/b<1.25)u=Math.max(u,a/1030)
  if(a/b<.85)u=a/820
  w=a/u;h=b/u;cx=w/2;small=w<1250
  c.setTransform(px*u,0,0,px*u,0,0);c.lineJoin='round'
 }
 function click(x,y){return buttons.find(b=>Math.abs(b.x-x/u)<=b.w/2&&Math.abs(b.y-y/u)<=b.h/2)?.id}
 function area(id,x,y,a,b){
  buttons.push({id,x,y,w:a,h:b});return Math.abs(mx-x)<=a/2&&Math.abs(my-y)<=b/2
 }
 function rect(x,y,a,b,k){c.fillStyle=k;c.fillRect(x,y,a,b)}
 function line(arr,color,l=1,fill){
  c.beginPath();c.moveTo(arr[0],arr[1])
  for(let i=2;i<arr.length;i+=2)c.lineTo(arr[i],arr[i+1])
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(color){c.strokeStyle=color;c.lineWidth=l;c.stroke()}
 }
 const poly=(a,k,b,l=1)=>line(a,b,l,k)
 function circle(x,y,r,k,l=1,fill,start=0,end=TAU){
  c.beginPath();c.arc(x,y,r,start,end)
  if(fill){c.fillStyle=fill;c.fill()}
  if(k){c.strokeStyle=k;c.lineWidth=l;c.stroke()}
 }
 function path(d,col,st,l=1){
  const p=new Path2D(d)
  if(col){c.fillStyle=col;c.fill(p,'evenodd')}
  if(st){c.lineWidth=l;c.strokeStyle=st;c.stroke(p)}
 }
 function txt(a,x,y,n=16,k=white,align='center',weight=500){
  c.font=weight+' '+n+'px Bahnschrift,"Microsoft YaHei",sans-serif';c.fillStyle=k;c.textAlign=align;c.textBaseline='middle';c.fillText(a,x,y)
 }
 function at(x,y,fn,scale=1,rot=0){c.save();c.translate(x,y);c.scale(scale,scale);if(rot)c.rotate(rot);fn();c.restore()}
 function shadow(col='#061020',n=5){c.shadowBlur=n*u*px;c.shadowColor=col}
 function grad(x,y,x1,y1,...cols){let g=c.createLinearGradient(x,y,x1,y1);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g}
 function box(x,y,a,b,cut,k,edge,l=1){poly([x+cut,y,x+a,y,x+a,y+b-cut,x+a-cut,y+b,x,y+b,x,y+cut],k,edge,l)}
 function gem(x,y,r,k,edge,l){poly([x,y-r,x+r,y,x,y+r,x-r,y],k,edge,l)}
 function hex(x,y,r,k,b,l=1){
  let a=[]
  for(let i=0;i<6;i++){let j=i*TAU/6;a.push(x+r*Math.sin(j),y-r*Math.cos(j))}
  poly(a,k,b,l)
 }
 function emblem(){
  hex(0,0,44,'#071420ed',gold,1.35);hex(0,0,39,grad(0,-41,0,39,'#4b3421','#101925','#253340'),'#b98449',1.25)
  path('M-25 -23L-4 -14L7 -16L5 -22L18 -12L19 -7L30 0L25 7L19 3L10 4L16 1L6 -3L-2 -1L5 0L-3 5L-1 10L11 17L3 27L-11 20L-21 8L-11 11L-25 -3L-13 0L-26 -13L-7 -8Z',grad(0,-20,0,28,'#fff2b0','#ffc36c','#d57935'))
  path('M2 -10L14 -9L12 -5ZM-13 4L-6 12L3 15L-8 9Z',ink)
  path('M9 6L21 7L15 10ZM-8 21L4 25L2 30Z',gold)
  for(let i of [-1,1])poly([i*39,11,i*47,-1,i*45,9,i*39,19],gold)
 }
 function status(){
  let x=111,y=38
  poly([45,22,357,22,383,45,358,87,57,87],grad(57,25,370,25,'#081625c9','#081b2db5','#09152300'))
  at(65,62,emblem)
  shadow();txt('烬 翼',x,y,23,white,'left',700)
  txt('LV. '+pad(s.wave),x+66,y+2,15,gold,'left',600)
  txt(s.hp,x+192,y+2,20,white,'right',600);txt('/ '+s.maxHP,x+196,y+3,15,'#d6e0e8','left')
  shadow('transparent',0)
  for(let i=0;i<2;i++){
   const v=i?s.boost/100:s.hp/s.maxHP,a=i?204:248,b=i?7:13,z=i?72:53
   at(x,z,()=>{
    c.transform(1,0,-.43,1,0,0)
    rect(0,0,a,b,'#071220');rect(1,1,a-2,b-2,'#333641')
    const col=i?grad(0,0,a,0,'#429fd8','#90f7ff'):grad(0,0,a,0,'#ff6021','#ffae39','#ffe08a')
    rect(1,1,(a-2)*v,b-2,col)
    rect(1,1,(a-2)*v,1,'#ffffffa0')
    if(i==0)for(let j=1;j<12;j++)rect(a*j/12,0,1.7,b,'#0f1520b8')
   })
  }
  at(328,76,()=>path('M-7 -4H1L-2 1L1 1L-6 7L-4 2L-9 2Z',blue))
  let by=118
  for(let i=1;i<=3;i++)if(s.buffs[i]){
   box(28,by-15,157,31,6,'#081623be',drops[i])
   txt(['','离子护盾','火力过载','极速连射'][i],42,by,15,drops[i],'left',600)
   txt(Math.ceil(s.buffs[i])+'s',168,by+1,16,white,'right');by+=37
  }
 }
 function header(){
  rect(0,0,w,175,grad(0,0,0,175,'#020b19b8','#03102639','#03102600'))
  rect(0,h-183,w,183,grad(0,h-183,0,h,'#000b1800','#05132245','#010914bd'))
  at(0,0,status,small?.77:1)
  at(cx,0,()=>{
   poly([-194,0,194,0,117,61,67,61,55,67,-55,67,-67,61,-117,61],grad(0,0,0,67,'#051220bb','#07182580'))
   for(let v of [-1,1]){
    line([v*195,0,v*117,61,v*67,61,v*55,67,0,67],'#ead6a987',1.1)
    for(let k=0;k<3;k++){
     let x=70+10*k
     poly([v*x,31,v*(x+21),31,v*(x+17),34,v*(x+3),34],k==0?gold:'#f9d79388')
    }
    gem(v*61,32,2.8,gold)
   }
   shadow();txt(time(s.clock),0,34,35,white,'center',600)
   shadow('#021329',7);txt('第 '+pad(s.wave)+' 波',-13,85,16,white,'right',600)
   txt('强化  '+time(Math.ceil(300*s.wave-s.clock)),12,85,15,'#ffdda0','left',600)
   line([0,77,0,92],'#fff2',1.5)
   shadow('transparent',0)
   gem(0,67,4.5,gold);gem(0,67,2,ink)
  },small?.81:1)
  at(w,0,()=>{
   shadow()
   at(-311,47,()=>{
    circle(0,0,11.5,gold,1.8);gem(0,0,4,gold)
    for(let k=0;k<4;k++){line([0,-16,0,-8],gold,2);c.rotate(Math.PI/2)}
   })
   txt('击落',-284,47,17,white,'left',600)
   txt(pad(s.kills),-233,48,28,gold,'left',600)
   line([-158,34,-158,63],'#faf9e475',1)
   shadow('transparent',0)
   for(let [x,id] of [[-111,'mute'],[-49,'pause']]){
    let hover=area(id,w+x*(small?.8:1),48*(small?.8:1),46,46)
    circle(x,48,22,hover?gold:'#e7eef78a',1.2,hover?'#27394bcc':'#08172c83')
    at(x,48,()=>{
     if(id=='pause'){rect(-7,-9,4.8,18,white);rect(2.2,-9,4.8,18,white)}
     else{
      path('M-11 -4H-7L-1 -10V10L-7 4H-11Z',white)
      path(s.muted?'M4 -5L12 5M4 5L12 -5':'M3 -5Q9 0 3 5M6 -8Q16 0 6 8',null,white,2)
     }
    })
   }
  },small?.8:1)
 }
 function radar(t){
  const x=112,y=h-112,R=76
  at(x,y,()=>{
   circle(0,0,R+6,'#ffdd9273',1,'#0313289f')
   circle(0,0,R+2,'#bcd8f5a1',1)
   circle(0,0,R*.67,'#bcd8f554');circle(0,0,R*.34,'#bcd8f53f')
   for(let k=0;k<60;k++){
    let a=k*TAU/60,si=Math.sin(a),co=Math.cos(a)
    line([si*(R-(k%5?1:5)),co*(R-(k%5?1:5)),si*(R+1),co*(R+1)],k%5?'#cde3f390':gold,1.3)
   }
   for(let i of [-1,1]){
    line([0,0,i*49,-57],'#ffc57464');line([0,0,i*R,0],'#99d5f44a');line([0,0,0,i*R],'#99d5f44a')
   }
   circle(0,0,R-2,null,0,grad(0,0,0,-R,'#ebac5940','#f4bd6609'),-2.28,-.86)
   let a=t*.88
   circle(0,0,R-3,null,0,'#82e0ff13',a-.73,a)
   line([0,0,Math.cos(a)*(R-3),Math.sin(a)*(R-3)],'#93d9fb70')
   for(let e of [...s.enemies,...s.drops]){
    if(e.dead)continue
    let p=e.p,x=p.x*Math.cos(s.yaw)-p.z*Math.sin(s.yaw),z=p.z*Math.cos(s.yaw)+p.x*Math.sin(s.yaw)
    let q=66/Math.max(123,Math.hypot(x,z))
    if(e.k!==undefined)gem(x*q,z*q,4,drops[e.k])
    else at(x*q,z*q,()=>poly([0,-5,4,3,0,2,-4,3],'#ff4e54','#ffc1a9',.8),1,Math.atan2(-x,z))
   }
   poly([0,-10,7,8,0,5,-7,8],white,gold,1)
   poly([-5,-86,0,-80,5,-86],gold)
   for(let i of [0,1,2,3]){
    let a=i*Math.PI/2+.785;circle(0,0,82,gold,2.2,null,a-.22,a+.22)
   }
   if(!small){
    shadow()
    txt('航速',105,22,14,'#e1ebf5','left');txt(Math.round(s.speed*3.6),105,51,27,white,'left',600)
    txt('km/h',161,54,14,'#d1e3f3','left')
    line([104,7,187,7],'#f2d59f8a')
   }
  },small?.9:1)
 }
 function icon(i){
  const k=['#ff841c','#65c4ff','#ff6e4c','#61f7ee'][i]
  shadow(k,11)
  const g=grad(-12,16,9,-18,k,white)
  if(i==0){
   path('M-6 20C-25 13 -16 -2 -11 -5Q-13 0 -9 3C-11 -6 1 -9 -3 -22Q8 -17 7 -5Q13 -8 11 -14C23 0 19 16 6 20C12 10 5 4 1 1Q2 10 -6 12Z',grad(0,-22,0,20,'#ffbd50','#ff701b','#ff320b'))
   path('M2 21C-8 20 -12 14 -8 7Q-6 12 -4 9Q3 0 2 -7C20 11 9 21 2 21Z',g)
  }else if(i==1){
   path('M5 -22L-17 4L-3 3L-10 22L16 -6L2 -5L13 -22Z',g)
   path('M-5 -19L-18 -5L-13 -5L-20 9M17 -13L12 -9M18 0L11 9L15 9L2 20',null,k,1.6)
  }else if(i==2){
   for(let j of [-1,1,0]){
    at(j*9,Math.abs(j)*6,()=>{path('M0 -21Q-6 -14 -4 -3L-8 6L-2 3H3L8 6L4 -3Q5 -14 0 -21M0 -14L2 -9H-2Z',g)
    path('M-2 5L0 20L2 5Z',k)},j==0?1:.76,.51+j*.18)
   }
  }else{
   path('M-22 -8L4 -18L-8 -3L-14 0L-7 -10ZM-16 6L13 -10L-4 11L-13 15L1 0ZM-4 18L23 -7L16 10L11 13L12 7Z',g)
  }
  shadow('transparent',0)
 }
 function skills(){
  let colors=['#ffad48','#78c8ff','#ff8669','#75f3f2']
  for(let i=0;i<4;i++){
   let x=w-(small?290:365)+i*(small?76:96),y=h-100
   let hover=area(['shoot','q','e','boost'][i],x,y,small?74:83,98)
   let cd=[0,s.q,s.e,s.dash][i],k=colors[i],cool=cd>0
   at(x,y,()=>{
    hex(0,0,46,'#05101de8',hover?white:'#d2e0e580',1.3)
    hex(0,0,42,grad(0,-40,0,40,'#06111f','#0e1725',k+'40'),k,1.6)
    hex(0,0,37,'#18263720',k+'4e')
    at(0,-3,()=>icon(i))
    if(cool){
     hex(0,0,42,'#06111fbc')
     txt(Math.ceil(cd),0,0,26,white,'center',700)
     circle(0,0,32,k,2,null,-1.57,TAU*(1-cd/[1,9,15,2.6][i])-1.57)
    }
    const label=['左键','Q','E','SHIFT'][i],b=i==3?51:i==0?42:30
    if(!s.touch){
     box(-b/2,24,b,21,4,'#0a1420','#d7e1e8a6')
     txt(label,0,35,i==0?12:14,white,'center',600)
    }
    shadow();txt(['熔火炮','连锁雷击','追踪弹','冲刺'][i],0,64,15,white,'center',600)
   },(small?.83:1)*(hover?1.05:1))
  }
 }
 function marker(t,project){
  for(let e of s.enemies){
   if(e.dead)continue
   let q=project(e.p)
   if(!q.visible)continue
   let z=Math.min(1.52,82*e.size/(18+e.p.length()))
   let x=q.x*w,y=q.y*h-(e.kind==1?36:29)*z-11,a=36+z*24
   if(y<8)continue
   rect(x-a/2-1,y-1,a+2,6,'#31131ad9')
   rect(x-a/2,y,a*e.hp/e.max,3.7,e.impact>0?'#ffffff':'#ff4742')
   rect(x-a/2,y,a*e.hp/e.max,1,'#ffae8a')
   if(e==s.lock){
    for(let sign of [-1,1])line([x+sign*(a*.5+5),y-4,x+sign*(a*.5+10),y-4,x+sign*(a*.5+10),y+9],gold,2)
   }
  }
  for(let d of s.drops){
   let q=project(d.p);if(!q.visible)continue
   let x=q.x*w,y=q.y*h,k=drops[d.k],r=Math.min(29,16+470/(18+d.p.length()))
   shadow(k,6);gem(x,y,r,'#041426b8',k,1.8)
   at(x,y,()=>path(upgrade[[5,2,0,3][d.k]][2],k),.68)
   shadow('transparent',0)
   if(s.mode=='fight'){
    shadow();txt(['修复','护盾','过载','急速'][d.k],x,y+r+13,14,white);shadow('transparent',0)
   }
  }
  for(let f of s.floating){
   let q=project(f.p);if(!q.visible)continue
   c.globalAlpha=Math.min(1,f.left*3)
   shadow();txt(f.str,q.x*w+18,q.y*h-59*(.82-f.left),f.size,f.c,'center',700);shadow('transparent',0);c.globalAlpha=1
  }
  if(s.mode=='down'||s.mode=='dead')return
  let x=s.aim.x*w,y=s.aim.y*h
  at(x,y,()=>{
   shadow('#001833',3)
   let k=s.lock?gold:white
   circle(0,0,2.3,null,0,gold)
   circle(0,0,17,'#12253b66',2)
   circle(0,0,17,'#ffffffb7',1)
   for(let i=0;i<4;i++){
    line([0,11,0,27],k,2)
    circle(0,0,24,k,2,null,.16,.46)
    if(s.hit>0)line([6,6,12,12],'#ff8e43',2.5)
    c.rotate(Math.PI/2)
   }
  })
 }
 function bottom(){
  if(s.mode=='ready'){
   let y=h-(w<990?256:64)
   const hover=area('start',cx,y,240,55)
   at(cx,y,()=>{
    shadow('#04111f',15)
    poly([-122,0,-101,-23,101,-23,122,0,101,23,-101,23],hover?'#623614f5':'#0d1a26ed',gold,1.5)
    shadow('transparent',0)
    for(let i of [-1,1]){
     line([i*114,-20,i*131,0,i*114,20],gold,2)
     line([i*127,-15,i*140,0,i*127,15],'#ffdb9599',1)
     line([i*140,0,i*183,0],grad(i*140,0,i*183,0,gold,'#ffd08400'))
    }
    path('M-64 -8L-51 0L-64 8Z',gold)
    txt('点击起飞',13,0,20,gold,'center',700)
    shadow();txt(s.touch?'左侧滑动移动   ·   右侧按住开火':'WASD 移动    ·    鼠标瞄准    ·    空格 / C 升降',0,45,14,white)
   },small?.86:1)
  }
  if(s.noticeTime>0){
   c.globalAlpha=Math.min(1,s.noticeTime*3)
   rect(cx-183,131,366,37,grad(cx-183,0,cx+183,0,'#06152500','#061525cc','#06152500'))
   txt(s.notice,cx,150,17,gold,'center',600)
   c.globalAlpha=1
  }
  if(s.deflect>0){
   shadow();txt(s.buffs[1]?'护盾吸收':'闪 避',cx,h*.56-35*(.71-s.deflect),26,blue,'center',700);shadow('transparent',0)
  }
  if(s.joy){
   let j=s.joy,x=j.x/u,y=j.y/u
   circle(x,y,61,white,1,'#13223299');circle(x+j.dx*42,y+j.dy*42,23,white,1,'#ffffff55')
  }
 }
 function button(id,x,y,b,text,em){
  const hover=area(id,x,y,b,50)
  box(x-b/2,y-24,b,48,10,em?hover?'#ffedc9':gold:hover?'#304862':'#132237',em||hover?gold:'#8c9aa8')
  txt(text,x,y,17,em?ink:white,'center',600)
 }
 function overlay(){
  rect(0,0,w,h,'#020912af');buttons=[]
  const y=h*.5
  const tall=s.mode=='upgrade',pause=s.mode=='pause'
  let a=tall?778:pause?710:550,b=tall?526:pause?505:380
  box(cx-a/2,y-b/2,a,b,28,'#071425f7','#c1985e',1.4)
  line([cx-110,y-b/2,cx+110,y-b/2],gold,3)
  txt('∞   无 尽 空 域   /   第 '+pad(s.wave)+' 波',cx,y-b/2+46,16,gold)
  txt(tall?'选择一项强化':pause?'飞行暂停':'机械龙已坠毁',cx,y-b/2+95,32,white,'center',700)
  if(tall){
   txt('下一波敌机数量与火力提升   ·   选择后修复 200 生命值',cx,y-119,16,'#becce1')
   upgrade.forEach(([name,desc,icon],i)=>{
    let x=cx+(i%3-1)*240,z=y-16+Math.floor(i/3)*157
    let hot=area('upgrade'+i,x,z,224,144)
    box(x-112,z-72,224,144,12,hot?'#46331d':'#132439',hot?gold:'#41556c')
    at(x,z-33,()=>path(icon,gold))
    txt(i+1,x-91,z-51,15,'#acbdd3')
    txt('Lv.'+s.level[i],x+78,z-51,14,gold)
    txt(name,x,z+9,20,white,'center',700)
    txt(desc,x,z+43,14,'#bacbdf')
   })
  }else if(pause){
   let lines=s.touch?['左侧滑动   移动','右侧按住   瞄准射击','靠近屏幕边缘   转向','点按技能图标   释放技能']:['W / S    加速 / 减速','A / D    横移','空格 / C    上升 / 下降','Shift    冲刺免伤','鼠标移向边缘 / 方向键    转向','左键按住 / J    连续射击','Q    连锁雷击','E    追踪导弹']
   for(let i=0;i<lines.length;i++)txt(lines[i],cx-291+(i%2)*309,y-92+Math.floor(i/2)*34,16,white,'left')
   line([cx-297,y+36,cx+297,y+36],'#3f5263')
   txt('飞近或瞄准晶体可拾取增益，每生存 5 分钟可强化一次。',cx,y+66,16,gold)
   button('quality',cx-206,y+119,188,'云层画质  '+['低','中','高'][s.quality])
   button('mute',cx,y+119,188,s.muted?'音效关':'音效开')
   button('full',cx+206,y+119,188,document.fullscreenElement?'退出全屏':'全屏')
   button('inspect',cx-154,y+188,292,'检视机械龙')
   button('resume',cx+154,y+188,292,'返回空域',true)
  }else{
   txt('生存  '+time(s.clock)+'     击落  '+s.kills+'     最佳击落  '+s.best,cx,y-14,20,white)
   txt('冲刺可以避开弹幕，瞄准绿色晶体可修复机体。',cx,y+37,16,'#bdcde0')
   button('restart',cx,y+112,278,'再次起飞',true)
  }
 }
 function draw(t,project){
  c.clearRect(0,0,w,h);buttons=[]
  if(s.mode=='inspect'){
   rect(0,0,w,118,grad(0,0,0,118,'#041124c9','#04112400'))
   rect(0,h-128,w,128,grad(0,h-128,0,h,'#04112400','#041124dc'))
   at(63,59,emblem,.84)
   shadow();txt('烬翼   /   机械龙',118,58,25,white,'left',600)
   txt(s.touch?'拖动旋转视角':'拖动旋转视角    ·    滚轮缩放',cx,h-46,18,white)
   shadow('transparent',0)
   button('back',w-108,56,156,'返回')
   return
  }
  if(s.hurt>0&&!s.deflect||s.hp<s.maxHP*.23||s.buffs[1]){
   let g=c.createRadialGradient(cx,h/2,h*.28,cx,h/2,w*.61)
   g.addColorStop(0,'#00000000');g.addColorStop(1,s.buffs[1]?'#34d5ff80':'#ed1918c4')
   c.globalAlpha=s.buffs[1]?1:Math.min(1,s.hurt*3+.29);rect(0,0,w,h,g);c.globalAlpha=1
  }
  marker(t,project);header();radar(t);skills();bottom()
  if(s.audioBlocked&&s.mode=='fight'){
   shadow();txt('点击画面恢复声音',w-32,107,16,gold,'right',600);shadow('transparent',0)
  }
  if(['pause','upgrade','dead'].includes(s.mode))overlay()
 }
 return {resize,click,draw}
}