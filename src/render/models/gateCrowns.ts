import { Shape,tau,type Point } from '../obstacles/carving'

// Keep the text-bearing front lip clear. Every ornament is joined into
// one cut-metal mesh per portal and uses the frame's existing light state.
export function gateCrown(level:number,deep:boolean,tint:number,brightness:number,detail:number){
  const g=new Shape()
  const lit=brightness>0
  const ink=0x1c293f,metal=lit?0xb36741:0x40445a,edge=lit?tint:0x737e8d
  const pearl=lit?0xfff4d0:0x9193a1
  const jade=lit?0x419671:0x32465a
  const brass=lit?0xf3ba57:0x535975
  function bead([x,y,z]:Point,r:number,color:number){
    g.shell(x,z,6,[[y-r,0,0],[y,r,color],[y+r*1.4,0,pearl]])
  }
  function cord(a:Point,b:Point,r:number,tone=edge){
    g.spar(a,b,r,r,ink,tone,3)
  }
  const arch=(a:number,w:number,h:number,z=0):Point=>[.31+w*Math.sin(a),3.07+h*Math.cos(a),z]
  function curve(w:number,h:number,r:number,tone:number){
    for(let i=-7;i<7;i++){
      const point=(j:number)=>arch(j*.216,w,h,-.03)
      cord(point(i),point(i+1),r,tone)
    }
  }
  if(deep && level===12){
    // The tall split geode distinguishes the fungi from Ocean's hanging bells.
    const blue=lit?0x726dd6:0x424765
    for(let i=-1;i<=1;i++){
      const tip=4.47-.54*Math.abs(i)
      const base:Point=[.31+i*.21,3.16,-.11],neck:Point=[.31+i*.44,tip-.41,-.09]
      g.spar(base,neck,.17,i?.13:.23,blue,edge,5)
      g.spar(neck,[.31+i*.55,tip,-.09],i?.13:.23,.002,edge,pearl,5)
    }
  }
  if(!deep && level===13){
    // A segmented glasshouse. Panes alternate cyan light and warm patina.
    const palette=lit?[0x376462,0x558879,0x4c6669]:[0x303d55,0x323554,0x364257]
    for(let j=-5;j<5;j++){
      const u=(i:number,h:number)=>arch(.296*i,1.06,h,-.09)
      g.face(palette[(j+6)%3],u(j,.59),u(j+1,.59),u(j+1,1.01),u(j,1.01))
      cord(u(j,.59),u(j,1.01),.018,metal)
    }
    curve(1.09,1.03,.054,brass)
    bead([.31,4.16,0],.147,brass)
  }
  if(!deep && level===14){
    curve(1.23,1.09,.046,edge)
    curve(1.1,.9,.018,brass)
    const moon=(i:number,r:number):Point=>[.31+r*Math.sin(i*.36),4.48-r*Math.cos(i*.36),.03]
    for(let j=-6;j<6;j++){
      const inner=(i:number)=>moon(i,.39-.19*Math.cos(i*.26))
      g.face(j%2?pearl:edge,moon(j,.39),moon(j+1,.39),inner(j+1),inner(j))
    }
    bead([.31,4.51,0],.095,edge)
  }
  if(!deep && level===15){
    // The pearl sits at sunrise between two broken vaults.
    for(let j=-4;j<=4;j++){
      const a=j*.324
      g.spar(arch(a,.5,.5),arch(a,.81,.81+(j%2===0?.2:0)),.077,.018,metal,brass,4)
    }
    g.shell(.31,.09,10,[[3.29,.02,0],[3.41,.24,edge],[3.64,.23,pearl],[3.76,.04,pearl]])
  }
  for(const side of [-1,1]){
    const x=.29+side*.94
    const p=(offset:number,y:number,z=0):Point=>[x+side*offset,y,z]
    if(!deep){
      if(level===12){
        // Cupped blades lean over the spill, with a single pendant droplet.
        for(let i=0;i<5+detail;i++){
          const end=p((i%2?.5:-.52)+.28*Math.sin(i),3.19+.11*i,.14*Math.sin(2*i))
          g.blade(p(0,2.85),end,.19,.15,jade,i%2?edge:lit?0x93ca68:0x577078)
        }
        cord(p(.46,3.26),p(.46,2.76),.023,jade)
        bead(p(.46,2.64),.13,edge)
      }else if(level===13){
        for(let i=0;i<4;i++){
          g.blade(p(0,2.81+i*.14),p(.48,3.07+i*.23,.21*(i%2)),.18,.1,metal,brass)
        }
      }else if(level===14){
        cord(p(.3,3.08),p(.3,2.39),.024)
        bead(p(.3,2.3),.102,pearl)
        bead(p(-.14,3.91),.07,brass)
      }else{
        g.shell(x,0,6,[[2.88,.25,0],[3.38,.2,ink],[3.47,.27,brass],[3.52,.27,edge]])
        for(let i=0;i<3;i++){
          const a=-side*i*.31
          g.spar(arch(a+side*1.53,1.02,1),arch(a+side*1.25,1.02,1),.14,.12,ink,i%2?edge:metal,4)
        }
      }
    }else if(level===12){
      for(let i=0;i<3;i++){
        g.spar(p(i*.147-.17,2.75),p(i*.147-.22,3.31+.21*i),.118,.018,ink,edge)
      }
      g.shell(x+side*.36,0,8,[[3.08,.055,0],[3.51,.069,ink],[3.48,.34,pearl],[3.58,.31,edge],[3.78,.079,jade]])
      for(let j=0;j<detail+1;j++)cord(p(.3+j*.11,3.5),p(.44+j*.12,2.76+.16*j),.017)
    }else if(level===13){
      // A doubled web with radial stays and three glistening knots.
      for(let j=0;j<12;j++){
        const u=tau*j/12
        const dot=(a:number,r=1)=>p(.49*r*Math.sin(a),3.42+.55*r*Math.cos(a))
        cord(dot(u),dot(u+tau/12),.041)
        cord(dot(u),p(0,3.42),.017)
        if(detail)cord(dot(u,.54),dot(u+tau/12,.54),.013)
        if(j%4===0)bead(dot(u),.049,pearl)
      }
    }else if(level===14){
      g.shell(x,0,10,[[3.18,.03,0],[3.17,.41,edge],[3.31,.39,ink],[3.56,.28,edge],[3.65,.032,pearl]])
      for(let j=-2;j<=2;j++){
        const t=p(j*.175+.085,2.93,.06)
        cord(p(j*.17,3.22),t,.026)
        cord(t,p(j*.194,2.63+.071*j,.13),.017)
      }
    }else{
      // Twin basalt spurs carry a fan of golden flight feathers.
      g.shell(x,0,6,[[2.91,.26,0],[3.17,.25,ink],[3.21,.23,edge],[3.54,.2,ink]])
      for(let j=0;j<6;j++){
        const tip=p(1.03-.136*j,3.35+.154*j,-.11)
        g.spar(p(0,3.05+.045*j),tip,.112,.018,metal,j%2?brass:edge,4)
      }
      bead(p(0,3.62,.16),.13,edge)
    }
  }
  const mesh=g.mesh(.52+.48*brightness)
  mesh.name='Crown'
  return mesh
}
