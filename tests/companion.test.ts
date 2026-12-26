import { tuning } from '../src/game/tuning'
import { expect,it } from 'vitest'
import { Box2, Mesh, Raycaster, Vector2, Vector3 } from 'three'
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

// Sample the nearest triangle at actual internal pixel centres. Checking
// vertex colours alone would miss eyes buried inside the head.
function eyeWidths(body:Mesh,view:View){
  const box=projectedBounds(body,view),ray=new Raycaster()
  const colors=body.geometry.attributes.color
  let columns=''
  for(let x=Math.floor(box.min.x)+.5;x<=box.max.x;x++){
    let dark=false
    for(let y=Math.floor(box.min.y)+.5;y<=box.max.y;y++){
      ray.setFromCamera(new Vector2(x/180-1,1-y/320),view)
      const face=ray.intersectObject(body,false)[0]?.face
      if(face && colors.getX(face.a)<.02){dark=true;break}
    }
    columns+=dark?'#':'.'
  }
  return columns.match(/#+/g)?.map(eye=>eye.length)??[]
}

it.each(['forest','left','right','aim'])('keeps two distinct dark eyes visible in the %s view',mode=>{
  const actor=wisp(),view=new View(),p=homePlayer()
  view.resize(360,640)
  if(mode==='forest'){
    view.orbit(6)
    animate(actor,p,6,false)
  }else{
    actor.scale.setScalar(tuning.meadowScale)
    p.reset({x:4,z:0})
    p.facing.x=mode==='left'?-1:1
    const light=new Light(p)
    light.take(p)
    view.track(p.x,0,0,0,true,p.facing.x,mode==='aim',p.x,mode==='aim'?p.x+9:p.x)
    animate(actor,p,0,true,light)
  }
  view.updateMatrixWorld()
  actor.updateMatrixWorld()
  expect(actor.children.map(child=>child.name)).toEqual(['companion','player'])
  const eyes=eyeWidths(actor.children[1] as Mesh,view)
  expect(eyes).toHaveLength(2)
  expect(Math.min(...eyes)).toBeGreaterThanOrEqual(2)
})

it('blinks briefly at uneven intervals without moving the body vertices',()=>{
  const actor=wisp(),p=homePlayer(),body=actor.children[1] as Mesh
  const starts:number[]=[]
  let closed=false,frames=0
  for(let i=0;i<=15*60;i++){
    animate(actor,p,i/60,false)
    const blink=body.morphTargetInfluences![0]>.5
    if(blink && !closed)starts.push(i)
    if(blink)frames++
    closed=blink
  }
  expect(starts.length).toBeGreaterThanOrEqual(3)
  expect(starts[1]-starts[0]).not.toBe(starts[2]-starts[1])
  expect(frames/starts.length).toBeLessThan(9)
  expect(body.morphTargetInfluences![0]).toBe(0)
  const {position,color}=body.geometry.attributes
  const closedPose=body.geometry.morphAttributes.position![0]
  for(let i=0;i<position.count;i++){
    if(color.getX(i)>.5)expect(closedPose.getY(i)).toBe(position.getY(i))
    else expect(Math.abs(closedPose.getY(i)-.405)).toBeLessThan(.007)
  }
})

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
