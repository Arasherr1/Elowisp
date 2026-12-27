import { atmosphere } from './biomes/atmosphere'
import * as T from 'three'
import type { Land } from '../levels/types'
import { bayer,random } from './art'
import { palettes } from './biomes/palette'
import { grass } from './foliage'
import { gladeLight, Grove, type Point, tau } from './biomes/mesh'
import { plant } from './biomes/plants'
import type { HorizonMotion } from './biomes/background/motion'
import { horizon } from './biomes/background'
import { Riverbed,water } from './biomes/water'
import { landscape } from './biomes/landscape'
import { shore } from './biomes/shore'
import { stone as rock } from './biomes/rocks'

function banks(g:Grove,lands:Land[],scene:T.Group,stage:number){
  const {p,rand}=g
  const face=g.face.bind(g),disk=g.disk.bind(g)
  const wildflowers=['daisy','poppy','bells','orchid','star','berry','goldenrod'] as const
  const foliage=['iris','barley','bracken','fern','coral','sage','clover'] as const
  // Rings, from the white waterline through shale to a scalloped moss lip.
  for (const {x,y,z,w,d,stone,foothold} of lands) {
    const count = Math.max(24,Math.ceil((w+d)*4))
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
    // Use a private seed to keep all shoreline flowers and landmarks fixed.
    const wear=random(Math.round((x+13)*291+z*41))
    const n=Math.ceil(w/.56)
    if(!stone)for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5)
      const near=z+d*.5*(1-.06*Math.pow(Math.abs(u-x)/(w*.5),6))
      const h=y-.12-wear()*.12,l=.19+wear()*.102
      face(p.stone[0],[u-l,h,near],[u+.16,h+.048,near+.04],[u+l,h-.11,near+.05],[u-.04,h-.22,near+.09])
      face(p.stone[2],[u-l,h,near],[u-.11,h+.047,near-.04],[u+.16,h+.048,near+.04])
      if(wear()>.49)face(p.grass[1],[u-l,y-.047,near],[u+.11,y-.036,near],[u-.081,h-.07,near+.088])
    }
    if(foothold){
      // Only light targets have a gold inlay. The short jumps have worn stone.
      disk(x-.27,y+.009,z+.24,.19,.10,0x818991)
      disk(x+.2,y+.009,z-.26,.24,.08,0xb4b8af)
      continue
    }
    if(stone){
      const r=Math.min(w,d)*.34
      if(stage>=8)continue // The companion's feathered setting occupies the same top.
      disk(x,y+.006,z,r*1.26,r*1.26,0x344258)
      for(let j=0;j<8;j++){
        const a=j*tau/8
        const q=(b:number,v:number,h:number):Point=>[x+r*v*Math.cos(b),y+h,z+r*v*Math.sin(b)]
        face(0x85583e,q(a-.13,.94,.025),q(a,1.29,.036),q(a+.13,.94,.025))
        face(j%2?0xffc566:0xffeda1,q(a-.07,.88,.026),q(a,1.21,.052),q(a+.07,.88,.026))
      }
      disk(x,y+.011,z,r,r,0xffed95)
      disk(x,y+.022,z,r*.8,r*.8,0x263650)
      face(0xffd560,[x-r*.55,y+.034,z],[x,y+.034,z-r*.67],[x+r*.55,y+.034,z],[x,y+.034,z+r*.67])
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
    // Taller flowering clusters on the far rim, low foliage along the near
    // edge. Leave the middle of the bank clear for landings and light rings.
    for(let i=0;i<w*.8;i++){
      const u=x+(rand()-.5)*(w-1.2),side=i%2?1:-1
      const scale=(side===1?.23:.42)+rand()*.16
      for(let j=0;j<g.quality+2;j++){
        const a=u+(rand()-.5)*1.02,v=z+side*(.36+rand()*.087)*d
        const r=scale*(j===0?1:.38+rand()*.47)
        disk(a,y+.009,v,r*.61,r*.44,p.grass[0])
        plant(g,a,y+.01,v,r,j%2?foliage[g.id-1]:wildflowers[g.id-1])
      }
    }
  }
  const ground=lands.filter(l=>!l.stone)
  if(!ground.length || g.id===6 || g.id===5)return
  const count=Math.min([2600,4500,6300][g.quality],ground.reduce((sum,l)=>sum+Math.round(l.w*l.d*(16+g.quality*13)),0))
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

export function meadow(lands:Land[],levelNumber=1,quality:0|1|2=2,dawn?:{value:number},star=new T.Vector3(),motion?:HorizonMotion):T.Group{
  const scene=new T.Group()
  const form=[1,3,5,6][levelNumber-8]??levelNumber
  // Freeze each shoreline's random stream at the state immediately after
  // the old ridge pass. The horizon now owns a separate seed.
  const shoreSeeds=[410307032,4204965040,1206898155,1127530126,474180777,4289469853,
    3306871726,3661179175,2749547888,3222838605,1131376971]
  const g=new Grove(form,quality,Math.max(...lands.map(l=>l.x+l.w/2)),palettes[levelNumber-1],shoreSeeds[levelNumber-1])
  const light=horizon(scene,levelNumber,quality,g.end,dawn,motion)
  g.sun=Math.sign(light.sun.value.x)
  atmosphere(scene,levelNumber,quality,g.end,dawn)
  g.bed=new Riverbed(g.end,lands)
  landscape(g,scene,light)
  banks(g,lands,scene,levelNumber)
  shore(g,lands)
  water(g,g.bed,scene,star,dawn)
  g.finish(scene,true)
  return scene
}
