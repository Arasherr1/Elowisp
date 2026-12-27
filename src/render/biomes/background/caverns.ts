import { random } from '../../art'
import { blend } from '../palette'
import { arch, cascade, Scenery, type XY } from './scenery'

function geode(g:Scenery,x:number,y:number,z:number,w:number,height:number,lean:number,blue:boolean) {
  const echo=g.p.feature==='vault'
  const shadow=echo?0x231552:blue?0x183775:0x40256d
  const mid=echo?0x54379d:blue?0x277696:0x7c489d
  const facet=echo?0x965ece:blue?0x69cadd:0xd19cdc
  const side=(u:number,v:number):XY=>[x+lean*v+u*w,y+height*v]
  const tip=side(.12,1)
  const rim=[side(-1,.71), side(-.21,.65), side(.61,.77), side(1,.69)]
  const edge=[-1,-.21,.61,1]
  for(let j=0;j<3;j++){
    const tint=[shadow,mid,blend(mid,facet,.54)][j]
    g.plane(z,tint,[side(edge[j],0),side(edge[j+1],0),rim[j+1],rim[j]],'gem')
    g.plane(z+.02,[mid,facet,blend(shadow,mid,.63)][j],[rim[j],rim[j+1],tip],'gem')
  }
  g.plane(z+.04,blend(facet,mid,.25),[side(-.21,.1),side(-.05,.5),rim[1]],'gem')
  if(g.detail)g.plane(z+.06,shadow,[side(-.21,.35),side(.61,.54),side(.61,.59),side(-.21,.46)],'gem')
}

export function cavern(g:Scenery) {
  const {p}=g
  const echo=p.feature==='vault'
  const rng=random(p.seed)
  // Nested limestone vaults. The dips, attached mineral teeth and naturally
  // lit openings belong to separate depths, visible on the raised routes.
  for(let k=0;k<3;k++){
    const z=[-37,-30,-21][k]
    const shade=blend(p.stone[0],p.stone[1],.86-.34*k)
    const ledge=(x:number)=>9.6+k*.34-1.78*Math.cos(.32*x-.86*k)
      +Math.sin(x*1.1+.3*k)*.47+.42*Math.cos(1.74*x+k)
    for(let x=-46;x<g.end+46;x+=.75) {
      const a=ledge(x),b=ledge(x+.75)
      g.plane(z,shade,[[x,a],[x+.75,b],[x+.75,33],[x,33]])
      const fissure=.5+.5*Math.sin(x*.96+1.83*k)
      const h=.21+rng()**2*3.36*fissure
      if(fissure<.24)continue
      g.plane(z+.03,blend(shade,p.stone[0],.6),[[x,a+.07],[x+.75,b+.07],[x+.45,a-h*.79],[x+.28,a-h]])
      g.plane(z+.05,p.stone[1],[[x+.56,b],[x+.75,b],[x+.28,a-h]])
      if(rng()>.77)geode(g,x,a+.37,z+.1,.32,-h-.89,-.51,!echo&&rng()>.4)
    }
  }
  for(const [i,x] of p.sites.entries()) {
    const z=-24
    if(echo){
      for(let n=0;n<3;n++){
        const r=5.7-1.21*n
        arch(g,x,.16,z-n*2,r,8.1-n*1.48,blend(0x100b26,0x422c67,n*.32))
        if(n===0){
          for(const side of [-1,1]){
            g.bow(z+.2,[x+side*r,1],[x+side*r,8.33],[x,8.33],.44,.49,0x140e2d)
            g.bow(z+.26,[x+side*r,1],[x+side*r,8.36],[x,8.36],.077,.08,0x604398)
          }
        }
        g.patch('stone',x,8.12-n*1.48,z-n*2+.25,.65,.61,0x18112d)
      }
      for(const side of [-1,1]){
        const u=x+side*4.1
        for(let n=0;n<5;n++)g.patch('stone',u,1+n*1.17,z+.63,.97-n*.11,.56,0x1a123f)
        geode(g,u,5.94,z+.73,.37,1.8,0,false)
      }
      geode(g,x,8.11,z+1,.79,-4.26,.19,false)
    }else{
      const ridge=5.94
      g.bow(-27,[x-7,1],[x-4,10],[x+7,4],2.1,.69,0x312457,'stone',19)
      for(let j=0;j<14;j++){
        const u=x-6+j*.81
        const base=6.48-.061*(u-x)**2
        g.patch('stone',u,base,-25.36,.55,.46+rng()*.48,j%2?0x352867:0x2d2960)
        geode(g,u,base+.02,-25.27,.3,-.4-rng()**3*1.4,-.15,j%4===0)
      }
      cascade(g,x-1.6,ridge,-25,.68,.18)
      cascade(g,x-2.4,ridge-.26,-25,.31,.18)
      for(let k=0;k<5;k++){
        const u=x+2.2+k*.62
        const height=(9.5-rng()*2)*(1-Math.abs(k-2)*.24)
        geode(g,u,.26,-22+k*.21,.64+rng()*.6,height,(k-2)*.91,k%2===1)
      }
    }
    for(let j=0;j<10;j++){
      const u=x+rng()*12-6
      geode(g,u,.6,-19,.18+rng()*.44,1+rng()*2.2,rng()-.5,!echo && rng()>.5)
    }
    g.patch('river',x,.76,-17.9,11,.58,echo?0x15123a:0x254678)
    for(let j=0;j<7;j++) {
      const u=x+rng()*8-4
      g.patch('river',u,.69+rng()*.49,-17.83,.22+rng()*.57,.036,
        echo?0x4d3d77:0x5184af)
    }
  }
}
