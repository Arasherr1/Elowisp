import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const page = await browser.newPage({ viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor: 2 })
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{ if(m.type()==='error')errors.push(m.text()) })
  const url=new URL(process.argv[2] || 'http://127.0.0.1:5173/')
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
  await page.route('**/api/**',route=>route.fulfill({status:201,json:{token:'a'.repeat(64),recoveryCode:'ABCD2345WXYZ'}}))
  await page.goto(url.href)
  await page.getByRole('button',{name:'Start',exact:true}).tap()
  const game=page.locator('canvas')
  const client=await page.context().newCDPSession(page)
  const touch=(type, ...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  await page.waitForFunction(()=>document.querySelector('canvas').dataset.player)
  await touch('touchStart',{x:118,y:660,id:1})
  await touch('touchMove',{x:51,y:660,id:1})
  await page.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.player)[0]<.4)
  await touch('touchEnd')
  await page.getByRole('button',{name:/jump/i}).tap()
  await page.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.player)[1]>.1)
  console.log(await game.evaluate(c=>({...c.dataset})))
  if (process.argv[3]) await page.screenshot({path:process.argv[3]})
  assert.deepEqual(errors,[])
} finally { await browser.close() }
