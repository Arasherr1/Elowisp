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
    float leaf=fleck(p*vec2(4.,6.))*.66+fleck(p*vec2(9.,13.))*.34;
    float canopy=sin(p.x*1.24+p.y*.79+t*.14)*.64+sin(p.y*1.72-p.x*.62+t*.11)*.41;
    float spot=canopy+(leaf-.5)*.79+(pattern()-.5)*.055;
    if(spot<-.62)c*=vec3(.57,.74,.93);
    else if(spot<-.09)c*=vec3(.79,.89,.97);
    else if(spot>.78)c*=vec3(1.13,1.07,.98);
    if(q.z>3.7)c*=mix(vec3(1.),vec3(.49,.62,.78),smoothstep(3.7,7.4,q.z));
    return c;
  }`

// Partition high-detail geometry by world section and depth. One material across
// the clusters means off-screen trees cost no vertices in a long level.
export class Grove {
  private parts=new Map<string,{xyz:number[],rgb:number[],indices:number[]}>()
  sun=1
  bed?:Riverbed
  readonly canopy=new Canopy()
  readonly p
  rand
  constructor(readonly id:number, readonly quality:0|1|2,readonly end:number,palette=palettes[id-1],seed=6173*id){
    this.p=palette
    this.rand=random(seed)
  }

  face(color:number,...pts:Point[]) {
    this.surface('plain',color,...pts)
  }

  // Tag the face in the fourth pigment byte. Never interpolate the tag
  // across materials, so vertices can be shared within a face only.
  surface(kind:'plain'|'bark'|'stone',color:number,...pts:Point[]){
    const tag=kind==='plain'?0:kind==='bark'?127:255
    const [x,,z]=pts[0]
    const key=z<-12?'ridge':(z<-5?'shore':z>5?'front':'path')+Math.floor(x/11)
    let part=this.parts.get(key)
    if(!part)this.parts.set(key,part={xyz:[],rgb:[],indices:[]})
    const start=part.xyz.length/3
    for(const v of pts){
      part.xyz.push(v[0],v[1],v[2])
      part.rgb.push(color>>16,color>>8&255,color&255,tag)
    }
    for(let i=1;i<pts.length-1;i++)part.indices.push(start,start+i,start+i+1)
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
        attribute vec4 pigment;
        uniform float time,gust;
        varying vec3 rgb,world;
        varying float surface;
        void main(){
          world=position;
          if(world.z>5.){
            float wave=sin(2.*time+world.x*2.+world.z*3.);
            world.x+=clamp(world.y+.48,0.,1.)*(.055*wave+.09*gust);
            world.y+=.011*wave;
          }
          rgb=pigment.rgb;
          surface=pigment.a;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
        }`,
      fragmentShader:bayer+(meadow?gladeLight:'')+`
        uniform float time;
        uniform vec3 haze;
        varying vec3 rgb,world;
        varying float surface;
        void main(){
          // Local pixel clusters. Bark runs mostly vertically. Bedding
          // tilts gently along rock shelves. Distance suppresses fine detail.
          vec2 p=world.xy+world.z*vec2(.61,.29);
          if(surface>.75) p=vec2(p.x*.36,p.y+p.x*.19);
          else if(surface>.25) p=vec2(p.x+.062*sin(p.y*2.+p.x),p.y*.21);
          float grain=fract(sin(dot(floor(p*9.),vec2(16.,37.)))*12567.);
          float value=grain+.07*pattern();
          float contrast=1.-.76*smoothstep(6.,15.,-world.z);
          vec3 c=rgb*(1.+contrast*(value<.17?-.11:value>.94?.09:0.));
          // Quantised side light, bedding seams and cool recesses. Texture
          // coordinates are tied to each plane, fading before the far shore.
          if(surface>.25 && world.z> -13.){
            vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
            float sun=dot(normal,vec3(-.63,.69,.36));
            float strata=sin(p.y*31.+1.3*sin(p.x*4.3)+grain);
            float fibre=sin(54.*p.x+sin(19.*p.y)*.54+grain);
            float vein=surface>.75?strata:fibre;
            float edge=step(.83,vein)*step(.37,grain);
            c*=1.+contrast*((sun<-.18?-.19:sun>.52?.14:0.)+.13*edge-.115*step(vein,-.87));
            if(world.y<-.25)c*=vec3(.76,.82,.91);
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
            if(surface>.25 && surface<.75 && seam>.57 && grain>.25)c*=vec3(1.17,1.21,1.19);
            c=mix(c,vec3(.05,.17,.2),mist);
          }`}
          gl_FragColor=vec4(c,1.);
        }`
    })
    for(const [key,{xyz,rgb,indices}] of this.parts){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geometry.setAttribute('pigment',new T.Uint8BufferAttribute(rgb,4,true))
      geometry.setIndex(indices)
      const mesh=new T.Mesh(geometry,material)
      mesh.name=key
      scene.add(mesh)
    }
    this.canopy.finish(scene,this.quality,this.p.sky[2])
    this.parts.clear()
  }
}
