import { expect,it,vi } from 'vitest'
import { dawnHeader,dawnState,withoutDawn } from '../src/game/dawnProgress'
import { canEnter,destinationState } from '../src/game/destinations'
import { markDepth } from '../src/game/expedition'
import { forestRadius,GateLatch,inFrontOf } from '../src/game/gates'
import { gates,homePlayer,homeSurface,interaction,spots } from '../src/game/home'
import { gateView,legacyView,restoreGates,restoreLegacy } from '../src/game/legacy'
import { distance } from '../src/game/player'
import { fresh,isSave,merge,recordProgress,rememberFlower,type SaveData } from '../src/game/save'
import { tuning } from '../src/game/tuning'
import { levels } from '../src/levels/catalog'
import { destinations,destinationFor } from '../src/levels/destinations'
import { Saves } from '../src/net/saves'

it('separates the map, physical arches and durable network keys',()=>{
  expect(destinations.map(d=>d.rank)).toEqual([...levels.map(l=>l.number),12,13,14,15])
  expect(new Set(destinations.map(d=>d.id)).size).toBe(19)
  expect(new Set(destinations.map(d=>d.level)).size).toBe(19)
  expect(new Set(destinations.map(d=>d.level.id)).size).toBe(15)
  for(const [index,gate] of gates.entries()){
    const d=destinations[index]
    expect(destinationFor(d.level)).toBe(d)
    expect(distance(gate,inFrontOf(gate))).toBeGreaterThan(forestRadius)
    expect(gates.every(g=>g===gate || distance(g,gate)>forestRadius*2)).toBe(true)
    for(let rank=1;rank<=16;rank++){
      const data={...fresh(),unlockedLevel:rank}
      const p=homePlayer()
      p.reset(gate)
      expect(canEnter(data,d)).toBe(rank>=d.rank)
      expect(interaction(p,data).gate).toBe(rank>=d.rank?index:-1)
      const state=destinationState(data,d)
      expect(state.completed).toBe(d.rank<12 && d.rank<rank)
    }
  }
})

it.each(destinations.slice(11))('walks from the adjacent arch and returns safely at $id',d=>{
  const i=destinations.indexOf(d)
  const previous=d.rank===12?(d.region==='depths'?10:9):i-1
  const data={...fresh(),unlockedLevel:16}
  const player=homePlayer(),latch=new GateLatch()
  player.reset(inFrontOf(gates[previous]))
  let steps=5*tuning.fps
  const move=(x:number,z:number)=>{
    if(--steps<=0)throw Error('Cannot reach '+d.id)
    player.update(1/tuning.fps,{x,z,jump:false},()=>homeSurface(player,data))
    expect(player.grounded).toBe(true)
    return interaction(player,data,latch).gate
  }
  while(player.z<2.45)expect(move(0,1)).toBe(-1)
  while(Math.abs(player.x-d.gate.x)>.05)expect(move(Math.sign(d.gate.x),0)).toBe(-1)
  while(move(0,-1)===-1)expect(player.z).toBeGreaterThan(d.gate.z)
  expect(interaction(player,data).gate).toBe(i)
  player.reset(inFrontOf(d.gate))
  expect(move(0,0)).toBe(-1)
})

it('does not infer a Dawn completion or duplicate a flower in either discovery order',()=>{
  for(const first of ['dawn','depths']){
    const data={...fresh(),unlockedLevel:12}
    if(first==='dawn')expect(rememberFlower(data,'meadow-12',true)).toBe(true)
    markDepth(data,12,3,true)
    const rain=destinations[11],caverns=destinations[15]
    expect(destinationState(data,caverns)).toMatchObject({completed:true,flower:true})
    expect(destinationState(data,rain)).toMatchObject({completed:false,flower:first==='dawn'})
    expect(rememberFlower(data,'meadow-12',true)).toBe(first!=='dawn')
    recordProgress(data,'meadow-12',null)
    expect(rememberFlower(data,'meadow-12',true)).toBe(false)
    expect(markDepth(data,12,3,true)).toBe(false)
    expect(destinationState(data,rain)).toMatchObject({completed:true,flower:true})
    expect(data.flowers).toEqual(['meadow-12'])
    expect(isSave(data)).toBe(true)
  }
})

