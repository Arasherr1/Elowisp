import { random } from '../art'

// Radial plate for agarics. The lower four bands trace the gill fans,
// the upper three carry raised scales and their pearl centres.
export const capSize=128
export function capPigments(){
  const r=random(457)
  const n=capSize
  const bits=new Uint8Array(n*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x-n*.5)/56,v=(y-n*.5)/56
    const radius=Math.hypot(u,v),a=Math.atan2(u,v)
    const rib=Math.sin(28*a+8*radius+Math.cos(11*a))+.43*Math.cos(52*a)
    const ring=Math.cos(radius*21+.62*Math.sin(7*a))
    const value=.6*rib+.35*ring+.31*r()-.14
    bits[x+n*y]=value<-.67?18:value<-.16?53:value<.38?88:122
  }
  for(let i=0;i<71;i++){
    const a=i*2.4-.2+r()*.38,d=4+Math.sqrt(r())*46
    const x=Math.round(n*.5+Math.cos(a)*d),y=Math.round(n*.5+Math.sin(a)*d)
    const size=i%4?1:2+Math.round(2*r())
    for(let j=-size;j<=size;j++)for(let k=-size;k<=size;k++){
      const v=Math.abs(j)+Math.abs(k)
      if(v>size*1.42)continue
      bits[x+j+n*(y+k)]=v<size*.63?251:j+k<0?203:158
    }
  }
  return bits
}
