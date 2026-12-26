const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
await page.goto(require('url').pathToFileURL(require('path').resolve('test.html')).href)
await page.evaluate(()=>{let initial=75690;Math.random=()=>((initial=Math.imul(initial,1664525)+1013904223|0)>>>0)/4294967296})
await page.keyboard.press('Enter')
await page.waitForTimeout(300)
console.log('full',await page.evaluate(()=>{
let {s,action,step,renderer,fx,addDrop,damage,project}=lab
renderer.setAnimationLoop(null)
let results=[]
function check(valid,name){if(!valid)throw Error(name);results.push(name)}
let base=()=>s.pos.clone().set(0,0,0)
for(let e of s.enemies)e.fire=4
s.hp=700;addDrop(0,base());step(.02);check(s.hp===1020&&s.drops.length===1,'single repair')
addDrop(1,base());addDrop(2,base());addDrop(3,base());step(.02);check(s.buffs.slice(1).join()==[11,17,16].join(),'buff pickup')
damage(20);check(s.hp==1020&&s.deflect>0,'shield')
s.buffs[1]=.01;step(.02);s.hurt=0;damage(20);check(s.hp==1000,'expired')
s.keys.d=true;s.keys.space=true;s.keys.shift=true;s.keys.arrowleft=true
for(let i=0;i<30;i++)step(.02)
check(s.yaw>.3&&s.pos.y>6&&s.boost<95&&s.thrust>.5&&s.speed>31,'flight')
action('restart')
for(let wave=1;wave<=6;wave++){
s.keys.j=false
let peak=0,population=0,firstDmg=0
for(let i=0;i<15100&&s.mode=='fight';i++){
 if(i>1250)s.keys.j=true
 if(i%100==0&&i>1250){if(!s.e)action('e');if(!s.q)action('q')}
 if(i%10==0&&i>1250){
  let e=s.enemies.find(e=>!e.dead&&project(e.p).visible)
  if(e)s.aim=project(e.p)
 }
 s.hp=s.maxHP;step(.02)
 if(i%3==0)fx.update(.06,base(),s.shots)
 let bullet=s.shots.find(o=>o.foe&&o.ttl>5.20&&o.dmg>0)
 if(bullet)firstDmg=Math.max(firstDmg,bullet.dmg)
 peak=Math.max(peak,s.shots.length);population=Math.max(population,s.enemies.filter(e=>!e.dead).length)
}
check(s.clock===300*wave&&s.mode=='upgrade','timer '+s.clock+'s')
check(population===5+2*wave&&firstDmg>=35*(1+.21*(wave-1)),'max enemies '+population+', max damage '+firstDmg.toFixed(2)+', peak bullets '+peak)
let timer=s.clock;step(.02);check(timer===s.clock,'frozen')
action('upgrade'+(wave-1))
}
check(s.wave===7&&s.level.join()==='1,1,1,1,1,1'&&s.maxHP===1520,'six levels')
s.buffs.fill(0);s.thrust=0;s.hp=1000;s.hurt=0
let rnd=Math.random;Math.random=()=>.03;damage(126);check(s.hp===1000&&s.deflect>0,'dodge immune')
s.hurt=0;Math.random=()=>.97;damage(126);check(s.hp===900,'armor')
Math.random=rnd
let count=s.shots.length;s.main=0;s.keys.j=true;step(.02);check(s.shots.filter(a=>!a.foe&&a.ttl>1.66).length>=2,'scatter')
results.push({clock:s.clock,kills:s.kills})
return results
}))
await page.evaluate(()=>{let {s,action,render,renderer}=lab;action('restart');s.clock=299.99;render(.021)})
await page.waitForTimeout(100)
await page.mouse.click(480,440)
console.log('after click',await page.evaluate(()=>[lab.s.mode,lab.s.level,lab.s.wave]))
assert.equal(await page.evaluate(()=>lab.s.wave),2)
await page.evaluate(()=>{let {s,render,damage}=lab;s.hurt=0;s.buffs[1]=0;s.level[1]=0;damage(2400);for(let j=0;j<20;j++)render(.11)})
await page.waitForTimeout(100)
await page.mouse.click(720,570)
console.log('restart',await page.evaluate(()=>{let s=lab.s;return [s.mode,s.kills,s.hp,s.wave,s.level,s.enemies.length]}))
assert.deepEqual(await page.evaluate(()=>[lab.s.mode,lab.s.wave,lab.s.hp]),['fight',1,1200])
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()