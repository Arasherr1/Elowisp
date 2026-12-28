import { Group, type Mesh } from 'three'
import { batch, oval } from '../art'

// Only dark eye vertices take part in the morph. The scout's two eyes
// close around different centres because its head is tilted.
function eyelids(mesh:Mesh,front:boolean){
  const {position,color}=mesh.geometry.attributes
  const closed=position.clone()
  for(let i=0;i<position.count;i++){
    if(color.getX(i)>.05)continue
    const y=front?.405:position.getX(i)<-.05?.034:.054
    closed.setY(i,y+(position.getY(i)-y)*.12)
  }
  mesh.geometry.morphAttributes.position=[closed]
  mesh.updateMorphTargets()
}

export function wisp(brightness = 1) {
  const cream = 0xfff8e8, milk = 0xfdf4e7

  // Each mesh has its own pivot. Nothing spans the space between the two.
  const tuft = oval(.093,.184,0,.038,.082,.045,cream)
  tuft.rotation.z = -.32
  const companion = batch([
    oval(0,0,0,.207,.196,.185,cream),
    oval(.14,-.078,.018,.124,.069,.112,milk), tuft,
    oval(-.121,.034,.168,.042,.048,.033,0x191521),
    oval(.024,.054,.185,.043,.049,.028,0x140f19),
    oval(.076,-.015,.169,.039,.017,.011,0xffd8c7)
  ])
  companion.name='companion'
  companion.position.set(.115,.64,0)

  // The camera looks down slightly. Seat both eyes high on the +Z side
  // of the head and tilt them with the surface, even when the body flips.
  const eyeY=.405
  const eyes=[-1,1].map(side=>{
    const eye=oval(side*.063,eyeY,.182,.039,.045,.018,side<0?0x191521:0x140f19)
    eye.rotation.set(-.36,side*.36,0)
    return eye
  })
  const body = batch([
    ...eyes,
    oval(0,.345,.05,.166,.179,.149,milk),
    oval(-.027,.187,.069,.119,.132,.108,0xfff9e7),
    oval(-.063,.067,.088,.041,.072,.042,0xfff9e7)
  ])
  eyelids(body,true)
  eyelids(companion,false)
  body.name='player'
  body.position.x=-.36
  for(const mesh of [companion,body]){
    mesh.material.color.setScalar(brightness)
    const {position,color}=mesh.geometry.attributes
    // Shade the underside of the porcelain without tinting the ink eyes.
    for(let i=0;i<position.count;i++){
      if(color.getX(i)<.3)continue
      const h=position.getY(i)-(mesh===body?.32:0)
      const dot=h-.34*position.getX(i)+.24*position.getZ(i)
      const band=dot<-.095? [.57,.65,.83]:dot<.022?[.83,.79,.83]:[1,1,1]
      color.setXYZ(i,color.getX(i)*band[0],color.getY(i)*band[1],color.getZ(i)*band[2])
    }
  }
  const actor = new Group()
  actor.add(companion,body)
  return actor
}
