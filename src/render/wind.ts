import * as T from 'three'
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
  const body = batch([
    oval(-.06,.38,0,.36,.29,.24,fur),
    oval(.13,.62,0,.35,.32,.28,fur),
    ...ears,
    oval(.16,.62,.17,.34,.21,.175,ink),
    oval(.08,.69,.337,.052,.082,.032,0xfffce0),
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
    leg.geometry.translate(0,-.72,0)
    leg.position.set(-.06+side*.155,.28,-side*.10)
    return leg
  })
  animal.add(body,tail,...legs)
  animal.scale.setScalar(1.25)
  return {animal,tail,legs}
}

function sundial() {
  const stone = oval(0,.054,0,.48,.07,.48,0x777587)
  const split = [-1,1].map(side=>{
    const star = new T.Shape()
    star.moveTo(0,-.34)
    star.lineTo(.08,-.08)
    star.lineTo(.31,0)
    star.lineTo(.08,.08)
    star.lineTo(0,.34)
    const half=new T.Mesh(new T.ShapeGeometry(star),new T.MeshBasicMaterial({ color:0xffefab }))
    half.rotation.x=-Math.PI/2
    half.scale.x=side
    half.position.set(side*.025,.134,0)
    return half
  })
  const dial=batch([stone,...split,oval(.39,.084,0,.084,.046,.087,0xffde7c)])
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
  root.add(gust,animal,sundial())
  let lastX=start, drift=0, previous=0
  function update(time:number,wind:number,x:number,thief:Thief) {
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
    gust.visible=!!wind
    if(!wind)return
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
