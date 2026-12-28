import * as T from 'three'
import { random,bayer } from '../art'
import { Live,cap } from '../live'
import { Grove } from '../biomes/mesh'
import { stone } from '../biomes/rocks'
import { Riverbed,water } from '../biomes/water'
import { banks } from '../meadow'
import { palettes,blend } from '../biomes/palette'
import { Shape,type Point } from '../obstacles/carving'
import { realms } from '../../levels/depths'
import { minerals } from './minerals'
import { spring } from './spring.generated'
import type { Depths } from '../../game/depths'

export function grotto(v:Live,g:Grove){
  minerals(spring,v.detail,(tint,...points)=>g.face(tint,...points))
  const out=new Shape(),r=random(464)
  for(const [x,h,w,z] of [[-1,4.6,1.8,-6],[5,2.1,1.1,-5],[11,4.9,2,-11],[17,5,2.4,-7],
    [22,6,1.85,-10],[27,4.2,1.88,-6],[34,6.7,2.7,-8],[37,4.65,1.54,-6],[46,5.46,2.51,-7],[54,6,2.5,-8]]){
    cap(out,x,-.67,z,h,w,0x693cad,0xcdbffa)
    for(let j=0;j<3;j++)cap(out,x+j*.77-.5,-.6,z+1.1+r(),h*(.19+r()*.38),w*.33,0x433a98,0xaba2ef)
  }
  for(const x of [2.1,13,25.8,41,50.5]){
    const z=x===13?-13.2:-9.3,h=x>40?11:8
    stone(g,x,-.58,z,2.17,h,'basalt')
    v.stream([[x-.6,h,z+1.8],[x+1.67,h*.76,z+2.1],[x+.84,h*.57,z+2.89],
      [x-1.59,h*.41,z+2.4],[x-1.86,h*.17,z+2.6],[x-.76,-.42,z+3],[x+1.3,-.51,z+3.37]],1.07,'water',0x67ddeb,true)
    if(v.detail)v.stream([[x-.51,h-.05,z+1.93],[x+.56,h*.8,z+2.33],[x+.8,-.56,z+2.81]],.19,'water',0x70cef8)
    v.dust(x*100,[x-1,-.48,z+3],[2.9,1.42,2.25],0xb6fcff,'spray',.13)
    out.ring(x-.87,-.51,z+3,1.21,.095,0x5cd5f4)
  }
  for(let j=0;j<52;j++){
    const x=r()*60-5,z=-8-r()*4,h=4.3+r()*6
    out.spar([x,14,z],[x-.41,h,z],.032,.017,0x13264d,0x316789,3)
    out.spar([x-.41,h,z],[x-.47,h-.32,z],.125,.05,0x4a67ba,0xa7c8ff)
  }
  v.root.add(out.mesh())
}

