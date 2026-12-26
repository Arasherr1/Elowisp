import { Group } from 'three'
import { batch, oval } from '../art'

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

  const body = batch([
    oval(0,.345,.05,.166,.179,.149,milk),
    oval(-.027,.187,.069,.119,.132,.108,0xfff9e7),
    oval(-.063,.067,.088,.041,.072,.042,0xfff9e7)
  ])
  body.name='player'
  body.position.x=-.36
  for(const mesh of [companion,body])mesh.material.color.setScalar(brightness)
  const actor = new Group()
  actor.add(companion,body)
  return actor
}
