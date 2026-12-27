import { random } from '../art'
import type { Point } from './mesh'

// A branch is drawn from a point on the parent to an offset in tree heights.
// The order is the growth order, not a ring of evenly distributed spokes.
type Fork = [height:number, reach:number, lift:number, crown:number]
export type TreeArchetype='elder'|'moonwood'|'willow'|'cypress'|'wind'|'maple'|'fir'|'snag'|'sapling'
interface Habit {
  girth:number
  spine:[number,number,number]
  forks:Fork[]
}
export const habits:Record<TreeArchetype,Habit>={
  elder:{girth:.093,spine:[-.13,.12,.11],forks:[
    [.31,-.29,.21,.162],[.33,.46,.32,.24],[.55,-.225,.27,.16],[.69,.31,.21,.17],[.78,-.09,.21,.16]]},
  moonwood:{girth:.073,spine:[.16,-.32,.16],forks:[
    [.21,-.26,.29,.14],[.38,.29,.22,.14],[.54,-.31,.32,.18],[.64,.39,.22,.17],[.81,-.16,.22,.13]]},
  willow:{girth:.044,spine:[.08,-.17,-.07],forks:[
    [.22,.43,.29,.21],[.34,-.41,.23,.23],[.45,.24,.38,.22],[.56,-.27,.29,.19],[.7,.23,.25,.16]]},
  cypress:{girth:.045,spine:[-.08,.12,-.07],forks:[
    [.42,-.28,.12,.16],[.51,.22,.18,.21],[.66,-.23,.19,.18],[.77,.13,.15,.12]]},
  wind:{girth:.047,spine:[.09,.39,.24],forks:[
    [.28,.43,.17,.21],[.49,-.23,.26,.16],[.5,.41,.23,.25],[.71,.26,.2,.17]]},
  maple:{girth:.052,spine:[.105,-.18,.05],forks:[
    [.25,-.34,.12,.14],[.31,.36,.22,.21],[.44,-.32,.25,.22],[.59,.25,.24,.16],[.71,-.13,.21,.16]]},
  fir:{girth:.03,spine:[-.04,.06,.018],forks:Array.from({length:13},(_,i)=>{
    const t=.25+.055*i
    return [t,(i%2?-1:1)*(.29-.236*t)*(.86+.13*Math.cos(i*2.7)),-.027,(1-t)*.18+.038]
  })},
  snag:{girth:.055,spine:[-.13,.22,.12],forks:[
    [.24,.15,.14,0],[.4,-.32,.23,.097],[.58,.29,.26,0],[.78,-.12,.13,0]]},
  sapling:{girth:.023,spine:[.16,.025,-.09],forks:[
    [.31,-.25,.33,.18],[.57,.18,.19,.13],[.76,-.12,.18,.12]]}
}

type Part='stem'|'limb'|'twig'|'root'
export type Branch={path:Point[],width:number,tip:number,part:Part}
export type Spray={pivot:Point,width:number,height:number,tilt:number,kind:'fan'|'fir'|'plume'|'trail'}
export interface TreeSkeleton {
  branches:Branch[]
  sprays:Spray[]
}
export interface Planting {
  kind:TreeArchetype
  x:number
  y:number
  z:number
  height:number
  side:number
  seed:number
}

// Sample the actual polyline in the mesh. Even on a tightly bent trunk a
// daughter starts inside the wood, independent of quality and tessellation.
export function along(path:Point[],t:number):Point{
  const f=t*(path.length-1),i=Math.min(path.length-2,Math.floor(f))
  const a=path[i],b=path[i+1]
  return [a[0]+(b[0]-a[0])*(f-i),a[1]+(b[1]-a[1])*(f-i),a[2]+(b[2]-a[2])*(f-i)]
}

