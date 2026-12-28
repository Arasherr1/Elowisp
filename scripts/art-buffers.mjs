// Account for typed mesh and texture storage even when the camera culls a
// sector. The renderer can pad or duplicate these bytes on a real device.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { createServer } from 'vite'

function bytes(scene){
  const data=new Set(),pixels=new Set(),seen=new Set()
  let points=0
  function attribute(a){
    if(!a)return
    const array=a.isInterleavedBufferAttribute?a.data.array:a.array
    if(array)data.add(array.buffer)
  }
  function texture(t){
    if(t?.isTexture && t.image?.data)pixels.add(t.image.data.buffer)
  }
  scene.traverse(obj=>{
    const g=obj.geometry
    if(!g)return
    if(obj.isPoints)points+=g.attributes.position.count
    attribute(obj.instanceMatrix)
    attribute(obj.instanceColor)
    attribute(g.index)
    Object.values(g.attributes).forEach(attribute)
    Object.values(g.morphAttributes).flat().forEach(attribute)
    for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
      if(!mat || seen.has(mat))continue
      seen.add(mat)
      Object.values(mat).forEach(texture)
      for(const uniform of Object.values(mat.uniforms||{}))texture(uniform.value)
    }
  })
  const total=buffers=>[...buffers].reduce((n,b)=>n+b.byteLength,0)
  return [total(data),total(pixels),points]
}

async function audit(root,extra=false){
  const server=await createServer({
    root:resolve(root),configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
    optimizeDeps:{noDiscovery:true},logLevel:'error'
  })
  try{
    const {world}=await server.ssrLoadModule('/src/render/world.ts')
    const {Run}=await server.ssrLoadModule('/src/game/run.ts')
    const {catalog}=await server.ssrLoadModule('/src/levels/catalog.ts')
    const {dispose}=await server.ssrLoadModule('/src/render/art.ts')
    const {home}=await server.ssrLoadModule('/src/render/home.ts')
    const {fresh}=await server.ssrLoadModule('/src/game/save.ts')
    const data=fresh()
    data.unlockedLevel=16
    const forest=home(data,2,true)
    const results=[{name:'Home',counts:bytes(forest.scene)}]
    dispose(forest.scene)
    if(extra){
      const {depths,realms}=await server.ssrLoadModule('/src/levels/depths.ts')
      for(const [i,level] of depths.entries()){
        const {scene}=world(new Run(level),2)
        results.push({name:realms[i].name,counts:bytes(scene)})
        dispose(scene)
      }
      return results.slice(1)
    }
    return results.concat(catalog.map(({name,level})=>{
      const {scene}=world(new Run(level),2)
      const counts=bytes(scene)
      dispose(scene)
      return {name,counts}
    }))
  }finally{await server.close()}
}

const dirs=process.argv.slice(2)
assert.equal(dirs.length,2,'Supply the base and updated checkout directories')
const before=await audit(dirs[0]),after=await audit(dirs[1])
assert.deepEqual(before.map(r=>r.name),after.map(r=>r.name))
console.log('# Scene storage\n')
console.log('High detail at entry, including offscreen geometry. Each pair reads before / after. Buffers include indices and instance attributes. The texture column counts CPU pixel data. Points count available point vertices including pooled effects, which can be inactive. Driver allocations, materials and object overhead are excluded.\n')
console.log('| Stage | Geometry bytes | Texture bytes | Points |')
console.log('| --- | ---: | ---: | ---: |')
for(const [i,{name,counts}] of before.entries()){
  const pair=counts.map((v,j)=>v+' / '+after[i].counts[j])
  console.log('| '+[name,...pair].join(' | ')+' |')
}

for(const {name,counts} of await audit(dirs[1],true)){
  console.log('| '+[name,...counts.map(n=>'– / '+n)].join(' | ')+' |')
}
