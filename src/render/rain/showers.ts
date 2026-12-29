import * as T from 'three'
import {random} from '../art'
import type {Detail} from '../quality'

// Thin bent ribbons behind the beds. One draw, one simulation clock.
export function showers(scene:T.Scene,detail:Detail){
  const rand=random(125)
  const xyz:number[]=[],indices:number[]=[]
  for(let i=0;i<[420,1040,1700][detail];i++){
    const x=-12+rand()*83,y=rand()*14,z=-.62-rand()*10
    // Share the two diagonal corners without changing the drop's phase.
    const start=4*i
    xyz.push(x,y,z,x+.015,y,z,x,y,z,x+.015,y,z)
    indices.push(start,start+1,start+2,start+1,start+3,start+2)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(indices)
  const clock={value:0},soft={value:0}
  const rain=new T.Mesh(geo,new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{clock,soft},
    vertexShader:`
      uniform float clock,soft;
      varying float alpha;
      void main(){
        vec3 p=position;
        float drop=float((gl_VertexID%4)/2);
        float id=float(gl_VertexID/4);
        float depth=smoothstep(1.,10.,-p.z);
        float speed=8.6+2.3*fract(id*.731)-2.8*depth;
        p.x+=float(gl_VertexID%2)*(.007-.011*depth);
        float h=mod(p.y-clock*speed,14.);
        p.x+=.073*h-.018*drop;
        p.y=h-.6+drop*(.13+.18*fract(id*.43));
        alpha=smoothstep(0.,1.4,h)*(.42-.17*depth-.15*soft);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float soft;
      varying float alpha;
      void main(){gl_FragColor=vec4(mix(vec3(.66,.88,.92),vec3(1.,.89,.67),soft),alpha);}
    `
  }))
  scene.add(rain)
  return (t:number,bloom:number,reduced:boolean)=>{
    rain.visible=!reduced
    clock.value=t
    soft.value=bloom
  }
}
