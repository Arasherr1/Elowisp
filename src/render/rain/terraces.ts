import * as T from 'three'
import type { Land } from '../../levels/types'
import { random } from '../art'
import type { Fronds } from '../beyond/fronds'
import type { Point,Shape } from '../obstacles/carving'
import type { Detail } from '../quality'

// Roots at rock seams keep planted mass away from valves, the secret path
// and the flat face of each crossing. Far clumps stand on their own islets.
export function fernery(scene:T.Scene,s:Shape,plants:Fronds,land:Land,index:number,detail:Detail,ultra:boolean){
  const {x,y,z,w,d}=land
  const rng=random(49173+index*17)
  const far=z-d/2,near=z+d/2,count=ultra?8:3+detail*2
  plants.patch(scene,'Wet garden '+index,plant=>{
    for(let j=0;j<w/1.35;j++){
      const u=x-w*.41+j*1.23
      if(index===1 && u<13)continue
      if(index===2)continue
      const foot:Point=[u,y-.1,far+.11]
      for(let i=0;i<count;i++){
        const t=i/count,a=i*1.9
        const h=.55+.42*rng()+.2*Math.sin(u*3.)
        plant(i%3?'fern':'shield',foot,h*.54,h,(t-.5)*2.2,a,.7+.26*rng())
      }
      if(j%3===0)plant('ginger',foot,.41,.81,(rng()-.5)*.46,.12,.89)
    }
    if(index===2)return
    for(let j=0;j<2+detail;j++){
      const u=x+(j/(1+detail)-.5)*(w-1.4)
      const h=Math.min(y+.62,.61+.83*rng())
      plant('ivy',[u,y+.04,near+.29],.86,h,-.08+Math.PI,.04,.95)
      if(ultra)plant('ivy',[u+.52,y-.07,near+.29],.6,.78*h,Math.PI,.14,.85)
    }

    // Several staggered dry shelves make the waterfall wall read as a
    // sequence of separate gardens between the giant marantas.
    for(let j=0;j<4;j++){
      const u=x+(j-1.5)*3.4,r=1.5+.64*rng()
      const v=(index===1?-11:-8.2)-rng()*1.09
      const h=-.11+.56*rng()+.47*y
      s.shell(u,v,8,[[-.62,r*.82,0],[h-.19,r,0x173543],[h-.04,.95*r,0x275452],
        [h,.99*r,0x336c57],[h+.045,0,0x44775d]])
      for(let k=0;k<count;k++){
        const p=u+r*(rng()-.5)*1.42,q=v+.3+rng()*.56
        const height=1.48+1.3*rng()+.68*Math.sin(j*2.44)
        for(let i=0;i<3;i++){
          const size=height*(1-i*.23)
          plant(i===2?'fern':'shield',[p,h,q],size*.66,size,-1+rng()*2,rng()-.5,.52+i*.13)
        }
        if(k%2===1)plant('ginger',[p,h,q+.38],.65,1.16,.33*Math.sin(u),.22,.86)
      }
    }
  })
}

// Small single-draw splashes land on individual sampled points of the
// collector, then one bead escapes over the lip. No simulation collision.
export function raindrops(scene:T.Scene,samples:Point[],detail:Detail,ultra:boolean){
  const points:number[]=[],seeds:number[]=[],rng=random(1497)
  for(const p of samples){
    for(let i=0;i<(ultra?7:3+detail);i++){
      points.push(...p)
      seeds.push(i===0?-1:rng(),rng(),rng())
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,3))
  const clock={value:0}
  const drops=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{clock},
    vertexShader:`
      uniform float clock;
      attribute vec3 seed;
      varying float lit;
      void main(){
        vec3 p=position;
        float t=fract(clock*.67+position.x*.43+position.z*.56);
        if(seed.x<0.){
          // One bead swells and falls after the crown breaks.
          float v=max(0.,(t-.23)*1.3);
          p.y-=.08+v*v*3.8;
          p.z+=.08+.12*v;
          lit=step(-.53,p.y)*(1.-smoothstep(.77,.96,t));
          gl_PointSize=1.7+2.2*smoothstep(.02,.16,t);
        }else{
          float u=min(1.,t*(3.45+seed.y));
          p.xz+=vec2(cos(seed.x*6.28),sin(seed.x*6.28))*u*.34;
          p.y+=.046+u*(1.-u)*(.29+.81*seed.z);
          lit=1.-u;
          gl_PointSize=1.+2.*seed.z;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float lit;
      void main(){
        if(lit<.06||length(gl_PointCoord-.5)>.49)discard;
        gl_FragColor=vec4(mix(vec3(.38,.69,.67),vec3(.85,.99,.92),lit),1.);
      }`
  }))
  drops.name='Collector droplets'
  scene.add(drops)
  return (time:number,reduced:boolean)=>{
    drops.visible=!reduced
    clock.value=reduced?0:time
  }
}
