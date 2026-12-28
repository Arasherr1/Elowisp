import { crc32,deflateSync } from 'node:zlib'
import { minerals } from '../../src/render/depths/minerals.ts'

function chunk(name,data){
  const n=Buffer.alloc(4),crc=Buffer.alloc(4)
  n.writeUInt32BE(data.length)
  const info=Buffer.concat([Buffer.from(name),data])
  crc.writeUInt32BE(crc32(info))
  return Buffer.concat([n,info,crc])
}

export function pixels(width,height,background=0x080f22) {
  return {width,height,rgb:new Uint32Array(width*height).fill(background)}
}

export function png({width,height,rgb},scale=1) {
  const size=Buffer.alloc(13)
  size.writeUInt32BE(width*scale)
  size.writeUInt32BE(height*scale,4)
  size[8]=8
  size[9]=2
  const raw=Buffer.alloc((3*width*scale+1)*height*scale)
  let n=0
  for(let y=0;y<height*scale;y++){
    n++
    for(let x=0;x<width*scale;x++) {
      const col=rgb[Math.floor(y/scale)*width+Math.floor(x/scale)]
      raw[n++]=col>>16
      raw[n++]=col>>8
      raw[n++]=col
    }
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',size),
    chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
}

export function sheet(images,gap=2) {
  const {height,width}=images[0]
  const dst=pixels(images.length*(width+gap)-gap,height,0x263957)
  images.forEach(({rgb},i)=>{
    for(let y=0;y<height;y++)dst.rgb.set(rgb.subarray(y*width,(y+1)*width),y*dst.width+i*(width+gap))
  })
  return dst
}

// Independent asset inspection. Orthographic, flat sRGB and no game shaders.
// Triangulate in the same order as Grove to check the quantised surface.
export function preview({faces,data,angle=0,detail=2}) {
  const image=pixels(204,360)
  const {width,height,rgb}=image
  const depth=new Float32Array(rgb.length).fill(-Infinity)
  function project([x,y,z]){
    const a=x*Math.cos(angle)+z*Math.sin(angle)
    const b=z*Math.cos(angle)-x*Math.sin(angle)
    return [width/2+a*33,314-(y-.16*b)*33,b+.16*y]
  }
  function triangle(color,[x,y,z],[ax,ay,az],[bx,by,bz]){
    const dx=ax-x,dy=ay-y,ex=bx-x,ey=by-y,d=dx*ey-dy*ex
    if(Math.abs(d)<1e-8)return
    for(let j=Math.max(0,Math.floor(Math.min(y,ay,by)));j<=Math.min(height-1,Math.max(y,ay,by));j++){
      for(let i=Math.max(0,Math.floor(Math.min(x,ax,bx)));i<=Math.min(width-1,Math.max(x,ax,bx));i++){
        const s=i+.5-x,t=j+.5-y
        const u=(s*ey-t*ex)/d,v=(t*dx-s*dy)/d
        if(u<0 || v<0 || u+v>1)continue
        const p=j*width+i,h=z+u*(az-z)+v*(bz-z)
        if(h>depth[p]){
          depth[p]=h
          rgb[p]=color
        }
      }
    }
  }
  function paint(color,...points){
    const p=points.map(project)
    for(let k=2;k<p.length;k++)triangle(color,p[0],p[k-1],p[k])
  }
  if(faces){
    for(const f of faces)if(f.tier<=detail)paint(data.palette[f.color],...f.points)
  }else minerals({...data,sites:[[0,0,1,1,0]]},detail,paint)
  return image
}

export function comparison(a,b) {
  let changed=0,coverage=0,edge=0
  for(let i=0;i<a.rgb.length;i++){
    const s=a.rgb[i],t=b.rgb[i]
    if(s!==t)changed++
    if(s!==0x080f22 || t!==0x080f22)coverage++
    if((s===0x080f22)!==(t===0x080f22))edge++
  }
  return {coveragePixels:coverage,differentPixels:changed,silhouettePixels:edge,
    changeFraction:changed/coverage,silhouetteFraction:edge/coverage}
}
