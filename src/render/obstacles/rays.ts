import * as T from 'three'
import type { Position } from '../../game/player'
import { Shape } from './carving'

// One mesh for both optical systems. Each ray is specified by the simulation,
// including escaped beams, cycles, and the reflection below the water line.
export function beamPool(capacity:number){
  const s=new Shape()
  const h=.054
  for(let i=0;i<6;i++){
    const u=i*Math.PI/3,v=u+Math.PI/3
    const p=(a:number,y:number):[number,number,number]=>[h*Math.cos(a),y,h*Math.sin(a)]
    s.face(i===1||i===2?0xfff8c2:0xe89949,p(u,0),p(v,0),p(v,1),p(u,1))
  }
  const geo=s.geometry()
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{age:{value:0}},
    vertexShader:`
      varying float along;
      varying vec3 rgb;
      attribute vec3 color;
      void main(){
        along=position.y*length(instanceMatrix[1].xyz);
        rgb=color;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float along;
      varying vec3 rgb;
      uniform float age;
      void main(){
        float u=fract(along*.85-age);
        vec3 c=mix(sqrt(rgb),vec3(1.,1.,.87),u<.16?.92:.06);
        gl_FragColor=vec4(c,1.);
      }`
  })
  const mesh=new T.InstancedMesh(geo,mat,capacity)
  mesh.name='optical-path'
  mesh.frustumCulled=false
  mesh.count=0
  const up=new T.Vector3(0,1,0),delta=new T.Vector3(),pose=new T.Object3D()
  return {mesh,
    start(age:number){mesh.count=0;mat.uniforms.age.value=age*1.26},
    add(a:Position,b:Position,lift:number){
      if(mesh.count>=capacity)throw Error('Optical path exceeds its pool')
      pose.position.set(a.x,a.y+lift,a.z)
      delta.set(b.x,b.y+(b.y<0?.055:lift),b.z).sub(pose.position)
      pose.scale.y=delta.length()
      pose.quaternion.setFromUnitVectors(up,delta.normalize())
      pose.updateMatrix()
      mesh.setMatrixAt(mesh.count++,pose.matrix)
    },
    finish(){mesh.instanceMatrix.needsUpdate=true}
  }
}
