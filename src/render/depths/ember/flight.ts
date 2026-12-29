import { MathUtils } from 'three'
import type { Depths } from '../../../game/depths'
import type { PhoenixPose } from './director'
import { sunGate } from './portal'
import { crossingTime } from './feather'

const {smoothstep:S,lerp,clamp}=MathUtils
export const still=():PhoenixPose=>({x:0,y:0,z:0,yaw:0,pitch:0,roll:0,scale:1,beat:0,
  flap:0,fold:0,bow:0,gaze:0,feet:0,glow:0,ash:0,time:0})

// Time, breast centre, heading, nose down and bank. Angles are unwrapped
// through the turn. Nonuniform Hermite tangents keep landings continuous.
type Key=[number,number,number,number,number,number,number]
function channel(track:Key[],i:number,k:number,t:number){
  const a=track[i-1]??track[i],b=track[i],c=track[i+1],d=track[i+2]??c
  const dt=c[0]-b[0],u=clamp((t-b[0])/dt,0,1)
  const m=b[k]!==c[k] && a[k]!==b[k]?(c[k]-a[k])*dt/(c[0]-a[0]):0
  const n=b[k]!==c[k] && c[k]!==d[k]?(d[k]-b[k])*dt/(d[0]-b[0]):0
  return lerp(b[k],c[k],u*u*(3-2*u))+u*(1-u)*((1-u)*m-u*n)
}
function follow(path:Key[],t:number,p:PhoenixPose){
  let i=0
  while(i<path.length-2 && path[i+1][0]<t)i++
  p.x=channel(path,i,1,t)
  p.y=channel(path,i,2,t)
  p.z=channel(path,i,3,t)
  p.yaw=channel(path,i,4,t)
  p.pitch=channel(path,i,5,t)
  p.roll=channel(path,i,6,t)
}

const passage:Key[]=[
  [0,3,3.75,-7.7,-.53,0,0],[2,3,3.75,-7.7,-.53,0,0],
  [5,6,4.2,-5,.85,-.13,-.14],[9,10.2,4.7,-6,1.92,.02,-.18],
  [13,15,4,-5,.01,.03,.06],[18,20,3.85,-4,1.3,-.09,-.17],
  [23,24,4.5,-7,2.35,.18,-.36],[27,28,4,-5.3,.21,.08,.28],
  [32,34,4.65,-3.6,1.16,-.11,-.16],[36,37.3,4.75,-5.8,-.3,0,0],
  [39,40,5,-4,.37,-.15,.14],[43,44.2,7.8,-3,.79,-.2,.24],
  [47,48.8,8.75,-4,1.16,.15,.02],[50,52,7.75,-3.65,-.54,0,.04]
]

// Landmarks drive the long path. Local thermals, the star, bellows and
// companion drive shorter beats. No moving attachments to camera or player.
export function watch(d:Depths,time:number,p:PhoenixPose){
  const {player,light}=d.run
  const x=player.x,span=d.current
  const heat=span?span.pressure*(span.active?S(span.remaining,0,1.58):1)*(1-S(x,span.launch.x,span.launch.x+1.6)):0
  const hidden=S(-player.z,2,6)*(1-S(Math.abs(x-13),2,5))
  const perch=1-S(x+.72*heat,1.96,3.5)
  const free=1-perch
  const thermal=Math.sin(time*.63+x*.15)
  follow(passage,x,p)
  p.time=time
  p.scale=.71+.22*S(x,3,18)+.17*S(x,38,46)
  p.x+=free*(1.75*thermal+.57*Math.sin(.42*time))
  p.y+=free*(.44*Math.sin(time*1.36)+.15+.8*heat)+.84*hidden
  p.z+=free*(.92*Math.cos(time*.63+x*.15)-hidden*6.1)
  p.roll+=free*thermal*.28
  p.yaw+=free*(.63*Math.cos(time*.63+x*.15)-.44)
  // Long periods waiting for the star should read as riding a current.
  // Let the upper crossing breathe between unequal strokes.
  const upper=S(x,40,46)
  p.beat=4.7*time+upper*(1.13*Math.sin(.83*time)+.55*Math.sin(.49*time))
  p.bow=.58*perch*(1-S(x,0,1.9))+.13*free*(1+thermal)
  p.gaze=clamp((light.pos.x-p.x)*.24,-1,1)
  p.fold=.96*perch+.12*free*(1+thermal)
  p.feet=perch
  p.flap=free*(.32+.23*Math.cos(time*1.43)+.29*heat+.15*Number(d.airborne))
  p.flap*=1-upper*.86*S(Math.cos(.98*time)+.34*thermal,-.55,.42)
  p.glow=.05+.14*d.progress+.16*heat+.11*Number(d.friend.stationed)
  p.ash=.18*perch
}

