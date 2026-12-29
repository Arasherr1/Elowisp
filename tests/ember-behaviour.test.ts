import { expect, it } from 'vitest'
import { Depths } from '../src/game/depths'
import { expeditionStone, markDepth } from '../src/game/expedition'
import { distance, type Point } from '../src/game/player'
import { Run, type Controls, type Sound } from '../src/game/run'
import { fresh, isSave, type SaveData } from '../src/game/save'
import { depths, shores } from '../src/levels/depths'
import { pos } from '../src/levels/types'
import { EmberDirector } from '../src/render/depths/ember/director'

const level=depths[3]
function profile(stone=0){
  const data:SaveData={...fresh(),unlockedLevel:15,checkpoint:{level:'meadow-15',stone:6}}
  if(stone)markDepth(data,15,stone,false)
  return data
}

// Drive the simulation through controls. Sample the guardian on the same ticks,
// including when the star changes hands or a fall rebuilds the dry bank.
function enter(data:SaveData){
  const run=new Run(level,expeditionStone(data,15))
  if(!(run.journey instanceof Depths))throw Error('Missing Depths at gate 15')
  const d=run.journey,p=run.player,director=new EmberDirector(2)
  const sounds:Sound[]=[],checkpoints:number[]=[]
  run.sound=id=>sounds.push(id)
  run.flower=!!data.depths?.[3].flower
  run.checkpoint=()=>{
    checkpoints.push(run.stone)
    markDepth(data,15,run.stone,run.flower)
  }
  director.play(d,run.time)
  function tick(frames=1,input:Partial<Controls>={}){
    const {tap}=input
    while(frames-->0){
      run.update(1/60,{x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0,...input},
        tap?q=>Math.hypot(q.x-tap.x,q.z-tap.y)*100:undefined)
      director.play(d,run.time)
    }
  }
  function until(done:()=>boolean,input:Partial<Controls>={}){
    let limit=240
    while(!done() && limit-->0)tick(1,input)
    expect(done(),d.cue+' at '+[p.x,p.y,p.z]).toBe(true)
  }
  function walk(q:Point){
    for(let i=0;i<240;i++){
      const gap=distance(q,p)
      if(gap<.05)return
      tick(1,{x:(q.x-p.x)/gap,z:(q.z-p.z)/gap})
    }
    throw Error('Missed '+[q.x,q.z]+' at '+[p.x,p.y,p.z])
  }
  function stay(){
    tick(1,{companion:true})
    until(()=>d.friend.stationed)
  }
  function come(){
    tick(1,{companion:true})
    until(()=>!d.friend.away)
    expect(run.light.mode).toBe('held')
  }
  function activate(){
    const s=d.current!
    stay()
    for(const q of s.switches){
      walk(q)
      tick(1,{release:true})
    }
    until(()=>s.active)
    return s
  }
  function cross(){
    const s=activate()
    walk(s.launch)
    walk(pos(shores[s.index]+1))
    expect(s.secured).toBe(true)
    expect(sounds).not.toContain('hurt')
  }
  function launch(){
    cross()
    come()
    const s=activate()
    expect(s.lift).toBe(true)
    until(()=>d.airborne,{x:Math.SQRT1_2,z:Math.SQRT1_2})
  }
  return {run,d,p,director,tick,until,walk,stay,come,activate,cross,launch,sounds,checkpoints}
}

it('forms rock only after a full second on the wing and cuts cooling short on Come',()=>{
  const {d,director,run,tick,until}=enter(profile())
  const s=d.spans[0],middle=s.sample(.5,pos(0)),idle=director.pose.glow
  tick(1,{companion:true})
  expect(d.friend.state).toBe('going')
  expect(s.pressure).toBe(0)
  expect(director.pose.glow).toBe(idle)
  until(()=>d.friend.powers(s.wing))
  expect(run.canRecall || run.canPick).toBe(false)
  expect(director.pose.glow).toBeGreaterThan(idle)
  const posted=director.pose.glow
  tick(58)
  expect(run.floor(middle)).toBe(-Infinity)
  tick()
  expect(run.floor(middle)).toBe(middle.y)
  expect(s.remaining).toBe(7)
  expect(director.pose.glow).toBeGreaterThan(posted)
  tick(1,{companion:true})
  expect(d.warning).toContain('Heat')
  expect(s.remaining).toBeCloseTo(1.58)
  until(()=>!d.friend.away)
  expect(run.light.mode).toBe('held')
  expect(s.supporting).toBe(true)
  until(()=>!s.supporting)
  expect(run.floor(middle)).toBe(-Infinity)
  expect(director.pose.glow).toBe(idle)
})

it('requires both third Hearth regulators in order, including after forced reheating',()=>{
  const {d,walk,stay,tick,sounds}=enter(profile(2))
  const s=d.spans[2],[first,last]=s.switches
  stay()
  walk(last)
  tick(1,{tap:{x:last.x,y:last.z}})
  expect(s.next).toBe(first)
  walk(first)
  tick(1,{tap:{x:first.x,y:first.z}})
  expect(s.next).toBe(last)
  tick(65)
  expect(s.pressure).toBe(0)
  walk(last)
  tick(1,{release:true})
  tick(59)
  expect(s.remaining).toBe(5)
  expect(s.supporting).toBe(true)
  tick(203)
  expect(d.warning).toBe('')
  tick(2)
  expect(d.warning).toContain('Heat')
  tick(96)
  expect(s.supporting).toBe(false)
  expect(d.friend.powers(s.wing)).toBe(true)
  tick(65)
  expect(s.next).toBe(first)
  expect(s.pressure).toBe(0)
  expect(sounds.filter(id=>id==='melt')).toHaveLength(2)
})

