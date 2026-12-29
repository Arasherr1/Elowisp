// Local Vite only. One restored forest, eight native-resolution crops, and
// the same 19-button dialog tested in portrait and landscape.
import {chromium} from 'playwright'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [url,out]=process.argv.slice(2)
const base=new URL(url)
assert.ok(['localhost','127.0.0.1'].includes(base.hostname) && out)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
const errors=[]
const hooks=`
window.inspectGate=index=>{
  const place=destinations[index]
  const p=inFrontOf(place.gate)
  player.reset(p)
  camera.resetFollow(p.x-tuning.homeSpawn.x,p.z-tuning.homeSpawn.z)
  t=4.2
  window.tick()
  const center=new Vector3(place.gate.x,2.14,place.gate.z).project(camera)
  const crop=document.createElement('canvas')
  crop.width=336
  crop.height=416
  const u=Math.round((center.x+1)*canvas.width*.5-crop.width*.5)
  const v=Math.round((1-center.y)*canvas.height*.5-crop.height*.5)
  crop.getContext('2d').drawImage(canvas,-u,-v)
  return {id:place.id,buffer:[canvas.width,canvas.height],calls:renderer.info.render.calls,
    triangles:renderer.info.render.triangles,objects:renderer.info.memory.geometries,
    textures:renderer.info.memory.textures,error:renderer.getContext().getError(),
    pixels:crop.toDataURL('image/webp',.97).split(',')[1]}
}
`
try {
  const page=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:2,
    isMobile:true,hasTouch:true,serviceWorkers:'block'})
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url())
    if(u.origin!==base.origin||u.pathname.startsWith('/api/')||req.method()!=='GET')return route.abort()
    if(u.pathname==='/src/main.ts'){
      const response=await route.fetch()
      return route.fulfill({response,body:await response.text()+hooks})
    }
    return route.continue()
  })
  await page.addInitScript(()=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
    let raf,t=100
    window.requestAnimationFrame=fn=>(raf=fn,1)
    window.tick=()=>raf(t+=1000/60)
  })
  await page.goto(new URL('?forest',base).href)
  await page.evaluate(()=>window.tick())
  const rows=[]
  for(let i=11;i<19;i++){
    const {pixels,...row}=await page.evaluate(i=>window.inspectGate(i),i)
    console.log(row.id,row.calls,row.triangles)
    assert.ok(row.calls<=100 && row.triangles<=150000)
    assert.deepEqual(row.buffer,[720,1280])
    assert.equal(row.error,0)
    writeFileSync(out+'/'+row.id+'.webp',Buffer.from(pixels,'base64'))
    rows.push(row)
  }
  writeFileSync(out+'/portals.json',JSON.stringify(rows,null,2)+'\n')
  await page.locator('.wayfinder').tap()
  const map=page.locator('.atlas[open]')
  const gates=map.locator('[data-destination]')
  assert.equal(await gates.count(),19)
  for(const [width,height] of [[320,568],[640,360]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>window.tick())
    await map.getByRole('button',{name:'The Depths',exact:true}).tap()
    await page.keyboard.press('ArrowDown')
    assert.equal(await page.locator(':focus').getAttribute('data-destination'),'depths.luminous-caverns')
    assert.equal(await gates.count(),19)
    assert.equal(await map.locator('[aria-current]').count(),1)
    const visible=await gates.evaluateAll(list=>list.map(row=>{
      row.scrollIntoView({block:'center',behavior:'instant'})
      const r=row.getBoundingClientRect(),parent=row.parentElement.getBoundingClientRect()
      return r.width>=44 && r.height>=44 && r.top>=parent.top-.51 && r.bottom<=parent.bottom+.51 &&
        row.scrollWidth<=row.clientWidth && row.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)) &&
        !!row.getAttribute('aria-label') && !!row.getAttribute('aria-description')
    }))
    assert.deepEqual(visible,Array(19).fill(true))
    await page.keyboard.press('Home')
    assert.equal(await page.locator(':focus').getAttribute('data-destination'),'original.river')
    await page.keyboard.press('End')
    assert.equal(await page.locator(':focus').getAttribute('data-destination'),'depths.ember-depths')
    await page.screenshot({path:out+'/map-'+width+'.png',scale:'css'})
  }
  await page.keyboard.press('Escape')
  assert.ok(await map.isHidden())
  assert.equal(await page.locator(':focus').getAttribute('aria-label'),'Gate map')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
