import * as T from 'three'
import { random } from '../art'
import type { Live } from '../live'
import { Shape,tau,type Point } from '../obstacles/carving'

// The spoke and its slack segments share every endpoint. A single shader
// carries the solve wave from each hub to the rim without a rope solver.
export function loom(v:Live){
  const xyz:number[]=[],radius:number[]=[],r=random(680)
  function cord(a:Point,b:Point,w:number,u:number){
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    const x=-Math.sin(angle)*w,y=Math.cos(angle)*w
    for(const [p,t] of [[a,-1],[b,-1],[b,1],[b,1],[a,1],[a,-1]] as const){
      xyz.push(p[0]+x*t,p[1]+y*t,p[2])
      radius.push(u)
    }
  }
  const hubs=new Shape()
  for(const [x,y,z,w] of [[2,4,-8,5.7],[13,5.5,-13,5],[27,5,-8,7],[38,5,-8,4.4],[49,6,-9,8]]){
    const rays=20
    const point=(i:number,t:number):Point=>{
      const a=tau*i/rays+.11
      return [x+Math.cos(a)*w*t,y+Math.sin(a)*w*t*.86,z-.81*t+.24*Math.cos(3*a)]
    }
    for(let i=0;i<rays;i++){
      cord(point(i,0),point(i,1.58),.016,i/rays)
      for(const t of [.12,.17,.28,.43,.57,.72,.77,.96,1.16]){
        const a=point(i,t),b=point(i+1,t)
        const m:Point=[(a[0]+b[0])*.5,(a[1]+b[1])*.5-.12*t,(a[2]+b[2])*.5]
        cord(a,m,t===.77?.031:.013,t)
        cord(m,b,t===.77?.031:.013,t)
      }
    }
    for(let i=0;i<8;i++){
      const a=tau*i/8
      hubs.blade([x,y,z+.34],[x+.74*Math.sin(a),y+.74*Math.cos(a),z+.42],.104,.029,0xfc6687,0xffdbb0)
    }
  }
  for(let j=0;j<21;j++){
    const x=j*2.98-3,y=r()*3+1.67,z=-5.6-r()*2
    cord([x,y+.5,z],[x,14,z],.018,.64)
    for(let k=0;k<22;k++){
      const q=(a:number):Point=>[x+.5*Math.sin(a),y+.5*Math.cos(a),z]
      cord(q(k*tau/22),q((k+1)*tau/22),.034,.25)
    }
    hubs.spar([x,y-.51,z],[x,y-.79,z],.12,.01,0xeb5378,0xffc8c9)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('thread',new T.Float32BufferAttribute(radius,1))
  const lace=new T.Mesh(geo,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{clock:v.clock,rise:v.rise},
    vertexShader:`
      attribute float thread;
      uniform float clock,rise;
      varying float power;
      void main(){
        vec3 p=position;
        p.x+=.088*sin(1.1*clock+p.y*.7);
        power=.35+.2*thread+rise*.28+.25*step(.86,sin(thread*14.-clock*2.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float power;
      void main(){gl_FragColor=vec4(mix(vec3(.36,.08,.18),vec3(1.,.86,.95),power),1.);}`
  }))
  v.root.add(lace,hubs.mesh())
  for(const x of [0,15,31,47])v.stream([[x-6,9,-6],[x,3.2,-5],[x+7,7,-7]],.052,'silk',0xff92a9)
}

export function coral(v:Live,sea:boolean){
  const s=new Shape(),r=random(sea?618:72)
  const a=sea?0x452b74:0x671433,b=sea?0x9656c9:0xea2454,c=sea?0x85d5ef:0xff8a91
  for(let x=-3;x<59;x+=.9+r()*1.45){
    const z=-4.3-r()*2.5,h=.96+r()*2.21
    for(let j=-2;j<3;j++){
      const k=x+j*.19
      const m:Point=[k,h*.41,z-.1],t:Point=[k+j*.36,h*(1-Math.abs(j)*.145),z]
      s.spar([x,-.72,z],m,.149,.11,a,b,4)
      s.spar(m,t,.117,.063,a,b,4)
      for(let i=-1;i<=1;i++){
        const end:Point=[t[0]+i*.34,t[1]+.26+r()*.51,z+r()*.25]
        s.spar(t,end,.054,.027,b,c,3)
        s.spar(end,[end[0]+i*.057,end[1]+.12,end[2]],.069,.023,b,c,4)
      }
    }
  }
  v.root.add(s.mesh())
}
