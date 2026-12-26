import { expect } from 'vitest'
import { Run,type Controls } from '../src/game/run'
import { levels } from '../src/levels/catalog'

const neutral:Controls={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
export function walk(n:number,stone=0){
  const run=new Run(levels[n-1],stone)
  const {player:p}=run
  const ticks=(frames=1,input:Partial<Controls>={})=>{
    for(let i=0;i<frames;i++)run.update(1/60,{...neutral,...input})
  }
  const order=(frames=95)=>{ticks(1,{companion:true});ticks(frames)}
  const go=(x:number,z=0,jump=false)=>{
    for(let i=0;i<400;i++){
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
      if(d<.052 || run.complete)return
      ticks(1,{x:dx/d,z:dz/d,jump:jump && !i})
    }
    throw Error('Missed '+[x,z]+' from '+[p.x,p.z])
  }
  const until=(predicate:()=>boolean,max=600)=>{
    while(max-->0 && !predicate())ticks()
    expect(predicate()).toBe(true)
  }
  return {run,p,ticks,go,order,until,friend:run.journey!.friend}
}
