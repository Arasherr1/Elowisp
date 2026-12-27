import { random } from '../../art'
import { blend } from '../palette'
import { cloudBank } from './alpine'
import { arch, cascade, Scenery, type XY } from './scenery'

function pillar(g:Scenery,x:number,z:number,h:number,w:number,seed:number) {
  const rng=random(seed)
  const {stone,foliage}=g.p
  const lean=(rng()-.51)*w*.48
  const mesa=g.p.feature==='sanctuary'
  // Resistant shelves alternate with softer, recessed beds. Heights are
  // shared around each stack, with a shorter talus slope on the lee side.
  const layers=mesa?
    [[0,1.29],[.21,1.05],[.34,.91],[.4,.98],[.43,.91],[.72,.88],[.77,.96],[.88,.89],[.92,1.05],[1,1]]:
    [[0,1.26],[.19,.97],[.26,.89],[.36,.93],[.39,.82],[.61,.61],[.67,.73],[.81,.69],[.87,.88],[.92,.97],[1,.93]]
  const lip=.56+rng()*.23
  const sections=layers.map(([t,r])=>{
    const u=x+lean*t+.082*w*Math.sin(t*6+seed)
    const left=u-w*(r+.071*rng())
    const right=u+w*(r+.12*rng())
    const v=h*t
    const band=(offset:number):XY=>[left+(right-left)*offset,v+w*(.072*offset-.038)]
    return [band(0),band(.23-.072*t),band(lip+.09*(1-t)),band(1)]
  })
  for(let n=1;n<sections.length;n++){
    const a=sections[n-1],b=sections[n]
    const [t,width]=layers[n]
    const overhang=width>layers[n-1][1]+.05
    const hue=blend(stone[0],stone[1],.27+t*.59)
    for(let side=0;side<3;side++){
      const sun=side===(g.p.sun[0]<0?0:2)
      const tint=overhang?blend(hue,stone[0],.5):sun?blend(hue,stone[2],.44+.16*t):
        side===1?hue:blend(hue,stone[0],.37)
      g.plane(z,tint,[a[side],a[side+1],b[side+1],b[side]])
    }
    if(overhang || n===sections.length-1){
      const top=b[2][1]
      const tint=blend(stone[1],stone[2],.32+.2*t)
      g.plane(z+.03,tint,[b[0],b[3],[b[3][0]-.11,top+.11],[b[0][0]+.07,top+.038]])
      if(g.detail){
        const [u,v]=b[1]
        g.plane(z+.04,blend(stone[0],hue,.42),[[u-.15,v],[u,v],[u-.19,v-.31*w],[u-.44,v-.63*w]])
      }
    }
  }
  const [l,,,r]=sections.at(-1)!
  for(let j=0;j<5;j++){
    const u=l[0]+(r[0]-l[0])*(j<3?.1+.086*j:.85+.095*(j-3))
    g.crown(u,h+.07,z+.18,.31+.29*rng(),blend(foliage[0],foliage[1],rng()*.57))
  }
  const centre=(l[0]+r[0])*.5
  g.patch('stone',centre,h+.064,z+.11,w*.46,.135,stone[1])
  return centre
}

export function canyon(g:Scenery) {
  const {p}=g
  for(const [i,x] of p.sites.entries()){
    const z=-17.92
    const h=i===0?4.55:5.36
    const ledge=pillar(g,x,z,h,2.42,p.seed+70*i)
    arch(g,ledge,h-.13,z+.27,1.54,2.77,0x592738,i===1)
    for(const side of [-1,1]){
      const u=ledge+side*1.64
      g.patch('stone',u,h+1.31,z+.38,.16,1.37,0x692f39)
      g.patch('stone',u,h+2.76,z+.41,.25,.13,0xe4935c)
      if(i!==1 || side<0)g.plane(z+.41,0xa45340,
        [[u-.14,h+2.8],[u+.14,h+2.8],[u+.08,h+3.51],[u-.06,h+3.4]])
    }
    cascade(g,ledge+1.1,h+.03,z+.5,.48,.33)
    const foot=x+7.4
    const height=4.68+i*.53
    const crown=pillar(g,foot,z-.42,height,2.4,p.seed+i+2)
    for(let k=0;k<3;k++) {
      const u=crown-1.14+k*.93
      const y=height-.06
      g.patch('stone',u,y+.82,z-.22,.24,.89,0x622d41)
      g.patch('stone',u+.18,y+.88,z-.16,.063,.92,0xf69c59)
      g.patch('stone',u,y+1.78,z-.14,.34,.14,0xc97651)
    }
  }
}

function crossing(g:Scenery,x1:number,x2:number,y:number,z:number) {
  const mid=(x1+x2)/2
  const cord=0x5a3949
  g.bow(z,[x1,y],[mid,y-1.66],[x2,y],.096,.08,cord,'stone',24)
  g.bow(z,[x1,y+1.21],[mid,y-1.57],[x2,y+1.21],.046,.046,cord,'stone',24)
  for(const x of [x1,x2]){
    g.patch('stone',x,y-.07,z+.05,.41,.15,cord)
    g.patch('stone',x,y+.87,z+.07,.13,.075,0xcb7850)
  }
  for(let n=0;n<=16;n++){
    const t=n/16
    const u=x1+(x2-x1)*t
    const v=y-3.32*t*(1-t)
    const h=.59-1.12*t*(1-t)
    g.patch('stone',u,v+h,z+.043,n%16?.026:.079,h+.07,cord)
    if(g.detail && n%4===1)g.patch('moss',u,v-.14,z+.067,.059,.48,0x833d37)
  }
}

export function stacks(g:Scenery) {
  const {p}=g
  cloudBank(g,3.71,-31,0xffba8b,1.34)
  for(let i=-3;i<=8;i++) {
    pillar(g,i*7.6,-27.9,5.3+Math.sin(i*4.3)*3.3,1.37,p.seed+9*i)
  }
  for(const [i,x] of p.sites.entries()) {
    const h=4.5+i*1.36
    const a=pillar(g,x-4.6,-19.17,h,1.88,p.seed+311*i)
    const b=pillar(g,x+4.9,-19.15,h,1.62,p.seed+11*i)
    crossing(g,a,b,h+.17,-18.76)
    cascade(g,b-.52,h+.17,-18.69,.43,1.23)
    if(i===1){
      g.bow(-21,[x-5.81,.47],[x-.14,7.37],[x+5,.63],1.48,.56,0x723e50,'stone',17)
      g.bow(-20.94,[x-5.73,1.48],[x-.14,8.16],[x+5,1.43],.18,.09,0xc4755b,'stone',17)
    }
  }
  cloudBank(g,1.05,-17,0xe9a085,1.16)
}
