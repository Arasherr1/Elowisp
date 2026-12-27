import * as T from 'three'
import type { Cliffs } from '../game/cliffs'
import { pos } from '../levels/types'
import type { Detail } from './quality'
import { thiefModel } from './wind'
import { spring } from './puzzles'
import { batch,oval } from './art'
import { box,beam,ring } from './perch'

export function shelter(x:number,z:number){
  const pieces:T.Mesh[]=[]
  for(let i=0;i<3;i++){
    const h=[1.12,1.86,1.37][i]
    const stone=new T.Mesh(new T.DodecahedronGeometry(1),new T.MeshBasicMaterial({color:[0x4b374d,0x714652,0x57364b][i]}))
    stone.scale.set(.45,h*.71,.35)
    stone.position.set(x-.85+i*.42,h*.34,z-.51)
    pieces.push(stone)
  }
  for(let i=0;i<3;i++)pieces.push(box(x-.42,1.12+.15*i,z-.16,.65-i*.11,.057,.08,0xffca77))
  return batch(pieces)
}

export function cliffsView(c:Cliffs,scene:T.Scene,detail:Detail){
  const still:T.Mesh[]=[],deck:T.Mesh[]=[]
  for(const [i,q] of c.posts.entries())if(i!==1)scene.add(shelter(q.x,q.z))
  for(let i=0;i<19;i++){
    const x=4.18+i*.324
    deck.push(box(x,-.064,0,.279,.13,1.83,[0x9d5743,0xb97045,0xd28f51][i%3]))
    for(const z of [-.78,.78])deck.push(box(x,.018,z,.07,.04,.095,0xffdb87))
  }
  for(const side of [-1,1]){
    for(const x of [3.91,10.28]){
      still.push(box(x,.41,side*.99,.16,1.48,.16,0x653141))
      still.push(box(x,1.06,side*.99,.22,.17,.22,0xffc16a))
    }
    const point=(i:number)=>pos(3.91+i*.531,side*.99,.94-.52*Math.sin(i/12*Math.PI))
    for(let i=0;i<12;i++){
      const p=point(i)
      deck.push(beam(p,point(i+1),.054,0xf2b773))
      if(i%2===0)deck.push(beam(p,{...p,y:0},.044,0xffd275))
    }
  }
  const bridge=batch(deck)
  for(let j=0;j<9;j++){
    const x=14.25+j*.73
    still.push(oval(x,-.37,0,.91,.34,.94,0x71353a))
    still.push(box(x,-.05,0,.74,.12,1.76,j%2?0x97523c:0x824038))
    still.push(beam(pos(x-.33,-.62,.03),pos(x+.23,.81,.03),.045,0xb76837))
  }
  still.push(box(18.42,.033,0,.13,.05,1.78,0xffed95))
  const flags=[pos(3.74,-1.9),pos(10.8,-1.8),pos(20.69,-1.84),pos(26.12,-1.4),
    pos(31.27,-1.53,2.1),pos(32.8,-1.62,2.1),pos(36.1,-1.61,2.1)].map(p=>{
    still.push(box(p.x,p.y+1.44,p.z,.093,3.17,.092,0x3a253f))
    still.push(oval(p.x,p.y+3.05,p.z,.125,.14,.125,0xffeb94))
    const blade=batch([oval(.47,0,0,.55,.17,.08,0xff8229),oval(.91,.04,0,.36,.114,.065,0xffc947),
      box(.57,0,.081,1.12,.041,.032,0xffefb6)])
    blade.position.copy(p)
    blade.position.y+=2.89
    scene.add(blade)
    return blade
  })
  const stripes=ring(c.cap,1.06)
  const {animal,tail}=thiefModel()
  const cap=spring(9,detail)
  cap.position.copy(c.cap)
  scene.add(batch(still),bridge,animal,cap,stripes)
  const startColor=new T.Color(0xc7859c),white=new T.Color(0xffffff)
  return (reduced:boolean)=>{
    const {time,complete}=c.run
    bridge.position.y=c.bridge?0:-.47
    bridge.scale.y=c.bridge?1:.41
    bridge.material.color.setScalar(c.bridge?1:.36)
    for(const [i,f] of flags.entries()){
      const wave=reduced?0:.092*Math.sin(5*time+i*.92)
      const gust=complete?1:c.gust
      f.rotation.z=(gust>0?-.09:gust<0?-3.06:-Math.PI/2)+wave
      f.material.color.setScalar(complete?3.6:c.soon?1.54:1)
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
