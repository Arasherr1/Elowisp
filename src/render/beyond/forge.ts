import type { Point } from '../obstacles/carving'
import { Shape,tau } from '../obstacles/carving'
import type { Detail } from '../quality'
import type { Fronds } from './fronds'
import { random } from '../art'
import * as T from 'three'

const kelp=0x274948,umbral=0x402333,copper=0xad572f,gilt=0xec9a4a,rim=0xffd671

// A six-unit conservatory bay. The side windows bow forward beneath the
// hanging fruit. Gaps in the coloured glass open a line to the mountains.
export function fanlight(frame:Shape,glass:Shape,scene:T.Scene,plants:Fronds,
  x:number,y:number,z:number,detail:Detail,ultra:boolean){
  const rand=random(22871+x*61)
  const count=ultra?24:12+detail*4
  const boss=(u:number,h:number,v:number,r:number)=>{
    for(let i=0;i<8;i++){
      const p=(k:number):Point=>[u+r*Math.cos(k*Math.PI/4),h+r*Math.sin(k*Math.PI/4),v]
      frame.face(i%2?copper:gilt,p(i),p(i+1),[u,h,v+.12])
    }
  }
  for(let j=0;j<count;j++){
    const step=(n:number,r:number,v=0):Point=>{
      const a=n*Math.PI/count
      return [x+3+3*r*Math.cos(a),y-3.76+3.12*r*Math.sin(a),z+.18+v+.24*Math.sin(a)]
    }
    frame.face(j%3?copper:kelp,step(j,1),step(j+1,1),step(j+1,.951),step(j,.951))
    frame.face(gilt,step(j,.96,.024),step(j+1,.96,.024),step(j+1,.943,.024),step(j,.943,.024))
    const tip=step(j+.5,.855,.04)
    frame.spar(step(j,.943),tip,.028,.022,umbral,copper,3)
    frame.spar(tip,step(j+1,.943),.022,.028,umbral,gilt,3)
    if(j%2===1)boss(...tip,.064)
    if(rand()<.23)continue
    glass.face(j%3?0xeb9e36:0x66cfba,step(j,.95),step(j+1,.95),tip)
    if(j%5===0)glass.face(0xffedb1,tip,step(j+.61,.79),step(j+.32,.58))
  }
  for(const side of [-1,1]){
    const u=x+(side<0?6:0)
    for(let i=0;i<5;i++){
      const h=y-3.81+i*.87
      frame.spar([u-.15,h,z+.13],[u+.15,h,z+.13],.074,.056,kelp,copper,4)
      boss(u,h,z+.22,.067)
      if(i===0 || !detail)continue
      frame.blade([u,h-.64,z+.14],[u+side*.38,h-.14,z+.26],.083,.072,kelp,gilt)
    }
  }
  if(x>41 && x<50)return
  const coin:Point=[x+3,y-1.52,z+.58]
  frame.spar([x+3,y-.56,z],coin,.072,.05,umbral,gilt)
  for(let j=0;j<8;j++){
    const a=j*tau/8
    const tip:Point=[coin[0]+Math.cos(a)*.52,coin[1]+Math.sin(a)*.52,coin[2]+.08]
    frame.blade(coin,tip,.09,.029,copper,rim)
  }
  boss(coin[0],coin[1],coin[2]+.18,.19)

  plants.patch(scene,'Amber trellis '+x,plant=>{
    for(let i=0;i<(ultra?10:4+detail*2);i++){
      const h=y+.12-rand()*3.59,u=x+.29*rand(),v=z+.36
      const size=.84+.81*rand()
      plant(i%2?'ginkgo':'ivy',[u,h,v],size*.64,size,i%2?1.15:Math.PI,.12,.69+rand()*.34)
    }
    for(let i=0;i<3+detail;i++){
      const q=x+3+rand()*4.8-2.4,v=z+.59
      plant(i%3?'ivy':'pennant',[q,y-.49,v],.68,1.11+rand()*1.28,Math.PI+rand()*.32,.12,.95)
    }
    for(let j=0;j<(ultra?18:8+detail*3);j++){
      const p=x+6*rand()
      const h=1.74+rand()*1.74
      plant('ginkgo',[p,-.57,z-2.8+rand()],h*.62,h,(rand()-.5)*1.98,rand(),.64+.28*rand())
    }
  })
}

// Tapered branches share their seam across each bend. A displaced crest
// follows the twist around the grain instead of a straight line of joints.
export function cambium(shape:Shape,start:Point,elbow:Point,end:Point,r:number,tip:number,seed:number,detail:Detail){
  const sides=5+detail
  const curve=new T.QuadraticBezierCurve3(new T.Vector3(...start),new T.Vector3(...elbow),new T.Vector3(...end))
  const basis=new T.Vector3(0,0,1)
  const section=(t:number):Point[]=>{
    const c=curve.getPoint(t),axis=curve.getTangent(t)
    if(Math.abs(basis.dot(axis))>.96)basis.set(1,0,0)
    const normal=basis.cross(axis).normalize().clone()
    basis.copy(axis).cross(normal).normalize()
    return Array.from({length:sides},(_,j):Point=>{
      const a=j*tau/sides+seed+t*.68
      const w=(r+(tip-r)*t)*(1+.11*Math.sin(3*a))
      return c.clone().addScaledVector(normal,w*Math.cos(a)).addScaledVector(basis,w*Math.sin(a)).toArray()
    })
  }
  const rings=4+detail
  let a=section(0)
  for(let j=1;j<=rings;j++){
    const b=section(j/rings)
    for(let i=0;i<sides;i++){
      const k=(i+1)%sides
      shape.face([0x512b35,0x6f312b,0x9e4826,0xbd6929,0x77312a,0x4a2832,0x8a4628][i],
        a[i],a[k],b[k],b[i])
    }
    a=b
  }
  shape.face(umbral,...a)
}
