import { MathUtils, Vector3, Quaternion } from 'three'
import type { View } from '../../../game/camera'
import { closeUpTime } from './feather'
import type { EmberDirector } from './director'

// [time, horizontal distance on a narrow screen, wide distance,
// orbit in radians, elevation ratio, fraction of camera tracking the bird,
// stationary focus x / y / z]. Blend the framing, not the projection.
type Shot=[number,number,number,number,number,number,number,number,number]
const shots:Shot[]=[
  [0,19,17,0,.36,.24,50,4,-1],
  [3.3,24,19,-.24,.29,.35,50,5,-2],
  [4.5,21,16,-.32,.18,.63,50,5,-2],
  [6.4,10,13.65,-.08,.1,.75,50,5.8,-3],
  [7,10,13.65,-.08,.1,.75,50,5.8,-3],
  [8.5,23,16,-.09,.02,.85,50,6,-3],
  [10,24,18,.18,.1,.8,47,7,-3],
  [12.5,24,18,.38,.23,.74,43,8,-4],
  [14.25,19,15,-.12,.19,.84,45,7,-3],
  [15.4,20,15,-.28,.07,.94,50,7,-2],
  [17.3,32,24,-.11,.23,.66,51,10,-3],
  [19.55,35,27,.16,.28,.48,50,11,-3],
  [21.5,29,21,.31,.23,.77,48,10,-3],
  [23.4,23,17,.19,.14,.82,49,7,-2],
  [25.65,20,13,.08,.16,.54,50.2,4.87,-1.65],
  [27,24,17,-.23,.12,.42,50.2,5.42,-2],
  [28.46,26,20,-.16,.09,.3,50.5,7.65,-9.6],
  [29.9,30.5,22.7,.03,.066,.01,50.5,8.69,-15.6],
  [31.28,27.4,19,.09,.006,0,50.5,8.23,-15.4],
]
const tableau:Shot=[0,31,29,.18,.545,0,50.5,6.5,-14.85]
export function rebirth(d:EmberDirector,camera:View,reduced:boolean){
  const start=camera.position.clone(),rotation=camera.quaternion.clone()
  const target=new Vector3(),goal=new Quaternion(),shot=tableau.slice()
  d.begin(reduced)
  function frame(t:number){
    // Cut on the falling quill once the last tail vane has cleared the
    // threshold. Track the same world-space point all the way to the sea.
    if(!reduced && t>=closeUpTime){
      const s=MathUtils.smootherstep(t,closeUpTime,32.87)
      const ease=MathUtils.smoothstep(t,32.62,34)
      const dist=4.58-1.12*s+.89*ease
      target.copy(d.power.quill.value)
      target.y+=.16-.11*s+.12*ease
      camera.position.set(.29+1.35*s,dist*(.19+.61*s),dist).add(target)
      camera.lookAt(target)
      return
    }
    if(!reduced){
      let i=0
      while(i<shots.length-2&&shots[i+1][0]<t)i++
      const a=shots[i],b=shots[i+1],u=MathUtils.smoothstep(t,a[0],b[0])
      for(let k=1;k<shot.length;k++)shot[k]=MathUtils.lerp(a[k],b[k],u)
    }
    const [,narrow,wide,yaw,pitch,follow,x,y,z]=shot
    const dist=MathUtils.lerp(narrow,wide,MathUtils.smoothstep(camera.aspect,1,1.83))
    target.set(x,y,z).lerp(d.power.bird.value,follow)
    if(!reduced)target.lerp(d.power.quill.value,MathUtils.smoothstep(t,30.62,closeUpTime))
    camera.position.set(Math.sin(yaw)*dist,dist*pitch,Math.cos(yaw)*dist).add(target)
    camera.lookAt(target)
    const blend=MathUtils.smootherstep(t,0,reduced?1.65:3.3)
    goal.copy(camera.quaternion)
    camera.position.lerp(start,1-blend)
    camera.quaternion.slerpQuaternions(rotation,goal,blend)
  }
  return {duration:d.duration,frame,update(t:number){
    d.seek(t)
    frame(t)
    return false
  }}
}
