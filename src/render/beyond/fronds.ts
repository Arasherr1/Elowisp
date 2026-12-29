import * as T from 'three'
import { herbarium,plants,tileW,tileH,type Plant } from './herbarium'
import type { Point } from '../obstacles/carving'

const pigments:Record<Plant,number[]>={
  fern:[0x123c3e,0x155949,0x2b8661,0x7bbb63,0xbbdb80],
  shield:[0x0c3841,0x145451,0x207965,0x46a873,0x8fd58c],
  ginger:[0x455139,0x8e3847,0xcf5152,0xf88a58,0xffc479],
  ivy:[0x113843,0x15564a,0x388158,0x90ae52,0xd0cb76],
  ginkgo:[0x602b36,0xa84420,0xe77923,0xffba37,0xffe984],
  pennant:[0x59322a,0x98462a,0xdd7421,0xffbc3b,0xfff292],
  iris:[0x24264b,0x464073,0x7473ad,0xa9a2eb,0xc9e3ff],
  fan:[0x0d2537,0x1c4062,0x357499,0x659db3,0x9ececc],
}

let cache:Uint8Array|undefined
function paintedAtlas(){
  if(cache)return cache
  const inks=herbarium()
  const data=new Uint8Array(inks.length*4)
  for(let i=0;i<inks.length;i++){
    if(!inks[i])continue
    const species=plants[Math.floor(i/tileW)%plants.length]
    const color=pigments[species][inks[i]-1]
    data[4*i]=color>>16
    data[4*i+1]=(color>>8)&255
    data[4*i+2]=color&255
    data[4*i+3]=255
  }
  return cache=data
}

// One scene-local material. Each patch is an indexed folded ribbon with
// its own radius for frustum culling. The growing tips move in the GPU.
export class Fronds {
  private clock={value:0}
  private life={value:0}
  private motion={value:1}
  private material:T.ShaderMaterial
  constructor(){
    const atlas=new T.DataTexture(paintedAtlas(),tileW*plants.length,tileH)
    atlas.minFilter=atlas.magFilter=T.NearestFilter
    atlas.needsUpdate=true
    this.material=new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:{clock:this.clock,motion:this.motion,life:this.life,atlas:{value:atlas}},
      vertexShader:`
        uniform float clock,motion,life;
        attribute vec3 variety;
        varying vec2 sampleAt;
        varying vec3 light;
        void main(){
          float phase=variety.y, v=uv.y;
          vec3 p=position;
          float curl=sin(phase+v*2.1+clock*1.18);
          float breeze=sin(phase*.56+clock*.61);
          p.x+=v*v*(.04*curl+.095*breeze)*motion;
          p.z+=v*.05*sin(phase*3.+clock*2.3)*motion;
          vec4 model=instanceMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*modelViewMatrix*model;
          float shade=variety.z*(.84+.16*v+.055*motion*curl);
          light=vec3(shade)+life*vec3(.16,.1,.045);
          sampleAt=vec2((variety.x+uv.x)/8.,v);
        }`,
      fragmentShader:`
        uniform sampler2D atlas;
        varying vec2 sampleAt;
        varying vec3 light;
        void main(){
          vec4 pigment=texture2D(atlas,sampleAt);
          if(pigment.a<.5)discard;
          gl_FragColor=vec4(pigment.rgb*light,1.);
        }`
    })
  }
  tick(t:number,reduced:boolean,life=0){
    this.motion.value=reduced?0:1
    this.clock.value=reduced?0:t
    this.life.value=life
  }

  patch(parent:T.Object3D,name:string,paint:(plant:(species:Plant,root:Point,width:number,height:number,
    lean:number,yaw:number,value?:number)=>void)=>void){
    const instances:T.Matrix4[]=[],varieties:number[]=[]
    const dir=new T.Euler()
    paint((species,root,width,height,lean,yaw,value=1)=>{
      dir.set(-.14,yaw,-lean,'YZX')
      const matrix=new T.Matrix4().makeRotationFromEuler(dir)
      matrix.scale(new T.Vector3(width,height,width))
      matrix.setPosition(...root)
      instances.push(matrix)
      varieties.push(plants.indexOf(species),root[0]*4.2+root[1]+lean*2.58+root[2],value)
    })
    if(!instances.length)return
    const geo=new T.PlaneGeometry(1,1,2,3)
    const {position,uv}=geo.attributes
    for(let i=0;i<position.count;i++){
      const v=uv.getY(i)
      position.setY(i,v)
      position.setZ(i,.21*Math.sin(v*Math.PI)-.29*Math.abs(position.getX(i)))
    }
    geo.setAttribute('variety',new T.InstancedBufferAttribute(new Float32Array(varieties),3))
    const mesh=new T.InstancedMesh(geo,this.material,instances.length)
    instances.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
    mesh.computeBoundingSphere()
    mesh.boundingSphere!.radius+=.6
    mesh.name=name
    parent.add(mesh)
  }
}
