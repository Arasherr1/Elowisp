import { random } from '../art'
import type { Detail } from '../quality'
import { Shape, polar, tau, type Point } from '../obstacles/carving'
import type { Land } from '../../levels/types'
import type { Position } from '../../game/player'

const stem=0x18504b,jade=0x408464,reed=0xa8c774

// Scalloped ears fold towards the centre. Distant crowns have a deep lip
// and branch shadows. The stepping variety flattens all the way to its rim.
function umbrella(s:Shape,x:number,y:number,z:number,r:number,seed:number,flat=false){
  const rng=random(seed)
  const n=flat?14:11
  const heart:Point=[x,y,z]
  const angle=rng()*tau
  const edge=(i:number):Point=>{
    const a=angle+i*tau/n
    const h=flat?.018*Math.sin(i*7):r*(-.19+.06*Math.cos(2*a)-.062*Math.sin(a))
    return polar(x,y+h,z,a,r*(flat?1:.85+.09*Math.sin(a*3)))
  }
  for(let i=0;i<n;i++){
    const a=angle+(i+.5)*tau/n, u=edge(i),v=edge(i+1)
    const scale=flat?1:.923+rng()*.19
    const tip=polar(x,y+(flat?.014:r*(-.335+.13*Math.sin(a*4))),z,a,r*scale)
    const fold=polar(x,y+(flat?.034:r*.038),z,a,r*.65)
    const light=Math.cos(a+1.95)+rng()*.46
    const body=flat?0x569959:light>.45?0x368568:0x20594f
    const hi=flat?0x91bd63:light>.45?0x70b090:0x3b846a
    s.face(hi,heart,u,fold)
    s.face(body,heart,fold,v)
    s.face(body,u,tip,fold)
    s.face(flat?0x437d53:0x194f48,v,tip,fold)
    const spine=polar(x,fold[1]+.01,z,a+.03,r*.65)
    s.face(flat?0xcbe579:0x6ca36d,heart,fold,spine)
    s.face(flat?0xd5df8a:0x4a9666,spine,fold,tip)
    if(!flat && light>.45){
      const side=polar(x,fold[1]-.039,z,a-.056,r*.71)
      s.face(0x99c383,spine,side,polar(x,y-.034,z,a+.022,r*.4))
    }
    if(flat){
      const stripe=(q:Point,depth:number):Point=>[q[0],q[1]-depth,q[2]]
      for(const [l,b] of [[u,tip],[tip,v]]){
        s.face(0x16584a,l,b,stripe(b,.14),stripe(l,.14))
        s.face(0xceeb98,l,b,stripe(b,.052),stripe(l,.052))
      }
    }else if(i%3===1){
      const [tx,ty,tz]=tip
      s.blade(tip,[tx+.05,ty-.27,tz-.04],.067,.019,0x75aec0,0xbee6d2)
    }
  }
  s.ring(x,y+.009,z,r*.185,r*.124,flat?0xa4c068:0x4f9268,12)
}

function drape(s:Shape,x:number,y:number,z:number,h:number,seed:number){
  const rng=random(seed)
  let q:Point=[x,y,z]
  for(let i=0;i<6;i++){
    const tip:Point=[x+Math.sin(seed+i*.91)*.16,y-(i+1)*h/6,z+.08*i]
    const dx=i%2?.18:-.18
    s.face(stem,q,[q[0]+.047,q[1],q[2]],tip)
    s.blade(q,[q[0]+dx,q[1]-.12-rng()*.16,q[2]+.13],.09,.044,jade,i<4?0x83ad61:0x468565)
    q=tip
  }
}

