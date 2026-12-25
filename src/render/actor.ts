import { Group } from 'three'
import type { Player } from '../game/player'

export function animate(actor:Group,p:Player,time:number,walking:boolean){
  actor.position.set(p.x,p.y,p.z)
  if(walking)actor.scale.x=p.facing.x>.1?-1:1
  actor.visible=p.shieldTime<=0 || Math.floor(time*10)%2===0
  actor.children[0].position.y=.035*Math.sin(time*2)+(walking?.08*Math.abs(Math.sin(time*11)):0)
  actor.children[1].position.y=.025*Math.sin(time*3)
  actor.rotation.z=p.grounded?0:p.vy*.023
}
