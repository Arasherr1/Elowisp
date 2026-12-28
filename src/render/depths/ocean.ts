import * as T from 'three'
import { random } from '../art'
import { Shape,tau,type Point } from '../obstacles/carving'
import type { Live } from '../live'
import type { Depths } from '../../game/depths'

// Polar surface bands taper into the tail stock. The flukes and pectorals
// use the same object-space wave as the body, with an extra fin hinge.
export function cetacean(v:Live){
  const n=v.effects.creature,r=random(713)
  const xyz:number[]=[],mark:number[]=[]
  function dot(x:number,y:number,z:number,part=0,pigment=r()){
    xyz.push(x,y,z)
    mark.push(part,pigment)
  }
  for(let i=0;i<n;i++){
    const u=r(),a=r()*tau
    const x=2.94-6.14*u
    const radius=.09+1.08*Math.pow(Math.sin(Math.PI*Math.pow(u,.58)),.62)*(1.22-.75*u)
    const y=.32*u*u+.07*Math.cos(u*6)+radius*Math.cos(a)
    dot(x,y,radius*Math.sin(a)*.84,0,y<-.18?.88:r())
  }
  for(let i=0;i<n*.31;i++){
    const side=i%2?1:-1,a=r(),w=(r()-.5)*Math.sin(a*Math.PI)
    dot(-3.14-1.44*a+1.43*w,.33+a*.77+.73*w,side*1.91*a,1)
    dot(1.15-a*1.54+w*.72,-.29-1.21*a+.39*w,side*(.64+.85*a),2)
  }
  for(let j=0;j<54;j++){
    const t=j/54
    dot(-.43-t*.67,.94+.38*Math.sin(t*3.14)-.16*t,0,0,.86)
    dot(1.42+t*1.42,-.18-.21*Math.sin(t*3.1),.83*(1.-t*t),0,1)
  }
  for(let i=0;i<14;i++)dot(1.94+.065*Math.sin(i),.03+.059*Math.cos(i),.945,3,1)
  for(let i=0;i<n*.13;i++)dot(-3.35-r()*4,r()*.44+.18,r()-.5,4)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('mark',new T.Float32BufferAttribute(mark,2))
  const mat=new T.ShaderMaterial({
    uniforms:{clock:v.clock,enabled:v.enabled,zoom:{value:1}},
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec2 mark;
      varying vec4 ink;
      uniform float clock,zoom,enabled;
      void main(){
        vec3 p=position;
        float t=clock*1.68;
        float wave=sin(t+p.x*.92);
        float tail=1.-smoothstep(-3.2,1.,p.x);
        if(mark.x>3.5){
          p.y+=sin(t+p.x)*.21;
          p.z+=sin(p.x*3.+t)*.32;
        }else if(mark.x>1.5&&mark.x<2.5)p.y+=sin(t+.63)*abs(p.z-.6)*.36;
        p.y+=wave*(.09+.45*tail)+p.z*.52*tail;
        p.z+=cos(t+.63*p.x)*tail*.26;
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        float edge=step(.78,mark.y);
        ink=vec4(mix(vec3(.12,.56,.84),vec3(.73,.96,1.),edge),.39+.41*edge);
        if(mark.x==3.)ink=vec4(1.,.85,.41,1.);
        if(mark.x>3.5)ink.a*=enabled*.6;
        gl_PointSize=zoom*(.95+edge*.63+step(2.99,mark.x)*.51)*23./max(2.,-view.z);
      }`,
    fragmentShader:`varying vec4 ink;
      void main(){gl_FragColor=ink;}`
  })
  const whale=new T.Points(geo,mat),size=new T.Vector2()
  whale.onBeforeRender=r=>{
    r.getDrawingBufferSize(size)
    mat.uniforms.zoom.value=Math.min(size.x,size.y)/360
  }
  whale.name='tide-singer'
  whale.scale.setScalar(.84)
  v.root.add(whale)
  return whale
}

function bell(tint:number,light:number,detail:number){
  const s=new Shape()
  s.shell(0,0,16,[[0,.03,0],[.035,.98,light],[.19,.93,tint],[.54,.68,tint],[.7,.32,light],[.73,.01,light]])
  for(let j=0;j<12;j++){
    const a=j*tau/12,x=Math.sin(a),z=Math.cos(a)
    s.spar([x*.93,.04,z*.93],[x*.96,-.14,z*.96],.061,.016,tint,light,4)
    s.spar([x*.39,.6,z*.39],[x*.96,.088,z*.96],.017,.021,tint,light,3)
    if(!detail && j%2)continue
    let last:Point=[x*.73,.04,z*.73]
    for(let k=1;k<=10;k++){
      const q:Point=[x*(.74-.024*k)+.11*Math.sin(k+j),-k*(.171+.095*Math.sin(j)**2),z*.73]
      s.spar(last,q,.036-.002*k,.028-.002*k,tint,light,3)
      last=q
    }
  }
  return s.geometry()
}

export function ocean(v:Live,d:Depths){
  const whale=cetacean(v)
  // A single bell stays under the passenger for the full assisted arc.
  // A flat crown keeps its visual support coupled to the simulation.
  const ferry=new T.Mesh(bell(0x7241c9,0xabefff,v.detail),new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,opacity:.83,depthWrite:false,side:T.DoubleSide
  }))
  ferry.scale.set(.71,.42,.71)
  ferry.name='bell-ferry'
  v.root.add(ferry)
  const material=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{clock:v.clock},
    vertexShader:`
      uniform float clock;
      varying vec3 rgb;
      varying float opacity;
      void main(){
        vec3 p=position;
        float phase=clock*1.97+instanceMatrix[3].x;
        p.xz*=1.+.089*sin(phase)*smoothstep(-1.3,.4,p.y);
        p.x+=max(0.,-p.y)*.21*sin(p.y*2.4+phase);
        p.y+=.16*cos(phase);
        rgb=color;
        opacity=p.y<0.?.74:.84;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 rgb;varying float opacity;
      void main(){
        gl_FragColor=vec4(rgb,opacity);
        #include <colorspace_fragment>
      }`
  })
  const r=random(456)
  for(const purple of [false,true]){
    const n=purple?7:18
    const bells=new T.InstancedMesh(purple?bell(0xaf43d1,0xffbaff,v.detail):bell(0x2a97aa,0x98f5f4,0),material,n)
    for(let i=0;i<n;i++){
      const scale=purple?1.21+r()*.84:.27+r()*.54
      bells.setMatrixAt(i,new T.Matrix4().makeScale(scale,scale,scale).setPosition(
        purple?i*9-1:r()*60-3,purple?2.14+r()*1.2:1.15+r()*6.8,-5-r()*4.7))
    }
    v.root.add(bells)
  }
  for(const x of [2,15,28,42,52])v.stream([[x,7,-11],[x-4,5,-8],[x-3,2,-6],[x+1,1,-5],[x+6,2,-8]],.51,'aurora',0x58edee)
  return (closing:number)=>{
    const t=v.clock.value
    const p=d.run.player
    ferry.visible=d.airborne
    if(d.airborne){
      ferry.position.set(p.x,p.y-.31,p.z)
      const width=.71+.078*Math.sin(v.clock.value*5.4)
      ferry.scale.set(width,.42,width)
    }
    // On the last pair of calls, sound beside the bell, then lead the
    // moving rider. The whale is slaved to the flight, never its driver.
    const sing=d.airborne && d.progress>=2?Math.sin(d.ride*Math.PI):0
    const x=p.x+(d.finished?.44:d.airborne?2.76:2.2)
    whale.position.set(x+.48*sing+.65*Math.sin(t*.46)+closing*closing*4.15,
      4.49+p.y*.72-1.56*sing+.41*Math.cos(t*.51)+closing*1.06,-5.75+.86*Math.sin(t*.37))
    whale.rotation.set(.21,.2+.12*Math.sin(t*.62),.09+.12*Math.sin(t*.71)+closing*.19-.31*sing)
  }
}
