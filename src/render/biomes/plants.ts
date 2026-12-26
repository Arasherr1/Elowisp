import { cup } from '../models/blossom'
import { Grove, type Point, polar, tau } from './mesh'

type Plant='lily'|'iris'|'lotus'|'rush'|'cattail'|'sedge'|'daisy'|'poppy'|'barley'|'thistle'|'flax'|'reed'|
  'sorrel'|'aster'|'fern'|'bracken'|'bells'|'orchid'|'lichen'|'coral'|'star'|'nettle'|'heather'|'berry'|'sage'|'fan'|'goldenrod'|'clover'
const types:Plant[][]=[
  ['lily','lotus','cattail','rush','iris','sedge','daisy'],
  ['barley','poppy','reed','thistle','flax','sedge'],
  ['sorrel','aster','fern','bracken','bells','reed'],
  ['orchid','fern','bells','nettle','fan','lily'],
  ['lichen','coral','star','lotus','fan'],
  ['heather','berry','sage','reed','clover'],
  ['goldenrod','barley','bracken','fan','iris','clover']
]
export function plant(g:Grove,x:number,y:number,z:number,s:number,kind?:Plant){
  const {rand,p,id}=g
  if(y<-.32)g.bed?.obstruction(x,z,s*.9,true)
  const list=types[id-1]
  kind??=list[Math.floor(rand()*list.length)]
  const [dark,mid,light,gloss]=p.grass
  const tint=p.flowers[Math.floor(rand()*3)]
  if(kind==='lily'||kind==='lotus'){
    const tilt=rand()*tau
    g.disk(x,y-.016,z,s*1.07,s*1.04,p.water[0])
    const at=(a:number,h:number,r:number)=>polar(x,y+h*s,z,a,s*r)
    for(let i=0;i<10;i++){
      const a=tilt+i*tau/11,b=a+tau/11
      const left=at(a,.04,.94),outer=at((a+b)/2,.08,1),right=at(b,.04,.94)
      g.face(i%2?mid:dark,[x,y,z],left,outer,right)
      g.face(dark,[x,y+.015,z],at(a,.094,.87),at(a+.13,.09,.71))
      if(Math.sin(a)<.32)g.face(light,left,outer,right)
    }
    if(kind==='lily')return
    const petals=[p.flowers[2],p.flowers[1],p.flowers[0]]
    cup(g.face.bind(g),x,y+.09*s,z,.63*s,.33*s,petals,7,tilt)
    if(g.quality)cup(g.face.bind(g),x,y+.17*s,z,.35*s,.38*s,petals,4,tilt+.61)
    g.disk(x,y+s*.47,z,s*.18,s*.18,0xffcf70)
    return
  }
  if(kind==='bracken'||kind==='fern'||kind==='nettle'){
    const scale=kind==='nettle'?.66:kind==='bracken'?1.32:1
    for(const sign of [-1,1]){
      const stem=(t:number):Point=>[x+sign*s*t*.78,y+s*scale*(t*1.24-t*t*.62),z]
      for(let i=0;i<6;i++){
        const a=stem(i/6),b=stem((i+1)/6)
        const size=s*(1-i*.09)*.33
        g.face(mid,a,b,[a[0]+size*sign,a[1]-.06,z+.14])
        g.face(light,a,b,[a[0],a[1]+size,z+.1])
      }
    }
    return
  }
  const head=['barley','goldenrod','cattail','reed','thistle','iris','bells','star','poppy','aster','berry','daisy','flax','orchid','heather','clover'].includes(kind)
  const broad=['sorrel','fan','lichen','sage','clover'].includes(kind)
  const stalk=['goldenrod','heather','barley','thistle','reed','cattail'].includes(kind)
  const n=kind==='sedge'?12:kind==='fan'?8:head?4:6
  const width=s*(broad?.19:.072)
  for(let i=0;i<n;i++){
    const a=i*tau/n
    const tip=polar(x,y+s*(.31+rand()*.61)*(head?.68:1),z,a,s*(.36+rand()*.48))
    const ridge:Point=[(x+tip[0])*.5,tip[1]-.07*s,(z+tip[2])*.5]
    const shoulder=(side:number):Point=>[ridge[0]+side*width,ridge[1]-.11*s,ridge[2]-.06]
    g.face(kind==='coral'?tint:dark,[x,y,z],shoulder(-1),tip,ridge)
    g.face(i%3?mid:light,[x,y,z],ridge,tip,shoulder(1))
  }
  if(!head)return
  const top=y+s*(stalk?1.21:kind==='clover'?.57:.87)
  g.face(mid,[x-.023,y,z],[x+.023,y,z],[x+.06,top,z],[x+.02,top,z])
  if(stalk){
    const color=kind==='cattail'?0x924941:kind==='barley'?gloss:tint
    g.face(color,[x-.018,top-.33*s,z],[x+.103,top-.36*s,z],[x+.1,top,z],[x+.009,top,z])
    if(kind!=='cattail')for(let i=0;i<5;i++){
      const v=top-i*s*.065
      g.face(gloss,[x,v-.12,z],[x+.08,v-.12,z],[x+(i%2?.15:-.09)*s,v,z+.02])
    }
  }else{
    const r=s*(kind==='poppy'?.26:kind==='berry'?.1:.18)
    const count=kind==='berry'?3:5
    for(let i=0;i<count;i++){
      const a=tau*i/count+x,tip=polar(x,top+s*.11,z,a,r)
      const ridge=polar(x,top+s*.08,z,a+.36,r*.81)
      const base:Point=[x,top,z]
      g.face(tint,base,polar(x,top+s*.043,z,a-.55,r*.83),tip,ridge)
      g.face(i%2?tint:p.flowers[0],ridge,polar(x,top+s*.03,z,a+.66,r*.55),base)
    }
    g.disk(x,top+.085*s,z,r*.38,r*.39,id===4?gloss:0xffc565)
  }
}
