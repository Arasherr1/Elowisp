import * as T from 'three'
import { bayer, random } from '../art'
import { breeze } from '../foliage'
import { palettes } from './palette'

export type Point=[number,number,number]
export const tau=Math.PI*2
export const polar=(x:number,y:number,z:number,a:number,r:number):Point=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r]

// Partition high-detail geometry by world section and depth. One material across
// the clusters means off-screen trees cost no vertices in a long level.
export class Grove {
  private parts=new Map<string,{xyz:number[],rgb:number[]}>()
  readonly p
  readonly rand
  constructor(readonly id:number, readonly quality:0|1|2,readonly end:number){
    this.p=palettes[id-1]
    this.rand=random(6173*id)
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

  finish(scene:T.Group){
    const material=new T.ShaderMaterial({
      side:T.DoubleSide, uniforms:breeze,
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
      fragmentShader:bayer+`
        uniform float time;
        varying vec3 rgb,world;
        void main(){
          vec2 p=world.xy+world.zx;
          float grain=fract(sin(dot(floor(p*13.),vec2(16.,37.)))*12567.);
          float value=grain+pattern()*.49;
          vec3 c=rgb*(value<.27?.91:value>1.25?1.08:1.);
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
    this.parts.clear()
  }
}
