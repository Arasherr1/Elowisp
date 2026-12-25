import type { SaveData } from '../game/save'
import { active } from '../game/home'
import * as T from 'three'
import { at, sizeAt, ground } from '../game/camera'
import { batch, oval, random, bayer } from './art'
import { leaf } from './models/leaf'
import { rock, mushroom } from './models/props'

export function woods(data:SaveData) {
  const rng = random(9)
  const backdrop: T.Mesh[] = []
  const foreground: T.Mesh[] = []
  const props: T.Mesh[] = []
  function stem(p: T.Vector3, q: T.Vector3, radius: number, color: number) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius*.7,radius,p.distanceTo(q),6),new T.MeshBasicMaterial({color}))
    mesh.position.lerpVectors(p,q,.5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),p.clone().sub(q).normalize())
    return mesh
  }
  // Streaks of bark and the roots silhouetted behind the clearing.
  function bark(x: number,y: number,w: number,h: number,tilt: number, z: number) {
    for(let i=0;i<215;i++){
      const u=(rng()-.5)*w, v=(rng()-.5)*h
      const a = at(x+u*Math.cos(tilt)-v*Math.sin(tilt),y+u*Math.sin(tilt)+v*Math.cos(tilt),z+rng()*.2)
      const b = a.clone().add(new T.Vector3(Math.sin(tilt),Math.cos(tilt),0).multiplyScalar(sizeAt(a,(.07+rng()*.27)*h)))
      backdrop.push(stem(a,b,sizeAt(a,.35+rng()*1.7),[0x1f151d,0x17131e,0x100f1b,0x1a121b][i%4]))
    }
  }
  bark(231,228,24,148,.109,-10)
  bark(233,134,46,44,.04,-10)
  bark(312,61,77,45,-.34,-11)
  bark(82,367,39,143,.95,-7)
  bark(306,351,20,119,-1.31,-8)
  const leaves = [
    [158,209,-7.4,131,.153,.27,1.04],[80,240,-7,129,.19,.235,.82],[-6,234,-7.2,118,.26,.13,.76],
    [1,276,-5,105,.03,.32,.82],[139,294,-3.8,98,.13,.189,1.34],
    [18,329,-3.1,99,.03,.154,1.18],[370,220,-6,98,-.22,.08,1.16],
    [383,267,-6,94,-.38,.05,1.25],[333,381,-1,98,-.16,.05,1.03],
    [337,447,4.2,124,-.25,-.16,.92],[31,426,5.6,120,.28,-.097,.8],
    [91,442,6.9,151,.44,-.21,.83],[19,471,5.1,77,.02,-.21,.68],
    [254,465,4.8,78,-.25,-.21,.59],[146,493,5.8,156,.36,-.32,.29],[239,513,5.15,104,-.11,-.29,.54]
  ]
  leaves.forEach(([x,y,z,w,tilt,angle,brightness],i)=>{
    const p=at(x,y,z), radius=sizeAt(p,w/2)
    const model=leaf(brightness,9+i)
    model.position.copy(p)
    model.rotation.set(angle,0,-tilt,'ZXY')
    model.scale.setScalar(radius)
    if(data.unlockedLevel>1 && z<0 && y>260 && x<150)model.position.y+=1.4
    const layer = z>0 ? foreground:backdrop
    layer.push(model,stem(p,at(x-18,z>0?517:y+113,z-.7),radius*.028,z>0 ? 0x0d2224 : 0x0c131e))
  })
  for(let i=0;i<40;i++) {
    const x=rng()*440-40,y=353+rng()*65
    const p=at(x,y,-2-rng()*3)
    const shrub=oval(p.x,p.y,p.z, .3+rng()*.63, .1+rng()*.19,.4,[0x0e1922,0x0c1a22,0x163132,0x122227][i%4])
    shrub.rotation.z=rng()-.5
    backdrop.push(shrub)
  }
  for (const [x,y,width,light] of [[119,420,43,1],[130,427,29,.6],[280,445,28,.79],[301,430,32,.61],[7,423,42,.73],[361,445,40,.84],[92,500,39,.59],[113,500,21,.7]]) {
    const id=x===119?'mushroom-a':x===280?'mushroom-b':''
    const brightness=active(data,id)?1.78:data.awakened.includes(id)?1.35:light
    const mesh=mushroom(brightness,x)
    mesh.position.copy(ground(x,y))
    mesh.scale.setScalar(sizeAt(mesh.position,width))
    if(light<.9)mesh.rotation.y=1
    props.push(mesh)
  }
  for (const [x,y,width,light] of [[294,486,53,1],[248,442,32,1.2],[268,456,36,.85],[141,437,22,1.2],[165,420,28,1.2],[176,466,30,1.17],[410,507,116,.97]]) {
    const mesh=rock(light,x)
    mesh.position.copy(ground(x,y))
    mesh.scale.setScalar(sizeAt(mesh.position,width))
    props.push(mesh)
  }
  for (let i=0;i<18;i++){
    const p=ground(rng()*360,403+rng()*104)
    if(Math.abs(p.x-1.5+p.z*.68)<1.3)continue
    const flower=oval(p.x,.15+rng()*.21,p.z,.061,.075,.056,i%2?0x8d5267:0x663e58)
    props.push(flower,stem(flower.position,new T.Vector3(p.x,0,p.z),.012,0x255242))
  }
  // A broken canopy casts broad shadows across the moss.
  for (let i=0;i<78;i++) {
    const p=ground(rng()*388-14,460+rng()*56)
    const patch=oval(p.x,.068,p.z,.16+rng()*.66,.047,.36,[0x122c2d,0x163435,0x102427,0x1e4742][i%4])
    patch.rotation.y=rng()*3
    props.push(patch)
  }
  const front=batch(foreground)
  const center = { value:new T.Vector2(-1,-1) }
  front.material.onBeforeCompile = shader => {
    shader.uniforms.center = center
    shader.fragmentShader = 'uniform vec2 center;\n'+bayer+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      if(distance(gl_FragCoord.xy,center)<42. && pattern()>.25) discard;
    `)
  }
  return { chunks:[batch(backdrop),batch(props),front],center }
}
