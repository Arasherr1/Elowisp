import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync,lstatSync,readFileSync,writeFileSync,mkdirSync,renameSync,realpathSync,rmSync } from 'node:fs'
import { dirname,isAbsolute,join,relative,resolve,sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { garden,mesh } from './garden.mjs'
import { inspect,pack,validate,verify } from './pack.mjs'
import { comparison,png,preview,sheet } from './preview.mjs'
import { atlas } from './materials.mjs'

const root=realpathSync(fileURLToPath(new URL('../..',import.meta.url)))
const sourceDir=join(root,'src/render/depths')
const parameters=readFileSync(new URL('./spring.json',import.meta.url))
const sha=data=>createHash('sha256').update(data).digest('hex')

// Atomic files in a private job directory. An interrupted write never leaves
// a partial TS module or follows a pre-existing output file's symlink.
const header='// Original Elowisp artwork. Rebuild with studio/graphics/generate.mjs.\n'
function put(dir,name,body){
  const target=join(dir,name)
  const existing=lstatSync(target,{throwIfNoEntry:false})
  if(existing){
    assert(existing.isFile() && existing.size<=1024*1024,'unsafe destination')
    const raw=readFileSync(target)
    if(raw.equals(Buffer.from(body)))return
    assert(dir===sourceDir && raw.toString().startsWith(header),'use a fresh output directory')
  }
  const temp=join(dir,'.'+name+'.'+process.pid)
  writeFileSync(temp,body,{mode:0o600,flag:'wx'})
  try{renameSync(temp,target)}
  catch(error){rmSync(temp,{force:true});throw error}
}

export function generate(dest,mode){
  assert(dest && isAbsolute(dest) && [undefined,'--integrate','--check'].includes(mode),
    'Usage: node studio/graphics/generate.mjs /absolute/output [--integrate|--check]')
  dest=resolve(dest)
  const outside=path=>relative(root,path).split(sep)[0]==='..'
  assert(outside(dest),'keep artifacts outside the game repository')
  let ancestor=dest
  while(!existsSync(ancestor)){
    const parent=dirname(ancestor)
    assert(parent!==ancestor,'output parent is not accessible')
    ancestor=parent
  }
  assert(realpathSync(ancestor)===ancestor,'reject symlinked destination')
  mkdirSync(dest,{recursive:true,mode:0o700})
  const directory=realpathSync(dest)
  assert(outside(directory),'artifact directory points into the game repository')

  const config=JSON.parse(parameters)
  validate(config)
  const source=garden(config),high=mesh(source),runtime=mesh(source,config.tolerance)
  for(const f of high)inspect(f.points)
  const {vertices,data}=pack(runtime,source.swatch,config.sites)
  const levels=verify(data,runtime)
  const name='spring.generated.ts'
  const ts=header+'export const spring = '+JSON.stringify(data)+'\n'
  assert(Buffer.byteLength(ts)<8192,'packed asset exceeds 8 KiB')
  const original=JSON.stringify({palette:source.swatch,sites:config.sites,faces:high})+'\n'
  const ref=preview({data,faces:high}),optimized=preview({data}),low=preview({data,detail:0})
  const diff=comparison(ref,optimized)
  assert(diff.changeFraction<.05 && diff.silhouetteFraction<.01,'review simplification')
  const {image,registry,size,unique}=atlas(config)
  const outputs={
    'source.json':original,[name]:ts,
    'comparison.png':png(sheet([ref,optimized,low]),2),
    'preview.png':png(sheet([-.48,0,.48].map(angle=>preview({data,angle}))),2),
    'materials.png':png(image),
    'materials.json':JSON.stringify({tileSize:size,registry},null,2)+'\n'
  }
  const counts=list=>list.reduce((n,f)=>n+f.points.length-2,0)
  const manifest={
    asset:config.name,version:config.version,seed:config.seed,parametersSHA256:sha(parameters),
    origin:'Original Elowisp procedural artwork. Project source terms. No third-party assets.',
    generator:'studio/graphics/generate.mjs',node:process.version,zlib:process.versions.zlib,
    source:{format:'unindexed authoring JSON',bytes:Buffer.byteLength(original),trianglesPerModel:counts(high),
      positionReferences:high.reduce((n,f)=>n+f.points.length,0)},
    optimized:{format:'indexed, quantised TS module',bytes:Buffer.byteLength(ts),gzipBytes:gzipSync(ts).length,
      sourceToModuleRatio:original.length/ts.length,trianglesPerModel:counts(runtime),uniquePositions:vertices,
      positionReferences:runtime.reduce((n,f)=>n+f.points.length,0),sites:data.sites.length,levels,
      sharedMaterials:1,newTextures:0,compatibility:'Grove ridge, vertex pigment, browser atob. Validate in WebGL separately.'},
    preview:{kind:'Orthographic CPU asset comparison, no game shaders',order:['source','optimized','low'],...diff},
    atlas:{scope:'offline only',uniqueTiles:unique,rgbBytes:image.rgb.length*3,pngBytes:outputs['materials.png'].length},
    files:Object.entries(outputs).map(([file,body])=>({file,bytes:Buffer.byteLength(body),sha256:sha(body)}))
  }
  assert(realpathSync(sourceDir)===sourceDir,'unexpected renderer symlink')
  if(mode==='--check')assert(readFileSync(join(sourceDir,name),'utf8')===ts,'stale generated module')
  for(const [file,body] of Object.entries(outputs))put(directory,file,body)
  put(directory,'manifest.json',JSON.stringify(manifest,null,2)+'\n')
  if(mode==='--integrate')put(sourceDir,name,ts)
  return {name,bytes:ts.length,triangles:levels.map(s=>s.triangles),sha256:sha(ts)}
}

if(import.meta.main){
  const [dest,mode,...rest]=process.argv.slice(2)
  assert.equal(rest.length,0,'unexpected arguments')
  console.log(JSON.stringify(generate(dest,mode)))
}
