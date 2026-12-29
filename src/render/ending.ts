import type { EmberDirector } from './depths/ember/director'
import { rebirth } from './depths/ember/camera'
import * as T from 'three'
import { realms } from '../levels/depths'
import { catalog } from '../levels/catalog'
import type { Run } from '../game/run'
import type { View } from '../game/camera'
import { bayer,random } from './art'

// Seeds spiral out of the carried light. At the last gate they travel back
// along the roots, up the trunk and out through the branches of the crown.
export function ending(run:Run,scene:T.Scene,camera:View,reduced:boolean,ember?:EmberDirector){
  if(ember)return rebirth(ember,camera,reduced)
  const final=!!run.level.puzzle?.heart
  const deep=run.level.journey==='depths'
  const entry=deep?realms[run.level.number-12]:catalog[run.level.number-1]
  const dawn=run.level.journey==='dawn'
  const duration=reduced?2.6:deep?4.8:final?15:dawn?5:2.6
  const start=camera.position.clone()
  const {player,exit}=run
  const from=new T.Vector3(player.x,player.y,player.z)
  const pitch=camera.rotation.x
  const destination=final
    ? new T.Vector3(exit.x,exit.y+19.9,exit.z+28.2)
    : deep?new T.Vector3(exit.x+.25,start.y+3.1,start.z+4.2)
    : new T.Vector3(exit.x+(dawn?1.43:0),start.y,start.z-1.5)
  // The last Song sends the singer back through the submerged arch.
  // Use absolute movie time so rotation and seeking cannot restart the turn.
  const singer=deep&&run.level.number===14?scene.getObjectByName('tide-singer'):undefined
  const age={value:0}
  const rand=random(901)
  const geometry=new T.BufferGeometry()
  const seeds=Array.from({length:reduced?34:final?560:85},()=>[rand(),rand(),rand()])
  geometry.setAttribute('position',new T.Float32BufferAttribute(seeds.flat(),3))
  const sparkles=new T.Points(geometry,new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    uniforms:{age,tint:{value:new T.Color(entry.color)},finale:{value:final&&!reduced}},
    vertexShader:`
      uniform float age;
      uniform bool finale;
      varying float glow;
      void main(){
        float a=position.x*6.283185,delay=position.z;
        float u=clamp((age-delay*.34)*1.75,0.,1.);
        float r=u*(1.+4.*position.y);
        vec3 p=vec3(r*sin(a+u*2.),1.2+u*(4.+5.*delay),r*cos(a+u*2.));
        if(finale){
          u=clamp((age-delay*.42)*2.,0.,1.);
          float canopy=smoothstep(.4,.9,u);
          r=.18+sin(u*3.14)*1.38+canopy*(1.5+8.*position.y);
          float w=a+u*6.;
          p=vec3(r*sin(w),1.55+u*(10.+5.*delay)+sin(a)*canopy*3.,-6.4*smoothstep(.0,.52,u)+r*.36*cos(w));
          p.y-=max(0.,age-.83)*18.;
        }
        glow=smoothstep(0.,.06,u)*(.72+.28*cos(62.*age+a))*(1.-smoothstep(.87,1.,age));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=(3.+position.y*10.)*glow;
      }`,
    fragmentShader:bayer+`
      uniform vec3 tint;
      varying float glow;
      void main(){
        vec2 q=abs(gl_PointCoord-.5)*2.;
        float v=max(q.x,q.y)+3.*min(q.x,q.y);
        if(v>1.2 && pattern()>max(0.,.42-length(q)*.41))discard;
        gl_FragColor=vec4(mix(tint,vec3(1.,.99,.73),v<.77?.96:.27),glow);
      }`
  }))
  sparkles.frustumCulled=false
  sparkles.position.copy(run.exit)
  scene.add(sparkles)
  return {duration,update(seconds:number){
    age.value=Math.min(1,seconds/duration)
    if(reduced)return false
    if(singer)singer.userData.farewell=age.value
    if(dawn){
      const step=T.MathUtils.smootherstep(seconds,0,2.35)
      player.facing.x=1
      player.x=T.MathUtils.lerp(from.x,exit.x+.93,step)
      player.z=T.MathUtils.lerp(from.z,.11,step)
      run.light.take(player)
    }
    const walking=final && seconds<3.4 || dawn && seconds<2.35
    if(final){
      const walk=T.MathUtils.smootherstep(seconds,0,3.4)
      player.facing.x=1
      player.x=T.MathUtils.lerp(from.x,exit.x-1.35,walk)
      player.y=T.MathUtils.lerp(from.y,exit.y,walk)
      player.z=T.MathUtils.lerp(from.z,exit.z,walk)
    }
    const u=T.MathUtils.smootherstep(age.value,0,.73)
    camera.position.lerpVectors(start,destination,u)
    if(deep)camera.rotation.x=T.MathUtils.lerp(pitch,T.MathUtils.degToRad(-17),u)
    if(final)camera.rotation.x=T.MathUtils.lerp(pitch,T.MathUtils.degToRad(-15),u)
    return walking
  }}
}
