import { expect,it } from 'vitest'
import { BufferGeometry,DataTexture,Mesh,NearestFilter,Scene,ShaderMaterial,Texture } from 'three'
import { Depths } from '../src/game/depths'
import { Run } from '../src/game/run'
import { View } from '../src/game/camera'
import { depths } from '../src/levels/depths'
import { dispose } from '../src/render/art'
import { depthsView } from '../src/render/depths'
import { ending } from '../src/render/ending'

function visit(index:number,quality:0|1|2=2,ultra=false){
  const scene=new Scene()
  const run=new Run(depths[index],0),journey=run.journey as Depths
  const tick=depthsView(journey,scene,quality,undefined,ultra)
  const mesh=(name:string)=>scene.getObjectByName(name) as Mesh<BufferGeometry,ShaderMaterial>
  tick(false)
  return {scene,run,journey,tick,mesh}
}

it('keeps both edge poses and the apex of the bell under the rider on each lift',()=>{
  const {scene,run,journey,tick,mesh}=visit(2)
  const ferry=mesh('bell-ferry')
  const keys={x:0,z:0,jump:true,light:false,release:false,aimX:0,aimZ:0}
  for(const span of journey.spans.slice(0,4)){
    journey.reset(span.index)
    run.player.reset(span.launch,span.launch.y)
    span.active=true
    journey.motion(1/60,keys)
    for(const dt of [0,1.275,1.25]){
      journey.update(dt)
      run.time+=dt
      tick(span.index===3)
      expect(ferry.visible).toBe(true)
      expect(ferry.position.x).toBe(run.player.x)
      expect(ferry.position.z).toBe(run.player.z)
      expect(ferry.position.y+.73*ferry.scale.y).toBeCloseTo(run.player.y,5)
    }
    journey.update(.04)
    tick(false)
    expect(ferry.visible).toBe(false)
    expect(journey.progress).toBe(span.index+1)
  }
  dispose(scene)
})

it.each([true,false])('stages a seekable farewell in place, with reduction %s',reduced=>{
  const {scene,run,journey,tick,mesh}=visit(2)
  run.player.reset(run.exit,run.exit.y)
  journey.reset(4)
  run.time=7
  tick(reduced)
  const singer=mesh('tide-singer')
  const camera=new View()
  camera.resize(720,1600)
  camera.track(run.exit.x,run.exit.y,run.exit.z,0,true)
  run.complete=true
  const movie=ending(run,scene,camera,reduced)
  function at(t:number){
    run.time=7+t
    movie.update(t)
    tick(reduced)
    singer.updateMatrix()
    return singer.matrix.toArray()
  }
  const first=at(0),mid=at(movie.duration*.56),last=at(movie.duration*.94)
  expect(mid).toEqual(at(movie.duration*.56))
  if(reduced)expect(last).toEqual(first)
  else {
    expect(last[14]).toBeLessThan(first[14]-5)
    expect(mid).not.toEqual(first)
  }
  expect(run.complete).toBe(true)
  expect(journey.progress).toBe(4)
  dispose(scene)
})

it.each([0,1,2])('generates repeatable pixel atlases and releases each scene texture in chamber %i',index=>{
  function sample(ultra:boolean){
    const {scene,mesh}=visit(index,2,ultra)
    const sheet=mesh('nursery').material.uniforms.sheet.value as DataTexture
    const maps=new Set<Texture>([sheet])
    if(index===2)maps.add(mesh('tide-singer').material.uniforms.skin.value)
    const signatures=[...maps].map(map=>{
      expect(map).toBeInstanceOf(DataTexture)
      expect(map.magFilter).toBe(NearestFilter)
      expect(map.minFilter).toBe(NearestFilter)
      map.addEventListener('dispose',()=>expect(maps.delete(map)).toBe(true))
      const bytes=map.image.data as Uint8Array
      let sum=0
      for(const value of bytes)sum=(Math.imul(sum,31)+value)>>>0
      return [bytes.length,sum]
    })
    dispose(scene)
    expect(maps.size).toBe(0)
    return signatures
  }
  const high=sample(false)
  expect(high).toEqual(sample(false))
  if(index===2)expect(sample(true)[1][0]).toBeGreaterThan(high[1][0])
})
