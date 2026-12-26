import { tuning } from '../src/game/tuning'
import { expect,it } from 'vitest'
import { Box2, Mesh, Vector2, Vector3 } from 'three'
import { View } from '../src/game/camera'
import { homePlayer } from '../src/game/home'
import { Light } from '../src/game/light'
import { Player } from '../src/game/player'
import { animate } from '../src/render/actor'
import { wisp } from '../src/render/models/wisp'

function screen(v:Vector3,view:View){
  v.project(view)
  return new Vector2(180*(1+v.x),320*(1-v.y))
}
function projectedBounds(mesh:Mesh,view:View){
  const vertices=mesh.geometry.attributes.position
  const box=new Box2()
  for(let i=0;i<vertices.count;i++){
    const world=new Vector3().fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld)
    box.expandByPoint(screen(world,view))
  }
  return box
}

it.each([0,6])('keeps a visible gap between the two silhouettes at %is',time=>{
  const actor=wisp(), view=new View()
  view.resize(360,640)
  view.orbit(time)
  view.updateMatrixWorld()
  animate(actor,homePlayer(),time,false)
  actor.updateMatrixWorld()
  const [companion,body]=actor.children.map(mesh=>projectedBounds(mesh as Mesh,view))
  expect(companion.min.x-body.max.x).toBeGreaterThan(2)
  expect(body.getCenter(new Vector2()).y-companion.getCenter(new Vector2()).y).toBeGreaterThan(9)
})

it.each([1.18,tuning.meadowScale])('follows in both directions and clears the held light at scale %s',scale=>{
  const actor=wisp(), p=new Player({x:0,z:0}), view=new View()
  const light=new Light({x:0,y:0,z:0})
  actor.scale.setScalar(scale)
  view.resize(360,640)
  const [companion,body]=actor.children
  let smallest=Infinity
  for(let i=0;i<=240;i++){
    const x=i<75?1:i<170?-1:0
    p.update(1/60,{x,z:0,jump:false},()=>0)
    light.take(p)
    view.track(p.x,0,0,1/60,i===0)
    view.updateMatrixWorld()
    animate(actor,p,i/60,!!x,light)
    const a=screen(companion.getWorldPosition(new Vector3()),view)
    const b=screen(new Vector3().copy(light.pos),view)
    smallest=Math.min(smallest,a.distanceTo(b))
    if(i===70 || i===165)expect((body.position.x-companion.position.x)*x).toBeGreaterThan(1)
  }
  expect(smallest).toBeGreaterThan(16)
  expect(companion.position.x).toBeCloseTo(.87,2)
})

it('bobs independently at rest and resets the trail after a teleport',()=>{
  const actor=wisp(), p=homePlayer()
  const [companion,body]=actor.children
  animate(actor,p,0,false)
  const initial=companion.position.y-body.position.y
  animate(actor,p,.48,false)
  expect(companion.position.y-body.position.y-initial).toBeGreaterThan(.03)
  p.reset({x:10,z:-15})
  animate(actor,p,.5,false)
  expect(companion.getWorldPosition(new Vector3()).distanceTo(p)).toBeLessThan(1)
})
