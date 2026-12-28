import assert from 'node:assert/strict'
import { bytes } from '../../scripts/scene-buffers.mjs'
import { createHash } from 'node:crypto'
import { existsSync,readFileSync,realpathSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { dirname,isAbsolute,join } from 'node:path'
import { fileURLToPath,pathToFileURL } from 'node:url'

const current=realpathSync(fileURLToPath(new URL('../..',import.meta.url)))

// Resolve the extensionless imports in these two trusted checkouts, using
// the same Three.js module for both. Never load project scripts or plugins.
export async function load(root,threeFile) {
  assert(root && isAbsolute(root),'Supply the absolute path to the comparison checkout')
  const base=realpathSync(root)+'/src/'
  const three=threeFile??fileURLToPath(import.meta.resolve('three'))
  assert(isAbsolute(three) && realpathSync(three)===three)
  const core=join(dirname(three),'three.core.js')
  const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
  assert.equal(hash(three),'c8211c69345d2e9949dc7a8ac969380497aa0600a5a8ac6a459c8cd02dd9cb8a','expected locked Three r180')
  assert(realpathSync(core)===core)
  assert.equal(hash(core),'eb077d2417f61d3e6d9264c317cabc4ea35769ed6b0ab533067292a550784c20')
  const modules=['render/world','game/run','levels/depths','render/art','game/camera']
    .map(name=>pathToFileURL(base+name+'.ts').href)
  const hooks=registerHooks({
    resolve(specifier,{parentURL}) {
      let path
      if(specifier==='three')path=three
      else if(specifier==='./three.core.js' && fileURLToPath(parentURL)===three)path=core
      else {
        const entry=modules.includes(specifier)
        assert(entry || /^\.{1,2}\//.test(specifier),specifier)
        path=fileURLToPath(new URL(specifier,parentURL))
        if(!entry)path+=existsSync(path+'.ts')?'.ts':'/index.ts'
        assert(path.startsWith(base) && /^(?:game|render|levels)\/[\w./-]+\.ts$/.test(path.slice(base.length)))
        assert.equal(realpathSync(path),path)
      }
      return {url:pathToFileURL(path).href,shortCircuit:true}
    }
  })
  try {
    const [{world},{Run},{depths},{dispose},{View},T]=await Promise.all([...modules,'three'].map(x=>import(x)))
    return {world,Run,depths,dispose,View,T}
  }finally{hooks.deregister()}
}

function inventory(scene,dispose) {
  const geometries=new Set(),materials=new Set(),textures=new Set(),instances=new Set()
  const [geometryBytes,textureBytes,points]=bytes(scene)
  let meshes=0,triangles=0
  scene.traverse(obj=>{
    const g=obj.geometry
    if(!g)return
    geometries.add(g)
    if(obj.isInstancedMesh)instances.add(obj)
    if(obj.isMesh){
      meshes++
      triangles+=(g.index??g.attributes.position).count/3*(obj.isInstancedMesh?obj.count:1)
    }
    for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
      if(!mat || materials.has(mat))continue
      materials.add(mat)
      for(const value of [...Object.values(mat),...Object.values(mat.uniforms??{}).map(u=>u.value)]){
        if(!value?.isTexture)continue
        textures.add(value)
      }
    }
  })
  const resources=[...geometries,...materials,...textures,...instances]
  const released=new Set()
  function record({target}){released.add(target)}
  for(const item of resources)item.addEventListener('dispose',record)
  dispose(scene)
  for(const item of resources)item.removeEventListener('dispose',record)
  assert.equal(released.size,resources.length,'unreleased scene resources')
  return {
    meshes,triangles,points,geometries:geometries.size,materials:materials.size,
    textures:textures.size,geometryBytes,textureBytes,
    resources:resources.length,disposeEvents:released.size
  }
}

function trial({world,Run,depths,dispose},detail) {
  const run=new Run(depths[0])
  const start=performance.now()
  const {scene,update}=world(run,detail)
  const buildMs=performance.now()-start
  update(false,{reducedMotion:false,reducedEffects:false})
  const counts=inventory(scene,dispose)
  return {counts,buildMs:+buildMs.toFixed(3)}
}

async function compare(beforeRoot,threeFile) {
  const before=await load(beforeRoot,threeFile),after=await load(current,threeFile)
  const result={
    scope:'Luminous Caverns entry. CPU scene construction, whole scene including culled and invisible geometry, no WebGL. Disposal counts indicate Three.js events, not GPU reclamation.',
    node:process.version,three:after.T.REVISION,warmups:1,samples:5,levels:[]
  }
  for(const detail of [0,2]){
    const a=trial(before,detail),b=trial(after,detail)
    const row={detail,before:{...a.counts,buildMs:[]},after:{...b.counts,buildMs:[]}}
    const both=[[before,row.before,a.counts],[after,row.after,b.counts]]
    for(let i=0;i<result.samples;i++){
      for(const [modules,dest,expected] of both){
        const {counts,buildMs}=trial(modules,detail)
        assert.deepEqual(counts,expected,'scene inventory drift')
        dest.buildMs.push(buildMs)
      }
      both.reverse()
    }
    for(const bucket of [row.before,row.after])bucket.medianMs=bucket.buildMs.toSorted((x,y)=>x-y)[2]
    result.levels.push(row)
  }
  return result
}

if(import.meta.main)console.log(JSON.stringify(await compare(...process.argv.slice(2)),null,2))
