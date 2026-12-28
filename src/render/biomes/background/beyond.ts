import { arch,cascade,type Scenery } from './scenery'
import { blend } from '../palette'

// Distant structures reference the local craft, but are always beyond the
// far bank. Keep the surveyed skeleton independent of foliage density.
export function beyond(g:Scenery){
  const {p}=g
  const [dark,mid,lit]=p.stone
  for(const [i,x] of p.sites.entries()){
    const z=-p.distances[2]+1.6+(i%2)*1.12
    if(p.feature==='cisterns'){
      for(let j=0;j<3;j++){
        const u=x+3.73*j,h=3.2+1.42*j+.72*Math.sin(x)
        arch(g,u,-1,z,1.78,h+1,mid)
        g.patch('stone',u,h,z+.13,2.28,.26,dark)
        g.patch('moss',u,h+.28,z+.19,2.39,.22,p.foliage[1])
        for(let n=0;n<5;n++){
          const stem=u-.98+.47*n,y=h+.41+(n%3)*.3
          g.bow(z+.16,[stem,h],[stem-.26,y],[stem+.16,y+.44],.058,.032,p.foliage[0],'bark')
          g.crown(stem+.11,y+.46,z+.21,.49+(n%2)*.27,n%2?p.foliage[0]:0x497d6b)
          g.bow(z+.26,[stem,h+.28],[stem-.36,h-.41],[stem-.44,h-.6-(n%3)*.32],.08,.013,0x235653,'root')
        }
        if(j!==1)cascade(g,u+1.35,h+.18,z+.4,j===0?.51:.93,-.58)
      }
    }else if(p.feature==='orangery'){
      // Copper ribs run in pairs up to an irregular broken roof.
      const h=7+i*.79
      for(let n=-2;n<=2;n++){
        const u=x+3.13*n,top=h-.66*Math.abs(n)
        g.patch('stone',u,top*.5,z,.124,top*.5+.19,dark)
        g.patch('stone',u-.062,top*.5,z+.04,.036,top*.5,lit)
        g.bow(z,[u,top],[u+1.2,top+1.98],[x+1,h+2.45],.14,.062,mid)
        for(let k=0;k<3;k++){
          const y=top*(.23+.27*k)
          g.patch('stone',u,y,z+.06,1.6,.045,mid)
          if((i+n+k)%3!==0)g.plane(z-.08,blend(lit,p.mist,.38),[[u+.24,y+.09],[u+.32,y+.09],[u+1.44,y+1.68],[u+1.29,y+1.68]])
        }
        g.patch('stone',u,top,z+.1,.31,.19,lit)
        g.crown(u,1.2+i*.47,z+.14,1.4+(n%2)*.42,p.foliage[(n+2)%2])
      }
    }else if(p.feature==='orrery'){
      const h=2.8+(i%3)*.86
      for(const d of [-1,1]){
        arch(g,x+d*2.1,-1,z,1.9,h,mid,i%2===0)
        g.patch('stone',x+d*3.96,h-.3,z+.26,.16,1.16,dark)
        g.patch('gem',x+d*3.96,h+.92,z+.27,.21,.09,lit)
      }
      for(let n=0;n<3;n++){
        const r=1.96-n*.21
        g.bow(z+.21,[x-r,h],[x,h-4+n*.42],[x+r,h],.117,.05,n===1?lit:dark)
      }
      for(let n=0;n<9;n++)g.patch('gem',x+Math.sin(n*.73)*1.55,h-.48+Math.cos(n*.73)*1.38,z+.25,.046,.046,lit)
    }else{
      // The outlines of earlier places disappear into the tidal haze.
      const u=x+1
      arch(g,u,-1,z,2.1,2.68,mid,true)
      for(let n=0;n<3;n++){
        const v=x+3.61+n*1.5,h=.8+Math.sin(n+i)*.66
        g.patch('stone',v,h*.44,z+.05,.21,h*.83,mid)
        g.patch('stone',v,1.27*h,z+.07,.39,.11,lit)
        g.patch('river',v,-.35,z+.2,.68,.16,mid)
      }
      if(i===1||i===4)g.bow(z+.1,[x,1],[x-3.7,3.54],[x+.66,4.97],.42,.018,lit)
      else for(const side of [-1,1]){
        g.bow(z,[x,0],[x,2.7],[x+side*1.24,2.88],.18,.033,mid,'root')
        g.crown(x+side*1.14,2.97,z+.1,1.32,lit)
      }
    }
  }
}
