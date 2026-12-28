import type { Land } from '../levels/types'
import { random } from './art'
import { Shape, polar, tau, type Point } from './obstacles/carving'
import type { Detail } from './quality'

// Tufts live in seams along the banks. Each frond is folded about a bright
// midrib. Leave the approach to the companion, all pearls and exits clear.
export function tideGarden(g:Shape,lands:Land[],detail:Detail,lunar:boolean){
  const rand=random(lunar?1214:1215)
  const shadow=lunar?0x222548:0x16344c, mid=lunar?0x676599:0x407896
  const edge=lunar?0xaaa9d6:0x8bc3cf, light=lunar?0xdee2f1:0xf8ebd4
  for(const {x,y,z,w,d,stone} of lands){
    if(stone)continue
    for(const sign of [-1,1]){
      const x0=x+sign*(w*.5-.56)
      const z0=z+d*(sign<0?.42:-.42)
      for(let j=0;j<2+detail;j++){
        const p=x0-sign*j*.28,q=z0+rand()*.23-.12
        const h=(.22+rand()*.2)*(j===0?1:.61)
        const root:Point=[p,y-.045,q]
        for(let i=0;i<7;i++){
          const a=i*2.4+j*1.45, r=.11+rand()*.27
          const tip=polar(p,y+h*(1.57-r*3),q,a,r)
          g.blade(root,tip,.044+r*.076,.042,i%2?shadow:mid,i%3?mid:edge)
        }
        if(j>1 || lunar && sign>0)continue
        // Tiny bellflowers. The much larger collectible has a gold disk.
        const stem:Point=[p+sign*.13,y+h+.078,q]
        g.spar(root,stem,.019,.014,shadow,edge,3)
        for(let i=0;i<5;i++){
          const a=i*tau/5
          g.blade(stem,polar(stem[0],stem[1]+.079,q,a,.11),.058,.044,edge,light)
        }
      }
      // Paired curving silver roots just below the lip, trailing into water.
      if(lunar || !detail)continue
      for(let i=0;i<2;i++){
        let start:Point=[x0,y+.018,z0]
        for(let part=1;part<=8;part++){
          const t=part/8
          const pt:Point=[x0-t*(1+i*.67)*sign+.18*Math.sin(t*6),y-.67*t*t+.021,
            z0-sign*(.74*Math.sin(t*2.9)+.53*t+i*.1)]
          g.spar(start,pt,.056-.04*t,.05-.043*t,shadow,i?mid:edge,3)
          start=pt
        }
      }
    }
  }
}