it('preserves legacy checkpoints, independent flowers and permanent seals across conflicts',()=>{
  const legacy={...fresh(),unlockedLevel:15,flowers:['meadow-12'],checkpoint:{level:'meadow-12',stone:3}}
  const depth=structuredClone(legacy)
  markDepth(depth,12,3,true)
  expect(dawnState(depth,12).flower).toBe(true)
  const mixed=withoutDawn(depth)
  expect(dawnState(mixed,12)).toEqual({stone:3,flower:false,cycle:0})
  const dawn=structuredClone(mixed)
  recordProgress(dawn,'meadow-15',6)
  expect(dawn.checkpoint).toEqual({level:'meadow-15',stone:6})
  expect(dawnState(dawn,12).stone).toBe(3)
  recordProgress(depth,'meadow-13',null)
  const combined=merge(dawn,depth)
  expect(combined).toEqual(merge(depth,dawn))
  expect(destinationState(combined,destinations[12]).completed).toBe(true)
  expect(destinationState(combined,destinations[11])).toEqual({open:true,stone:3,completed:false,flower:true})
  expect(destinationState(combined,destinations[14]).stone).toBe(6)
  recordProgress(combined,'meadow-15',null)
  expect(merge(dawn,combined).checkpoint).toBeNull()
})

it('clears individual replay checkpoints independently of a later classic save and rejects stale conflicts',()=>{
  const data={...fresh(),unlockedLevel:16}
  const rain=destinations[11]
  recordProgress(data,'meadow-15',5)
  recordProgress(data,rain.level.id,3)
  recordProgress(data,rain.level.id,null)
  expect(destinationState(data,rain)).toMatchObject({completed:true,stone:0})
  recordProgress(data,rain.level.id,1)
  expect(destinationState(data,rain)).toMatchObject({completed:true,stone:1})
  const stale=structuredClone(data)
  recordProgress(data,rain.level.id,null)
  const result=merge(stale,data)
  expect(destinationState(result,rain)).toMatchObject({completed:true,stone:0})
  expect(result.checkpoint).toEqual({level:'meadow-15',stone:5})
  expect(result.dawn?.[0].cycle).toBe(2)
})

it('validates history against each route and protects all older projections within 8 KiB',()=>{
  const data={...fresh(),unlockedLevel:16,flowers:levels.map(l=>l.id),awakened:spots.map(s=>s.id),
    planted:spots.map(({id},i)=>({spot:id,flower:levels[14-i].id})),plantedAt:Number.MAX_SAFE_INTEGER}
  for(const l of levels.slice(11)){
    recordProgress(data,l.id,l.stones.length-1)
    recordProgress(data,l.id,null)
    markDepth(data,l.number,3,true)
  }
  recordProgress(data,'meadow-15',6)
  const body=new TextEncoder().encode(JSON.stringify({baseRevision:Number.MAX_SAFE_INTEGER,data})).length
  expect(body).toBeLessThan(8192)
  console.log('Full 19-destination PUT bytes',body)
  expect(isSave(data)).toBe(true)
  for(let n=7;n<=15;n++){
    const projection=gateView(data,n)
    expect(projection.dawn).toBeUndefined()
    expect(restoreGates(data,projection,n)).toEqual(data)
  }
  expect(restoreLegacy(data,legacyView(data))).toEqual(data)
  const blank={stone:0,cycle:0,flower:false}
  const start={...fresh(),unlockedLevel:12}
  for(const bad of [{stone:4},{stone:.1},{cycle:1},{cycle:true},{cycle:-1},{cycle:1.5},{flower:true},{unlocked:1}]){
    expect(isSave({...start,dawn:[{...blank,...bad},blank,blank,blank]})).toBe(false)
  }
  for(const dawn of [null,[],[blank,blank,blank],Array(5).fill(blank),[blank,{...blank,stone:1},blank,blank]]){
    expect(isSave({...start,dawn})).toBe(false)
  }
})

