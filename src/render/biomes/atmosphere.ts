import * as T from 'three'
import { bayer,random } from '../art'
import { breeze } from '../foliage'
import type { Detail } from '../quality'
import { palettes } from './palette'

// An illuminated volume behind the path, between the playable bank and the
// tree line. The foreground occludes it normally, including elevated paths.
export function atmosphere(scene:T.Object3D,level:number,detail:Detail,length:number,dawn?:{value:number}){
  const home=level===0
  const palette=palettes[home?3:level-1]
  const night=home || level===4 || level===8 || level>=14
  const cave=level===5 || level===10
  const ice=level===6 || level===11
  const left=home?-length/2:-10,right=home?length/2:length+10
  const front=home?-2.12:-6.52
  const tone=level===12?0x8cc1c5:level>=14?0x989ee2:home?0x6ccebe:night?0x8adaca:cave?0x9866da:ice?0xc7e7ff:level===3?0xff9e90:0xffe7ae
  const tint=new T.Color(tone).convertLinearToSRGB()
  if(detail){
    const haze=new T.Mesh(new T.PlaneGeometry(right-left,16),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{...breeze,tint:{value:tint},sunrise:dawn??{value:0},strength:{value:night?.17:cave?.145:.107}},
      vertexShader:`varying vec2 p;
        void main(){
          p=(modelMatrix*vec4(position,1.)).xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:bayer+`
        uniform vec3 tint;
        uniform float time,strength,decorations,sunrise;
        varying vec2 p;
        void main(){
          if(decorations<.5)discard;
          float t=time*.081;
          float ray=p.x-.49*p.y+sin(t)*.22;
          float shafts=sin(ray*.85)+.37*cos(ray*3.1)+.18*sin(ray*8.3);
          float ribbon=sin(p.x*.73+t)+.5*sin(p.x*1.71-t);
          float low=1.-smoothstep(.17,1.71,abs(p.y-.78-ribbon*.38));
          float high=1.-smoothstep(.12,.86,abs(p.y-2.35+.31*sin(.88*p.x-t)));
          float light=.61*smoothstep(.74,1.21,shafts)+.22*step(1.13,shafts);
          float weight=(light+.83*low+.22*high)*smoothstep(-.56,.51,p.y)*(1.-smoothstep(4.,11.,p.y));
          float alpha=floor(5.*weight+pattern()*.58)*.2*strength;
          if(alpha<.01)discard;
          gl_FragColor=vec4(mix(tint,vec3(1.,.74,.42),sunrise),alpha);
        }`
    }))
    haze.position.set((left+right)*.5,6,front)
    haze.renderOrder=-2
    scene.add(haze)
  }

  if(!detail || cave || ice)return
  // A few leaves settle on the stream while others flutter behind the
  // players. Use the same wind as the grass, without advancing simulation.
  const rng=random(466+level),xyz:number[]=[],rgb:number[]=[]
  for(let x=left;x<right;x+=.68+1.81*rng()){
    const drift=!home && (level===1||level===8) && rng()<.43
    const mote=night && !drift && rng()<.51
    const gold=home && Math.abs(x)<7
    const c=mote?0x95ebd8:gold?0xf3b94f:palette.trees[rng()<.5?3:4]
    xyz.push(x,drift?-1:mote?2:1,drift?2.8+rng()*2.3:front+.27+rng())
    rgb.push(c>>16,c>>8&255,c&255)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('tint',new T.Uint8BufferAttribute(rgb,3,true))
  const leaves=new T.Points(geo,new T.ShaderMaterial({
    uniforms:breeze,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 tint;
      uniform float time,gust,decorations;
      varying float tilt,fade,kind;
      varying vec3 col;
      void main(){
        kind=position.y;
        float id=float(gl_VertexID)*2.4;
        float t=time*(.72+.16*cos(id));
        float u=fract(t*.117+id);
        float a=u*6.28+id;
        vec3 p=position;
        p.x+=sin(a)*.61+gust*.19;
        p.y=7.-7.3*u;
        if(kind<0.){
          p.x+=u*4.;
          p.y=-.528+.018*sin(a*5.);
          p.z+=.26*cos(a);
        }
        if(kind>1.5)p.y=.52+4.1*u;
        tilt=sin(a*3.);
        col=tint;
        fade=decorations*min(1.,5.*min(u,1.-u));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=kind<0.?7.:kind>1.5?4.:5.;
      }`,
    fragmentShader:`
      varying float tilt,fade,kind;
      varying vec3 col;
      void main(){
        vec2 q=gl_PointCoord-.5;
        if(kind>1.5){
          float d=length(q);
          if(d>.5)discard;
          gl_FragColor=vec4(col,fade*(d<.22?1.:.28));
          return;
        }
        float k=q.y+tilt*q.x*.76;
        if(abs(q.x)+abs(k)*1.6>.49)discard;
        gl_FragColor=vec4(col*(k<0.?1.:.67),.86*fade);
      }`
  }))
  leaves.frustumCulled=false
  scene.add(leaves)
}
