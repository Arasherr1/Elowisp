import { afterEach,expect,it,vi } from 'vitest'
import { fitsLegacy,legacyView,mergeLegacy,restoreLegacy } from '../src/game/legacy'
import { isSave,type SaveData } from '../src/game/save'
import { Saves } from '../src/net/saves'

const full:SaveData={
  v:1,unlockedLevel:7,checkpoint:{level:'meadow-7',stone:2},
  flowers:['meadow-1','meadow-2','meadow-4','meadow-6'],
  planted:[{spot:'leaf-a',flower:'meadow-1'},{spot:'lantern-a',flower:'meadow-2'},
    {spot:'leaf-b',flower:'meadow-4'}],
  awakened:['leaf-a','leaf-b','lantern-a'],plantedAt:8
}
const old:SaveData={
  v:1,unlockedLevel:4,checkpoint:null,flowers:['meadow-1','meadow-2'],
  planted:[{spot:'leaf-a',flower:'meadow-1'}],awakened:['leaf-a','leaf-b'],plantedAt:8
}
const envelope=(data:SaveData,queued=false)=>({
  revision:3,data,queued,token:'device-a',code:'0123456789AB'
})
function disk(initial:Record<string,string>){
  return {
    getItem:(k:string)=>initial[k]??null,
    setItem:(k:string,s:string)=>{initial[k]=s}
  }
}
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()})

it('projects a valid old snapshot even when all flowers and checkpoints are new',()=>{
  expect(isSave(full)).toBe(true)
  expect(fitsLegacy(full)).toBe(false)
  expect(legacyView(full)).toEqual(old)
  const projected=legacyView({...full,flowers:['meadow-4'],planted:full.planted.slice(2)})
  expect(projected.awakened).toEqual([])
  expect(fitsLegacy(projected)).toBe(true)
  expect(isSave(projected)).toBe(true)
})

it('supports deliberate unplanting and protects hidden sites and flowers',()=>{
  expect(restoreLegacy(full,{...old,planted:[]})).toEqual({...full,planted:full.planted.slice(1)})
  for(const change of [{spot:'leaf-b',flower:'meadow-1'},{spot:'leaf-a',flower:'meadow-2'}]){
    const conflict={...old,planted:[change],plantedAt:9,flowers:[...old.flowers,'meadow-3']}
    expect(restoreLegacy(full,conflict)).toBeNull()
    const merged=mergeLegacy(conflict,full)
    expect(merged.planted).toEqual(full.planted)
    expect(merged.flowers).toContain('meadow-3')
    expect(merged.checkpoint).toEqual(full.checkpoint)
  }
})

it('hydrates the full catalog even at the same revision as a legacy snapshot',async()=>{
  const raw=JSON.stringify(envelope(old))
  const store=disk({'elowisp.v1':raw})
  const fetch=vi.fn().mockResolvedValueOnce(Response.json({revision:3,data:full}))
  vi.stubGlobal('fetch',fetch)
  const saves=new Saves(store)
  await saves.sync()
  expect(fetch).toHaveBeenCalledTimes(1)
  const {method,headers}=fetch.mock.calls[0][1]
  expect(method).toBe('GET')
  expect(headers.get('Authorization')).toBe('Bearer device-a')
  expect(headers.get('X-Elowisp-Catalog')).toBe('7')
  expect(saves.data).toEqual(full)
  expect(store.getItem('elowisp.v1')).toBe(raw)
  expect(new Saves(store).data).toEqual(full)
})

it('uploads a queued old layout once, keeping unseen placements and account credentials',async()=>{
  const queued={...old,planted:[],plantedAt:10}
  const store=disk({'elowisp.v1':JSON.stringify(envelope(queued,true))})
  const expected={...full,planted:full.planted.slice(1),plantedAt:10}
  const fetch=vi.fn()
    .mockResolvedValueOnce(Response.json({revision:4,data:full}))
    .mockResolvedValueOnce(Response.json({revision:5,data:expected}))
  vi.stubGlobal('fetch',fetch)
  const saves=new Saves(store)
  expect(saves.queued).toBe(true)
  await saves.sync()
  expect(fetch.mock.calls.map(c=>c[1].method)).toEqual(['GET','PUT'])
  const write=fetch.mock.calls[1][1]
  expect(write.headers.get('X-Elowisp-Catalog')).toBe('7')
  expect(JSON.parse(write.body)).toEqual({baseRevision:4,data:expected})
  const loaded=new Saves(store)
  expect(loaded.queued).toBe(false)
  expect(loaded.code).toBe('0123456789AB')
  expect(loaded.data).toEqual(expected)
})

