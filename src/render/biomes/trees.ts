import { Grove, type Point, polar, tau } from './mesh'
import { blend,palettes } from './palette'

type Tree='willow'|'oak'|'birch'|'acacia'|'poplar'|'windswept'|'maple'|'cedar'|'pine'|'fir'|'elder'|'cypress'
export const forms: Tree[][]=[
  ['willow','oak','birch'],['windswept','acacia','poplar'],['cedar','maple','pine'],
  ['elder','willow','oak'],[],['fir','pine','birch'],['elder','cypress','maple']
]

// Bent, tapering polygonal limbs with fragmented strips of exposed bark.
export function wood(g:Grove,a:Point,b:Point,r:number,t:number,bark=g.p.bark){
  const [x,y,z]=a,[u,v,w]=b
  const theta=Math.atan2(u-x,v-y)
  const side=(p:Point,angle:number,size:number):Point=>[
    p[0]+Math.cos(angle)*size*Math.cos(theta),p[1]-Math.cos(angle)*size*Math.sin(theta),p[2]+Math.sin(angle)*size]
  for(let i=0;i<6;i++){
    const k=i*tau/6,h=(i+1)*tau/6
    const left=side(a,k,r), right=side(a,h,r)
    const high=side(b,k,t),end=side(b,h,t)
    g.face(bark[i===0?2:i===1?1:0],left,right,end,high)
    if(i<3&&r>.13){
      const start:Point=[(left[0]+right[0])*.5,(left[1]+right[1])*.5,(left[2]+right[2])*.5+.01]
      const length=.24+.3*(1+Math.sin(x*23+y*5+i))
      g.face(bark[i===0?1:0],start,left,[start[0]+(high[0]-left[0])*length,start[1]+(high[1]-left[1])*length,start[2]+(high[2]-left[2])*length])
    }
  }
}

// Sweep a tapered section along a quadratic fork. Neighbouring segments
// share rings, including the ridged face that catches the coloured rim light.
export function bough(g:Grove,base:Point,elbow:Point,tip:Point,width:number,bark:number[]){
  const steps=width>.24?5:3
  let last:Point[]=[]
  for(let i=0;i<=steps;i++){
    const t=i/steps,f=1-t
    const q=base.map((v,k)=>v*f*f+elbow[k]*2*t*f+tip[k]*t*t)
    const angle=Math.atan2(f*(elbow[0]-base[0])+t*(tip[0]-elbow[0]),
      f*(elbow[1]-base[1])+t*(tip[1]-elbow[1]))
    const r=width*(.12+.88*f)
    const ring=[0,.71,1.39,2.34,3.33,4.85].map((a,j):Point=>{
      const s=r*Math.cos(a)*(1+.11*Math.sin(j+q[1]*5))
      return [q[0]+s*Math.cos(angle),q[1]-s*Math.sin(angle),q[2]+r*Math.sin(a)]
    })
    if(i>0)for(let j=0;j<6;j++){
      const k=(j+1)%6
      const color=j===0 || (j===1 && i===3)?2:j===1 || (j===2 && i%2)?1:0
      g.face(bark[color],last[j],last[k],ring[k],ring[j])
    }
    last=ring
  }
}

export function crown(g:Grove,x:number,y:number,z:number,r:number,h:number,palette:number[],detail:boolean){
  if(z< -6)g.bed?.reflect(x,z+(y+.58)*.95,r,h,y<.7?145:208)
  const phase=Math.sin(x*2.4+z-y*4.9)
  g.canopy.add(x,y,z,r*1.17,h*.93,palette)
  if(detail && g.quality){
    const side=phase<0?-1:1
    g.canopy.add(x+side*.61*r,y-.19*h,z+.38*r,.74*r,(.61+.13*phase)*h,palette)
    if(g.quality===2)g.canopy.add(x-side*.28*r,y+h*.39,z+.24*r,.68*r,.69*h,palette)
  }
}

