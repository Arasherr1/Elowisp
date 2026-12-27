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
  const sections=ramp?11:9
  const pt=(i:number,a:number,lift=0):Point=>{
    const u=i/sections
    const w=ramp?.965+.038*Math.sin(u*11)-.219*(2*u-1)**6:Math.sqrt(Math.max(0,1-(2*u-1)**2))
    const curl=ramp?.038:.12+.033*Math.sin(17*u+.85*a)
    return [u*2-1,lift+.032+curl*(Math.pow(Math.abs(a),4)+Math.pow(2*u-1,6)),a*w]
  }
  for(let i=0;i<sections;i++){
    const m=i+.54+.128*Math.sin(i*2)
    for(const side of [-1,1]){
      const p=(j:number,w:number,h=0)=>pt(j,w*side,h)
      const start=p(i,0),a=p(i,1),b=p(i+1,1),tip=p(i+1,0)
      const ridge=p(m,.55,.037)
      const membrane=(side<0?i%4===1:i%5!==2)?low:high
      s.face(membrane,start,a,ridge)
      s.face(membrane,ridge,a,b)
      s.face(membrane,ridge,b,tip)
      s.face(membrane,ridge,tip,start)
      s.face(deep,a,b,p(i+1,.93,-.196),p(i,.93,-.196))
      s.face(low,p(i,.95,-.044),p(i+1,.95,-.044),p(i+1,1),a)
      // Swept branches and a fork just under the lip. Keep the centre quiet.
      const elbow=p(m,.55,.062),root=p(i,.06,.042)
      s.face(vein,root,elbow,p(i+.16,.071,.052))
      s.face(vein,elbow,p(m+.123,.52,.064),p(i+.934,.94,.046))
      if(detail && i>0 && i<sections-1){
        const tone=i%3?high:vein
        s.face(tone,p(m,.45,.062),p(m-.092,.54,.062),p(m-.244,.835,.051))
      }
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
  for(let i=0;i<sections;i++){
    const spine=(i:number)=>pt(i,.035*Math.sin(i*.91),.059)
    s.spar(spine(i),spine(i+1),.047-i*.002,.045-i*.002,low,vein,4)
  }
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
