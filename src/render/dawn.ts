import { wake } from './biomes/water'
import * as T from 'three'
import type { Dawn } from '../game/dawn'
import { pos } from '../levels/types'
import type { Detail } from './quality'
import { batch,oval,random } from './art'
import { starlight } from './magic'
import { leaf } from './models/leaf'
import { shelter } from './cliffs'
import { beam,box,ring } from './perch'
import { iceWall,receiver } from './puzzles'
import { optics } from './optics'

function youngTree(detail:Detail){
  const wood:T.Mesh[]=[],leaves:T.Mesh[]=[],blooms:T.Mesh[]=[]
  const rand=random(5871)
  const trunk=[pos(0),pos(-.21,.1,1.18),pos(.13,-.1,2.14),pos(.31,0,3.27)]
  for(let i=0;i<3;i++)wood.push(beam(trunk[i],trunk[i+1],.35-i*.084,0x6c3747))
  for(let i=0;i<8;i++){
    const a=i*2.37
    wood.push(beam(trunk[0],pos(Math.cos(a)*1.26,Math.sin(a)*.84,.065),.144,0x934f46))
    const base=trunk[1+i%2]
    const length=i%2?1.19:1.52
    const elbow=pos(Math.cos(a)*length*.74,Math.sin(a)*.76,base.y+.38)
    const tip=pos(Math.cos(a)*length,Math.sin(a),elbow.y+.45+rand()*.42)
    wood.push(beam(base,elbow,.161,0x733740),beam(elbow,tip,.092,0xa95842))
    for(let j=0;j<3+detail;j++){
      const x=tip.x+rand()-.5,y=tip.y+.72*rand(),z=tip.z+rand()-.5
      const foliage=oval(x,y,z,.52,.24,.38,[0xa6494c,0xe07845,0xfaa450,0xffcd53,0xffde7e][j])
      foliage.rotation.z=rand()*.89-.45
      leaves.push(foliage)
      for(let k=0;k<3;k++){
        const petal=oval(x+rand()*.58-.29,y+rand()*.34,z+.33,.104,.093,.078,k?0xfff7cd:0xffa2a1)
        blooms.push(petal)
      }
    }
  }
  const stem=batch(wood),crown=batch(leaves),petals=batch(blooms)
  const root=new T.Group()
  root.add(stem,crown,petals)
  return {root,crown,petals}
}

export function dawnView(d:Dawn,scene:T.Scene,actor:T.Group,detail:Detail){
  const light=optics(d,scene)
  const skiff=leaf(1.05,23,false,true)
  const bow=wake(1.18)
  scene.add(bow)
  skiff.scale.set(1.17,.72,1.26)
  const frost=iceWall(1.63),wall=iceWall(3.43)
  frost.position.set(4.44,-.05,0)
  wall.position.set(17.94,0,0)
  const star=receiver()
  star.position.copy(d.receiver)
  const plates=Array.from({length:13},(_,i)=>{
    const x=18.12+i*.5
    const plate=batch([box(x,-.089,0,.51,.16,2.32,i%2?0x99c4e7:0x80bde4),
      box(x,.008,-.74,.37,.02,.053,0xeaffff),box(x-.09,.01,.73,.24,.02,.067,0xeaffff)])
    scene.add(plate)
    return plate
  })
  const path:T.Mesh[]=[],lines:T.Mesh[]=[]
  for(let i=0;i<16;i++){
    const step=box(35.17+i*.15,i*.07-.062,0,.167,.17,3.57,i%2?0xbf858a:0xdfa382)
    path.push(step)
    for(const z of [-1.68,1.68])path.push(oval(step.position.x,step.position.y+.1,z,.134,.105,.113,0xffe096))
  }
  const stairs=batch(path)
  const sign=ring(d.root,.91)
  const root1=ring(d.posts[3],.94)
  for(const [i,start] of [d.posts[3],d.root].entries()){
    const dx=(35-start.x)/12
    for(const dir of [-1,1]){
      for(let j=0;j<12;j++){
        const q=(k:number)=>pos(start.x+dx*k,start.z*(1-k/12)+dir*(.18+.34*Math.sin(k*.82+i)),.063)
        const a=q(j),b=q(j+1)
        const r=.073+j*.009
        lines.push(beam(a,b,r,dir>0?0xa0543d:0x783b45))
        lines.push(beam({...a,y:.09+r*.47},{...b,y:.09+r*.47},.028,0xffc866))
        if(j%4===2){
          const tip=pos(a.x-.31,a.z+dir*.39,.06)
          lines.push(beam(a,tip,.093,0x713450))
          const bud=oval(tip.x,.16,tip.z,.111,.17,.081,0xfeb481)
          bud.rotation.z=dir*.81
          lines.push(bud)
        }
      }
    }
  }
  const roots=batch(lines)
  const tree=youngTree(detail)
  tree.root.position.copy(d.sapling)
  const second=starlight()
  second.renderOrder=8
  const raised=shelter(d.posts[1].x,d.posts[1].z)
  scene.add(skiff,frost,wall,star,sign,root1,raised,roots,stairs,tree.root,second)
  let endingTime:number|undefined
  return (reduced:boolean)=>{
    const {time,complete,player:p}=d.run
    if(complete)endingTime??=time
    const age=endingTime===undefined?0:time-endingTime
    const awake=d.twin || complete
    light()
    frost.visible=d.heat<1 && !d.crossed
    frost.scale.y=.62*(1-d.heat)
    skiff.position.copy(d.boat)
    bow.position.set(skiff.position.x,-.551,skiff.position.z)
    bow.visible=d.heat>0 || d.crossed
    skiff.rotation.z=reduced?0:.027*Math.sin(time*3)
    wall.visible=!d.over && d.melt<1
    wall.scale.y=1-d.melt
    star.material.color.setScalar(d.focused?2.1:.84)
    for(const [i,plate] of plates.entries()){
      plate.visible=(d.over || d.ice>0) && 17.9+i*.5<=d.iceEdge
      plate.material.color.setScalar(!d.over && d.ice<1.6?.75:1)
    }
    sign.material.color.setHex(d.roots>0?0xfff8db:0xffb54a)
    sign.scale.setScalar(1-.43*d.roots)
    root1.material.color.setHex(d.friend.powers(d.posts[3]) || awake?0xffed9a:0x6a3943)
    roots.material.color.setScalar(1+1.75*d.roots)
    stairs.visible=second.visible=awake
    if(awake){
      const step=reduced?0:Math.abs(Math.sin(time*8.3))*.079
      const x=p.x-1.12,y=p.y+.34+step
      actor.children[0].position.set(x-p.x,y-p.y,.12).divideScalar(actor.scale.x)
      second.position.set(x,y+.96,p.z+.12)
      second.scale.setScalar(.86)
    }
    const growth=reduced?Number(complete):T.MathUtils.smootherstep(age,0,2.35)
    tree.root.scale.setScalar(.61+.39*growth)
    tree.crown.visible=tree.petals.visible=complete
    tree.crown.scale.setScalar(.15+.85*growth)
    tree.petals.scale.setScalar(reduced?1:T.MathUtils.smootherstep(age,.83,2.62))
    tree.petals.material.color.setScalar(reduced?1:1+.36*Math.sin(age*2.6))
  }
}
