import { expect,it } from 'vitest'
import { Depths } from '../src/game/depths'
import { Run, type Controls } from '../src/game/run'
import { depths,lips,shores,realms } from '../src/levels/depths'
import { distance } from '../src/game/player'
import { pos } from '../src/levels/types'

function explore(i:number,stone=0){
  const r=new Run(depths[i],stone),p=r.player
  if(!(r.journey instanceof Depths))throw Error('Missing journey')
  const d=r.journey
  let falls=0
  r.sound=id=>{if(id==='hurt')falls++}
  function tick(count=1,input:Partial<Controls>={}){
    while(count-->0)r.update(1/60,{x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0,...input})
  }
  function go(x:number,z=0){
    for(let j=0;j<330;j++){
      const gap=Math.hypot(p.x-x,p.z-z)
      if(r.complete || gap<.073 || (d.airborne && Math.abs(x-d.current!.launch.x)<.1))return
      tick(1,{x:(x-p.x)/gap,z:(z-p.z)/gap})
    }
    throw Error('Missed '+[x,z]+' at '+[p.x,p.y,p.z,d.progress,falls,d.hint])
  }
  const send=()=>{tick(1,{companion:true});tick(78)}
  return {r,d,p,tick,go,send,falls:()=>falls}
}
for(const [i,{name}] of realms.entries()){
  it(name+' full path, optional branch and four handoffs from controls alone',()=>{
    const {r,d,p,tick,go,send,falls}=explore(i)
    for(let k=0;k<4;k++){
      const s=d.spans[k]
      if(k===1){
        go(13,-1.9);send();tick(65)
        expect(d.spans[4].supporting).toBe(true)
        go(13,-8)
        expect(r.flower).toBe(true)
        go(13,0);send()
      }
      go(lips[k]-2)
      send()
      expect(d.friend.powers(s.wing)).toBe(true)
      if(k===2){
        go(s.switches[1].x,s.switches[1].z)
        expect(d.hand).toBe(false)
      }
      for(const q of s.switches){
        go(q.x,q.z)
        expect(d.hand).toBe(true)
        tick(1,{release:true})
      }
      go(s.launch.x)
      tick(66)
      expect(s.active).toBe(true)
      if(s.lift){
        if(!d.airborne)tick(1,{jump:true})
        tick(160)
      }else {
        for(let j=0;j<190 && p.x<shores[k]+.05;j++){
          const q=s.sample((p.x+.8-lips[k])/(shores[k]-lips[k]),pos(0))
          tick(1,{x:1,z:(q.z+d.swing(q.x)-p.z)*1.2})
        }
      }
      expect(d.progress).toBe(k+1)
      go(shores[k]+1)
      send();tick(40)
      expect(d.friend.away).toBe(false)
      expect(r.stone).toBe(Math.min(k+1,2))
      expect(falls()).toBe(0)
    }
    go(r.exit.x)
    expect(r.complete && r.flower).toBe(true)
  })
  it(name+' resets after a missed edge and restores at every dry bank',()=>{
    for(const stone of [0,1,2]){
      const {p,tick,send,falls,d,r}=explore(i,stone)
      tick(126,{z:1})
      expect(falls()).toBeGreaterThan(0)
      send()
      r.restart()
      expect(d.progress).toBe(stone)
      expect(distance(p,r.checkpoints[stone])).toBe(0)
      expect(r.light.mode).toBe('held')
      expect(d.friend.away || d.airborne).toBe(false)
      expect(d.spans[stone].active).toBe(false)
      expect(r.floor(p)).toBe(p.y)
    }
  })
}
it('reheats under sustained demand and lights again after a complete new cycle',()=>{
  const {d,tick,send}=explore(3)
  send();tick(80)
  const s=d.spans[0]
  expect(s.active).toBe(true)
  while(!s.warning && s.active)tick()
  expect(d.warning).toContain('Heat')
  tick(97)
  expect(d.floor(pos(7,0,1))).toBe(-Infinity)
  tick(64)
  expect(s.supporting).toBe(true)
})
it('retains silk tension after a recall, then drops support exactly once',()=>{
  const {d,tick,send}=explore(1)
  send();tick(60);send()
  expect(d.spans[0].supporting).toBe(true)
  tick(150)
  expect(d.spans[0].supporting).toBe(false)
})

it('drains both final reservoirs in simulation time and reopens the correct valve',()=>{
  const {d,go,tick,send}=explore(0,2)
  const s=d.spans[2]
  go(26.9)
  send()
  for(const q of s.switches){go(q.x,q.z);tick(1,{release:true})}
  tick(40)
  expect(s.active).toBe(true)
  expect(d.cue).toContain('Flow')
  expect(s.duration).toBe(8)
  expect(d.spans[3].duration).toBe(7)
  tick(390)
  expect(d.warning).toContain('fading')
  tick(97)
  expect(s.supporting).toBe(false)
  expect(s.next).toBe(s.switches[0])
  expect(d.friend.powers(s.wing)).toBe(true)
  expect(d.progress).toBe(2)
})

it('a recalled star cannot strand the rider on a vanishing astral current',()=>{
  const {d,p,go,send,tick,r}=explore(2)
  go(2.5)
  send()
  go(d.spans[0].launch.x)
  expect(d.airborne).toBe(true)
  tick(1,{companion:true})
  tick(170)
  expect(d.progress).toBe(1)
  expect(p.grounded).toBe(true)
  expect(r.light.mode).toBe('held')
  expect(d.friend.away).toBe(false)
  expect(d.airborne).toBe(false)
  expect(r.stone).toBe(1)
})
