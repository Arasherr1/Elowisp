import { compositions, clearing, plantings, type CompositionProfile } from './composition'
import { plantTree } from './arbor'
import * as T from 'three'
import { Grove, tau } from './mesh'
import { blend } from './palette'
import { crown } from './trees'
import { stone, stones } from './rocks'
import { plant } from './plants'
import { barley, fauna, weather } from './motion'
import { landmarks } from './landmarks'
import type { Light } from './background/materials'
import { profiles } from './background/profiles'
import { random } from '../art'

function cliffs(g:Grove,layout:CompositionProfile){
  const {p,id}=g
  const rand=random(g.id*761)
  const tint=p.stone.map(c=>blend(c,p.hills[1],.37))
  // Eroded outcrops lose height as they descend into the river.
  for(let x=-12;x<g.end+15;x+=5.4+rand()*6){
    if(clearing(layout,x))continue
    const z=-12.5-rand()*1.6,h=(1.73+rand()*2.26)*(id===5?1.42:id===6?.63:.84)
    const side=rand()<.5?-1:1
    for(const [j,offset] of [-1.24,0,1.56,2.48].entries()){
      const r=[1.15,1.58,1.13,.81][j],height=h*[.68,1,.51,.27][j]
      stone(g,x+side*offset,-.55,z+j*.28,r,height,id===6?'drift':j===2?'stack':'basalt',tint)
    }
  }
}

// Frame the long throw, the secret sun mark and the final approach.
const mills=[13,33,53]
function windmills(g:Grove,scene:T.Group,light:Light) {
  const {p}=g
  for(const x of mills){
    const z=-12.7,y=-.55,h=4.66
    g.face(0xa38365,[x-.76,y,z],[x+.76,y,z],[x+.38,h,z],[x-.38,h,z])
    g.face(0xf7e1ab,[x-.12,y,z+.05],[x+.74,y,z+.05],[x+.37,h,z+.05],[x-.09,h,z+.05])
    g.face(0x984e42,[x-.69,h-.08,z+.09],[x+.69,h-.08,z+.09],[x+.04,h+.78,z+.09])
    for(let i=0;i<2;i++)g.disk(x+.15,h-.47-i*.89,z+.08,.11,.19,p.bark[0],true)
    const positions:number[]=[],colors:number[]=[]
    for(let i=0;i<4;i++){
      const theta=i*tau/4
      function blade(a:number,b:number,w:number,tint:number){
        const color=new T.Color(tint)
        for(const [u,v] of [[a,0],[b,0],[b,w],[a,0],[b,w],[a,w]]){
          positions.push(u*Math.cos(theta)-v*Math.sin(theta),u*Math.sin(theta)+v*Math.cos(theta),0)
          colors.push(color.r,color.g,color.b)
        }
      }
      blade(0,2.14,-.09,p.bark[1])
      blade(.78,2.09,.36,0xfff3d5)
      blade(1.74,1.88,.36,0xe18455)
    }
    g.disk(x,h,z+.3,.17,.17,p.bark[0],true)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const rotor=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    rotor.position.set(x,h,z+.21)
    rotor.onBeforeRender=()=>{
      rotor.rotation.z=-light.time.value*.64+x-light.gust.value*.16
      rotor.updateMatrixWorld()
    }
    scene.add(rotor)
  }
}

function shoals(g:Grove,layout:CompositionProfile){
  const {id,p,rand}=g
  const kinds=stones[id-1]
  for(let x=-13;x<g.end+13;x+=.69){
    const edge=clearing(layout,x)
    const mass=.5+.5*Math.sin(x*1.31+.65*Math.cos(x*.7))
    if(mass<(edge?.64:.17))continue
    const r=(.29+rand()**2*.81)*(edge?.58:1),z=-8.93+rand()*.4
    if(id!==5)crown(g,x,-.34+r*.24,z,r,r,p.trees,false)
    const type=kinds[Math.floor(rand()*kinds.length)]
    stone(g,x+.1,-.56,z+.67,.28+rand()*.32,r*.42,type)
    if(g.quality && mass>.6 && !edge)plant(g,x,-.51,z+1.1,.48+rand()*.58)
    if(g.quality===2 && id<=2 && mass>.79 && !edge){
      for(let i=0;i<4;i++){
        const u=x+rand()*.45,v=-.34+rand()*r*.66,d=z+.68
        const tint=p.flowers[i%3]
        g.face(tint,[u-.05,v,d],[u+.05,v,d],[u+.06,v+.079,d],[u-.03,v+.09,d])
      }
    }
  }
  for(let x=-12;x<g.end+12;x+=[1.65,1.33,1.06][g.quality]){
    if(Math.sin(x*1.12+.56*id)<-.63)continue
    const z=6.7+rand()*5.6
    if(id===1){
      for(let j=0;j<2+g.quality;j++)plant(g,x+rand()*1.31,-.55+j*.014,z+rand()*1.7,.24+rand()*.43,rand()<.16?'lotus':'lily')
      if(rand()<.55)plant(g,x,-.55,z,1.24,'cattail')
    }else{
      if(id===2){
        const w=.55+rand()*.77
        g.disk(x,-.549,z,1.04*w,w,p.water[3])
        crown(g,x,-.48,z,w,w*.54,p.trees,true)
        for(let i=0;i<6;i++)plant(g,x+(rand()-.5)*w,-.43+w*.16,z+(rand()-.5)*w,.54+rand()*.89,i%3?'barley':'poppy')
        continue
      }
      const kind=kinds[Math.floor(rand()*kinds.length)]
      const size=.43+rand()*.84
      const h=size*(id===5?1.9:.53)
      g.disk(x,-.541,z,size*1.1,size*.9,p.water[3])
      stone(g,x,-.58,z,size,h,kind)
      if(id===5)continue
      for(let i=0;i<=g.quality;i++)plant(g,x+rand()*.41,-.58+h*.63,z,.35+rand()*.87)
    }
  }
}

export function landscape(g:Grove,scene:T.Group,light:Light){
  const {id}=g
  const stage=light.stage.value,layout=compositions[stage-1]
  if(id===3 || id===5 || id===6)cliffs(g,layout)
  if(id===2){
    windmills(g,scene,light)
    barley(g,scene)
  }
  const life=profiles[light.stage.value-1].life
  if(id!==5 && g.quality && life!=='snow')fauna(g,scene,light,life)
  if(g.quality && (id>=3 || id===2))weather(g,scene,light,life)
  const leaves=id===4?[0x081c2a,0x0c323b,0x125047,0x297761,0x65c99e]:g.p.trees
  const bark=id===4?[0x101629,0x232238,0x3d4253]:g.p.bark
  for(const site of plantings(layout,profiles[stage-1].seed)){
    plantTree(g,site,g.sun,leaves,bark)
    if(site.kind==='cypress')continue
    const {x,z,height}=site
    const r=height*.18
    stone(g,x,-.59,z,r,.48,'boulder')
    stone(g,x+r*.67,-.57,z+.52,r*.63,.32,'shingle')
    crown(g,x+r*.48,-.19,z+.58,r*.63,.33,leaves,false)
  }
  shoals(g,layout)
  landmarks(g,scene,light.stage.value)
}