it('never uploads another player’s offline queue to a recovered account',async()=>{
  const previous=JSON.stringify({...envelope({...old,planted:[],plantedAt:10},true),
    token:'previous-player',code:'ZZZZZZZZZZZZ'})
  const store=disk({'elowisp.v1':previous,'elowisp.v2':JSON.stringify(envelope(full))})
  const fetch=vi.fn().mockResolvedValueOnce(Response.json({revision:3,data:full}))
  vi.stubGlobal('fetch',fetch)
  const saves=new Saves(store)
  await saves.sync()
  expect(fetch.mock.calls.map(c=>c[1].method)).toEqual(['GET'])
  expect(saves.queued).toBe(false)
  expect(saves.data).toEqual(full)
  expect(store.getItem('elowisp.v1')).toBe(previous)
})

it.each(['elowisp.v1','elowisp.v2'])('preserves unreadable %s and creates no replacement player',async key=>{
  const fetch=vi.fn()
  vi.stubGlobal('fetch',fetch)
  const raw=JSON.stringify({...envelope(full,true),data:{...full,v:2}})
  const storage=disk({[key]:raw})
  const saves=new Saves(storage)
  await saves.sync()
  await saves.save()
  await expect(saves.recover('0123456789AB')).rejects.toThrow('reload')
  expect(saves.incompatible).toBe(true)
  expect(fetch).not.toHaveBeenCalled()
  expect(storage.getItem(key)).toBe(raw)
})

it('protects a hidden planting added between migration GET and the first queued write',async()=>{
  const queued={...old,planted:[],plantedAt:10}
  const store=disk({'elowisp.v1':JSON.stringify(envelope(queued,true))})
  const newer={
    ...full,planted:[...full.planted,{spot:'lantern-c',flower:'meadow-6'}],
    awakened:[...full.awakened,'lantern-c'],plantedAt:9
  }
  const expected={...newer,planted:newer.planted.slice(1),plantedAt:10}
  const fetch=vi.fn()
    .mockResolvedValueOnce(Response.json({revision:4,data:full}))
    .mockResolvedValueOnce(Response.json({revision:5,data:newer},{status:409}))
    .mockResolvedValueOnce(Response.json({revision:6,data:expected}))
  vi.stubGlobal('fetch',fetch)
  await new Saves(store).sync()
  const retried=JSON.parse(fetch.mock.calls[2][1].body)
  expect(retried.baseRevision).toBe(5)
  expect(retried.data.planted).toEqual(expected.planted)
  expect(retried.data.checkpoint).toEqual(full.checkpoint)
  expect(new Saves(store).queued).toBe(false)
})

it('adopts a later queue from the same player without copying another device token',async()=>{
  const prior=JSON.stringify({...envelope({...old,planted:[],plantedAt:9},true),token:'device-b'})
  const store=disk({'elowisp.v1':prior,'elowisp.v2':JSON.stringify(envelope(full))})
  const fetch=vi.fn()
    .mockResolvedValueOnce(Response.json({revision:3,data:full}))
    .mockResolvedValueOnce(Response.json({revision:4,data:{...full,planted:full.planted.slice(1),plantedAt:9}}))
  vi.stubGlobal('fetch',fetch)
  const saves=new Saves(store)
  await saves.sync()
  const write=fetch.mock.calls[1][1]
  expect(write.headers.get('Authorization')).toBe('Bearer device-a')
  expect(JSON.parse(write.body).data.planted).toEqual(full.planted.slice(1))
  expect(new Saves(store).queued).toBe(false)
})
