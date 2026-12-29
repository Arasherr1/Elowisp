// Offline proof only. Vite's DEV entrance, the real game loop and framebuffer.
// Encoded separately with FFmpeg. Nothing in the client imports this file.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'

const url=new URL(process.argv[2]),out=process.argv[3]
assert.ok(out && ['localhost','127.0.0.1'].includes(url.hostname))
mkdirSync(out,{recursive:true})
const hd=process.argv.includes('--hd')
const fps=hd?24:15
const viewport=hd?{width:1280,height:720}:{width:854,height:480}
const errors=[]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:[
  '--use-angle=swiftshader','--enable-unsafe-swiftshader'
]})
try{
  const page=await browser.newPage({viewport,serviceWorkers:'block'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',r=>{
    const u=new URL(r.request().url())
    return u.origin!==url.origin||u.pathname.startsWith('/api/')||r.request().method()!=='GET'?r.abort():r.continue()
  })
  await page.addInitScript(quality=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality,muted:true}))
    let callback
    window.requestAnimationFrame=fn=>(callback=fn,1)
    window.frame=ms=>{
      callback(100+ms)
      if(document.querySelector('.finale').hidden)throw Error('Outside the ending')
      return document.querySelector('canvas').toDataURL('image/png').split(',')[1]
    }
  },hd?'high':'medium')
  await page.goto(new URL('?level=15&depths&finish=0',url).href)
  // Render the isolated score on the same Web Audio clock. No microphone
  // or system sound. Suspensions allow sample-accurate offline cue delivery.
  const audio=await page.evaluate(async()=>{
    const {EmberScore}=await import('/src/game/ember-score.ts')
    const {random}=await import('/src/render/art.ts')
    const rate=48000,ctx=new OfflineAudioContext(2,34*rate,rate)
    const music=ctx.createGain(),sfx=ctx.createGain(),buffer=ctx.createBuffer(1,rate*3,rate)
    music.connect(ctx.destination)
    sfx.connect(ctx.destination)
    const r=random(285)
    const data=buffer.getChannelData(0)
    for(let j=0;j<data.length;j++)data[j]=r()*2-1
    const score=new EmberScore({music,sfx,buffer})
    if(!await score.ready)throw Error('The two local effects must decode for a scored export')
    score.advance(0,false)
    for(let j=1;j<680;j++)ctx.suspend(j/20).then(()=>{
      score.advance(j/20,false)
      return ctx.resume()
    })
    const wave=await ctx.startRendering(),pcm=new Int16Array(2*wave.length)
    for(let c=0;c<2;c++){
      const channel=wave.getChannelData(c)
      for(let j=0;j<wave.length;j++)pcm[j*2+c]=Math.round(Math.min(1,Math.max(-1,channel[j]*1.6))*32767)
    }
    const bytes=new Uint8Array(pcm.buffer)
    let str=''
    for(let j=0;j<bytes.length;j+=16384)str+=String.fromCharCode(...bytes.subarray(j,j+16384))
    return btoa(str)
  })
  writeFileSync(out+'/score.pcm',Buffer.from(audio,'base64'))
  const frames=process.argv.includes('--score-only')?0:fps*34
  for(let i=0;i<frames;i++){
    const png=await page.evaluate(t=>window.frame(t),1000*i/fps)
    assert.deepEqual(errors,[])
    assert.ok(png.length>12000)
    if(i===0){
      const canvas=await page.locator('canvas').evaluate(c=>({width:c.width,height:c.height}))
      assert.deepEqual(canvas,viewport)
    }
    writeFileSync(out+'/'+String(i).padStart(4,'0')+'.png',Buffer.from(png,'base64'))
    if(i%fps===0)console.log(i/fps,'s')
  }
}finally{await browser.close()}
