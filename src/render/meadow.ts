import * as T from 'three'
import type { Land } from '../levels/types'
import { bayer } from './art'
import { grass } from './foliage'
import { gladeLight, Grove, type Point, tau } from './biomes/mesh'
import { plant } from './biomes/plants'
import { skyAndWater } from './biomes/air'
import { landscape } from './biomes/landscape'
import { shore } from './biomes/shore'
import { stone as rock } from './biomes/rocks'

function banks(g:Grove,lands:Land[],scene:T.Group){
  const {p,rand}=g
  const face=g.face.bind(g),disk=g.disk.bind(g)
  // Rings, from the white waterline through shale to a scalloped moss lip.
  for (const {x,y,z,w,d,stone,foothold} of lands) {
    const count = Math.max(24,Math.ceil((w+d)*6))
    const rim = Array.from({length:count},(_,i)=>{
      const a=tau*i/count
      const power=(n:number)=>Math.sign(n)*Math.pow(Math.abs(n),stone ? .93 : .19)
      return {u:power(Math.cos(a)),v:power(Math.sin(a)),j:rand()}
    })
    const layers = [[-.575,.19,p.water[4]],[-.568,.09,p.water[3]],[-.56,0,p.stone[0]],
      [y-.23,.045,p.stone[1]],[y-.11,.02,stone?0x9396a5:p.grass[0]],
      [y,-.04,stone?0xbebfbc:p.grass[1]]]
    let previous: Point[]=[]
    for (const [row,[height,pad]] of layers.entries()){
      const ring = rim.map(({u,v,j}):Point=>{
        const offset=pad+(j-.5)*.095
        const top=height+(row===3||row===4?(j-.5)*.14:0)
        return [x+u*(w*.5+offset),top,z+v*(d*.5+offset)]
      })
      if (row) {
        for(let i=0;i<count;i++) {
          const k=(i+1)%count
          const tone=row===5&&rand()<.25&&!stone?p.grass[2]:layers[row-1][2]
          face(tone,previous[i],previous[k],ring[k],ring[i])
        }
      }
      previous=ring
      if (row===5) {
        for(let i=0;i<count;i++)face(stone?0x97999e:p.grass[2],[x,y,z],ring[i],ring[(i+1)%count])
      }
    }
    if(foothold){
      // Only light targets have a gold inlay. The short jumps have worn stone.
      disk(x-.27,y+.009,z+.24,.19,.10,0x818991)
      disk(x+.2,y+.009,z-.26,.24,.08,0xb4b8af)
      continue
    }
    if(stone){
      const r=Math.min(w,d)*.34
      disk(x,y+.007,z,r,r,0xffed95)
      disk(x,y+.013,z,r*.8,r*.8,0x6a6f84)
      face(0xffd560,[x-r*.55,y+.02,z],[x,y+.02,z-r*.67],[x+r*.55,y+.02,z],[x,y+.02,z+r*.67])
      continue
    }
    // Build out the exposed cliff in overlapping, irregular slabs. Their
    // highest vertices stay below the walkable shelf, including small islands.
    if(y>.3){
      const rim=z+d*.5-.095
      for(let u=x-w*.42;u<x+w*.44;u+=.51){
        const radius=.31+rand()*.23
        const h=(y+.31)*(.55+.32*rand())
        rock(g,u,-.53,rim,radius,h,rand()>.5?'basalt':'column')
        rock(g,u+.16,-.53,rim+.3,radius*.72,h*.42,'boulder')
        g.disk(u,-.553,rim+.42,radius*1.27,.42,p.water[3])
        for(let j=0;j<4;j++){
          const start=u+rand()*.47
          const edge=rim+.185
          face(j%2?p.grass[0]:p.grass[1],[start-.1,y-.08,edge],[start+.09,y-.08,edge],
            [start+.12,y-.24-rand()**2*.96,edge+.25])
        }
      }
    }
    if(g.id===5||g.id===6){
      for(let i=0;i<w*d*2;i++){
        const u=x+(rand()-.5)*w*.91,v=z+(rand()-.5)*d*.9
        const r=.11+rand()*.38
        const color=rand()>.61?p.grass[1]:p.grass[3]
        const dx=r*(.62+rand()*.76)
        face(color,[u-r,y+.012,v],[u,y+.012,v-r*.24],[u+dx,y+.012,v],[u,y+.012,v+r*.12])
      }
    }
    for(let i=0;i<w*(g.quality+2);i++){
      const u=x+(rand()-.5)*(w-.36),v=z+(rand()>.5?1:-1)*(.35+rand()*.11)*d
      const r=.19+rand()*.21
      disk(u,y+.009,v,r*.55,r*.43,p.grass[1])
      plant(g,u,y+.01,v,r,g.id===1?'daisy':g.id===4?'orchid':g.id===5?'star':undefined)
      if(i%3===0){
        const edge=z+d/2+.04,h=.19+rand()*.36
        face(p.grass[0],[u-.11,y-.045,edge],[u+.12,y-.045,edge],[u,y-h,edge+.11])
      }
    }
  }
  const ground=lands.filter(l=>!l.stone)
  if(!ground.length || g.id===6 || g.id===5)return
  const count=Math.min([3000,5200,7600][g.quality],ground.reduce((sum,l)=>sum+Math.round(l.w*l.d*(18+g.quality*15)),0))
  // Distribute grass by area so narrow side ledges never become solid walls.
  const area=ground.reduce((sum,l)=>sum+l.w*l.d,0)
  const patch=grass(count,r=>{
    let pick=r()*area
    const l=ground.find(bank=>(pick-=bank.w*bank.d)<0)??ground[0]
    return new T.Vector3(l.x+(r()-.5)*(l.w-.32),l.y,l.z+(r()-.5)*(l.d-.32))
  },true)
  patch.material.uniforms.tones={value:p.grass.map(c=>new T.Color(c).convertLinearToSRGB())}
  patch.material.fragmentShader=bayer+gladeLight+`
    uniform float time;
    uniform vec3 tones[4];
    varying float hue;
    varying vec3 world;
    void main(){
      float light=hue+.12*sin(world.x*3.+world.z*3.);
      vec3 color=light<.13?tones[0]:light<.41?tones[1]:light<.79?tones[2]:tones[3];
      gl_FragColor=vec4(dapple(color,world,time),1.);
    }`
  scene.add(patch)
}

export function meadow(lands:Land[],levelNumber=1,quality:0|1|2=2):T.Group{
  const scene=new T.Group()
  const g=new Grove(levelNumber,quality,Math.max(...lands.map(l=>l.x+l.w/2)))
  skyAndWater(g,scene)
  landscape(g,scene)
  banks(g,lands,scene)
  shore(g,lands)
  g.finish(scene,true)
  return scene
}
