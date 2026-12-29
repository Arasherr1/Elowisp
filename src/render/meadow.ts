import { atmosphere } from './biomes/atmosphere'
import * as T from 'three'
import type { Land } from '../levels/types'
import { bayer, random } from './art'
import { blend, palettes } from './biomes/palette'
import { grass } from './foliage'
import { gladeLight, Grove, type Point, tau } from './biomes/mesh'
import { plant } from './biomes/plants'
import type { HorizonMotion } from './biomes/background/motion'
import { horizon } from './biomes/background'
import { Riverbed,water } from './biomes/water'
import { landscape } from './biomes/landscape'
import { shore } from './biomes/shore'
import { stone as rock } from './biomes/rocks'

// Cross sections share bedding planes from bank to bank. The top seam
// tucks under the collision lip. Talus collects at the waterline.
function shelf(g:Grove,land:Land){
  const {x,y,z,w,d}=land
  const {p,sun}=g
  const rand=random(Math.round(513*x+127*z+1443))
  const front=z+d*.5
  const height=y+.56
  const beds=[0,.19,.33,.37,.69,.74,.92,1]
  const reaches=[.26,.25,.18,.104,.17,.084,.051,-.12]
  const first=x-w*.48,end=x+w*.48
  const strata=[p.stone[0],blend(p.stone[0],p.stone[1],.83),blend(p.stone[1],p.stone[2],.76),
    blend(p.stone[2],p.stone[3],.24)]
  const cut=(u:number)=>{
    const offset=rand()*.125,tilt=rand()*.25-.125
    return beds.map((h,i):Point=>{
      const fold=.063*Math.sin((u-x)*1.57+h)+.025*Math.sin(u*3)
      const t=h+fold*Math.sin(h*Math.PI)
      return [u+tilt*Math.sin(t*3.14),-.56+t*(height-.091),
        front+(reaches[i]+offset)*Math.min(1,(u-first)*3,(end-u)*3)]
    })
  }
  let u=first,a=cut(first)
  for(let j=0;u<end;j++){
    const v=Math.min(end,u+.46+rand()*.99)
    const b=cut(v)
    const sunward=(a[3][2]-b[3][2])*sun>.03
    for(let i=1;i<beds.length;i++){
      // Thin strata weather out before they can form continuous stripes.
      const seam=(i===3 || i===5) && (i+j)%3!==1
      const c=i===1 || i===7?0:Number(sunward)+(seam?2:1)
      g.surface('stone',strata[c],a[i-1],b[i-1],b[i],a[i])
      if(i===4 && j%3!==1){
        const [sx,sy,sz]=b[i]
        g.surface('stone',p.stone[0],b[i-1],[sx-.089,sy,sz+.008],[sx,sy,sz+.008])
      }
    }
    if(j%4===2 && g.id!==5 && g.id!==6){
      const crown=(u+v)*.5
      for(const side of [-1,1]){
        const tip:Point=[crown+side*.19,y-.44-(side+1)*.12,front+.24]
        g.face(p.grass[0],[crown-.27,y-.13,front+.06],[crown+.24,y-.12,front+.08],tip)
        g.face(p.grass[1],[crown-.17,y-.11,front+.08],[crown+.05,y-.13,front+.15],tip)
      }
    }
    if(j%3===1 || j===0){
      const r=Math.min(.57,(v-u)*.49)
      rock(g,(u+v)*.5,-.57,front+.21,r,Math.min(height*.46,r*.93),'boulder')
      rock(g,v-.13,-.57,front+.38,.24,.21,'shingle')
      g.disk((u+v)*.5,-.552,front+.39,r*1.44,.42,p.water[1])
    }
    u=v
    a=b
  }
}

export function banks(g:Grove,lands:Land[],scene:T.Group,stage:number){
  const {p,rand}=g
  const face=g.face.bind(g),disk=g.disk.bind(g)
  const wildflowers=['daisy','poppy','bells','orchid','star','berry','goldenrod'] as const
  const foliage=['iris','barley','bracken','fern','coral','sage','clover'] as const
  // Rings, from the white waterline through shale to a scalloped moss lip.
  for (const land of lands) {
    const {x,y,z,w,d,stone,foothold}=land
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
        const offset=pad+(j-.5)*(row===5?.054:.095)
        const top=height+(row===3||row===4?(j-.5)*.14:0)
        return [x+u*(w*.5+offset),top,z+v*(d*.5+offset)]
      })
      if (row) {
        for(let i=0;i<count;i++) {
          const k=(i+1)%count
          const tone=row===5&&rand()<.25&&!stone?p.grass[2]:layers[row-1][2]
          g.surface(row<3?'plain':row===5&&!stone?'moss':'stone',tone,previous[i],previous[k],ring[k],ring[i])
        }
      }
      previous=ring
      if (row===5) {
        const ground=stone?'stone':stage===6||stage===11?'ice':stage===5||stage===10?'crystal':
          stage===13?'wood':stage>=12?'carved':stage===8?'moss':'soil'
        for(let i=0;i<count;i++)g.surface(ground,stone?0x97999e:p.grass[2],[x,y,z],ring[i],ring[(i+1)%count])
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
    if(y>.3)shelf(g,land)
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
      float light=.75*hue+.12+.175*sin(world.x*2.+world.z*1.75);
      vec3 color=light<.13?tones[0]:light<.41?tones[1]:light<.79?tones[2]:tones[3];
      gl_FragColor=vec4(dapple(color,world,time),1.);
    }`
  scene.add(patch)
}

export function meadow(lands:Land[],levelNumber=1,quality:0|1|2=2,dawn?:{value:number},star=new T.Vector3(),motion?:HorizonMotion):T.Group{
  const scene=new T.Group()
  const form=[1,3,5,6,1,3,5,5][levelNumber-8]??levelNumber
  // Freeze each shoreline's random stream at the state immediately after
  // the old ridge pass. The horizon now owns a separate seed.
  const shoreSeeds=[410307032,4204965040,1206898155,1127530126,474180777,4289469853,
    3306871726,3661179175,2749547888,3222838605,1131376971,189411,660017,284551,507737]
  const g=new Grove(form,quality,Math.max(...lands.map(l=>l.x+l.w/2)),palettes[levelNumber-1],shoreSeeds[levelNumber-1])
  const light=horizon(scene,levelNumber,quality,g.end,dawn,motion)
  g.sun=Math.sign(light.sun.value.x)
  atmosphere(scene,levelNumber,quality,g.end,dawn)
  g.bed=new Riverbed(g.end,lands)
  if(levelNumber<=11)landscape(g,scene,light)
  banks(g,lands,scene,levelNumber)
  if(levelNumber<=13)shore(g,lands)
  water(g,g.bed,scene,star,dawn)
  g.finish(scene,true)
  return scene
}
