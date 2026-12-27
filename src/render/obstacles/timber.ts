import { Shape,type Point } from './carving'
import { random } from '../art'
import type { Detail } from '../quality'

export function windbreak(x:number,z:number,frost=false){
  const s=new Shape()
  const [base,face,top,edge]=frost?[0x42354e,0x7886b5,0x9acadd,0xe3ffff]:
    [0x402839,0x8e4140,0xbc6a47,0xffcd76]
  for(let i=0;i<3;i++){
    const h=[1.14,1.91,1.36][i],u=x-.92+i*.48
    s.shell(u,z-.54,7,[[-.17,.37,0],[.29,.388,base],[.43,.313,face],
      [h*.69,.342,base],[h*.73,.367,top],[h*.87,.321,face],[h*.95,.286,top],[h,.03,edge]],-.079)
  }
  // Three cuts in the lee stone match the three hems on each windsock.
  for(let i=0;i<3;i++){
    const y=1.04+.145*i
    s.spar([x-.86+.061*i,y,z-.174],[x-.211-.061*i,y,z-.174],.034,.034,0x9f5349,0xffed9f,4)
  }
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const a=x-.43+side*.66
    s.blade([a,.042,z-.24],[a+side*(.11+j*.112),.48-j*.082,z-.3+j*.06],.1,.08,face,edge)
  }
  return s.mesh()
}

// The two causeways have different construction. The first is suspended
// from four posts, the second rests on short stone teeth in the chasm.
export function timbers(detail:Detail){
  const deck=new Shape(),fixed=new Shape(),rand=random(811)
  for(const [s,count,start,end,half] of [[deck,19,3.95,10.3,.91],[fixed,11,14.35,20.45,.88]] as const){
    const pitch=(end-start)/count
    for(let i=0;i<count;i++){
      const plank=start+i*pitch,u=plank+.009,v=u+pitch-.018
      const tint=[0x9a4e38,0xa56144,0xbc7251,0xa55730][Math.floor(rand()*4)]
      const top=(x:number,z:number,h=0):Point=>[x,.017+h,z]
      s.face(tint,top(u,-half),top(v,-half),top(v,half),top(u,half))
      s.face(0x603143,top(u,half),top(v,half),top(v,half,-.178),top(u,half,-.159))
      s.face(0xd69058,top(v-.041,-half,.004),top(v,-half,.004),top(v,half,.004),top(v-.041,half,.004))
      if(detail){
        for(let k=0;k<detail+1;k++){
          const x=u+pitch*(.14+.48*rand()),z=rand()-.52
          s.face(k%2?0x83402e:0xe29b65,top(x,z-.37,.009),top(x+.037,z,.008),top(x+.016,z+.39,.008))
        }
      }
      for(const side of [-1,1]){
        s.shell((u+v)/2,side*(half-.124),5,[[.019,.064,0],[.042,.059,0x573142],[.049,.033,0xffcc74],[.05,0,0xf4b458]])
        if(s===fixed)s.spar([u,-.66,side*.69],[v,-.064,side*.71],.29,.205,0x442039,0x885043)
      }
    }
  }
  for(const side of [-1,1]){
    for(const x of [3.91,10.28]){
      const z=side*.99
      fixed.spar([x,-.37,z],[x,1.24,z],.124,.091,0x49263a,0x974137)
      for(let j=0;j<3;j++)fixed.spar([x,.84+j*.094,z],[x,.912+j*.094,z],.131,.132,0xaa6237,0xffbd6d,7)
      fixed.spar([x,1.16,z],[x,1.35,z],.15,.016,0x8e3829,0xffde80)
    }
    const tip=(i:number,sag:number):Point=>[3.91+i*.531,1-sag*Math.sin(i/12*Math.PI),side*.99]
    for(let i=0;i<12;i++){
      const p=tip(i,.49)
      deck.spar(p,tip(i+1,.49),.044,.049,0x743532,0xffcf90)
      if(i%2===0)deck.spar(p,[p[0],0,p[2]],.033,.031,0x924439,0xffbf6a)
      deck.spar([p[0],-.14,p[2]],[p[0]+.531,-.14,p[2]],.087,.087,0x5c282e,0xb55b38)
    }
  }
  const rope=new Shape()
  for(const side of [-1,1]){
    const tip=(i:number):Point=>[3.91+i*.531,1-1.8*Math.sin(i/12*Math.PI),side*.99]
    for(let i=0;i<12;i++)rope.spar(tip(i),tip(i+1),.042,.041,0x733945,0xb06b53)
  }
  // The recall stripe runs across the full width of the second causeway.
  for(const x of [18.34,18.5])fixed.spar([x,.043,-.88],[x,.043,.88],.039,.039,0xd88b40,0xffef9e,4)
  return {taut:deck.mesh(),slack:rope.mesh(),structure:fixed.mesh()}
}

export function streamer(){
  const s=new Shape()
  const at=(x:number,h:number,d=0):Point=>[x,h+.049*Math.sin(x*6),.072*Math.cos(5*x)+d]
  for(let i=0;i<6;i++){
    const a=i*.141,b=a+.141
    s.face(i===0?0xffefaa:i<3?0xb7383c:0xe85832,at(a,-.18),at(b,-.18),at(b,.18),at(a,.18))
    s.face(0xffbf67,at(a,.124,.017),at(b,.124,.017),at(b,.18,.018),at(a,.18,.018))
  }
  for(const side of [-1,1]){
    s.face(0xff8b34,at(.844,side*.18),at(1.28,side*.16),at(.845,0))
    s.face(0xfff1ae,at(.19,side*.14,.034),at(.47,0,.05),at(.71,0,.06),at(.305,side*.14,.042))
  }
  return s.mesh()
}