const willow=[0x124442,0x216459,0x398359,0x82b758,0xd1dc77]
const eld=[0x4a2439,0x823330,0xc35d30,0xe99e37,0xffdb74]
const spirit=[0x0b1927,0x0e353b,0x18544e,0x2c8d73,0x7cfbd3]

// One continuous, off-centre spine, with buttress roots and a different
// silhouette per species. Small branchlets split before they meet the foliage.
export function tree(g:Grove,x:number,y:number,z:number,height:number,kind:Tree) {
  const {p,rand,id}=g
  g.bed?.reflect(x,z+height*.23,height*.067,height*.42,132)
  const conifer=kind==='pine'||kind==='cedar'||kind==='fir'||kind==='cypress'
  const swept=kind==='windswept'||kind==='acacia'
  const thin=kind==='birch'||kind==='poplar'
  const elder=kind==='elder',drape=kind==='willow'
  const lean=(rand()-.47)*(conifer?.09:.27)+(swept?.25:0)
  const radius=height*(thin?.025:elder?.091:conifer?.037:.057)
  const bark=elder && id===7?[0x2b1930,0x542735,0x8b4631]:kind==='birch'?[p.bark[1],0xb2ac95,0xffebbf]:p.bark
  const phase=rand()*tau
  const pt=(t:number):Point=>[x+height*(lean*t+(conifer?.012:.066)*Math.sin(t*7+phase)*Math.sin(t*3.5)),
    y+t*height,z+.23*Math.sin(t*8+phase)]
  const color=kind==='maple'?[0x502543,0x8b334e,0xc84a3b,0xf47d43,0xfcc375]:
    elder&&id===7?eld:id===4?spirit:drape && g.p===palettes[0]?willow:p.trees
  for(let i=0;i<7;i++){
    const a=pt(.14*i),b=pt(.14*(i+1)),r=radius*(1.03-i*.13)
    wood(g,a,b,i===0?r*1.42:r,r-radius*.12,bark)
    if(g.quality && !conifer){
      const v=a[1]+height*.062
      g.face(i%3===2?bark[2]:bark[0],[a[0]-.33*r,a[1],a[2]+r],
        [a[0]+.02*r,v,a[2]+r],[b[0]-.12*r,b[1],b[2]+.79*r])
      if(i<3 || drape)crown(g,a[0]-.62*r,v,a[2]+.71*r,r*.69,r*.41,
        kind==='birch'?bark:color.map(c=>blend(c,bark[0],.43)),false)
    }
  }
  for(let i=0;i<5;i++){
    const a=tau*i/5+.42
    const knee=polar(x,y+radius*.71,z,a,radius*1.86)
    const tip=polar(x,y-.22,z,a+.31,radius*(3.1+rand()))
    wood(g,pt(.18),knee,radius*.79,radius*.42,bark)
    wood(g,knee,tip,radius*.49,.034,bark)
  }
  if(conifer){
    const levels=kind==='cedar'?5:7,spread=kind==='cypress'?.16:kind==='fir'?.38:.34
    for(let row=0;row<levels;row++){
      const t=.17+row*.79/levels,base=pt(t)
      const w=height*spread*(kind==='cypress'?Math.sin(t*Math.PI):1-t*.85)
      for(const side of [-1,1]){
        const [u,v,d]=base
        const tip:Point=[u+w*side*(.7+rand()*.31),v+w*(rand()*.23-.24),d+rand()*.41]
        wood(g,base,tip,radius*.52,.025,bark)
        for(let j=0;j<3;j++){
          const f=(j+1)*.26
          const x=u+(tip[0]-u)*f,h=v+(tip[1]-v)*f+(1-f)*height*.14
          g.canopy.add(x,h,tip[2]+j*.09,w*.52,height*(.16-f*.087),color)
          if(id===6 && j!==2)g.canopy.add(x,h+height*.038,tip[2]+.23,w*.55,height*.061,[color[2],color[3],color[3],color[4],color[4]])
        }
      }
    }
    return
  }
  const count=thin?5:elder?10:8
  for(let i=0;i<count;i++){
    const t=.28+.55*i/count,a=i*2.4+phase
    const base=pt(t),spread=(1-t*.59)*(thin?.145:swept?.51:elder?.47:.41)*height
    const end=polar(...base,a,spread)
    if(swept)end[0]+=height*.16
    end[1]+=height*(kind==='acacia'?.53-t*.36:.2+rand()*.148)
    const joint:Point=[base[0]*.43+end[0]*.57,base[1]+height*(drape?.23:.089),(base[2]+end[2])*.5]
    const elbow:Point=[0,1,2].map(i=>(base[i]+2*joint[i]+end[i])*.25) as Point
    bough(g,base,joint,end,radius*.53,bark)
    const r=height*(thin?.117:elder?.179:.193)*(.81+.43*rand())
    const h=r*(kind==='poplar'?1.71:swept?.47:drape?.79:.76)
    crown(g,...end,r,h,color,true)
    if(i%3!==1){
      const side=swept?1:Math.cos(a)
      const twig:Point=[end[0]+r*.87*side,end[1]+Math.sin(a)*.61*h,end[2]+.41*r]
      wood(g,elbow,twig,radius*.19,.018,bark)
      crown(g,...twig,r*.68,h*.73,color,false)
    }
    if(drape||elder){
      const tint=color.map(c=>blend(c,bark[0],.23))
      for(let j=0;j<(drape?4:2);j++){
        const [u,v,w]=polar(...end,(j+.3)*2.4,r*.66)
        const drop=r*((drape?.94:.61)+rand()*(drape?1.61:1.06))
        g.canopy.add(u,v-drop*.43,w,r*(drape?.58:.31),drop*.5,tint,true)
      }
    }
  }
}

