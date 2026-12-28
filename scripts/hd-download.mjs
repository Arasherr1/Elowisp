// Local production build only. No credentials or Worker. Measure a cold title.
import {preview} from 'vite'
import {chromium} from 'playwright'
import {statSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  for(const root of process.argv.length>2?process.argv.slice(2):['.']){
    const out=resolve(root,'dist')
    const sizes=readdirSync(out,{recursive:true}).map(f=>statSync(resolve(out,f))).filter(s=>s.isFile()).map(s=>s.size)
    const server=await preview({root:resolve(root),configFile:false,preview:{host:'127.0.0.1',port:4173,strictPort:true}})
    try{
      const page=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.route('**/*',r=>{
        const u=new URL(r.request().url())
        if(u.origin==='http://127.0.0.1:4173' && !u.pathname.startsWith('/api/'))return r.continue()
        errors.push('Unexpected network request')
        return r.abort()
      })
      await page.goto('http://127.0.0.1:4173/')
      await page.waitForSelector('canvas[data-stats]',{timeout:90000})
      const rows=await page.evaluate(()=>[...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource')].map(r=>[new URL(r.name).pathname,r.encodedBodySize,r.decodedBodySize,r.transferSize]))
      const total=column=>rows.reduce((sum,row)=>sum+row[column],0)
      const dist=sizes.reduce((a,b)=>a+b,0),largest=Math.max(...sizes)
      console.log(JSON.stringify({dist,largest,encoded:total(1),decoded:total(2),transfer:total(3),rows}))
      assert.deepEqual(errors,[])
      assert.ok(largest<25000000 && total(2)>0 && total(2)<5000000 && dist<5000000)
      await page.close()
    }finally{await server.close()}
  }
}finally{await browser.close()}
