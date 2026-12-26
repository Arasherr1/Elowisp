import type { Riverbed } from './water'
import { Canopy } from './canopy'
import * as T from 'three'
import { bayer, random } from '../art'
import { breeze } from '../foliage'
import { palettes } from './palette'

export type Point=[number,number,number]
export const tau=Math.PI*2
export const polar=(x:number,y:number,z:number,a:number,r:number):Point=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r]

// A single world-space canopy pattern ties grass blades, rock faces, water
// and flowers together. Quantize the light after the grain to keep pixels sharp.
export const gladeLight=`
  float fleck(vec2 p){return fract(sin(dot(floor(p),vec2(16.,37.)))*12567.);}
  vec3 dapple(vec3 c, vec3 q, float t) {
    vec2 p=q.xz + vec2(-.58,.21)*q.y;
    float leaf=fleck(p*vec2(4.,6.))*.66+fleck(p*vec2(14.,21.))*.34;
    float canopy=sin(p.x*1.24+p.y*.79+t*.14)*.64+sin(p.y*1.72-p.x*.62+t*.11)*.41;
    float spot=canopy+(leaf-.5)*1.04+(pattern()-.5)*.12;
    if(spot<-.62)c*=vec3(.57,.74,.93);
    else if(spot<-.09)c*=vec3(.79,.89,.97);
    else if(spot>.78)c*=vec3(1.13,1.07,.98);
    if(q.z>3.7)c*=mix(vec3(1.),vec3(.49,.62,.78),smoothstep(3.7,7.4,q.z));
    return c;
  }`

// Partition high-detail geometry by world section and depth. One material across
// the clusters means off-screen trees cost no vertices in a long level.
export class Grove {
  private parts=new Map<string,{xyz:number[],rgb:number[]}>()
  bed?:Riverbed
  readonly canopy=new Canopy()
  readonly p
  readonly rand
  constructor(readonly id:number, readonly quality:0|1|2,readonly end:number,palette=palettes[id-1],seed=6173*id){
    this.p=palette
    this.rand=random(seed)
  }

  face(color:number,...pts:Point[]) {
    const [x,,z]=pts[0]
    const key=z<-12?'ridge':(z<-5?'shore':z>5?'front':'path')+Math.floor(x/11)
    let part=this.parts.get(key)
    if(!part)this.parts.set(key,part={xyz:[],rgb:[]})
    for(let i=1;i<pts.length-1;i++){
      for(const v of [pts[0],pts[i],pts[i+1]]){
        part.xyz.push(...v)
        part.rgb.push(color>>16,color>>8&255,color&255)
      }
    }
  }

  disk(x:number,y:number,z:number,w:number,d:number,color:number, upright=false) {
    this.face(color,...Array.from({length:8},(_,j):Point=>{
      const u=x+Math.cos(j*tau/8)*w,v=Math.sin(j*tau/8)*d
      return upright ? [u,y+v,z] : [u,y,z+v]
    }))
  }

  finish(scene:T.Group,meadow=false){
    const material=new T.ShaderMaterial({
      side:T.DoubleSide, uniforms:{...breeze,haze:{value:new T.Color(this.p.sky[2]).convertLinearToSRGB()}},
      vertexShader:`
        attribute vec3 pigment;
        uniform float time,gust;
        varying vec3 rgb,world;
        void main(){
          world=position;
          if(world.z>5.){
            float wave=sin(2.*time+world.x*2.+world.z*3.);
            world.x+=clamp(world.y+.48,0.,1.)*(.055*wave+.09*gust);
            world.y+=.011*wave;
          }
          rgb=pigment;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
        }`,
      fragmentShader:bayer+(meadow?gladeLight:'')+`
        uniform float time;
        uniform vec3 haze;
        varying vec3 rgb,world;
        void main(){
          vec2 p=world.xy+world.zx;
          float grain=fract(sin(dot(floor(p*13.),vec2(16.,37.)))*12567.);
          float value=grain+pattern()*.23;
          vec3 c=rgb*(value<.2?.94:value>1.09?1.06:1.);
          if(world.z< -7.){
            float leaf=sin(world.x*13.+world.y*9.)*sin(world.y*16.+world.z*5.);
            c=mix(c,rgb,.34);
            if(leaf+value>1.79)c*=vec3(1.19,1.11,.99);
            if(leaf+value<-.22)c*=vec3(.81,.88,.96);
          }
          if(world.z> -6. && world.y<.02){
            float shade=sin(world.x*.43+time*.18)+sin(world.z*.7-world.x*.61+time*.11);
            if(shade+value*.24< -1.15)c*=vec3(.83,.91,.97);
          }
          ${meadow?`
          if(world.z> -5.) c=dapple(c,world,time);
          else {
            // Cool, progressively quieter ridges. Break the sunlit canopy
            // into dithered bands, keeping the near shoreline in silhouette.
            float stripe=sin(world.x*1.12-world.y*.56+time*.057-world.z*.23);
            float ray=.073*step(.84,stripe+(pattern()-.5)*.13);
            float mist=.043+.34*smoothstep(9.,25.,-world.z);
            c=mix(c,haze*vec3(.89,.97,1.),mist+ray);
          }`:`
          if(world.z< -2.){
            float mist=.21*smoothstep(2.3,7.,-world.z);
            float seam=sin(world.x*29.+sin(world.y*2.4+world.z)*1.8);
            if(seam>.57 && grain>.25)c*=vec3(1.17,1.21,1.19);
            c=mix(c,vec3(.05,.17,.2),mist);
          }`}
          gl_FragColor=vec4(c,1.);
        }`
    })
    for(const [key,{xyz,rgb}] of this.parts){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geometry.setAttribute('pigment',new T.Uint8BufferAttribute(rgb,3,true))
      const mesh=new T.Mesh(geometry,material)
      mesh.name=key
      scene.add(mesh)
    }
    this.canopy.finish(scene,this.quality,this.p.sky[2])
    this.parts.clear()
  }
}
