import * as T from 'three'
import type { Live } from '../live'
import type { Depths } from '../../game/depths'
import { random } from '../art'
import { cell,pigments,rows } from './botany'

const ramps=[
  [[0x071729,0x114456,0x279c98,0x8ff9d7],[0x131435,0x3b3473,0x8164cb,0x91f3ff]],
  [[0x1e091d,0x631837,0xc42e50,0xff9491],[0x260f2c,0x651c51,0xae3a66,0xffbed2]],
  [[0x051e30,0x14526b,0x29a8a7,0xacfbe5],[0x191139,0x493674,0x9b63b8,0xfbb6db]]
]
let cache:Uint8Array|undefined

// A sheet of curled fronds. Each vertex carries the rooted end, a tilt
// and the palette. One indexed draw moves the whole understorey.
export function nursery(v:Live,d:Depths){
  const xyz:number[]=[],uv:number[]=[],seeds:number[]=[],index:number[]=[]
  const rng=random(61+d.kind)
  const tier=v.effects.tier
  const sea=d.kind===2,silk=d.kind===1
  const frond=sea?5:0,flower=silk?3:sea?6:2
  function plant(x:number,y:number,z:number,w:number,h:number,row:number,tint:number,brightness:number){
    const start=xyz.length/3
    const lean=.21*Math.sin(12.37*x+y),phase=x*2+13*z
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const a=i-1,t=j*.5,offset=a*w*.5
      xyz.push(x+offset+lean*t*w,y+h*t-lean*offset*t,z+w*(.21*t-.13*a*a+.18*lean*a))
      uv.push(i*.5,(row+t)/rows)
      seeds.push(t,phase,tint,brightness)
      if(i<2&&j<2){
        const p=start+j*3+i
        index.push(p,p+1,p+3,p+1,p+4,p+3)
      }
    }
  }
  // The hanging fringe and fan coral start below the top face. Keep
  // living plants behind the wings, tap targets and the secret lane.
  for(const land of d.run.level.lands){
    const {x,y,z,w,d:depth}=land
    const front=z+depth*.5
    for(let i=.21;i<w-.14;i+=.41+.58*rng()){
      const px=x-w*.5+i,s=.68+.5*rng()
      if(i<w*.47||i>w*.69||y>.7)plant(px,y-.09,front+.21,.9*s,-s*(.41+Math.min(1.4,y)*.42),4,Number(rng()>.44),.91)
      const pz=z-depth*.5+.14
      if(z< -3 || Math.abs(px-13)<1.36)continue
      plant(px,y-.065,pz,s*.92,s*(.52+.67*rng()),i%2<.47?flower:frond,Number(rng()>.69),.91)
      if(tier>0)plant(px-.14,y-.08,pz+.18,.71,.52,1,0,.72)
    }
    for(const side of [-1,1]){
      const px=x+side*(w*.5-.37)
      plant(px,y-.08,front-.17,.72,.56,1,0,.74)
      if(tier>1)plant(px-side*.16,y-.06,front-.19,.53,.42,flower,1,.89)
    }
  }
  // Rear groves grow out of the water and disappear into the ridge.
  // Island gaps retain a sightline over the entire 25-sample crossing.
  const sites=sea?[-4,-1,4.5,7,9.6,17,21,23,29,32,37,41,45,54,58]:
    silk?[-5,-2,5.4,8.4,10,16.6,21,23,29,33,36,40.4,45,48,53.5,59]:
    [-5,-1.6,5.7,8.7,10,17.4,21.3,31,34.4,37,45.7,54.5,58]
  for(const [i,x] of sites.entries()){
    const r=random(7435+i*97)
    const n=1+4*v.effects.background
    for(let j=0;j<n;j++){
      const back=j%3===0
      const z=back?-10-r()*2.3:-4.52-r()*1.73
      const size=(1+r()*1.94)*(back?1.73:.91)
      const row=sea&&j%5===2?7:j%5===0?flower:j%3===1?1:frond
      plant(x+3.16*(r()-.5),-.69,z,size*(sea?.72:1),size*(sea&&back?1.76:1),row,Number(j%4<2),back?.52:.73)
    }
  }
  for(let j=0;j<12+tier*5;j++){
    const x=-5+j*62/(12+tier*5)
    if(sea)plant(x,-1,-14-2*rng(),2+rng()*2,6+rng()*9,5,0,.34)
    else plant(x,8+rng()*5,-13.4-rng()*3,1.7+rng()*3,-3-rng()*4,4,j%2,.56)
  }
  // A dim, interrupted near bank supplies parallax at the very bottom
  // of portrait screens. The playable bank ends at z=2.7.
  for(const x of [-5,4.7,8.3,16.8,20,28.5,34.2,41.2,46,55]){
    for(let j=0;j<3+tier;j++)plant(x+rng()*2,-.84,7.75+rng(),1.4+rng(),1+rng()*.79,j%3?frond:flower,j%2,.42)
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
  const sheet=new T.DataTexture(cache??=pigments(),cell,cell*rows,T.RedFormat)
  sheet.minFilter=sheet.magFilter=T.NearestFilter
  sheet.needsUpdate=true
  const palette=ramps[d.kind].flat().map(c=>new T.Color(c).convertLinearToSRGB())
  const plants=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{clock:v.clock,enabled:v.enabled,star:v.star,sheet:{value:sheet},ramp:{value:palette},rise:v.rise},
    side:T.DoubleSide,
    vertexShader:`
      uniform vec3 star;
      uniform float clock,enabled,rise;
      varying vec2 st;
      varying vec3 pigment;
      attribute vec4 seed;
      void main(){
        vec3 p=position;
        float wave=sin(clock*.73+seed.y)+.39*sin(clock*1.4+p.y+seed.y*.76);
        float flex=seed.x*seed.x*enabled;
        p.x+=flex*.093*wave;
        p.z+=flex*.037*cos(seed.y+clock);
        float lamp=1.-smoothstep(.4,3.6,distance(star,p));
        float pulse=.69+.31*sin(seed.y+clock*1.65);
        pigment=vec3(seed.z,seed.w+.35*lamp,pulse+.28*rise);
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D sheet;
      uniform vec3 ramp[8];
      varying vec2 st;
      varying vec3 pigment;
      void main(){
        float t=texture2D(sheet,st).r;
        if(t<.06)discard;
        int i=pigment.x>.5?4:0;
        vec3 c=t<.38?mix(ramp[i],ramp[i+1],t<.17?.16:t<.29?.48:.9):
          t<.71?mix(ramp[i+1],ramp[i+2],t<.52?.31:t<.66?.72:.98):
          mix(ramp[i+2],ramp[i+3],t<.88?.52:pigment.z);
        gl_FragColor=vec4(c*pigment.y,1.);
      }`
  }))
  plants.name='nursery'
  v.root.add(plants)
}
