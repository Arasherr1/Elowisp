import { cup } from './models/blossom'
import { blend } from './biomes/palette'
import { Grove } from './biomes/mesh'
import { plant } from './biomes/plants'
import type { GardenVisit } from '../game/home'
import {catalog} from '../levels/catalog'
import * as T from 'three'
import { active, spots } from '../game/home'
import type { SaveData } from '../game/save'
import { bayer,random } from './art'
import { tuning } from '../game/tuning'
import { breeze } from './foliage'

type Point = [number,number,number]
const tau = 2*Math.PI

export function garden(data:SaveData) {
  const root=new T.Group()
  if(!data.flowers.length)return root
  const rand=random(127)
  const vertices:number[]=[],colors:number[]=[]
  const lights:number[]=[],hues:number[]=[],sizes:number[]=[]
  function glow(x:number,y:number,z:number,size:number,color:number){
    lights.push(x,y,z)
    sizes.push(size)
    hues.push(color>>16,(color>>8)&255,color&255)
  }
  function face(color:number,...points:Point[]){
    for(let i=1;i<points.length-1;i++){
      for(const p of [points[0],points[i],points[i+1]]){
        vertices.push(...p)
        colors.push(color>>16,(color>>8)&255,color&255)
      }
    }
  }

  function sigil(x:number,z:number,r:number,awake:boolean){
    const at=(a:number,d:number):Point=>[x+Math.sin(a)*d,.115,z+Math.cos(a)*d]
    for(let i=0;i<8;i++){
      const a=tau*i/8
      face(awake?0xfced9b:0x77bba6,at(a-.33,r),at(a+.33,r),at(a+.33,r-.044),at(a-.33,r-.044))
      const tip=at(a,r+.118)
      face(awake?0xfff9b8:0xbcf3da,at(a-.084,r),tip,at(a+.084,r),at(a,r-.08))
      if(awake)glow(...tip,.41,0xfde386)
      face(awake?0x78bb88:0x2c7262,at(a-.19,r-.047),at(a-.026,r-.184),at(a+.19,r-.047))
    }
  }

  // Pierced lantern cages leave room for the planted bloom. Their light
  // persists as a smaller blue seed after the flower is moved.
  function lantern(x:number,z:number,planted:boolean){
    const q=(a:number,r:number,h:number):Point=>[x+r*Math.cos(a),h,z+r*Math.sin(a)]
    for(let i=0;i<8;i++){
      const a=tau*i/8,b=tau*(i+1)/8
      face(i%2?0x663e43:0x996048,q(a,.29,.042),q(b,.29,.042),q(b,.25,.21),q(a,.25,.21))
      face(0xe4b96c,q(a,.25,.21),q(b,.25,.21),q(b,.17,.246),q(a,.17,.246))
      if(i%2)continue
      const tip=q(a,.34,.714)
      face(0x32796b,q(a-.276,.25,.18),q(a,.49,.42),tip)
      face(0x89c078,q(a,.49,.42),q(a+.276,.25,.18),tip)
      face(planted?0xffd089:0x97fcf0,q(a,.41,.58),q(a-.137,.405,.55),tip,q(a+.137,.405,.55))
    }
  }

  function sprout(x:number,z:number){
    for(const s of [-1,1]){
      const base:Point=[x,.05,z],tip:Point=[x+s*.54,.49,z-.032]
      const ridge:Point=[x+s*.23,.36,z]
      const shoulder:Point=[x+s*.28,.27,z+.21]
      face(0x35826a,base,ridge,tip,shoulder)
      face(0x76ba65,base,ridge,tip,[x+s*.23,.23,z-.25])
      face(0xb4e97b,ridge,tip,[x+s*.22,.328,z+.043])
    }
  }

  function bloom(x:number,y:number,z:number,palette:number[]){
    face(0xaccf6c,[x-.047,y-.37,z],[x+.047,y-.37,z],[x,y+.02,z])
    const [tint,cream]=palette
    cup(face,x,y,z,.425,.25,[blend(tint,0x52203e,.39),tint,blend(tint,cream,.5)],8)
    cup(face,x,y+.075,z,.25,.239,[tint,blend(tint,cream,.68),cream],5,.31)
    for(let i=0;i<7;i++){
      const tip=(a:number):Point=>[x+.088*Math.cos(a),y+.27,z+.088*Math.sin(a)]
      face(i%2?0xffcf74:cream,tip(tau*i/7),tip(tau*(i+1)/7),[x,y+.36,z])
    }
    glow(x,y+.175,z+.045,1.25,tint)
  }

  function bridge(sign:number,z:number){
    for(let n=0;n<5;n++){
      const x=sign*(4.83+n*.669), y=.028+(n%2)*.024
      const at=(a:number,r:number,h:number):Point=>[x+.615*r*Math.sin(a),y+h,z+.907*r*Math.cos(a)]
      for(let i=0;i<11;i++){
        const a=tau*i/11,b=tau*(i+1)/11
        const base=at(a,0,0), outer=at((a+b)/2,1,.089)
        const left=at(a,.874,.04),right=at(b,.874,.04)
        face(0x205b52,base,left,outer)
        face(0x388466,base,outer,right)
        face(0x8dc778,base,outer,at((a+b)/2+.075,.943,.091))
        face(0x78ba6d,left,outer,at(a,.83,.058))
        face(0xa8c370,at(a,.27,.081),at(a+.098,.71,.104),at(a,.87,.089))
        face(0x183536,left,outer,at(a,.88,-.098))
        if(i%3===0)glow(...outer,.36,0xbef88b)
      }
    }
  }

  function island(x:number,y:number,z:number,r:number,crystal:number[]){
    const at=(a:number,d:number,h:number):Point=>[x+Math.sin(a)*r*d,y+h,z+Math.cos(a)*r*d]
    for(let i=0;i<24;i++){
      const a=i*tau/24,b=(i+1)*tau/24
      face(0x1c5047,[x,y,z],at(a,1,0),at(b,1,0))
      face(i%2?0x222637:0x242e41,at(a,1,-.18),at(b,1,-.18),at(b,.56,-.79),at(a,.56,-.79))
      face(0x141b2a,at(a,.56,-.79),at(b,.56,-.79),[x,y-1.4,z])
      face(i%3?0x306550:0x497e53,at(a,1,0),at(b,1,0),at(b,1,-.18),at(a,1,-.18))
      const [u,v,w]=at(a,.99,-.1)
      face(0x173839,[u-.079,v,w+.025],[u+.079,v,w+.025],[u,v-.39-rand()*.52,w+.121])
    }
    for(let i=0;i<7;i++){
      const a=(i+.5)*tau/7
      face(0x865539,at(a-.05,.99,-.02),at(a+.084,1.01,-.026),at(a+.31,.86,-.46),at(a+.15,.84,-.52))
      face(0x568865,at(a-.23,.66,.06),at(a+.034,.49,.055),at(a,.92,.069))
    }
    for(let i=0;i<196;i++){
      const [u,v,w]=at(rand()*tau,Math.sqrt(rand()),0)
      const h=rand()*.13+.08
      face([0x356956,0x55905b,0x193934][i%3],[u-.052,v,w],[u+.036,v,w],[u+.093,v+h,w])
      if(i%13===0)glow(u,v+h,w,.23,crystal[1])
    }
    // A family of luminous quartz shards at the back of the landing.
    for(const j of [-1,0,1]){
      const u=x+j*.3,w=z-.658,h=j===0?.974:.596
      const atShard=(a:number,lift:number):Point=>[u+.17*Math.sin(a)+j*lift*.21,y+lift,w+.15*Math.cos(a)]
      for(let i=0;i<6;i++){
        const a=tau*i/6,b=tau*(i+1)/6
        face(crystal[i%2],atShard(a,0),atShard(a,h*.68),atShard(b,h*.68),atShard(b,0))
        face(i%2?crystal[1]:0xfffada,atShard(a,h*.68),[u+j*h*.21,y+h,w],atShard(b,h*.68))
      }
      glow(u+j*h*.21,y+h,w,.973,crystal[1])
    }
  }

  for(const {id,x,z} of spots){
    const awake=data.awakened.includes(id)
    const planted=active(data,id)
    const mushroom=id.startsWith('mushroom')
    sigil(x,z,mushroom?.632:.535,awake)
    if(!mushroom)sprout(x,z)
    if(awake && id.startsWith('lantern-'))lantern(x,z,planted)
    if(id.startsWith('leaf-')){
      island(Math.sign(x)*8,0,z,1.22,[0x56a0a4,0x92ffd6])
    }
    if(awake){
      glow(x,.22,z,2.65,0x87ffaf)
      if(id.startsWith('lantern-')){
        for(let i=0;i<9;i++){
          const a=tau*i/9
          const d=.25+i*.055
          glow(x+Math.cos(a)*d,.59+.16*i,z+Math.sin(a)*d,planted?1.1:.48,planted?0xffdf73:0x68bbec)
        }
      }
      if(mushroom)island(x,tuning.ledge,-1.6,1.12,[0xac5e98,0xf699b4])
    }
    if(planted){
      const flower=data.planted.find(item=>item.spot===id)?.flower
      const petals=[catalog.find(entry=>entry.level.id===flower)!.color,0xfffce4]
      bloom(x,mushroom?(id==='mushroom-a'?1.2:.84):.4,z,petals)
      if(id.startsWith('leaf-'))bridge(Math.sign(x),z)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('pigment',new T.Uint8BufferAttribute(colors,3,true))
  root.add(new T.Mesh(geometry,new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      attribute vec3 pigment;
      varying vec3 rgb;
      void main(){
        rgb=pigment;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}`
  })))
  if(lights.length){
    const dots=new T.BufferGeometry()
    dots.setAttribute('position',new T.Float32BufferAttribute(lights,3))
    dots.setAttribute('hue',new T.Uint8BufferAttribute(hues,3,true))
    dots.setAttribute('size',new T.Float32BufferAttribute(sizes,1))
    root.add(new T.Points(dots,new T.ShaderMaterial({
      uniforms:breeze,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`
        attribute float size;
        attribute vec3 hue;
        uniform float time;
        varying vec3 color;
        void main(){
          float phase=time*2.2+float(gl_VertexID)*.4;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_PointSize=size*(645.+78.*sin(phase))/gl_Position.w;
          color=hue*(size>2.?.29:.69);
        }`,
      fragmentShader:bayer+`
        varying vec3 color;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          if(r>1.||pattern()>pow(1.-r,2.))discard;
          gl_FragColor=vec4(color,1.-r);
        }`
    })))
  }
  return root
}

// A single reusable crescent of flowers travels between visited sites. The
// centre stays open for the existing flower, spring, bridge or lantern.
export function welcome(){
  const root=new T.Group()
  root.visible=false
  const g=new Grove(7,0,2)
  const lights=[]
  for(let i=0;i<9;i++){
    const a=.12+i*.36
    const x=Math.cos(a)*(.76+g.rand()*.21),z=-Math.sin(a)*.66
    plant(g,x,0,z,.35+g.rand()*.33,i%3?'poppy':'goldenrod')
    lights.push(new T.Vector3(x,.68+g.rand()*.64,z))
  }
  g.finish(root)
  const sparks=new T.Points(new T.BufferGeometry().setFromPoints(lights),
    new T.PointsMaterial({color:0xffec9c,size:.093,transparent:true,depthWrite:false}))
  root.add(sparks)
  return {root,update({spot,age}:GardenVisit,still:boolean,simple:boolean){
    root.visible=!!spot
    if(!spot)return
    root.position.set(spot.x,.06,spot.z)
    root.scale.y=still?1:.1+.9*T.MathUtils.smootherstep(age,0,.54)
    sparks.visible=!simple && !still && age<1.85
    if(sparks.visible){
      sparks.rotation.y=age*.63
      sparks.position.y=age*.41
      sparks.material.opacity=1-T.MathUtils.smoothstep(age,1,1.85)
    }
  }}
}
