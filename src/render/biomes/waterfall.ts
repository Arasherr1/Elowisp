import * as T from 'three'
import { random } from '../art'
import { type Grove, type Point, tau } from './mesh'
import { escarpment, type Mineral, type Spring } from './waterfallRock'
import { torrentMaterial, sprayMaterial } from './waterfallShaders'

// Lip positions surveyed from the original seeded caves. Each fissure has
// its own direction, throat width, and height of the rock splitting the flow.
type Site=[x:number,height:number,hand:number,width:number,split:number]
const crystalCave:Site[]=[
  [3,4.014800388365984,1,1.08,.41],
  [19,5.424699365161359,-1,1.19,.54],
  [45,5.717389760538936,1,.89,.63],
  [62,5.888836742378771,-1,1.06,.35]
]
const echoCavern:Site[]=[
  [6,3.1118066723272206,1,1.16,.48],
  [31,2.395528958067298,-1,.96,.59]
]

// Shared flow vertex layout. Curtains carry (across, travel, drop, phase)
// and the two horizontal surfaces carry (u, v, local radius, phase).
const enum Flow { Sheet, Branch, Thread, Pool, Wake }

class CascadeBatch {
  positions:number[]=[]
  flow:number[]=[]
  kinds:number[]=[]
  indices:number[]=[]
  vertex(p:Point,kind:Flow,a:number,b:number,scale:number,phase:number){
    this.positions.push(...p)
    this.flow.push(a,b,scale,phase)
    this.kinds.push(kind)
    return this.kinds.length-1
  }
  join(i:number,stride:number){
    const j=i-stride
    this.indices.push(j-1,j,i,i,i-1,j-1)
  }
  mesh(g:Grove,echo:boolean){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    geometry.setAttribute('flow',new T.Float32BufferAttribute(this.flow,4))
    geometry.setAttribute('kind',new T.Uint8BufferAttribute(this.kinds,1))
    geometry.setIndex(this.indices)
    const mesh=new T.Mesh(geometry,torrentMaterial(g.quality,echo))
    mesh.name='cave-falls'
    return mesh
  }
}

function cascade(w:CascadeBatch,site:Spring){
  const {point,seed,height:h,shelf,width,bend}=site
  const roll=random(seed*31)
  // t is travel time. Closely spaced rows over the lip, increasing vertical
  // separation in free fall. Curl the hem forward as it meets the pool.
  function pour(kind:Flow,start:Point,end:Point,span:number){
    const [x,y,z]=start
    const phase=roll()*18
    const thin=kind===Flow.Thread
    const columns=thin?1:kind===Flow.Branch?3:6
    const rows=thin?6:y-end[1]<1?5:12
    for(let j=0;j<=rows;j++){
      const t=j/rows,drop=t*(.09+.91*t)
      const flare=Math.pow(t,9)
      const spread=1-.15*Math.sin(t*Math.PI)+.13*t+.34*flare
      const centre=x+(end[0]-x)*t+.015*Math.sin(t*6+phase)*t
      const depth=z+(end[2]-z)*(1.26*t-.41*t*t+.15*flare)
      for(let k=0;k<=columns;k++){
        const u=k*2/columns-1
        const warp=.037*Math.sin(t*11+phase+u*4)
        const p=point(centre+span*(.5*spread*u+warp),
          y+(end[1]-y)*drop-.035*u*u,
          depth+span*(.097*(1-u*u)+warp+.037*Math.cos(u*8+phase)))
        const i=w.vertex(p,kind,u,t,y-end[1],phase)
        if(j && k)w.join(i,columns+1)
      }
    }
  }
  pour(Flow.Sheet,[-bend,h,-.31],[.03,-.035,.91],width)
  pour(Flow.Branch,[width*.44-bend,h-.02,-.22],[.69,shelf-.19,.54],.37)
  pour(Flow.Branch,[.62,shelf+.035,.48],[.99,-.025,1.19],.44)
  pour(Flow.Thread,[.83,shelf,.43],[1.23,-.04,.91],.083)
  pour(Flow.Thread,[-bend-width*.52,h-.09,-.04],[-.76,-.04,.89],.143)
  pour(Flow.Thread,[-.97,h*.29,.46],[-1.18,-.04,1.13],.061)
  pour(Flow.Thread,[.37-bend,h-.09,.09],[.56,-.03,1.09],.096)
  // Lower spouts emerge from breaks in the basin rim.
  pour(Flow.Branch,[-.65,0,1.85],[-.73,-.6,2.4],.57)
  pour(Flow.Thread,[-.37,0,1.93],[-.41,-.6,2.46],.086)
  pour(Flow.Branch,[.36,0,1.95],[.47,-.6,2.42],.51)
}

