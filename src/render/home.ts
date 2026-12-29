import { illuminate } from './illumination'
import { emblems } from '../levels/depths'
import { moonGarden } from './remaster'
import { souvenirs } from './souvenirs'
import { sight } from './sight'
import { understory } from './understory'
import * as T from 'three'
import { gate,gateKit } from './models/gate'
import { wisp } from './models/wisp'
import { woods } from './woods'
import { fireflies } from './particles'
import { floor } from './foliage'
import { destinations,type Destination } from '../levels/destinations'
import { destinationState } from '../game/destinations'
import type { SaveData } from '../game/save'
import { awakening } from './awakening'
import { garden,welcome } from './garden'
import { glades } from './glades'
import { dispose } from './art'
import type { Detail } from './quality'

// Small carved lintels. Additional marks show a sealed gate, a restored
// path and a flower even if the garden has since been rearranged.
const marks=[
  ['0011000','0100101','1000010','0011000','1100111'],
  ['0111000','0000100','1111000','0000111','0011000'],
  ['1000001','1101011','1111111','0111110','1101011'],
  ['0011100','0111110','1111111','0001000','0011100'],
  ['0001000','0011100','0111110','0011100','0001000'],
  ['0101010','0011100','1111111','0011100','0101010'],
  ['0101010','1111111','0011100','0001000','0111110'],
  ['0100010','0110110','0101010','0111110','1000001'],
  ['1111000','1001111','1111000','1000000','1000000'],
  ['1000001','0100010','0011100','0001000','0001000'],
  ['0001000','1011101','0111110','1111111','0000000'],
  ['0001000','0011100','0100010','0111110','1000001'],
  ['0001101','0010111','0111110','0011000','0100000'],
  ['0011100','0110001','1100010','0110000','0011110'],
  ['0001000','0111110','0101010','0111110','0001000']
]
function inscription(gate:Destination,open:boolean,completed:boolean,flower:boolean){
  const i=gate.rank-1,deep=gate.region==='depths'
  const g=new T.BufferGeometry()
  const xyz:number[]=[],rgb:number[]=[]
  function carve(rows:string[],x:number,y:number,z:number,s:number,tint:number){
    for(const [j,row] of rows.entries())for(const [k,v] of [...row].entries()){
      if(v!=='1')continue
      const u=x+(k-row.length/2)*s,w=y-j*s
      xyz.push(u,w,z,u+s,w,z,u,w+s,z,u+s,w,z,u+s,w+s,z,u,w+s,z)
      for(let t=0;t<6;t++)rgb.push(tint>>16,(tint>>8)&255,tint&255)
    }
  }
  const glyph=deep?emblems[i-11].map(line=>line.replaceAll('#','1')):marks[i]
  carve(glyph,.31,deep?3.33:3.25,.36,.073,open?gate.color:0x72798b)
  if(!open)carve(['01110','10001','10001','11111','11011','11111'],.18,1.8,.14,.09,0xaaa7ad)
  if(completed)carve(['00001','00010','10100','01000'],-.43,3.2,.35,.063,0xffeda3)
  if(flower)carve(['00100','10101','01110','10101','00100'],1.02,3.27,.35,.068,0xffb2ba)
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('pigment',new T.Uint8BufferAttribute(rgb,3,true))
  return new T.Mesh(g,new T.ShaderMaterial({
    side:T.DoubleSide,vertexShader:'attribute vec3 pigment; varying vec3 c; void main(){c=pigment;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 c; void main(){gl_FragColor=vec4(c,1.);}'
  }))
}

export function home(data:SaveData,detail:Detail=2,explore=false,ultra=false) {
  const scene=new T.Scene()
  const actors=wisp(),kit=gateKit(actors.position,detail)
  const portals:ReturnType<typeof gate>[]=[]
  destinations.forEach((place,i)=>{
    const {gate:p,color,rank,region}=place
    const {open,completed,flower}=destinationState(data,place)
    if(!explore && !open)return
    const portal=gate(!open?0:completed?.85:1,color,kit,rank,region==='depths')
    portals[i]=portal
    portal.name=place.id
    portal.position.set(p.x,0,p.z)
    if(explore || data.unlockedLevel>1){
      if(i>0)portal.rotation.y=i%2?.27:-.33
      portal.add(inscription(place,open,completed,flower))
    }
    scene.add(portal)
  })
  if(explore || data.unlockedLevel>3)scene.add(glades(data.unlockedLevel,detail))
  const trees=woods(data,detail,explore)
  const shade=new T.Mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({
    color:0x0a1020,transparent:true,depthWrite:false,opacity:.57
  }))
  shade.rotation.x=-Math.PI/2
  shade.scale.set(.32,.23,1)
  shade.visible=false
  actors.add(shade)
  const body=actors.getObjectByName('player')!
  function contact(grounded:boolean){
    shade.visible=explore && grounded
    shade.position.set(body.position.x,.063,.055)
  }
  const fringe=moonGarden(detail,ultra)
  scene.add(fringe.root)
  const lights=fireflies()
  const life=awakening(data.unlockedLevel)
  scene.add(...floor(detail),...trees.chunks,actors,lights,life.root)
  if(explore)scene.add(understory(data.unlockedLevel,detail))
  const greeting=explore && data.unlockedLevel>7?welcome():undefined
  if(greeting)scene.add(greeting.root)
  const keepsakes=souvenirs(scene,data.unlockedLevel,detail)
  const reveal=explore?sight(scene,actors,trees.chunks[0]):undefined
  // Garden plots can be replaced and disposed independently.
  const moonlight=illuminate(scene,detail,ultra,0x8ce6da)
  let flowers:T.Group|undefined
  function tend(){
    if(flowers){scene.remove(flowers);dispose(flowers)}
    trees.relight()
    if(data.flowers.length){
      flowers=garden(data)
      reveal?.(flowers)
      scene.add(flowers)
    }
  }
  tend()
  return {fringe,keepsakes,moonlight,scene,actors,lights,trees,life,tend,contact,greeting,portals}
}