it('persists queued history outside classic data, reconciles 409 and isolates recovered accounts',async()=>{
  const local:SaveData={...fresh(),unlockedLevel:13}
  recordProgress(local,'meadow-12',null)
  const remote={...fresh(),unlockedLevel:13}
  markDepth(remote,13,2,true)
  const both=merge(local,remote)
  let cache=JSON.stringify({revision:1,code:'ABCD2345WXYZ',token:'a',data:local,queued:true})
  const disk={getItem:(key:string)=>key==='elowisp.v2'?cache:null,setItem:(_:string,t:string)=>{cache=t}}
  const fetch=vi.fn().mockResolvedValueOnce(Response.json({revision:2,data:remote},{status:409}))
    .mockResolvedValueOnce(Response.json({revision:3,data:both}))
    .mockResolvedValueOnce(Response.json({token:'b'}))
    .mockResolvedValueOnce(Response.json({revision:0,data:fresh()}))
  vi.stubGlobal('fetch',fetch)
  try{
    const saves=new Saves(disk)
    await saves.save()
    expect(fetch.mock.calls[0][1].headers.get(dawnHeader)).toBe('1')
    expect(JSON.parse(cache).data.dawn).toBeUndefined()
    expect(JSON.parse(cache).dawnHistory.slots).toEqual(local.dawn)
    expect(saves.queued).toBe(false)
    const reloaded=new Saves(disk)
    expect(reloaded.data).toEqual(both)
    await reloaded.recover('ABCD9876WXYZ')
    expect(reloaded.data).toEqual(fresh())
    expect(JSON.parse(cache).dawnHistory).toBeUndefined()
    expect(new Saves(disk).data).toEqual(fresh())
  }finally{vi.unstubAllGlobals()}
})

it('carries a later rollback checkpoint forward before replacing the single classic field',()=>{
  const data={...fresh(),unlockedLevel:16}
  recordProgress(data,'meadow-12',1)
  data.checkpoint={level:'meadow-12',stone:3}
  recordProgress(data,'meadow-13',2)
  expect(data.checkpoint).toEqual({level:'meadow-13',stone:2})
  expect(dawnState(data,12).stone).toBe(3)
})

it('does not assign a Depths flower to Dawn from an older projected inventory',()=>{
  const data={...fresh(),unlockedLevel:13}
  markDepth(data,12,3,true)
  const classic=gateView(data,15)
  classic.checkpoint={level:'meadow-12',stone:3}
  const merged=merge(classic,data)
  expect(dawnState(merged,12)).toEqual({cycle:0,stone:3,flower:false})
  expect(merged.flowers).toEqual(['meadow-12'])
})

it('resolves projected inventory across offline visits, reload and a conflicting save',async()=>{
  const remote={...fresh(),unlockedLevel:14,flowers:['meadow-14']}
  markDepth(remote,12,3,true)
  markDepth(remote,13,3,true)
  const code='ABCD2345WXYZ'
  let cache=JSON.stringify({data:gateView(remote,15),revision:2,code,token:'a',queued:false})
  const disk={getItem:(key:string)=>key==='elowisp.v2'?cache:null,setItem:(_:string,t:string)=>{cache=t}}
  const other={...structuredClone(remote),unlockedLevel:15}
  recordProgress(other,'meadow-15',4)
  const fetch=vi.fn().mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(Response.json({revision:2,data:remote}))
    .mockResolvedValueOnce(Response.json({revision:3,data:other},{status:409}))
    .mockImplementationOnce((_:string,options:RequestInit)=>Response.json({revision:4,data:JSON.parse(String(options.body)).data}))
  vi.useFakeTimers()
  vi.stubGlobal('fetch',fetch)
  try{
    const offline=new Saves(disk)
    expect(dawnState(offline.data,12).flower).toBe(false)
    recordProgress(offline.data,'meadow-12',3)
    // Newly observed Dawn and Depths variants both count before hydration.
    expect(rememberFlower(offline.data,'meadow-13',true)).toBe(true)
    expect(markDepth(offline.data,14,1,true)).toBe(true)
    await offline.save()
    expect(offline.queued).toBe(true)
    expect(JSON.parse(cache).projectedFlowers).toEqual({owner:code,ids:remote.flowers})
    const reloaded=new Saves(disk)
    expect(dawnState(reloaded.data,12)).toEqual({stone:3,flower:false,cycle:0})
    expect(dawnState(reloaded.data,13).flower).toBe(true)
    expect(dawnState(reloaded.data,14).flower).toBe(false)
    await reloaded.sync()
    expect(fetch.mock.calls.map(call=>call[1].method)).toEqual(['GET','GET','PUT','PUT'])
    for(const [,options] of fetch.mock.calls.slice(2)){
      const {data}=JSON.parse(options.body)
      expect(isSave(data)).toBe(true)
      expect(data.dawn.map((d:{flower:boolean})=>d.flower)).toEqual([false,true,true,false])
    }
    expect(reloaded.queued).toBe(false)
    expect(reloaded.data.checkpoint).toEqual({level:'meadow-15',stone:4})
    expect(reloaded.data.flowers).toEqual(['meadow-12','meadow-13','meadow-14'])
    expect(JSON.parse(cache).projectedFlowers).toBeUndefined()
    expect(new Saves(disk).data).toEqual(reloaded.data)
  }finally{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals()}
})