function pool(w:CascadeBatch,g:Grove,{seed,point}:Spring){
  // Dark rock under the waterline. A shallow radial mesh carries the
  // irregular foam crown and broken wave fronts in the same draw as the falls.
  const roll=random(seed*271)
  const ring=18,phase=roll()*10
  const centre=w.vertex(point(0,.23,1),Flow.Pool,0,0,1,phase)
  const rim:Point[]=[],feet:Point[]=[]
  for(let j=0;j<ring;j++){
    const a=j*tau/ring
    const edge=1+.035*Math.sin(a*7+phase)
    const u=Math.cos(a)*1.79*edge,v=Math.sin(a)*1.23*edge
    const outer=point(u,-.018,1+v),foot=point(u*.93,-.64,1+v*.94)
    const crest=.085+roll()*.34
    w.vertex(point(u*.36,crest,1+v*.23),Flow.Pool,u*.36,v*.23,1,phase)
    w.vertex(point(u*.5,.003,1+v*.41),Flow.Pool,u*.5,v*.41,1,phase)
    w.vertex(outer,Flow.Pool,u,v,1,phase)
    rim.push(outer)
    feet.push(foot)
  }
  // Close on the first crest itself. Generating one more crest at 2π
  // would give the start and end different elevations.
  for(let j=0;j<ring;j++){
    const next=(j+1)%ring
    const a=centre+1+j*3,b=centre+1+next*3
    w.indices.push(centre,a,b)
    for(let k=0;k<2;k++)w.indices.push(a+k,b+k,b+k+1,a+k,b+k+1,a+k+1)
    g.surface('stone',next%3?g.p.stone[0]:g.p.stone[1],rim[j],rim[next],feet[next],feet[j])
  }
  for(const dx of [-.73,.47]){
    const [x,,z]=point(dx,-.58,2.42)
    g.bed?.reflect(x,z+.6,.35,.89,218)
    const anchor=w.vertex([x,-.494,z],Flow.Wake,0,0,.45,phase)
    for(let j=0;j<14;j++){
      const a=j*tau/14
      const u=Math.cos(a)*.67,v=Math.sin(a)*.64
      const i=w.vertex(point(dx+u,-.566,2.42+v),Flow.Wake,u,v,.45,phase)
      w.indices.push(anchor,i,anchor+1+(j+1)%14)
    }
  }
}

// A bounded set of ballistic trajectories, evaluated entirely on the GPU.
// Interleave sites so the lower tiers retain the same trajectories.
function spray(springs:Spring[],g:Grove){
  const xyz:number[]=[],launch:number[]=[],cycle:number[]=[]
  const rolls=springs.map(s=>random(s.seed*37))
  const count=[5,19,48][g.quality]
  for(let i=0;i<count;i++)springs.forEach(({point,bend,height,shelf,hand},j)=>{
    const r=rolls[j],side=r()<.5?-1:1
    const mist=i>=40,drip=!mist && i%5===4
    const shelfHit=!mist && !drip && i%6===2
    const low=!mist && !drip && i%6===3
    let origin:Point
    if(drip)origin=[-bend+side*.47,height-.15,.16]
    else if(shelfHit)origin=[.71,shelf,.56]
    else if(low)origin=[side<0?-.73:.47,-.54,2.4]
    else origin=[side*r()*.81,.12,1.07]
    origin[2]+=.33*r()
    xyz.push(...point(...origin))
    const lift=drip?-height:mist?.53:(.16+.46*r())*(low || shelfHit ? .44 : 1)
    launch.push(hand*side*(.19+.54*r()),lift,(.17+.39*r())*(drip?1.7:1),mist?1:0)
    cycle.push(r(),(.75+r()*.52)*(mist?.54:drip?1:1.65),.6+.68*r())
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('launch',new T.Float32BufferAttribute(launch,4))
  geo.setAttribute('cycle',new T.Float32BufferAttribute(cycle,3))
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius+=1.2
  const points=new T.Points(geo,sprayMaterial())
  points.name='cave-spray'
  return points
}

export function waterfalls(g:Grove,scene:T.Group,echo:boolean,mineral:Mineral){
  const springs=(echo?echoCavern:crystalCave).map(([x,height,hand,width,split]):Spring=>({
    seed:x,height,hand,echo,width,shelf:height*split,bend:.12+width*.088,
    point:(u,y,v)=>[x+hand*u,y,-8.95+v]
  }))
  const water=new CascadeBatch()
  for(const site of springs){
    escarpment(g,site,mineral)
    pool(water,g,site)
    cascade(water,site)
  }
  scene.add(water.mesh(g,echo),spray(springs,g))
}
