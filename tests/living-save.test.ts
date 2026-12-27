import { afterEach,expect,it,vi } from 'vitest'
import { Run,type Controls } from '../src/game/run'
import { isSave,recordProgress,rememberFlower,type SaveData } from '../src/game/save'
import { tuning } from '../src/game/tuning'
import { levels } from '../src/levels/catalog'
import { gateView } from '../src/game/legacy'
import { Saves } from '../src/net/saves'

// Synthetic pre-update IDs. Keep these independent of the current catalog and garden.
const complete:SaveData={
  v:1,unlockedLevel:8,checkpoint:null,
  flowers:['meadow-1','meadow-2','meadow-3','meadow-4','meadow-5','meadow-6','meadow-7'],
  planted:[
    {flower:'meadow-1',spot:'mushroom-a'},{flower:'meadow-2',spot:'leaf-a'},
    {flower:'meadow-3',spot:'mushroom-b'},{flower:'meadow-4',spot:'leaf-b'},
    {flower:'meadow-5',spot:'lantern-a'},{flower:'meadow-6',spot:'lantern-c'},
    {flower:'meadow-7',spot:'lantern-b'}
  ],
  awakened:['lantern-a','lantern-b','lantern-c','leaf-a','leaf-b','mushroom-a','mushroom-b'],
  plantedAt:1730000000000
}
const account={token:'a'.repeat(64),code:'ABCD2345WXYZ',queued:false}
const legacy=JSON.stringify({...account,revision:9,data:{
  v:1,unlockedLevel:4,checkpoint:null,flowers:complete.flowers.slice(0,3),
  planted:complete.planted.slice(0,3),awakened:['mushroom-a','leaf-a','mushroom-b'],plantedAt:1720000000000
}})
const settings=JSON.stringify({quality:'low',mirrored:true,muted:true,size:72,opacity:65})
function device(data:SaveData){
  const files=new Map([
    ['elowisp.v1',legacy],['elowisp.settings.v1',settings],
    ['elowisp.v2',JSON.stringify({...account,revision:40,data})]
  ])
  return {getItem:(key:string)=>files.get(key)??null,setItem:(key:string,s:string)=>{files.set(key,s)}}
}
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()})

it('loads a completed v1 save from the v2 cache without replacing the legacy record or preferences',async()=>{
  const disk=device(complete)
  const request=vi.fn().mockResolvedValueOnce(Response.json({revision:41,data:complete}))
  vi.stubGlobal('fetch',request)
  const game=new Saves(disk)
  expect(game.data).toEqual(complete)
  await game.sync()
  expect(request.mock.calls.map(call=>call[1].method)).toEqual(['GET'])
  expect(JSON.parse(disk.getItem('elowisp.v2')!)).toEqual({...account,revision:41,data:complete})
  expect(new Saves(disk).data).toEqual(complete)
  expect(disk.getItem('elowisp.v1')).toBe(legacy)
  expect(disk.getItem('elowisp.settings.v1')).toBe(settings)
})

it('keeps an offline replay flower and the newer garden after a stale revision on a completed profile',async()=>{
  vi.useFakeTimers()
  const checkpoint={level:'meadow-7',stone:2}
  const prior={...complete,checkpoint,flowers:complete.flowers.filter(id=>id!=='meadow-4'),
    planted:complete.planted.filter(p=>p.flower!=='meadow-4')}
  const disk=device(prior)
  // Another device lifted a flower after this one went offline.
  const newer={...prior,planted:prior.planted.slice(1),plantedAt:prior.plantedAt!+1000}
  const expected={...newer,flowers:complete.flowers}
  const request=vi.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(Response.json({revision:41,data:newer},{status:409}))
    .mockResolvedValueOnce(Response.json({revision:42,data:expected}))
  vi.stubGlobal('fetch',request)
  const game=new Saves(disk)
  expect(rememberFlower(game.data,'meadow-4',true)).toBe(true)
  expect(rememberFlower(game.data,'meadow-4',true)).toBe(false)
  recordProgress(game.data,'meadow-4',null)
  await game.save()
  const reload=new Saves(disk)
  expect(reload.queued).toBe(true)
  expect(reload.data.checkpoint).toEqual(checkpoint)
  await reload.sync()
  expect(request.mock.calls.map(call=>call[1].method)).toEqual(['PUT','PUT','PUT'])
  expect(JSON.parse(request.mock.calls[2][1].body)).toEqual({baseRevision:41,data:expected})
  expect(JSON.parse(disk.getItem('elowisp.v2')!)).toEqual({...account,revision:42,data:expected})
  expect(new Saves(disk).data).toEqual(expected)
  expect(disk.getItem('elowisp.v1')).toBe(legacy)
  expect(disk.getItem('elowisp.settings.v1')).toBe(settings)
})

const idle:Controls={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
const starts=[7,8,6,5,5,6,4].flatMap((count,index)=>
  Array.from({length:count},(_,stone)=>({level:complete.flowers[index],stone,index})))

it.each(starts)('restarts $level stone $stone on safe ground with the correct progress',({level,stone,index})=>{
  const data={...complete,checkpoint:{level,stone}}
  expect(isSave(data)).toBe(true)
  const route=levels[index]
  expect(route.id).toBe(level)
  const run=new Run(route,stone)
  const spawn=run.checkpoints[stone]
  expect(run.player).toMatchObject(spawn)
  run.restart()
  expect(run.light.mode).toBe('held')
  for(let i=0;i<6;i++)run.update(1/tuning.fps,idle)
  expect(run.player).toMatchObject({...spawn,grounded:true})
  expect(run.floor(run.player)).toBe(spawn.y)
  expect(run.stone).toBe(stone)
  expect(run.complete||run.returning).toBe(false)
  if(level==='meadow-3' && stone>=3)expect(run.summit!.boss.round).toBe(stone-3)
  if(level==='meadow-7')expect(run.puzzle!.roots).toBe(stone)
})

it('hydrates a seven-gate projection at the same server revision, including a later stone',async()=>{
  const disk=device(complete)
  const current={...complete,flowers:[...complete.flowers,'meadow-8'],checkpoint:{level:'meadow-8',stone:2}}
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({revision:40,data:current})))
  const cache=new Saves(disk)
  await cache.sync()
  expect(cache.data).toEqual(current)
  expect(new Saves(disk).data).toEqual(current)
  expect(disk.getItem('elowisp.v1')).toBe(legacy)
})

