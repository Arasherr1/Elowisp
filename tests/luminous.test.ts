import { expect,it } from 'vitest'
import { BufferGeometry,Group,Material,Mesh,Points,Raycaster,Scene,ShaderMaterial } from 'three'
import { Run } from '../src/game/run'
import { Depths } from '../src/game/depths'
import { gardens } from '../src/game/rain'
import { depths,realms } from '../src/levels/depths'
import { levels } from '../src/levels/catalog'
import { dispose } from '../src/render/art'
import { depthsView } from '../src/render/depths'
import { Live } from '../src/render/live'
import { platform } from '../src/render/rain/botany'
import { Grove } from '../src/render/biomes/mesh'
import { relief } from '../src/render/depths/relief'
import { Scenery } from '../src/render/biomes/background/scenery'
import { profiles } from '../src/render/biomes/background/profiles'
import { lighting } from '../src/render/biomes/background/materials'
import { beyond } from '../src/render/biomes/background/beyond'

it('keeps the thirteen playable leaves flat through the last polygon chord, including the staircase',()=>{
  const ray=new Raycaster()
  ray.ray.direction.set(0,-1,0)
  for(const [index,row] of gardens.entries()){
    const mesh=platform(row,index)
    for(const {x,y,z,r} of row)for(let i=0;i<32;i++){
      const a=(i+.5)*Math.PI/16
      for(const ratio of [.02,.63,.993]){
        ray.ray.origin.set(x+Math.cos(a)*ratio*r,y+.25,z+Math.sin(a)*ratio*r)
        const hit=ray.intersectObject(mesh,false)[0]
        expect(Math.abs(hit.point.y-y)).toBeLessThan(.015)
      }
    }
    dispose(mesh)
  }
})

// Inspect the GPU inputs rather than relying on screenshots to reveal NaN,
// stale timing, duplicate releases or geometry without an owner.
function audit(root:Scene){
  const resources=new Set<BufferGeometry|Material>()
  const counts:number[]=[]
  root.traverse(node=>{
    if(!(node instanceof Mesh || node instanceof Points))return
    for(const attr of Object.values((node.geometry as BufferGeometry).attributes)){
      expect(attr.array.every(Number.isFinite)).toBe(true)
    }
    resources.add(node.geometry)
    resources.add(node.material)
    counts.push(node.geometry.attributes.position.count)
  })
  for(const r of resources)r.addEventListener('dispose',()=>expect(resources.delete(r)).toBe(true))
  dispose(root)
  expect(resources.size).toBe(0)
  return counts
}

it.each([0,1,2,3])('separates the two landscape builders at shared gate index %i',i=>{
  const build=(depth:boolean)=>{
    const scene=new Scene(),p=profiles[11+i]
    if(depth && i===3){
      // The caldera now has its own landscape. Audit its actual buffers.
      const run=new Run(depths[i],1)
      depthsView(run.journey as Depths,scene,2)(false)
    }else if(depth){
      const v=new Live(2),g=new Grove(5,2,54)
      relief(v,g,i,realms[i].palette)
      g.finish(v.root,true)
      scene.add(v.root)
    }else{
      const g=new Scenery(p,2,72)
      beyond(g)
      const bank=new Group()
      scene.add(bank)
      g.finish(bank,lighting(p,12+i,2))
    }
    const coords:number[]=[]
    scene.traverse(item=>{
      if(item instanceof Mesh){
        const buffer=item.geometry.getAttribute('position')
        for(let j=0;j<buffer.count;j+=17)coords.push(buffer.getX(j),buffer.getY(j),buffer.getZ(j))
      }
    })
    return [...audit(scene),...coords]
  }
  expect(depths[i].id).toBe(levels[11+i].id)
  const caves=build(true),coast=build(false)
  expect(caves).toEqual(build(true))
  expect(coast).toEqual(build(false))
  expect(caves).not.toEqual(coast)
})

it.each([0,1,2,3])('preserves crossing samples and stops ambient clocks in chamber %i',i=>{
  for(const quality of [0,1,2] as const){
    const run=new Run(depths[i],1),d=run.journey as Depths
    const spans=JSON.stringify(d.spans.map(s=>s.points))
    const scene=new Scene()
    const tick=depthsView(d,scene,quality)
    const mesh=scene.getObjectByName('span-0') as Mesh<BufferGeometry,ShaderMaterial>
    const clock=mesh.material.uniforms.clock
    run.time=9
    tick(false)
    expect(clock.value).toBe(9)
    for(const time of [10,18]){
      run.time=time
      tick(true)
      expect(clock.value).toBe(0)
      expect(mesh.material.uniforms.solid.value).toBe(Number(d.spans[0].active))
      scene.traverse(o=>{
        if((o instanceof Mesh || o instanceof Points) && o.material.uniforms?.clock)
          expect(o.material.uniforms.clock.value).toBe(0)
      })
    }
    expect(JSON.stringify(d.spans.map(s=>s.points))).toBe(spans)
    expect(audit(scene).length).toBeGreaterThan(5)
  }
})
