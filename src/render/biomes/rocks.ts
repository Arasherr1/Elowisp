import { Grove, type Point, polar, tau } from './mesh'

type Stone='shingle'|'boulder'|'flint'|'marble'|'column'|'basalt'|'stack'|'needle'|'shard'|'drift'|'iceberg'|'quartz'
const shapes:Record<Stone,[sides:number,shoulder:number,flat:number,skew:number,depth:number]>={
  shingle:[6,.91,.69,.21,.52], boulder:[8,.96,.38,.09,.82], flint:[5,.73,.22,.41,.66],
  marble:[10,.75,.52,-.11,1], column:[7,.98,.96,.06,.71], basalt:[6,.94,.83,-.15,.92],
  stack:[8,.83,.65,-.46,.71],needle:[5,.74,0,.41,.64], shard:[6,1,.06,.66,.8],
  drift:[9,1,.48,.12,.74],iceberg:[7,.66,.51,.22,.76],quartz:[6,.91,0,.01,.85]
}
export const stones:Stone[][]=[
  ['shingle','boulder','flint'],['marble','boulder'],['stack','basalt','column'],
  ['boulder','stack'],['needle','shard','quartz'],['drift','iceberg','needle'],['basalt','column','flint']
]

export function stone(g:Grove,x:number,y:number,z:number,r:number,h:number,kind:Stone,palette=g.p.stone){
  if(y<-.32 && z> -11 && h>0){
    g.bed?.obstruction(x,z,r)
    if(h>.53)g.bed?.reflect(x,z+h*.61,r,h*.84,kind==='quartz'?218:90)
  }
  const finish=kind==='iceberg'||kind==='drift'?'ice':
    kind==='quartz'||kind==='shard'||kind==='needle'?'crystal':'stone'
  const [sides,shoulder,flat,skew,depth]=shapes[kind]
  const rot=g.rand()*tau,lean=skew*(g.rand()>.5?1:-1)
  const row=(size:number,t:number)=>Array.from({length:sides},(_,i):Point=>{
    const p=polar(x+lean*t*r,y+h*t,z,rot+i*tau/sides,r*size*(.87+g.rand()*.2))
    p[2]=z+(p[2]-z)*depth
    p[1]+=g.rand()*.12*h
    return p
  })
  const base=row(1,-.14), lip=row(shoulder,flat===0?.66:.51),top=row(flat,1)
  for(let i=0;i<sides;i++){
    const next=(i+1)%sides
    const sun=g.sun*(lip[i][0]+lip[next][0]-2*x-lean*r)>0
    g.surface(finish,palette[sun?1:0],base[i],base[next],lip[next],lip[i])
    g.surface(finish,palette[sun?2:1],lip[i],lip[next],top[next],top[i])
    if(flat===0)g.surface(finish,palette[3],lip[i],[lip[i][0]+.06,lip[i][1],lip[i][2]+.03],top[i])
    else g.surface(finish,palette[g.id===6||sun?3:2],top[i],top[next],[x+lean*r,y+h*1.12,z])
  }
}
