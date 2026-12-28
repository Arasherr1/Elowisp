import { Group, MathUtils, type Mesh } from 'three'
import type { Player } from '../game/player'
import type { Light } from '../game/light'
import type { Run } from '../game/run'
import { tuning } from '../game/tuning'

export type Reaction='solve'|'restore'|'respawn'

// Start from the current route state so a checkpoint load or detail rebuild
// never replays a discovery. A temporary bridge can open many times.
export function routeReactions(run:Run){
  const relays=run.puzzle?.relays??[]
  const opened=relays.map(r=>r.growth===1)
  let stone=run.stone,flower=run.flower,complete=run.complete
  return ():Reaction|undefined=>{
    let cue:Reaction|undefined
    if((run.flower && !flower) || (!run.puzzle && run.stone>stone))cue='solve'
    for(let i=0;i<relays.length;i++){
      if(!opened[i] && relays[i].growth===1){
        opened[i]=true
        cue='solve'
      }
    }
    if(run.complete && !complete)cue='restore'
    stone=run.stone
    flower=run.flower
    complete=run.complete
    return cue
  }
}

type Follow = {
  last:number, side:number, angle:number, lagX:number, lagY:number, lagZ:number,
  grounded:boolean, vy:number, mode?:string, bounce:number, launch:number,
  cue?:Reaction, since:number
}
const follows=new WeakMap<Group,Follow>()

