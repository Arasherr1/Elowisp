import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export function random(seed: number) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
}

export function batch(meshes: T.Mesh[]) {
  const geometries = meshes.map(mesh => {
    mesh.updateMatrix()
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
    geo.applyMatrix4(mesh.matrix)
    for (const key of Object.keys(geo.attributes)) {
      if (key !== 'position' && key !== 'color') geo.deleteAttribute(key)
    }
    if (!geo.hasAttribute('color')) {
      const values = new Float32Array(geo.attributes.position.count * 3)
      const { color } = mesh.material as T.MeshBasicMaterial
      for (let i = 0; i < values.length; i += 3) color.toArray(values, i)
      geo.setAttribute('color', new T.BufferAttribute(values, 3))
    }
    return geo
  })
  return new T.Mesh(mergeGeometries(geometries), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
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
