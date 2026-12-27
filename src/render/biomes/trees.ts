import { Grove, type Point, tau } from './mesh'
// Bent, tapering polygonal limbs with fragmented strips of exposed bark.
export function wood(g:Grove,a:Point,b:Point,r:number,t:number,bark=g.p.bark){
  const [x,y,z]=a,[u,v,w]=b
  const theta=Math.atan2(u-x,v-y)
  const side=(p:Point,angle:number,size:number):Point=>[
    p[0]+Math.cos(angle)*size*Math.cos(theta),p[1]-Math.cos(angle)*size*Math.sin(theta),p[2]+Math.sin(angle)*size]
  for(let i=0;i<6;i++){
    const k=i*tau/6,h=(i+1)*tau/6
    const left=side(a,k,r), right=side(a,h,r)
    const high=side(b,k,t),end=side(b,h,t)
    g.surface('bark',bark[i===0?2:i===1?1:0],left,right,end,high)
    if(i<3&&r>.13){
      const start:Point=[(left[0]+right[0])*.5,(left[1]+right[1])*.5,(left[2]+right[2])*.5+.01]
      const length=.24+.3*(1+Math.sin(x*23+y*5+i))
      g.surface('bark',bark[i===0?1:0],start,left,[start[0]+(high[0]-left[0])*length,start[1]+(high[1]-left[1])*length,start[2]+(high[2]-left[2])*length])
    }
  }
}

// Sweep a tapered section along a quadratic fork. Neighbouring segments
// share rings, including the ridged face that catches the coloured rim light.
export function bough(g:Grove,base:Point,elbow:Point,tip:Point,width:number,bark:number[]){
  const steps=width>.24?5:3
  let last:Point[]=[]
  for(let i=0;i<=steps;i++){
    const t=i/steps,f=1-t
    const q=base.map((v,k)=>v*f*f+elbow[k]*2*t*f+tip[k]*t*t)
    const angle=Math.atan2(f*(elbow[0]-base[0])+t*(tip[0]-elbow[0]),
      f*(elbow[1]-base[1])+t*(tip[1]-elbow[1]))
    const r=width*(.12+.88*f)
    const ring=[0,.71,1.39,2.34,3.33,4.85].map((a,j):Point=>{
      const s=r*Math.cos(a)*(1+.11*Math.sin(j+q[1]*5))
      return [q[0]+s*Math.cos(angle),q[1]-s*Math.sin(angle),q[2]+r*Math.sin(a)]
    })
    if(i>0)for(let j=0;j<6;j++){
      const k=(j+1)%6
      const color=j===0 || (j===1 && i===3)?2:j===1 || (j===2 && i%2)?1:0
      g.surface('bark',bark[color],last[j],last[k],ring[k],ring[j])
    }
    last=ring
  }
}

export function crown(g:Grove,x:number,y:number,z:number,r:number,h:number,palette:number[],detail:boolean){
  if(z< -6)g.bed?.reflect(x,z+(y+.58)*.95,r,h,y<.7?145:208)
  const phase=Math.sin(x*2.4+z-y*4.9)
  g.canopy.add(x,y,z,r*1.17,h*.93,palette)
  if(detail && g.quality){
    const side=phase<0?-1:1
    g.canopy.add(x+side*.61*r,y-.19*h,z+.38*r,.74*r,(.61+.13*phase)*h,palette)
    if(g.quality===2)g.canopy.add(x-side*.28*r,y+h*.39,z+.24*r,.68*r,.69*h,palette)
  }
}
