import { expect,it } from 'vitest'
import { Mesh, Points, Scene, ShaderMaterial, Texture, Vector3 } from 'three'
import { Run } from '../src/game/run'
import { Depths } from '../src/game/depths'
import { View } from '../src/game/camera'
import { depths } from '../src/levels/depths'
import { dispose } from '../src/render/art'
import { ending } from '../src/render/ending'
import { depthsView } from '../src/render/depths'
import { sunGate } from '../src/render/depths/ember/portal'
import { impact } from '../src/render/depths/ember/impact'
import { closeUpTime,crossingTime,landingTime,releaseTime } from '../src/render/depths/ember/feather'
import { EmberDirector,actAt,actBoundaries } from '../src/render/depths/ember/director'

function setup(w=360,h=720,calm=false,tier=2){
  const run=new Run(depths[3],2),d=run.journey as Depths,scene=new Scene(),camera=new View()
  d.reset(4)
  run.player.reset(run.exit,run.exit.y)
  run.complete=true
  camera.resize(w,h)
  camera.track(50,2.1,0,1/60,true,0,false,50,50.5,w>h?1:0)
  const director=new EmberDirector(tier)
  director.play(d,calm?0:321.46)
  const film=ending(run,scene,camera,calm,director)
  return {director,camera,d,scene,film}
}

it('samples the same six acts at 24 and 60 Hz and on a direct seek',()=>{
  const sample=(fps:number)=>{
    const {film,director:o,camera}=setup()
    const keys=[]
    expect(film.duration).toBe(34)
    for(let j=0;j<=34*fps;j++){
      const t=j/fps
      film.update(t)
      if(j%fps===0)keys.push([{...o.pose},...camera.position.toArray(),...camera.quaternion.toArray(),o.fall,...o.power.quill.value.toArray(),o.power.contact.value,o.power.portal.value,o.power.dawn.value])
    }
    return keys
  }
  expect(sample(24)).toEqual(sample(60))
  expect(sample(1)).toEqual(sample(60))
  expect(actBoundaries.map(actAt)).toEqual(['awakening','rebirth','flight','thermal','farewell','departure','departure'])
})

it.each([[320,720],[390,844],[1024,768],[844,390],[1920,1080]])('frames the visible bird, then the falling quill at %i by %i',(w,h)=>{
  const {film,camera,director:o}=setup(w,h)
  const point=new Vector3(),prev=o.power.bird.value.clone()
  let x=0,y=0,speed=0
  for(let i=0;i<=34*60;i++){
    film.update(i/60)
    camera.updateMatrixWorld()
    const subject=i/60<=crossingTime+.35?o.power.bird:o.power.quill
    point.copy(subject.value).project(camera)
    x=Math.max(x,Math.abs(point.x))
    y=Math.max(y,Math.abs(point.y))
    speed=Math.max(speed,prev.distanceTo(o.power.bird.value)*60)
    prev.copy(o.power.bird.value)
  }
  expect(x).toBeLessThan(.74)
  expect(y).toBeLessThan(.83)
  expect(speed).toBeLessThan(14)
  film.update(6.9)
  expect(o.pose.feet).toBe(1)
  expect(o.pose.fold).toBeGreaterThan(.8)
  film.update(26.6)
  expect(o.pose.feet).toBe(0)
  expect(o.power.portal.value).toBeGreaterThan(.5)
  expect(o.fall).toBe(0)
  const bird={...o.pose}
  camera.resize(h,w)
  film.update(26.6)
  expect(o.pose).toEqual(bird)
  film.update(6.9)
  expect(o.pose.ash).toBe(1)
  film.update(8.6)
  expect(o.pose.fold).toBe(0)
  expect(o.power.pulse.value).toBeGreaterThan(0)
  film.update(34)
  expect(o.power.dawn.value).toBe(1)
})

