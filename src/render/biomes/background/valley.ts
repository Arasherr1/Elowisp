import { along } from '../botany'
import { moon } from '../composition'
import { distantTree } from './grove'
import { random } from '../../art'
import { blend } from '../palette'
import { arch, cascade, Scenery, type XY } from './scenery'
import { heightAt } from './terrain'

// The stems are rooted along the actual contour. Seed a new stand at each
// clearing so extra foliage at high detail can't move the next clearing.
export function woodland(g:Scenery) {
  const {p}=g
  if(p.trees==='none')return
  for(const tier of [1,2] as const){
    for(let start=-35;start<g.end+35;start+=10){
      const rng=random(p.seed*121+start*47+tier)
      const z=-p.distances[tier]+.97
      const count=Math.ceil(p.stands[2]*(tier===1?.19:.29))
      const centre=start+1.8+rng()*6.4
      const span=1.4+2.22*rng()
      const density=p.stands[g.detail]/p.stands[2]
      for(let i=0;i<count;i++){
        const q=rng()*2-1,x=centre+q*span
        const y=heightAt(p,tier,x)
        const w=(.29+.41*rng())*(1-.57*Math.abs(q))
        const c=blend(p.foliage[0],p.foliage[1],.17+.37*rng())
        const d=z+rng()*.29
        if(p.sites.some(u=>Math.abs(x-u)<1.4) || (tier===1 && p.trees==='fir' && y>4.6))continue
        if(p.trees==='fir'){
          // The unbroken outer contour is present in every detail.
          const h=w*(1.64+.86*rng())
          const lean=p.feature==='pillars'?w*.34:w*.06
          for(const side of [-1,1]){
            const t=x+side*w*.57
            const col=side===Math.sign(p.sun[0])?c:blend(c,p.stone[0],.28)
            g.plane(d,col,[[x,y-.27],[t,y-.22],[x+lean,y+h]])
            if(g.detail && i%3===0)g.plane(d+.01,col,
              [[x,y+h*.31],[t,y+h*.26],[x+lean,y+h]])
          }
        }else if(i<count*density){
          g.crown(x,y+.12*w,d,w*1.31,c)
        }
      }
    }
  }
}

export function river(g:Scenery) {
  const {p}=g
  for(const [i,center] of p.sites.entries()){
    const x=center+[-3.2,-3,5.1][i]
    const z=-20.8
    const start=Math.max(2.58,heightAt(p,1,x))-.07
    // Spill over a second shelf. The waterway broadens towards the viewer.
    cascade(g,x,start,z,.87,1.85)
    cascade(g,x-.82,Math.min(start,heightAt(p,1,x-.82))-.26,z,.24,1.86)
    let left:XY=[x-.64,1.9],right:XY=[x+.7,1.9]
    for(let j=1;j<=27;j++){
      const t=j/27, w=.49+t*1.41
      const u=x+Math.sin(t*7)*3.9, y=1.9-t*1.64
      const a:XY=[u-w,y],b:XY=[u+w,y]
      g.plane(z+.1,0x62c6ce,[left,right,b,a],'river')
      g.plane(z+.14,0xb7e1d5,[left,a,[a[0]-.23,y], [left[0]-.22,left[1]]])
      left=a
      right=b
    }
    const count=[5,3,6][i],r=i===1?1.06:1.21
    const deck=[3.95,2.87,3.54][i]
    for(let j=0;j<count;j++) {
      const u=center+(j-(count-1)*.5)*2*r
      arch(g,u,-.1,-18.4,r,deck+.1,0x36676a,i===2 && j===3)
      if(j%2===0) {
        g.crown(u+r,deck,-18.1,.43,0x66934c)
        for(let k=0;k<3;k++)g.patch('moss',u+r+.13*k,deck-.18,-18,.088,.33+g.rand()*.31,0x517453)
      }
    }
    for(const side of [-1,1]){
      const u=center+side*count*r
      const cliff=u+side*4
      g.plane(-18.61,0x457866,[[u,0],[cliff,0],[cliff,deck+.4],[u,deck-.4]])
      for(let k=0;k<8;k++){
        const edge=u+side*k*.57
        const h=deck-.54+g.rand()*.47
        g.patch('bark',edge,h*.5,-18.56,.39,h*.5,k%2?0x33625f:0x39595c)
        g.crown(edge,h,-18.3,.75+g.rand()*.61,0x4d935e)
      }
    }
  }
}

