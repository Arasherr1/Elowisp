import {expect,it} from 'vitest'
import type {Level} from '../src/levels/types'
import {forest} from '../src/levels/meadow-4'
import {cave} from '../src/levels/meadow-5'
import {frozen} from '../src/levels/meadow-6'
import {tree} from '../src/levels/meadow-7'
import {Run,type Controls} from '../src/game/run'
import {tuning as t} from '../src/game/tuning'
import {distance} from '../src/game/player'

const rest={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
const dt=1/t.fps
// Use only player actions. The attractor at a tapped socket is the same
// distance callback as the projection used for an actual mobile screen.
function play(level:Level,stone=0) {
  const run=new Run(level,stone), p=run.player, puzzle=run.puzzle!
  const stones:number[]=[]
  run.checkpoint=()=>stones.push(run.stone)
  run.sound=id=>{if(id==='hurt')throw Error('Fell at '+[p.x,p.y,p.z])}
  const frame=(keys:Partial<Controls>={})=>run.update(dt,{...rest,...keys})
  function wait(seconds:number,keys:Partial<Controls>={}){
    for(let i=0;i<Math.ceil(seconds*t.fps);i++)frame(keys)
  }
  function go(x:number,z=0){
    for(let i=0;i<10*t.fps;i++){
      const d=distance(p,{x,z})
      if(d<.045)return
      frame({x:(x-p.x)/d,z:(z-p.z)/d})
    }
    throw Error('Blocked near '+[p.x,p.y,p.z]+' heading for '+[x,z])
  }
  function tap(x:number,z=0){
    run.update(dt,{...rest,tap:{x:140,y:230}},q=>distance(q,{x,z})*100)
  }
  function send(x:number,z=0){
    tap(x,z)
    expect(run.light.mode,'socket at '+[x,z]).toBe('flight')
    wait(t.flight)
    expect(run.light.pos.x).toBeCloseTo(x)
    expect(run.light.pos.z).toBeCloseTo(z)
    expect(run.light.mode).toBe('ground')
  }
  function take(){
    if(run.canRecall)wait(t.recallHold+.05,{light:true})
    frame({release:true})
    expect(run.light.mode).toBe('held')
  }
  function cap(x:number,z=0){
    go(x,z)
    frame({release:true})
    expect(p.vy).toBeGreaterThan(1)
  }
  function turn(x:number,z:number,n:number,touch=false){
    go(x,z)
    expect(puzzle.canInteract).toBe(true)
    for(let i=0;i<n;i++)touch?tap(x,z):frame({release:true})
  }
  function finish(){
    go(run.exit.x-.96,run.exit.z)
    wait(.2,{x:1})
    expect(run.complete).toBe(true)
    expect(run.flower).toBe(true)
    expect(stones).toEqual(level.stones.slice(1).map((_,i)=>i+1))
  }
  return {run,p,puzzle,frame,wait,go,tap,send,take,cap,turn,finish,stones}
}

it('lights the spring, finds the high bloom, wakes the spirit and follows the sloping roots',()=>{
  const {run,p,go,send,take,cap,wait,finish}=play(forest)
  take()
  send(4.8)
  go(4.8)
  go(8.5)
  wait(.25)
  expect(p.y).toBe(2.4)
  send(11.8)
  wait(.65)
  go(11.8)
  take()
  go(19)
  cap(21,-1.55)
  go(21,-5)
  wait(.5)
  expect(run.flower).toBe(true)
  go(21,0)
  send(25.6)
  wait(.7)
  go(35.3)
  take()
  cap(38.8,.6)
  go(42,.6)
  wait(.5)
  go(43.9,.6)
  wait(.05,{release:true})
  wait(.71)
  go(45,.6)
  go(52.5,-1)
  take()
  finish()
})

it('turns a facet, opens the side vault and chains two, three and four prisms',()=>{
  const {run,puzzle,go,send,take,turn,wait,finish}=play(cave)
  take()
  send(2.5)
  turn(5,0,1,true)
  expect(puzzle.relays[0].solved).toBe(true)
  take()
  go(15.2)
  go(16.8)
  wait(dt,{release:true})
  turn(20,0,1)
  expect(run.revealed).toBe(true)
  go(20,-2.75)
  wait(dt,{jump:true,z:-1})
  go(20,-5.3)
  wait(.3)
  expect(run.flower).toBe(true)
  go(20,-4.56)
  wait(dt,{jump:true,z:1})
  go(20,0)
  turn(20,0,2,true)
  turn(20,2,1)
  expect(puzzle.relays[1].solved).toBe(true)
  take()
  go(24)
  go(31.3)
  send(33,1.2)
  turn(37,1.2,2)
  turn(37,-1.2,1)
  turn(40,-1.2,3)
  expect(puzzle.relays[2].solved).toBe(true)
  take()
  go(51)
  send(52.5,-1.6)
  turn(54.7,-1.6,2)
  turn(54.7,1.5,2)
  turn(57.5,1.5,2)
  turn(57.5,-.94,3)
  expect(puzzle.relays[3].solved).toBe(true)
  take()
  go(60)
  go(67.1)
  finish()
})

it('thaws locks and the hidden waterfall, glides on ice and crosses the refreezing path',()=>{
  const {run,go,send,take,cap,wait,finish}=play(frozen)
  take()
  send(5.5)
  wait(1.3)
  go(9)
  take()
  go(12)
  send(16,-1.8)
  wait(1.3)
  go(16,-5.3)
  expect(run.flower).toBe(true)
  take()
  wait(5)
  go(16,0)
  send(18.7)
  wait(1.2)
  go(21.8)
  take()
  send(23.9)
  wait(.63)
  go(31.5)
  take()
  send(33.5)
  wait(1.21)
  go(36.9)
  take()
  cap(36.9)
  go(40.3)
  wait(.52)
  send(45.15)
  wait(1.85)
  go(45.15)
  take()
  go(54.4)
  send(56.9)
  wait(1.2)
  go(60)
  take()
  finish()
})

it('restores all three roots, blooms at the crown and returns the light to the heart',()=>{
  const {run,go,puzzle,send,take,cap,turn,wait,stones}=play(tree)
  take()
  cap(4.7)
  go(8.5)
  wait(.3)
  send(10.8)
  wait(.7)
  go(18.5)
  take()
  expect(puzzle.roots).toBe(1)
  go(20)
  wait(dt,{release:true})
  turn(23,0,2)
  turn(23,2,3)
  take()
  go(35.4)
  expect(puzzle.roots).toBe(2)
  send(40.2)
  wait(1.85)
  go(49.3)
  take()
  expect(puzzle.roots).toBe(3)
  cap(51,-1.65)
  go(51,-4.9)
  wait(.4)
  expect(run.flower).toBe(true)
  go(51,0)
  send(57)
  expect(run.complete).toBe(false)
  wait(t.heartTime)
  expect(run.complete).toBe(true)
  expect(stones).toEqual([1,2,3])
})

it.each([forest,cave,frozen,tree])('restarts every $id checkpoint on a safe surface and restores cleared gates',level=>{
  for(const [i,q] of level.checkpoints!.entries()){
    const {run,p,wait,puzzle}=play(level,i)
    run.restart()
    wait(.1)
    expect(p.grounded).toBe(true)
    expect([p.x,p.y,p.z]).toEqual([q.x,q.y,q.z])
    expect(run.light.mode).toBe('held')
    expect(run.complete).toBe(false)
    if(level===tree)expect(puzzle.roots).toBe(i)
    for(const r of puzzle.relays){
      if(r===puzzle.waterfall)continue
      const end=(r.spec.bridge?.to??r.spec.wall)!
      expect(r.solved).toBe(end.x<q.x)
    }
  }
})

it('warns before retracting roots, lets a fall reset the timer and recovers the light',()=>{
  const {run,puzzle,send,wait,go}=play(forest,1)
  run.sound=()=>{}
  send(11.8)
  wait(t.vineTime-.9)
  const path=puzzle.relays[0]
  expect(path.warning).toBe(true)
  wait(1)
  expect(path.growth).toBeLessThan(1)
  go(12.76)
  wait(.38,{x:1})
  wait(.73)
  expect(run.stone).toBe(1)
  expect(run.player.x).toBe(8.5)
  expect(run.light.mode).toBe('held')
  expect(path.growth).toBe(0)
  send(11.8)
  wait(.72)
  expect(path.growth).toBe(1)
})

it('requires the full recall hold, consumes release and never rotates the nearby mirror as a side effect',()=>{
  const {run,puzzle,take,send,wait,go,frame}=play(cave)
  take()
  send(2.5)
  go(5)
  wait(t.recallHold-.1,{light:true})
  expect(run.light.mode).toBe('ground')
  expect(run.light.recalling).toBeGreaterThan(.7)
  frame()
  expect(run.light.recalling).toBe(0)
  wait(t.recallHold,{light:true})
  expect(run.light.mode).toBe('held')
  wait(1.4,{light:true})
  frame({release:true})
  expect(run.light.mode).toBe('held')
  expect(puzzle.relays[0].mirrors[0].direction).toBe(2)
})

it('stops a mirror cycle without energizing the receiver and restores initial directions',()=>{
  const {puzzle,go,frame,turn,run}=play(cave,1)
  go(16.8)
  frame({release:true})
  turn(20,0,3)
  const r=puzzle.relays[1]
  expect(r.beam).toHaveLength(4)
  expect(r.beam.at(-1)).toBe(r.mirrors[0])
  expect(r.solved).toBe(false)
  run.restart()
  expect(r.beam).toHaveLength(0)
  expect(r.mirrors.map(m=>m.direction)).toEqual([2,3])
})

it('prevents jumping through solid ice and delays refreezing while the player is inside',()=>{
  const {go,p,take,frame,wait,puzzle}=play(frozen)
  take()
  go(5.5)
  frame({jump:true})
  wait(.8,{x:1})
  expect(p.x).toBeLessThan(6.55)
  go(5.5)
  frame({release:true})
  wait(.55)
  const wall=puzzle.relays[0]
  expect(wall.warmth).toBeGreaterThan(.3)
  expect(wall.warmth).toBeLessThan(.8)
  wait(1)
  take()
  go(6.55)
  wait(5)
  expect(wall.warmth).toBe(1)
  go(8)
  wait(4)
  expect(wall.warmth).toBe(0)
})

it('keeps normal footing at the Tree and sliding momentum in Frozen Forest',()=>{
  const autumn=play(tree,2)
  autumn.go(38)
  const x=autumn.p.x
  autumn.wait(.4)
  expect(autumn.p.x).toBe(x)
  const winter=play(frozen,1)
  winter.wait(1,{x:1})
  const ice=winter.p.x
  winter.wait(.4)
  expect(winter.p.x).toBeGreaterThan(ice+.2)
})

it('keeps a running player behind the roots until the entire bridge is solid',()=>{
  const {run,p,puzzle,wait,tap,go,take}=play(tree,2)
  const root=puzzle.relays[2], cues:string[]=[]
  run.sound=id=>cues.push(id)
  expect(root.phase).toBe('dormant')
  tap(40.2)
  wait(t.flight,{x:1})
  expect(root.phase).toBe('activation')
  wait(t.defrost,{x:1})
  expect(root.phase).toBe('opening')
  wait(.42,{x:1})
  expect(root.growth).toBeLessThan(1)
  expect(p.x).toBeLessThan(41.35)
  expect(root.floor(root.spec.bridge!.from)).toBe(-Infinity)
  wait(.25,{x:1})
  expect(root.phase).toBe('open')
  expect(root.floor(root.spec.bridge!.from)).toBe(2.4)
  go(49.3)
  take()
  expect(run.stone).toBe(3)
  wait(4)
  expect(root.solved).toBe(true)
  expect(root.phase).toBe('open')
  expect(cues.filter(id=>['melt','roots','open','hurt','close'].includes(id))).toEqual(['roots','open'])
  run.restart()
  expect(root.phase).toBe('open')
  expect(root.growth).toBe(1)
})

it('lets the player recall, pause and turn back on a root crossing without dropping the floor',()=>{
  const {run,p,puzzle,send,take,wait,go}=play(tree,2)
  const root=puzzle.relays[2]
  send(40.2)
  wait(1.85)
  go(44.56)
  take()
  wait(5)
  expect(p.grounded).toBe(true)
  expect(root.phase).toBe('open')
  go(41.35)
  wait(5)
  expect(root.phase).toBe('open')
  go(40.2)
  wait(t.refreeze-t.warning+.1)
  expect(root.phase).toBe('warning')
  expect(root.passable).toBe(true)
  wait(t.warning)
  expect(root.phase).toBe('closing')
  expect(root.passable).toBe(false)
  wait(t.defrost)
  expect(root.phase).toBe('dormant')
  expect(run.stone).toBe(2)
})

it('recovers an interrupted root activation, a fall and a retry from stone two',()=>{
  const {run,p,puzzle,send,take,wait,go,frame}=play(tree,2)
  const root=puzzle.relays[2]
  go(40.2)
  frame({x:1,jump:true})
  wait(.8,{x:1})
  expect(p.x).toBeLessThan(41.35)
  go(40.2)
  wait(dt,{release:true})
  wait(.32)
  take()
  expect(root.phase).toBe('closing')
  wait(.5)
  expect(root.phase).toBe('dormant')
  go(35.4)
  send(40.2)
  wait(1.85)
  go(44.56)
  run.sound=()=>{}
  wait(.97,{z:1})
  expect(p.x).toBe(35.4)
  expect(root.phase).toBe('dormant')
  expect(run.light.mode).toBe('held')
  send(40.2)
  wait(1.85)
  expect(root.phase).toBe('open')
})

it('can turn assistance off while retaining explicit taps and automatic recovery from missed throws',()=>{
  const {run,wait,frame,send}=play(forest,1)
  run.assist=false
  wait(.67,{light:true})
  expect(run.light.assisted).toBe(false)
  expect(run.light.path).not.toHaveLength(0)
  wait(.8,{light:true,aimZ:1})
  frame({release:true,aimZ:1})
  wait(t.flight)
  expect(run.light.mode).toBe('lost')
  wait(t.recall+.05)
  expect(run.light.mode).toBe('held')
  send(11.8)
})

it('keeps the final heart closed until the three roots have been restored',()=>{
  const {run,puzzle}=play(tree,2)
  expect(puzzle.roots).toBe(2)
  expect(puzzle.targets).not.toContain(puzzle.map.heart)
  run.light.mode='ground'
  run.light.pos={...run.exit}
  for(let i=0;i<180;i++)run.update(dt,rest)
  expect(run.complete).toBe(false)
})

it('never recalls from the thief or a diving moth',async()=>{
  const {wind}=await import('../src/levels/meadow-2')
  const {summit}=await import('../src/levels/meadow-3')
  const chase=play(wind,6)
  chase.go(44.39)
  chase.wait(.43,{x:-1,light:true})
  expect(chase.run.canRecall).toBe(false)
  chase.wait(1.03,{light:true})
  expect(chase.run.canRecall).toBe(false)
  expect(chase.run.light.mode).toBe('stolen')
  const boss=play(summit,3)
  boss.wait(.88,{light:true})
  expect(boss.run.light.mode).toBe('stolen')
})
