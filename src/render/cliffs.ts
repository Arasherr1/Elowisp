import * as T from 'three'
import type { Cliffs } from '../game/cliffs'
import { pos } from '../levels/types'
import type { Detail } from './quality'
import { thiefModel } from './wind'
import { spring } from './puzzles'
import { batch,oval } from './art'
import { box,ring } from './perch'
import { windbreak,timbers,streamer } from './obstacles/timber'

export function cliffsView(c:Cliffs,scene:T.Scene,detail:Detail){
  const still:T.Mesh[]=[]
  const {taut,slack,structure}=timbers(detail)
  scene.add(taut,slack,structure)
  for(const [i,q] of c.posts.entries())if(i!==1)scene.add(windbreak(q.x,q.z))
  const flags=[pos(3.74,-1.9),pos(10.8,-1.8),pos(20.69,-1.84),pos(26.12,-1.4),
    pos(31.27,-1.53,2.1),pos(32.8,-1.62,2.1),pos(36.1,-1.61,2.1)].map(p=>{
    still.push(box(p.x,p.y+1.44,p.z,.093,3.17,.092,0x3a253f))
    still.push(oval(p.x,p.y+3.05,p.z,.125,.14,.125,0xffeb94))
    const blade=streamer()
    blade.position.copy(p)
    blade.position.y+=2.89
    scene.add(blade)
    return blade
  })
  const stripes=ring(c.cap,1.06,'gust')
  const {animal,tail}=thiefModel()
  const cap=spring(9,detail)
  cap.position.copy(c.cap)
  scene.add(batch(still),animal,cap,stripes)
  const startColor=new T.Color(0xc7859c),white=new T.Color(0xffffff)
  return (reduced:boolean)=>{
    const {time,complete}=c.run
    taut.visible=c.bridge
    slack.visible=!c.bridge
    for(const [i,f] of flags.entries()){
      const wave=reduced?0:.092*Math.sin(5*time+i*.92)
      const gust=complete?1:c.gust
      f.rotation.z=(gust>0?-.09:gust<0?-3.06:-Math.PI/2)+wave
      f.scale.x=c.soon?.8:gust?1:.61
      f.material.color.setScalar(complete?1.65:c.soon?1.54:1)
    }
    animal.position.copy(c.thief)
    animal.position.y=reduced?0:Math.sin(time*(c.chase?16:3))*.07+.08
    animal.rotation.y=c.escaped?.49:-.74
    tail.rotation.z=reduced?0:Math.sin(time*5)*.21
    cap.position.y=c.awake?-.4:-.49
    cap.material.color.copy(startColor).lerp(white,c.awake?1:0)
    stripes.material.color.setHex(c.awake && c.gust?0xfffca6:0x87594f)
    stripes.scale.setScalar(c.awake && c.gust?1.12:1)
  }
}
