import { random } from '../../art'
import { blend } from '../palette'
import { cloudBank } from './alpine'
import { arch, cascade, Scenery, type XY } from './scenery'

function pillar(g:Scenery,x:number,z:number,h:number,w:number,seed:number) {
  const rng=random(seed)
  const {stone,foliage}=g.p
  const lean=(rng()-.61)*1.4
  const lip=.73+rng()*.19
  // Successive ledges cut back at different rates on either bank. Keep a
  // jagged spine on the sunny side, with hanging ledges catching the light.
  const wall=(t:number,side:number,k:number) => {
    const r=.65+.32*Math.abs(2*t-1)+.16*Math.sin(t*11+seed)+.15*rng()
    return x+lean*t+w*(k*t+side*r)
  }
  let a:XY=[x-w,0],b:XY=[x+w,0]
  for(let n=1;n<=16;n++) {
    const t=n/16
    const left:XY=[wall(t,-1,.15),h*t]
    const right:XY=[wall(t,1,-.14),h*t+.23]
    const u=a[0]+(b[0]-a[0])*lip
    const v=left[0]+(right[0]-left[0])*lip
    const base=blend(stone[0],stone[1],.17+t*.63+rng()*.19)
    g.plane(z,base,[a,b,right,left])
    g.plane(z+.03,blend(stone[1],stone[2],.3+t*.45),[[u,a[1]+.19],b,right,[v,left[1]+.19]])
    const mid=(a[0]+u)*.53-x*.06
    const cut=(left[0]+v)*.53-x*.06
    g.plane(z+.05,blend(base,stone[0],.36),[a,[mid,a[1]+.1],[cut,left[1]+.1],left])
    if(n%3===1 || (g.detail && n%2===0)) {
      const edge=blend(stone[1],stone[2],.18)
      g.plane(z+.07,edge,[left,[v,left[1]+.19],[v-.15,left[1]+.29],[left[0]-.11,left[1]+.06]])
    }
    a=left
    b=right
  }
  for(let j=0;j<11;j++){
    const u=a[0]+(b[0]-a[0])*j*.1
    g.crown(u,h+.16,z+.2,.26+.25*rng(),blend(foliage[0],foliage[1],rng()*.87))
  }
  return x+lean
}

export function canyon(g:Scenery) {
  const {p}=g
  for(const [i,x] of p.sites.entries()){
    const z=-19.5
    const h=i===0?4.55:5.36
    const ledge=pillar(g,x,z,h,2.42,p.seed+70*i)
    arch(g,ledge,h-.13,z+.27,1.54,2.77,0x8a4045,i===1)
    for(const side of [-1,1]){
      const u=ledge+side*1.64
      g.patch('stone',u,h+1.31,z+.38,.16,1.37,0x964947)
      g.patch('stone',u,h+2.76,z+.41,.25,.13,0xe4935c)
      if(i!==1 || side<0)g.plane(z+.41,0xa45340,
        [[u-.14,h+2.8],[u+.14,h+2.8],[u+.08,h+3.51],[u-.06,h+3.4]])
    }
    cascade(g,ledge+1.1,h+.03,z+.5,.48,.33)
    const foot=x+7.4
    const crown=pillar(g,foot,-22.5,6.47,3.1,p.seed+i+2)
    for(let k=0;k<3;k++) {
      const u=crown-1.14+k*.93
      const y=6.41
      g.patch('stone',u,y+.82,-22.2,.24,.89,0x85414a)
      g.patch('stone',u+.18,y+.88,-22.16,.063,.92,0xf69c59)
      g.patch('stone',u,y+1.78,-22.14,.34,.14,0xc97651)
    }
  }
}

function crossing(g:Scenery,x1:number,x2:number,y:number,z:number) {
  const mid=(x1+x2)/2
  const cord=0x5a3949
  g.bow(z,[x1,y],[mid,y-1.66],[x2,y],.096,.08,cord,'stone',24)
  g.bow(z,[x1,y+1.21],[mid,y-1.57],[x2,y+1.21],.046,.046,cord,'stone',24)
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
    crossing(g,a,b,h+.23,-18.76)
    cascade(g,b-.52,h+.17,-18.69,.43,1.23)
    if(i===1){
      g.bow(-21,[x-5.81,.47],[x-.14,7.37],[x+5,.63],1.48,.56,0x723e50,'stone',17)
      g.bow(-20.94,[x-5.73,1.48],[x-.14,8.16],[x+5,1.43],.18,.09,0xc4755b,'stone',17)
    }
  }
  cloudBank(g,1.05,-17,0xe9a085,1.16)
}
