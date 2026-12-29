import * as T from 'three'
import type { Moon } from '../../game/moon'
import type { Detail } from '../quality'
import { Shape,tau,type Point } from '../obstacles/carving'

const brass=0xb2835f,bronze=0x795266,pearl=0xd5dcff,stone=0x383e6e,ink=0x1a2145
const marks=[0x937683,0x8277bc,0x789bc6,0xb1add5,0xdaa771]

// Raised scales, serrated rims and small lost teeth break the repeated
// circular contour. The dark lunar tape sits inside the brass register.
function meridian(s:Shape,r:number,n:number,eccentricity:number,tint:number,broken:number){
  const point=(j:number,radius:number,z=0):Point=>[
    Math.cos(tau*j/n)*radius,Math.sin(tau*j/n)*radius*eccentricity,z]
  for(let j=0;j<n;j++){
    if(broken && j>=broken && j<broken+3)continue
    const a=point(j,r),b=point(j+1,r),inner=r-.087
    s.face(j%4?bronze:brass,a,b,point(j+1,inner),point(j,inner))
    s.face(tint,a,b,point(j+1,r-.031,.012),point(j,r-.031,.012))
    if(j%2===0)s.face(brass,point(j-.24,inner),point(j+.24,inner),point(j,inner-(j%6?.091:.189)))
    if(j%6===0){
      s.face(ink,point(j-.32,r),point(j-.32,r+.099),point(j+.32,r+.099),point(j+.32,r))
      s.face(tint,point(j-.18,r),point(j-.18,r+.064),point(j+.18,r+.064),point(j+.18,r))
    }
  }
}

// Miniature planets carry a night hemisphere, crescent and an axial ring.
// This wheel only turns when the corresponding brass needle changes.
function planet(s:Shape,x:number,y:number,r:number,tint:number){
  s.shell(x,0,12,[[y-r,0,0],[y-r*.68,r*.73,ink],[y,r,stone],[y+r*.59,.83*r,tint],[y+r,0,pearl]])
  s.ring(x,y+.06,0,r*1.51,.054,brass)
  for(let j=0;j<8;j++){
    const p=(i:number,k:number):Point=>[x+r*k*Math.cos(i*.31-1.3),y+r*Math.sin(i*.31-1.3),.84*r]
    s.face(tint,p(j,.76),p(j+1,.76),p(j+1,.42),p(j,.42))
  }
}

export function orrery(stage:Moon,scene:T.Scene,x:number,index:number,detail:Detail,ultra:boolean){
  const y=4.45+(index%2)*.48,z=-8.97
  const fixed=new Shape(),wheel=new Shape()
  const tint=marks[index%marks.length]
  // Each of the six lunar windows has a different instrument. Leave a
  // hole in the middle of the last chapel for the moths' flight.
  const r=[1.79,1.62,1.91,2.14,2.27,1.58][index]
  meridian(fixed,r,ultra?96:48+12*detail,1,tint,index===3?12:0)
  if(index!==4){
    const eccentricity=[.46,.86,.68,.4,1,.73][index]
    meridian(wheel,r*.88,36+detail*6,eccentricity,brass,0)
    if(detail){
      meridian(wheel,r*.67,30,.94,0x756591,0)
      if(ultra)meridian(wheel,r*.48,36,.88,tint,0)
    }
    planet(wheel,0,0,.29+index*.021,tint)
    for(let i=0;i<(index===1?5:3);i++){
      const a=i*2.19+index*.59
      const u=.88*r*Math.cos(a),v=.88*r*Math.sin(a)*eccentricity
      planet(wheel,u,v,i?.12:.22,i===0?pearl:tint)
      if(detail)wheel.spar([u,v,0],[u*.19,v*.19,0],.026,.021,ink,bronze,3)
    }
  }
  for(const side of [-1,1]){
    const attach:Point=[side*r,0,0]
    fixed.spar(attach,[side*2.85,-.56,1.62],.094,.13,ink,bronze)
    for(let j=0;j<5;j++){
      const v=side*(2.33+j*.23),h=.36+.24*j
      const end:Point=[v,1.23+h,.79]
      fixed.blade([side*2.75,-.45,1.35],end,.166,.088,stone,j%2?bronze:tint)
      fixed.spar(end,[v,1.38+h,.79],.059,.019,bronze,brass,4)
    }
  }
  if(index!==4)for(let j=-1;j<=1;j++){
    const bottom=j?.92:1.61
    const top=-r*Math.cos(j*.46)
    const u=r*Math.sin(j*.46)
    fixed.spar([u,top,0],[u,top-bottom,0],.023,.016,ink,brass,3)
    const end=top-bottom
    fixed.face(j?tint:brass,[u,end+.16,0],[u-.092,end,0],[u,end-.18,.032],[u+.092,end,0])
  }
  const stand=fixed.mesh()
  stand.position.set(x,y,z)
  stand.userData.surface='metal'
  stand.name='Meridian '+index
  scene.add(stand)
  if(index===4)return ()=>{stand.material.color.setScalar(stage.shadows[index].live?.94:.79)}
  const orbit=wheel.mesh()
  orbit.name='Planetary model '+index
  orbit.position.copy(stand.position)
  orbit.userData.surface='metal'
  scene.add(orbit)
  const dial=index===2?stage.dials[0]:index===3?stage.dials[1]:undefined
  return (time:number)=>{
    orbit.rotation.z=dial?[0,Math.PI*.25,-Math.PI*.25][dial.angle]:
      index*.74+.19*Math.sin(time*.27+index)
    orbit.rotation.y=.24+.18*Math.cos(time*.43+index*.74)
    const active=dial?dial.angle===dial.target:stage.shadows[index].live
    orbit.material.color.setScalar(active?1.15:.75)
    stand.material.color.setScalar(active?.94:.79)
  }
}
