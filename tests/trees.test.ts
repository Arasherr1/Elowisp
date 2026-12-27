import { expect,it } from 'vitest'
import { Vector3,Line3 } from 'three'
import { habits,skeleton,type TreeArchetype } from '../src/render/biomes/botany'
import { clearing,compositions,moon,plantings } from '../src/render/biomes/composition'

it.each(Object.keys(habits) as TreeArchetype[])('grows %s from connected tapered sections',kind=>{
  const floor=(x:number)=>.16*Math.sin(x*2)
  const site={kind,x:0,y:0,z:-8,height:8,side:-1,seed:782}
  const tree=skeleton(site,floor)
  expect(tree).toEqual(skeleton(site,floor))
  const segments:Line3[]=[]
  const projection=new Vector3()
  function touches(p:Vector3){
    return segments.some(line=>line.closestPointToPoint(p,true,projection).distanceToSquared(p)<1e-10)
  }
  for(const {path,width,tip,part} of tree.branches){
    expect(width).toBeGreaterThan(tip)
    if(segments.length)expect(touches(new Vector3(...path[0]))).toBe(true)
    if(part==='root'){
      const [x,y]=path.at(-1)!
      expect(y).toBeCloseTo(floor(x)-.09)
    }
    for(let i=1;i<path.length;i++){
      const segment=new Line3(new Vector3(...path[i-1]),new Vector3(...path[i]))
      expect(segment.distance()).toBeGreaterThan(0)
      segments.push(segment)
    }
  }
  for(const {pivot,kind} of tree.sprays){
    if(kind!=='trail')expect(touches(new Vector3(...pivot))).toBe(true)
  }
})

it('keeps the moonlit clearing open and the elder west of the high flower',()=>{
  const trees=plantings(moon,791)
  expect(trees.find(t=>t.x>17)?.kind).toBe('elder')
  for(const [x,r] of moon.openings)for(const tree of trees)
    expect(Math.abs(tree.x-x)).toBeGreaterThan(r)
})

it.each(compositions)('reserves openings and avoids overlapping trunk bases in route %#',profile=>{
  let previous=-Infinity
  for(const site of plantings(profile,55)){
    expect(clearing(profile,site.x)).toBe(false)
    expect(site.x-previous).toBeGreaterThan(2.6)
    expect(site.height).toBeGreaterThan(3)
    previous=site.x
  }
})
