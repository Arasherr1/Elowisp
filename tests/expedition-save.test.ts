import {expect,it,vi} from 'vitest'
import { fresh,isSave,merge } from '../src/game/save'
import { classic,expeditionStone,markDepth,preservesDepths } from '../src/game/expedition'
import { gateView,legacyView,restoreGates,restoreLegacy } from '../src/game/legacy'
import { catalog } from '../src/levels/catalog'
import { spots } from '../src/game/home'
import { Saves } from '../src/net/saves'

it('does not infer a new ending from the old rank or spend a Rain Gardens stone',()=>{
  const old={...fresh(),unlockedLevel:12,checkpoint:{level:'meadow-12',stone:3}}
  expect(expeditionStone(old,12)).toBe(0)
  for(let n=12;n<=15;n++){
    expect(old.unlockedLevel).toBe(n)
    markDepth(old,n,2,true)
    expect(expeditionStone(old,n)).toBe(2)
    expect(isSave(old)).toBe(true)
    markDepth(old,n,3,true)
    expect(expeditionStone(old,n)).toBe(0)
    expect(isSave(old)).toBe(true)
  }
  expect(old.unlockedLevel).toBe(16)
  expect(old.checkpoint).toEqual({level:'meadow-12',stone:3})
  expect(old.flowers.length).toBe(4)
  expect(markDepth(old,15,1,true)).toBe(false)
})
it('rejects out-of-catalog, incomplete and unknown route fields',()=>{
  const data={...fresh(),unlockedLevel:12}
  for(const bad of [{stone:1.5,flower:false},{stone:4,flower:false},{stone:0,flower:true},
    {stone:0,flower:false,skip:true},{stone:1,flower:1},{stone:3,flower:false}]){
    expect(isSave({...data,depths:[bad,...Array(3).fill({stone:0,flower:false})]})).toBe(false)
  }
  expect(isSave({...data,depths:Array(4).fill({stone:1,flower:false})})).toBe(false)
})
it('projects all supported catalog sizes and retains the maximum representative v1 record',()=>{
  const flowers=catalog.map(c=>c.level.id),awakened=spots.map(s=>s.id)
  const data={...fresh(),unlockedLevel:16,flowers,awakened,plantedAt:Number.MAX_SAFE_INTEGER,
    planted:awakened.map((spot,i)=>({spot,flower:flowers[14-i]})),checkpoint:{level:'meadow-15',stone:6}}
  for(let n=12;n<=15;n++)markDepth(data,n,3,true)
  expect(isSave(data)).toBe(true)
  const bytes=(v:unknown)=>new TextEncoder().encode(JSON.stringify(v)).length
  const body=bytes({baseRevision:Number.MAX_SAFE_INTEGER,data})
  console.log('15 gates, 7 plots, 4 alternate clears, UTF-8 bytes',bytes(data),body)
  expect(body).toBeLessThan(8192)
  for(let n=7;n<=15;n++){
    const old=gateView(data,n)
    expect(old.depths).toBeUndefined()
    expect(restoreGates(data,old,n)).toEqual(data)
  }
  expect(restoreLegacy(data,legacyView(data))).toEqual(data)
  expect(preservesDepths(data,classic(data))).toBe(false)
})
it('merges a queued offline pickup with another device while leaving the disk projection readable',async()=>{
  const data={...fresh(),unlockedLevel:15}
  markDepth(data,13,2,true)
  const remote={...fresh(),unlockedLevel:16}
  markDepth(remote,15,3,true)
  const both=merge(data,remote)
  expect(preservesDepths(data,both) && preservesDepths(remote,both)).toBe(true)
  let cache=JSON.stringify({data,revision:1,queued:true,token:'x',code:'y'})
  const disk={getItem:(k:string)=>k==='elowisp.v2'?cache:null,setItem:(_:string,t:string)=>{cache=t}}
  const fetch=vi.fn().mockResolvedValueOnce(Response.json({revision:2,data:remote},{status:409}))
    .mockResolvedValueOnce(Response.json({revision:3,data:both}))
  vi.stubGlobal('fetch',fetch)
  try{
    const s=new Saves(disk)
    await s.sync()
    expect(s.queued).toBe(false)
    expect(JSON.parse(cache).data.depths).toBeUndefined()
    expect(new Saves(disk).data).toEqual(both)
  }finally{vi.unstubAllGlobals()}
})
