import type { Land } from '../../levels/types'
import { type Grove, type Point, polar, tau } from './mesh'
import { blend } from './palette'
import { plant } from './plants'
import { stone } from './rocks'

// Flecks of light on the upstream side, a broken reflection below the overhang.
// A tiny height offset separates neighbouring glints.
function wetEdge(g:Grove,x:number,z:number,r:number){
  const {p,rand}=g
  const offset=.002*Math.sin(x*5)
  g.bed?.obstruction(x,z,r*.81)
  for(let j=0;j<2+g.quality;j++){
    const side=j%2?1:-1
    const u=x+side*r*(.89+rand()*.57),v=z+(rand()-.5)*1.36*r
    const w=r*(.13+rand()*.52)
    const y=-.564+.002*j+offset
    g.face(j===1?p.water[4]:p.water[j%2?3:1],
      [u-w,y,v],[u,y,v-.037],[u+w,y,v+.04],[u,y,v+.04])
  }
}

// Curled, folded leaves in silhouette along the near bank.
function dock(g:Grove,x:number,z:number,r:number){
  const {p,rand}=g
  const tint=p.trees
  for(let i=0;i<7;i++){
    const a=i*tau/7+rand()*.61,s=r*(.67+rand()*.48)
    const base:Point=[x,-.55,z]
    const ridge=polar(x,-.55+s*.74,z,a,s*.52)
    const tip=polar(x,-.55+s*(.36+rand()*.42),z,a,s)
    const side=(j:number)=>polar(ridge[0],ridge[1]-.14*s,ridge[2],a+j*Math.PI*.5,s*.25)
    g.face(tint[1],base,side(-1),tip,ridge)
    g.face(tint[i%3?2:1],base,ridge,tip,side(1))
    const vein=polar(ridge[0],ridge[1]+.02,ridge[2],a-1.57,s*.05)
    g.face(tint[3],base,vein,tip,ridge)
  }
}

function shallows(g:Grove){
  const {id,p,rand,quality}=g
  // Leave an open lane between the pads and the routes. Even on the widest
  // island (z=3) the nearest reeds are below the line of sight to its edge.
  for(let x=-9;x<g.end+9;x+=1.9+rand()*1.57){
    if(Math.cos(x*.85+id)<-.63)continue
    const z=5.45+rand()*1.2+.56*Math.sin(x*.72)
    const r=.48+rand()*.47
    wetEdge(g,x,z,r)
    if(id===1||id===4){
      for(let i=0;i<3+quality;i++){
        const u=x+(rand()-.48)*2.3,v=z-.87+rand()*1.59
        plant(g,u,-.537+i*.013,v,.22+rand()*.32,i===1?'lotus':'lily')
      }
    }
    if(id===5||id===6){
      for(let i=0;i<2+quality;i++){
        const u=x+(rand()-.5)*1.38
        const h=.25+rand()*.77
        stone(g,u,-.572,z+rand()*.7,r*.53,h,id===6?'drift':'quartz',id===6?p.stone:p.trees)
      }
      plant(g,x,-.46,z+.34,.6,id===6?'berry':'coral')
      continue
    }
    if(id===3||id===7){
      stone(g,x,-.56,z+.19,r,r*.74,'boulder')
      stone(g,x+.56,-.55,z-.16,r*.61,r*.31,'shingle')
    }
    dock(g,x,z+.57,r*1.18)
    for(let i=0;i<3+2*quality;i++){
      const u=x+(rand()-.5)*1.42,v=z+rand()*.68
      const h=i%2?.51+rand()*.48:.31+rand()*.42
      plant(g,u,-.539,v,h,id===1?(i===1?'cattail':i%2?'iris':'sedge'):undefined)
    }
  }
}

