import { orrery } from './beyond/orrery'
import { Fronds } from './beyond/fronds'
import * as T from 'three'
import { tideGarden } from './tidegarden'
import type { Moon } from '../game/moon'
import { projections,balcony } from '../levels/meadow-14'
import type { Detail } from './quality'
import { Shape,polar,tau,type Point } from './obstacles/carving'

const ink=0x191937,indigo=0x343662,slate=0x525682,silver=0xb6c8ee,pearl=0xdaedff
const brass=0xc69764,bronze=0x705264,gold=0xffde9f

// Both faces of a horn are cut from one tapering ribbon. The shadow side
// stays uninterrupted so a crescent reads even against the open sky.
function crescent(g:Shape,x:number,y:number,z:number,r:number,lean:number){
  const edge=(u:number,h:number):Point=>{
    const a=u*4.2-2.1, k=r*(1-h*.38*Math.sin(u*Math.PI))
    return [x+k*Math.sin(a+lean),y-k*Math.cos(a+lean),z+h*.082]
  }
  for(let j=0;j<24;j++){
    const a=j/24,b=(j+1)/24
    g.face(j<9?slate:silver,edge(a,0),edge(b,0),edge(b,.72),edge(a,.72))
    g.face(j<6?brass:pearl,edge(a,.72),edge(b,.72),edge(b,1),edge(a,1))
  }
}

function pin(g:Shape,x:number,y:number,z:number,r:number,color:number){
  const q:Point=[x,y,z+.07]
  for(const sign of [-1,1]){
    const side:Point=[x+sign*r*.69,y,z]
    g.face(sign>0?brass:color,[x,y+r,z],side,q)
    g.face(sign>0?bronze:brass,[x,y-r,z],side,q)
  }
}

function circle(g:Shape,r:number,n:number=40){
  const edge=(i:number,d:number,z=0):Point=>[d*Math.cos(tau*i/n),d*Math.sin(tau*i/n),z]
  for(let i=0;i<n;i++){
    g.face(i%10===0?gold:i>n/2?bronze:brass,edge(i,r),edge(i+1,r),edge(i+1,r-.095),edge(i,r-.095))
    g.face(i%5===0?gold:silver,edge(i,r-.08,.01),edge(i+1,r-.08,.01),edge(i+1,r-.13,.022),edge(i,r-.13,.022))
    if(i%2===0){
      g.face(i%10?brass:gold,edge(i-.33,r-.12),edge(i+.33,r-.12),edge(i,r-(i%10?.21:.31)))
    }
  }
}

function column(g:Shape,x:number,z:number,h:number,w:number){
  g.shell(x,z,10,[
    [-.6,w*1.42,0],[.04,w*1.42,indigo],[.24,w,slate],[.38,w,brass],
    [h-.42,w*.77,indigo],[h-.35,w*.89,brass],[h-.25,w*1.29,slate],
    [h-.08,w*1.29,indigo],[h,w*1.1,silver],[h,0,indigo]
  ])
  if(h<1)return
  for(const side of [-1,1]){
    g.face(slate,[x+side*w*.26,.5,z+w],[x+side*w*.55,.39,z+w*.81],
      [x+side*w*.41,h-.46,z+w*.65],[x+side*w*.2,h-.52,z+w*.78])
  }
  pin(g,x,h-.76,z+.9*w,.24,pearl)
}

