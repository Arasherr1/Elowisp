import { tuning } from '../../game/tuning'
import * as T from 'three'
import type { Relay } from '../../game/puzzle'
import { bayer,random } from '../art'

// Two fans, anchored on opposite sides of the bank. The same bent branches
// carry the bark, moss, leaves and seams when the tips curl back to the sides.
export function livingRoots(relay:Relay) {
  const positions:number[]=[], pigments:number[]=[], branch:number[]=[]
  const rng=random(712)
  const wood=[0x4a2331,0x793737,0xa35332,0xc2753d,0x693030,0x572633,0x8c4231]
  const moss=[0x2c5945,0x559247,0x91b94c]
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
  for(const side of [-1,1]){
    function face(tint:number,seam:boolean,...vertices:T.Vector3[]){
      for(let i=1;i<vertices.length-1;i++){
        for(const p of [vertices[0],vertices[i],vertices[i+1]]){
          positions.push(p.x,p.y,p.z)
          pigments.push(tint>>16,tint>>8&255,tint&255)
          branch.push(side,seam?1:0)
        }
      }
    }
    function tuft(p:T.Vector3,size:number){
      for(let i=0;i<5;i++){
        const angle=i*2.4+side,h=size*(.54+rng()*.66)
        const u=v(Math.cos(angle),.36+rng(),Math.sin(angle)).multiplyScalar(h)
        const rib=p.clone().addScaledVector(u,.54)
        const across=v(-u.z,0,u.x).multiplyScalar(.24)
        const tip=p.clone().add(u)
        const mid=rib.clone().add(v(0,h*.14,0))
        face(moss[i%2],false,p,rib.clone().sub(across),tip,mid)
        face(moss[1+i%2],false,p,mid,tip,rib.add(across))
      }
    }
    for(let j=0;j<5;j++){
      const base=2.32-j*.43
      const h=1.38+(j%3)*.47+(side<0?.35:0)
      const offset=side*(j%2?-.17:.16)
      const curve=new T.CatmullRomCurve3([
        v(.08,-.22,side*base),
        v(.1+offset,h*.31,side*(base-.32)),
        v(.07-offset,h*.65,side*(base-.88)),
        v(.04+offset*1.6,h,side*(base-.86)),
        v(.07+offset*2,h+.22,side*(base-1.26)),
        v(.08+offset,h+.1,side*(base-1.54))
      ])
      const spine=curve.getPoints(14)
      let last:T.Vector3[]=[]
      for(const [i,center] of spine.entries()){
        const t=i/(spine.length-1)
        const tangent=curve.getTangent(t)
        const u=v(1,0,0).cross(tangent).normalize(), w=u.clone().cross(tangent)
        const r=(.24+(j%2)*.065)*Math.pow(1-t,.66)
        const ring=Array.from({length:8},(_,n)=>{
          const a=n*Math.PI/4+1.5*t+j*.31
          return center.clone().addScaledVector(u,r*Math.sin(a)).addScaledVector(w,r*Math.cos(a))
        })
        if(i>0){
          for(let n=0;n<8;n++){
            const k=(n+1)%8
            const color=(i<4 && n%3===0)?moss[n%2]:wood[(j+n)%wood.length]
            face(color,false,last[n],ring[n],ring[k],last[k])
          }
          // Inlay a strip along the facets facing the camera.
          const n=ring.reduce((best,p,k)=>p.z>ring[best].z?k:best,0)
          const edge=(row:T.Vector3[],k:number)=>row[n].clone().lerp(row[(n+k+8)%8],.17).add(v(0,0,.009))
          face(0xe59139,true,edge(last,-1),edge(ring,-1),edge(ring,1),edge(last,1))
        }
        if(i===3||i===10||i===13)tuft(ring[i===3?1:0],i===3?.37:.225)
        last=ring
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('pigment',new T.Uint8BufferAttribute(pigments,3,true))
  geometry.setAttribute('branch',new T.Float32BufferAttribute(branch,2))
  const uniforms={opening:{value:0},charge:{value:0},warning:{value:0}}
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,
    vertexShader:`
      attribute vec3 pigment;
      attribute vec2 branch;
      uniform float opening,charge,warning;
      varying vec3 ink;
      void main(){
        vec3 p=position;
        float u=smoothstep(0.,1.,opening);
        p.z=mix(p.z,branch.x*1.98+.22*p.z,u);
        p.x+=u*.13*p.y;
        p.y*=1.-.85*u;
        float lit=1.-smoothstep(charge-.095,charge+.07,position.y*.31+.05);
        vec3 seam=mix(vec3(.71,.34,.095),vec3(1.,.96,.55),lit);
        ink=mix(pigment*(1.+lit*.21),seam,branch.y);
        ink*=1.-warning*.38;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:bayer+`
      varying vec3 ink;
      void main(){
        gl_FragColor=vec4(ink*(.94+.12*pattern()),1.);
      }`
  }))
  mesh.position.copy(relay.spec.wall!)
  mesh.name='living-roots'
  return {mesh,update(){
    uniforms.opening.value=relay.growth
    uniforms.charge.value=relay.warmth
    uniforms.warning.value=relay.phase==='warning'?1-relay.remaining/tuning.warning:0
  }}
}