// Small growths extend out of the cut bank, always below the playable lip.
function overhang(g:Grove,x:number,y:number,z:number){
  const {id,rand,p}=g
  if(id===4){
    // Bracket fungi tucked into the shaded side of the high islands.
    for(let i=0;i<3;i++){
      const u=x+i*.21,v=y-.21-i*.19,r=.17+rand()*.23
      const center:Point=[u,v,z-.04]
      for(let j=0;j<5;j++){
        const edge=(k:number)=>polar(u,v-.07,z,k*Math.PI/5,r)
        g.face(j<2?0xb25c9e:0x794383,center,edge(j),edge(j+1))
        g.face(0xffbedc,edge(j),[u,v-.16,z+.23],edge(j+1))
      }
    }
  }else if(id===5||id===6){
    // Short mineral facets in the cave, longer translucent-blue ice teeth
    // under the snow. Keep the waterline beneath the low cave banks clear.
    for(let i=0;i<4;i++){
      const u=x+i*.16,v=y-.06
      const tip:Point=[u+(id===5?.14:0),v-(.14+rand()*.3)*(y>0?1.9:1),z+.31]
      const ridge:Point=[u,v,z+.26]
      g.face(p.grass[2],[u-.14,v,z-.07],ridge,tip)
      g.face(p.grass[3],ridge,[u+.14,v,z-.07],tip)
    }
  }else if(id===7){
    // Follow the golden bark down to the cliff face in two tapering strands.
    for(const side of [-1,1]){
      const foot:Point=[x,y-.02,z-.12]
      const bend:Point=[x+.24*side,y-.34,z+.32]
      const tip:Point=[x+.65*side,y-.62-rand()*.6,z+.41]
      const rim:Point=[bend[0]+side*.19,bend[1]-.04,bend[2]-.02]
      g.face(p.bark[1],foot,rim,tip,bend)
      g.face(p.trees[3],foot,bend,[bend[0]+side*.05,bend[1],bend[2]+.02])
    }
  }
}

export function shore(g:Grove,lands:Land[]){
  const {p,rand,quality,id}=g
  const moss=[p.stone[0],p.grass[0],blend(p.grass[0],p.grass[1],.57),p.grass[1]]
  for(const {x,y,z,w,d,stone:target} of lands){
    if(target)continue
    const front=z+d*.5
    for(let u=x-w*.5+.45;u<x+w*.5-.35;u+=.37+rand()*.72){
      // Moss over individual projecting stones with a ragged trailing edge.
      const r=.16+rand()*.25
      if(y<.3){
        wetEdge(g,u,front+.1,r)
        const height=.16+rand()*.29
        stone(g,u,-.58,front+.037,r,height,'shingle',rand()<.64?moss:p.stone)
        g.face(p.water[3],[u,-.57+height,front+.05],[u+r*.58,-.57+height,front+.044],
          [u+r*.3,-.55+height,front+.14])
        if(quality)stone(g,u+.29,-.58,front+.24,r*.52,.14,'flint')
      }
      if(id>=4 && rand()<.29)overhang(g,u,y,front)
      if(id===5||id===6)continue
      if(Math.sin(u*1.92+z*2.3)<-.47)continue
      const tint=rand()>.46?p.grass[1]:p.grass[2]
      for(let i=0;i<2+quality;i++){
        const a=u+rand()*.39
        const leaf:Point=[a-.04,y-.18-rand()**2*.27,front+.14]
        g.face(p.grass[0],[a-.07,y-.06,front+.06],[a+.1,y-.05,front+.08],leaf)
        g.face(tint,[a-.08,y+.016,front-.14],[a+.13,y+.018,front-.11],
          [a+.1,y-.05,front+.11],[a-.05,y-.08-rand()*.15,front+.13])
      }
      if(rand()<.44){
        for(let i=0;i<2+quality;i++){
          const v=front-.1-rand()*.28
          plant(g,u+rand()*.4,y,v,.13+rand()*.24,i%2?'fern':id===4?'orchid':'aster')
        }
      }
    }
  }
  shallows(g)
}
