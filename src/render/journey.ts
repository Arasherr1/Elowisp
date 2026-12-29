import type { EmberDirector } from './depths/ember/director'
import { Depths } from '../game/depths'
import { depthsView } from './depths'
import { Rain } from '../game/rain'
import { Amber } from '../game/amber'
import { Moon } from '../game/moon'
import { Memory } from '../game/memory'
import { rainView } from './rain'
import { amberView } from './amber'
import { moonView } from './moon'
import { memoryView } from './memory'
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
import { ring } from './perch'
import { oval } from './art'
import { Shape } from './obstacles/carving'

export function journeyView(stage:Journey,scene:T.Scene,actor:T.Group,detail:Detail,ember?:EmberDirector,ultra=false){
  const {friend,run}=stage
  const update=stage instanceof Depths?depthsView(stage,scene,detail,ember,ultra):
    stage instanceof Rain?rainView(stage,scene,detail,ultra):
    stage instanceof Amber?amberView(stage,scene,detail,ultra):
    stage instanceof Moon?moonView(stage,scene,detail,ultra):
    stage instanceof Memory?memoryView(stage,scene,detail,ultra):
    stage instanceof Dawn?dawnView(stage,scene,actor,detail):
    stage instanceof Echo?echoView(stage,scene,detail):
    stage instanceof Cliffs?cliffsView(stage,scene,detail):
    stage instanceof Marsh?marshView(stage,scene,detail):undefined
  const markers=stage.posts.map(q=>{
    const halo=ring(q,.76,'perch')
    const wings=new Shape()
    for(const side of [-1,1]){
      wings.face(0x34253b,[0,-.17,0],[side*.344,.098,0],[side*.368,.261,0],[0,.062,0])
      wings.face(0xffdc7a,[0,-.102,.021],[side*.29,.116,.021],[side*.33,.195,.021],[0,.032,.021])
      wings.face(0xfffcc3,[0,-.102,.027],[side*.14,.071,.027],[0,.032,.027])
    }
    const mark=wings.mesh()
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
      const lit=friend.powers(q),occupied=friend.stationed && friend.post===q
      halo.material.color.setHex(lit?0xffffdf:occupied?0xa9afcd:q===selected?0xffc056:0x84cccb)
      halo.scale.y=lit?1.75:occupied?.24:1
      halo.rotation.y=lit?Math.PI*.067:0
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
