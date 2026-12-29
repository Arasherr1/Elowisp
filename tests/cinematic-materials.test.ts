import { expect,it } from 'vitest'
import * as T from 'three'
import { bank,pos,target } from '../src/levels/types'
import { dispose } from '../src/render/art'
import { bankSprays,sprays } from '../src/render/biomes/bankSprays'
import { Grove } from '../src/render/biomes/mesh'
import { Riverbed,water } from '../src/render/biomes/water'
import { illuminate } from '../src/render/illumination'
import { Live } from '../src/render/live'
import { engrave,pigmentTexture,surfaces } from '../src/render/pigments'
import { budget,type Detail } from '../src/render/quality'

it('reproduces each relief tile and keeps glaze out of dry bark',()=>{
  const atlas=pigmentTexture(),bytes=engrave()
  expect([atlas.image.width,atlas.image.height,atlas.format]).toEqual([512,512,T.RGFormat])
  expect([atlas.minFilter,atlas.magFilter]).toEqual([T.NearestFilter,T.NearestFilter])
  expect(bytes.length).toBe(512*512*2)
  const cached=atlas.image.data as Uint8Array
  expect(bytes.every((v,i)=>v===cached[i])).toBe(true)
  const signatures=new Set<number>()
  for(const [family,slot] of Object.entries(surfaces)){
    let hash=0,dark=0,light=0,glaze=0
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const i=2*(x+128*(slot%4)+512*(y+128*Math.floor(slot/4)))
      if(bytes[i]<96)dark++
      if(bytes[i]>155)light++
      if(bytes[i+1])glaze++
      hash=Math.imul(hash,31)+bytes[i]
    }
    expect(Math.min(dark,light),family).toBeGreaterThan(0)
    if(family==='bark')expect(glaze).toBe(0)
    if(family==='metal'||family==='crystal')expect(glaze).toBeGreaterThan(0)
    signatures.add(hash)
  }
  expect(signatures.size).toBe(16)
  atlas.dispose()
})

// Use Three's actual include sites to catch an upstream shader chunk rename.
function prepare(material:T.MeshBasicMaterial){
  const shader={...T.ShaderLib.basic,uniforms:{}} as Parameters<T.Material['onBeforeCompile']>[0]
  material.onBeforeCompile(shader,{} as T.WebGLRenderer)
  return shader
}

function sample(detail:Detail,ultra=false){
  const scene=new T.Scene(),group=new T.Group()
  const grove=new Grove(8,detail,7)
  grove.surface('moss',0x668844,[0,0,0],[0,0,1],[1,0,1])
  grove.finish(group)
  const terrain=(group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>).material
  const river=new T.Group()
  water(grove,new Riverbed(7,[bank(0,3)]),river,new T.Vector3())
  const pool=(river.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>).material
  const arch=new T.Group(),stone=new T.MeshBasicMaterial(),glass=new T.MeshBasicMaterial({transparent:true})
  arch.userData.surface='carved'
  arch.position.set(6,3,1)
  const lamp=new T.Mesh(new T.BoxGeometry(),glass)
  lamp.position.set(1,2,3)
  lamp.userData.beacon=true
  arch.add(lamp,new T.Mesh(lamp.geometry,stone))
  scene.add(group,river,arch)
  const tick=illuminate(scene,detail,ultra,0xe2c099)
  const shader=prepare(stone)
  const atlas=terrain.uniforms.engravings.value as T.DataTexture
  return {scene,terrain,pool,stone,glass,lamp,tick,shader,atlas}
}

it('binds a single scene engraving to the grove and inherited opaque arch with live world-space lighting',()=>{
  const {scene,terrain,glass,lamp,tick,shader,atlas}=sample(2)
  const u=shader.uniforms
  expect(shader.vertexShader).toContain('inkPose=position')
  expect(shader.fragmentShader).toContain('diffuseColor.rgb=paint(')
  expect(u.cell.value).toBe(surfaces.carved)
  expect(u.engravings.value).toBe(atlas)
  expect(prepare(glass).uniforms.engravings).toBeUndefined()
  expect(u.carried).toBe(terrain.uniforms.carried)
  tick(pos(3,2,1),pos(5,4,3))
  expect(u.feet.value.toArray()).toEqual([3,1,2])
  expect(u.carried.value.toArray()).toEqual([5,3,4,1])
  expect(u.beacon.value.toArray()).toEqual([7,5,4])
  lamp.visible=false
  tick(pos(0))
  expect(u.beacon.value.y).toBeLessThan(-20)
  expect(u.carried.value.w).toBe(0)
  dispose(scene)
})