// A single landing, one sweeping bank across the caldera and the final passage.
export const dais=4.32
const rest=dais+1.25*1.14
const arc:Key[]=[
  [0,52,7.75,-3.65,-.54,0,.04],[3,52.6,8.15,-4.9,-.64,.12,.21],
  [4.5,51.25,7,-3.94,-.37,.08,.13],[5.65,50.5,rest,-3.26,-.16,0,0],
  [8.72,50.5,rest,-3.26,-.16,0,0],[9.08,50.5,rest-.14,-3.26,-.16,.12,0],
  [10.2,48.6,9.35,-1.72,-.93,-.49,.25],[11.65,43.4,11.7,-4.6,-1.96,.02,.51],
  [12.8,39.8,10.1,-5.9,-.54,.51,.66],[14.08,43.6,6.7,-.6,1.03,.18,.24],
  [15.15,50.9,7.3,1.15,1.63,-.28,-.21],[16.3,56,10.3,-1.4,2.78,-.32,-.5],
  [17.75,55.2,14.1,-6.2,3.98,-.36,-.69],
  [19.5,49.3,15.3,-7.8,4.74,.01,-.24],
  [21.45,43.8,12.95,-6.7,5.32,.47,-.52],
  [22.7,42.75,10,-4.45,6.18,.53,-.68],
  [24.28,45.8,7.62,-1.84,7.51,.27,-.39],
  [25.8,49.9,6.38,-1.35,7.89,.06,.12],
  [26.92,52.62,6.53,-2.35,8.75,-.18,-.52],
  [27.84,53.16,7.08,-4.27,9.72,-.2,-.36],
  [29,51.37,8.18,-8.21,9.72,-.16,.14],
  [29.76,50.54,8.69,-12.42,9.48,-.04,.08],
  [crossingTime,sunGate.x,sunGate.y,sunGate.z,3*Math.PI,0,0],
  [31.45,50.5,8.75,-24.7,3*Math.PI,0,0],
  [34,50.5,8.75,-32,3*Math.PI,0,0]
]

// A stroke has a short drive and a slower recovery. Between impulses the
// wrist opens out and the bird rides the thermal, without a metronomic beat.
const strokes=[
  [1.32,1.68,.37],[4.54,1.09,.52],[9.02,1.03,1],[10.31,1.39,.84],
  [14.05,1.42,.62],[15.68,1.78,.82],[23.62,1.64,.32],[27.72,1.52,.95],
]
export function flight(t:number,p:PhoenixPose){
  follow(arc,t,p)
  p.scale=1.14
  p.time=t
  p.feet=S(t,4.32,5.48)*(1-S(t,9.07,10.36))
  p.bow=S(t,5.5,6.64)*(1-S(t,7,7.88))+.34*S(t,24.3,25.7)*(1-S(t,25.8,27.1))
  p.gaze=.25*Math.sin(t*.9)*(1-p.bow)-.8*S(t,24,25.65)*(1-S(t,25.9,27.4))
  p.fold=S(t,5,6.3)*(1-S(t,7.03,8.42))+.32*S(t,12,12.88)*(1-S(t,13,14.3))+
    .42*S(t,19.8,22.27)*(1-S(t,22.5,23.78))+.16*S(t,26,26.85)*(1-S(t,27.1,27.9))
  p.flap=0
  p.beat=0
  for(const [start,duration,force] of strokes){
    if(t<start || t>start+duration)continue
    const u=(t-start)/duration
    p.beat=2*Math.PI*(u+.08*Math.sin(Math.PI*u))
    p.flap=force*S(u,0,.21)*(1-S(u,.74,1))
    break
  }
  p.glow=.21+.79*S(t,7,7.82)*(1-S(t,8,10))+.41*S(t,10,17)+.32*S(t,26,28)
  p.ash=S(t,5.78,6.9)*(1-S(t,7.02,7.79))
}
