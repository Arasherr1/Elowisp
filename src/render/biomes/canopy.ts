import * as T from 'three'
import { random } from '../art'
import { breeze } from '../foliage'
import type { Detail } from '../quality'

// Eight little relief maps, shared by every species. Draw overlapping sprays
// from back to front, then pick out paired leaflets along their sunlit rims.
// The last two cells are pendant willow fronds. No lighting pass or alpha blend.
const width=96,height=72
export function foliageAtlas(){
  const bytes=new Uint8Array(width*height*8)
  for(let tile=0;tile<8;tile++){
    const rng=random(903+tile*217)
    const paint=(x:number,y:number,value:number)=>{
      x=Math.round(x);y=Math.round(y)
      if(x<1||x>=width-1||y<1||y>=height-1)return
      bytes[x+width*(y+height*tile)]=Math.max(1,Math.min(5,Math.round(value)))*48
    }
    const leaflet=(x:number,y:number,side:number,tone:number)=>{
      paint(x,y,tone)
      paint(x+side,y,tone)
      paint(x+side,y+1,tone)
      if(rng()>.4)paint(x+2*side,y+1,tone)
    }
    if(tile>=6){
      for(let j=0;j<6;j++){
        const x=21+j*10,lean=rng()*15-8,len=19+rng()*51
        for(let t=0;t<len;t++){
          const u=x+lean*t/len+Math.sin(t*.11+j)*3,v=height-2-t
          const tone=1+(j%3)*.62+Math.sin(t*.18)*.61
          paint(u,v,tone)
          if(rng()<.54){
            const side=t%2?-1:1
            for(let k=0;k<3+rng()*6;k++)leaflet(u+side*(k*.48+1),v-k,side,tone+1)
          }
        }
      }
      continue
    }
    // A deep core, a scalloped rim, then smaller clumps facing the light.
    for(let j=0;j<49;j++){
      const a=j*2.4+tile
      const r=j===0?0:j<20?.74+rng()*.21:Math.sqrt(rng())*.83
      const x=48+Math.cos(a)*r*34,y=35+Math.sin(a)*r*24
      const w=j===0?38:6+rng()*9,h=j===0?26:4+rng()*8
      const hue=1.69+(y-19)*.048+(x-44)*.009+rng()*.71-(j<20?.51:0)
      for(let u=-w;u<w;u++){
        const span=h*Math.sqrt(1-(u/w)**2)
        for(let v=-span;v<span;v++){
          const tone=hue+v/h*.81+u/w*.18
          if(Math.abs(v)>span-1 && rng()<.37)continue
          paint(x+u,y+v,tone)
        }
      }
      for(let k=0;k<32;k++){
        const angle=rng()*6.283,ratio=.68+rng()*.56
        const u=w*Math.cos(angle)*ratio,v=h*Math.sin(angle)*ratio
        leaflet(x+u,y+v,u>0?1:-1,hue+v/h*.97+rng()*.97-.34)
      }
    }
  }
  return bytes
}

let relief:Uint8Array|undefined
const sheets=new WeakMap<T.Group,T.DataTexture>()
function atlas(scene:T.Group){
  let map=sheets.get(scene)
  if(!map){
    relief??=foliageAtlas()
    map=new T.DataTexture(relief,width,height*8,T.RedFormat)
    map.magFilter=map.minFilter=T.NearestFilter
    map.needsUpdate=true
    sheets.set(scene,map)
  }
  return map
}

