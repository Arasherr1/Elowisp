import * as T from 'three'
import { random } from '../art'
import type { Live } from '../live'
import type { Land } from '../../levels/types'
import { palettes } from './palette'

// One indexed sheet for the herb layer. 0 cuts the silhouette, 1–4 grade the
// leaves from understory to tip, 5–7 pick out the local flowers or frost.
const edge=80
export function sprays(){
  const data=new Uint8Array(edge*edge*8)
  for(let species=0;species<8;species++){
    const rand=random(451+species*97)
    const mark=(x:number,y:number,ink:number)=>{
      x=Math.round(x);y=Math.round(y)
      if(x>0&&x<79&&y>=0&&y<79)data[x+(y+species*edge)*edge]=ink*32
    }
    function leaf(x:number,y:number,u:number,v:number,r:number,tone:number){
      const mag=Math.hypot(u,v)||1
      for(let j=0;j<=Math.ceil(mag*1.6);j++){
        const t=j/Math.ceil(mag*1.6),w=Math.sin(t*Math.PI)*r
        for(let k=-Math.ceil(w);k<=Math.ceil(w);k++){
          const f=k+.24*r*Math.sin(t*5.)
          mark(x+u*t-v*f/mag,y+v*t+u*f/mag,k<0?tone:k===0?tone+2:tone+1)
        }
      }
    }
    const stems=species===2?9:species===4?4:6
    for(let i=0;i<stems;i++){
      const dir=i%2?1:-1,base=40+dir*rand()*9
      const height=29+rand()*35,arc=dir*(i+1)*.62
      if(species===5){
        leaf(base,0,dir*(6+rand()*24),height,3+rand()*5,i%3===0?5:2)
        continue
      }
      let x=base,y=0
      for(let j=0;j<height;j++){
        const t=j/height
        x=base+arc*(2*t+5*t*t)+Math.sin(t*3+i)*t*3
        y=j*(1-.033*i*t)
        mark(x-1,y,1)
        mark(x,y,j>height*.8?4:3)
        mark(x+1,y,2)
        if(j<6)continue
        if(species===0 && j%5===0){ // bracken
          for(const s of [-1,1])leaf(x,y,s*(10-7*t)+arc*t,4,1,1+(j>30?1:0))
        }else if(species===2 && j===9){ // reeds
          leaf(x,y,dir*rand()*17,12+rand()*22,1,2)
        }else if(species===3 && j%7===0){ // frost on boughs
          for(const s of [-1,1])leaf(x,y,s*13*(1-t)+arc*t,-3,1.5,j>22?5:1)
        }else if(species===6 && j%8===0){ // vine pendants
          leaf(x,y,(j%16?1:-1)*7,-8,2,2)
        }else if((species===1||species===7) && j%12===0){
          leaf(x,y,j%24?9:-9,5,2,1)
        }
      }
      if(species===2 || species===7){
        for(let j=0;j<12;j++){
          const u=x+j*arc*.14
          for(let k=-2;k<=2;k++)mark(u+k,y+j,k===-2?7:k>0?5:6)
          if(species===7 && j%2===0)leaf(u,y+j,j%4?4:-4,4,1,5)
        }
      }else if(species===1){
        for(let j=0;j<5;j++)leaf(x,y,Math.cos(j*1.257)*5,Math.sin(j*1.257)*5,1.4,5)
        for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)mark(x+k,y+j,7)
      }else if(species===4){ // bell caps, seams and hanging light
        for(let j=-10;j<=10;j++){
          const h=Math.sqrt(100-j*j)*.87
          for(let k=0;k<h;k++)mark(x+j,y+k,k===0||k>h-1?7:k<3?5:6)
          if(j%3===0)for(let k=1;k<5;k++)mark(x+j,y-k,5)
        }
      }
    }
  }
  return data
}
let indexed:Uint8Array|undefined

