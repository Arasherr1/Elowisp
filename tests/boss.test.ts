import { expect, it } from 'vitest'
import { Boss } from '../src/game/boss'
import { Light } from '../src/game/light'
import { Player } from '../src/game/player'
import { tuning as t } from '../src/game/tuning'

const dt=1/t.fps

function arena(round=0) {
  const p=new Player({x:24,z:0})
  p.reset(p,t.arena)
  const light=new Light(p)
  light.take(p)
  const boss=new Boss(round)
  const events:string[]=[]
  function frames(n:number,x=0,jump=false) {
    for(let i=0;i<n;i++){
      if(boss.phase!=='ride')p.update(dt,{x,z:0,jump:jump && i===0},()=>t.arena)
      const event=boss.update(dt,p,light)
      if(event)events.push(event)
    }
  }
  return {p,light,boss,events,frames}
}

it('engages only with held light and hits an undodged target in the saved round',()=>{
  const {p,light,boss,events,frames}=arena(1)
  light.drop(p)
  frames(60)
  expect(boss.phase).toBe('idle')
  light.take(p)
  frames(1)
  expect(boss.remaining).toBe(1)
  frames(60)
  expect(boss.phase).toBe('dive')
  frames(Math.ceil(t.dive/dt))
  expect(events).toEqual(['round','hit'])
  expect(boss.round).toBe(1)
})

it('retries after two seconds without advancing on a ground touch',()=>{
  const {boss,events,frames}=arena()
  frames(1)
  frames(24,1)
  frames(48+Math.ceil(t.dive/dt))
  expect(boss.phase).toBe('stuck')
  frames(24,-1)
  frames(95)
  expect(boss.phase).toBe('stuck')
  frames(1)
  expect(boss.phase).toBe('warning')
  expect(boss.remaining).toBe(1.2)
  expect(events).toEqual(['round'])
})

it('rewards a descending jump in each of three rounds and carries the player across',()=>{
  const {p,light,boss,events,frames}=arena()
  frames(1)
  for(const warning of [1.2,1,.8]){
    expect(boss.phase).toBe('warning')
    expect(boss.remaining).toBe(warning)
    expect(light.mode).toBe('stolen')
    const x=p.x
    frames(24,1)
    expect(boss.target.x).toBe(x)
    frames(Math.round(warning/dt)-24+Math.ceil(t.dive/dt))
    expect(boss.phase).toBe('stuck')
    frames(16,-1,true)
    expect(light.mode).toBe('stolen')
    frames(8,-1)
    expect(light.mode).toBe('held')
    for(let i=0;i<t.fps && boss.phase==='rest';i++)frames(1)
  }
  expect(boss.phase).toBe('ride')
  frames(Math.round(t.ride/dt))
  expect(boss.phase).toBe('done')
  expect(p).toMatchObject({x:42,y:t.arena,z:0,grounded:true})
  expect(light.mode).toBe('held')
  expect(events).toEqual(['round','round','round','calm','finish'])
})