export function greatwood(g:Scenery) {
  const {p}=g
  const rand=random(p.seed+501)
  for(let i=-6;i<g.end/3+7;i++){
    const x=i*3.37+rand()*1.38
    const w=.23+rand()*.56
    const u=x+rand()*5-2.5
    if(moon.openings.some(([center])=>Math.abs(center+4.1-(x+u)*.5)<3.7))continue
    g.bow(-32,[x,-1],[u,7],[u+rand()*6-3,22],w,.09,0x132840,'bark',12)
  }
  // A broken line of half-lit saplings gives the water a far bank.
  for(let x=-29;x<g.end+30;x+=.55+rand()*1.1){
    const h=1.35+2.72*rand()*(.5+.5*Math.cos(x*.78))
    const u=x+rand()-.5
    g.bow(-16.8,[x,0],[x,h*.47],[u,h],.1,.025,0x163344,'bark',4)
    g.crown(u,h,-16.7,h*.37,0x154859)
    g.crown(x-.26,h*.64,-16.6,h*.29,0x11394a)
  }
  for(const [i,x] of p.sites.entries()){
    const z=-21.4
    const path=distantTree(g,{x,y:.29,z,height:14.6+i%3,kind:'moonwood',side:i%2?1:-1,
      seed:791+i*134},0x0c1932,0x1a4054)
    // Broken masonry and a fall behind the opening, supported at both ends.
    const stream=x+5.1
    arch(g,stream,0,z-1.2,2.1,4.36,0x17364c,i%2===0)
    cascade(g,stream+.83,4.38,z-1,.66,.66)
    for(let j=0;j<7;j++){
      const [u,v]=along(path,.22+j*.048+(j>3?.11:0))
      const side=j===1 || j===4?-1:1
      const w=.29+rand()*.36
      const a=u+side*(.81+w*.58)
      g.bow(z+.74,[u,v-.21],[a,v-.31],[a,v],.138,.071,0x405880,'bark',4)
      g.plane(z+.81,0x372f71,[[a-w,v],[a-w*.47,v+w*.35],[a+w*.27,v+w*.43],
        [a+w*.88,v+w*.23],[a+w,v-.04]],'gem')
      g.plane(z+.85,j%3===0?0x62dbb4:0x638bda,
        [[a-w,v],[a+w,v-.04],[a+w*.25,v-.13],[a-w*.34,v-.11]],'gem')
    }
  }
}

export function worldTree(g:Scenery) {
  const [tree,...stones]=g.p.sites
  const trunk=distantTree(g,{x:tree,y:.21,z:-23.5,height:10.1,kind:'elder',side:-1,
    seed:g.p.seed},0x5f3146,0xb1573b)
  for(const side of [-1,1]){
    const [u,v]=along(trunk,side<0?.35:.27)
    const a:XY=[u,v],b:XY=[tree+side*5.4,side<0?4.8:2.61]
    const c:XY=[tree+side*(side<0?11:14),-.29]
    g.bow(-23.4,a,b,c,.76,.08,0x662a38,'bark',18)
    g.bow(-23.3,a,[b[0],b[1]+.42],c,.08,.031,0xd7874a,'root',18)
  }
  for(const x of stones){
    for(let i=-1;i<=1;i++)arch(g,x+i*2.7,.4,-19,1.35,4.1-Math.abs(i)*.81,0x99514a)
    cascade(g,x-4.1,3.7,-22.5,.73,.3)
    // A pair of old roots pins the masonry to the bank.
    for(const side of [-1,1]){
      const foot:XY=[x+side*4.1,2.02]
      const toe:XY=[x+side*9.3,-.32]
      g.bow(-18.83,foot,[x+side*5.7,1.63],toe,.54,.096,0x5f2643,'bark',12)
      g.bow(-18.79,foot,[x+side*5.7,1.96],toe,.054,.02,0xdf8053,'root',12)
    }
  }
}
