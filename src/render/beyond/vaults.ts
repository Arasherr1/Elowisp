import * as T from 'three'
import { random } from '../art'
import type { Memory } from '../../game/memory'
import { Shape,polar,tau,type Point } from '../obstacles/carving'
import type { Detail } from '../quality'
import { Fronds } from './fronds'

const shadow=0x202746,ink=0x304066,tide=0x4a5a83,glaze=0x878caf,foam=0x7ab7c2,amber=0xe7bd7e

function pier(s:Shape,x:number,z:number,h:number,w:number,ornate:boolean){
  s.shell(x,z,10,[[-.73,w*1.36,0],[-.25,w*1.25,shadow],[-.18,w*1.42,tide],
    [.03,w*1.21,ink],[.11,w,glaze],[h-.36,w*.71,ink],[h-.27,w*.8,tide],
    [h-.18,w*1.13,shadow],[h-.12,w*1.23,glaze],[h,w*1.24,tide],[h,0,ink]])
  for(let j=0;j<5;j++){
    const a=(j+.5)*tau/10
    s.spar(polar(x,.11,z,a,.93*w),polar(x,h-.32,z,a,.67*w),
      .061,.044,shadow,j===2?glaze:tide,3)
    if(ornate){
      const tip=polar(x,h-.91,z,a,.86*w)
      s.blade(polar(x,h-.17,z,a,.91*w),tip,.13,.05,tide,foam)
      if(j===2)s.shell(tip[0],tip[2],5,[[tip[1]-.07,0,0],[tip[1],.08,amber],[tip[1]+.09,0,glaze]])
    }
  }
  s.arc(x,-.554,z,w*1.83,.029,-.32,2.68,foam,12)
  s.arc(x,-.552,z,w*2.17,.032,.22,3.64,tide,11)
}

function arch(s:Shape,x:number,y:number,z:number,r:number,start:number,end:number,detail:Detail){
  for(let i=start;i<end;i++){
    const edge=(i:number,d:number,v:number):Point=>{
      const a=i*Math.PI/24
      return [x+Math.cos(a)*(r+d),y+Math.sin(a)*(r*1.06+d),z+v]
    }
    const a=i,b=i+.974,outer=.25+.058*Math.sin(i*2)
    const cracked=i%5===0
    s.face(i%3?ink:tide,edge(a,-.23,.43),edge(b,-.23,.43),edge(b,outer,.43),edge(a,outer,.43))
    s.face(shadow,edge(a,-.23,.43),edge(b,-.23,.43),edge(b,-.23,-.42),edge(a,-.23,-.42))
    s.face(glaze,edge(a,outer,.43),edge(b,outer,.43),edge(b,outer,-.42),edge(a,outer,-.42))
    for(const j of [a,b])s.face(ink,edge(j,outer,.43),edge(j,-.23,.43),edge(j,-.23,-.42),edge(j,outer,-.42))
    if(cracked)continue
    s.face(foam,edge(a,-.17,.45),edge(b,-.17,.45),edge(b,-.128,.45),edge(a,-.128,.45))
    if(i%3===0 || detail===2)s.face(i%3?tide:amber,edge(a+.5,-.06,.46),edge(a+.83,.043,.46),
      edge(a+.5,.16,.46),edge(a+.17,.043,.46))
  }
}

export function vaults(stage:Memory,scene:T.Scene,detail:Detail,ultra:boolean){
  // Reassemble a missing arch over each remembered fragment. The split
  // cathedral around the final astrolabe stays open to the rising sun.
  const roofs:{cap:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>,id:number}[]=[]
  const fronds=new Fronds(),rng=random(74388)
  const stone=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const arcade=[
    [1.31,3.42,-9.67,3.33,8,20],[14.34,2.72,-11.85,3.64,6,15],
    [25,2.87,-8.92,2.46,6,19],[32.57,3.53,-10.14,2.88,8,18],
    [41,2.59,-9.38,2.41,6,16],[50.13,3.19,-10.6,3.43,9,15],
    [60.55,3.68,-11.23,4.09,5,20],[69.8,2.49,-9.73,3.21,12,16]
  ]
  for(const [i,[x,y,z,r,left,right]] of arcade.entries()){
    const block=new Shape()
    arch(block,x,y,z,r,0,left,detail)
    arch(block,x,y,z,r,right,24,detail)
    for(const side of [-1,1]){
      const u=x+side*r
      pier(block,u,z,y,.47,true)
      for(let j=0;j<2+detail;j++){
        const v=u+side*(.94+j*.83)
        pier(block,v,z-j*.82-1.31,.93+rng()*1.33,.27,false)
      }
      for(let k=1;k<(ultra?8:4+detail);k++){
        const u0=u-side*.31*k
        const h=.65-.126*k
        block.shell(u0,z+.29,6,[[-.63,.29,0],[h,.41,ink],[h+.07,0,tide]])
      }
    }
    fronds.patch(scene,'Tidal fans '+i,plant=>{
      for(const side of [-1,1]){
        for(let j=0;j<(ultra?13:5+detail*2);j++){
          const h=.71+rng()*1.31
          plant(j%4?'fan':'iris',[x+side*r+1.82*(rng()-.5),-.51,z+1.25+rng()*.91],h*.73,h,rng()-.5,rng(),.82)
        }
        for(let j=0;j<3+detail;j++){
          const u=x+side*(r+.18),v=z+.46
          plant('fan',[u,y-.16,v],.44,.65+rng()*1.23,2.62+rng(),rng()*.24,.93)
        }
      }
    })
    if(i>=2 && i<=4 || i===6){
      const lost=new Shape()
      arch(lost,x,y,z,r,left,right,detail)
      const cap=lost.mesh()
      cap.userData.surface='shell'
      cap.name='Recalled arch '+i
      roofs.push({cap,id:i-2})
      scene.add(cap)
    }
    const bay=new T.Mesh(block.geometry(),stone)
    bay.name='Drowned vault '+i
    bay.userData.surface='carved'
    scene.add(bay)
  }
  return (reduced:boolean)=>{
    const dawn=stage.sunrise
    const warmth=(stage.run.stone*.026)+.79*dawn
    fronds.tick(stage.run.time,reduced,warmth)
    stone.color.setRGB(.79+warmth*1.38,.88+warmth*.64,1-warmth*.12)
    for(const {cap,id} of roofs){
      const progress=id===4?T.MathUtils.smoothstep(dawn,.14,.72):Number(stage.bridges[id+2])
      cap.visible=progress>0
      cap.position.y=reduced?0:-2.3*(1-progress)
      cap.material.color.setRGB(1.8+.77*warmth,1.74,.98+progress*.28)
    }
  }
}
