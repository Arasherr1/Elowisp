// Use Vite. Each run gets a clean browser context, with all save requests intercepted.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
})
try {
  const page=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  page.setDefaultTimeout(30000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/api/**',route=>route.fulfill({status:201,json:{token:'a'.repeat(64),recoveryCode:'ABCD2345WXYZ'}}))
  await page.addInitScript(()=>{
    let time=0, queue=[]
    window.requestAnimationFrame=cb=>queue.push(cb)
    window.step=()=>{
      time+=100
      const callbacks=queue
      queue=[]
      for(const cb of callbacks)cb(time)
      return {...document.querySelector('canvas').dataset}
    }
    window.audio=[]
    window.AudioContext=class extends AudioContext {
      constructor(...args){super(...args);window.audio.push(this)}
    }
  })
  const tick=()=>page.evaluate(()=>window.step())
  const locate=(role,name)=>page.getByRole(role,{name,exact:true})
  const button=name=>locate('button',name)
  const tab=name=>locate('tab',name)
  const toggle=name=>locate('switch',name)
  const slider=name=>locate('slider',name)
  const capture=async name=>{
    if(process.argv[3])await page.screenshot({path:process.argv[3]+'/'+name+'.png'})
  }
  const audioState=async state=>{
    await page.waitForFunction(state=>window.audio.length===1 && window.audio[0].state===state,state,{polling:40})
  }
  await page.goto(process.argv[2] || 'http://127.0.0.1:5173/')
  await tick()
  assert.equal(await page.evaluate(()=>window.audio.length),0)
  await page.touchscreen.tap(150,240)
  await button('Settings').tap()
  await audioState('running')
  await slider('Master volume').press('Home')
  await slider('Master volume').press('ArrowRight')
  await slider('Music').press('End')
  await slider('Sound effects').press('Home')
  await toggle('Mute all').tap()
  await audioState('suspended')
  await capture('audio')
  await tab('Audio').press('ArrowRight')
  assert.equal(await tab('Controls').getAttribute('aria-selected'),'true')
  await slider('Control size').press('End')
  await slider('Opacity').press('Home')
  await slider('Button inset').press('End')
  await slider('Joystick sensitivity').press('End')
  await toggle('Mirror controls').tap()
  await toggle('Aim assist').tap()
  await capture('controls')
  await tab('Display').tap()
  for(const q of ['Low','Medium','High','Auto']){
    await button(q).tap()
    assert.equal(await button(q).getAttribute('aria-pressed'),'true')
  }
  await button('Low').tap()
  await toggle('Hints').tap()
  await toggle('Reduced motion').tap()
  await toggle('Reduced effects').tap()
  await capture('display')
  await page.keyboard.press('Escape')
  assert.equal(await button('Start').isVisible(),true)

  await page.setViewportSize({width:320,height:480})
  await page.reload()
  await tick()
  await button('Settings').tap()
  assert.equal(await slider('Master volume').inputValue(),'5')
  assert.equal(await slider('Music').inputValue(),'100')
  assert.equal(await slider('Sound effects').inputValue(),'0')
  assert.equal(await toggle('Mute all').getAttribute('aria-checked'),'true')
  await toggle('Mute all').tap()
  await audioState('running')
  await tab('Display').tap()
  assert.equal(await button('Low').getAttribute('aria-pressed'),'true')
  for(const [label,value] of [['Hints',false],['Reduced motion',true],['Reduced effects',true]]){
    assert.equal(await toggle(label).getAttribute('aria-checked'),String(value))
  }
  await tab('Controls').tap()
  assert.equal(await slider('Joystick sensitivity').inputValue(),'150')
  assert.equal(await slider('Button inset').inputValue(),'32')
  assert.equal(await toggle('Aim assist').getAttribute('aria-checked'),'false')
  await button('Done').tap()
  await button('Start').tap()
  await tick()
  const jump=await button('Jump').boundingBox(), light=await button('Light').boundingBox()
  assert.ok(jump.x+jump.width<=160 && light.x+light.width<=160)
  assert.equal(light.width,88)
  assert.equal(await button('Jump').evaluate(el=>getComputedStyle(el).opacity),'0.4')
  await button('Pause').tap()
  await button('Settings').tap()
  await audioState('suspended')
  await button('Done').tap()
  await button('Resume').tap()
  await audioState('running')

  const client=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const stick={x:263,y:370,id:1}, moved={...stick,x:229}
  const leap={x:jump.x+44,y:jump.y+44,id:2}
  const start=JSON.parse((await tick()).player)
  await touch('touchStart',stick)
  await touch('touchMove',moved)
  await touch('touchStart',moved,leap)
  const pos=JSON.parse((await tick()).player)
  assert.ok(pos[0]<start[0] && pos[1]>start[1],'simultaneous mirrored walk and jump')
  await touch('touchCancel')
  const stopped=JSON.parse((await tick()).player)
  assert.equal(stopped[0],pos[0])
  assert.equal(await page.locator('.controls .held').count(),0)
  // Render isolated effects in Chromium's Web Audio implementation.
  // The test profile has its SFX slider at zero from the persistence check.
  const peaks=await page.evaluate(async()=>{
    const {Soundscape}=await import('/src/game/audio.ts')
    const {setSettings}=await import('/src/game/settings.ts')
    const RealContext=window.AudioContext
    let offline
    window.AudioContext=class extends OfflineAudioContext {
      constructor(){super(1,44100,44100);offline=this}
    }
    async function measure(name){
      const audio=new Soundscape()
      audio.unlock()
      audio.play(name)
      const output=await offline.startRendering()
      return output.getChannelData(0).reduce((peak,sample)=>Math.max(peak,Math.abs(sample)),0)
    }
    try {
      const off=await measure('roots')
      setSettings({master:100,sfx:100})
      const roots=await measure('roots'),bloom=await measure('bloom')
      return {off,roots,bloom}
    } finally { window.AudioContext=RealContext }
  })
  assert.equal(peaks.off,0)
  for(const v of [peaks.roots,peaks.bloom])assert.ok(v>.005 && v<1)
  console.log('Offline effect peaks',peaks)
  assert.deepEqual(errors,[])
  console.log('Settings, persistence, keyboard, audio lifecycle and mirrored multi-touch passed.')
} finally { await browser.close() }
