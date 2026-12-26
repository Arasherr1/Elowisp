import * as T from 'three'
import { Grove, type Point, tau } from './mesh'
import { blend } from './palette'
import { forms, tree, crown } from './trees'
import { stone, stones } from './rocks'
import { plant } from './plants'
import { barley, fauna, weather } from './motion'
import { landmarks } from './landmarks'
import { breeze } from '../foliage'

function ridges(g:Grove){
  const {id,p,rand}=g
  const craggy=[3,5,6].includes(id)
  const meadow=id<=2
  for(const [i,z] of [-28,-20,-14,-10.5].entries()){
    const h=[3.4,2.7,1.4,.23][i]
    const shade=i===0?p.mountains[2]:blend(p.hills[i-1],p.trees[0],i*.12)
    const sun=i===0?p.mountains[0]:p.hills[i-1]
    const crest=(x:number)=>h+Math.sin(x*.37+z)*.81+Math.sin(x*.67)*.36
      +(craggy?Math.abs(Math.cos(x*.36+z))*(4-i)*.7:0)
    const profile=(x:number):Point[]=>{
      const y=Math.max(.14,crest(x)),swell=Math.sin(.73*x+z)*.23
      return [[x,-1,z],[x,y-.25+swell,z],[x,y+.17+swell,z-1.38],[x,y+.65,z-3.5]]
    }
    for(let x=-24;x<g.end+24;x+=.5){
      const a=profile(x),b=profile(x+.5)
      const slope=blend(shade,sun,.52)
      ;[shade,slope,sun].forEach((color,j)=>g.face(color,a[j],b[j],b[j+1],a[j+1]))
      if(i===0)continue
      if(!meadow || Math.sin(x*.78+z)+rand()>.4){
        const y=crest(x)+.64,w=.13+rand()*.34,height=.29+rand()**2*(meadow?1.35:4.28)
        for(let j=0;j<3;j++){
          const v=y+height*j*.18,u=w*(1-j*.21)
          g.face(slope,[x-u,v-.2,z-3.46],[x,v+height*.66,z-3.46],[x+u,v-.2,z-3.46])
        }
      }
      if(i!==3||g.quality===0)continue
      const u=x+rand()*.5,v=crest(u)-.18+rand()*.41
      g.disk(u,v,z+.06,.2+rand()*.29,.14+rand()*.4,slope,true)
    }
  }
}

function cliffs(g:Grove){
  const {p,rand}=g
  for(let x=-17;x<g.end+19;x+=1.64){
    const h=.54+(1+Math.sin(x*.5))**2*1.3+rand()
    const z=-11.7-rand()*2
    const tint=p.stone.map(c=>blend(c,p.hills[1],.34))
    stone(g,x,-.5,z,1.44,h,rand()>.55?'column':'basalt',tint)
    if(rand()>.5)stone(g,x+.53,-.5,z+.71,.86,h*.72,'stack',tint)
  }
}

function windmills(g:Grove,scene:T.Group) {
  const {p}=g
  for(let x=8;x<g.end+14;x+=19.8){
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
      rotor.rotation.z=-breeze.time.value*.64+x
      rotor.updateMatrixWorld()
    }
    scene.add(rotor)
  }
}

function shoals(g:Grove){
  const {id,p,rand}=g
  const kinds=stones[id-1]
  for(let x=-13;x<g.end+13;x+=.72){
    const r=.38+rand()**2*.81,z=-8.93+rand()*.4
    if(id!==5)crown(g,x,-.34+r*.24,z,r,r,p.trees,false)
    const type=kinds[Math.floor(rand()*kinds.length)]
    stone(g,x+.1,-.56,z+.67,.28+rand()*.32,r*.42,type)
    if(g.quality)plant(g,x,-.51,z+1.1,.48+rand()*.58)
    if(g.quality===2 && id<=2){
      for(let i=0;i<4;i++){
        const u=x+rand()*.45,v=-.34+rand()*r*.66,d=z+.68
        const tint=p.flowers[i%3]
        g.face(tint,[u-.05,v,d],[u+.05,v,d],[u+.06,v+.079,d],[u-.03,v+.09,d])
      }
    }
  }
  for(let x=-12;x<g.end+12;x+=[1.65,1.33,1.06][g.quality]){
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

export function landscape(g:Grove,scene:T.Group){
  const {rand,id}=g
  ridges(g)
  if(id===3 || id===5 || id===6)cliffs(g)
  if(id===2){
    windmills(g,scene)
    barley(g,scene)
  }
  if(id!==5 && g.quality)fauna(g,scene)
  if(id>=3)weather(g,scene)
  const pool=forms[id-1]
  if(pool.length){
    const gap=id===2?8:id===6?3.1:4.1
    for(let i=0,x=-12;x<g.end+13;x+=gap*(.7+rand()*.72),i++){
      const type=pool[i%pool.length]
      const h=3.3+rand()*2.7+(id===4?5:id===6?1.7:0)
      if(id===7&&x>g.end-14)break
      tree(g,x,-.45,-10.56+rand()*.75,h,type)
    }
  }
  shoals(g)
  landmarks(g,scene)
}