export function skeleton(site:Planting,floor:(x:number)=>number=()=>site.y):TreeSkeleton{
  const {x,y,z,side,kind,height:h,seed}=site
  const spec=habits[kind],rand=random(seed)
  const branches:Branch[]=[],sprays:Spray[]=[]
  const r=h*spec.girth*(.91+rand()*.17)
  const fir=kind==='fir', willow=kind==='willow', wet=kind==='cypress'
  const lean=(rand()-.5)*(fir?.09:.18)
  const [a,b,c]=spec.spine
  const trunk=Array.from({length:13},(_,i):Point=>{
    const t=i/12,u=1-t
    const curl=kind==='elder'?.048*Math.sin(t*8.9)*Math.sin(t*3.14):0
    const curve=curl+3*u*u*t*a+3*u*t*t*b+t*t*t*c
    return [x+side*h*(curve+lean*t),y+t*h,z+h*.032*t*Math.sin(7*t+seed)]
  })
  branches.push({path:trunk,width:r,tip:kind==='snag'?.29*r:.11*r,part:'stem'})
  function grow(base:Point,knee:Point,tip:Point,width:number,part:Part){
    const steps=part==='twig'?3:5
    const path=Array.from({length:steps+1},(_,i):Point=>{
      const t=i/steps,u=1-t
      return [0,1,2].map(j=>u*u*base[j]+2*t*u*knee[j]+t*t*tip[j]) as Point
    })
    branches.push({path,width,tip:Math.min(.035,width*.18),part})
    return path
  }

  // Buttresses run downhill in staggered lengths, widening into the foot.
  // Swamp knees enter the water independently, leaving an arch of air.
  const toes=wet?[-.265,.091,-.068,.235]:kind==='elder'?[-.34,.23,.13,-.19,.42]:[.21,-.16,-.09]
  for(const [i,reach] of toes.entries()){
    const u=x+side*h*reach*(.73+.41*rand()),d=z+h*(.015+.072*i/toes.length)
    const start=along(trunk,wet?[.196,.26,.104,.137][i]:.056+rand()*.13)
    const join=x+(u-x)*(.26+.33*rand()),v=floor(join)
    const toe:Point=[u,floor(u)-.09,d]
    const bend:Point=[join,v+h*(wet?.036+.167*rand():.019+.028*rand()),d-.12]
    const buttress=grow(start,bend,toe,r*(.91-.084*i),'root')
    if(wet && (i===0 || i===3)){
      // A second toe spreads from a low bend, clearing the water in one arch.
      const heel=along(buttress,.56),u2=u+(u-x)*.36
      grow(heel,[u,v+.089*h,d+.26],[u2,floor(u2)-.09,d+.53],r*.31,'root')
    }
  }

  function leaf(pivot:Point,w:number,dir:number,tilt:number){
    if(!w)return
    const ratio=fir?.72:kind==='sapling'?.94:kind==='wind'?.37:willow?.74:wet?.53:.69
    const height=w*ratio*(.81+rand()*.32)
    const shape=fir?'fir':willow || kind==='sapling'?'plume':'fan'
    sprays.push({pivot,width:w,height,tilt,kind:shape})
    if(willow || wet || ((kind==='moonwood' || kind==='elder') && rand()<.47)){
      const drop=w*(willow?.91+rand()*.62:.43+rand()*.46)
      const [u,v,d]=pivot
      // The trail pivots at its top and grows out of the branch core.
      sprays.push({pivot:[u+dir*w*.18,v-drop,d+w*.06],width:w*(willow?.89:.47),height:drop,tilt:0,kind:'trail'})
    }
  }

  for(const [i,[t,reach,lift,size]] of spec.forks.entries()){
    const root=along(trunk,t+(rand()-.5)*.035)
    const dx=h*reach*side*(.81+.31*rand()),dy=h*(lift+(rand()-.5)*(fir?.035:.087))
    const dz=h*(rand()-.47)*.16,dir=Math.sign(dx)
    const tip:Point=[root[0]+dx,root[1]+dy,root[2]+dz]
    const knee:Point=[root[0]+dx*(kind==='wind'?.29:.46+.35*rand()),
      root[1]+dy*(willow?1.22:.13+.44*rand())-(fir?.034*h:0),root[2]+dz*.35]
    const w=r*(1-.68*t)*(fir?.54:.71)
    const branch=grow(root,knee,tip,w,'limb')
    const radius=size*h*(.89+.21*rand())
    const tilt=dir*(fir?-.53:willow?-.14:.06+.24*rand())
    if(fir){
      leaf(along(branch,.59),Math.abs(dx)*.81,dir,tilt)
      continue
    }
    leaf(tip,radius,dir,tilt)
    const joint=along(branch,.48+rand()*.23)
    const spur:Point=[joint[0]+dx*(i%2?.27:-.11),joint[1]+h*(.1+.13*rand()),joint[2]+.046*h]
    grow(joint,[joint[0]+dx*.12,joint[1]+h*.062,joint[2]],spur,w*.42,'twig')
    leaf(spur,radius*.68,dir,-tilt*.58)
    if(i%2===0 && !willow){
      const crotch=along(branch,.73)
      const fork:Point=[tip[0]+dx*.16,tip[1]-h*.065,tip[2]+dz*.36]
      grow(crotch,[fork[0]-dx*.25,fork[1],fork[2]],fork,w*.26,'twig')
      leaf(fork,radius*.42,dir,tilt)
    }
  }
  if(kind!=='snag')leaf(trunk[12],h*(fir?.077:wet?.165:.18),side,side*.19)
  return {branches,sprays}
}
