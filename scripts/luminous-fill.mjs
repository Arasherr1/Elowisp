// Diagnostic only. Count fragments surviving discard and depth by accumulating
// increments in the real drawing buffer. Never time the instrumented shaders.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

const [url,output]=process.argv.slice(2)
const base=new URL(url)
assert.ok(['127.0.0.1','localhost'].includes(base.hostname) && output)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:360,height:800},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  const errors=[],rows=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',r=>{
    const u=new URL(r.request().url())
    return u.origin===base.origin && !u.pathname.startsWith('/api/') && r.request().method()==='GET'?r.continue():r.abort()
  })
  await page.addInitScript(()=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
    let frame,ms=100,double,draws,links=0
    window.requestAnimationFrame=fn=>{frame=fn;return 1}
    const proto=WebGL2RenderingContext.prototype
    const {shaderSource,linkProgram,clearColor}=proto
    proto.linkProgram=function(program){links++;linkProgram.call(this,program)}
    proto.clearColor=function(){clearColor.call(this,0,0,0,1)}
    proto.shaderSource=function(shader,src){
      if(this.getShaderParameter(shader,this.SHADER_TYPE)===this.FRAGMENT_SHADER){
        src=src.replace(/void\s+main\s*\(/,'void measuredMain(')+
          '\nuniform vec3 meter;\nvoid main(){measuredMain();gl_FragColor=vec4(meter/255.,1.);}\n'
      }
      shaderSource.call(this,shader,src)
    }
    for(const op of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const draw=proto[op]
      proto[op]=function(...args){
        const g=this,blended=g.isEnabled(g.BLEND)
        const loc=g.getUniformLocation(g.getParameter(g.CURRENT_PROGRAM),'meter')
        g.uniform3f(loc,1,+blended,+(args[0]===g.POINTS))
        const restore=[g.BLEND_SRC_RGB,g.BLEND_DST_RGB,g.BLEND_SRC_ALPHA,g.BLEND_DST_ALPHA].map(x=>g.getParameter(x))
        const equation=[g.BLEND_EQUATION_RGB,g.BLEND_EQUATION_ALPHA].map(x=>g.getParameter(x))
        if(!g.isEnabled(g.CULL_FACE))double++
        draws++
        g.enable(g.BLEND)
        g.blendEquation(g.FUNC_ADD)
        g.blendFunc(g.ONE,g.ONE)
        draw.apply(g,args)
        g.blendFuncSeparate(...restore)
        g.blendEquationSeparate(...equation)
        if(!blended)g.disable(g.BLEND)
      }
    }
    window.meterFrame=()=>{
      draws=double=0
      frame(ms+=100)
      const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
      const {width:w,height:h}=canvas,total=w*h,data=new Uint8Array(total*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
      let sum=0,alpha=0,points=0,peak=0
      for(let i=0;i<data.length;i+=4){
        sum+=data[i];alpha+=data[i+1];points+=data[i+2];peak=Math.max(peak,data[i])
      }
      const mean=x=>+(x/total).toFixed(4)
      return {draws,double,links,fill:mean(sum),blend:mean(alpha),points:mean(points),peak,
        error:gl.getError(),stats:canvas.dataset.stats}
    }
  })
  await page.goto(new URL('?level=12&depths',base).href)
  await page.evaluate(()=>window.meterFrame())
  for(const deep of [true,false])for(let n=12;n<=15;n++){
    const row=await page.evaluate(([n,d])=>{
      window.tour(n,1,d)
      return window.meterFrame()
    },[n,deep])
    assert.deepEqual(errors,[])
    assert.equal(row.error,0)
    assert.equal(row.draws,parseInt(row.stats))
    assert.ok(row.fill>0 && row.peak<255)
    rows.push({deep,n,...row})
    console.log(JSON.stringify(rows.at(-1)))
    writeFileSync(output,JSON.stringify(rows,null,2))
  }
}finally{await browser.close()}
