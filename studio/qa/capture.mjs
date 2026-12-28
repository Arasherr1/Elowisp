import assert from 'node:assert/strict'
import {fixture, intervals, origin, reply, seed, validate} from './checks.mjs'

// Installed only in a disposable browser context. A synthetic account follows
// the same cache and menu path as scripts/depths-test.mjs, using built assets.
function install({pose, save, seed, origin}){
  if(location.origin!==origin) return
  const {depths, ...data} = save.data
  localStorage.setItem('elowisp.v2', JSON.stringify({
    revision:save.revision, data, expedition:depths, token:'b'.repeat(64), code:'ABCD2345WXYZ', queued:false
  }))
  localStorage.setItem('elowisp.paths','depths')
  localStorage.setItem('elowisp.settings.v1', JSON.stringify({
    quality:pose.quality, muted:true, reducedMotion:pose.reduced, reducedEffects:pose.reduced
  }))
  Math.random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const native = window.requestAnimationFrame.bind(window), pending = []
  let ms = 1
  window.requestAnimationFrame = fn=>pending.push(fn)
  const tick = ()=>{
    if(!pending.length) throw Error('Game did not schedule a frame')
    ms += 100
    for(const frame of pending.splice(0)) frame(ms)
  }
  window.qa = {
    tick,
    native(){
      window.requestAnimationFrame = native
      for(const frame of pending.splice(0)) native(frame)
    },
    drain(){
      const gl = document.querySelector('canvas').getContext('webgl2')
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    }
  }
}

function enter(){
  const gate = document.querySelector('dialog[open] [data-gate="12"]')
  if(!gate || gate.disabled || gate.getAttribute('aria-label')!=='Luminous Caverns, Open'){
    throw Error('Wrong gate or unrecognized synthetic progress')
  }
  window.qa.drain()
  const t = performance.now()
  gate.click()
  const construct = performance.now()-t
  window.qa.tick()
  const first = performance.now()-t
  window.qa.drain()
  const readback = performance.now()-t
  window.qa.tick()
  window.qa.tick()
  return {construct,first,readback}
}

function view(){
  const canvas = document.querySelector('canvas'), gl = canvas.getContext('webgl2')
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const saved = JSON.parse(localStorage.getItem('elowisp.v2'))
  if(saved.queued || saved.revision!==9 || !document.querySelector('.wayfinder').hidden){
    throw Error('Unexpected game or save state')
  }
  return {
    load:performance.getEntriesByType('navigation')[0].loadEventEnd,
    renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
    glValid:!gl.isContextLost() && gl.getError()===gl.NO_ERROR,
    viewport:[innerWidth,innerHeight], raster:[canvas.width,canvas.height],
    canvasFits:canvas.clientWidth===innerWidth && canvas.clientHeight===innerHeight,
    stats:canvas.dataset.stats, stone:saved.expedition[0].stone,
    quality:JSON.parse(localStorage.getItem('elowisp.settings.v1')).quality,
    stay:document.querySelector('.Companion').textContent,
    cue:document.querySelector('.guide .gust').textContent,
    controls:['.Jump','.Light','.Companion','[aria-label="Pause"]'].map(
      selector=>document.querySelector(selector).getBoundingClientRect().toJSON())
  }
}

async function nativeSample(){
  const canvas = document.querySelector('canvas'), times = []
  return new Promise((resolve,reject)=>{
    const timeout = setTimeout(()=>reject(Error('Native submissions timed out')),90000)
    const observer = new MutationObserver(()=>{
      times.push(performance.now())
      if(times.length===34){
        observer.disconnect()
        clearTimeout(timeout)
        resolve(times)
      }
    })
    observer.observe(canvas,{attributes:true,attributeFilter:['data-stats']})
    window.qa.native()
  })
}

export async function capture(browser,build,pose){
  const save = fixture(pose.stone), problems = []
  const context = await browser.newContext({
    viewport:pose.viewport, deviceScaleFactor:pose.dpr,
    hasTouch:true, isMobile:true, serviceWorkers:'block'
  })
  let reads = 0, staticBodyBytes = 0
  try {
    await context.route('**/*',async route=>{
      const response = reply(build, save, route.request())
      if(!response){
        problems.push('Unexpected request blocked')
        return route.abort()
      }
      if(response.json) reads++
      else staticBodyBytes += response.body.length
      await route.fulfill({...response, headers:{
        'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-src 'none'; worker-src 'none'; base-uri 'none'"
      }})
    })
    await context.routeWebSocket(/.*/,socket=>{
      problems.push('Socket blocked')
      return socket.close()
    })
    await context.addInitScript(install,{pose,save,seed,origin})
    const page = await context.newPage()
    page.setDefaultTimeout(90000)
    page.on('console',message=>{
      if(message.type()==='error' || /shader error|context lost|security policy/i.test(message.text())){
        problems.push('Browser console or shader error')
      }
    })
    page.on('pageerror',()=>problems.push('Uncaught page exception'))
    await page.goto(origin+'/')
    const title = await page.evaluate(()=>{
      if(typeof window.tour!=='undefined') throw Error('Expected production build')
      window.qa.tick()
      const first=performance.now()
      window.qa.drain()
      return {first,readback:performance.now()}
    })
    // DOM clicks avoid Playwright's actionability clock when RAF is paused.
    await page.keyboard.press('Enter')
    const press = name=>page.getByRole('button',{name,exact:true}).evaluate(button=>button.click())
    const sync = page.waitForResponse(r=>r.url()===origin+'/api/save')
    await press('Start')
    assert.ok((await sync).ok())
    await page.evaluate(()=>window.qa.tick())
    await press('Gate map')
    const timings = await page.evaluate(enter)
    await page.evaluate(()=>document.fonts.ready)
    const result = validate(await page.evaluate(view),pose)
    const image = await page.screenshot({animations:'disabled',scale:'device'})
    if(pose.id==='high-portrait-2'){
      // Observe a separate native-clock window. Do not mix in forced ticks.
      result.frameIntervals = intervals(await page.evaluate(nativeSample))
      const client = await context.newCDPSession(page)
      await client.send('HeapProfiler.collectGarbage')
      result.usedJsHeapBytes = (await client.send('Runtime.getHeapUsage')).usedSize
    }
    assert.equal(reads,1,'Expected one negotiated save fetch')
    assert.deepEqual(problems,[])
    return {image, stats:{...result, title, timings, reads, staticBodyBytes}}
  } finally {
    await context.close()
  }
}
