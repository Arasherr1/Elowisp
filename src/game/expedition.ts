import { dawnState,recordDawn } from './dawnProgress'
import type { SaveData } from './save'

// A gate still has one garden flower. Each route can independently remember
// finding its variant. Slot 3 is the final seal, never a spawn index.
export type Milestone={stone:number,flower:boolean}
export const depthsHeader='X-Elowisp-Depths'
export const milestone=():Milestone=>({stone:0,flower:false})
export function expeditionStone(data:SaveData,number:number){
  const stone=data.depths?.[number-12]?.stone
  return stone===3?0:stone??0
}
export function markDepth(data:SaveData,number:number,stone:number,flower:boolean){
  const track=data.depths??=Array.from({length:4},milestone)
  const slot=track[number-12]
  const changed=slot.stone<stone || (flower && !slot.flower)
  slot.stone=Math.max(slot.stone,stone)
  // Preserve an unambiguous old Dawn discovery before sharing the key.
  if(flower && !slot.flower && dawnState(data,number).flower)recordDawn(data,number,{flower:true})
  slot.flower ||=flower
  if(flower && !data.flowers.includes('meadow-'+number))data.flowers.push('meadow-'+number)
  if(stone===3)data.unlockedLevel=Math.max(number+1,data.unlockedLevel)
  return changed
}
export function combineDepths(a:SaveData,b:SaveData){
  if(!a.depths && !b.depths)return {}
  const depths=Array.from({length:4},(_,i)=>{
    const x=a.depths?.[i]??milestone(),y=b.depths?.[i]??milestone()
    return {stone:Math.max(x.stone,y.stone),flower:x.flower||y.flower}
  })
  return {depths}
}
export function classic({depths:_,dawn:__,...data}:SaveData){return data}
export function preservesDepths(a:SaveData,b:SaveData){
  return !a.depths || a.depths.every((slot,i)=>{
    const next=b.depths?.[i]
    return !!next && next.stone>=slot.stone && (!slot.flower || next.flower)
  })
}