export function animate(actor:Group,p:Player,time:number,walking:boolean,light?:Light,reduced=false,cue?:Reaction){
  const [companion,body]=actor.children
  const scale=actor.scale.y
  let state=follows.get(actor)
  const step=time-(state?.last??time)
  // Respawning and changing rooms must not drag the companion across the map.
  const returned=actor.position.distanceToSquared(p)>4 || (p.grounded && actor.position.y<-.4 && p.y>=0)
  if(!state || step<0 || step>.5 || returned){
    if(state && returned && !cue)cue='respawn'
    const side=light ? -1 : 1
    state={last:time,side,angle:side>0?0:Math.PI,lagX:0,lagY:0,lagZ:0,
      grounded:p.grounded,vy:p.vy,mode:light?.mode,bounce:0,launch:-1,since:-1}
    follows.set(actor,state)
    actor.position.set(p.x,p.y,p.z)
    body.position.x=!light && p.x===tuning.homeSpawn.x && p.z===tuning.homeSpawn.z ? -.36 : 0
  }
  const dt=MathUtils.clamp(step,0,.1)
  state.last=time
  if(cue){state.cue=cue;state.since=time}
  const age=time-state.since
  const motion=reduced?0:1
  const restore=state.cue==='restore'
  const duration=restore?.78:.42
  const pulse=age<duration ? motion*Math.sin(Math.PI*age/duration)**2 : 0
  const welcome=state.cue==='respawn'?pulse:0
  const joy=state.cue==='respawn'?0:pulse*(restore?1:.46)
  // Vary the interval using simulation time so pauses freeze the eyelids
  // and rebuilding a scene at another detail level keeps the same expression.
  const beat=Math.floor(time/4.5)
  const blinkAt=beat*4.5+2.5+Math.sin(beat*2.4)
  const eyes=(body as Mesh).morphTargetInfluences
  if(eyes)eyes[0]=motion*(1-MathUtils.smoothstep(Math.abs(time-blinkAt),.012,.075))
  const scoutEyes=(companion as Mesh).morphTargetInfluences
  const echo=blinkAt+.42+.17*Math.cos(beat*2.73)
  if(scoutEyes)scoutEyes[0]=motion*Math.max(1-MathUtils.smoothstep(Math.abs(time-echo),.01,.084),joy*.77)
  // The lower creature walks and jumps. The upper one lags behind world
  // displacement, gliding over its partner when the player changes direction.
  const decay=motion*Math.exp(-7*dt)
  state.lagX=(state.lagX+(actor.position.x-p.x)/scale)*decay
  state.lagY=(state.lagY+(actor.position.y-p.y)/scale)*motion*Math.exp(-11*dt)
  state.lagZ=(state.lagZ+(actor.position.z-p.z)/scale)*decay
  actor.position.set(p.x,p.y,p.z)
  if(reduced)state.side=light?-1:1
  else if(walking && Math.abs(p.facing.x)>.15)state.side=-Math.sign(p.facing.x)
  const turn=state.side>0 ? -1 : 1
  state.angle=reduced?(light?Math.PI:0):MathUtils.clamp(state.angle+turn*dt*6,0,Math.PI)
  const side=Math.cos(state.angle)
  const lift=Math.sin(state.angle)

  if(walking){
    body.scale.x=state.side
    body.position.x*=decay
  }
  // Compress on the launch tick itself, including coyote jumps and springs.
  // Only the mesh changes: the simulation has already applied its impulse.
  if(p.vy>0 && state.vy<=0){state.launch=time;state.bounce=0}
  if((p.grounded && !state.grounded) || state.mode!==light?.mode)state.bounce=1
  state.mode=light?.mode
  state.grounded=p.grounded
  state.vy=p.vy
  state.bounce=Math.max(0,state.bounce-dt*4.5)
  const bounce=Math.sin(state.bounce*Math.PI)
  const liftOff=1-MathUtils.smoothstep(time-state.launch,.015,.09)
  const fall=MathUtils.smoothstep(-p.vy,1,8)
  // Lift after compression, then settle. Never move the physics anchor.
  const rebound=state.bounce<.46?Math.sin(state.bounce*Math.PI/.46):0
  const listen=!walking && p.grounded?Math.sin(time*1.71)*Math.sin(time*.49):0
  const stretch=motion*MathUtils.clamp(.026*Math.sin(time*3.4)+.12*MathUtils.smoothstep(p.vy,0,5)
    -.23*liftOff+.075*fall-bounce*.16+.092*rebound-(light?.charge?.06:0)+.07*joy-.1*welcome,-.16,.16)
  body.scale.y=1+stretch
  body.scale.x=Math.sign(body.scale.x)*(1-stretch*.68)
  const stride=walking?.06*Math.abs(Math.sin(time*11)):0
  body.position.y=motion*(.014*Math.sin(time*2)+(p.grounded?.153*joy+stride+.017*rebound:0))
  body.rotation.y=motion*(.13*p.shieldTime*Math.sin(18*time)+.16*p.facing.x+.065*listen)
  body.rotation.z=motion*(p.grounded?(walking?-.12*p.facing.x:.071*listen)+.18*side*joy+
    (light?.mode==='flight'?-.24*bounce:0):MathUtils.clamp(p.vy*.018,-.16,.14))

  const x=(light ? .87 : .475)*side+state.lagX
  let height=(light ? .91 : .64)+motion*(.052*Math.sin(time*2.85)+.18*joy-.08*welcome+.08*fall)
  height+=MathUtils.clamp(state.lagY,-.12,.32)
  // A held star sits over the player. Arc above it rather than through it.
  height+=lift*(light?.mode==='held'?1.23:.56)
  if(light?.mode==='ground'){
    const gap=Math.hypot(light.pos.x-p.x-x*scale,light.pos.z-p.z-state.lagZ*scale)
    height+=.36*(1-MathUtils.smoothstep(gap,.1,.95))
  }
  companion.position.set(body.position.x+x,height,state.lagZ)
  companion.scale.x=x<0?-1:1
  companion.scale.y=1+motion*(.03*Math.sin(2.41*time)+.066*joy-.09*bounce+.05*rebound)
  companion.rotation.y=motion*(.16*p.facing.x+.085*listen)
  companion.rotation.z=motion*(.07*Math.sin(time*2.2)-.065*listen+state.lagX*.17+side*(.22*joy-.16*welcome))
}
