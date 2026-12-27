import * as T from 'three'
import { tuning as t } from '../game/tuning'
import type { Detail } from './quality'
import type { Summit } from '../game/summit'
import { vessel } from './obstacles/vessel'
import { moth } from './models/moth'
import { ramScene } from './ram'
import { oval } from './art'

export function summitView(level:Summit,detail:Detail=2) {
  const root=new T.Group()
  const ram=ramScene()
  const baby=moth(1.3),boss=moth()
  baby.root.scale.setScalar(.28)
  const blade=vessel(3,detail)
  const shadow=oval(0,t.arena+.035,0,1.1,.025,1.1,0x432446)
  shadow.material.transparent=true
  shadow.material.opacity=.68
  const warning=new T.Mesh(new T.RingGeometry(1.02,1.14,24),new T.MeshBasicMaterial({color:0xff7d54}))
  warning.rotation.x=-Math.PI/2
  const tip=new T.Mesh(new T.RingGeometry(.26,.38,8),new T.MeshBasicMaterial({color:0xffeb7a}))
  tip.rotation.x=-Math.PI/2
  root.add(ram.root,blade,tip,baby.root,boss.root,shadow,warning)

  // Four inward teeth indicate a dive. After impact, upward chevrons mark
  // the jump window without relying on red versus green.
  const indicator=new T.Group()
  const tooth=new T.ConeGeometry(.205,.44,4)
  const pigment=new T.MeshBasicMaterial({color:0xffedaa})
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    const m=new T.Mesh(tooth,pigment)
    m.rotation.order='YXZ'
    m.rotation.y=a
    m.rotation.x=-Math.PI/2
    m.position.set(1.25*Math.sin(a),.09,1.25*Math.cos(a))
    indicator.add(m)
  }
  const rise=new T.Mesh(new T.ConeGeometry(.23,.33,4),pigment)
  // A fixed inner band always traces the actual hit radius. The outer
  // clock may close in on it without changing the advertised danger area.
  const boundary=new T.Mesh(new T.RingGeometry(1.04,1.1,40),
    new T.MeshBasicMaterial({color:0x662743,side:T.DoubleSide}))
  boundary.rotation.x=-Math.PI/2
  const hinge=oval(level.ramp.x,.022,0,.35,.09,.96,0x77483a)
  root.add(indicator,rise,boundary,hinge)
  function update(time:number,reduced=false){
    const {ramp,boss:b}=level
    if(reduced)time=0
    ram.update(level.ram,time,reduced)
    const height=ramp.lift*t.arena
    blade.position.set(ramp.x+t.rampLength/2,height/2,0)
    blade.rotation.z=Math.atan2(height,t.rampLength)
    blade.scale.set(Math.hypot(t.rampLength,height)*.5,.45,.85)
    tip.position.set(ramp.tip,height+.087,0)
    tip.rotation.y=-blade.rotation.z
    baby.root.position.set(ramp.tip-1.2*(1-ramp.lift),height+.4+(1-ramp.lift)*(1.3+.3*Math.sin(3*time)),-.42)
    baby.update(time,ramp.lift===1)
    boss.root.position.set(b.x,b.y,b.z)
    const wingBeat=reduced ? 0 : Math.sin(5*time)
    if(b.phase==='warning')boss.root.position.y+=wingBeat*.076
    boss.root.rotation.x=b.phase==='stuck'?-.9:b.phase==='dive'?.55:0
    boss.root.rotation.z=b.phase==='ride'?wingBeat*.05:b.phase==='dive'?(b.round%2?-.26:.26):0
    indicator.visible=b.phase==='warning'
    indicator.position.set(b.target.x,t.arena+.09,b.target.z)
    indicator.scale.setScalar(1+b.remaining*.72)
    rise.visible=b.phase==='stuck'
    rise.position.set(b.x,b.y+1.56+wingBeat*.11,b.z)
    boss.update(time,b.phase==='stuck')
    warning.visible=shadow.visible=b.phase==='warning'||b.phase==='dive'
    boundary.visible=warning.visible
    if(warning.visible) {
      shadow.position.set(b.target.x,t.arena+.052,b.target.z)
      boundary.position.set(b.target.x,t.arena+.082,b.target.z)
      warning.position.copy(shadow.position)
      warning.position.y+=.04
      warning.scale.setScalar(1+b.remaining*.72)
      warning.material.color.setHex(b.phase==='dive'?0xff7955:0xffed85)
    }
  }
  return {root,update}
}
