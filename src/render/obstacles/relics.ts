import type { Position } from '../../game/player'
import { random } from '../art'
import { Shape,tau,polar,type Point,sun,gold } from './carving'
import type { Detail } from '../quality'

// Shadow, shoulder, patina, edge. A stage keeps its own stone even where it
// borrows another stage's foliage or water.
const slate=[0x1e233e,0x434665,0x8b88ac,0xe8c384]
const settings:Record<number,number[]>={
  4:[0x102b39,0x215354,0x599a76,0xd7efa1],
  5:[0x241936,0x503368,0x9675bd,0xe3b17c],
  6:[0x172945,0x485d80,0x82bdda,0xd7faff],
  7:[0x3a2236,0x804038,0xbf7345,0xffce7e],
  9:[0x402037,0x964434,0xbf7339,0xffdf85],
  10:[0x17132c,0x362960,0x6352a7,0x8de0d7],
  11:[0x302848,0x60547e,0xd7989a,0xffddb5]
}

// Thin rings of metal are separated by deep channels, so light reads over snow.
export function socket(s:Shape,{x,y,z}:Position,stage=5){
  const [foot,lip,wear,inlay]=settings[stage]??slate
  s.shell(x,z,12,[[y+.019,.84,0],[y+.028,.73,foot],[y+.094,.67,lip],
    [y+.115,.61,wear],[y+.151,.56,foot],[y+.183,.49,inlay],[y+.16,.43,lip],[y+.161,0,foot]])
  s.star(x,y+.176,z,.36,gold)
  s.star(x,y+.181,z,.221,sun)
  for(let i=0;i<4;i++){
    const a=i*tau/4
    s.arc(x,y+.19,z,.555,.058,a+.18,a+1.39,0xffdf78)
    s.blade(polar(x,y+.173,z,a,.4),polar(x,y+.09,z,a,.88),.146,.085,0x9e5937,inlay)
    const b=a+.78
    s.blade(polar(x,y+.122,z,b,.61),polar(x,y+.057,z,b,.78),.055,.035,inlay,sun)
    if(stage===4||stage===7){
      for(const side of [-1,1])s.blade(polar(x,y+.043,z,a,.69),
        polar(x,y+.14,z,a+.42*side,.87),.104,.07,0x276459,stage===7?0xeaaa44:0x7cbf77)
    }
  }
}

// A fixed setting and a turning lens. Only a lens that can turn has a pointer.
export function mirror(stage=5,heavy=false,detail:Detail=2){
  const s=new Shape()
  const [ink,rim,wear,inlay]=settings[stage]??slate
  const jade=stage===10,rose=stage===11||stage===7
  const clear=jade?0x84edeb:rose?0xffcb9d:0xabe9ff
  const glass=jade?0x42659d:rose?0xce6587:0x8059cc
  s.shell(0,0,10,[[.007,.6,0],[.042,.59,ink],[.13,.49,rim],[.157,.44,inlay],
    [.186,.4,ink],[.27,.28,wear],[.275,0,ink]])
  for(let i=0;i<4;i++){
    const a=i*tau/4
    s.arc(0,.19,0,.44,.05,a+.21,a+1.35,inlay)
    const end=polar(0,.33,0,a,.48)
    s.spar(polar(0,.1,0,a,.39),end,.107,.041,rim,inlay)
    s.blade(end,polar(0,.6,0,a,.42),.076,.03,wear,clear)
  }
  // Long lozenges split about smaller, off-axis planes rather than a regular cone.
  const sides=heavy?6:8
  for(let i=0;i<sides;i++){
    const a=i*tau/sides+.25,b=a+tau/sides,c=(a+b)/2
    const knee=polar(0,.61,0,a,.413),next=polar(0,.61,0,b,.413)
    const high=polar(.055,1.01,0,c,i%2?.303:.258)
    const point:Point=[.083,1.29,-.048]
    s.face(i%2?glass:rim,[0,.24,0],knee,next)
    s.face([wear,glass,clear,glass][i%4],knee,next,high)
    s.face(i%2?clear:glass,knee,high,point)
    s.face(i%3?wear:0xf8ffff,high,next,point)
    if(detail && i%2===0)s.face(0xe3fffa,knee,polar(.04,.99,0,c-.08,.313),high)
    s.face(i%2?inlay:0x9d654d,polar(0,.59,0,a,.44),polar(0,.59,0,b,.44),
      polar(0,.657,0,b,.44),polar(0,.657,0,a,.44))
  }
  if(!heavy){
    for(const [h,w,c] of [[1.38,.42,0x311936],[1.45,.34,0xffb647],[1.47,.24,sun]]){
      s.face(c,[.93,h,0],[.19,h,-w],[.32,h,0])
      s.face(c,[.93,h,0],[.32,h,0],[.19,h,w])
    }
    s.face(0xfec550,[.43,.64,-.19],[.9,.65,0],[.43,.64,.19])
  }else{
    for(const side of [-1,1]){
      s.spar([side*.45,.09,0],[side*.52,.79,0],.12,.07,ink,inlay)
      s.spar([side*.52,.79,0],[side*.25,1.15,0],.07,.03,rim,inlay)
    }
  }
  return s.mesh()
}

