// Render the actual meshes, keeping shader cutouts but discarding all lighting.
import { chromium } from 'playwright'
import { existsSync,writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const base=new URL(process.argv[2]||'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1'].includes(base.hostname))
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/api/**',r=>r.abort())
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1})
  await page.goto(new URL('?level=4',base).href)
  const sheet=await page.evaluate(async()=>{
    const T=await import(performance.getEntriesByType('resource').find(x=>x.name.includes('/three.js?')).name)
    const {Grove}=await import('/src/render/biomes/mesh.ts')
    const {habits}=await import('/src/render/biomes/botany.ts')
    const {plantTree}=await import('/src/render/biomes/arbor.ts')
    const scene=new T.Scene(),g=new Grove(4,2,42)
    const renderer=new T.WebGLRenderer({antialias:false})
    renderer.setClearColor(0xffffff)
    renderer.setSize(900,810)
    const camera=new T.OrthographicCamera(-7.5,37.5,39,-1.5,.1,100)
    camera.position.z=30
    for(const [i,kind] of Object.keys(habits).entries()){
      plantTree(g,{kind,x:15*(i%3),y:27-13.5*Math.floor(i/3),z:0,height:10,seed:123+i,side:1},1)
    }
    g.finish(scene)
    const materials=new Set(scene.children.map(m=>m.material))
    for(const m of materials)m.fragmentShader=m.fragmentShader.replace(/}\s*$/,'gl_FragColor=vec4(0.,0.,0.,1.);}')
    renderer.render(scene,camera)
    return renderer.domElement.toDataURL()
  })
  assert.deepEqual(errors,[])
  writeFileSync(process.argv[3]||'silhouettes.png',Buffer.from(sheet.split(',')[1],'base64'))
}finally{await browser.close()}