it('drops an occupied hot crossing and reunites both travellers at the last dry stone',()=>{
  const {d,run,p,walk,activate,until,sounds,checkpoints,director}=enter(profile(1))
  const start=director.power.fire.value,s=activate()
  expect(s.supporting).toBe(true)
  walk(s.launch)
  walk(s.sample(.5,pos(0)))
  until(()=>!s.supporting)
  until(()=>sounds.includes('hurt'))
  expect(p).toMatchObject({...run.checkpoints[1],grounded:true})
  expect(d.friend.away).toBe(false)
  expect(run.light.mode).toBe('held')
  expect(s.keys).toBe(0)
  expect(d.spans[0].secured).toBe(true)
  expect(director.power.fire.value).toBe(start)
  expect(checkpoints).toEqual([])
})

it('banks the hidden bloom on the second dry stone and keeps the Sea checkpoint separate',()=>{
  const data=profile()
  const first=enter(data)
  first.cross()
  expect(first.checkpoints).toEqual([])
  expect(data.depths).toBeUndefined()
  first.come()
  expect(first.checkpoints).toEqual([1])
  const {d,run,walk,stay,come,until,cross,checkpoints}=enter(data)
  const spur=d.spans[4]
  walk(spur.wing)
  stay()
  expect(run.revealed).toBe(false)
  until(()=>run.revealed)
  expect(run.flower).toBe(false)
  come()
  expect(spur.supporting).toBe(true)
  walk(level.flower)
  expect(run.flower).toBe(true)
  expect(data.depths?.[3]).toEqual({stone:1,flower:false})
  walk(spur.wing)
  walk(pos(13))
  cross()
  expect(checkpoints).toEqual([])
  come()
  expect(checkpoints).toEqual([2])
  expect(data.depths?.[3]).toEqual({stone:2,flower:true})
  expect(data.checkpoint).toEqual({level:'meadow-15',stone:6})
  expect(isSave(data)).toBe(true)
  const restored=enter(JSON.parse(JSON.stringify(data)))
  expect(restored.run.flower).toBe(true)
  expect(restored.d.spans.map(s=>s.secured)).toEqual([true,true,false,false,false])
})

it('cancels the updraft on restart and restores Hearth 3 without a stale guardian pose',()=>{
  const {run,d,launch,tick,director,checkpoints}=enter(profile(2))
  const heat=director.power.fire.value
  launch()
  tick(55)
  expect(director.power.fire.value).toBeGreaterThan(heat)
  run.restart()
  tick()
  expect(d.airborne).toBe(false)
  expect(d.ride).toBe(0)
  expect(d.progress).toBe(2)
  expect(d.friend.away).toBe(false)
  expect(director.power.fire.value).toBe(heat)
  const rebuilt=new EmberDirector(2)
  rebuilt.play(d,run.time)
  expect(director.pose).toEqual(rebuilt.pose)
  expect(checkpoints).toEqual([])
})

it('lights the altar on landing but waits for the star before completing at the exit',()=>{
  const {d,run,p,director,launch,until,walk,come}=enter(profile(2))
  launch()
  until(()=>d.finished)
  walk(pos(run.exit.x-.75))
  expect(distance(p,run.exit)).toBeLessThan(.9)
  expect(d.friend.away).toBe(true)
  expect(director.power.altar.value).toBeGreaterThan(0)
  expect(run.complete).toBe(false)
  come()
  expect(run.complete).toBe(true)
})

it('finishes the updraft through a recall and replays a sealed, flowerless journey from Hearth 1',()=>{
  const data=profile(2)
  const {d,run,p,director,tick,until,launch,checkpoints,sounds}=enter(data)
  launch()
  tick(1,{companion:true})
  tick(58,{x:-1,jump:true})
  expect(d.ride).toBeCloseTo(.5)
  expect(d.airborne).toBe(true)
  expect(d.friend.state).toBe('return')
  until(()=>!d.friend.away)
  expect(d.airborne).toBe(true)
  expect(run.light.mode).toBe('held')
  expect(director.power.altar.value).toBe(0)
  until(()=>d.finished)
  expect(p.grounded).toBe(true)
  expect(p.x).toBeGreaterThan(shores[3])
  expect(director.power.altar.value).toBeGreaterThan(0)
  expect(run.complete).toBe(false)
  expect(checkpoints).toEqual([])
  expect(data.depths?.[3]).toEqual({stone:2,flower:false})
  until(()=>run.complete,{x:1})
  expect(sounds.filter(id=>id==='resolve')).toHaveLength(1)
  expect(markDepth(data,15,3,run.flower)).toBe(true)
  const saved=JSON.stringify(data),finishX=p.x
  director.begin(false)
  director.seek(director.duration)
  tick(60,{x:-1,companion:true})
  expect(p.x).toBe(finishX)
  expect(d.finished).toBe(true)
  expect(director.power.dawn.value).toBe(1)
  expect(isSave(data)).toBe(true)
  expect(data.unlockedLevel).toBe(16)
  expect(data.flowers).toEqual([])
  const replay=enter(data)
  expect(replay.d.progress).toBe(0)
  expect(replay.director.power.altar.value).toBe(0)
  replay.cross()
  replay.come()
  expect(JSON.stringify(data)).toBe(saved)
})