function cloister(x:number,detail:Detail){
  const g=new Shape()
  // Moon windows leave the sightline clear between the two fluted piers.
  for(const side of [-1,1]){
    const u=x+side*2.94,z=-7.48
    column(g,u,z,3.74,.41)
    if(detail)column(g,u+side*.86,z-.8,side<0?4.2:3.56,.27)
    crescent(g,u,4.25,z,.58,.27*side)
    pin(g,u,4.24,z,.16,pearl)
    for(let j=0;j<4;j++){
      const y=.58+j*.64,v=u+side*(.68-.095*j)
      g.spar([u,y,z],[v,y+.44,z-.26],.23,.089,ink,slate,4)
      g.blade([v,y+.39,z-.26],[v+.16*side,y+.81,z-.46],.132,.06,slate,silver)
    }
  }
  for(let i=0;i<24;i++){
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24
    const arch=(u:number,r:number,z=-7.46):Point=>[x+Math.cos(u)*r,3.62+Math.sin(u)*r,z]
    g.face(i%5?indigo:slate,arch(a,3.3),arch(b-.008,3.3),arch(b-.008,2.64),arch(a,2.64))
    g.face(i%3?bronze:brass,arch(a,2.73,-7.42),arch(b,2.73,-7.42),arch(b,2.65,-7.42),arch(a,2.65,-7.42))
    // Bevels have an actual underside. A broken silver outside rim groups
    // the blocks in threes, independent of the player-operated dials.
    g.face(ink,arch(a,2.64),arch(b-.008,2.64),arch(b-.008,2.64,-7.79),arch(a,2.64,-7.79))
    g.face(i%3===1?slate:silver,arch(a,3.31,-7.39),arch(b-.008,3.31,-7.39),
      arch(b-.008,3.233,-7.39),arch(a,3.233,-7.39))
    if(i%3===1){
      const keystone=arch(a+.061,2.968,-7.41)
      pin(g,...keystone,i===10?.36:.19,slate)
    }
    if(i%4===1 && detail){
      const p=arch(a,2.71,-7.36),v=.54+Math.sin(i)*.28
      g.spar(p,[p[0],p[1]-v,p[2]],.019,.019,bronze,brass,3)
      pin(g,p[0],p[1]-v-.12,p[2],.14,silver)
    }
  }
  const portal=g.mesh()
  portal.userData.surface='carved'
  return portal
}

function monument(stage:Moon,scene:T.Scene,detail:Detail,ultra:boolean){
  const banks=new Shape()
  tideGarden(banks,stage.run.level.lands,detail,true)
  const borders=banks.mesh()
  borders.userData.surface='stone'
  scene.add(borders)
  const plants=new Fronds()
  const wheels=[1.4,12.47,25.83,39.63,51.48,62.25].map((x,i)=>{
    scene.add(cloister(x,detail))
    return orrery(stage,scene,x,i,detail,ultra)
  })
  const base=new Shape()
  for(const land of stage.run.level.lands){
    if(land.stone)continue
    const {x,y,z,d,w}=land
    plants.patch(scene,'Silver iris '+x,plant=>{
      for(const side of [-1,1]){
        for(let i=0;i<(ultra?9:3+detail*2);i++){
          const h=.54+.13*Math.cos(x+.8*i)
          const u=x+side*(w*.5-.42-i*.18)
          plant('iris',[u,y-.08,z-d*.47],.45,h,side*.53*Math.sin(i),i*.28,.91)
        }
      }
    })
    // Each landing rests on an engraved front beam. The hour marks sit
    // below floor level so they cannot read as part of the silver path.
    const front=z+d*.5+.16
    const n=Math.round(w/.67)
    for(let i=0;i<n;i++){
      const u=x+(w-.48)*(i/n-.5),v=u+(w-.48)/n-.034
      const point=(x:number,h:number):Point=>[x,y+h,front]
      base.face(i%2?ink:indigo,point(u,-.12),point(v,-.12),point(v,-.41),point(u,-.41))
      base.face(i%3===0?silver:slate,point(u,-.12),point(v,-.12),point(v,-.071),point(u,-.071))
      base.face(bronze,point(u,-.41),point(v,-.41),point(v,-.377),point(u,-.377))
      pin(base,(u+v)*.5,y-.24,front+.02,.115,i%2?slate:silver)
    }
  }
  const rows=base.mesh()
  rows.userData.surface='carved'
  scene.add(rows)
  for(const [i,p] of stage.posts.entries()){
    const g=new Shape()
    if(p.y>0 && (i===3 || i===4))column(g,p.x,p.z,p.y,.56)
    const y=p.y+.031
    g.shell(p.x,p.z,24,[[y-.094,.69,0],[y,.82,slate],[y,.52,ink],[y,0,indigo]])
    if(i!==5 && i!==7){
      const a=projections[i].path[0]
      const z=a.z-(i===1?.79:1.34)
      const h=a.y
      // A small cut brass moon stands between each source and its receiver.
      g.shell(a.x,z,8,[[-.56,.23,0],[h+.29,.18,indigo],[h+.4,.32,brass],[h+.44,0,slate]])
      crescent(g,a.x,h+.87,z,.51,i===balcony?-.62:.87)
      pin(g,a.x,h+.87,z,.13,gold)
    }
    scene.add(g.mesh())
  }
  // The round survey station and secluded flower island are rimmed in silver.
  for(const land of stage.run.level.lands.filter(l=>l.stone)){
    const g=new Shape(),r=land.w/2
    g.ring(land.x,land.y+.034,land.z,r-.12,.12,slate,32)
    g.ring(land.x,land.y+.04,land.z,r-.15,.052,silver,32)
    for(let i=0;i<8;i++){
      const v=polar(land.x,land.y+.05,land.z,tau*i/8,r-.34)
      g.star(...v,.12,gold)
    }
    scene.add(g.mesh())
  }
  return (reduced:boolean)=>{
    plants.tick(stage.run.time,reduced,stage.reached/5)
    for(const move of wheels)move(reduced?0:stage.run.time)
  }
}

