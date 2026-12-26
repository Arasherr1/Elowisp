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
    for(let j=-10;j<10;j++){
      const u=x+j*.66
      const rise=Math.abs(j)*.22
      const y=h*.68+rise+.46*rng()
      const c=blend(0x4576a1,0x96cada,rng())
      const d=z+.083*j
      g.plane(d,c,[[u-.26,.84],[u+.56,.71],[u+.81,y],[u-.07,y-.46]],'ice')
      g.plane(d+.012,0x6584ae,[[u-.21,.83],[u+.02,1.22],[u-.06,y-.43]])
      g.plane(d+.07,0xe1ecff,[[u-.32,y-.58],[u+.39,y-.51],[u+.93,y+.08],[u+.15,y+.13]])
    }
    cascade(g,x,h*.68,-18.81,2.76,.93,true)
    g.patch('ice',x,.86,-18.56,6.51,.18,0x88bcd4)
  }
}
