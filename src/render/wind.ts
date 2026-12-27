import * as T from 'three'
import { Shape,tau,polar } from './obstacles/carving'
import type { Thief } from '../game/thief'
import { batch, oval, random } from './art'

export function thiefModel() {
  const animal = new T.Group()
  const fur = 0x45365b, ink = 0x241e3a
  const ears = [-1,1].map(side=>{
    const ear = oval(.13+side*.22,.85,.03,.11,.21,.08,ink)
    ear.rotation.z=-side*.54
    return ear
  })
  const scarf=new Shape()
  for(const side of [-1,1]){
    const x=.13+side*.22
    scarf.face(0xdc8a80,[x-.059,.808,.097],[x+side*.072,.989,.08],[x+.06,.818,.1])
    for(let i=0;i<3;i++){
      const y=.57-i*.037
      scarf.face(i%2?0xa57581:0xe6ac94,[.15+side*.201,y,.32],
        [.16+side*(.354-i*.025),y+.033,.282],[.15+side*.219,y-.015,.28])
    }
  }
  for(const side of [-1,1])scarf.blade([-.074,.467,0],[-.614,.404+side*.154,side*.119],.123,.046,0xa8334b,0xf7794d)
  scarf.spar([.13,.439,.231],[.13,.333,.286],.061,.041,0xde6740,0xffda83,5)
  const body = batch([scarf.mesh(),
    oval(-.06,.38,0,.36,.29,.24,fur),
    oval(.13,.62,0,.35,.32,.28,fur),
    ...ears,
    oval(.16,.62,.17,.34,.21,.175,ink),
    oval(.08,.69,.337,.055,.085,.036,0xfffce0),
    oval(.096,.691,.367,.021,.039,.012,ink),oval(.317,.691,.34,.021,.039,.012,ink),
    oval(.301,.69,.309,.049,.077,.034,0xfffce0),
    oval(.206,.55,.35,.067,.045,.041,0xf09f83),
    oval(.095,.32,.21,.11,.15,.07,ink),
    oval(.30,.34,-.095,.098,.15,.07,ink),
    oval(.05,.44,.19,.25,.054,.08,0xe47666),
  ])
  const tail = batch([oval(-.16,.06,0,.21,.115,.12,ink),
    oval(-.32,.15,0,.21,.14,.16,0x835578),
    oval(-.44,.23,0,.197,.17,.16,ink),
    oval(-.53,.32,0,.164,.162,.154,0xf59772)])
  tail.position.set(-.29,.39,-.03)
  const legs = [-1,1].map(side=>{
    const leg=oval(0,-.128,0,.105,.173,.094,ink)
    leg.geometry.translate(0,-.64,0)
    leg.position.set(-.06+side*.155,.28,-side*.10)
    return leg
  })
  animal.add(body,tail,...legs)
  animal.scale.setScalar(1.25)
  return {animal,tail,legs}
}

function sundial() {
  const s=new Shape()
  s.shell(0,0,12,[[.007,.62,0],[.093,.565,0x67434a],[.132,.456,0xe7b75f],[.143,0,0x4d354e]])
  s.star(0,.154,0,.363,0xffed86)
  s.spar([0,.136,0],[.124,.472,-.042],.063,.023,0xbb6036,0xffdf81)
  for(let i=0;i<12;i++){
    const a=tau*i/12
    s.blade(polar(0,.143,0,a,.418),polar(0,.102,0,a,.649),i%3?.048:.088,.046,0xe0893e,0xffefaa)
  }
  const dial=s.mesh()
  dial.position.set(33,0,-1.45)
  return dial
}

export function windFX(start:number) {
  const root=new T.Group()
  const {animal,tail,legs}=thiefModel()
  const rand=random(234)
  const motes=Array.from({length:87},()=>({
    offset:rand()*22, y:.68+rand()*3.7, z:rand()*12-7, speed:4+rand()*4
  }))
  // Mix blades, tumbling pollen and long pale gusts in a single draw.
  const gust=new T.InstancedMesh(
    new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false}),
    motes.length
  )
  motes.forEach((_,i)=>gust.setColorAt(i,new T.Color(i%4===2?0xffdf74:i%4===1?0x80a34c:0xfffeed)))
  gust.frustumCulled=false
  const node=new T.Object3D()
  const dial=sundial()
  root.add(gust,animal,dial)
  let lastX=start, drift=0, previous=0
  function update(time:number,wind:number,x:number,thief:Thief,reduced=false) {
    dial.material.color.setScalar(wind>0?1.36:.82)
    if(reduced)time=0
    const running=thief.state==='steal'||thief.state==='flee'
    const stride=running?Math.sin(time*17):0
    if(Math.abs(lastX-thief.x)>.0001)animal.scale.x=1.25*Math.sign(thief.x-lastX)
    lastX=thief.x
    animal.visible=thief.state!=='gone'
    animal.position.set(thief.x,.022+.081*Math.abs(stride),thief.z)
    legs[0].rotation.z=stride*.94
    legs[1].rotation.z=-stride*.94
    tail.rotation.z=.21*Math.sin(time*5)+.27*stride
    drift+=wind*(time-previous)*.58
    previous=time
    gust.visible=!!wind && !reduced
    if(!gust.visible)return
    gust.material.opacity=Math.min(.83,Math.abs(wind)*.63)
    motes.forEach(({offset,y,z,speed},i)=>{
      const sweep=T.MathUtils.euclideanModulo(offset+drift*speed,22)-8.6
      const wave=time*2+offset
      node.position.set(x+sweep,y+Math.sin(wave)*.22,z)
      const streak=i%4===0
      node.scale.set(streak?.67+speed*.095:i%4===1?.22:.086,streak?.032:.075,1)
      node.rotation.z=streak?Math.cos(wave)*.045:wave*2
      node.updateMatrix()
      gust.setMatrixAt(i,node.matrix)
    })
    gust.instanceMatrix.needsUpdate=true
  }
  return { root,update }
}
