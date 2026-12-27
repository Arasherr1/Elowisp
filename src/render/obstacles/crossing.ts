import type { Bridge } from '../../levels/types'
import type { Detail } from '../quality'
import { tuning } from '../../game/tuning'
import { Shape,sun,type Point } from './carving'
import { random } from '../art'

// Longitudinal coordinates include the slope and diagonal offset of the real
// floor. Supports grow first. The deck is drawn in full only when walkable.
export function crossing({from,to,kind}:Bridge,stage:number,detail:Detail,width=tuning.bridgeWidth){
  const path=new Shape(), length=to.x-from.x
  const count=Math.ceil(length/(kind==='prism'?.7:.51))
  const rand=random(5151+Math.round(from.x*500)), leaves=random(931+stage)
  const crystal=kind==='prism',moon=kind==='spirit'
  const [shadow,bark,leaf,glint]=crystal
    ?stage===10?[0x271e53,0x4b4193,0x627dc1,0x87efe6]:[0x312350,0x614197,0x997aba,0xe6bcff]
    :moon?[0x14274b,0x254d65,0x218685,0x94ffe0]:stage===7
      ?[0x422334,0x904934,0xb8793a,0xffdb79]:stage===6
        ?[0x252547,0x38647d,0x55979e,0xb4f4ff]:[0x183341,0x26594e,0x419161,0xb7e584]
  const edge=(s:number,j:number,h:number):Point=>[s*length,s*(to.y-from.y)+h,s*(to.z-from.z)+j*width*.5]
  for(const side of [-1,1]){
    for(let i=0;i<count;i++){
      const u=i/count,v=(i+1)/count,m=(u+v)/2
      if(crystal){
        const tooth=edge(m,side*.87,-.32-rand()*.29)
        path.face(shadow,edge(u,side*.83,-.06),edge(v,side*.83,-.06),tooth)
        path.face(bark,edge(v,side*.83,-.06),edge(m,side,-.08),tooth)
      }else{
        const p=(k:number,t:number)=>edge(k/count,side*(.73+.13*Math.sin(k*1.39+t)),-.09+.084*Math.cos(k*1.39+t))
        path.spar(p(i,0),p(i+1,0),.115,.12,shadow,bark)
        if(detail)path.spar(p(i,3.14),p(i+1,3.14),.085,.077,bark,leaf)
      }
    }
  }
  const supports=path.vertices.length/3
  for(let i=0;i<count;i++){
    const u=i/count,v=(i+1)/count,m=(u+v)/2
    for(const side of [-1,1]){
      const a=edge(u,side,0),b=edge(v,side,0)
      const mid=edge(m,side*.38,.054)
      const p=edge(u,0,0),q=edge(v,0,0)
      path.face(shadow,a,b,edge(v,side,-.165),edge(u,side,-.165))
      path.face(bark,p,q,b,a)
      if(crystal){
        const seam=edge(m,side*.67,.075)
        path.face(glint,seam,edge(u,.98*side,.023),edge(m,.53*side,.089))
        path.face(leaf,p,a,mid)
        path.face(i%2?bark:leaf,q,mid,b)
        path.face(glint,a,edge(m,side*.88,.054),b)
        path.face(i%3?bark:leaf,mid,a,b)
        path.face(shadow,edge(u,side,.012),edge(u,0,.012),edge(u+.013,side,.024))
        if(detail)path.face(glint,edge(m,side*.28,.071),edge(v,side*.79,.037),edge(v,side*.7,.037))
      }else{
        // Arched, overlapping leaflets. The paired pale veins converge on a
        // load-bearing strand. Only the underside trails below the safe edge.
        const base=edge(u+.009,side*.024,.043)
        const r=.83+leaves()*.135
        const tip=edge(v-.004,side*r,.077)
        const bright=leaves()>.56
        path.blade(base,tip,.218,.053,bright?glint:leaf,bright?leaf:bark)
        if(detail){
          path.face(glint,base,edge(m,side*.51,.126),edge(v,side*r,.094))
          path.blade(edge(u,side*.68,.02),edge(m,side*.96,.074),.11,.055,leaf,glint)
        }
        if(detail===2){
          const end=edge(v,side,-.18-rand()*.24)
          path.blade(edge(m,side*.88,-.01),end,.128,.03,bark,leaf)
        }
      }
      if(crystal){
        path.face(glint,a,b,edge(v,side,-.045),edge(u,side,-.04))
        path.face(0x9785dc,edge(u,0,.041),edge(m,side*.19,.078),edge(v,0,.041))
      }else{
        const line=(i:number)=>edge(i/count,side*.092*Math.sin(i*1.46),.092)
        path.spar(line(i),line(i+1),.059,.06,shadow,moon?0x78e7db:0xbaa564,4)
        const rim=(i:number)=>edge(i/count,side*.97,.023+.041*Math.sin(i))
        path.spar(rim(i),rim(i+1),.073,.073,shadow,leaf,4)
      }
    }
  }
  const deck=path.vertices.length/3
  const pairs=Math.ceil(length/.76)
  for(let i=pairs-1;i>=0;i--){
    const u=(i+.5)/pairs
    for(const side of [-1,1]){
      const mark=(w:number,r:number,h:number,tone:number)=>path.face(tone,
        edge(u-w/length,.76*side,h),edge(u,(.76-r)*side,h),edge(u+w/length,.76*side,h),edge(u,(.76+r)*side,h))
      mark(.225,.185,.151,shadow)
      mark(.165,.13,.162,sun)
    }
  }
  const stride=(path.vertices.length/3-deck)/pairs
  const mesh=path.mesh()
  mesh.name='crossing'
  return {mesh,mark(ready:boolean,fraction:number){
    mesh.geometry.setDrawRange(0,ready?deck+stride*Math.ceil(pairs*fraction):supports)
  }}
}
