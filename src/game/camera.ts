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
    this.fov = MathUtils.radToDeg(2 * Math.atan(180 / focal / this.aspect))
    this.near = 0.1
    this.far = 80
    this.updateProjectionMatrix()
  }

  private offset=new Vector3()
  resetFollow(){this.offset.set(0,0,0)}

  follow(player: Vector3,dt:number) {
    this.offset.lerp(player,1-Math.exp(-dt*tuning.follow))
    this.position.add(this.offset)
  }

  private target=new Vector3()
  private ahead=2.7
  track(x:number,y:number,z:number,dt:number,snap:boolean,direction=0,aiming=false){
    if(snap)this.ahead=2.7
    else if(!aiming && Math.abs(direction)>.15)this.ahead+=((direction<0?-.75:2.7)-this.ahead)*(1-Math.exp(-dt*3))
    const pitch=MathUtils.degToRad(25)
    const depth=d*1.54
    const target=this.target.set(x+this.ahead,y+depth*Math.sin(pitch)+1.75,z+depth*Math.cos(pitch)-.82)
    this.position.lerp(target,snap?1:1-Math.exp(-dt*tuning.follow))
    this.rotation.set(-pitch,0,0)
  }

  orbit(time: number) {
    const angle = (1 - Math.cos(time * 2 * Math.PI / tuning.orbit)) * .086
    this.position.copy(eye).sub(pivot).applyAxisAngle(this.up, angle).add(pivot)
    this.rotation.set(-pitch, angle, 0, 'YXZ')
  }
}