export function scenery(v:Live,d:Depths,scene:T.Scene){
  const {palette:p,color:tint}=realms[d.kind], [dark,mid,bright,shine,white]=p
  const sea=d.kind===2,fire=d.kind===3,silk=d.kind===1
  scene.background=new T.Color(dark)
  const palette={...palettes[4],
    sky:[dark,mid,dark,shine],stone:[dark,blend(dark,mid,.69),blend(mid,bright,.26),bright],
    grass:[mid,blend(mid,bright,.34),blend(mid,bright,.58),blend(mid,white,.32)],
    flowers:[tint,white,bright],trees:[dark,mid,bright,tint,white],
    water:fire?[dark,mid,bright,shine,white]:[dark,blend(dark,mid,.5),mid,blend(mid,bright,.44),tint]}
  const g=new Grove(5,v.detail,54,palette,89113+d.kind)
  const lands=d.run.level.lands
  g.bed=new Riverbed(54,lands)
  banks(g,lands,v.root,d.run.level.number)
  const r=random(921+d.kind),near:Point[]=[]
  const trim=new Shape(),cut=random(114+d.kind)
  for(const b of lands){
    // Local silhouettes stay below the walkable lip. Leave a gap for the
    // bloom route. These forms never mask the striped triggers or companion.
    const front=b.z+b.d*.5+.04
    for(let u=.42;u<b.w-.32;u+=.4+cut()*.24){
      const x=b.x-b.w*.5+u, h=.19+cut()*.57,y=b.y
      if(fire){
        trim.spar([x,y-.64,front],[x+.065,y+.038,front],.22,.143,0x170f1a,0x562737,5)
        trim.spar([x+.12,y-.08,front+.16],[x-.11,y-.18-h*.14,front+.24],.028,.009,0x943332,0xfba74c,3)
        trim.spar([x-.11,y-.18-h*.14,front+.24],[x,y-.65,front+.25],.014,.007,0xfa7125,0x8c3323,3)
      }else if(silk){
        trim.spar([x,y-.03,front],[x+.28,y-.21-h*.35,front+.1],.024,.014,0x852649,tint,4)
        trim.spar([x+.28,y-.21-h*.35,front+.1],[x+.56,y-.03,front],.014,.023,0xff98b7,white,4)
        trim.blade([x+.27,y-.2-h*.35,front+.11],[x+.28,y-.54-h*.49,front+.19],.092,.012,0xa12646,0xff7493)
      }else if(sea){
        for(let j=0;j<3;j++){
          const a=x+.13*j
          trim.blade([a,y-.06,front],[a-.28,y-h-.19*j,front+.27],.094,.036,0x154654,j===1?0x86fafe:0x466aa2)
        }
        trim.shell(x,front+.09,6,[[y-.23,.012,0],[y-.11,.106,0x7c53bf],[y-.02,.038,0x99e4fd]])
      }else{
        trim.spar([x,y-.12,front],[x-.07,y-.31-h,front+.27],.104,.017,0x21216e,0x8166d4,4)
        trim.spar([x-.07,y-.31-h,front+.27],[x-.083,y-.43-h,front+.31],.033,.009,0x8484df,0xa9fafb,4)
      }
    }
    for(const dir of [-1,1]){
      const x=b.x+dir*(b.w*.5-.39),z=b.z-b.d*.45
      if(!fire && !sea && !silk)cap(trim,x,b.y,z,.39+cut()*.34,.34,0x683588,0xb0e5ff)
      if(silk || sea)for(let j=0;j<7;j++)trim.blade([x,b.y,z],[x+Math.sin(j)*.38,b.y+.23+cut()*.53,z+Math.cos(j)*.34],.085,.035,bright,tint)
      if(fire)for(let j=0;j<4;j++)trim.spar([x,b.y,z],[x+.11*j,b.y+.19+cut()*.54,z+.08*j],.142,.012,0x391e2e,0xdf6436,5)
    }
    for(let i=0;i<b.w*1.43;i++){
      const x=b.x+(r()-.5)*(b.w-.5),z=b.z+(i%3?-1:1)*(b.d*.5-.18)
      near.push([x,b.y,z])
    }
  }
  v.root.add(trim.mesh())
  v.foliage(near,779,[mid,bright,tint],sea?1.06:.81)
  // Two separate silhouettes behind the landmarks, with rifts between them.
  for(let j=0;j<2;j++)for(let x=-14;x<70;x+=1.37+r()*2.91){
    const z=-22+j*6+r()
    const h=(j?4:9)+r()*(sea?4:14)
    stone(g,x,-1,z,1.96+r()*2.93,h,fire?'needle':silk?'stack':'basalt',
      [dark,blend(dark,mid,.31),blend(dark,mid,.59),mid])
    if(!sea&&!fire)stone(g,x,17,z+1,1.27+r(),-4-r()*6,'needle')
  }
  for(let x=-8;x<62;x+=.59+r()){
    const z=-10.7-r()*1.8
    stone(g,x,-.6,z,.53+r(),.73+r()*2.7,fire?'basalt':'shard')
    if(sea||silk)stone(g,x,6+r()*5,z-1,.54+r()*.53,-1-r()*1.69,'needle')
  }
  const backdrop=new T.Mesh(new T.PlaneGeometry(122,58),new T.ShaderMaterial({
    uniforms:{tone:{value:new T.Color(mid).convertLinearToSRGB()},dark:{value:new T.Color(dark).convertLinearToSRGB()}},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:bayer+`
      uniform vec3 dark,tone;
      varying vec2 p;
      void main(){
        float beam=.72+.22*sin(p.x*.73+p.y*.28);
        float h=beam*(1.-smoothstep(1.,16.,abs(p.y+3.)));
        gl_FragColor=vec4(mix(dark,tone,floor(h*7.+pattern()*.62)/7.),1.);
      }`
  }))
  backdrop.position.set(25,6,-26)
  v.root.add(backdrop)
  if(d.kind===0)grotto(v,g)
  const star=new T.Vector3()
  if(!fire)water(g,g.bed,v.root,star)
  g.finish(v.root,true)
  v.dust(500+d.kind,[27,0,-5],[59,11,12],tint,fire?'ember':silk?'silk':'spore')
  return ()=>star.set(d.run.light.pos.x,d.run.light.pos.z,Number(d.run.light.mode!=='lost'))
}
