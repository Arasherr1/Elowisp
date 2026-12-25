import { expect,it } from 'vitest'
import { Mesh, Vector3 } from 'three'
import { mushroom, rock } from '../src/render/models/props'
import { wisp } from '../src/render/models/wisp'
import { gate } from '../src/render/models/gate'
import { leaf } from '../src/render/models/leaf'
import { ground,View,at } from '../src/game/camera'

it.each([leaf,mushroom,rock,wisp,gate])('uses a single silhouette across brightness modes for %s', build=>{
  const positions = (brightness:number) => {
    const result:number[]=[]
    build(brightness).traverse(o=>{
      if(o instanceof Mesh) result.push(...o.geometry.attributes.position.array)
    })
    return result
  }
  expect(positions(.4)).toEqual(positions(1))
})

it('keeps the gate still and moves the upper canopy by about 34 pixels',()=>{
  const view=new View()
  view.resize(360,640)
  const shift=(p:Vector3)=>{
    function screen(t:number){
      view.orbit(t)
      view.updateMatrixWorld()
      return p.clone().project(view).x*180
    }
    return screen(6)-screen(0)
  }
  expect(Math.abs(shift(ground(236,407)))).toBeLessThan(2)
  expect(shift(at(158,209,-7.4))).toBeCloseTo(34,-1)
})
