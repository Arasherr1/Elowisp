import { random } from '../art'
import type { Detail } from '../quality'
import { Shape, polar, tau, type Point } from '../obstacles/carving'
import type { Land } from '../../levels/types'
import type { Position } from '../../game/player'

const stem=0x18504b,jade=0x408464,reed=0xa8c774

// A collector grows around an off-centre petiole. The longer front lobes
// roll over the rib, revealing the shaded wall of the cup. A climbing pad
// shares the venation but has an exact level disc and a downturned lip.
function collector(s:Shape,x:number,y:number,z:number,r:number,seed:number,flat=false,drips?:Point[]){
  const rng=random(seed*7919), phase=rng()*tau
  const form=seed%3
  const lobes=flat?8:form+5
  const n=lobes*4, tilt=.12+rng()*.21
  const yaw=(rng()-.5)*2.2
  const heart:Point=flat?[x,y,z]:[x,y-.08*r,z]
  const point=(j:number,t:number):Point=>{
    const a=phase+j*tau/n
    if(flat)return polar(x,y,z,a,r*t)
    const crest=Math.cos(j*tau/4)
    const notch=Math.pow(.5+.5*Math.cos(a-phase),9)
    const span=1-.24*notch+.145*Math.sin(a*3+phase)+.076*crest
    const roll=.107+.086*Math.sin(a*2+phase)-.064*crest
    const height=-.08+(.21+.03*form)*Math.sin(t*2.53)+(.042*crest-tilt*Math.sin(a+yaw))*t-roll*t**5
    return [x+r*t*Math.cos(a)*span,y+r*height,z+r*t*Math.sin(a)*span*(.69+.15*form)]
  }
  for(let i=0;i<n;i++){
    const l=Math.cos(phase+(i+.5)*tau/n+2.1)
    const bright=l>.24, folded=i%4===1||i%4===2
    const shade=flat?0x437c51:bright?0x317762:0x1b564c
    const main=flat?0x67a362:bright?0x509a69:0x327859
    const high=flat?0x89b95f:bright?0x81b773:0x518e5e
    const rib=flat?0xbcdb7d:bright?0xb4d58a:0x729e6a
    const a=point(i,.52),b=point(i+1,.52),c=point(i,.82),d=point(i+1,.82)
    const e=point(i,1),f=point(i+1,1)
    s.face(folded?shade:main,heart,a,b)
    s.face(folded?main:high,a,c,d,b)
    s.face(folded?shade:main,c,e,f,d)
    const lip=(q:Point,t:number):Point=>[q[0],q[1]-t,q[2]]
    s.face(flat?0xc0df82:bright?0x70a96c:0x40795b,e,f,lip(f,.055),lip(e,.055))
    s.face(0x123f41,lip(e,.055),lip(f,.055),lip(f,.15),lip(e,.15))
    if(!flat)s.face(0x123f41,lip(e,.15),lip(f,.15),[x,y-r*.25,z])
    if(i%4===0){
      const raised=(q:Point):Point=>[q[0],q[1]+.014,q[2]]
      const vein=(m:Point,p:Point,w:number):Point=>[m[0]+w*(p[0]-m[0]),m[1]+w*(p[1]-m[1])+.014,m[2]+w*(p[2]-m[2])]
      s.face(rib,raised(heart),raised(a),vein(a,b,.24))
      s.face(rib,raised(a),raised(c),vein(c,d,.1),vein(a,b,.24))
      s.face(rib,raised(c),raised(e),vein(c,d,.1))
      // Secondary veins fork out to the lobes and leave small catches
      // of water where the blade curls away from the main rib.
      if(!flat)for(const side of [-1,1]){
        const p=point(i+side,.52),tip=point(i+side,.82)
        const rim=point(i+side,1)
        s.face(high,vein(heart,a,.54),vein(heart,a,.65),vein(p,a,.17))
        s.face(rib,vein(a,c,.31),vein(a,c,.43),vein(tip,c,.28))
        s.face(high,vein(c,e,.21),vein(c,e,.32),vein(rim,e,.07))
        if(side>0 && i%8===0){
          const q=vein(a,b,.84)
          s.shell(q[0],q[2],5,[[q[1]-.054,.089,0],[q[1]+.04,.09,0x579e90],[q[1]+.087,0,0xcbe8cb]])
        }
      }
      if(!flat && (rng()<.31||e[2]-z>.61*r)){
        drips?.push(e)
        const [u,h,v]=e
        s.shell(u,v,5,[[h-.39,.002,0],[h-.32,.073,0xd0eadd],[h-.28,.078,0x84c4ce],[h-.14,.019,0x478491]])
      }
    }
  }
  if(!flat)s.shell(x,z,7,[[y-r*.38,.08,0],[y-r*.225,.34,stem],[y-.05*r,.14,jade]])
}

