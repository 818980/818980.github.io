const {chromium}=require('playwright-core')
const {pathToFileURL}=require('url'),{resolve}=require('path')
const assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('pageerror',e=>{console.log('page error',e.message);process.exitCode=1})
 page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
 await page.context().setOffline(true)
 await page.addInitScript(()=>{
  const old=AudioNode.prototype.connect
  const tracks=[]
  window.info=()=>{
    const buffers=tracks.map(x=>{const arr=new Float32Array(x.fftSize);x.getFloatTimeDomainData(arr);return arr})
    let n=0,p=0,total=0
    for(const b of buffers)for(let y of b){n++;p=Math.max(p,Math.abs(y));total+=y*y}
    return {state:tracks[0]?.context.state,peak:+p.toFixed(4),rms:+Math.sqrt(total/(n||1)).toFixed(5)}
  }
  AudioNode.prototype.connect=function(target,...args){
    if(target===this.context.destination){
     let an=this.context.createAnalyser()
     an.fftSize=4096
     old.call(this,an);tracks.push(an)
    }
    return old.call(this,target,...args)
  }
 })
 const measure=async(label,delay)=>{await page.waitForTimeout(delay);const data=await page.evaluate(()=>window.info());console.log(label,data);return data}
 await page.goto(pathToFileURL(resolve(process.argv[2])).href)
 await page.waitForTimeout(250);await page.mouse.click(640,666)
 const start=await measure('takeoff',170)
 const air=await measure('flying',1520)
 await page.mouse.move(690,280);await page.mouse.down();const fire=await measure('guns',410);await page.mouse.up()
 await page.keyboard.press('q');await measure('lightning',190)
 await page.keyboard.press('m');const mute=await measure('mute',480)
 await page.keyboard.press('m');const on=await measure('unmuted',360)
 await page.keyboard.press('Escape');const pause=await measure('pause',1450)
 await page.keyboard.press('Enter');const resume=await measure('resume',590)
 if(process.argv[3]=='check'){
  assert.equal(start.state,'running')
  for(let x of [start,air,fire,on,resume])assert(x.rms>.002)
  assert.equal(mute.peak,0);assert.equal(pause.peak,0)
 }
 }finally{await browser.close()}
})()