import * as T from 'three'
import { Grove, type Point, tau } from './mesh'
import { blend } from './palette'
import { forms, tree, crown } from './trees'
import { stone, stones } from './rocks'
import { plant } from './plants'
import { barley, fauna, weather } from './motion'
import { landmarks } from './landmarks'
import { breeze } from '../foliage'
import { random } from '../art'

function ridges(g:Grove){
  const {id,p,rand}=g
  const craggy=[3,5,6].includes(id)
  const open=id<=2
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
    // Spend the skyline budget on broken silhouettes instead of tiny facets
    // on the distant hills. Each stand has a different height and a clearing.
    const slope=blend(shade,sun,.52)
    const interval=i<2?1:.75
    for(let x=-24;x<g.end+24;x+=interval){
      const a=profile(x),b=profile(x+interval)
      ;[shade,slope,sun].forEach((color,j)=>g.face(color,a[j],b[j],b[j+1],a[j+1]))
      if(i===0)continue
      const stand=.5+.5*Math.sin(x*.54+z)
      if(stand+rand()*.65<(open?.72:.44))continue
      const y=a[3][1]-.21,d=z-3.46,w=.33+rand()*.5
      const height=(.38+rand()*.62)*(.6+stand*(open?1.14:3.47))
      if(id===5){
        // Tilted stalagmites, silhouetted behind the brighter crystal clusters.
        const tip=x+rand()*.84-.42
        g.face(shade,[x-w,y,d],[x+w,y,d],[tip+.21,y+height*.86,d],[tip,y+height,d])
      }else if(open||id===7){
        const h=y+height
        g.face(slope,[x-w,y,d],[x-w,h-.37,d],[x-.31*w,h,d],[x+.58*w,h-.13,d],
          [x+w,h-.44,d],[x+w,y,d])
      }else{
        for(let j=0;j<3;j++){
          const v=y+height*j*.21,u=w*(1-j*.24)
          g.face(slope,[x-u,v,d],[x,v+height*.6,d],[x+u,v,d])
        }
      }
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
    if(g.id===3 && g.quality){
      for(let i=1;i<=3;i++){
        const w=i*.12,v=h*(.58-.072*i)
        g.face(tint[1],[x-w,v,z+1.2],[x+.53,v+.23,z+1.29],[x+.64,v+.31,z+1.29],[x-w,v+.062,z+1.2])
      }
    }
  }
}

// Frame the long throw, the secret sun mark and the final approach.
const mills=[13,33,53]
function windmills(g:Grove,scene:T.Group) {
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
    if(g.quality && (id!==1 || Math.sin(x*1.57)>.05))plant(g,x,-.51,z+1.1,.48+rand()*.58)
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
  const {id}=g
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
    // Keep these landmarks in place when Auto changes decorative detail.
    const rand=random(id*461)
    const gap=id===2?8:id===6?3.1:4.1
    for(let i=0,x=-12;x<g.end+13;x+=gap*(.7+rand()*.72),i++){
      const type=id===1 && i%3===1?'willow':pool[i%pool.length]
      const h=3.1+rand()*3.2+(id===4?4.4:id===6?1.7:0)
      if(id===7&&x>g.end-14)break
      if(id===2&&mills.some(m=>Math.abs(m-x)<3))continue
      const depth=rand()
      const z=-9.06-depth*1.11
      tree(g,x,-.59,z,h*(1-.17*depth),type)
      // A mound of low growth seats each tree in the far bank.
      if(id<=2){
        g.disk(x,-.33,z+.26,1.56,.79,g.p.trees[0])
        for(let j=-1;j<2;j++)crown(g,x+j*.62,-.26,z+.59,.74,.37+depth*.23,g.p.trees,false)
      }
    }
  }
  shoals(g)
  landmarks(g,scene)
}
