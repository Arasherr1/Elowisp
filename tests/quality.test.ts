import {it,expect} from 'vitest'
import {Quality} from '../src/render/quality'
import {dispose} from '../src/render/art'
import {MeshBasicMaterial, BoxGeometry, InstancedMesh, Mesh, Group} from 'three'

it('changes only auto detail after a sustained load and waits to promote',()=>{
  const q=new Quality()
  let clock=0
  const frames=(n:number,ms:number)=>{
    for(let i=0;i<n;i++)q.sample(clock+=ms,'auto')
    return q.detail
  }
  expect(frames(120,30)).toBe(2)
  expect(frames(23,30)).toBe(1)
  expect(frames(1000,16.67)).toBe(1)
  expect(frames(260,16.67)).toBe(2)
  expect(q.sample(clock,'low')).toBe(true)
  for(let i=0;i<3000;i++)q.sample(clock+=16,'low')
  expect(q.detail).toBe(0)
  expect(q.sample(clock,'high')).toBe(true)
})

it('frees instance buffers, shared geometry and shared material once',()=>{
  const g=new BoxGeometry(),m=new MeshBasicMaterial()
  const i=new InstancedMesh(g,m,2)
  const freed:string[]=[]
  i.addEventListener('dispose',()=>freed.push('instances'))
  g.addEventListener('dispose',()=>freed.push('vertices'))
  m.addEventListener('dispose',()=>freed.push('material'))
  dispose(new Group().add(i,new Mesh(g,m)))
  expect(freed.sort()).toEqual(['instances','material','vertices'])
})
