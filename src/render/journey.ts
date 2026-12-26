import * as T from 'three'
import type { Journey } from '../game/journey'
import type { Detail } from './quality'
import { Cliffs } from '../game/cliffs'
import { cliffsView } from './cliffs'
import { Echo } from '../game/echo'
import { echoView } from './echo'
import { Dawn } from '../game/dawn'
import { dawnView } from './dawn'
import { Marsh } from '../game/marsh'
import { marshView } from './marsh'
import { ring,box } from './perch'
import { batch,oval } from './art'

export function journeyView(stage:Journey,scene:T.Scene,actor:T.Group,detail:Detail){
  const {friend,run}=stage
  const update=stage instanceof Dawn?dawnView(stage,scene,actor,detail):
    stage instanceof Echo?echoView(stage,scene,detail):
    stage instanceof Cliffs?cliffsView(stage,scene,detail):
    stage instanceof Marsh?marshView(stage,scene,detail):undefined
  const markers=stage.posts.map(q=>{
    const halo=ring(q,.76)
    const mark=batch([-1,1].map(x=>{
      const wing=box(x*.12,0,0,.36,.11,.12,0xffeca3)
      wing.rotation.z=x*.67
      return wing
    }))
    scene.add(halo,mark)
    return {halo,mark,q}
  })
  const glow=oval(0,0,0,.59,.59,.49,0xffed87)
  glow.material.transparent=true
  glow.material.depthWrite=false
  glow.material.blending=T.AdditiveBlending
  scene.add(glow)
  const spirit=actor.children[0]
  return (reduced:boolean)=>{
    const {player:p,time}=run
    const sway=reduced?0:.075*Math.sin(3*time)
    const selected=stage.preferred
    for(const {halo,mark,q} of markers){
      mark.visible=!friend.away && !stage.twin && q===selected
      mark.position.set(q.x,q.y+.61+sway,q.z)
      halo.material.color.setHex(friend.powers(q)?0xfaffcd:q===selected?0xffcb5e:0x8ccbbb)
    }
    if(friend.away){
      const q=friend.pos
      spirit.position.set(q.x-p.x,q.y-p.y+.43+sway,q.z-p.z).divideScalar(actor.scale.x)
    }
    glow.visible=run.complete && stage instanceof Marsh
    if(glow.visible){
      glow.position.copy(spirit.position).multiplyScalar(actor.scale.x).add(actor.position)
      glow.position.y+=.18
      glow.material.opacity=.38+sway
    }
    update?.(reduced)
  }
}
