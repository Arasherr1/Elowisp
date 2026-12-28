import { pixels } from './preview.mjs'

// Five stepped sRGB bands per pigment. These reusable tiles are for offline
// look development. The game uses vertex palettes with Grove's own grain.
const library={
  limestone:['stone','22283d 414659 656676 939297 cbc5ab'],
  driftwood:['fibre','201929 392838 69403b 875947 c4875c'],
  bark:['fibre','161221 2e1d2c 482440 673d4f 845260'],
  moss:['tuft','0f2225 163132 235545 498456 8aad4a'],
  soil:['stone','140f1c 281d26 443034 5e4240 795249'],
  grass:['tuft','102435 1c453f 2a6459 579852 a3ca4e'],
  ice:['prism','183950 246080 4b98b9 8bcbdd d4f5ff'],
  quartz:['prism','251541 40256d 7c489d d19cdc f2d7ed'],
  magma:['vein','180c13 592026 c74825 ff972f ffe49b'],
  portal:['ripple','13254b 174b78 3197a2 83d7ca d8fbeb'],
  wetStone:['stone','0c162b 15233a 1c3752 265169 58959d'],
  water:['ripple','0a162a 113144 17616b 30a29b 8eeec5'],
  scales:['prism','04212b 124b60 225a85 42c5ce 81e8d8'],
  bronze:['fibre','251d30 58343b 975743 c28c55 f4cf75']
}

export function atlas({seed,palettes}) {
  const size=32,columns=6,styles=['stone','vein','prism','tuft']
  const entries=Object.entries(palettes).map(([name,bands],i)=>[name,styles[i],bands])
  for(const [name,[style,hex]] of Object.entries(library))entries.push([name,style,hex.split(' ')])
  const image=pixels(size*columns,size*Math.ceil(entries.length/columns))
  const registry=[],seen=new Map()
  for(const [name,style,bands] of entries){
    const key=style+':'+bands.join(',')
    const index=seen.get(key)??seen.size
    const left=index%columns*size,top=Math.floor(index/columns)*size
    registry.push({name,style,bands,left,top})
    if(seen.has(key))continue
    seen.set(key,index)
    // Only integer multiples of each tile's period enter the field.
    const phase=((seed+index*337)%1021)*Math.PI*2/1021
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const a=x*2*Math.PI/size,b=y*2*Math.PI/size
      const v=Math.sin(a+phase)+.4*Math.cos(2*b+phase)
      let t
      switch(style){
        case 'tuft': t=Math.sin(6*a+Math.cos(b))*.62+Math.sin(2*a+3*b)*.36;break
        case 'prism': t=.54*Math.sin(2*a+b+phase)+.47*Math.cos(a-2*b);break
        case 'fibre': t=.71*Math.sin(4*a+v*1.6)+.27*Math.cos(11*a+v);break
        case 'ripple': t=.65*Math.sin(3*b+v)+.42*Math.cos(5*b-2*a+phase);break
        case 'vein': t=1-2.1*Math.abs(Math.sin(a+b+v*1.3));break
        default: t=.54*Math.cos(a+2*b+v)+.41*Math.sin(3*b+v*1.7)
      }
      const band=t<-.72?0:t<-.3?1:t<.25?2:t<.76?3:4
      image.rgb[left+x+(top+y)*image.width]=parseInt(bands[band],16)
    }
  }
  return {image,registry,size,unique:seen.size}
}
