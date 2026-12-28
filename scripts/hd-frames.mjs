// Run against a local Vite server (also works on the pre-HD revision).
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dest=process.argv[2] || '/tmp/elowisp-scenes'
const realm=process.argv.includes('--depths')
const countsOnly=process.argv.includes('--counts-only')
const intro=process.argv.includes('--intro')
const base='http://127.0.0.1:5173/'
mkdirSync(dest,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const errors=[],rows=[]
try{
  const page=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/api/**',r=>r.abort())
  await page.addInitScript(()=>{
    let raf,ms=100
    window.requestAnimationFrame=fn=>{raf=fn;return 1}
    window.tick=(n=1)=>{while(n--)raf(ms+=100)}
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
  })
  async function shot(id,ticks=2){
    const state=await page.evaluate(n=>{
      window.tick(n)
      const c=document.querySelector('canvas')
      return {...c.dataset,w:c.width,h:c.height}
    },ticks)
    const [calls,triangles]=state.stats.match(/\d+/g).map(Number)
    assert.deepEqual(errors,[])
    console.log(id,state.w,state.h,calls,triangles)
    rows.push({id,width:state.w,height:state.h,calls,triangles,...JSON.parse(state.memory)})
    assert.ok(calls<=100 && triangles<=150000,id)
    if(!countsOnly)await page.screenshot({path:dest+'/'+id+'.png',animations:'disabled'})
  }
  const load=async q=>{await page.goto(base+'?'+q);await page.evaluate(()=>document.fonts.ready)}
  const tour=(i,j)=>page.evaluate(([n,s,mode])=>window.tour(n,s,mode),[i,j,realm])
  if(!realm){
    for(const [name,q] of [['opening','frame=4.2'],['forest','forest'],['gate','forest&wing=13.5'],
      ['roots','level=7&stone=3&finish=8'],['dawn','level=11&stone=2&finish=2']]){
      await load(q)
      await shot(name,3)
    }
  }
  if(intro){
    await page.evaluate(()=>localStorage.setItem('elowisp.paths','depths'))
    for(const [i,wing] of [-26.8,26.8,-31.1,31.1].entries()){
      await load('forest&wing='+wing)
      await shot('arch-'+(12+i),10)
    }
  }
  await load('level=1')
  await page.evaluate(()=>window.tick(2))
  const stones=[0,6,7,5,4,4,5,3,2,2,2,2,3,4,5,6]
  for(const wide of intro?[]:[false,true]){
    if(wide)await page.setViewportSize({width:720,height:405})
    for(let i=realm?12:1;i<=(realm?15:11);i++){
      const last=realm?2:stones[i]
      for(const j of wide?[Math.floor(last/2)]:[0,Math.floor(last/2),last]){
        await tour(i,j)
        const id=(wide?'wide-':'stage-')+i+'-'+j
        await shot(id)
        if(realm && !wide && j===2){
          await shot('motion-'+i,7)
          await shot('motion-b-'+i,8)
        }
      }
    }
  }
  if(realm)for(let i=12;i<=15;i++){
    await load('level='+i+'&depths&stone=2&finish=2')
    await shot('ending-'+i,4)
  }
  writeFileSync(dest+'/counts.json',JSON.stringify(rows,null,2))
} finally {await browser.close()}
