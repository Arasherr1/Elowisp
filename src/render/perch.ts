import * as T from 'three'
import type { Position } from '../game/player'

export function ring(p:Position,r:number,color=0xffdb7c){
  const circle=new T.Mesh(new T.RingGeometry(r*.88,r,32),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
  circle.rotation.x=-Math.PI/2
  circle.position.set(p.x,p.y+.094,p.z)
  return circle
}

export function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}))
  mesh.position.set(x,y,z)
  return mesh
}

export function beam(a:Position,b:Position,r:number,color:number){
  const start=new T.Vector3().copy(a),end=new T.Vector3().copy(b)
  const mesh=box(0,0,0,r,r,start.distanceTo(end),color)
  mesh.position.lerpVectors(start,end,.5)
  mesh.lookAt(end)
  return mesh
}
