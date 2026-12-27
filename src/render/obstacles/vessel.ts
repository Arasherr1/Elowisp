import { Shape,type Point,tau } from './carving'
import { random } from '../art'
import type { Detail } from '../quality'

// The large midrib can bend as a lever or cup into a small coracle. The bow
// and the paired rims are the only raised parts of the walking surface.
export function vessel(stage:1|3|8|11,detail:Detail){
  const ramp=stage===3
  const [deep,low,high,vein,edge]={
    1:[0x123e46,0x19785a,0x76b955,0xf2e875,0xd6ffaa],
    3:[0x46293f,0x994335,0xcd793a,0xffc568,0xffefae],
    8:[0x103444,0x1a665d,0x5ba766,0xc3d067,0xc1ffe4],
    11:[0x202849,0x426894,0x79adc2,0xffcb8b,0xe6ffff]
  }[stage]
  const rand=random(421*stage),s=new Shape()
  const sections=ramp?13:10
  const pt=(i:number,a:number,lift=0):Point=>{
    const u=i/sections
    const w=ramp?.965+.038*Math.sin(u*11)-.219*(2*u-1)**6:Math.sqrt(Math.max(0,1-(2*u-1)**2))
    const curl=ramp?.038:.14
    return [u*2-1,lift+.032+curl*(Math.pow(Math.abs(a),4)+Math.pow(2*u-1,6)),a*w]
  }
  for(let i=0;i<sections;i++){
    const m=i+.52+(ramp?.101*Math.sin(i*2):0)
    for(const side of [-1,1]){
      const p=(j:number,w:number,h=0)=>pt(j,w*side,h)
      const start=p(i,0),a=p(i,1),b=p(i+1,1),tip=p(i+1,0)
      const ridge=p(m,.57,.076)
      s.face(low,start,a,ridge)
      s.face((i+side)%3?high:low,ridge,a,b)
      s.face(high,ridge,b,tip)
      s.face(low,ridge,tip,start)
      s.face(deep,a,b,p(i+1,.93,-.196),p(i,.93,-.196))
      s.face(low,p(i,.95,-.044),p(i+1,.95,-.044),p(i+1,1),a)
      s.face(vein,start,p(m,.64,.081),p(i+.23,.046,.046))
      s.spar(a,b,.029,.028,low,i%3?vein:edge,4)
      if(detail){
        s.face(edge,p(m,.58,.094),p(i+.77,.79,.052),p(m+.093,.68,.074))
        if(i%3===1){
          const q=p(m,.76,.047)
          s.blade(q,p(i+1,.99,.129),.055,.05,vein,edge)
        }
      }
    }
  }
  s.spar(pt(0,0,.019),pt(sections,0,.02),.061,.039,low,vein)
  if(!ramp){
    // Stem and tie on the upstream tip, away from the landing.
    s.spar([-.84,.115,0],[-.98,.33,-.02],.087,.069,deep,high)
    s.spar([-.98,.33,-.02],[-.83,.45,-.038],.071,.035,low,vein)
    s.spar([-.95,.259,-.02],[-.97,.308,-.021],.088,.086,0x975637,vein)
    for(let i=0;i<5+detail*4;i++){
      const a=tau*rand(), r=.72+rand()*.16
      const x=Math.sin(a)*r,z=Math.cos(a)*r
      s.shell(x,z,5,[[.104,.05,0],[.15,.042,0x70c9bd],[.171,0,0xe6ffff]])
    }
  }
  const mesh=s.mesh()
  mesh.name=ramp?'leaf-lever':'leaf-ferry'
  return mesh
}
