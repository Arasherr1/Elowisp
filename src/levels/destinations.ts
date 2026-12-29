import { catalog } from './catalog'
import { depths,realms } from './depths'
import type { Level } from './types'

// Map order and arch locations are presentation. rank and level.id are
// legacy access and inventory keys. The qualified ID identifies the actual
// puzzle, including when two stages use the same network keys.
export const regions={original:'Original World',dawn:'Beyond the Dawn',depths:'The Depths'}
export type Region=keyof typeof regions
export type Destination={
  id:string,region:Region,rank:number,level:Level,
  name:string,color:number,gate:{x:number,z:number},mission?:string,ending:string
}

const original=['river','wind','moth','glowing-forest','crystal-cave','frozen-forest','tree-of-life',
  'still-marsh','wind-cliffs','echo-cavern','dawn-summit']
const dawn=['rain-gardens','amber-conservatory','moonshadow-observatory','sea-of-memories']
const deep=['luminous-caverns','crimson-silk','astral-ocean','ember-depths']

export const destinations:Destination[]=[
  ...catalog.map((stage,i):Destination=>({
    ...stage,rank:stage.level.number,region:i<11?'original':'dawn',
    id:i<11?'original.'+original[i]:'dawn.'+dawn[i-11]
  })),
  ...realms.map((realm,i):Destination=>{
    const level=depths[i]
    const {x,z}=catalog[11+i].gate
    return {...realm,rank:level.number,level,region:'depths',id:'depths.'+deep[i],gate:{x:-x,z}}
  })
]

export function destinationFor(level:Level){
  return destinations.find(d=>d.level===level)!
}
