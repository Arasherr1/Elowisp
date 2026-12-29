import type { SaveData } from './save'

// Stone 3 at Rain is a checkpoint, while the same number means a seal
// in the Depths. Reset only the completed route's stone on each clear.
// A positive cycle witnesses a completion. This is a conflict clock, not a
// count of historical plays (concurrent clears may be the same crossing).
export type DawnMilestone = {stone:number,flower:boolean,cycle:number}
export const dawnHeader='X-Elowisp-Dawn'

// Cache-only evidence. A classic browser could see the inventory while
// its server hid the Depths track. Never serialize this into a save.
export const projectedFlowers=new WeakMap<SaveData,readonly string[]>()

export function dawnState(data:SaveData,rank:number):DawnMilestone{
  const slot=data.dawn?.[rank-12]
  const id='meadow-'+rank
  // A legacy inventory key with no corresponding Depths pickup is evidence
  // of a Dawn pickup. If both are present the Dawn discovery is unknown.
  const found=rank<=data.unlockedLevel && data.flowers.includes(id) && !data.depths?.[rank-12]?.flower &&
    !projectedFlowers.get(data)?.includes(id)
  const stone=data.checkpoint?.level===id?data.checkpoint.stone:0
  return {stone:Math.max(slot?.stone??0,stone),
    flower:found || !!slot?.flower,cycle:slot?.cycle??0}
}

export function recordDawn(data:SaveData,rank:number,change:{stone?:number,flower?:boolean,completed?:boolean}){
  // A rollback client may have advanced the classic checkpoint or picked
  // up a flower while retaining an older, hidden Dawn record.
  const history=data.dawn=Array.from({length:4},(_,i)=>dawnState(data,12+i))
  const slot=history[rank-12]
  slot.flower ||= !!change.flower
  if(change.completed){
    // Consecutive notifications without another stone are idempotent.
    if(slot.cycle===0 || slot.stone>0)slot.cycle=Math.min(Number.MAX_SAFE_INTEGER,slot.cycle+1)
    slot.stone=0
  }else slot.stone=Math.max(slot.stone,change.stone??0)
}

export function combineDawn(a:SaveData,b:SaveData){
  // Capture legacy checkpoints before the single classic field is merged.
  if(!a.dawn && !b.dawn && !(a.depths && b.depths) && ![a,b].some(data=>data.checkpoint && Number(data.checkpoint.level.slice(7))>=12))return {}
  const dawn=Array.from({length:4},(_,i)=>{
    const x=dawnState(a,i+12),y=dawnState(b,i+12)
    const newest=x.cycle>y.cycle || x.cycle===y.cycle && x.stone>=y.stone ? x : y
    // A fifteen-gate projection can hide a Depths discovery while showing
    // its inventory ID. Only union flower witnesses across that ambiguity.
    const shared=a.depths?.[i]?.flower || b.depths?.[i]?.flower
    const flower=shared
      ? !!(a.dawn?.[i]?.flower || b.dawn?.[i]?.flower || a.depths && x.flower || b.depths && y.flower)
      : x.flower || y.flower
    return {...newest,flower}
  })
  return a.dawn || b.dawn || dawn.some(d=>d.stone || d.flower)?{dawn}:{}
}

export function preservesDawn(a:SaveData,b:SaveData){
  return !a.dawn || a.dawn.every((slot,i)=>{
    const next=b.dawn?.[i]
    return !!next && (!slot.flower || next.flower) &&
      (next.cycle>slot.cycle || next.cycle===slot.cycle && next.stone>=slot.stone)
  })
}

export function withoutDawn({dawn:_,...data}:SaveData){return data}
