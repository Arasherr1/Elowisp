import * as T from 'three'
import type { Depths } from '../../../game/depths'
import { random } from '../../art'
import type { Live } from '../../live'
import { giftFeather } from '../fire'
import { closeUpTime,landingTime,releaseTime } from './feather'
import { flight,still } from './flight'
import type { EmberDirector } from './director'

// Bake the time of passage into a ribbon. No history buffers or camera
// feedback, so a held frame, a seek and a normal playthrough agree.
function wake(d:EmberDirector){
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[],p=still()
  const rate=14+6*d.tier
  for(let i=0;i<=14*rate;i++){
    const t=9+i/rate
    flight(t,p)
    for(const edge of [-1,1]){
      xyz.push(p.x,p.y-.23+edge*.135,p.z)
      uv.push(t,edge)
    }
    const j=2*i
    if(i)indices.push(j-2,j-1,j,j-1,j+1,j)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  const ribbon=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{age:d.age},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec2 path;
      void main(){
        path=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 path;
      uniform float age;
      void main(){
        float k=age-path.x;
        float tail=mix(1.45,3.6,smoothstep(14.,17.,age));
        float power=smoothstep(.1,.45,k)*(1.-smoothstep(.25,tail,k));
        power*=1.-smoothstep(21.,23.,age);
        float fil=abs(path.y+.29*sin(path.x*7.)-.12*sin(path.x*15.));
        if(power<.05||fil>power)discard;
        vec3 c=fil<.17?vec3(1.,.95,.61):fil<.41?vec3(1.,.69,.17):vec3(1.,.32,.07);
        gl_FragColor=vec4(c,floor(power*8.)*.115);
      }`
  }))
  ribbon.material.forceSinglePass=true
  return ribbon
}

function embers(d:EmberDirector){
  const r=random(1154),n=[80,170,310,480][d.tier],g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from({length:n*3},r),3))
  const zoom={value:1},size=new T.Vector2()
  const points=new T.Points(g,new T.ShaderMaterial({
    uniforms:{age:d.age,bird:d.power.bird,zoom},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float age,zoom;
      uniform vec3 bird;
      varying vec3 plume;
      void main(){
        float a=position.x*6.283,seed=position.y,id=position.z;
        float t=age-seed*.4,k=fract(id+.39*t);
        vec3 p;
        float feather=age<22.?step(.91,id):0.;
        float fade=1.;
        if(age<9.5){
          float u=clamp((t-7.16)*.61,0.,1.);
          float ring=(1.-smoothstep(4.3,7.35,t))*(1.8+seed)+.74+u*(3.+seed);
          float theta=a+1.87*t;
          p=vec3(50.5+sin(theta)*ring,4.3+3.35*k+u*seed*4.,-3.26+cos(theta)*ring);
          fade=smoothstep(2.,5.,age)*(1.-smoothstep(8.,9.5,age));
        }else if(age<28.){
          p=bird+vec3(sin(a)*k*3.,-k*(2.+5.*seed),cos(a)*k*3.);
          fade=smoothstep(9.5,11.,t)*(1.-smoothstep(21.7,23.8,t));
        }else{
          p=vec3(50.5+12.*sin(a)+sin(t*2.+seed*7.),2.+15.*(1.-k),-15.*seed);
          fade=smoothstep(28.,31.,t);
        }
        plume=vec3(feather,fade*min(1.,5.*min(k,1.-k)),a+age*1.3);
        vec4 cam=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*cam;
        gl_PointSize=clamp(zoom*(1.5+2.45*id+feather*9.)*16./max(1.,-cam.z),1.,44.);
      }`,
    fragmentShader:`
      varying vec3 plume;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float a=plume.z;
        q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
        q.x+=plume.x*(q.y*q.y-.05);
        if(plume.y<.06 || abs(q.x)*(1.+plume.x*2.)+abs(q.y)>.47)discard;
        gl_FragColor=vec4(q.x<.015?vec3(1.,.91,.58):vec3(1.,.49,.055),plume.y);
      }`
  }))
  points.frustumCulled=false
  points.onBeforeRender=r=>{r.getDrawingBufferSize(size);zoom.value=Math.min(size.x,size.y)/360}
  return points
}

// A world-space corona behind the guardian. The exposed ribs are
// brightest as the plumage turns to soot, then open with the wings.
function corona(d:EmberDirector){
  const mesh=new T.Mesh(new T.PlaneGeometry(11,11),new T.ShaderMaterial({
    uniforms:{age:d.age},depthWrite:false,transparent:true,
    vertexShader:`
      varying vec2 q;
      void main(){
        q=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 q;
      uniform float age;
      void main(){
        float t=smoothstep(7.,8.6,age);
        float a=atan(q.y,q.x);
        float r=length(q);
        float rays=pow(max(0.,cos(24.*a)),8.);
        float border=.347+.48*t;
        float edge=abs(r-border);
        float halo=1.-smoothstep(.04,border+.124,r);
        float crest=1.-smoothstep(.0,.23,edge);
        float l=halo*.87+crest*(.28+.51*rays)+.23*(1.-step(.009,edge));
        float k=smoothstep(4.5,6.4,age)*(1.-smoothstep(7.58,9.35,age));
        if(l<.046)discard;
        vec3 c=mix(vec3(.96,.19,.055),vec3(1.,.86,.36),floor(10.*l)*.105);
        gl_FragColor=vec4(c,k*floor(l*19.)/19.);
      }`
  }))
  mesh.position.set(50.5,6.16,-5.45)
  mesh.name='Ash eclipse'
  return mesh
}

export function ritual(v:Live,d:Depths,director:EmberDirector){
  const feather=giftFeather(director.tier),trail=wake(director),ash=embers(director),halo=corona(director)
  v.root.add(feather,trail,ash,halo)
  v.dust(470,[26,-.4,-3.6],[57,11,10],0xffab53,'ember',.8)
  return ()=>{
    const {calm,age:{value:t},power,fall:u}=director
    const delta=power.contact.value
    halo.visible=!calm && t>4.5 && t<9.35
    trail.visible=!calm && t>9 && t<23
    ash.visible=!calm && (t>2 && t<24 || t>28 && t<closeUpTime)
    feather.visible=delta>(calm?-1.84:releaseTime-landingTime) && delta<1.19
    if(feather.visible){
      const {smoothstep:S}=T.MathUtils
      feather.position.copy(power.quill.value)
      const drift=calm?0:Math.sin(u*Math.PI)
      feather.rotation.set(-1.46*S(u,.68,1),.21+drift*.45*Math.sin(6*u)+1.18*S(u,.73,1),
        -.21+.7*S(u,.6,1)+drift*.73*Math.cos(u*8.6),'YXZ')
      feather.scale.setScalar((calm?1.54:1)*S(u,0,.028)*(1-S(delta,.87,1.19)))
      feather.material.uniforms.light.value.set(.39+.17*S(u,.59,.98),S(delta,.04,1.13),0,0)
    }
  }
}
