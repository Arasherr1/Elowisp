import { afterEach,expect,it,vi } from 'vitest'
import { Saves } from '../src/net/saves'
import { fresh } from '../src/game/save'

function storage(){
  let value:string|null=null
  return {getItem:()=>value,setItem:(_:string,data:string)=>{value=data}}
}
const created=()=>Response.json({token:'local-test',recoveryCode:'0123456789AB'})
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()})

it('persists a failed write across reloads and merges a 409 before retrying',async()=>{
  vi.useFakeTimers()
  const disk=storage()
  const request=vi.fn().mockResolvedValueOnce(created()).mockRejectedValueOnce(new Error('offline'))
  vi.stubGlobal('fetch',request)
  const a=new Saves(disk)
  a.data.flowers=['meadow-1']
  await a.save()
  const b=new Saves(disk)
  expect(b.queued).toBe(true)
  const data={...fresh(),unlockedLevel:3,flowers:['meadow-2']}
  request.mockResolvedValueOnce(Response.json({revision:4,data},{status:409}))
    .mockResolvedValueOnce(Response.json({revision:5,data:{...data,flowers:['meadow-1','meadow-2']}}))
  await b.sync()
  expect(b.queued).toBe(false)
  const final=JSON.parse(request.mock.lastCall![1].body)
  expect(final.baseRevision).toBe(4)
  expect(final.data.flowers).toEqual(['meadow-1','meadow-2'])
  expect(new Saves(disk).data.unlockedLevel).toBe(3)
})

it('keeps a second checkpoint queued while the first save is in flight',async()=>{
  const request=vi.fn().mockResolvedValueOnce(created())
  vi.stubGlobal('fetch',request)
  const s=new Saves(storage())
  await s.sync()
  request.mockResolvedValueOnce(Response.json({revision:1,data:fresh()}))
    .mockResolvedValueOnce(Response.json({revision:2,data:fresh()}))
  const writing=s.save()
  s.data.unlockedLevel=2
  await s.save()
  await writing
  expect(request).toHaveBeenCalledTimes(3)
  expect(JSON.parse(request.mock.lastCall![1].body).data.unlockedLevel).toBe(2)
})

it('syncs queued progress from a reload before accepting a recovery code',async()=>{
  vi.useFakeTimers()
  const disk=storage()
  const req=vi.fn().mockResolvedValueOnce(created()).mockRejectedValueOnce(new Error('offline'))
  vi.stubGlobal('fetch',req)
  await new Saves(disk).save()
  req.mockResolvedValueOnce(Response.json({revision:1,data:fresh()}))
    .mockResolvedValueOnce(Response.json({token:'recovered'}))
    .mockResolvedValueOnce(Response.json({revision:3,data:{...fresh(),unlockedLevel:3}}))
  const b=new Saves(disk)
  await b.recover('0123-4567-89ab')
  expect(req.mock.calls.slice(2).map(c=>c[1].method)).toEqual(['PUT','POST','GET'])
  expect(b.queued).toBe(false)
  expect(b.data.unlockedLevel).toBe(3)
})

it('acknowledges a lost final save reply without a second revision increment',async()=>{
  vi.useFakeTimers()
  const disk=storage()
  const request=vi.fn().mockResolvedValueOnce(created())
    .mockRejectedValueOnce(new Error('response timed out after commit'))
  vi.stubGlobal('fetch',request)
  const game=new Saves(disk)
  game.data.unlockedLevel=12
  game.data.flowers=['meadow-1','meadow-11']
  await game.save()
  expect(game.queued).toBe(true)
  request.mockResolvedValueOnce(Response.json({revision:1,data:game.data},{status:409}))
  const retry=new Saves(disk)
  await retry.sync()
  expect(request.mock.calls.map(c=>c[1].method)).toEqual(['POST','PUT','PUT'])
  expect(retry.queued).toBe(false)
  expect(new Saves(disk).data).toEqual(game.data)
})

it('banks the snapshot in the frame but starts the PUT timeout after the render stack unwinds',async()=>{
  const disk=storage()
  const request=vi.fn().mockResolvedValueOnce(created())
  vi.stubGlobal('fetch',request)
  const saves=new Saves(disk)
  await saves.sync()
  const deadline=vi.spyOn(AbortSignal,'timeout')
  try{
    request.mockResolvedValueOnce(Response.json({revision:1,data:fresh()}))
      .mockResolvedValueOnce(Response.json({revision:2,data:{...fresh(),unlockedLevel:2}}))
    const first=saves.save()
    expect(new Saves(disk).queued).toBe(true)
    expect(request).toHaveBeenCalledTimes(1)
    expect(deadline).not.toHaveBeenCalled()
    saves.data.unlockedLevel=2
    const second=saves.save()
    expect(new Saves(disk).data.unlockedLevel).toBe(2)
    await Promise.all([first,second])
    expect(deadline.mock.calls).toEqual([[8000],[8000]])
    const writes=request.mock.calls.slice(1).map(call=>JSON.parse(call[1].body))
    expect(writes.map(write=>[write.baseRevision,write.data.unlockedLevel])).toEqual([[0,1],[1,2]])
    expect(new Saves(disk).queued).toBe(false)
  }finally{deadline.mockRestore()}
})

it('respects quota cooldown while replacing the pending snapshot and resumes once',async()=>{
  vi.useFakeTimers()
  const disk=storage()
  const request=vi.fn().mockResolvedValueOnce(created())
    .mockResolvedValueOnce(new Response(null,{status:429,headers:{'Retry-After':'120'}}))
  vi.stubGlobal('fetch',request)
  const game=new Saves(disk)
  await game.save()
  expect(game.delayed).toBe(true)
  game.data.flowers=['meadow-1']
  await game.save()
  await game.sync()
  const reloaded=new Saves(disk)
  expect(reloaded.queued).toBe(true)
  expect(reloaded.data.flowers).toEqual(['meadow-1'])
  await vi.advanceTimersByTimeAsync(119999)
  expect(request).toHaveBeenCalledTimes(2)
  request.mockResolvedValueOnce(Response.json({revision:1,data:game.data}))
  await vi.advanceTimersByTimeAsync(1)
  expect(JSON.parse(request.mock.lastCall![1].body).data).toEqual(game.data)
  expect(request).toHaveBeenCalledTimes(3)
  expect(game.delayed).toBe(false)
  expect(new Saves(disk).queued).toBe(false)
})

it('stops automatic retries for an extended outage and keeps the original identity',async()=>{
  vi.useFakeTimers()
  const disk=storage()
  const request=vi.fn().mockResolvedValueOnce(created()).mockResolvedValue(new Response(null,{status:503}))
  vi.stubGlobal('fetch',request)
  const game=new Saves(disk)
  await game.save()
  await vi.advanceTimersByTimeAsync(86400000)
  expect(request).toHaveBeenCalledTimes(7) // create, PUT, five retries
  expect(new Saves(disk).queued).toBe(true)
  expect(game.code).toBe('0123456789AB')
  request.mockResolvedValueOnce(Response.json({revision:1,data:game.data}))
  await game.sync()
  expect(game.queued).toBe(false)
  expect(request.mock.calls.filter(c=>c[1].method==='POST')).toHaveLength(1)
})
