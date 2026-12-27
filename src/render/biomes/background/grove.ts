import { skeleton, type Planting } from '../botany'
import { blend } from '../palette'
import type { Scenery, XY } from './scenery'

// At valley distance the same skeleton needs just one tapered strip per
// branch. Share the outer edges of neighbouring segments, even on Low.
export function distantTree(g:Scenery,site:Planting,bark:number,rim:number,ground?:(x:number)=>number) {
  const {branches,sprays}=skeleton(site,ground)
  for(const {path,width,tip,part} of branches){
    let left:XY=[0,0],right:XY=[0,0],ridge:XY=[0,0]
    const z=site.z+(part==='root'?.08:part==='stem'?0:.04)
    const stem=part==='stem',lit=g.p.sun[0]>0
    for(let i=0;i<path.length;i++){
      const t=i/(path.length-1),[x,y]=path[i]
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
      const angle=Math.atan2(b[0]-a[0],b[1]-a[1])
      const size=(tip+(width-tip)*(1-t))*(stem?1+.69*Math.exp(-t*13):1)
      const edge=(u:number):XY=>[x+u*size*Math.cos(angle),y-u*size*Math.sin(angle)]
      const l=edge(-1),r=edge(1),m=edge((lit?1:-1)*(.67+.13*Math.sin(t*7)))
      if(i){
        g.plane(z,bark,[left,right,r,l],'bark')
        if(stem || part==='root' || width>.29)
          g.plane(z+.016,rim,[lit?right:left,ridge,m,lit?r:l],part==='root'?'root':'bark')
      }
      left=l
      right=r
      ridge=m
    }
  }
  for(const [index,{pivot:[x,y],width:w,height:h,kind}] of sprays.entries()){
    const c=blend(...g.p.foliage,.31+.17*Math.sin(index*4)+.22*(y-site.y)/site.height)
    const z=site.z+.21+index*.018
    if(kind==='trail'){
      if(g.detail)for(let i=-1;i<=1;i++)g.patch('moss',x+w*i*.28,y,z,.07,h,c)
    }else{
      g.patch('crown',x,y,z,w*1.32,h*1.28,c)
      if(g.detail && w>1)g.patch('crown',x-w*.5,y+h*.19,z+.02,w*.67,h*.83,blend(c,g.p.foliage[1],.17))
    }
  }
  return branches[0].path
}
