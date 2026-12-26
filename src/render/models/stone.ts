import * as T from 'three'
import type { Position } from '../../game/player'

// Four broken arcs close into a seal with two leaves when the light is saved.
// Change the draw range, never the collision footprint or checkpoint number.
export function stone(p:Position) {
  const positions:number[]=[]
  const point=(i:number,r:number)=>[r*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8),0]
  for(let j=0;j<2;j++)for(let i=0;i<16;i++){
    if((i%4===3)!==(j===1))continue
    const a=point(i,.47),b=point(i,.57),c=point(i+1,.57),d=point(i+1,.47)
    positions.push(...a,...b,...c,...a,...c,...d)
  }
  for(const side of [-1,1]){
    const a=[side*.24,.32,0], b=[side*.24,.59,0]
    const c=[side*.52,.74,0], d=[side*.48,.49,0]
    positions.push(...a,...b,...c,...a,...c,...d)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const ring=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
  ring.rotation.x=-Math.PI/2
  ring.position.set(p.x,p.y+.055,p.z)
  let active:boolean|undefined
  function update(saved:boolean){
    if(active===saved)return
    active=saved
    g.setDrawRange(0,saved?positions.length/3:12*6)
    ring.material.color.setHex(saved?0xfff5ad:0xb2d2b8)
  }
  return {ring,update}
}