it('keeps projected inventory local to the player and restores confirmed Dawn keys on first read',async()=>{
  const data={...fresh(),unlockedLevel:12,flowers:['meadow-2','meadow-12']}
  const entry={data,code:'ABCD2345WXYZ',token:'a',revision:1,queued:false}
  const load=(record:unknown)=>new Saves({
    getItem:key=>key==='elowisp.v2'?JSON.stringify(record):null,setItem:()=>{}
  })
  const saves=load(entry)
  expect(dawnState(saves.data,12).flower).toBe(false)
  const fetch=vi.fn().mockResolvedValueOnce(Response.json({revision:1,data}))
  vi.stubGlobal('fetch',fetch)
  try{
    await saves.sync()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(dawnState(saves.data,12).flower).toBe(true)
    expect(gateView(saves.data,15)).toEqual(data)
    expect(saves.queued).toBe(false)
  }finally{vi.unstubAllGlobals()}
  const hd={...entry,expedition:Array(4).fill({flower:false,stone:0})}
  const stale={owner:'ABCD9876WXYZ',ids:['meadow-12']}
  expect(dawnState(load({...hd,projectedFlowers:stale}).data,12).flower).toBe(true)
  expect(load({...hd,projectedFlowers:{owner:entry.code,ids:['meadow-15']}}).incompatible).toBe(true)
})

it('does not overwrite a damaged history, or reuse it after an older client changes player',()=>{
  const entry={revision:1,code:'ABCD2345WXYZ',token:'a',data:fresh(),queued:false}
  const load=(history:unknown)=>new Saves({
    getItem:key=>key==='elowisp.v2'?JSON.stringify({...entry,dawnHistory:history}):null,
    setItem:()=>{throw Error('Unexpected write')}
  })
  expect(load({owner:entry.code,slots:[]}).incompatible).toBe(true)
  expect(load({other:true}).incompatible).toBe(true)
  expect(load({owner:'ABCD9876WXYZ',slots:Array(4).fill({stone:0,cycle:1,flower:true})}).data).toEqual(fresh())
})

it('distinguishes two witnessed HD pickups even before Dawn history existed',()=>{
  const rain={...fresh(),unlockedLevel:14,flowers:['meadow-12']}
  markDepth(rain,13,1,false)
  const cave={...fresh(),unlockedLevel:14}
  markDepth(cave,12,3,true)
  for(const mixed of [merge(cave,rain),merge(rain,cave)]){
    expect(dawnState(mixed,12).flower).toBe(true)
    expect(mixed.depths?.[0].flower).toBe(true)
    expect(mixed.flowers).toEqual(['meadow-12'])
    expect(isSave(mixed)).toBe(true)
  }
})

it('loads pre-owner expeditions and ignores tagged history belonging to a previous account',()=>{
  const data={...fresh(),unlockedLevel:14}
  const expedition=Array.from({length:4},(_,i)=>({stone:i?0:3,flower:false}))
  const load=(expeditionOwner?:string)=>new Saves({
    getItem:key=>key==='elowisp.v2'?JSON.stringify({data,expedition,expeditionOwner,revision:2,
      token:'a',code:'ABCD2345WXYZ',queued:false}):null,
    setItem:()=>{throw Error('Unexpected write')}
  })
  expect(load().data.depths).toEqual(expedition)
  expect(load('ABCD2345WXYZ').data.depths).toEqual(expedition)
  expect(load('ABCD9876WXYZ').data.depths).toBeUndefined()
})
