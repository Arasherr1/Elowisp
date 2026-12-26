import * as T from 'three'
import { random } from '../../art'

// Periodic noise tile. Broad billows, ridged stone, leaf clumps and the
// fine highlight mask fit into one nearest-filtered lookup. Cache only CPU data.
let pixels: Uint8Array | undefined
function reliefTile() {
  const rand=random(2718)
  const field=new Float32Array(256*256)
  const sums=new Float32Array(field.length)
  const data=new Uint8Array(field.length*4)
  for(let size=64;size>=1;size/=2){
    for(let i=0;i<field.length;i+=size)field[i]=rand()-.5
    for(let y=0;y<256;y++){
      const a=(y-y%size)*256, b=(a+size*256)&65535
      const v=(y%size)/size, fy=v*v*(3-2*v)
      for(let x=0;x<256;x++){
        const l=x-x%size, r=(l+size)&255
        const u=(x%size)/size, fx=u*u*(3-2*u)
        const top=field[a+l]*(1-fx)+field[a+r]*fx
        const bottom=field[b+l]*(1-fx)+field[b+r]*fx
        const n=top*(1-fy)+bottom*fy
        const k=y*256+x
        sums[k]+=n*Math.sqrt(size/64)
        if(size===16)data[4*k]=T.MathUtils.clamp(127+sums[k]*175,0,255)
        if(size===8)data[4*k+1]=Math.min(255,Math.abs(sums[k])*308)
        if(size===4)data[4*k+2]=128+Math.floor(n*241)
        if(size===1)data[4*k+3]=Math.floor((n+.5)*255)
      }
    }
  }
  return data
}

export function reliefTexture() {
  const tex=new T.DataTexture(pixels??=reliefTile(),256,256)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=tex.minFilter=T.NearestFilter
  tex.needsUpdate=true
  return tex
}
