// Account for typed mesh and texture storage even when the camera culls a
// sector. The renderer can pad or duplicate these bytes on a real device.
export function bytes(scene){
  const data=new Set(),pixels=new Set(),seen=new Set()
  let points=0
  function attribute(a){
    if(!a)return
    const array=a.isInterleavedBufferAttribute?a.data.array:a.array
    if(array)data.add(array.buffer)
  }
  function texture(t){
    if(t?.isTexture && t.image?.data)pixels.add(t.image.data.buffer)
  }
  scene.traverse(obj=>{
    const g=obj.geometry
    if(!g)return
    if(obj.isPoints)points+=g.attributes.position.count
    attribute(obj.instanceMatrix)
    attribute(obj.instanceColor)
    attribute(g.index)
    Object.values(g.attributes).forEach(attribute)
    Object.values(g.morphAttributes).flat().forEach(attribute)
    for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
      if(!mat || seen.has(mat))continue
      seen.add(mat)
      Object.values(mat).forEach(texture)
      for(const uniform of Object.values(mat.uniforms||{}))texture(uniform.value)
    }
  })
  const total=buffers=>[...buffers].reduce((n,b)=>n+b.byteLength,0)
  return [total(data),total(pixels),points]
}
