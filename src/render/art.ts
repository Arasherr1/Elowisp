import * as T from 'three'

export function random(seed: number) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
}

export function batch(meshes: T.Mesh[]) {
  // Expand directly into the final flat buffers. The order is significant
  // for the eye morph, and no intermediate normals, UVs or clones are needed.
  let count=0
  for(const {geometry:g} of meshes)count+=g.index?.count??g.attributes.position.count
  const positions=new Float32Array(count*3), colors=new Float32Array(count*3)
  const v=new T.Vector3()
  let offset=0
  for(const mesh of meshes){
    mesh.updateMatrix()
    const {attributes,index}=mesh.geometry
    const n=index?.count??attributes.position.count
    const tint=(mesh.material as T.MeshBasicMaterial).color
    for(let i=0;i<n;i++){
      const j=index?index.getX(i):i
      v.fromBufferAttribute(attributes.position,j).applyMatrix4(mesh.matrix).toArray(positions,offset)
      if(attributes.color)v.fromBufferAttribute(attributes.color,j).toArray(colors,offset)
      else tint.toArray(colors,offset)
      offset+=3
    }
  }
  const merged=new T.BufferGeometry()
  merged.setAttribute('position',new T.BufferAttribute(positions,3))
  merged.setAttribute('color',new T.BufferAttribute(colors,3))
  return new T.Mesh(merged,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}

export function oval(x: number, y: number, z: number, w: number, h: number, depth: number, color: number) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color }))
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, depth)
  return mesh
}

export const bayer = `
float pattern() {
  ivec2 p = ivec2(mod(gl_FragCoord.xy, 4.0));
  float[16] m = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  return (m[p.x+p.y*4]+.5)/16.;
}`

export function dispose(root: T.Object3D) {
  const resources = new Set<T.BufferGeometry|T.Material|T.Texture>()
  root.traverse(obj => {
    if (obj instanceof T.InstancedMesh) obj.dispose()
    if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Line) {
      resources.add(obj.geometry)
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for(const mat of mats) {
        if(resources.has(mat))continue
        resources.add(mat)
        for(const prop of Object.values(mat)) if(prop instanceof T.Texture)resources.add(prop)
        if(mat instanceof T.ShaderMaterial)for(const uniform of Object.values(mat.uniforms))
          if(uniform.value instanceof T.Texture)resources.add(uniform.value)
      }
    }
  })
  resources.forEach(resource=>resource.dispose())
}
