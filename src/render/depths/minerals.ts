import type { Point } from '../biomes/mesh'
import type { Detail } from '../quality'

type Deposit = { palette:number[], sites:number[][], facets:string }

// Consume the offline survey only when building the spring. All pieces go
// into the existing ridge batch, with its normal grain and distance haze.
export function minerals(data:Deposit,detail:Detail,place:(color:number,...p:Point[])=>void){
  const packed=atob(data.facets)
  const byte=(i:number)=>packed.charCodeAt(i)
  const word=(i:number)=>byte(i)|byte(i+1)<<8
  const end=2+6*word(0)
  const coord=(i:number)=>(word(i)-32768)/128
  for(const [x,z,width,height,swap] of data.sites){
    const points:Point[]=[]
    for(let i=2;i<end;i+=6)points.push([x+coord(i)*width,coord(i+2)*height,z+coord(i+4)])
    for(let i=end;i<packed.length;){
      const flags=byte(i++), n=3+(flags>>7)
      if(((flags>>5)&3)<=detail){
        let key=flags&31
        if(swap && key>=5 && key<15)key+=key<10?5:-5
        const color=data.palette[key]
        const a=points[word(i)],b=points[word(i+2)],c=points[word(i+4)]
        if(n===4)place(color,a,b,c,points[word(i+6)])
        else place(color,a,b,c)
      }
      i+=2*n
    }
  }
}