export function bankSprays(v:Live,stage:number,lands:Land[]){
  const rand=random(61603+stage)
  // Three habits for each route, including the deep winter banks.
  const habits=[[0,6,4],[2,0,1],[7,1,2],[1,6,0],[4,6,0],[5,4,5],[3,3,5],
    [6,7,1],[2,2,1],[7,0,7],[5,6,5],[3,7,3]][stage]
  const p=palettes[(stage||4)-1]
  const tone=[...p.grass,p.flowers[2],p.flowers[1],p.flowers[0]]
  if(stage===6||stage===11)tone.splice(4,3,0x6894c4,0xaeddec,0xe6ffff)
  if(!stage)tone.splice(4,3,0x4d334d,0x804661,0xd5879e)
  const placement:number[]=[],forms:number[]=[]
  const add=(x:number,y:number,z:number,r:number,kind:number)=>{
    placement.push(x,y,z,r)
    forms.push(kind,rand()-.5,rand()>.5?1:-1,rand())
  }
  for(const b of lands){
    if(b.stone||b.w<2.2)continue
    const {x,y,z,d,w}=b
    for(let i=0;i<Math.ceil(w*.72);i++){
      const cx=x+(rand()-.5)*(w-.6),size=.52+rand()*.51
      const h=habits[i%3],back=z-d*.48
      // Stand the taller sprays behind the gameplay plane. Cut back the
      // near verge, draping the remaining vines over the lip.
      add(cx,y,back,size,h)
      const count=Math.round(v.effects.vegetation*(2+2*rand()))
      for(let k=0;k<count;k++){
        const near=k%2===0,trail=near && i%3===1 && stage!==6 && stage!==11
        const r=size*(near?.25+.21*rand():.4+.53*rand())
        add(cx+(rand()-.5)*.66,y,near?z+d*.47+(trail?.21:0):back+.19*rand(),trail?-r*1.56:r,
          trail?6:habits[(i+k+1)%3])
      }
    }
  }
  if(!placement.length)return
  const texture=new T.DataTexture(indexed??=sprays(),edge,edge*8,T.RedFormat)
  texture.name='Verge herbarium'
  texture.needsUpdate=true
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('site',new T.InstancedBufferAttribute(Float32Array.from(placement),4))
  g.setAttribute('form',new T.InstancedBufferAttribute(Float32Array.from(forms),4))
  g.instanceCount=placement.length/4
  g.boundingSphere=new T.Box3().setFromBufferAttribute(g.attributes.site as T.BufferAttribute)
    .expandByScalar(2).getBoundingSphere(new T.Sphere())
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{clock:v.clock,star:v.star,wind:v.wind,enabled:v.enabled,atlas:{value:texture},
      palette:{value:tone.map(t=>new T.Color(t).convertLinearToSRGB())}},
    vertexShader:`
      attribute vec4 site,form;
      uniform float clock,wind,enabled;
      uniform vec3 star;
      varying vec2 tile;
      varying float vitality;
      void main(){
        float y=position.y;
        float phase=site.x*1.74+form.w*5.;
        float breeze=sin(phase+clock*1.7)*.063+.021*sin(phase*2.3+clock*4.1)+wind*.085;
        float open=1.-smoothstep(.5,3.6,distance(site.xyz,star));
        vec3 p=site.xyz+vec3(abs(site.w)*(position.x+y*(form.y*.3+breeze*enabled)),
          site.w*y*(1.+.12*open),abs(site.w)*(form.y*position.x+.2*y));
        tile=vec2(.5+position.x*form.z,(y+form.x)/8.);
        vitality=.76+.22*form.w+.23*open+.06*y+.07*enabled*sin(clock*1.4+phase);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform vec3 palette[7];
      varying vec2 tile;
      varying float vitality;
      void main(){
        int ink=int(texture2D(atlas,tile).r*7.97+.5);
        if(ink==0)discard;
        gl_FragColor=vec4(palette[ink-1]*vitality,1.);
      }`
  })
  const mesh=new T.Mesh(g,material)
  mesh.name='Herbarium'
  v.root.add(mesh)
}