export function terrace(s:Shape,land:Land,detail:Detail,index:number){
  const {x,y,z,w,d}=land
  const seed=9125+index*73
  const rng=random(seed)
  const front=z+d/2
  // Weathered timber bands bolted against the stone, and roots underneath.
  const light=0xb07649,wood=0x67403a
  s.spar([x-w/2,y-.16,front],[x+w/2,y-.16,front],.144,.144,wood,light)
  const braces=Math.ceil(w/1.49)
  for(let i=0;i<=braces;i++){
    const u=x+(i/braces-.5)*(w-.33)
    const foot=Math.max(-.54,y-1.58)
    s.spar([u,foot,front+.16],[u,y+.018,front+.11],.11,.15,wood,0x89604c)
    s.shell(u,front+.11,6,[[y-.27,.16,0],[y-.19,.16,0xd9ae6e],[y-.155,.135,wood],[y-.128,.17,0xba9662]])
    if(y>0 && i<braces){
      s.spar([u,foot,front+.16],[u+.74,y-.22,front+.08],.08,.125,wood,light)
      drape(s,u+.26,y-.12,front+.21,.44+y*.27+rng()*.47,seed+i)
    }
    for(let j=0;j<3+detail*2;j++){
      const a=rng()*2.1
      s.blade([u,y-.08,front+.12],polar(u,y-.05+rng()*.29,front+.14,a,.29),.081,.025,jade,0x80aa6c)
    }
  }
  if(index===2)return
  // A second tier of rain collectors curves above the far side of each bed.
  // Keep the northern nursery and the space around the Rainflower clear.
  const count=index===4?1:3
  for(let i=0;i<count;i++){
    const tx=x-w*.46+i*w*.42, tz=index===1?-9.7:z-d/2-2.85-rng()*1.5
    const h=y+2.82+rng()*2.51
    const knee:Point=[tx+.18,h*.59,tz+.24]
    const top:Point=[tx-.68+rng()*1.38,h,tz]
    s.spar([tx-.41,-.65,tz],knee,.18,.13,stem,jade)
    s.spar(knee,top,.136,.082,stem,jade)
    umbrella(s,...top,1.51+rng()*1.24,seed+i)
    if(detail){
      const low:Point=[tx-1.09,h*.58+.35,tz-.22]
      s.spar(knee,low,.082,.049,stem,jade)
      umbrella(s,...low,1.25,seed+87+i)
      drape(s,tx+.14,h*.59,tz+.23,1.87,seed+32+i)
    }
  }
}

export function platform(row:(Position & {r:number})[],index:number){
  const s=new Shape()
  for(const [i,q] of row.entries()){
    const {x,y,z}=q
    umbrella(s,x,y,z,q.r,42+13*i+index,true)
    const center:Point=[x,y-.057,z],root:Point=[x-.32,y-.88,z+.18]
    s.spar([x+.48,-.62,z-.18],root,.155,.1,stem,jade)
    s.spar(root,center,.1,.21,stem,reed)
    for(let j=0;j<5;j++){
      const a=j*tau/5
      s.blade(root,polar(x,y-.09,z,a,.85),.26,.085,stem,jade)
    }
  }
  return s.mesh()
}

// The drooping outer lip and upward inner fold share a hinge at the calyx.
// Separate rings allow petals to open in waves without re-tessellation.
export function corolla(layer:number,detail:Detail){
  const s=new Shape()
  const count=[11,9,7][layer]
  const color=[0xbd5067,0xe77672,0xfca267][layer]
  const lit=[0xfc9183,0xffbc8c,0xffdb98][layer]
  const shadow=[0x863858,0xbd4e66,0xd96e58][layer]
  const n=4+detail
  for(let i=0;i<count;i++){
    const a=(i+.21*layer)*tau/count
    const length=2.35-layer*.49+.16*Math.sin(3.16*i+.8)
    const p=(u:number,side:number)=>{
      const radius=length*(.087+u-.065*Math.abs(side)*u)
      const h=Math.sin(u*4.19+.24)*(.27-.05*layer)+u*(.42+layer*.23)+.079*Math.cos(a*5)+side*side*.14
      return polar(0,h,0,a+(side*(.045+.39*Math.sin(2.91*u))+.054*u),radius)
    }
    for(let j=0;j<n;j++){
      const t=j/n,v=(j+1)/n
      for(const side of [-1,1]){
        s.face(j<1?shadow:side>0?lit:color,p(t,0),p(v,0),p(v,side),p(t,side))
        s.face(j<n-1?shadow:lit,p(t,side),p(v,side),p(v,side*.91),p(t,side*.91))
      }
      s.face(0xffce8b,p(t,.015),p(v,.018),p(v,.082),p(t,.076))
    }
  }
  return s.mesh()
}

export function bud(s:Shape,x:number,y:number,z:number,scale:number){
  for(let i=0;i<5;i++){
    const a=i*tau/5
    s.blade([x,y,z],polar(x,y+scale*.51,z,a,scale*.75),scale*.33,.11*scale,0xd35977,0xf49989)
  }
  s.shell(x,z,5,[[y,scale*.15,0],[y+.48*scale,scale*.21,0xffbf66],[y+.67*scale,0,0xffe2aa]])
}