export function receiver(stage=5){
  const s=new Shape(),[ink,base,metal,edge]=settings[stage]??slate
  s.shell(0,0,8,[[.01,.5,0],[.06,.48,ink],[.125,.41,base],[.17,.36,edge],[.24,.17,ink],[.52,.1,metal]])
  const pos=(a:number,r:number,d:number):Point=>[Math.sin(a)*r,.8+Math.cos(a)*r,d]
  for(let i=0;i<8;i++){
    const a=tau*i/8, tip=pos(a,i%2?.432:.617,.075)
    const mid=pos(a,.31,.17)
    const l=pos(a-.52,.279,.022),r=pos(a+.52,.279,.022)
    s.face(ink,pos(a,.13,0),l,tip,r)
    s.face(i%2?metal:edge,l,mid,tip)
    s.face(i%2?base:0xadccf1,mid,r,tip)
    s.face(0xfff2c0,mid,pos(a-.23,.29,.156),pos(a,.45,.14))
    s.face(i%2?0xffd172:0xd47b53,pos(a,.233,.153),pos(a+.786,.233,.153),[0,.8,.276])
  }
  return s.mesh()
}

// Gills curve down from the lip, leaving a distinct dark waist under the cap.
export function spring(stage=4,detail:Detail=2){
  const s=new Shape(),rand=random(251*stage)
  const [dusk,middle,light,edge]=({
    4:[0x133450,0x24798a,0x37c9b4,0xb6ffcb],
    6:[0x272c60,0x5352aa,0x96c8ff,0xe4ffff],
    7:[0x482542,0xa14b53,0xe88755,0xffeb94],
    9:[0x392447,0x783e61,0xe46446,0xffc76c]
  } as Record<number,number[]>)[stage]
  s.shell(0,0,12,[[-.17,.49,0],[.09,.32,dusk],[.31,.235,middle],[.41,.52,light]])
  const n=18+detail*3
  const pt=(a:number,r:number,y:number)=>polar(0,y+.028*Math.sin(a*3),0,a,r*(1+.035*Math.sin(5*a)))
  for(let i=0;i<n;i++){
    const a=i*tau/n,b=(i+1)*tau/n,m=(a+b)*.5
    const neck=pt(a,.25,.19),rim=pt(a,.981,.39),next=pt(b,.981,.39)
    const high=pt(m,.85,.585),top=pt(a,.45,.717),peer=pt(b,.45,.717)
    s.face(dusk,neck,rim,next,pt(b,.25,.19))
    s.face(i%2?light:middle,neck,rim,pt(a+.071,.76,.29))
    s.face(i%3?edge:light,rim,next,pt(b,.995,.466),pt(a,.995,.466))
    s.face(middle,pt(a,.995,.466),pt(b,.995,.466),high)
    const c=Math.sin(a-.45)>.29||Math.sin(a*3)>.81?light:middle
    s.face(c,pt(a,.995,.466),high,top)
    s.face(light,high,peer,top)
    s.face(c,high,pt(b,.995,.466),peer)
    s.face(dusk,top,peer,[0,.747,0])
    if(i%2===0){
      // Speckles curve with the surface, gathering along the outer shoulder.
      const u=.69+rand()*.095, w=.047+.105*rand()
      const spot=(da:number,dr:number)=>pt(m+da,u+dr,.707-(u+dr-.61)*.341)
      s.face(edge,spot(-w,0),spot(-w*.73,-w*.58),spot(w*.52,-w*.65),
        spot(w,-.025),spot(w*.54,w*.53),spot(-w*.71,w*.41))
    }
  }
  s.ring(0,.755,0,.53,.065,edge)
  s.star(0,.762,0,.406,gold)
  s.star(0,.776,0,.222,sun)
  return s.mesh()
}

// Unequal ridges, chipped facets and horizontal frost pockets keep the wall
// visually continuous across its collision plane, even seen almost end-on.
export function iceWall(width:number,seed=967,detail:Detail=2){
  const s=new Shape(),rand=random(seed),flecks=random(seed+45)
  const n=Math.ceil(width/.53)
  for(let i=0;i<n;i++){
    const z=width*((i+.5)/n-.5),h=1.52+rand()*.77
    const lean=(rand()-.5)*.13
    s.shell(0,z,7,[[-.04,.416,0],[.23,.41,0x36699d],[h*.6,.395,0x549cd1],
      [h-.18,.33,0x8cddec],[h,.25,0xdaf8fe],[h+.061,0,0xf2ffff]],lean)
    const p=(a:number,y:number,r:number)=>polar(y*lean,y,z,a,r)
    for(let j=0;j<4+detail*2;j++){
      const a=j*2.39,y=h*(.16+flecks()*.6)
      s.face(j%2?0xb0edfb:0x367da7,p(a,y,.41),p(a+.32,y+.13,.404),p(a+.1,y+.54,.36))
    }
    if(i%2===0||detail)s.crystal(-.24,z,.59+flecks()*.51,.166,0x59aace,-.15)
    if(i===n-1){
      const path:Point[]=[[-.13,h+.02,z+.24],[.14,h*.73,z+.38],[-.17,h*.51,z+.416],
        [.07,h*.32,z+.46],[-.22,.17,z+.42]]
      for(let k=1;k<path.length;k++)s.spar(path[k-1],path[k],.032,.02,0x256899,0xe1ffff,4)
    }
  }
  return s.mesh()
}