it('isolates scene uniforms and releases a shared texture once even before first draw',()=>{
  const a=sample(2),b=sample(2)
  expect(a.atlas.uuid).not.toBe(b.atlas.uuid)
  expect(a.atlas.image.data===b.atlas.image.data).toBe(true)
  a.tick(pos(9))
  b.tick(pos(1))
  expect(a.terrain.uniforms.feet.value.x).toBe(9)
  const released:string[]=[]
  for(const texture of [a.atlas,b.atlas])texture.addEventListener('dispose',()=>released.push(texture.uuid))
  dispose(a.scene)
  expect(released).toEqual([a.atlas.uuid])
  dispose(b.scene)
  expect(released).toEqual([a.atlas.uuid,b.atlas.uuid])
})

it('propagates four budgets to real water and terrain shaders with independent program keys',()=>{
  const keys=new Set<string>()
  for(const [detail,ultra] of [[0,false],[1,false],[2,false],[2,true]] as const){
    const {scene,pool,stone,terrain,shader}=sample(detail,ultra)
    const profile=budget(detail,false,ultra)
    expect(pool.defines).toMatchObject({MARSH:1,CURRENT:profile.water,REFLECTIONS:profile.reflections})
    expect(terrain.defines).toMatchObject({INK_TIER:profile.tier,LAMP_TIER:profile.lighting})
    expect(shader.uniforms.density.value).toBe(profile.texels)
    keys.add(stone.customProgramCacheKey())
    dispose(scene)
  }
  expect(keys.size).toBe(4)
  const high=budget(2,false),ultra=budget(2,false,true)
  expect(ultra.geometry).toBe(high.geometry)
  for(const key of ['texels','vegetation','particles','creature','background'] as const)
    expect(ultra[key],key).toBeGreaterThan(high[key])
})

it('keeps all eight indexed bank silhouettes distinct with transparent margins and safe palette indices',()=>{
  const data=sprays()
  expect(data.length).toBe(80*80*8)
  expect(data.every(v=>v%32===0 && v<=7*32)).toBe(true)
  const masks=new Set<string>()
  for(let i=0;i<8;i++){
    const tile=data.subarray(i*6400,(i+1)*6400)
    expect(tile.some(v=>v!==0)).toBe(true)
    expect(tile.every((v,j)=>!v || (j%80>0 && j%80<79 && j<79*80))).toBe(true)
    masks.add(tile.map(v=>Number(v!==0)).join(''))
  }
  expect(masks.size).toBe(8)
})

function verge(stage:number,detail:Detail,ultra=false){
  const live=new Live(detail,ultra)
  bankSprays(live,stage,[target(40,0,5),bank(50,51)])
  expect(live.root.children).toHaveLength(0)
  bankSprays(live,stage,[bank(-16,16,4)])
  const mesh=live.root.getObjectByName('Herbarium') as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  return {live,mesh}
}

it('keeps the path clear in all eleven biomes and home, excluding trailing vines from winter banks',()=>{
  for(let stage=0;stage<=11;stage++){
    const {mesh,live}=verge(stage,2)
    const {site,form}=mesh.geometry.attributes
    expect(mesh.geometry.instanceCount).toBeGreaterThan(0)
    expect([site.count,form.count]).toEqual([mesh.geometry.instanceCount,mesh.geometry.instanceCount])
    let trails=0,clear=true
    for(let i=0;i<site.count;i++){
      const z=site.getZ(i),scale=site.getW(i)
      if(Math.abs(z)<1.7 || (z>0 && scale>.5))clear=false
      if(scale<0){
        trails++
        if(form.getX(i)!==6 || z<2)clear=false
      }
    }
    expect(clear).toBe(true)
    expect(trails===0).toBe(stage===6 || stage===11)
    dispose(live.root)
  }
})

it('adds instances at Ultra and keeps the same bank seeds and star response after a reduced-motion rebuild',()=>{
  const a=verge(1,2),b=verge(1,2,true),c=verge(1,2,true)
  expect(b.mesh.geometry.instanceCount).toBeGreaterThan(a.mesh.geometry.instanceCount)
  for(const name of ['site','form'])
    expect(c.mesh.geometry.attributes[name].array).toEqual(b.mesh.geometry.attributes[name].array)
  c.live.tick(12,true,pos(2,3,1),.9)
  const u=c.mesh.material.uniforms
  expect([u.clock.value,u.enabled.value]).toEqual([0,0])
  expect(u.star.value.toArray()).toEqual([2,1,3])
  const atlas=u.atlas.value as T.DataTexture
  expect(atlas.format).toBe(T.RedFormat)
  let released=0
  atlas.addEventListener('dispose',()=>released++)
  for(const {live} of [a,b,c])dispose(live.root)
  expect(released).toBe(1)
})
