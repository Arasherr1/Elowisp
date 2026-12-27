import { random } from '../../art'
import { blend } from '../palette'
import { cascade, Scenery } from './scenery'
import { heightAt } from './terrain'

export function cloudBank(g:Scenery,y:number,z:number,color:number,thickness:number) {
  for(let x=-42;x<g.end+42;x+=1.67){
    const v=y+Math.sin(x*.56)*.69+g.rand()*.94
    const w=1.6+g.rand()*1.53
    g.patch('cloud',x,v,z+g.rand()*.67,w,(.39+g.rand()*.78)*thickness,color)
    g.patch('cloud',x,v-.33,z+.85,w*1.14,.31*thickness,blend(color,g.p.mist,.34))
  }
}

export function summit(g:Scenery) {
  cloudBank(g,3.31,-32,0xcbafcb,1.6)
  cloudBank(g,2.05,-24,0x9f91bc,1.67)
  cloudBank(g,1.18,-20,0x776d99,1.1)
  for(const x of g.p.sites) {
    const h=heightAt(g.p,1,x)
    g.plane(-24.6,0x656599,[[x-3,1],[x+3,1],[x+.6,h],[x-1.1,h-.33]],'ice')
    g.plane(-24.53,0xbcbadd,[[x-1.4,h-.7],[x+1.1,h-.5],[x+.6,h],[x-1.1,h-.33]])
  }
}

export function glacier(g:Scenery) {
  const rng=random(g.p.seed)
  for(const x of g.p.sites){
    const h=heightAt(g.p,1,x)
    const z=-20.17
    // A cirque cut open on one side, with a tongue of blue, fractured ice.
    g.patch('river',x,1.18,z-2.47,10,.88,0x8fbdd7)
    const notch=x+Math.sin(x*.4)*1.21
    const lip=(u:number)=>h*.65+.19*Math.abs(u-notch)+.41*Math.cos(.84*u)+.22*rng()
    let u=x-7,y=lip(u)
    // A common lip keeps the snowfall continuous across tilted seracs.
    for(let j=0;u<x+6.36;j++){
      const v=u+.44+1.17*rng(),top=lip(v)
      const shear=.23+.41*Math.sin(x+j*.42)
      const c=blend(0x456397,0x96cada,.38+.38*rng())
      const d=z+j*.011
      g.plane(d,c,[[u-shear,.71],[v-shear,.71],[v,top],[u,y]],'ice')
      g.plane(d+.03,0x59749b,[[u-shear,.71],[u+.23-shear,1.21],[u+.06,y],[u,y]])
      g.plane(d+.06,0xc4daed,[[u,y-.19],[v,top-.19],[v,top+.07],[u,y+.07]])
      if(j%4!==1)g.plane(d+.07,0xf5f4ff,[[u,y],[v,top-.04],[v+.09,top+.11],[u+.21,y+.19]])
      u=v
      y=top
    }
    cascade(g,notch,h*.65,-18.81,1.93,.93,true)
    g.patch('ice',x,.86,-18.56,6.51,.18,0x88bcd4)
  }
}
