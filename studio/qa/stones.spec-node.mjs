// Exercise shipped movement and save rules on a CPU worker with no npm tree.
// This complements the full Vitest and browser runs. It cannot verify WebGL.
import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync, realpathSync} from 'node:fs'
import {registerHooks, stripTypeScriptTypes} from 'node:module'
import {fileURLToPath} from 'node:url'
import {fixture} from './checks.mjs'

async function game(){
  const root = new URL('../../src/',import.meta.url)
  const hooks = registerHooks({
    resolve(name,{parentURL}){
      assert.match(name,/^\.{1,2}\//)
      const target = new URL(name+'.ts',parentURL)
      assert.ok(target.href.startsWith(root.href))
      assert.match(target.href.slice(root.href.length),/^(?:game|levels|net)\/[\w-]+\.ts$/)
      assert.equal(realpathSync(fileURLToPath(target)),fileURLToPath(target))
      return {url:target.href,shortCircuit:true}
    },
    load(url){
      const source = stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})
      return {source,format:'module',shortCircuit:true}
    }
  })
  try {
    return {
      ...await import('../../src/game/run'), ...await import('../../src/game/tuning'),
      ...await import('../../src/game/expedition'), ...await import('../../src/levels/depths'),
      ...await import('../../src/game/save'), ...await import('../../src/net/saves')
    }
  } finally { hooks.deregister() }
}
const {Run,tuning,depths,lips,shores,realms,expeditionStone,markDepth,isSave,Saves} = await game()
const tick = (run,steps,patch={})=>{
  for(let i=0;i<steps;i++) run.update(1/tuning.fps,{
    x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0,...patch
  })
}

for(const [i,level] of depths.entries()){
  test(realms[i].name+' restores all route checkpoints with reachable controls',()=>{
    for(const stone of [0,1,2]){
      const data = fixture(0).data
      data.unlockedLevel = level.number
      markDepth(data,level.number,stone,false)
      assert.ok(isSave(data))
      const run = new Run(level,expeditionStone(data,level.number))
      const {journey,player} = run, span=journey.current
      const {x,y,z} = run.checkpoints[stone]
      assert.deepEqual([player.x,player.y,player.z],[x,y,z])
      assert.equal(journey.progress,stone)
      assert.equal(journey.preferred,span.wing)
      assert.ok(shores[stone]-lips[stone]>tuning.jumpLength)
      assert.equal(run.floor(span.points[12]),-Infinity,'Unpowered span has no support')
      for(const q of [span.wing,span.launch,...span.switches]){
        assert.equal(run.floor(q),q.y,'Stand and interact from safe land')
      }
      tick(run,1,{jump:true,x:1})
      assert.ok(player.y>y)
      tick(run,48)
      assert.ok(player.grounded && player.x>x)
      tick(run,1,{companion:true})
      tick(run,90)
      assert.ok(journey.friend.powers(span.wing))
      run.restart()
      assert.equal(run.light.mode,'held')
      assert.equal(journey.friend.away,false)
      assert.equal(span.active,false)
      assert.equal(span.keys,0)
      assert.deepEqual([player.x,player.y,player.z],[x,y,z])
    }
  })
}

test('Caverns stone 2 can recover from a drained reservoir and reach the exit with normal input',()=>{
  const run = new Run(depths[0],2), {player,journey} = run
  const walk = (x,z=0)=>{
    for(let i=0;i<180;i++){
      const gap=Math.hypot(x-player.x,z-player.z)
      if(run.complete || gap<.06) return
      tick(run,1,{x:(x-player.x)/gap,z:(z-player.z)/gap})
    }
    assert.fail('Failed to reach '+[x,z])
  }
  const order = ()=>{
    tick(run,1,{companion:true})
    tick(run,125)
  }
  for(const k of [2,3]){
    const span=journey.current
    walk(lips[k]-2)
    order()
    assert.ok(journey.friend.powers(span.wing))
    const turnValves = ()=>{
      for(const point of span.switches){
        walk(point.x,point.z)
        assert.ok(journey.hand)
        tick(run,1,{release:true})
      }
      tick(run,42)
      assert.ok(span.active)
    }
    turnValves()
    if(k===2){
      tick(run,8*tuning.fps)
      assert.equal(span.active,false)
      assert.equal(span.keys,0)
      turnValves()
    }
    walk(span.launch.x)
    for(let j=0;j<180 && player.x<shores[k]+.1;j++) tick(run,1,{x:1})
    assert.equal(journey.progress,k+1)
    walk(shores[k]+1)
    order()
    assert.equal(run.light.mode,'held')
  }
  walk(run.exit.x)
  assert.ok(run.complete && journey.finished)
})

test('queued Caverns progress survives HTTP 429, reload and a competing save',async t=>{
  const original=fixture(1)
  let value=JSON.stringify({...original,token:'synthetic',code:'fixture',queued:false})
  const disk={
    getItem:key=>key==='elowisp.v2'?value:null,
    setItem:(key,entry)=>{assert.equal(key,'elowisp.v2');value=entry}
  }
  const writes=[]
  const remote=fixture(1)
  remote.data.checkpoint={level:'meadow-12',stone:3}
  remote.data.flowers=['meadow-1']
  t.mock.timers.enable({apis:['Date','setTimeout']})
  t.mock.method(globalThis,'fetch',async (path,options)=>{
    const {baseRevision,data}=JSON.parse(options.body)
    writes.push({path,method:options.method,baseRevision,data})
    if(writes.length===1)return new Response(null,{status:429,headers:{'Retry-After':'120'}})
    if(writes.length===2)return Response.json({revision:10,data:remote.data},{status:409})
    return Response.json({revision:11,data})
  })
  const a=new Saves(disk)
  markDepth(a.data,12,2,false)
  await a.save()
  assert.ok(a.queued && a.delayed)
  markDepth(a.data,12,2,true)
  await a.save()
  t.mock.timers.tick(119999)
  assert.equal(writes.length,1)
  const b=new Saves(disk)
  assert.ok(b.queued)
  assert.deepEqual(b.data.depths[0],{stone:2,flower:true})
  // Discard the old page and its pending timer. Resume manually after reload.
  t.mock.timers.reset()
  await b.sync()
  assert.deepEqual(writes.map(r=>[r.path,r.method,r.baseRevision]),[
    ['/api/save','PUT',9],['/api/save','PUT',9],['/api/save','PUT',10]
  ])
  const restored=new Saves(disk)
  assert.ok(isSave(restored.data) && !restored.queued)
  assert.equal(restored.code,'fixture')
  assert.deepEqual(restored.data.flowers,['meadow-1','meadow-12'])
  assert.deepEqual(restored.data.checkpoint,remote.data.checkpoint)
  assert.deepEqual(restored.data.depths[0],{stone:2,flower:true})
  assert.equal(JSON.parse(value).revision,11)
})
