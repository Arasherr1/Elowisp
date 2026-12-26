// Run against Vite with node scripts/menu-test.mjs [URL]. No live save requests.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const portrait = {width:390,height:844}
  const page = await browser.newPage({
    viewport:portrait, isMobile:true, hasTouch:true, deviceScaleFactor:2, serviceWorkers:'block'
  })
  page.setDefaultTimeout(60_000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})

  const recoveryCode='ABCD2345WXYZ'
  const first='a'.repeat(64), second='b'.repeat(64)
  let snapshot={revision:0,data:{v:1,unlockedLevel:1,checkpoint:null,flowers:[],planted:[],awakened:[],plantedAt:0}}
  let recovered=false,loaded=false
  await page.route('**/api/**',route=>{
    const request=route.request()
    const action=request.method()+' '+new URL(request.url()).pathname
    const auth=request.headers().authorization
    if(action==='POST /api/players')return route.fulfill({status:201,json:{token:first,recoveryCode}})
    if(action==='POST /api/recover' && request.postDataJSON().code===recoveryCode){
      recovered=true
      return route.fulfill({json:{token:second}})
    }
    if(auth==='Bearer '+first || auth==='Bearer '+second){
      if(action==='GET /api/save'){
        if(recovered && auth==='Bearer '+second)loaded=true
        return route.fulfill({json:snapshot})
      }
      if(action==='PUT /api/save'){
        const {baseRevision,data}=request.postDataJSON()
        if(baseRevision!==snapshot.revision)return route.fulfill({status:409,json:snapshot})
        snapshot={revision:baseRevision+1,data}
        return route.fulfill({json:snapshot})
      }
    }
    errors.push('Unexpected API call: '+action)
    return route.fulfill({status:400,json:{error:'Unexpected request'}})
  })

  const button=name=>page.getByRole('button',{name,exact:true})
  const tap=name=>button(name).tap()
  const level=id=>page.locator('canvas[data-level="'+id+'"]').waitFor()
  await page.goto(process.argv[2] || 'http://127.0.0.1:5173/')
  await tap('Start')
  await level('home')
  await tap('Pause')
  await button('Restart from Checkpoint').waitFor()
  const sound=page.getByRole('button',{name:/^Sound\b/i})
  const soundState=()=>sound.evaluate(el=>[el.innerText,el.getAttribute('aria-pressed'),el.getAttribute('aria-label')])
  const before=await soundState()
  await sound.tap()
  assert.notDeepEqual(await soundState(),before,'Sound state did not change')
  await tap('Recovery Code')
  await page.waitForFunction(code=>document.body.innerText.replace(/[\s-]/g,'').includes(code),recoveryCode)
  await tap('Back')
  await tap('Resume')
  await button('Pause').waitFor()

  await page.reload()
  await tap('Continue with Code')
  await page.getByRole('textbox',{name:/recovery code/i}).fill(recoveryCode)
  await tap('Continue')
  await button('Pause').waitFor()
  assert.ok(loaded,'Recovery did not fetch the save with the newly issued token')
  await level('home')

  await page.setViewportSize({width:portrait.height,height:portrait.width})
  await page.waitForFunction(()=>document.querySelector('canvas').width>document.querySelector('canvas').height)
  assert.ok(await page.getByRole('button',{name:'Jump'}).isVisible())
  await page.setViewportSize(portrait)
  await page.waitForFunction(()=>document.querySelector('canvas').width<document.querySelector('canvas').height)
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  await page.keyboard.down('w')
  await page.keyboard.down('d')
  await level('meadow-1')
  await page.keyboard.up('d')
  await page.keyboard.up('w')
  await tap('Pause')
  await tap('Restart from Checkpoint')
  await button('Pause').waitFor()
  await level('meadow-1')
  assert.deepEqual(errors,[])
  console.log('Mobile start, pause, sound, recovery, orientation, gate and restart passed.')
} finally {
  await browser.close()
}
