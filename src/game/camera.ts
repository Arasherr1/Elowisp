import { PerspectiveCamera, Vector3, MathUtils } from 'three'
import { tuning } from './tuning'

const pitch = MathUtils.degToRad(tuning.pitch)
const sin = Math.sin(pitch), cos = Math.cos(pitch)
const focal = 180 / Math.tan(MathUtils.degToRad(tuning.fov / 2))
const d = focal / 36
const eye = new Vector3(0, d * sin + 87 / 36 * cos, d * cos - 87 / 36 * sin)
const pivot = new Vector3(56 / 36, 0, 0)

// Unproject art direction coordinates in the 360×640 frame onto world planes.
export function at(x: number, y: number, z: number) {
  const v = (y - 320) / focal
  const depth = (eye.z - z) / (cos - sin * v)
  return new Vector3((x - 180) * depth / focal, eye.y - depth * (sin + cos * v), z)
}

export function ground(x: number, y: number, height = 0) {
  const v = (y - 320) / focal
  const depth = (eye.y - height) / (sin + cos * v)
  return new Vector3((x - 180) * depth / focal, height, eye.z - depth * (cos - sin * v))
}

export function sizeAt(point: Vector3, pixels: number) {
  return pixels * (d - point.y * sin - point.z * cos) / focal
}

export class View extends PerspectiveCamera {
  resize(width: number, height: number) {
    this.aspect = width / height
    // Match the field of view on the short axis. Turning the device
    // reveals more of the path without shrinking the actors or jump arc.
    this.fov = MathUtils.radToDeg(2 * Math.atan(180 / focal / Math.min(1,this.aspect)))
    this.near = 0.1
    this.far = 80
    this.updateProjectionMatrix()
  }

  private offset=new Vector3()
  resetFollow(x=0,z=0){this.offset.set(x,0,z)}

  follow(player: Vector3,dt:number) {
    this.offset.lerp(player,1-Math.exp(-dt*tuning.follow))
    this.position.add(this.offset)
  }

  private target=new Vector3()
  private ahead=2
  track(x:number,y:number,z:number,dt:number,snap:boolean,direction=0,aiming=false,from=x,to=x,reveal=0){
    // Keep the return arch on screen at the start. Ease the view ahead as the
    // player leaves it and widen only for throws beyond the normal framing.
    const bias=1.12+1.02*MathUtils.smoothstep(x,0,3.4)
    if(snap)this.ahead=bias
    else if(!aiming){
      const lead=direction<-.15?-.58:bias
      this.ahead+=(lead-this.ahead)*(1-Math.exp(-dt*4))
    }
    const pitch=MathUtils.degToRad(22)
    const span=Math.abs(to-from)
    const depth=d*.96+reveal*4.7+Math.max(0,span-6*Math.max(1,this.aspect))*1.98
    const shift=reveal*2.08+Math.min(2.6,.058*depth/Math.min(1,this.aspect))
    const lead=span && (span>2 || aiming)?MathUtils.clamp((from+to)/2-x,-3.7,3.7):this.ahead
    const target=this.target.set(x+lead,y+depth*Math.sin(pitch)+shift*Math.cos(pitch),
      z+depth*Math.cos(pitch)-shift*Math.sin(pitch))
    this.position.lerp(target,snap?1:1-Math.exp(-dt*tuning.follow))
    this.rotation.set(-pitch,0,0)
  }

  orbit(time: number) {
    const angle = (1 - Math.cos(time * 2 * Math.PI / tuning.orbit)) * .086
    this.position.copy(eye).sub(pivot).applyAxisAngle(this.up, angle).add(pivot)
    this.rotation.set(-pitch, angle, 0, 'YXZ')
  }
}
