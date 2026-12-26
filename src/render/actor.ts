import { Group, MathUtils, type Mesh } from 'three'
import type { Player } from '../game/player'
import type { Light } from '../game/light'
import { tuning } from '../game/tuning'

type Follow = { last:number, side:number, angle:number, lagX:number, lagY:number, lagZ:number, grounded:boolean,mode?:string,reaction:number }
const follows=new WeakMap<Group,Follow>()

export function animate(actor:Group,p:Player,time:number,walking:boolean,light?:Light){
  const [companion,body]=actor.children
  const scale=actor.scale.y
  let state=follows.get(actor)
  const step=time-(state?.last??time)
  // Respawning and changing rooms must not drag the companion across the map.
  if(!state || step<0 || step>.5 || actor.position.distanceToSquared(p)>4){
    const side=light ? -1 : 1
    state={last:time,side,angle:side>0?0:Math.PI,lagX:0,lagY:0,lagZ:0,grounded:p.grounded,mode:light?.mode,reaction:0}
    follows.set(actor,state)
    actor.position.set(p.x,p.y,p.z)
    body.position.x=!light && p.x===tuning.homeSpawn.x && p.z===tuning.homeSpawn.z ? -.36 : 0
  }
  const dt=MathUtils.clamp(step,0,.1)
  state.last=time
  // Vary the interval using simulation time so pauses freeze the eyelids
  // and rebuilding a scene at another detail level keeps the same expression.
  const beat=Math.floor(time/4.5)
  const blinkAt=beat*4.5+2.5+Math.sin(beat*2.4)
  const eyes=(body as Mesh).morphTargetInfluences
  if(eyes)eyes[0]=1-MathUtils.smoothstep(Math.abs(time-blinkAt),.012,.075)
  // The lower creature walks and jumps. The upper one lags behind world
  // displacement, gliding over its partner when the player changes direction.
  const decay=Math.exp(-7*dt)
  state.lagX=(state.lagX+(actor.position.x-p.x)/scale)*decay
  state.lagY=(state.lagY+(actor.position.y-p.y)/scale)*Math.exp(-11*dt)
  state.lagZ=(state.lagZ+(actor.position.z-p.z)/scale)*decay
  actor.position.set(p.x,p.y,p.z)
  if(walking && Math.abs(p.facing.x)>.15)state.side=-Math.sign(p.facing.x)
  const turn=state.side>0 ? -1 : 1
  state.angle=MathUtils.clamp(state.angle+turn*dt*6,0,Math.PI)
  const side=Math.cos(state.angle)
  const lift=Math.sin(state.angle)

  if(walking){
    body.scale.x=state.side
    body.position.x*=decay
  }
  if((p.grounded && !state.grounded) || state.mode!==light?.mode)state.reaction=1
  state.mode=light?.mode
  state.grounded=p.grounded
  state.reaction=Math.max(0,state.reaction-dt*4.5)
  const bounce=Math.sin(state.reaction*Math.PI)
  const stretch=(!p.grounded?.052*Math.min(3,Math.abs(p.vy)):0)
    +.026*Math.sin(time*3.4)-bounce*.18-(light?.charge?.075:0)
  body.scale.y=1+stretch
  body.scale.x=Math.sign(body.scale.x)*(1-stretch*.68)
  body.position.y=.014*Math.sin(time*2)+(walking ? .073*Math.abs(Math.sin(time*11)) : 0)
  body.rotation.y=p.shieldTime>0 ? .22*Math.sin(26*time) : 0
  body.rotation.z=p.grounded?(walking?-.12*p.facing.x:0)+(light?.mode==='flight'?-.34*bounce:0):p.vy*.023

  const x=(light ? .87 : .475)*side+state.lagX
  let height=(light ? .91 : .64)+.052*Math.sin(time*2.85)
  height+=MathUtils.clamp(state.lagY,-.12,.32)
  // A held star sits over the player. Arc above it rather than through it.
  height+=lift*(light?.mode==='held'?1.23:.56)
  if(light?.mode==='ground'){
    const gap=Math.hypot(light.pos.x-p.x-x*scale,light.pos.z-p.z-state.lagZ*scale)
    height+=.36*(1-MathUtils.smoothstep(gap,.1,.95))
  }
  companion.position.set(body.position.x+x,height,state.lagZ)
  companion.scale.x=x<0?-1:1
  companion.rotation.z=.046*Math.sin(time*2.2)+state.lagX*.17
}
