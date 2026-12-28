import { it,expect } from 'vitest'
import { resolution,targets } from '../src/render/pixel'
import { preferences,qualities } from '../src/game/settings'
import { Quality,budget } from '../src/render/quality'

it('keeps all saved preferences and caps density by the display',()=>{
  for(const quality of qualities)expect(preferences({quality}).quality).toBe(quality)
  for(const [preset,target] of Object.entries(targets)){
    const q=new Quality(preferences({quality:preset}).quality)
    expect(q.target).toBe(target)
    expect(resolution(360,640,1,q.target).width).toBe(360)
  }
  expect(resolution(360,640,3,1080)).toEqual({width:1080,height:1920,scale:1})
  expect(resolution(360,640,2,480)).toEqual({width:480,height:854,scale:1.5})
  expect(resolution(360,640,2,720).width).toBe(720)
  expect(resolution(768,1024,2,720).scale).toBe(2)
})
it('respects both WebGL edge limits and area under rotation',()=>{
  for(const [w,h] of [[320,556],[993,422],[410,1200],[768,1024]]){
    for(const dpr of [1,1.25,2,3.5,7])for(const target of Object.values(targets)){
      const limits={edge:1024,pixels:432000}
      const a=resolution(w,h,dpr,target,limits),b=resolution(h,w,dpr,target,limits)
      expect(a).toEqual({width:b.height,height:b.width,scale:b.scale})
      expect(Math.max(a.width,a.height)).toBeLessThanOrEqual(limits.edge)
      expect(a.width*a.height).toBeLessThanOrEqual(limits.pixels)
    }
  }
})
it('cuts decor before pixels, ignores interruptions and never auto-selects Ultra',()=>{
  const q=new Quality()
  let now=0
  const frames=(n:number,dt:number)=>{while(n--)q.sample(now+=dt,'auto')}
  frames(80,40);frames(1,600);frames(80,40)
  expect(q.detail).toBe(2)
  frames(25,40)
  expect([q.detail,q.target]).toEqual([1,720])
  frames(102,40)
  expect(q.target).toBe(480)
  frames(102,40)
  expect(q.target).toBe(360)
  frames(4000,16)
  expect(q.target).toBe(720)
  expect(q.sample(now,'ultra')).toBe(true)
  expect(q.target).toBe(1080)
  expect(budget(2,true)).toMatchObject({water:0,atmosphere:false,halo:false})
})

import { Live } from '../src/render/live'
import { dispose } from '../src/render/art'
it('bounds and deterministically reuses seeded spray, freezes decorative time and releases resources',()=>{
  for(const detail of [0,1,2] as const){
    const v=new Live(detail)
    const make=()=>v.dust(23,[0,0,0],[1,1,1],0xffffff,'spray',10)
    const a=make(),b=make(),attr=a.geometry.attributes.position
    expect(attr.array).toEqual(b.geometry.attributes.position.array)
    expect(attr.count).toBe(budget(detail,false).particles)
    const flow=v.stream([[1,3,0],[0,1,2],[4,0,0]],1,'water',0xffccdd,true)
    expect(flow.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
    v.tick(42,true,{x:1,y:0,z:0})
    expect(v.clock.value).toBe(0)
    expect(v.enabled.value).toBe(0)
    let released=0
    for(const mesh of [a,b,flow])for(const r of [mesh.geometry,mesh.material])r.addEventListener('dispose',()=>released++)
    dispose(v.root)
    expect(released).toBe(6)
  }
})

it('distinguishes slow visible frames from a frozen tab and eases decorations first',()=>{
  let clock=0
  const q=new Quality()
  const frames=(count:number,ms:number)=>{while(count-->0)q.sample(clock+=ms,'auto')}
  frames(90,500)
  frames(2,350)
  frames(240,16)
  expect(q.detail).toBe(2)
  frames(8,340)
  expect(q.detail).toBe(2)
  frames(5,340)
  expect([q.detail,q.target]).toEqual([1,720])
  q.reset()
  frames(9,360)
  expect(q.detail).toBe(1)
  frames(200,16)
  expect(q.detail).toBe(1)
})
