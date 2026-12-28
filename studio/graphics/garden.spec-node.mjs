import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import config from './spring.json' with {type:'json'}
import { spring } from '../../src/render/depths/spring.generated.ts'
import { garden,mesh } from './garden.mjs'
import { validate,inspect,pack,verify } from './pack.mjs'
import { preview,comparison } from './preview.mjs'
import { atlas } from './materials.mjs'
import { generate } from './generate.mjs'

const compile=cfg=>{
  const g=garden(cfg)
  const source=mesh(g),runtime=mesh(g,cfg.tolerance)
  return {...pack(runtime,g.swatch,cfg.sites),source,runtime}
}

test('reproduces the shipped module with one seed and changes with another',()=>{
  validate(config)
  const {data,vertices,source,runtime}=compile(config)
  assert.deepEqual(data,spring)
  assert.notEqual(compile({...config,seed:42}).data.facets,spring.facets)
  assert(runtime.length<source.length/2)
  assert(vertices<runtime.reduce((n,f)=>n+f.points.length,0)/2)
  const levels=verify(data,runtime)
  assert(levels.every(l=>l.maxZ< -12 && l.triangles<4200 && l.geometryBytes16BitIndices<160000))
})

test('preserves the unshaded silhouette under quantisation and geometry simplification',()=>{
  const {source,data}=compile(config)
  for(const angle of [-.48,0,.48]){
    const ref=preview({data,angle,faces:source})
    for(const detail of [0,1,2]){
      const diff=comparison(ref,preview({data,angle,detail}))
      assert(diff.coveragePixels>30000 && diff.silhouetteFraction<.01 && diff.changeFraction<.06)
    }
  }
})

test('rejects invalid budgets, coordinates, fields and placements near a playable bank',()=>{
  assert.throws(()=>validate({...config,seed:Infinity}))
  assert.throws(()=>validate({...config,tolerance:1}))
  assert.throws(()=>validate({...config,sites:[[20,-3,1,1,0]]}))
  assert.throws(()=>validate({...config,palettes:{...config.palettes,extra:[]}}))
  assert.throws(()=>inspect([[1,2,3],[4,5,6],[1,2,NaN]]))
  assert.throws(()=>inspect([[0,1,2],[0,2,2],[0,3,2]]),/degenerate/)
  const {data,runtime}=compile({...config,sites:[[13,-12.1,1,1,0]]})
  assert.throws(()=>verify(data,runtime),/outside ridge/)
})

test('bakes one reusable swatch per style and colour ramp',()=>{
  const {image,size,registry,unique}=atlas(config)
  assert.equal(unique,18)
  assert.equal(image.rgb.length,size*size*unique)
  for(const {left,top,bands} of registry){
    const sample=new Set()
    for(let i=0;i<size;i++)for(let j=0;j<size;j++)sample.add(image.rgb[left+i+(top+j)*image.width])
    assert.deepEqual(sample,new Set(bands.map(c=>parseInt(c,16))))
  }
})

test('emits deterministic artifacts with hashes and refuses symlink destinations',t=>{
  const tmp=mkdtempSync(join(tmpdir(),'spring-art-'))
  t.after(()=>rmSync(tmp,{recursive:true,force:true}))
  const out=join(tmp,'out')
  const result=generate(out,'--check')
  const manifest=JSON.parse(readFileSync(join(out,'manifest.json')))
  assert.equal(result.sha256,manifest.files.find(f=>f.file===result.name).sha256)
  for(const {file,sha256,bytes} of manifest.files){
    const data=readFileSync(join(out,file))
    assert.equal(data.length,bytes)
    assert.equal(createHash('sha256').update(data).digest('hex'),sha256)
  }
  assert.deepEqual(generate(out,'--check'),result)
  assert.throws(()=>generate(import.meta.dirname,'--check'),/outside the game repository/)
  const link=join(tmp,'link')
  // Node's scoped filesystem permissions deny symlink creation entirely.
  // In a normal checkout also test the generator against a real link.
  if(process.permission && !process.permission.has('fs.write')){
    assert.throws(()=>symlinkSync(out,link),{code:'ERR_ACCESS_DENIED'})
  }else{
    symlinkSync(out,link)
    assert.throws(()=>generate(link,'--check'),/symlinked destination/)
    assert.throws(()=>generate(join(link,'nested'),'--check'),/symlinked destination/)
  }
  writeFileSync(join(out,'source.json'),'unrelated')
  assert.throws(()=>generate(out,'--check'),/fresh output directory/)
  assert.equal(readFileSync(join(out,'source.json'),'utf8'),'unrelated')
})
