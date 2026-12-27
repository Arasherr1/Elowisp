import { it,expect } from 'vitest'
import { Mesh,NearestFilter,ShaderMaterial } from 'three'
import { Riverbed } from '../src/render/biomes/water'
import { bank } from '../src/levels/types'
import { Light } from '../src/game/light'
import { Player } from '../src/game/player'
import { tuning } from '../src/game/tuning'
import { lily,magic } from '../src/render/magic'
import { dispose } from '../src/render/art'

it('separates shelter, silhouettes and depth and keeps dry land data immutable',()=>{
  const lands=[bank(-2,4)]
  const bed=new Riverbed(40,lands)
  const read=(x:number,z:number,ch=0)=>bed.field[4*((z+16)*12*bed.width+(x+16)*12)+ch]
  expect(read(1,2)).toBeGreaterThan(read(1,3))
  expect(read(1,3)).toBeGreaterThan(read(1,6))
  expect(read(1,6)).toBe(0)
  bed.obstruction(1,6,.71)
  bed.reflect(1,6,1,2,211)
  expect(read(1,6,1)).toBe(211)
  expect(read(1,6,3)).toBe(255)
  expect(read(1,6)).toBe(0)
  const map=bed.texture()
  expect(map.minFilter).toBe(NearestFilter)
  expect(map.image.data).toBe(bed.field)
  expect(lands).toEqual([bank(-2,4)])
  map.dispose()
})

it('keeps a warning lily fully open at its original radius with motion disabled',()=>{
  const pad=lily()
  const bud={x:1,y:0,z:2,openness:1,blinking:false}
  const uniforms=((pad.root.children[0] as Mesh).material as ShaderMaterial).uniforms
  pad.update(bud,3)
  const radius=pad.root.scale.x
  pad.update({...bud,blinking:true},4,true)
  expect(pad.root.scale.x).toBe(radius)
  expect(pad.root.position.toArray()).toEqual([1,0,2])
  expect([uniforms.openness.value,uniforms.warning.value,uniforms.drift.value]).toEqual([1,1,0])
  pad.update({...bud,openness:0},5,true)
  expect(uniforms.openness.value).toBe(0)
  expect(pad.root.position.y).toBeLessThan(0)
  dispose(pad.root)
})

it('projects leaning wood continuously without changing the water depth',()=>{
  const bed=new Riverbed(12,[])
  bed.reflectWood([[1,-.58,-4],[3,2.42,-4],[4,3.42,-4]],.28,.06)
  for(let i=0;i<20;i++){
    const x=1+2*i/20,z=-4+.87*3*i/20
    const j=4*(Math.floor((z+16)*12)*bed.width+Math.floor((x+16)*12))
    expect(Array.from(bed.field.slice(j,j+4))).toEqual([0,116,0,0])
  }
})

it('keeps the light radius accurate when pickup becomes available',()=>{
  const marker=magic(),light=new Light({x:0,y:0,z:0}),player=new Player({x:2,z:0})
  const field=marker.root.children[0] as Mesh
  const ready=(field.material as ShaderMaterial).uniforms.ready
  for(const available of [false,true]){
    marker.update(light,player,0,true,false,available)
    expect(ready.value).toBe(available)
    expect(field.scale.x).toBe(tuning.radius)
  }
  light.mode='held'
  marker.update(light,player,0)
  expect(field.scale.x).toBe(tuning.shield)
  expect(ready.value).toBe(true)
  dispose(marker.root)
})
