import { bankSprays } from './biomes/bankSprays'
import { Live,cap } from './live'
import { random } from './art'
import { Shape,tau,type Point } from './obstacles/carving'
import { palettes } from './biomes/palette'
import type { Detail } from './quality'
import type { Level } from '../levels/types'

// Lower bank details and distant crowns live on different depth planes. Keep
// their seed independent of both the legacy shore and the current LOD.
export function borders(level:Level,detail:Detail,ultra=false){
  const v=new Live(detail,ultra),n=level.number,p=palettes[n-1],rand=random(29107+n)
  const ice=n===6||n===11,wind=n===2||n===9,cave=n===5||n===10,pond=n===1||n===8
  const tint=ice?0xd5efff:cave?0xc5a4ff:n===4?0x73ffda:0xffdf93
  const length=level.exit+6
  bankSprays(v,n,level.lands)
  v.dust(510+n,[length*.5-2,0,-5],[length,8,9],tint,
    ice?'snow':wind?'gust':n===3?'ember':cave?'spore':'drift',.85)
  const flora:Point[]=[]
  const accents=new Shape()
  for(const {x,y,z,w,d,stone} of level.lands){
    if(stone||w<2.35)continue
    for(let i=0;i<w/1.4;i++){
      const u=x+(rand()-.5)*(w-.61),f=z-d*.46
      flora.push([u,y,f])
      const front=z+.5*d
      if(ice){
        for(let j=0;j<4;j++){
          const a=u+j*.082
          accents.spar([a,y-.06,front+.14],[a,y-.15-rand()*.51,front+.14],.058,0,0x496692,tint,4)
        }
      }else if(cave){
        const h=.19+rand()*.54
        accents.spar([u,y,f],[u+.21,y+h,f],.105,.008,n===5?0x6158a5:0x35689f,tint,5)
      }else if(pond){
        const r=.19+rand()*.33,b=front+1.02+rand()*1.68
        for(let k=1;k<11;k++){
          const a=tau*k/12
          accents.blade([u,-.49,b],[u+Math.cos(a)*r,-.505,b+Math.sin(a)*r],
            .18*r,.028,k%3?0x2d7768:0x53936e,0x205668)
        }
        if(n===8)for(let j=0;j<5;j++)accents.spar([u+j*.08,-.55,b],[u+j*.12,.18+rand()*.59,b],.037,.011,0x1b4b46,0xb1a05b,3)
      }else{
        for(let j=0;j<3;j++){
          const a=u+.09*j
          accents.blade([a,y-.015,front-.02],[a+.08,y-.19-rand()*.55,front+.32],.08,.01,p.grass[0],p.grass[1])
        }
      }
    }
  }
  // Local landmarks grow out of the far bank. Avoid the sight line of lenses.
  for(const stone of level.stones){
    const x=stone+3.7,z=-8.4
    if(n===4){
      cap(accents,x,-.65,z,3.1,1.58,0x773980,0xeb91ed)
      cap(accents,x+1.06,-.58,z+.73,1.72,.81,0x66468f,0xbfefff)
    }
    if(n===7||n===3){
      for(let j=0;j<5;j++){
        const a=x+j*.27,h=n===7?3.3:1.26
        accents.spar([a,-.6,z],[x-1.25+j*.48,h,z-1.7],.31,.066,p.bark[0],p.bark[1],5)
        for(let k=0;k<5;k++){
          const u=x-1.25+j*.48
          accents.blade([u,h,z-1.7],[u+Math.sin(k)*.73,h+.22+rand(),z-1.7+Math.cos(k)],.22,.13,p.trees[2],p.trees[3])
        }
      }
    }
    if(n===10||n===5){
      const a=x-2.6
      for(let j=0;j<4;j++)accents.spar([a+j*.21,-.62,z],[a-1+j*.69,1.37+rand()*1.43,z],.39,.012,p.stone[1],p.flowers[0],5)
    }
  }
  if(n===4)v.stream([[level.exit-1,5,-10],[level.exit+.4,2.1,-9],[level.exit,-.45,-8],[level.exit+2,-.49,-7]],.68,'water',0x70e4d6,true)
  v.foliage(flora,n,p.grass,wind?1.34:ice?.54:.74)
  v.root.add(accents.mesh())
  return v
}

export function moonGarden(detail:Detail,ultra=false){
  const v=new Live(detail,ultra),rand=random(342),s=new Shape()
  const herbs:Point[]=[]
  bankSprays(v,0,[-3.05,3.2].map(x=>({x,y:.024,z:.53,w:2.78,d:4.27})))
  for(let i=0;i<43;i++){
    const x=(rand()-.5)*10,z=rand()*3.4
    if(Math.abs(x+z*.53-1.5)>.92)herbs.push([x,.025,z])
  }
  for(const [x,z,h] of [[-3.7,-3,5.2],[-2.8,-4,6.8],[3.93,-3,5.75],[4.64,-4,6.5]]){
    for(let j=0;j<8;j++){
      const a:Point=[x+.13*Math.sin(j),h+j*.47,z]
      s.spar(a,[x+.13*Math.sin(j+1),h+(j+1)*.47,z],.031,.043,0x132531,0x29514c,3)
      const dir=j%2?1:-1
      for(let k=0;k<3;k++){
        const tip:Point=[a[0]+dir*(.14+.123*k),a[1]-.58+k*.19,z+.12*k]
        s.blade(a,tip,.073+.012*k,.065,0x123138,0x2f7366)
      }
      if(j%3===0){
        const px=a[0]-dir*.145,py=a[1]-.19
        s.spar(a,[px,py,z],.021,.012,0x152d36,0x417465,3)
        s.shell(px,z,5,[[py-.19,.01,0],[py-.13,.058,0xa7f9de],[py-.06,.061,0x589aa5],[py,.02,0x234958]])
      }
      s.blade(a,[x+.4*(j%2?-1:1),a[1]-.46,z+.08],.103,.034,0x1b554c,0x247860)
    }
    s.spar([x,h,z],[x,h-.3,z],.11,.014,0x479482,0x85dcb7)
  }
  v.root.add(s.mesh())
  v.foliage(herbs,77,[0x153331,0x326556,0x65a463],.55)
  v.dust(314,[0,.06,-2],[12,6,7],0x93eacf,'spore',.17)
  return v
}
