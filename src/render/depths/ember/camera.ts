import { MathUtils, Vector3, Quaternion } from 'three'
import type { View } from '../../../game/camera'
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
  [17.3,33,24,-.11,.3,.53,51,9,-3],
  [19.55,36,26,.28,.34,.36,50,10,-3],
  [21.5,29,21,.39,.22,.62,50,10,-3],
  [23.4,24,17,.04,.17,.71,50,6,-2],
  [25.32,11.6,12.5,.52,.28,0,50.2,5.15,-1.65],
  [27.82,11,12,.61,.24,0,50.2,5.15,-1.65],
  [29.2,24,18,.32,.14,.59,50,6,-2],
  [31,29,24,.07,.06,.58,50,8,-3],
  [34,43,38,.09,.09,.36,50,10,-5]
]
const tableau:Shot=[0,15,15,.33,.25,0,50.2,5.2,-1.3]
export function rebirth(d:EmberDirector,camera:View,reduced:boolean){
  const start=camera.position.clone(),rotation=camera.quaternion.clone()
  const target=new Vector3(),goal=new Quaternion(),shot=tableau.slice()
  d.begin(reduced)
  function frame(t:number){
    if(!reduced){
      let i=0
      while(i<shots.length-2&&shots[i+1][0]<t)i++
      const a=shots[i],b=shots[i+1],u=MathUtils.smoothstep(t,a[0],b[0])
      for(let k=1;k<shot.length;k++)shot[k]=MathUtils.lerp(a[k],b[k],u)
    }
    const [,narrow,wide,yaw,pitch,follow,x,y,z]=shot
    const dist=MathUtils.lerp(narrow,wide,MathUtils.smoothstep(camera.aspect,1,1.83))
    target.set(x,y,z).lerp(d.power.bird.value,follow)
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
