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

// The shared index layout lasts for one scene. All sections are disposed
// together, so one upload is enough for the entire terrain.
function topology(detail:Detail) {
  const steps = 32 << detail
  const rows = 3 + detail
  const faces = new Uint16Array(steps*(rows-1)*6)
  for(let i=0;i<steps;i++){
    for(let row=0;row<rows-1;row++){
      const k=i*rows+row
      faces.set([k,k+1,k+rows, k+1,k+rows+1,k+rows],6*(i*(rows-1)+row))
    }
  }
  return {steps,rows,index:new T.BufferAttribute(faces,1)}
}

// Take the gradient from the same surveyed points on both sides of every
// tile, including the two overlap columns. This keeps lighting continuous.
export function terrainTile(p:Profile, layer:Band, left:number, detail:Detail,grid=topology(detail)) {
  const {steps,rows,index} = grid
  const xyz = new Float32Array((steps+1)*rows*3)
  const geology = new Float32Array(xyz.length)
  const depth = p.distances[layer]
  const width = layer===2 ? 3.2 : 5.6
  const margin = steps/32
  const tops = new Float32Array(steps+2*margin+1)
  for(let i=0;i<tops.length;i++){
    tops[i]=heightAt(p,layer,left+(i-margin)*span/steps)
  }
  for (let i=0; i<=steps; i++) {
    const x = left + i*span/steps
    const top = tops[i+margin]
    const grade = tops[i+2*margin]-tops[i]
    const ridge = noise(p.seed+layer,x*.37)
    const fold = 2*noise(p.seed+26,x*.85)
    for (let row=0; row<rows; row++) {
      const k = (i*rows+row)*3
      const t = row/(rows-1)
      const y = T.MathUtils.lerp(top,-2.5,t)
      xyz[k]=x
      xyz[k+1]=y
      xyz[k+2]=-depth+ridge*.75+width*t+t*(1-t)*fold
      geology[k]=layer
      geology[k+1]=grade
      geology[k+2]=top-y
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('geology',new T.BufferAttribute(geology,3))
  geo.setIndex(index)
  return geo
}


export function terrain(root:T.Group,p:Profile,detail:Detail,end:number,material:T.ShaderMaterial) {
  const grid=topology(detail)
  for (const layer of [0,1,2] as const) {
    const margin = reach - 10*layer
    for (let x=-margin; x<end+margin; x+=span) {
      const tile = new T.Mesh(terrainTile(p,layer,x,detail,grid),material)
      // Render after opaque gameplay and near surfaces, front to back.
      tile.renderOrder=4-layer
      tile.name = 'Relief '+layer+' at '+x
      root.add(tile)
    }
  }
}
