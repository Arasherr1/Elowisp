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

// Surveyed peaks and passes. Beyond the last stop, turn the ridge back
// on itself so the widest camera always sees a continuation of the range.
function divide(p:Profile,x:number){
  const {peaks,skyline}=p
  const span=peaks[peaks.length-1]-peaks[0]
  const d=Math.abs(x-peaks[0])%(span*2)
  const u=peaks[0]+Math.min(d,2*span-d)
  let i=1
  while(i<peaks.length-1 && u>peaks[i])i++
  const t=(u-peaks[i-1])/(peaks[i]-peaks[i-1])
  const smooth=t*t*(3-2*t)
  const escarpment=p.geology==='mesa'
  const steep=p.geology==='alpine'
  const shoulder=i%2?.31:.68
  const step=T.MathUtils.smoothstep(t,shoulder-.22,shoulder+.22)
  const rise=escarpment?.32*smooth+.68*step:steep?.77*t+.23*step:.72*smooth+.28*t
  const shelf=Math.sin(Math.PI*t)*Math.sin(2*Math.PI*(t+.17*i))
  return T.MathUtils.lerp(skyline[i-1],skyline[i],rise)+shelf*(steep?.61:.29)
}

export function heightAt(p:Profile,layer:Band,x:number){
  const seed=p.seed+79*layer
  const u=x+1.1*noise(seed,x*.12)
  const rib=.42-Math.abs(noise(seed+54,u*.34))
  const channel=Math.abs(noise(seed+7,u*.17))
  // Erosion tapers towards the far divide. Share the same fracture direction
  // between terraces and the cliff underneath instead of jittering vertices.
  const wear=p.erosion*(rib*.72+.34*noise(seed,u*.79)+.12*noise(seed,u*1.52))
  if(layer===0)return divide(p,x)+wear+(p.geology==='alpine'?.82:.41)*rib
  const [low,high]=layer===1?p.hills:p.slope
  const field=.5+.43*noise(seed,u*.073)+.21*noise(seed+7,u*.138)
  const mesa=p.geology==='mesa' && layer===1
  const rise=mesa?T.MathUtils.smoothstep(field,.32,.62):field
  const y=T.MathUtils.lerp(low,high,rise)
  const bed=mesa?.46:p.feature==='terraces'?.18:0
  const ledge=bed?.53*(Math.round(y/bed)*bed-y):0
  return Math.max(.04,y+ledge+(wear-.24*channel)*(layer===1?.81:.27))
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
    const ridge = noise(p.seed+layer,x*.135)
    const fold = 2*noise(p.seed+26,x*.24)
    for (let row=0; row<rows; row++) {
      const k = (i*rows+row)*3
      const t = row/(rows-1)
      const y = T.MathUtils.lerp(top,-2.5,t)
      xyz[k]=x
      xyz[k+1]=y
      xyz[k+2]=-depth+ridge*.75+width*t+t*(1-t)*fold+(p.geology==='mesa'?.69:0)*Math.sin(Math.PI*t)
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
