import { Shape,type Point } from './carving'
import type { Detail } from '../quality'

export function fork(){
  const s=new Shape()
  // Opposed cut faces rather than a rotating control. The ray splits toward
  // +x and +z. Keep the centre clear at the beam height of .79.
  s.shell(0,0,8,[[0,.67,0],[.099,.58,0x242243],[.144,.55,0xa57668],
    [.19,.44,0x573b70],[.21,0,0x182044]])
  for(const side of [-1,1]){
    const foot:Point=[side*.32,.21,-.15]
    s.spar(foot,[side*.61,.81,-.114],.131,.067,0x342445,0xffcd87)
    s.spar([side*.61,.81,-.114],[side*.34,1.32,-.086],.064,.014,0x785e94,0xfac280)
    const l:Point=[side*.46,.75,0],a:Point=[side*.12,.32,0],b:Point=[side*.11,1.34,.01]
    const edge:Point=[side*.09,.83,.423]
    s.face(0x5c51a5,l,a,edge)
    s.face(0x61ceb9,edge,l,b)
    s.face(0x94eafc,b,[0,.81,0],edge)
    s.face(0x3986a4,a,[0,.81,0],edge)
    s.face(0xe6ffff,b,[side*.38,.86,.11],[side*.176,1.04,.217])
  }
  return s.mesh()
}

export function portcullis(x:number,depth:number,detail:Detail){
  const s=new Shape(), frame=new Shape()
  const half=depth*.5
  for(let i=0;i<9;i++){
    const z=(i-4)*depth/9
    const offset=(i%2)*.22
    s.spar([0,.07,z],[0,1.96,z],.082,.122,0x241e43,0x675b92)
    s.spar([0,.024,z],[0,.46+offset,z],.034,.189,0x423057,0x9472c6)
    s.spar([0,.46+offset,z],[0,.76+offset,z],.189,.089,0x5c49a4,0x82c4d6)
    s.spar([0,1.71,z],[0,1.93,z],.166,.205,0x653b68,0xdd997d)
    if(i<8 && detail){
      const a:Point=[0,.82,z],b:Point=[0,1.24,z+depth/18]
      s.spar(a,b,.033,.045,0x634982,0xc9a4df)
      s.spar(b,[0,.82,z+depth/9],.045,.033,0x634982,0xc9a4df)
    }
  }
  for(const side of [-1,1]){
    const z=side*half
    frame.shell(0,z,8,[[-.03,.397,0],[.21,.38,0x30234a],[.285,.34,0xad8d87],
      [.36,.294,0x574369],[.79,.23,0x44315d],[.98,.266,0x816fa4],[1.16,.03,0xb9c3ed]])
    s.spar([0,1.8,z],[0,2.02,0],.196,.253,0x523258,0x9b7bab,6)
    s.spar([0,1.84,z],[0,2.07,0],.219,.246,0x70496b,0xd5a47e,5)
    s.spar([0,1.31,z],[0,2.26,z],.316,.139,0x352647,0x8f65b3)
  }
  const key=(r:number,z:number,c:number)=>{
    const at=(u:number,h:number):Point=>[u*r,1.41+h*r,half+z]
    s.face(c,at(-.8,0),at(0,1),at(.8,0),at(0,-1))
  }
  key(.57,.321,0x18172f)
  key(.479,.335,0xffbd8c)
  key(.385,.347,0x433353)
  key(.242,.359,0x97f8ed)
  const door=s.mesh(),feet=frame.mesh()
  door.position.x=feet.position.x=x
  door.name='echo-shutter'
  return {door,feet}
}

export function carriage(){
  const rail=new Shape(),sled=new Shape()
  for(const side of [-1,1]){
    const z=.52*side
    rail.spar([27.83,.036,z],[30.68,.036,z],.068,.068,0x312047,0xffb972)
    for(let j=0;j<7;j++){
      const x=27.98+j*.413
      rail.spar([x,.026,z-.114],[x,.026,z+.114],.045,.048,0x62405b,0xb28f8d,4)
    }
    for(const u of [-1,1]){
      const p=(z:number):Point=>[u*.424,.119,z*side]
      sled.spar(p(.47),p(.666),.19,.19,0x2d1f3a,0xac795f,8)
      sled.spar(p(.67),p(.717),.095,.095,0xbb783b,0xffcb8c,6)
    }
    sled.spar([-.593,.197,z],[.593,.197,z],.133,.137,0x352449,0x6c5c92,5)
  }
  rail.ring(30,.04,0,.456,.066,0x92eecf)
  sled.shell(0,0,8,[[.103,.66,0],[.254,.72,0x473455],[.31,.68,0xbe8d5a],[.34,0,0x4a3753]])
  return {rail:rail.mesh(),base:sled.mesh()}
}