// No sampled shadow map. The two rim vertices in each section bound exactly
// the same interval as Moon.floor, including on low detail and during recall.
function shadowPath(scene:T.Scene,stage:Moon,index:number){
  const {path,half}=projections[index]
  const s=stage.shadows[index]
  const xyz:number[]=[],uv:number[]=[],triangles:number[]=[]
  let length=0
  path.forEach((p,j)=>{
    if(j){
      length+=Math.hypot(p.x-path[j-1].x,p.z-path[j-1].z)
      const i=j*2
      triangles.push(i-2,i-1,i,i,i-1,i+1)
    }
    for(const side of [-1,1]){
      xyz.push(p.x,p.y+.045,p.z+half*side)
      uv.push(length,side)
    }
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(triangles)
  const uniforms={age:{value:0},loss:{value:0},span:{value:length},lit:{value:0},time:{value:0}}
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      varying vec2 path;
      void main(){path=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 path;
      uniform float age,loss,span,lit,time;
      void main(){
        vec2 p=floor(path*28.)/28.;
        float x=p.x,v=abs(p.y);
        float tile=abs(fract(x*.91)-.5);
        float lunar=length(vec2(tile,p.y*.62));
        vec3 rim=mix(vec3(.68,.81,1.),vec3(1.,.7,.44),loss);
        if(lit<.5){
          // Widely separated teeth mark an empty receiver. No continuous
          // line can be mistaken for a load-bearing edge.
          if(v<.83 || tile>.12 || v-.83<tile)discard;
          gl_FragColor=vec4(.38,.45,.62,1.);
          return;
        }
        vec3 deck=vec3(.095,.09,.22);
        if(lunar<.35)deck+=vec3(.035,.024,.085);
        if(abs(lunar-.33)<.028 || abs(tile-v*.29)<.041)deck+=vec3(.13,.16,.26);
        if(v>.73)deck=vec3(.26,.28,.55);
        if(v>.81)deck=vec3(.12,.14,.35);
        if(v>.915 || (v>.67 && tile<.08))deck=rim;
        float vein=fract(.45*x-.19*time);
        if(tile+v*.45<.113)deck=vein>.65?rim:rim*.66;
        if(loss>.1 && v<.22 && tile<.055)deck=rim;
        float sweep=(age*1.33-.12)-x/span;
        if(abs(sweep)<.09)deck=mix(deck,rim,.48);
        if(sweep<-.09 && v<.9)deck*=.62;
        gl_FragColor=vec4(deck,1.);
      }
    `
  }))
  mesh.name='shadow-'+index
  scene.add(mesh)
  return (reduced:boolean)=>{
    mesh.visible=s.live || stage.reached===index || index===balcony && stage.reached>=1
    uniforms.age.value=reduced?1:s.age
    uniforms.loss.value=s.grace>0?1:0
    uniforms.lit.value=Number(s.live)
    uniforms.time.value=reduced?0:stage.run.time
  }
}

const angles=[0,Math.PI/4,-Math.PI/4]
function dialView(scene:T.Scene,stage:Moon,index:number){
  const d=stage.dials[index],{x,y,z}=d.at
  const g=new Shape()
  g.shell(x,z,14,[[y-.04,.46,0],[y+.14,.44,indigo],[y+.17,.4,brass],[y+.18,0,slate]])
  g.spar([x,y+.11,z],[x,y+.83,z],.132,.1,bronze,brass)
  const t=angles[d.target]
  const h=y+.84
  pin(g,x+.84*Math.cos(t),h+.84*Math.sin(t),z,.16,pearl)
  const band=new Shape()
  circle(band,.67,30)
  for(let j=0;j<24;j++){
    const at=(k:number,r:number):Point=>[Math.cos(k*tau/24)*r,Math.sin(k*tau/24)*r,-.014]
    band.face(j%3?bronze:gold,at(j-.29,.66),at(j,.74),at(j+.29,.66))
  }
  const fixed=band.mesh()
  fixed.userData.surface='metal'
  fixed.position.set(x,h,z)
  const needle=new Shape()
  needle.spar([-.48,0,0],[.38,0,0],.053,.064,bronze,gold)
  needle.face(gold,[.23,-.19,0],[.23,.19,0],[.59,0,0])
  pin(needle,0,0,.07,.16,pearl)
  const hand=needle.mesh()
  hand.position.set(x,h,z+.06)
  scene.add(g.mesh(),fixed,hand)
  return (reduced:boolean)=>{
    // The arrow snaps to the new orientation for instant readability.
    // Only the surrounding brass scale orbits it.
    hand.rotation.z=angles[d.angle]
    const aligned=d.angle===d.target
    fixed.rotation.z=reduced || aligned?0:stage.run.time*.13
    fixed.material.color.setScalar(aligned?1.4:.64)
  }
}

function moths(scene:T.Scene,stage:Moon,detail:Detail){
  // The outer wing tips and body points trace one large moth. Each point is
  // itself a small moth with an independently folding pair of silver wings.
  const stars=[[0,1],[0,.22],[0,-.54],[0,-1.06]]
  for(const s of [-1,1]){
    for(const [x,y] of [[.28,1.78],[1.04,1.34],[2.26,1.81],[2.02,.7],[1.45,.21],[1.83,-.52],[1.03,-.96],[.54,-.43]])
      stars.push([x*s,y])
    if(detail===2)stars.push([1.26*s,.82],[1.37*s,-.36])
  }
  const positions:number[]=[],homes:number[]=[],colors:number[]=[]
  stars.forEach(([x,y],i)=>{
    const face=(c:number,a:Point,b:Point,d:Point)=>{
      for(const v of [a,b,d]){
        positions.push(...v)
        homes.push(x,y,i)
        colors.push((c>>16)/255,(c>>8&255)/255,(c&255)/255)
      }
    }
    for(const side of [-1,1]){
      const fan=(u:number,v:number,h=.006):Point=>[u*side,v,h]
      const root=fan(.013,.003)
      const outline=[[.051,.11],[.182,.198],[.282,.187],[.23,.062],[.184,-.016],[.128,-.019],
        [.171,-.077],[.132,-.141],[.105,-.164],[.031,-.084]]
      for(let k=0;k<outline.length-1;k++){
        const [u,v]=outline[k],[w,h]=outline[k+1]
        face(k<5?0x98a9d4:0x7467bd,root,fan(u,v),fan(w,h))
        face(k<5?pearl:0xbdc6ff,root,fan(u*.83,v*.83,.012),fan(w*.83,h*.83,.012))
      }
      if(detail){
        face(0x6e69bf,fan(.092,.091,.018),fan(.17,.147,.018),fan(.157,.046,.018))
        face(gold,fan(.115,.088,.022),fan(.151,.115,.022),fan(.143,.068,.022))
        face(pearl,fan(.017,.069),fan(.08,.16),fan(.012,.094))
      }
    }
    face(gold,[0,-.122,.028],[-.04,.073,.026],[.04,.073,.026])
    face(pearl,[0,.112,.03],[-.041,.053,.03],[.041,.053,.03])
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('home',new T.Float32BufferAttribute(homes,3))
  geometry.setAttribute('wing',new T.Float32BufferAttribute(colors,3))
  const uniforms={time:{value:0},rise:{value:0},motion:{value:0}}
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,
    vertexShader:`
      uniform float time,rise,motion;
      attribute vec3 home,wing;
      varying vec3 paint;
      void main(){
        float i=home.z;
        float a=i*2.41+.44*time;
        float gather=smoothstep(0.,1.3,rise);
        float ascent=smoothstep(1.,3.85,rise-.022*i);
        float r=1.9+.61*sin(i*4.)-gather*1.15;
        vec3 p=vec3(cos(a)*r,sin(a*2.+i)*.77,sin(a)*r);
        p=mix(p,vec3(home.xy+vec2(0.,3.49),0.),ascent);
        vec3 local=position;
        float beat=.68+.3*sin(time*11.+i);
        local.z+=motion*abs(position.x)*beat;
        local.x*=1.-beat*.77*motion;
        paint=wing*(.64+.36*gather);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+local,1.);
      }
    `,fragmentShader:`
      varying vec3 paint;
      void main(){gl_FragColor=vec4(paint,1.);}
    `
  }))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),4.8)
  mesh.position.set(51.7,3.25,-3.14)
  mesh.name='Lunar silk moths'
  scene.add(mesh)
  return (reduced:boolean)=>{
    uniforms.time.value=reduced?0:stage.run.time
    uniforms.motion.value=reduced?0:1
    uniforms.rise.value=reduced && stage.finished?5:stage.ascent
  }
}

function lantern(scene:T.Scene,stage:Moon){
  const g=new Shape(),x=51.7,z=-3.25
  column(g,x,z,2,.62)
  crescent(g,x,3.47,z,1.68,.19)
  for(const side of [-1,1]){
    const u=x+side*2.04
    column(g,u,z-.26,3.14,.24)
    g.spar([u,3.12,z],[x+side*.36,5.39,z],.1,.032,slate,silver)
  }
  const {seal}=stage
  for(let i=0;i<12;i++){
    const a=tau*i/12
    g.blade(polar(seal.x,1.16,seal.z,a,.84),polar(seal.x,1.22,seal.z,a,i%2?.98:1.17),.11,.035,brass,silver)
  }
  g.ring(seal.x,1.154,seal.z,.87,.18,ink)
  g.ring(seal.x,1.157,seal.z,.84,.082,pearl)
  g.star(seal.x,1.168,seal.z,.51,gold)
  const lamp=new Shape()
  lamp.shell(0,0,8,[[-.9,0,0],[-.57,.42,brass],[.22,.52,silver],[.78,0,pearl]])
  for(const side of [-1,1]){
    lamp.spar([side*.4,-.56,0],[side*.51,.21,0],.04,.066,bronze,gold)
    lamp.spar([side*.51,.21,0],[0,.81,0],.067,.025,brass,gold)
  }
  pin(lamp,0,-.08,.52,.37,0xfff2ca)
  const heart=lamp.mesh()
  heart.position.set(x,3.52,z)
  heart.userData.beacon=true
  scene.add(g.mesh(),heart)
  const orbits=[1.31,1.96].map(r=>{
    const ring=new Shape()
    circle(ring,r,60)
    const orbit=ring.mesh()
    orbit.position.copy(heart.position)
    scene.add(orbit)
    return orbit
  })
  return (reduced:boolean)=>{
    const t=reduced?0:stage.run.time
    const aligned=stage.finished?1:stage.lightTime
    heart.material.color.setScalar(stage.finished?1.44:.31+.69*aligned)
    orbits.forEach((orbit,i)=>{
      const sign=i?1:-1
      orbit.rotation.set(sign*(1-aligned)*(.98+.08*Math.cos(t*.53)),.14*sign,sign*.23*Math.sin(t*.37)*(1-aligned))
      orbit.material.color.setScalar(.63+.65*aligned)
    })
  }
}

export function moonView(stage:Moon,scene:T.Scene,detail:Detail,ultra=false){
  const parts=[monument(stage,scene,detail,ultra),
    ...projections.map((_,i)=>shadowPath(scene,stage,i)),
    ...stage.dials.map((_,i)=>dialView(scene,stage,i)),
    lantern(scene,stage),moths(scene,stage,detail)
  ]
  return (reduced:boolean)=>{
    for(const update of parts)update(reduced)
  }
}
