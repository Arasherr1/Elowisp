import { Shape,type Point } from './carving'
import { random } from '../art'
import type { Land } from '../../levels/types'

// Branching seams and long glints are clipped to the actual slippery strip.
export function iceSheet(s:Shape,{x,y,z,w,d}:Land){
  const rand=random(493+Math.floor(317*x))
  const p=(u:number,v:number,h=0):Point=>[x+w*(Math.min(1,Math.max(0,u))-.5),y+.035+h,z+d*(Math.min(1,Math.max(0,v))-.5)]
  s.face(0x639fc4,p(0,0),p(1,0),p(1,1),p(0,1))
  for(let j=0;j<5;j++){
    const a=j*.2,b=a+.2
    s.face(j%2?0x78bfda:0x88cbe2,p(0,a,.004),p(1,a,.004),p(1,b,.004),p(0,b,.004))
    const u=rand()*.64,v=a+.06
    s.face(0xacdeec,p(u,v,.01),p(u+.31,v-.03,.01),p(u+.13,v+.012,.01))
  }
  for(const side of [0,1]){
    const sign=side?-1:1
    for(let i=0;i<9;i++){
      const a=i/9,b=(i+1)/9
      const tip=p(a+.046,side+sign*(.03+.128*rand()),.014)
      s.face(i%2?0xd3f6ff:0xacd8ef,p(a,side,.009),p(b,side,.009),tip)
      s.face(0xf5ffff,p(a,side,.018),p(b,side,.018),p(a+.03,side+sign*.042,.016))
    }
    let u=.25+.43*rand()
    for(let i=0;i<4;i++){
      const x1=u+rand()*.27-.12,v=side+sign*.071*i
      s.face(0x4277af,p(u,v,.02),p(x1,v+sign*.074,.02),p(u+.018,v,.02))
      s.face(0xc4f4ff,p(u,v,.02),p(x1,v+sign*.074,.02),p(u-.014,v,.02))
      u=x1
    }
  }
  for(let i=0;i<Math.ceil(w*d);i++){
    const u=rand(),v=rand()
    s.face(i%2?0xb6e2ed:0x689dbf,p(u,v,.017),p(u+.134,v-.013,.017),p(u+.012,v+.009,.017))
  }
}
