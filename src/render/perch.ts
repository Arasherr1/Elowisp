import * as T from 'three'
import { Shape,tau,polar } from './obstacles/carving'
import type { Position } from '../game/player'

type Mark='perch'|'hoof'|'twin'|'gust'|'lily'
// Ground symbols remain distinguishable with colour and movement removed.
export function ring(p:Position,r:number,kind:Mark){
  const s=new Shape()
  const pigment=0xfff7da
  const sides=kind==='hoof'?6:8
  for(let i=0;i<sides;i++){
    const a=tau*i/sides,b=tau*(i+1)/sides
    s.arc(0,0,0,r,.19,a+.02,b-.02,0x382337)
    s.arc(0,.016,0,r-.03,.081,a+.06,b-.06,pigment)
    const bud=(a+b)/2
    if(kind==='gust'||kind==='lily'){
      s.blade(polar(0,.016,0,bud,r-.14),polar(0,.06,0,bud,r+.104),.087,.016,0xc9a974,pigment)
    }
  }
  for(const side of [-1,1]){
    if(kind==='perch'){
      for(let j=0;j<3;j++){
        const a=j*.215-.124
        s.blade([side*.36,.045,a+.104],[side*(.914-.091*j),.207-j*.043,a-.14],.096,.046,
          0xd99d68,pigment)
      }
    }else if(kind==='hoof'){
      s.arc(side*.235,.04,0,.191,.099,-1.15,Math.PI+1.15,pigment,9)
      s.arc(side*.235,.04,-.068,.206,.041,.09,Math.PI-.09,0xb4644b,5)
    }else if(kind==='twin'){
      s.blade([0,.031,.392],[side*.21,.088,-.31],.118,.069,0xf6a763,pigment)
    }
  }
  const mesh=s.mesh()
  mesh.name=kind+'-mark'
  mesh.position.set(p.x,p.y+.092,p.z)
  return mesh
}

export function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}))
  mesh.position.set(x,y,z)
  return mesh
}

export function beam(a:Position,b:Position,r:number,color:number){
  const start=new T.Vector3().copy(a),end=new T.Vector3().copy(b)
  const mesh=box(0,0,0,r,r,start.distanceTo(end),color)
  mesh.position.lerpVectors(start,end,.5)
  mesh.lookAt(end)
  return mesh
}
