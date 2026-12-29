import { MathUtils, Vector3 } from 'three'
import { impact } from './impact'

const {smoothstep:S,lerp}=MathUtils
export const crossingTime=30.25,releaseTime=30.29,landingTime=32.7,closeUpTime=31.28
export const quietCrossing=3.12,quietLanding=5
const lift=.072
// The quill trails the breast on our side of the threshold. A short
// up-current checks its fall, then it glides broadside across the clinker.
export function fallout(point:Vector3,delta:number,calm:boolean){
  const u=S(delta,calm?-1.84:releaseTime-landingTime,0)
  const flutter=calm?0:Math.sin(Math.PI*u)
  const ash=S(delta,0,1.3)
  point.set(lerp(50.62,impact.x,u)+flutter*(.57*Math.sin(7.2*u)+.19),
    lerp(8.08,impact.y+lift*(calm?1.54:1),u)+.32*flutter*Math.sin(8*u)-ash*.19,
    lerp(-13.44,impact.z,u)-.68*flutter*Math.cos(u*6.3))
  return u
}
