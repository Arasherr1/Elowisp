// Run against the local Vite dev server. Never contact a remote save service.
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const port=Number(process.env.PORT || 5173)
const dest=process.argv[2]||'docs/screens'
mkdirSync(dest,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  await page.route('**/api/**',route=>route.abort())
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.addInitScript(()=>{
    let raf,ms=100
    window.requestAnimationFrame=fn=>{raf=fn;return 1}
    window.tick=(n=1)=>{while(n--)raf(ms+=100)}
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high'}))
  })
  async function visit(query){
    await page.goto('http://127.0.0.1:'+port+'/?'+query)
    await page.evaluate(async()=>{await document.fonts.ready;window.tick(3)})
  }
  async function capture(name){
    const stats=await page.locator('canvas').evaluate(c=>c.dataset.stats)
    console.log(name,stats)
    assert(stats && parseInt(stats)<=100 && parseInt(stats.split('/')[1])<=150000)
    assert.deepEqual(errors,[])
    await page.screenshot({path:dest+'/'+name+'.png',animations:'disabled',scale:'css'})
  }
  const click=selector=>page.locator(selector).evaluate(el=>el.click())
  if(!process.env.QUICK){
    for(const [shot,key] of [['home','frame=0'],['opening','frame=4.2'],['title',''],['restored','forest']]){
      await visit(key)
      if(!key)await page.waitForTimeout(2350)
      await capture(shot)
    }
    await click('[aria-label="Pause"]')
    await click('[data-action="settings"]')
    for(const tab of ['Controls','Display','Audio']){
      await click('[data-tab="'+tab+'"]')
      await capture(tab.toLowerCase())
    }
  }
  await visit('level=1')
  for(let i=1;i<=7;i++){
    if(!process.env.QUICK){
      await page.evaluate(i=>{window.tour(i,0);window.tick(2)},i)
      await capture('gate-'+i)
    }
    const checkpoints=[1,2,3,2,2,4,3]
    await page.evaluate(([i,j])=>{window.tour(i,j);window.tick(3)},[i,checkpoints[i-1]])
    await capture('route-'+i)
  }
  if(!process.env.QUICK){
    for(const [id,query] of [['ram','level=3'],['finish','level=1&stone=6&finish=1'],['awakening','level=7&stone=3&finish=8']]){
      await visit(query)
      await capture(id)
    }
  }
}finally{await browser.close()}
