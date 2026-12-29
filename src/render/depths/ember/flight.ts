import { MathUtils } from 'three'
import type { Depths } from '../../../game/depths'
import type { PhoenixPose } from './director'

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
  p.beat=4.7*time
  p.bow=.58*perch*(1-S(x,0,1.9))+.13*free*(1+thermal)
  p.gaze=clamp((light.pos.x-p.x)*.24,-1,1)
  p.fold=.96*perch+.12*free*(1+thermal)
  p.feet=perch
  p.flap=free*(.32+.23*Math.cos(time*1.43)+.29*heat+.15*Number(d.airborne))
  p.glow=.05+.14*d.progress+.16*heat+.11*Number(d.friend.stationed)
  p.ash=.18*perch
}

// The west fall sits at x=43 behind the first turn. Stay in front of the
// wheel (-7.6) until high enough to depart through its open clerestory.
export const dais=4.32
const rest=dais+1.25*1.14
const arc:Key[]=[
  [0,52,7.75,-3.65,-.54,0,.04],[3,52.6,8.15,-4.9,-.64,.12,.21],
  [4.5,51.25,7,-3.94,-.37,.08,.13],[5.65,50.5,rest,-3.26,-.16,0,0],
  [8.72,50.5,rest,-3.26,-.16,0,0],[9.08,50.5,rest-.14,-3.26,-.16,.12,0],
  [10.2,48.6,9.35,-1.72,-.93,-.49,.25],[11.65,43.4,11.7,-4.6,-1.96,.02,.51],
  [12.8,39.8,10.1,-5.9,-.54,.51,.66],[14.08,43.6,6.7,-.6,1.03,.18,.24],
  [15.15,50.9,7.3,1.15,1.63,-.28,-.21],[16.3,56,10.3,-1.4,2.78,-.32,-.5],
  [17.55,54,12.6,-4.96,4.13,-.2,-.49],[18.9,48.1,13.95,-5.65,5.05,-.11,-.5],
  [20,45.7,14,-2.68,6.3,.18,-.56],[21.15,48.4,13.1,.68,7.49,.23,-.43],
  [22.4,53.45,10.65,-1.35,8.84,.55,-.31],[23.35,52.7,7.44,-3.9,10.71,.25,-.4],
  [24.48,50.5,rest,-3.26,12.23,0,0],[28.1,50.5,rest,-3.26,12.23,0,0],
  [28.7,50.5,rest+.7,-3,12.83,-.21,0],[30,52.2,10,-3.7,14.5,-.45,-.51],
  [31.65,51.15,14.1,-10.8,15.94,-.32,-.22],[34,48,17.5,-27,15.68,-.15,.16]
]
export function flight(t:number,p:PhoenixPose){
  follow(arc,t,p)
  const first=S(t,5,6.3)*(1-S(t,7.03,8.42)),last=S(t,23.7,25.1)*(1-S(t,27.83,28.84))
  const launch=S(t,8.9,9.48)*(1-S(t,11.15,12.18))
  p.scale=1.14
  p.time=t
  p.feet=S(t,4.32,5.48)*(1-S(t,9.07,10.36))+S(t,22.84,24.25)*(1-S(t,28.2,29.44))
  p.bow=S(t,5.5,6.64)*(1-S(t,7,7.88))+S(t,24.7,25.63)*(1-S(t,26.16,27.94))
  p.gaze=.25*Math.sin(t*.9)*(1-p.bow)
  p.fold=first+.9*last+.19*S(t,12,12.88)*(1-S(t,13,14.3))
  p.beat=t*4+S(t,8,11)*2.25+S(t,28,31)*2.8
  p.flap=.45*(1-S(t,4.7,5.63))+.78*launch+.16*S(t,11,12)*(1-S(t,22.32,24.2))+
    .37*S(t,14,15.1)*(1-S(t,15.1,16.5))+.73*S(t,28.2,29)*(1-S(t,30.6,33.8))
  p.glow=.21+.79*S(t,7,7.82)*(1-S(t,8,10))+.41*S(t,10,17)+.32*S(t,26,28)
  p.ash=S(t,5.78,6.9)*(1-S(t,7.02,7.79))
}
