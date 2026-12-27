import type { Position } from '../../game/player'
import { Shape,polar,sun,tau } from '../obstacles/carving'

// A low, broken stone rosette. Preserve the grass and feet through its centre.
// The two raised shoots and last four joints only appear after the save.
export function stone(p:Position,stage=1) {
  const s=new Shape()
  const cold=[5,6,10,11].includes(stage)
  const earth=[2,3,7,9].includes(stage)
  const lip=cold?0x8c9ec0:earth?0xb88660:0x65958a
  for(let i=0;i<4;i++){
    const a=i*tau/4,b=a+.785
    s.arc(0,-.022,0,.609,.194,a+.11,a+1.46,0x292741)
    s.arc(0,-.009,0,.586,.128,a+.133,a+1.431,lip)
    s.arc(0,.009,0,.548,.069,a+.165,a+1.404,0xddfefa)
    s.blade(polar(0,.009,0,b,.391),polar(0,.042,0,b,.643),.093,.031,0xa1cda9,0xeafaff)
  }
  const broken=s.vertices.length/3
  for(let i=0;i<4;i++){
    const a=i*tau/4
    s.arc(0,.022,0,.564,.098,a-.185,a+.185,0xffdb76,3)
  }
  for(const side of [-1,1]){
    s.blade([side*.195,.043,-.429],[side*.541,.209,-.629],.131,.065,0x57976b,0xb0d76b)
    s.blade([side*.113,.029,-.471],[side*.256,.315,-.725],.092,.048,0x9ec76b,sun)
  }
  const ring=s.mesh()
  const full=s.vertices.length/3
  ring.position.set(p.x,p.y+.049,p.z)
  ring.name='safe-stone'
  let active:boolean|undefined
  function update(saved:boolean){
    if(active===saved)return
    active=saved
    ring.geometry.setDrawRange(0,saved?full:broken)
    ring.material.color.setHex(saved?0xffecae:0x99b9c9)
  }
  return {ring,update}
}
