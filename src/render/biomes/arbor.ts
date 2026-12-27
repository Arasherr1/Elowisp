import { along, skeleton, type Branch, type Planting } from './botany'
import { type Grove, type Point } from './mesh'
import { blend } from './palette'

// Shared cross sections along a bent spine. Keep the bark ridges continuous
// over joints, with the broad face in shadow and a narrow edge turned to light.
export function limb(g:Grove,{path,width,tip,part}:Branch,bark:number[],sun:number){
  const stem=part==='stem',small=part==='twig'
  const angles=small || !g.quality?[0,.94,2.57,3.63,4.94]:[0,.48,1.19,1.67,2.48,3.11,4.32,5.46]
  let last:Point[]=[]
  for(let i=0;i<path.length;i++){
    const t=i/(path.length-1)
    const [x,y,z]=path[i]
    const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
    const slope=Math.atan2(b[0]-a[0],b[1]-a[1])
    const taper=tip+(width-tip)*(1-t)
    const r=taper*(stem?1+.64*Math.exp(-t*14):1)
    const row=angles.map((v,k):Point=>{
      const f=r*(1+.078*Math.sin(4*k+t*6))
      const side=f*Math.cos(v)
      return [x+side*Math.cos(slope),y-side*Math.sin(slope),z+f*Math.sin(v)]
    })
    if(i)for(let j=0;j<angles.length;j++){
      const k=(j+1)%angles.length
      const light=sun*(row[j][0]+row[k][0]-x*2)/(2*r)+.35*Math.sin(angles[j])
      const value=light>.87?2:light>.14?1:0
      g.surface('bark',bark[value],last[j],last[k],row[k],row[j])
      if(g.quality && stem && j>0 && j<4 && (i*5+j)%4===1){
        const edge=last[j],end=row[k]
        g.surface('bark',bark[value===0?1:0],edge,
          [edge[0]*.65+last[k][0]*.35,edge[1],edge[2]*.65+last[k][2]*.35+.01],
          [row[j][0]*.86+end[0]*.14,row[j][1],row[j][2]*.86+end[2]*.14+.01])
      }
    }
    last=row
  }
  if(stem)g.surface('bark',bark[1],...last)
}

export function plantTree(g:Grove,site:Planting,sun:number,leaves=g.p.trees,bark=g.p.bark){
  const {x,y,z,height:h,kind,seed}=site
  const {branches,sprays}=skeleton(site)
  const shadow=leaves.map(c=>blend(c,bark[0],.33))
  const shade=(Math.sin(seed*.35)+1)*.073
  const colors=leaves.map(c=>blend(c,g.p.hills[1],shade))
  const snowy=kind==='fir' && g.id===6
  const cap=[colors[1],colors[2],colors[3],colors[3],colors[4]]
  for(const branch of branches)limb(g,branch,bark,sun)
  for(const [i,s] of sprays.entries()){
    const [u,v,d]=s.pivot,w=s.width
    const trail=s.kind==='trail'
    const hue=trail || i%5===3?shadow:colors
    g.canopy.add(u,v,d,trail?w:1.19*w,s.height,hue,trail,s.kind,s.tilt)
    if(!trail && !snowy && w>1.16){
      const dir=i%2?1:-1
      g.canopy.add(u+dir*w*.58,v-w*.16,d+.4*w,w*.53,s.height*.58,shadow,false,'plume',-.19*dir)
    }
    if(kind==='elder' && !trail && w>1.42){
      g.canopy.add(u-.37*w,v+.19*w,d+.29*w,w*.79,s.height*.84,colors,false,'fan',s.tilt-.23)
    }
    if(snowy)g.canopy.add(u,v+.41*s.height,d+.13*w,w*.9,s.height*.74,cap,false,'fir',s.tilt)
    if(!trail)g.bed?.reflect(u,d+(v+.58)*.87,w,s.height,184)
  }
  if(kind==='elder' || kind==='moonwood'){
    // Ferns and epiphytes favour the shaded crotches.
    const spine=branches[0]
    for(let i=0;i<6;i++){
      const t=.17+i*.052
      const [u,v,d]=along(spine.path,t)
      const w=spine.width*(1-t)
      g.canopy.add(u+w*.46*Math.sin(i),v,d+w*.84,w*.72,w*.29,shadow,false,'plume',.24)
    }
  }
  if(g.bed){
    for(const branch of branches){
      if(branch.part==='twig')continue
      g.bed.reflectWood(branch.path,branch.width,branch.tip)
    }
    g.bed.obstruction(x,z,h*.13)
    g.disk(x,y+.036,z+.21,h*.19,h*.086,g.p.water[0])
  }
  return branches
}