function petiole(s:Shape,a:Point,b:Point,lean:number,r:number){
  // Shared sections avoid bright, disconnected caps at the bends.
  const section=(j:number)=>{
    const t=j/5
    const p:Point=[a[0]+(b[0]-a[0])*t+Math.sin(t*Math.PI)*lean,a[1]+(b[1]-a[1])*t,
      a[2]+(b[2]-a[2])*t+.13*Math.sin(t*tau)]
    return Array.from({length:6},(_,i)=>polar(...p,i*tau/6,r*(1-.4*t)))
  }
  let prev=section(0)
  for(let j=1;j<=5;j++){
    const ring=section(j)
    for(let i=0;i<6;i++){
      const k=(i+1)%6
      s.face(i===2?jade:i===1?0x286254:stem,prev[i],prev[k],ring[k],ring[i])
    }
    prev=ring
  }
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

export function terrace(s:Shape,land:Land,detail:Detail,index:number,drips:Point[]=[]){
  const {x,y,z,w,d}=land
  const seed=9125+index*73
  const rng=random(seed)
  const front=z+d/2
  // Weathered timber bands bolted against the stone, and roots underneath.
  const light=0xb07649,wood=0x67403a
  s.spar([x-w/2,y-.16,front],[x+w/2,y-.16,front],.144,.144,wood,light)
  // Split grain running between dark joinery. Leave clear, unbroken
  // stretches of the rail so the play surface reads in profile.
  for(let i=0;i*1.2<w-1;i++){
    const x0=x-w/2+i*1.2+.13
    const line=y-.1-rng()*.12, end=x0+.37+rng()*.49
    s.face(i%2?0x513232:0xd69d5f,[x0,line,front+.15],[end,line-.02,front+.15],[x0+.32,line+.03,front+.15])
  }
  const braces=Math.ceil(w/1.49)
  for(let i=0;i<=braces;i++){
    const u=x+(i/braces-.5)*(w-.33)
    const foot=Math.max(-.54,y-1.58)
    s.spar([u,foot,front+.16],[u,y+.018,front+.11],.11,.15,wood,0x89604c)
    s.shell(u,front+.11,6,[[y-.27,.16,0],[y-.19,.16,0xd9ae6e],[y-.155,.135,wood],[y-.128,.17,0xba9662]])
    if(i<braces && !((index+i)%3)){
      const knot:Point=[u+.17,y-.02,front+.105]
      s.spar(knot,[u+.48,y-.25,front+.22],.12,.064,0x274435,0x6c8947)
      s.spar([u+.48,y-.25,front+.22],[u+.37,y-.96,front+.12],.066,.009,0x432f2d,0x966345)
      for(let j=0;j<6;j++)s.blade(knot,[u+.73-.09*j,y-.18+.065*j,front+.29],.102,.043,0x39624b,0x88a446)
    }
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
  // Detail controls the understorey alone. Keep the crown positions
  // independent of all weathering and ground-cover draws above.
  const crown=random(5636+index*77)
  for(let i=0;i<count;i++){
    const tx=x-w*.46+i*w*.42, tz=index===1?-9.7:z-d/2-2.85-crown()*1.5
    const h=y+(index===0?[5.27,3.06,4.02][i]:2.82+crown()*2.51)
    const dir=i===1?-1:1
    const knee:Point=[tx+dir*.32,h*.59,tz+.24]
    const top:Point=[tx-.61+crown()*1.07,h,tz]
    petiole(s,[tx-.41,-.65,tz],knee,-.22*dir,.2)
    petiole(s,knee,top,.38*dir,.136)
    collector(s,...top,index===0?[2.24,1.36,1.82][i]:1.49+crown()*.89,seed+i,false,drips)
    if(detail && i!==1){
      const low:Point=[tx-1.24*dir,h*.58+.66,tz-.22]
      petiole(s,knee,low,-.22*dir,.096)
      collector(s,...low,1.25,seed+87+i,false,drips)
      drape(s,...knee,1.87,seed+32+i)
    }
  }
}

export function platform(row:(Position & {r:number})[],index:number){
  const s=new Shape()
  for(const [i,q] of row.entries()){
    const {x,y,z}=q
    collector(s,x,y,z,q.r,42+13*i+index,true)
    const center:Point=[x,y-.057,z],root:Point=[x-.32,y-.88,z+.18]
    s.spar([x+.48,-.62,z-.18],root,.155,.1,stem,jade)
    s.spar(root,center,.1,.21,stem,reed)
    // Keep braces within the shadow of the rising staircase. The rim
    // itself still spans the entire support disk.
    const rising=i>0&&q.y>row[i-1].y
    for(let j=0;j<5;j++){
      const a=j*tau/5
      s.blade(root,polar(x,y-.09,z,a,rising?.58:.85),rising?.16:.26,.085,stem,jade)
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