// Backlit groves along the forest paths. Place the lowest forks above the
// lintels and keep a corridor of dark trunk behind each bright inscription.
export function woodland(g:Grove,x:number,z:number,height:number,lit:boolean){
  const {rand}=g
  const bark=[0x100f1e,0x211529,0x342338]
  const shade=lit?[0x0b1927,0x0e282f,0x12413f,0x23604e,0x42846a]:[0x0b1424,0x0e202b,0x133137,0x18423f,0x24584c]
  const curve=(rand()-.5)*1.7
  const pos=(t:number):Point=>[x+curve*t+.26*Math.sin(t*8.9+x),t*height-.74,z+.22*Math.sin(t*11)]
  const w=.38+rand()*.39
  for(let j=0;j<6;j++)wood(g,pos(j/6),pos((j+1)/6),w*(1.13-j*.15),w*(1-j*.15),bark)
  if(g.quality)for(let j=0;j<5;j++){
    const [u,v,d]=pos(.16+j*.083)
    g.canopy.add(u-w*.47,v,d+w*.68,w*(.52+.26*Math.sin(j)),w*.39,shade)
  }
  for(const side of [-1,1]){
    const knot:Point=[x+side*w,.63,z+.68]
    wood(g,pos(.34),knot,w*.81,w*.42,bark)
    wood(g,knot,[x+side*1.75,-.4,z+1.33],w*.41,.09,bark)
    for(let j=0;j<2;j++){
      const base=pos(.34+j*.28)
      const end:Point=[base[0]+side*(.61+rand()*1.26),Math.max(4.1,base[1]+1.7)+rand()*1.3,z+rand()*.87]
      const joint:Point=[.36*base[0]+.64*end[0],base[1]+.85,z+.44]
      bough(g,base,joint,end,w*.39,bark)
      const size=1.09+rand()*.94
      crown(g,...end,size,size*(.49+rand()*.39),shade,j===1)
      if(g.quality && j===0 && rand()<.56)g.canopy.add(end[0],end[1]-.94,end[2],.66,1.15,shade,true)
    }
  }
  crown(g,...pos(1),2.2,1.55,shade,true)
}