it('holds one fixed six second composition for the crossing and quiet fall',()=>{
  const {film,camera,director:o}=setup(390,844,true)
  expect(film.duration).toBe(6)
  let yaw=o.pose.yaw,turn=0
  for(let i=1;i<=120;i++){
    film.update(i/60)
    turn+=Math.abs(o.pose.yaw-yaw)
    yaw=o.pose.yaw
  }
  expect(turn).toBeLessThan(Math.PI/2)
  const pos=camera.position.clone(),rot=camera.quaternion.clone()
  expect(o.power.portal.value).toBeGreaterThan(.9)
  expect(o.power.quiet.value).toBe(1)
  for(let i=2;i<=6;i++){
    film.update(i)
    expect(camera.position).toEqual(pos)
    expect(camera.quaternion.toArray()).toEqual(rot.toArray())
    expect(o.pose.feet).toBe(0)
    expect(o.pose.flap).toBe(0)
    expect(o.power.pulse.value).toBe(0)
    expect(o.power.passage.value).toBe(0)
    if(i===3)expect(o.pose.z).toBeGreaterThan(sunGate.z)
    if(i===4)expect(o.pose.z).toBeLessThan(sunGate.z)
    if(i===5)expect(o.power.contact.value).toBe(0)
  }
})

it('releases every scene-owned map once and adds detail across all four presets',()=>{
  let last=0
  for(const tier of [0,1,2,3]){
    const {film,director:o,d,scene}=setup(360,720,false,tier)
    const update=depthsView(d,scene,tier===3?2:tier as 0|1|2,o)
    const textures=new Set<Texture>()
    const count=()=>{
      let n=0
      scene.traverse(obj=>{
        if(!(obj instanceof Mesh || obj instanceof Points))return
        n+=obj.geometry.attributes.position.count
        if(obj.material instanceof ShaderMaterial)
          for(const {value} of Object.values(obj.material.uniforms))
            if(value instanceof Texture)textures.add(value)
      })
      return n
    }
    const built=count()
    expect(built).toBeGreaterThan(last)
    last=built
    expect(scene.getObjectByName('caldera-guardian')).toBeTruthy()
    for(const t of [0,3,7,11,20,26.6,30,31,33,33.99,5]){
      film.update(t)
      update(false)
      expect(count()).toBe(built)
      expect(scene.getObjectByName('phoenix-gift')?.visible).toBe(t===31||t===33)
      expect(scene.getObjectByName('Quill cinders')?.visible).toBe(t===33||t===33.99)
    }
    expect(textures.size).toBeGreaterThanOrEqual(5)
    for(const t of textures)t.addEventListener('dispose',()=>expect(textures.delete(t)).toBe(true))
    dispose(scene)
    expect(textures.size).toBe(0)
  }
})


it('lands once and clears the centre of the distant arch in a single outward glide',()=>{
  const {director:o,film}=setup()
  let landings=0,passages=0,standing=false,lastZ=o.pose.z
  for(let i=0;i<=34*60;i++){
    film.update(i/60)
    const {feet,z}=o.pose
    if(feet===1 && !standing)landings++
    if(z<=sunGate.z && lastZ>sunGate.z)passages++
    if(i/60>28)expect(z).toBeLessThanOrEqual(lastZ)
    if(Math.abs(z-sunGate.z)<1.25){
      expect(Math.hypot(o.pose.x-sunGate.x,o.pose.y-sunGate.y)).toBeLessThan(.15)
      expect(o.power.portal.value).toBe(1)
      expect(o.pose.flap).toBe(0)
    }
    standing=feet===1
    lastZ=z
  }
  expect(landings).toBe(1)
  expect(passages).toBe(1)
  expect(sunGate.z).toBeLessThan(-15)
  film.update(crossingTime)
  expect(o.power.bird.value.toArray()).toEqual([sunGate.x,sunGate.y,sunGate.z])
})

it('sheds one near-side quill which meets the magma before it chars',()=>{
  const {director:o,film}=setup()
  const {quill,contact}=o.power
  expect(releaseTime).toBeGreaterThan(crossingTime)
  expect(closeUpTime).toBeGreaterThan(releaseTime)
  for(const time of [releaseTime,closeUpTime,32,32.33,landingTime]){
    film.update(time)
    expect(quill.value.z).toBeGreaterThan(sunGate.z)
    expect(quill.value.y).toBeGreaterThan(impact.y)
  }
  expect(contact.value).toBe(0)
  expect(quill.value.x).toBeCloseTo(impact.x)
  expect(quill.value.z).toBeCloseTo(impact.z)
  expect(quill.value.y-impact.y).toBeLessThan(.08)
  film.update(34)
  expect(quill.value.y).toBeLessThan(impact.y)
  film.update(19)
  expect(o.fall).toBe(0)
  expect(o.power.portal.value).toBe(0)
})
