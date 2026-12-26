import { Grove, type Point, polar, tau } from './mesh'
import { blend } from './palette'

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
      const length=.24+g.rand()*.6
      g.face(bark[i===0?1:0],start,left,[start[0]+(high[0]-left[0])*length,start[1]+(high[1]-left[1])*length,start[2]+(high[2]-left[2])*length])
    }
  }
}

export function crown(g:Grove,x:number,y:number,z:number,r:number,h:number,palette:number[],detail:boolean){
  const {rand}=g
  const sides=detail?6+g.quality:5
  const tilt=.28*Math.sin(x*3+z)
  const ring=(size:number,lift:number)=>Array.from({length:sides},(_,i):Point=>{
    const a=i*tau/sides,w=r*size*(.77+rand()*.38)
    return [x+Math.cos(a)*w,y+(lift+.31*rand()+tilt*Math.cos(a))*h,z+Math.sin(a)*w*.79]
  })
  const lip=ring(1,-.31),hood=ring(.74,.16)
  for(let i=0;i<sides;i++){
    const next=(i+1)%sides
    g.face(palette[0],[x,y-.56*h,z],lip[i],lip[next])
    g.face(palette[i>sides*.28?1:2],lip[i],lip[next],hood[next],hood[i])
    g.face(palette[i>sides*.32&&i<sides*.67&&g.id!==6?2:3],hood[i],hood[next],[x+tilt*r,y+.69*h,z])
    if(detail && g.quality && i<sides*.58){
      const [u,v,d]=hood[i],size=.17*r
      g.face(palette[4],[u-size,v,d],[u+size,v+size,d],[u+size,v-size,d+.08])
      const [a,b,c]=lip[i]
      g.face(palette[1],[a-size,b+size,c],[a+size,b,c],[a,b-size,c+.06])
    }
  }
}

export function tree(g:Grove,x:number,y:number,z:number,height:number,kind:Tree) {
  const {p,rand,id}=g
  const conifer=kind==='pine'||kind==='cedar'||kind==='fir'||kind==='cypress'
  const swept=kind==='windswept'||kind==='acacia'
  const thin=kind==='birch'||kind==='poplar'
  const lean=(rand()-.47)*.26+(swept?.28:0)
  const radius=height*(thin?.023:kind==='elder'?.094:.052)
  const bark=kind==='birch'?[p.bark[1],0xb2ac95,0xffebbf]:p.bark
  const pt=(t:number):Point=>[x+height*(lean*t+.041*Math.sin(t*7)),y+t*height,z+.22*Math.sin(t*9)]
  const color=kind==='maple' ? [0x502543,0x8b334e,0xc84a3b,0xf47d43,0xfcc375]:p.trees
  for(let i=0;i<5;i++)wood(g,pt(i*.18),pt((i+1)*.18),radius*(1-i*.18),radius*(.83-i*.18),bark)
  for(let i=0;i<4;i++)wood(g,pt(.17),polar(x,y-.04,z,tau*i/4+.6,radius*3),radius*.77,.02,bark)
  if(conifer){
    const levels=kind==='cedar'?5:7, spread=kind==='cypress'?.1:kind==='fir'?.36:.32
    for(let row=0;row<levels;row++){
      const t=.17+row*.74/levels
      const [u,v,w]=pt(t)
      const width=height*spread*(kind==='cypress'?Math.sin(t*Math.PI):1-t)
      const peak=pt(t+.24)
      const shade=id===6?color[3]:color[1]
      for(let i=0;i<10;i++){
        const a=tau*i/10,b=a+tau/10
        const left=polar(u,v,w,a,width), right=polar(u,v,w,b,width)
        const tip=polar(u,v-height*.06*rand(),w,(a+b)/2,width*(1+rand()*.34))
        const hood=polar(u,v+.081*height,w,(a+b)/2,.77*width)
        g.face(color[0],[u,v-.1,w],left,tip,right)
        g.face(i<3?color[2]:color[1],left,tip,hood)
        g.face(shade,tip,right,hood)
        g.face(i<3?color[3]:shade,left,hood,peak)
        g.face(i<3?color[3]:color[1],hood,right,peak)
        for(let j=0;j<g.quality;j++){
          const k=a+j*.19
          g.face(i<3?color[2]:color[1],hood,polar(u,v,w,k-.2,width),
            polar(u,v-height*.05*rand(),w,k,width*(1.1+rand()*.28)))
        }
      }
    }
    return
  }
  const count=thin?5:kind==='oak'?10:8
  for(let i=0;i<count;i++){
    const t=.32+.51*i/count,a=i*2.4
    const base=pt(t),spread=(1-t*.64)*(thin?.14:swept?.5:.4)*height
    const end=polar(...base,a,spread)
    if(swept)end[0]+=height*.14
    end[1]+=height*(kind==='acacia'?.53-t*.36:.21+rand()*.15)
    const joint:Point=[(base[0]+end[0])*.5,base[1]+height*.083,(base[2]+end[2])*.5]
    wood(g,base,joint,radius*.53,radius*.36,bark)
    wood(g,joint,end,radius*.39,radius*.14,bark)
    const r=height*(thin?.121:.19)*(.72+.62*rand())
    const h=r*(kind==='poplar'?2.1:swept?.46:kind==='willow'?1.15:.86)
    crown(g,...end,r,h,color,true)
    if(g.quality && i%3!==1){
      const side=swept?1:Math.cos(a)
      crown(g,end[0]+r*.82*side,end[1]+Math.sin(a)*.47*h,end[2]+.34*r,r*.69,h*.71,color,false)
    }
    if(kind==='willow'||kind==='elder'){
      for(let j=0;j<8;j++){
        const [u,v,w]=polar(...end,j*tau/8,r*.68)
        const drop=(.6+rand()*1.65)*r
        const tint=blend(color[1],color[3],rand())
        g.face(tint,[u-.12,v,w],[u+.13,v,w],[u-.046,v-drop,w+.08])
        g.face(color[1],[u-.17,v-.12,w],[u,v,w+.01],[u-.2,v-drop*.76,w])
      }
    }
  }
}
