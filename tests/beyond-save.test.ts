import { Mesh,Scene,ShaderMaterial } from 'three'
import { expect,it } from 'vitest'
import { forestRadius,GateLatch,inFrontOf } from '../src/game/gates'
import { homePlayer,homeSurface,interaction } from '../src/game/home'
import { distance } from '../src/game/player'
import { fresh,isSave,recordProgress } from '../src/game/save'
import { tuning } from '../src/game/tuning'
import { catalog } from '../src/levels/catalog'
import { dispose } from '../src/render/art'
import { souvenirs } from '../src/render/souvenirs'

it.each(catalog.slice(11))('can walk to $name from the previous clearing with no planted flowers',({level,gate})=>{
  const data={...fresh(),unlockedLevel:level.number}
  const player=homePlayer(), latch=new GateLatch()
  const previous=catalog[level.number===12?9:level.number-2].gate
  player.reset(inFrontOf(previous))
  // Walk along the front of the clearing before approaching the new gate.
  let remaining=4*tuning.fps
  const towards=(x:number,z:number)=>{
    if(--remaining<0)throw Error('Route to gate is obstructed')
    player.update(1/tuning.fps,{x,z,jump:false},()=>homeSurface(player,data))
    expect(player.grounded).toBe(true)
    return interaction(player,data,latch).gate
  }
  while(player.z<2.45)expect(towards(0,1)).toBe(-1)
  while(Math.abs(player.x-gate.x)>.05)expect(towards(Math.sign(gate.x),0)).toBe(-1)
  while(distance(player,gate)>forestRadius+tuning.speed/tuning.fps)expect(towards(0,-1)).toBe(-1)
  expect(towards(0,-1)).toBe(level.number-1)
})

it('reconstructs each reward exactly once after replay and reload, independent of flowers and quality',()=>{
  const data={...fresh(),unlockedLevel:12}
  const earned:string[]=[]
  for(const {level} of catalog.slice(11)){
    recordProgress(data,level.id,level.stones.length-1)
    const before=new Scene()
    souvenirs(before,data.unlockedLevel,0)
    expect(before.children.map(m=>m.name)).toEqual(earned)
    dispose(before)
    recordProgress(data,level.id,null)
    recordProgress(data,level.id,null)
    earned.push('souvenir-'+level.number)
    const restored=JSON.parse(JSON.stringify(data))
    expect(isSave(restored)).toBe(true)
    for(const detail of [0,1,2] as const){
      const scene=new Scene()
      const tick=souvenirs(scene,restored.unlockedLevel,detail)
      expect(scene.children.map(m=>m.name)).toEqual(earned)
      let released=0
      for(const reward of scene.children){
        if(!(reward instanceof Mesh) || !(reward.material instanceof ShaderMaterial))throw Error('Invalid reward')
        reward.geometry.addEventListener('dispose',()=>released++)
        reward.material.addEventListener('dispose',()=>released++)
        tick(4,false)
        expect(reward.material.uniforms.clock.value).toBe(detail?4:0)
        tick(6,true)
        expect(reward.material.uniforms.clock.value).toBe(0)
      }
      dispose(scene)
      expect(released).toBe(earned.length*2)
    }
  }
})
