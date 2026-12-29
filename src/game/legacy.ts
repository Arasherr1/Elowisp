import { classic,combineDepths } from './expedition'
import { merge, type SaveData } from './save'

export const catalogHeader='X-Elowisp-Catalog'
export const catalogVersion='7'

// These are the limits of the shipped three-meadow client. Keep them independent
// of future additions to the level files or the forest.
const lastStone=new Map([['meadow-1',6],['meadow-2',7],['meadow-3',5]])
const spots=new Set(['mushroom-a','mushroom-b','leaf-a','leaf-b'])
const visible=(p:SaveData['planted'][number])=>spots.has(p.spot) && lastStone.has(p.flower)
function visibleCheckpoint(cp:SaveData['checkpoint']){
  return !cp || cp.stone<=(lastStone.get(cp.level)??-1)
}

// Apply after isSave() so every planted ID is already a member of the save.
export function fitsLegacy(data:SaveData){
  return !data.depths && !data.dawn && data.unlockedLevel<=4 && visibleCheckpoint(data.checkpoint) &&
    data.flowers.every(id=>lastStone.has(id)) && data.awakened.every(id=>spots.has(id))
}

export function legacyView(data:SaveData):SaveData{
  const flowers=data.flowers.filter(id=>lastStone.has(id))
  return {
    ...classic(data), unlockedLevel:Math.min(4,data.unlockedLevel),
    checkpoint:visibleCheckpoint(data.checkpoint)?data.checkpoint:null,
    flowers, planted:data.planted.filter(visible),
    // The old validator forbids awakened sites without any visible flowers.
    awakened:flowers.length?data.awakened.filter(id=>spots.has(id)):[],
  }
}

// An old client edits only the visible subset. Hidden plants own both their
// flower and their site. A collision cannot be resolved by silently uprooting one.
export function restoreLegacy(current:SaveData, old:SaveData):SaveData|null{
  const hidden=current.planted.filter(p=>!visible(p))
  if(hidden.some(h=>old.planted.some(p=>p.spot===h.spot || p.flower===h.flower)))return null
  return {
    ...old,...combineDepths(current,old),...(current.dawn && {dawn:current.dawn}),
    unlockedLevel:Math.max(current.unlockedLevel,old.unlockedLevel),
    checkpoint:visibleCheckpoint(current.checkpoint)?old.checkpoint:current.checkpoint,
    flowers:[...new Set([...current.flowers,...old.flowers])],
    awakened:[...new Set([...current.awakened,...old.awakened])],
    planted:[...old.planted,...hidden]
  }
}

// A queued, offline legacy record may predate the first full catalog GET.
// Resolve progress first and leave the server layout intact on a hidden collision.
export function mergeLegacy(old:SaveData, full:SaveData):SaveData{
  const combined=merge(old,legacyView(full))
  return restoreLegacy(full,combined) ?? {
    ...merge(old,full),planted:full.planted,plantedAt:full.plantedAt??0
  }
}

// Catalog 7 established the extended forest. Its original clients send no
// gate count. Later releases share those same planting sites and v1 schema.
export const gatesHeader='X-Elowisp-Gates'
export function gateView(data:SaveData,count:number):SaveData{
  const visible=(id:string)=>Number(id.slice('meadow-'.length))<=count
  const flowers=data.flowers.filter(visible)
  return {...classic(data),unlockedLevel:Math.min(count+1,data.unlockedLevel),flowers,
    checkpoint:data.checkpoint && visible(data.checkpoint.level)?data.checkpoint:null,
    awakened:flowers.length?data.awakened:[],planted:data.planted.filter(p=>visible(p.flower))}
}

export function restoreGates(full:SaveData,old:SaveData,count:number):SaveData|null{
  const view=gateView(full,count)
  const hidden=full.planted.filter(p=>!view.flowers.includes(p.flower))
  if(hidden.some(h=>old.planted.some(p=>p.spot===h.spot)))return null
  const unchanged=old.planted.length===view.planted.length && old.planted.every((p,i)=>
    p.spot===view.planted[i].spot && p.flower===view.planted[i].flower)
  return {...old,...combineDepths(full,old),...(full.dawn && {dawn:full.dawn}),unlockedLevel:Math.max(old.unlockedLevel,full.unlockedLevel),
    checkpoint:full.checkpoint && !view.checkpoint?full.checkpoint:old.checkpoint,
    flowers:[...new Set([...full.flowers,...old.flowers])],
    awakened:[...new Set([...full.awakened,...old.awakened])],
    planted:unchanged?full.planted:[...old.planted,...hidden]}
}
