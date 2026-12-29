import { combineDawn,dawnState,recordDawn,type DawnMilestone } from './dawnProgress'
import { combineDepths,type Milestone } from './expedition'
import { levels } from '../levels/catalog'
import { spots } from './home'

export type SaveData={
  v:1
  unlockedLevel:number
  checkpoint:{level:string,stone:number}|null
  flowers:string[]
  planted:{spot:string,flower:string}[]
  awakened:string[]
  plantedAt?:number
  depths?:Milestone[]
  dawn?:DawnMilestone[]
}
export function fresh():SaveData {
  return {v:1,unlockedLevel:1,checkpoint:null,flowers:[],planted:[],awakened:[],plantedAt:0}
}

const places=spots.map(s=>s.id)
const fields=[...Object.keys(fresh()),'depths','dawn']

function record(v:unknown,keys:string[]):v is Record<string,unknown>{
  return typeof v==='object' && v!==null && !Array.isArray(v)
    && Object.keys(v).every(k=>keys.includes(k))
}

function integer(n:unknown,min:number,max:number):n is number {
  return typeof n==='number' && Number.isSafeInteger(n) && n>=min && n<=max
}

function subset(ids:unknown,allowed:string[]):ids is string[] {
  return Array.isArray(ids) && ids.length<=allowed.length && new Set(ids).size===ids.length
    && ids.every(id=>allowed.includes(id))
}

export function isSave(value:unknown):value is SaveData {
  if(!record(value,fields)||value.v!==1)return false
  const {unlockedLevel,checkpoint,flowers,planted,awakened,plantedAt}=value
  if(!integer(unlockedLevel,1,levels.length+1))return false
  if('plantedAt' in value && !integer(plantedAt,0,Number.MAX_SAFE_INTEGER))return false
  const available=levels.slice(0,unlockedLevel)
  if(checkpoint!==null){
    if(!record(checkpoint,['level','stone']))return false
    const level=available.find(l=>l.id===checkpoint.level)
    if(!level || !integer(checkpoint.stone,0,level.stones.length-1))return false
  }
  if(!subset(flowers,available.map(l=>l.id)) || !subset(awakened,places))return false
  if(awakened.length && !flowers.length)return false
  if('dawn' in value){
    const history=value.dawn
    if(!Array.isArray(history) || history.length!==4 || unlockedLevel<12)return false
    for(let i=0;i<4;i++){
      const slot:unknown=history[i]
      const level=levels[11+i]
      if(!record(slot,['stone','flower','cycle']) || !integer(slot.stone,0,level.stones.length-1)
        || typeof slot.flower!=='boolean' || !integer(slot.cycle,0,Number.MAX_SAFE_INTEGER))return false
      if(slot.flower && !flowers.includes(level.id))return false
      if(slot.stone>0 && unlockedLevel<level.number || slot.cycle>0 && unlockedLevel<=level.number)return false
    }
  }
  if('depths' in value){
    const track=value.depths
    if(!Array.isArray(track) || track.length!==4 || unlockedLevel<12)return false
    for(let i=0;i<4;i++){
      const slot:unknown=track[i]
      if(!record(slot,['stone','flower']) || !integer(slot.stone,0,3) || typeof slot.flower!=='boolean')return false
      const n=12+i
      if(slot.flower && !flowers.includes('meadow-'+n))return false
      if(slot.stone>0 && unlockedLevel<n || slot.stone===3 && unlockedLevel<=n)return false
    }
  }
  if(!Array.isArray(planted) || planted.length>flowers.length)return false
  const used=new Set<string>(), occupied=new Set<string>()
  for(const p of planted){
    if(!record(p,['spot','flower']))return false
    const {spot,flower}=p
    if(typeof spot!=='string' || !awakened.includes(spot) || occupied.has(spot))return false
    if(typeof flower!=='string' || !flowers.includes(flower) || used.has(flower))return false
    occupied.add(spot)
    used.add(flower)
  }
  return true
}

const union=(a:string[],b:string[])=>[...new Set([...a,...b])].sort()
function progress(local:SaveData,remote:SaveData) {
  // The rank may have been advanced by The Depths. Only a witnessed
  // Dawn clear supersedes its older in-progress checkpoint.
  const eligible=(data:SaveData,other:SaveData)=>{
    const cp=data.checkpoint
    if(!cp)return null
    const i=Number(cp.level.slice(7))-12
    return (other.dawn?.[i]?.cycle??0)>(data.dawn?.[i]?.cycle??0)?null:cp
  }
  const a=eligible(local,remote), b=eligible(remote,local)
  const rank=(id:string)=>levels.find(l=>l.id===id)!.number
  if(a && b){
    const diff=rank(a.level)-rank(b.level) || a.stone-b.stone
    return diff>=0 ? a : b
  }
  // Returning through a gate supersedes a stale checkpoint in that level.
  if(a && (remote.unlockedLevel<=rank(a.level) || rank(a.level)>=12))return a
  if(b && (local.unlockedLevel<=rank(b.level) || rank(b.level)>=12))return b
  return null
}

export function merge(local:SaveData,remote:SaveData):SaveData {
  const cp=progress(local,remote)
  // A newer empty placement list is meaningful: the last flower was picked up.
  const latest=local.plantedAt===undefined && remote.plantedAt===undefined
    ? (remote.planted.length ? remote : local)
    : (local.plantedAt??0)>=(remote.plantedAt??0)?local:remote
  return {
    v:1,...combineDepths(local,remote),...combineDawn(local,remote),
    unlockedLevel:Math.max(local.unlockedLevel,remote.unlockedLevel),
    checkpoint:cp && {...cp},
    flowers:union(local.flowers,remote.flowers),
    awakened:union(local.awakened,remote.awakened),
    planted:latest.planted.map(p=>({...p})),
    plantedAt:latest.plantedAt??0
  }
}

// Replaying an earlier gate must not erase a later stone on another route.
export function recordProgress(data:SaveData,level:string,stone:number|null) {
  const current=data.checkpoint
  const rank=(id:string)=>levels.find(l=>l.id===id)!.number
  if(rank(level)>=12)recordDawn(data,rank(level),stone===null?{completed:true}:{stone})
  if(stone===null)data.unlockedLevel=Math.max(data.unlockedLevel,rank(level)+1)
  if(current && rank(current.level)>rank(level))return
  if(stone===null)data.checkpoint=null
  else if(!current||current.level!==level||stone>current.stone)data.checkpoint={level,stone}
}

// A return trip banks a newly collected flower without changing any stone
// or treating a visit as a clear. The caller schedules a write only on change.
export function rememberFlower(data:SaveData,level:string,collected:boolean){
  if(!collected)return false
  const rank=Number(level.slice(7))
  if(rank>=12){
    if(dawnState(data,rank).flower)return false
    recordDawn(data,rank,{flower:true})
  }else if(data.flowers.includes(level))return false
  if(!data.flowers.includes(level))data.flowers.push(level)
  return true
}