it.each([11,15])('recovers a full %i-gate garden under the original schema and code format',async count=>{
  const disk=device(complete)
  const restored={...complete,unlockedLevel:count+1,flowers:levels.slice(0,count).map(l=>l.id)}
  const request=vi.fn()
    .mockResolvedValueOnce(Response.json({token:'local-recovered'}))
    .mockResolvedValueOnce(Response.json({revision:50,data:restored}))
  vi.stubGlobal('fetch',request)
  const game=new Saves(disk)
  await game.recover(account.code)
  expect(request.mock.calls.map(c=>c[1].method)).toEqual(['POST','GET'])
  expect(request.mock.calls[1][1].headers.get('X-Elowisp-Gates')).toBe('15')
  expect(game.data).toEqual(restored)
  expect(new Saves(disk).data).toEqual(restored)
  expect(disk.getItem('elowisp.v1')).toBe(legacy)
  expect(disk.getItem('elowisp.settings.v1')).toBe(settings)
})

it('merges an offline chapter flower and later server checkpoint across a revision conflict',async()=>{
  const disk=device(complete)
  const cloud={...complete,unlockedLevel:11,checkpoint:{level:'meadow-11',stone:2},
    flowers:[...complete.flowers,'meadow-10']}
  const request=vi.fn()
    .mockResolvedValueOnce(Response.json({revision:51,data:cloud},{status:409}))
    .mockResolvedValueOnce(Response.json({revision:52,data:cloud}))
  vi.stubGlobal('fetch',request)
  const game=new Saves(disk)
  rememberFlower(game.data,'meadow-8',true)
  recordProgress(game.data,'meadow-8',null)
  await game.save()
  const write=JSON.parse(request.mock.calls[1][1].body)
  expect(write.baseRevision).toBe(51)
  expect(write.data.unlockedLevel).toBe(11)
  expect(write.data.checkpoint).toEqual(cloud.checkpoint)
  expect(write.data.flowers).toEqual([...cloud.flowers,'meadow-8'].sort())
  expect(isSave(write.data)).toBe(true)
  expect(new Saves(disk).data).toEqual(write.data)
})

const sanctuary:SaveData={
  ...complete,unlockedLevel:15,checkpoint:{level:'meadow-15',stone:6},
  flowers:[...complete.flowers,'meadow-14'],
  planted:[...complete.planted.slice(0,-1),{spot:'lantern-b',flower:'meadow-14'}]
}
it('hydrates an eleven-gate snapshot of the same revision including an unseen bloom',async()=>{
  const disk=device(gateView(sanctuary,11))
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({revision:40,data:sanctuary})))
  const game=new Saves(disk)
  expect(game.data.unlockedLevel).toBe(12)
  await game.sync()
  expect(game.data).toEqual(sanctuary)
  expect(new Saves(disk).data).toEqual(sanctuary)
})

it.each([7,11])('protects plantings absent from a queued %i-gate inventory during a conflict',async count=>{
  const prior=gateView(sanctuary,count)
  // Lift the first flower and try to fill a seemingly vacant site.
  prior.planted.shift()
  prior.planted.push({spot:'lantern-b',flower:'meadow-1'})
  prior.plantedAt=(prior.plantedAt??0)+1
  const disk=device(prior)
  disk.setItem('elowisp.v2',JSON.stringify({...account,revision:40,data:prior,queued:true}))
  const request=vi.fn()
    .mockResolvedValueOnce(Response.json({revision:40,data:sanctuary},{status:409}))
    .mockResolvedValueOnce(Response.json({revision:41,data:sanctuary}))
  vi.stubGlobal('fetch',request)
  const game=new Saves(disk)
  await game.sync()
  expect(game.queued).toBe(false)
  const write=JSON.parse(request.mock.calls[1][1].body)
  expect(write.data.planted).toEqual(sanctuary.planted.slice(1))
  expect(write.data.unlockedLevel).toBe(15)
  expect(write.data.checkpoint).toEqual(sanctuary.checkpoint)
  expect(write.data.flowers).toContain('meadow-1')
  expect(write.data.flowers).toContain('meadow-14')
  expect(isSave(write.data)).toBe(true)
  expect(new Saves(disk).data).toEqual(write.data)
})

it('accepts a later lift when the full inventory already knows the bloom',async()=>{
  const disk=device(sanctuary)
  const request=vi.fn()
    .mockResolvedValueOnce(Response.json({revision:41,data:sanctuary},{status:409}))
    .mockResolvedValueOnce(Response.json({revision:42,data:sanctuary}))
  vi.stubGlobal('fetch',request)
  const game=new Saves(disk)
  game.data.planted.pop()
  game.data.plantedAt=(game.data.plantedAt??0)+1
  await game.save()
  expect(game.queued).toBe(false)
  expect(game.data.planted).toEqual(sanctuary.planted.slice(0,-1))
})
