import type { SaveData } from './save'
import type { Destination } from '../levels/destinations'
import { dawnState } from './dawnProgress'
import { expeditionStone } from './expedition'

export function canEnter(data:SaveData,gate:Destination){
  return gate.rank<=data.unlockedLevel
}

export function destinationState(data:SaveData,gate:Destination){
  const {rank,level,region}=gate
  const open=canEnter(data,gate)
  if(region==='depths'){
    const slot=data.depths?.[rank-12]
    return {open,completed:slot?.stone===3,flower:!!slot?.flower,stone:expeditionStone(data,rank)}
  }
  const checkpoint=data.checkpoint?.level===level.id?data.checkpoint.stone:0
  if(region==='dawn'){
    const {cycle,flower,stone}=dawnState(data,rank)
    return {open,completed:cycle>0,flower,stone}
  }
  return {open,completed:rank<data.unlockedLevel,flower:data.flowers.includes(level.id),stone:checkpoint}
}
