import * as T from 'three'
import type { Detail } from '../../quality'
import type { Profile } from './profiles'

export type Band = 0|1|2
export const reach = 60
const span = 20

function noise(seed:number, x:number) {
  const i = Math.floor(x)
  const lattice = (n:number) => {
    let a = Math.imul(n + seed, 0x459d9f3b)
    a = Math.imul(a ^ (a >>> 16), 0x45d9f3b)
    return ((a ^ (a >>> 16)) >>> 0) / 2147483648 - 1
  }
  const t = x-i
  return T.MathUtils.lerp(lattice(i), lattice(i+1), t*t*(3-2*t))
}

// The survey controls the large forms. Warped folds add secondary ridges
// without a repeating wave. All detail tiers sample this same function.
export function heightAt(p:Profile, layer:Band, x:number) {
  const seed = p.seed + 79*layer
  const u = x + 1.25*noise(seed,x*.23)
  const fold = (f:number) => .38-Math.abs(noise(seed+44,u*f))
  const rough = 1.26*fold(.49)+.69*fold(1.12)+.38*fold(2.76)+.19*fold(5.04)
  if (layer===0) {
    const heights = p.skyline
    const index = Math.floor(x/8)
    const top = (i:number) => heights[(i+heights.length*2)%heights.length]
    const t = x/8-index
    const shape = T.MathUtils.lerp(top(index),top(index+1),t*.78+t*t*(3-2*t)*.22)
    return shape + p.erosion*(rough+noise(seed,x*.3)*.81)
  }
  const [low,high] = layer===1 ? p.hills : p.slope
  const field = .5+.45*noise(seed,u*.105)+.19*noise(seed+7,x*.24)
  const mesa = p.feature==='sanctuary' && layer===1
  const rise = mesa ? T.MathUtils.smoothstep(field,.29,.65) : field
  const y = T.MathUtils.lerp(low,high,rise)
  const terraces = p.feature==='terraces' ? .13*Math.round(y/.13)-y : 0
  return Math.max(.04,y + terraces*.6 + rough*p.erosion*(layer===1?.67:.33))
}

// Each mesh has a real depth profile, sharing the exact edge column with
// its neighbour. Indexing the grid keeps the rock faces compact on mobile.
export function terrainTile(p:Profile, layer:Band, left:number, detail:Detail) {
  const steps = [32,64,128][detail]
  const rows = [3,4,5][detail]
  const xyz = new Float32Array((steps+1)*rows*3)
  const geology = new Float32Array(xyz.length)
  const faces = new Uint16Array(steps*(rows-1)*6)
  const depth = p.distances[layer]
  const width = layer===2 ? 3.2 : 5.6
  for (let i=0; i<=steps; i++) {
    const x = left + i*span/steps
    const top = heightAt(p,layer,x)
    const grade = heightAt(p,layer,x+.61)-heightAt(p,layer,x-.61)
    const ridge = noise(p.seed+layer,x*.37)
    for (let row=0; row<rows; row++) {
      const k = i*rows+row
      const t = row/(rows-1)
      const y = T.MathUtils.lerp(top,-2.5,t)
      const z = -depth + ridge*.75 + width*t + t*(1-t)*noise(p.seed+26,x*.85)*2
      xyz.set([x,y,z],3*k)
      geology.set([layer,grade,top-y],3*k)
      if (i<steps && row<rows-1) {
        faces.set([k,k+1,k+rows, k+1,k+rows+1,k+rows],6*(i*(rows-1)+row))
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('geology',new T.BufferAttribute(geology,3))
  geo.setIndex(new T.BufferAttribute(faces,1))
  return geo
}

export function terrain(root:T.Group,p:Profile,detail:Detail,end:number,material:T.ShaderMaterial) {
  for (const layer of [0,1,2] as const) {
    const margin = reach - 10*layer
    for (let x=-margin; x<end+margin; x+=span) {
      const tile = new T.Mesh(terrainTile(p,layer,x,detail),material)
      tile.name = 'Relief '+layer+' at '+x
      root.add(tile)
    }
  }
}
