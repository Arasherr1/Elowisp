import { Scene } from 'three'
import { gate } from './models/gate'
import { wisp } from './models/wisp'
import { woods } from './woods'
import { fireflies } from './particles'
import { floor } from './foliage'
import { gates } from '../game/home'
import type { SaveData } from '../game/save'
import { awakening } from './awakening'
import { garden } from './garden'
import { oval } from './art'

export function home(data:SaveData,detail=2) {
  const scene=new Scene()
  gates.slice(0,data.unlockedLevel).forEach((p,i)=>{
    const portal=gate()
    portal.position.set(p.x,0,p.z)
    if(data.unlockedLevel>1) {
      for(let j=0;j<=i;j++) {
        const gem=oval((j-i/2)*.26+.25,3.61,0,.059,.126,.059,
          i+1===data.unlockedLevel ? 0xffde80 : 0xb9e4f3)
        portal.add(gem)
      }
    }
    scene.add(portal)
  })
  const trees=woods(data,detail)
  const actors=wisp()
  const lights=fireflies()
  const life=awakening(data.unlockedLevel)
  scene.add(...floor(detail),...trees.chunks,actors,lights,life.root)
  if(data.flowers.length)scene.add(garden(data))
  return {scene,actors,lights,trees,life}
}
