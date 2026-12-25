import { Group } from 'three'
import { batch, oval } from '../art'

export function wisp(brightness = 1) {
  const cream = 0xfff8e8, milk = 0xfdf4e7
  const ear = oval(.16,.9,0,.044,.11,.05,cream)
  ear.rotation.z = -.32
  const head = batch([
    oval(.06,.68,0,.255,.24,.22,cream),
    oval(.21,.595,.015,.14,.083,.128,milk), ear,
    oval(-.125,.69,.185,.049,.058,.034,0x191521),
    oval(.026,.719,.218,.052,.06,.031,0x140f19),
    oval(.085,.63,.21,.05,.022,.009,0xffd8c7)
  ])
  const neck = oval(-.16,.46,.04,.198,.061,.069,cream)
  neck.rotation.z=.57
  const tail = batch([neck,
    oval(-.19,.395,.063,.182,.058,.07,cream),
    oval(-.335,.385,.089,.171,.183,.164,milk),
    oval(-.39,.223,.107,.119,.144,.11,0xfff9e7),
    oval(-.402,.073,.127,.048,.08,.042,0xfff9e7)
  ])
  for (const mesh of [head,tail]) mesh.material.color.setScalar(brightness)
  const actor = new Group()
  actor.add(head, tail)
  return actor
}
