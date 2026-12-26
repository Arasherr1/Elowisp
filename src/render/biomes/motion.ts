import * as T from 'three'
import { breeze } from '../foliage'
import { bayer,random } from '../art'
import type { Light } from './background/materials'
import type { Profile } from './background/profiles'
import { Grove } from './mesh'

// Distant birds bank in groups of three. Close butterflies skim the reeds.
export function fauna(g:Grove,scene:T.Group,light:Light,life:Profile['life']){
  const rand=random(4412)
  const vertices:number[]=[], origins:number[]=[], colors:number[]=[]
  const nocturnal=life==='spores'||life==='moths'||light.stage.value===7
  const fliers=Math.ceil(g.end/3)
  for(let i=0;i<fliers;i++){
    const near=i%4===0 || (nocturnal && i%3===1)
    const moth=life==='moths' && !near
    const x=near?rand()*g.end:Math.floor(i/4)*14+(i%4)*.86
    const y=near?.16+rand()*1.27:moth?3.7+rand()*3:life==='herons'?3.2+rand():7.15+rand()+Math.floor(i/4)%2*1.44
    const z=near?(-7.4+rand()*.45):-14
    const tint=near || nocturnal?g.p.flowers[i%3]:life==='herons'?0x1a434d:g.p.mountains[2]
    for(const side of [-1,1]){
      const wing=near?.19:nocturnal?.135:.34
      const pts=[[0,0],[wing*side,wing*.3],[wing*side*.58,-wing*.11],
        [0,0],[wing*side*.58,-wing*.11],[0,-wing*.4]]
      for(const [u,v] of pts){
        vertices.push(u,v,near?1:0)
        origins.push(x,y,z)
        colors.push(tint>>16,tint>>8&255,tint&255)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('pivot',new T.Float32BufferAttribute(origins,3))
  geo.setAttribute('tint',new T.Uint8BufferAttribute(colors,3,true))
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:light,
    vertexShader:`
      uniform float time, progress, decorations;
      uniform int stage;
      attribute vec3 pivot,tint;
      varying vec3 rgb;
      void main(){
        bool closeUp=position.z>.5;
        float cycle=time*(closeUp || stage==3?12.:3.6)+pivot.x;
        float beat=sin(cycle);
        vec3 pos=pivot+vec3(position.xy,0.);
        pos.y+=abs(position.x)*beat+.29*sin(cycle*.17);
        if(closeUp){
          pos.x+=sin(time*1.16+pivot.x)*.74;
          pos.z+=.42*cos(time*.94+pivot.y);
        }else pos.x+=sin(time*.16+pivot.z+pivot.y*.09)*5.;
        if(stage==3 && !closeUp)pos.y+=1.6*progress;
        if(!closeUp && decorations<.5) pos.y=-20.;
        rgb=tint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`varying vec3 rgb; void main(){gl_FragColor=vec4(rgb,1.);}`
  })
  const birds=new T.Mesh(geo,mat)
  birds.frustumCulled=false
  scene.add(birds)
}

export function weather(g:Grove,scene:T.Group,light:Light,life:Profile['life']){
  const rand=random(863)
  const weather=life==='snow', autumn=light.stage.value===7
  const count=Math.round((weather?24:6)*g.end*(g.quality===2?1:.52))
  const rain=Array.from({length:count},()=>new T.Vector3(rand()*(g.end+20)-10,rand()*18,rand()*14-10))
  const geo=new T.BufferGeometry().setFromPoints(rain)
  const shader=new T.ShaderMaterial({
    uniforms:{...light,color:{value:new T.Color(g.p.flowers[0]).convertLinearToSRGB()}},
    transparent:true, depthWrite:false,
    vertexShader:`
      varying float power;
      ${autumn?'varying float turn;':''}
      uniform float time,gust,progress,decorations;
      uniform int stage;
      void main(){
        float id=float(gl_VertexID);
        float phase=time*(.48+.25*sin(id))+id;
        vec3 p=position;
        p.x+=1.3*sin(phase)+gust*.15;
        p.y=mod(p.y+${weather?'-time*1.35':'time*.36'}+.26*cos(phase),18.);
        ${autumn?`
        turn=0.;
        if(mod(id,5.)==0.){
          p.y=mod(position.y-time*.79,18.);
          p.z=min(p.z,-1.4);
          turn=.65+.29*cos(phase*3.);
        }`:''}
        p.z+=.39*cos(phase*.73);
        if(stage==2){
          p.y=mod(position.y+time*.29+progress*3.3,10.);
          p.x+=gust*.63;
          p.z=min(-6.,position.z);
        }
        power=decorations*(.58+.34*cos(id*.6+time));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=(${weather?'4.5':'6.5'}+sin(id)*1.9)*power;
        ${autumn?'if(turn>0.)gl_PointSize=5.+turn*3.;':''}
      }`,
    fragmentShader:bayer+`
      varying float power;
      ${autumn?'varying float turn;':''}
      uniform vec3 color;
      void main(){
        if(power<.01)discard;
        ${autumn?`
        if(turn>0.){
          vec2 q=gl_PointCoord-.5;
          if(abs(q.x+.6*q.y)/turn+abs(q.y)>.44)discard;
          gl_FragColor=vec4(q.x>0.?vec3(1.,.78,.27):vec3(.88,.42,.13),.82);
          return;
        }`:''}
        float r=distance(gl_PointCoord,vec2(.5))*2.;
        if(r>1. || (r>.38 && pattern()>power*(1.-r)))discard;
        gl_FragColor=vec4(color,power);
      }`
  })
  scene.add(new T.Points(geo,shader))
}

// Golden oat tassels bend at their base, following the very same gust as a throw.
export function barley(g:Grove,scene:T.Group){
  const rand=random(150)
  const blade=new T.BufferGeometry()
  blade.setAttribute('position',new T.Float32BufferAttribute([
    -.022,0,0, .022,0,0, .024,.69,0, -.022,0,0, .024,.69,0, -.027,.69,0,
    0,.56,0, .077,.82,0, .019,1.,0, 0,.56,0, -.063,.76,0, .019,1.,0
  ],3))
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:breeze,
    vertexShader:`
      uniform float time,gust; varying float hue;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        float wave=sin(p.x*2.3+p.z*1.6-time*3.);
        float flex=position.y*position.y;
        p.x+=flex*(.16+.17*wave+gust*.24);
        p.y-=abs(gust)*.11*flex;
        hue=position.y+wave*.23+instanceColor.r*.22;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`varying float hue;
      void main(){
        vec3 c=hue<.67?vec3(109,124,56):hue<1.?vec3(212,168,60):vec3(255,228,138);
        gl_FragColor=vec4(c/255.,1.);
      }`
  })
  for(let x=-11;x<g.end+10;x+=11){
    const blades=new T.InstancedMesh(blade,mat,280+g.quality*212)
    const pose=new T.Object3D()
    for(let i=0;i<blades.count;i++){
      const u=x+rand()*11
      pose.position.set(u,-.52,-7.89+rand()*.64)
      pose.scale.set(.63+rand()*.77,.46+rand()*.73+.21*Math.sin(u*2.1),1)
      pose.updateMatrix()
      blades.setMatrixAt(i,pose.matrix)
      blades.setColorAt(i,new T.Color().setScalar(rand()))
    }
    scene.add(blades)
  }
}
