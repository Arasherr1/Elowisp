import * as T from 'three'
import { random } from './art'

// Four rows on a single RG8 sheet. R is pigment relief around a neutral
// 128. G paints local glaze, mineral seams, pollen and other catch lights.
export const surfaces={
  stone:0,bark:1,moss:2,soil:3,leaf:4,cap:5,petal:6,wood:7,
  carved:8,metal:9,glass:10,ice:11,crystal:12,silk:13,coral:14,shell:15
} as const
export type Surface=keyof typeof surfaces
const side=128,width=side*4

export function engrave(){
  const data=new Uint8Array(width*width*2)
  for(const [family,index] of Object.entries(surfaces)){
    const rng=random(81041+index*103)
    const at=(x:number,y:number)=>2*((index%4)*side+(Math.floor(x)&127)+
      (Math.floor(index/4)*side+(Math.floor(y)&127))*width)
    const dot=(x:number,y:number,tone:number,glaze=0)=>{
      const i=at(x,y)
      data[i]=tone
      data[i+1]=glaze
    }
    const dash=(x:number,y:number,w:number,h:number,tone:number,glaze=0)=>{
      for(let j=-h;j<=h;j++){
        const r=Math.round(w*(1-Math.abs(j)/(h+1)*.54))
        for(let k=-r;k<=r;k++)dot(x+k,y+j,tone,glaze)
      }
    }
    // Block in interlocking shadow patches before drawing edges. Wrap every
    // stroke over the seam, including the one-pixel returns on the lit side.
    for(let y=0;y<side;y++)for(let x=0;x<side;x++)dot(x,y,127)
    for(let i=0;i<330;i++){
      const r=1+Math.floor(7*rng()**2)
      dash(128*rng(),128*rng(),r+2,r,[92,110,143,157][i%4])
    }
    switch(family){
      case 'bark': case 'wood': {
        const raw=family==='bark'
        for(let i=0;i<57;i++){
          const start=rng()*128,u=rng()*128,h=10+Math.floor(rng()*60)
          const groove=i%4?79:48
          for(let j=0;j<h;j++){
            const y=start+j
            const x=u+Math.sin(y*Math.PI/16)*(raw?2:1)+2*Math.sin(y*Math.PI/32)+.8*Math.sin(j*.41)
            dot(x,y,groove)
            if(j>h*.13 && j<h*.83)dot(x+1,y,groove+12)
            if(j%13>3)dot(x-1,y,186)
            if(raw && j>h*.62)dot(x+(j-h*.62)*.28,y,91)
          }
        }
        for(const [x,y] of [[24,39],[90,83],[54,112]])for(let j=-9;j<10;j++)for(let k=-5;k<6;k++){
          const r=Math.hypot(j*.56,k+j*.17)
          if(r<5)dot(x+k,y+j,r<1.6?31:r<3?183:r<4?60:147)
        }
        break
      }
      case 'leaf': case 'petal': case 'silk': case 'shell': {
        for(let y=0;y<128;y++)for(let x=0;x<128;x++){
          const u=x%32-16,v=y%32
          const a=family==='shell'?Math.hypot(u,v*.64):family==='silk'?y+x*.6+3*Math.sin(x*Math.PI/32):
            family==='leaf'?y-Math.abs(u)*.72:y+5*Math.sin(x*Math.PI/16)
          const rib=a-Math.floor(a/8)*8
          if(rib<1.1)dot(x,y,193,family==='silk'?121:37)
          if(rib>7)dot(x,y,87)
          if(family==='leaf' && Math.abs(u)<1.7)dot(x,y,u<0?90:209,33)
          if(family==='shell' && v<2)dot(x,y,198,72)
        }
        break
      }
      case 'cap': case 'coral': case 'moss': case 'soil': {
        const organic=family==='moss'||family==='soil'
        for(let i=0;i<(organic?950:320);i++){
          const x=rng()*128,y=rng()*128,r=Math.floor(rng()**3*3)
          const fleck=family==='cap' && i%6===0
          dash(x,y-1,r+1,r,65)
          dash(x,y,r+1,r,i%3?119:173)
          dash(x-.5,y+r,r,0,fleck?237:191,fleck?220:organic?0:58)
          if(family==='coral')dot(x,y,41)
        }
        break
      }
      case 'carved': case 'metal': case 'glass': {
        for(let y=0;y<128;y++)for(let x=0;x<128;x++){
          const v=y%32, u=(x+32*(y>>5))%64
          if(v<=1||u<=1)dot(x,y,v===1||u===1?192:46)
          if(family==='metal' && (v===4||v===28))dot(x,y,216,90)
          if(family==='glass' && ((x+y*2)%64)<4)dot(x,y,206,128)
          const gem=Math.abs(u%16-8)+Math.abs(v-16)
          if(family!=='glass' && (gem===5 || gem===6))dot(x,y,gem===6?76:187,61)
        }
        if(family==='metal')for(let y=5;y<128;y+=32)for(let x=6;x<128;x+=32){
          dash(x,y,2,2,56)
          dash(x,y+1,1,1,176)
          dot(x-1,y+2,237,184)
        }
        break
      }
      case 'ice': case 'stone': case 'crystal': {
        const rock=family==='stone'
        for(let i=0;i<(rock?51:29);i++){
          const u=rng()*128,v=rng()*128
          const rise=rock && i%3?0:(rng()-.5)*2
          const len=6+rng()*51
          let shift=0
          for(let j=0;j<len;j++){
            if(j%4===0)shift+=Math.floor(rng()*3)-1
            const x=u+j,y=v+shift+j*rise
            dot(x,y,rock?52:76)
            if(j%11>2)dot(x,y+1,rock?182:211,rock?(i%5?0:89):134)
            if(!rock && i%2===0)dot(x,y+2,171,54)
          }
        }
      }
    }
    for(let i=0;i<820;i++){
      const j=at(128*rng(),128*rng())
      data[j]=Math.min(238,Math.max(25,data[j]+(i%2?31:-29)))
    }
  }
  return data
}

let sheet:Uint8Array|undefined
export function pigmentTexture(){
  const texture=new T.DataTexture(sheet??=engrave(),width,width,T.RGFormat)
  texture.name='Forest engravings'
  texture.magFilter=texture.minFilter=T.NearestFilter
  texture.needsUpdate=true
  return texture
}
