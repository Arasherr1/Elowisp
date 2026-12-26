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