type Spray={x:number,y:number,z:number,w:number,h:number,tilt:number,slot:number,palette:number[],phase:number}
export class Canopy {
  private sectors=new Map<number,Spray[]>()
  add(x:number,y:number,z:number,w:number,h:number,palette:number[],pendant=false){
    const key=Math.floor(x/16)
    let list=this.sectors.get(key)
    if(!list)this.sectors.set(key,list=[])
    const phase=x*5.8+z*3.71+y*2.33
    const slot=pendant?6+Number(Math.sin(phase)>0):Math.floor(2.99+Math.cos(phase)*2.99)
    const tilt=(pendant?.055:.155)*Math.sin(phase)
    list.push({x,y,z,w,h,tilt,slot,palette,phase})
  }
  finish(scene:T.Group,quality:Detail,sky:number){
    if(!this.sectors.size)return
    const mat=new T.ShaderMaterial({
      uniforms:{...breeze,relief:{value:atlas(scene)},sky:{value:new T.Color(sky).convertLinearToSRGB()}},
      side:T.DoubleSide,
      vertexShader:`
        attribute vec3 base,low,mid,high,rim;
        attribute vec2 seed;
        uniform float time,gust,decorations;
        uniform vec3 sky;
        varying vec3 shade0,shade1,shade2,shade3,shade4;
        varying vec2 st;
        void main(){
          vec3 p=position;
          float phase=seed.y;
          bool hanging=seed.x>=6.;
          float wind=sin(time*1.14+phase)*.41+sin(time*.71+p.x*.91)*.59;
          float flex=decorations*(hanging?.065+.19*(1.-uv.y):.026+.039*uv.y);
          p.x+=flex*(wind+gust*.74);
          p.y+=flex*.23*sin(time*1.27+phase);
          float mist=.31*smoothstep(7.,25.,-p.z);
          float value=.942+.071*sin(phase*.61);
          vec3 air=sky*mist;
          shade0=mix(base*value,sky,mist);
          shade1=low*value*(1.-mist)+air;
          shade2=mid*value*(1.-mist)+air;
          shade3=high*value*(1.-mist)+air;
          shade4=rim*(1.-mist)+air;
          st=vec2(uv.x,(uv.y+seed.x)/8.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform sampler2D relief;
        varying vec3 shade0,shade1,shade2,shade3,shade4;
        varying vec2 st;
        void main(){
          float tone=texture2D(relief,st).r;
          if(tone<.09) discard;
          vec3 c=tone<.28?shade0:tone<.47?shade1:tone<.66?shade2:tone<.85?shade3:shade4;
          gl_FragColor=vec4(c,1.);
        }`
    })
    for(const sprays of this.sectors.values()){
      const geo=new T.BufferGeometry()
      const xyz:number[]=[],uv:number[]=[],seeds:number[]=[],indices:number[]=[]
      const shades=Array.from({length:5},()=>[] as number[])
      for(const {x,y,z,w,h,tilt,palette:p,slot,phase} of sprays){
        // Bend two rows of leaves around the bough, with the low edge nearer
        // the camera. A separate pivot at the top anchors hanging moss.
        // Narrow sprays and distant moss only need a central fold.
        const cols=quality===0 || w<1.1 || slot>=6?2:4
        const start=xyz.length/3
        for(let j=0;j<=2;j++)for(let i=0;i<=cols;i++){
          const u=2*i/cols-1,v=j-1
          const depth=slot>=6?0:w*(.46-.29*u*u-.16*v*v-.16*v)
          xyz.push(x+w*u,y+h*v+tilt*w*u,z+depth)
          uv.push(i/cols,j*.5)
          seeds.push(slot,phase)
          for(let k=0;k<5;k++){
            const c=p[Math.min(k,p.length-1)]
            shades[k].push(c>>16,c>>8&255,c&255)
          }
          if(i<cols && j<2){
            const a=start+j*(cols+1)+i,b=a+cols+1
            indices.push(a,a+1,b,a+1,b+1,b)
          }
        }
      }
      geo.setIndex(indices)
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,2))
      const names=['base','low','mid','high','rim']
      names.forEach((name,k)=>geo.setAttribute(name,new T.Uint8BufferAttribute(shades[k],3,true)))
      scene.add(new T.Mesh(geo,mat))
    }
    this.sectors.clear()
  }
}
