import * as T from 'three'
import { bayer } from './art'

// Perspective projection gives gl_FragCoord.w = 1 / view depth. Cut away only
// fragments in front of the two actors. Each has its own moving silhouette.
const cutaway = bayer.replace('pattern','veilPattern') + `
  uniform vec4 wispBody, wispScout;
  float veil(vec4 target) {
    float front=target.z-1./gl_FragCoord.w;
    if(front<.02)return 0.;
    float r=distance(gl_FragCoord.xy,target.xy)/target.w;
    return (1.-smoothstep(.43,1.,r))*smoothstep(.02,.25,front);
  }
`

export function sight(scene:T.Scene,actors:T.Group,sky?:T.Object3D,occluders:T.Object3D=scene) {
  const body=new T.Vector4(), scout=new T.Vector4()
  const pos=new T.Vector3(),size=new T.Vector2()
  const player=actors.getObjectByName('player')!,companion=actors.getObjectByName('companion')!
  scene.onBeforeRender=(renderer,_scene,camera)=>{
    renderer.getDrawingBufferSize(size)
    function project(actor:T.Object3D,height:number,target:T.Vector4){
      pos.set(0,height,0).applyMatrix4(actor.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      const depth=-pos.z
      pos.applyMatrix4(camera.projectionMatrix)
      const radius=.74*size.x*.5*camera.projectionMatrix.elements[0]/depth
      target.set((pos.x+1)*size.x*.5,(pos.y+1)*size.y*.5,depth,radius)
    }
    project(player,.27,body)
    project(companion,0,scout)
  }
  // Preserve existing foliage, lighting and gate shader customizations. A
  // shared material only needs one hook, even across many instanced patches.
  const seen=new WeakSet<T.Material>()
  function attach(root:T.Object3D){
    root.traverse(obj=>{
      if(obj===sky || obj.parent===actors || !(obj instanceof T.Mesh || obj instanceof T.Points))return
      const materials:T.Material[]=Array.isArray(obj.material)?obj.material:[obj.material]
      for(const m of materials){
        if(seen.has(m))continue
        seen.add(m)
        const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
        m.customProgramCacheKey=()=>key+'-veil'
        m.onBeforeCompile=(shader,renderer)=>{
          previous(shader,renderer)
          shader.uniforms={...shader.uniforms,wispBody:{value:body},wispScout:{value:scout}}
          shader.fragmentShader=cutaway+shader.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, `$&
            if(max(veil(wispBody),veil(wispScout))>veilPattern())discard;
          `)
        }
      }
    })
  }
  attach(occluders)
  return attach
}
