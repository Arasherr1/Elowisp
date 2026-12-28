import assert from 'node:assert/strict'
import { minerals } from '../../src/render/depths/minerals.ts'

export function validate(config) {
  const {name,version,seed,tolerance,palettes,sites}=config
  assert.equal(version,1)
  assert.equal(name,'Fluted spring geodes')
  assert(Number.isSafeInteger(seed) && seed>=0 && seed<2**32,'invalid seed')
  assert(Number.isFinite(tolerance) && tolerance>=.01 && tolerance<=.06,'unsafe simplification')
  assert.deepEqual(Object.keys(palettes),['basalt','azurite','iolite','fronds'])
  for(const row of Object.values(palettes)){
    assert.equal(row.length,5)
    assert(row.every(c=>typeof c==='string' && /^[a-f0-9]{6}$/.test(c)))
  }
  assert(sites.length>0 && sites.length<=10)
  for(const site of sites){
    assert(site.length===5 && site.every(Number.isFinite))
    const [x,z,w,h,swap]=site
    assert(x>=-8 && x<=60 && z> -18 && z< -12)
    assert(Math.abs(w)>=.5 && Math.abs(w)<=1.4 && h>=.6 && h<=1.4)
    assert(swap===0 || swap===1)
  }
}

function area(a,b,c) {
  const [x,y,z]=b.map((k,i)=>k-a[i]),[u,v,w]=c.map((k,i)=>k-a[i])
  return Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)*.5
}

export function inspect(points) {
  assert(points.length===3 || points.length===4)
  assert(points.every(p=>p.length===3 && p.every(Number.isFinite)),'invalid vertex')
  for(let i=2;i<points.length;i++){
    assert(area(points[0],points[i-1],points[i])>1e-6,'degenerate triangle')
  }
}

// Weld shared positions after quantising to 1/128 world unit. Preserve the
// per-face material index for hard boundaries. No CPU normals or UVs.
export function pack(faces,palette,sites) {
  const ids=new Map(),vertices=[],commands=[]
  function word(out,n){
    assert(Number.isInteger(n) && n>=0 && n<=65535)
    out.push(n&255,n>>8)
  }
  for(const {tier,color,points} of faces){
    inspect(points)
    assert([0,1,2].includes(tier) && Number.isInteger(palette[color]) && color<32)
    commands.push(color|(tier<<5)|((points.length-3)<<7))
    for(const p of points){
      const rounded=p.map(n=>Math.round(n*128)+32768),key=rounded.join(',')
      if(!ids.has(key)){
        ids.set(key,ids.size)
        rounded.forEach(n=>word(vertices,n))
      }
      word(commands,ids.get(key))
    }
  }
  const header=[]
  word(header,ids.size)
  const facets=Buffer.from(header.concat(vertices,commands)).toString('base64')
  return {vertices:ids.size,data:{palette,sites,facets}}
}

// Exercise the renderer's actual decoding and all three detail paths. z<-12
// confines all faces to one existing ridge batch behind the optional flower.
export function verify(data,faces) {
  const levels=[]
  for(let detail=0;detail<=2;detail++){
    const expected=faces.filter(f=>f.tier<=detail)
    let n=0,triangles=0,vertices=0,maxZ=-Infinity
    minerals(data,detail,(color,...points)=>{
      inspect(points)
      const [x,z,w,h,swap]=data.sites[Math.floor(n/expected.length)]
      const src=expected[n++%expected.length]
      let key=src.color
      if(swap && key>=5 && key<15)key+=key<10?5:-5
      assert.equal(color,data.palette[key])
      assert.equal(points.length,src.points.length)
      points.forEach(([a,b,c],i)=>{
        assert(c< -12,'outside ridge')
        maxZ=Math.max(maxZ,c)
        const [u,v,t]=src.points[i]
        assert(Math.abs((a-x)/w-u)<=.004 && Math.abs(b/h-v)<=.004 && Math.abs(c-z-t)<=.004)
      })
      triangles+=points.length-2
      vertices+=points.length
    })
    assert.equal(n,data.sites.length*expected.length)
    assert(triangles<=4200 && vertices<8000)
    levels.push({detail,triangles,vertices,maxZ,geometryBytes16BitIndices:vertices*16+triangles*6})
  }
  assert(levels[2].triangles>levels[1].triangles && levels[1].triangles>levels[0].triangles)
  return levels
}
