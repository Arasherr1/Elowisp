import { Fronds } from './beyond/fronds'
import { cambium,fanlight } from './beyond/forge'
import * as T from 'three'
import { type Amber,breadth,radius,rise } from '../game/amber'
import { Shape,polar,tau,gold,sun,type Point } from './obstacles/carving'
import type { Detail } from './quality'
import { random } from './art'

const walnut=0x452638,copper=0xa75b35,honey=0xf1ac57,petrol=0x24474b,green=0x45764c,leaf=0xafd166

// A thick, scalloped leaf with a split midrib and pairs of pale veins.
// The folded edges sit just below the contact plane.
function pad(s:Shape,x:number,y:number,z:number,w:number,d:number){
  const at=(a:number,k:number,h=0):Point=>[
    x+Math.cos(a)*w*k,y+h-.042*k*k,z+Math.sin(a)*d*k]
  for(let j=0;j<20;j++){
    const a=j*tau/20,b=a+tau/20
    const u=at(a,j%2?.93:1),v=at(b,j%2?1:.93)
    s.face(j%4<2?green:0x558048,at(a,0),u,v)
    s.face(j%2?(x>0 && x%2<1?0x9fad56:leaf):0x7dad4b,at(a,.16,.018),at(a,.83,.008),at(b,.76,.008))
    s.face(j%3?0x274937:0x4d753a,u,v,at(b,.91,-.13),at(a,.91,-.13))
    s.face(j%2?honey:gold,u,v,at(b,.88,.01),at(a,.88,.01))
    if(j%2===0)s.face(0xf3ed99,at(a,.2,.01),at(a,.82,.011),at(a+.085,.38,.023))
  }
}

function pot(s:Shape,x:number,y:number,z:number,r:number){
  const rim:[number,number,number][]=[[-.95,.31,0],[-.84,.46,walnut],[-.74,.47,copper],
    [-.68,.42,honey],[.02,.64,0xa04632],[.04,.72,walnut],[.2,.72,0xc1743f],[.24,.62,gold],
    [.135,.56,0x753e29],[.14,0,0x382735]]
  s.shell(x,z,12,rim.map(([h,w,c])=>[y+h*r,w*r,c]))
  for(let j=0;j<6;j++)s.blade(polar(x,y+.17*r,z,j*tau/6,.26*r),
    polar(x,y+.3*r,z,j*tau/6+.26,.79*r),.11*r,.13*r,green,0x88a33e)
}

function specimens(){
  const bud=new Shape(),vine=new Shape(),broad=new Shape(),deck=new Shape()
  bud.shell(0,0,7,[[.15,.045,0],[.32,.18,copper],[.46,.14,honey],[.55,0,sun]])
  for(const k of [-1,1])
    bud.blade([0,.16,0],[.57*k,.42,.07],.24,.07,green,leaf)
  let a:Point=[0,.16,0]
  for(let i=1;i<=7;i++){
    const b=polar(0,.16+i*.095,0,i*1.12,.136)
    vine.spar(a,b,.134,.13,petrol,green)
    vine.blade(a,polar(0,a[1]+.16,0,i,.53),.138,.08,green,leaf)
    a=b
  }
  pad(vine,0,rise,0,radius,radius)
  vine.star(0,rise+.04,0,.27,sun)
  broad.spar([0,.12,0],[0,.59,0],.117,.086,petrol,green)
  pad(broad,0,.64,0,.77,1.27)
  for(let j=0;j<5;j++){
    const x=j+.5
    pad(deck,x,j%2?.009:.025,0,j%2?.65:.692,breadth)
    for(const k of [-1,1]){
      deck.spar([x-.5,-.135,k*.65],[x+.5,-.135,k*.65],.089,.1,petrol,green)
      deck.blade([x-.16,.027,.22*k],[x+.08,.027,0],.037,.02,gold,sun)
    }
  }
  return {bud:bud.mesh(),vine:vine.mesh(),broad:broad.mesh(),deck:deck.mesh()}
}

function nursery(stage:Amber,scene:T.Scene){
  const parts=specimens(),bases=new Shape()
  const crops=stage.seeds.map(seed=>{
    const {root:{x,y,z},span}=seed
    pot(bases,x,y,z,.91)
    for(let i=0;i<6;i++)bases.arc(x,y+.08,z,.82,.06,i*tau/6,i*tau/6+.79,seed.linked?0xb7eceb:gold)
    // Lift the garden sign behind the plant. Its shape shows the required
    // growth direction and remains legible when effects are disabled.
    const mark=new Shape()
    const sign=(u:number,v:number):Point=>[u,v,0]
    const points=seed.solution==='Vine'?[[0,0],[0,.52]]:
      seed.solution==='Canopy'?[[-.32,.26],[.32,.26]]:[[-.22,.42],[0,.15],[.22,.42]]
    for(const [w,z,c] of [[.5,-.13,walnut],[.46,-.1,honey],[.404,-.07,0x392036]]){
      const rim=Array.from({length:8},(_,j):Point=>[Math.sin(j*tau/8)*w,.26+Math.cos(j*tau/8)*w,z])
      mark.face(c,...rim)
    }
    const line=(u:number,v:number,h:number,k:number)=>mark.spar(sign(u,v),sign(h,k),.052,.052,gold,sun)
    for(let i=1;i<points.length;i++)line(points[i-1][0],points[i-1][1],points[i][0],points[i][1])
    for(const dir of [-1,1]){
      if(seed.solution==='Canopy')line(.32,.26,.1,.26+dir*.19)
      if(seed.solution==='Vine')line(0,.52,dir*.21,.31)
    }
    const tag=mark.mesh()
    tag.name='echo-shutter'
    tag.position.set(x,y+1.07,z-.78)
    const bud=parts.bud.clone(),vine=parts.vine.clone(),broad=(span?parts.deck:parts.broad).clone()
    for(const m of [bud,vine,broad]){
      m.position.set(x,y,z)
      m.name='echo-shutter'
      scene.add(m)
    }
    scene.add(tag)
    return {seed,bud,vine,broad,tag}
  })
  scene.add(bases.mesh())
  return (t:number)=>{
    for(const {seed,bud,vine,broad,tag} of crops){
      const shoot=seed.amount('Sprout'),stem=seed.amount('Vine'),sheet=seed.amount('Canopy')
      bud.visible=shoot>0
      vine.visible=stem>0
      broad.visible=sheet>0
      bud.scale.setScalar(shoot)
      vine.scale.set(.48+.52*stem,stem,.48+.52*stem)
      if(seed.span)broad.scale.set(seed.span*sheet/5,1,1)
      else broad.scale.setScalar(sheet)
      tag.visible=!seed.solved
      tag.position.y=seed.root.y+1.11+.046*Math.sin(t*2)
    }
  }
}

// Segment the galleries into cullable bays. The tracery and plants are
// opaque. Only scattered shards catch light, leaving clear views outdoors.
function glasshouse(stage:Amber,scene:T.Scene,detail:Detail,plants:Fronds,ultra:boolean){
  const rand=random(19353)
  for(let bay=0;bay<6;bay++){
    const s=new Shape(),pane=new Shape()
    for(let i=0;i<2;i++){
      const x=bay*12+i*6-4,z=-5.55
      const cornice=(u:number)=>u<5?5.6:u<17?7.9:u<38?6.6:9.4
      const h=cornice(x),hNext=cornice(x+6)
      fanlight(s,pane,scene,plants,x,h,z,detail,ultra)
      const rib=(a:Point,b:Point,r=.086)=>s.spar(a,b,r,r,walnut,copper,5)
      rib([x,-1,z],[x,h,z],.19)
      if(h>hNext)rib([x+6,hNext,z],[x+6,h,z],.19)
      s.shell(x,z,8,[[-.6,.39,0],[.5,.38,walnut],[.62,.46,copper],[.71,.26,honey]])
      for(const y of [h-3.85,h-.55]){
        s.shell(x,z,8,[[y-.18,.22,0],[y-.12,.29,copper],[y+.09,.29,walnut],[y+.16,.19,honey]])
      }
      // Verdigris spandrels. A curved brace carries the brass seam over
      // each tall pane. Leave the central sunlight and plant signs open.
      for(const sign of [-1,1]){
        const jamb=x+(sign<0?6:0),top=h-.55
        const bracket=(t:number,offset:number):Point=>[jamb+sign*(1.63+offset)*(1-Math.cos(t)),
          top-(1.63+offset)*(1-Math.sin(t)),z+.078]
        for(let seg=0;seg<10;seg++){
          const a=seg*Math.PI/20,b=a+Math.PI/20
          s.face(seg%3?copper:petrol,bracket(a,0),bracket(b,0),bracket(b,.145),bracket(a,.145))
          s.face(0xd5a360,bracket(a,.145),bracket(b,.145),bracket(b,.182),bracket(a,.182))
        }
        const socket:Point=[jamb+sign*.23,top-.17,z+.2]
        for(let k=0;k<4;k++){
          s.blade(socket,[socket[0]+sign*(.22+.19*k),socket[1]-.66+.16*k,z+.29],.091,.049,petrol,k%2?honey:0x799276)
        }
      }
      for(let k=0;k<4;k++){
        const u=x+1.5*k,v=u+1.5
        const cap=(a:number)=>h+1.28*Math.sin((a-x)*Math.PI/6)
        const bottom=h-3.85
        rib([u,bottom,z],[v,bottom,z],.083)
        rib([u,h-.55,z],[v,h-.55,z],.064)
        rib([u,cap(u),z],[v,cap(v),z],.096)
        if(k)rib([u,-.75,z],[u,cap(u),z],.047)
        // Cracked panes, broken triangles and reflected afternoon light.
        if(rand()>.27){
          pane.face(0xd9c897,[u,h-.55,z],[v,h-.55,z],[v,cap(v),z],[u,cap(u),z])
          const length=.4+rand()*2.88
          pane.face(0x89d9d0,[u,h-.55,z],[v,h-.55,z],[u+.25,h-length,z])
          pane.face(0xffefd6,[u+.23,h-.61,z],[u+.56,h-.61,z],[u+.06,h-.6-length*.49,z])
        }
        if(detail){
          const j=u+.75
          rib([u,h-.55,z],[j,h+.028,z],.034)
          rib([j,h+.028,z],[v,h-.55,z],.034)
        }
      }
      const side=i?1:-1
      for(let j=0;j<2+detail;j++){
        let a:Point=[x+.12*side,h+.19,z+.13+j*.08]
        for(let k=0;k<8+j;k++){
          const b:Point=[x+.12*side+Math.sin(k*.68+j)*.24+j*.32,a[1]-.19,a[2]]
          s.spar(a,b,.036,.031,petrol,green,3)
          s.blade(a,[b[0]+(k%2?1:-1)*(.31+.21*rand()),b[1]-.16,b[2]+.12],.17,.04,green,k%3?0x697635:honey)
          a=b
        }
      }
      const px=x+1.32+rand()*3.4,py=1.7+rand()*1.7
      if((x<42 || x>53) && (bay+i)%4!==1){
        pot(s,px,py,z+.8,i?1.35:1.03)
        for(const k of [-1,1])rib([px+k*.69,py,z+.8],[px,h-.56,z],.026)
        for(let k=0;k<10;k++){
          const d=k*.68
          s.blade([px,py+.15,z+.8],polar(px,py+rand()*1.35,z+.8,d,1),.21,.39,
            k%3?0x516440:0xbc5c38,k%3?0x94a344:0xe8a13d)
        }
      }
    }
    const frame=s.mesh()
    frame.userData.surface='metal'
    scene.add(frame)
    const glass=pane.mesh()
    glass.material.transparent=true
    glass.material.opacity=.25
    glass.material.depthWrite=false
    scene.add(glass)
  }
  const trim=new Shape()
  for(const {x,y,z,w,d} of stage.run.level.lands){
    const front=z+d/2+.11
    const rail=(height:number,r:number)=>trim.spar([x-w*.49,height,front],[x+w*.49,height,front],r,r,walnut,copper)
    rail(y-.12,.108)
    rail(y-.29,.066)
    for(let j=0;j<w/1.4;j++){
      const u=x+w*.5-.48-1.4*j
      trim.spar([u,y-.46,front],[u,y-.03,front],.086,.097,copper,honey)
      trim.spar([u,y-.14,front+.05],[u,y-.14,front+.16],.077,.062,petrol,0xb99d64)
      if((j+Math.floor(x))%3===0){
        let foot:Point=[u-.32,y-.03,front-.18]
        for(let i=0;i<6;i++){
          const end:Point=[u-.19+.13*Math.sin(i),y-.09*i,front+.21]
          trim.spar(foot,end,.027,.022,petrol,green,3)
          trim.blade(end,[end[0]+(i%2?-.18:.21),end[1]-.17,front+.26],.093,.02,green,i%3?0x959b46:honey)
          foot=end
        }
      }
    }
    for(let j=0;j<w*(2+detail);j++){
      const u=x+(rand()-.5)*(w-.47),v=z+(rand()-.5)*(d-.4)
      trim.blade([u,y+.03,v],[u+.26,y+.045,v+rand()*.27],.089,.028,
        j%2?0xbe682e:0x8e5430,j%3?0xedab4b:0xffdb7a)
    }
  }
  const wood=trim.mesh()
  wood.userData.surface='wood'
  scene.add(wood)
}

// Light reaches the lower lens only through a short sprout.
function mechanisms(stage:Amber,scene:T.Scene){
  const frame=new Shape(),blind=new Shape(),wiring=new Shape()
  const sightlines=[stage.seeds[3],stage.seeds[6]].map(({root:{x,y,z}})=>{
    for(const side of [-1,1]){
      const u=x+side*1.48
      frame.shell(u,z,8,[[y,.28,0],[y+.17,.21,copper],[y+.49,.095,walnut],
        [y+.66,.16,honey],[y+.81,0,sun]])
    }
    const strip=new Shape()
    strip.spar([0,0,0],[1.48,0,0],.047,.041,honey,sun)
    const ray=strip.mesh()
    ray.position.set(x-1.48,y+.64,z)
    scene.add(ray)
    return ray
  })
  for(const z of [-2.16,2.16]){
    frame.shell(28,z,8,[[1.6,.24,0],[2,.31,copper],[3.88,.15,walnut],[4,.22,honey],[4.31,0,copper]])
  }
  for(let j=-4;j<=4;j++){
    const z=j*.46
    blind.spar([0,0,z],[0,1.95,z],.085,.115,walnut,copper)
    blind.spar([0,1.7,z],[0,2.2,z],.167,.018,copper,honey)
  }
  blind.spar([0,1.52,-2.16],[0,1.52,2.16],.106,.106,walnut,copper)
  const barrier=blind.mesh()
  barrier.name='echo-shutter'
  barrier.position.set(28,1.8,0)
  const route:Point[]=[[30.35,1.9,-1.4],[31.6,1.93,-1.88],[38.19,1.93,-1.88],[40.55,3.66,-1.88],[40.55,3.66,0]]
  for(let j=1;j<route.length;j++){
    wiring.spar(route[j-1],route[j],.05,.05,0x4b8789,0xbfffee)
    if(j<3){
      const [x,y,z]=route[j]
      wiring.spar([x,y,z],[x,y,0],.05,.05,0x4b8789,0xbfffee)
    }
  }
  wiring.ring(40.55,3.69,0,.91,.11,0x96e4c9)
  const wires=wiring.mesh()
  scene.add(frame.mesh(),barrier,wires)
  return ()=>{
    barrier.visible=!stage.clear
    sightlines[0].scale.x=stage.seeds[3].solved?2:.95
    sightlines[1].scale.x=stage.seeds[6].solved?2:.95
    wires.material.color.setScalar(stage.geared?1.1:stage.circuit?1.65:.26)
  }
}

// A permanent trunk, with the outer branch fans opening independently from
// their grafts. One GPU point batch replaces hundreds of moving seed meshes.
function tree(stage:Amber,scene:T.Scene,detail:Detail,plants:Fronds,ultra:boolean){
  const rand=random(53215)
  const trunk=new Shape(),tree=new T.Group()
  tree.position.set(51.42,5.4,-3.58)
  scene.add(tree)
  const bark=0x482536
  trunk.shell(0,0,12,[[-6,1.51,0],[-2,1.05,walnut],[-1,.87,0x733330],[.4,.59,bark],
    [1.26,.53,0x99442c],[2,.64,0x6f3838],[2.79,.19,copper]],.11)
  for(let j=0;j<14;j++){
    const a=j*tau/14
    const elbow=polar(0,-.45,0,a,.88)
    trunk.spar(polar(.11,1.7,0,a,.33),elbow,.16,.29,bark,copper)
    const heel=polar(0,-2.12,0,a+.23,2.68)
    cambium(trunk,elbow,polar(0,-1.56,0,a-.23,1.25),heel,.29,.154,j,detail)
    for(const side of [-1,1]){
      const tip=polar(0,-6.05,0,a+.21+.17*side,3.4)
      cambium(trunk,heel,polar(0,-3.1,0,a+.14*side,2.48),tip,.146,.047,j,detail)
    }
  }
  // Fold raised ribbons of heartwood over the broad central fork.
  for(let j=0;j<4;j++){
    let a:Point=[j*.46-.78,-.91,.78]
    for(let k=1;k<=9;k++){
      const t=k/9
      const b:Point=[.18+t*.26+Math.sin(4*t+j*.7)*.44-.22,3*t-.91,.84-.42*t+j*.03]
      trunk.spar(a,b,.11-t*.052,.11-t*.067,j%2?bark:0x6d3736,j%2?0xb35e2f:0x84432d)
      a=b
    }
  }
  for(const side of [-1,1]){
    const x=side*4.7
    trunk.spar([x,-6,-.43],[x,4.68,-.43],.23,.14,walnut,copper)
    trunk.spar([x,3.9,-.43],[x,4.94,-.43],.148,.225,copper,honey)
  }
  const barkMesh=trunk.mesh()
  barkMesh.userData.surface='bark'
  tree.add(barkMesh)

  // The graft at the base of the crown is the tree's single living seed.
  // Narrow channels lead into the tips of the roots as daylight returns.
  const kernel=new Shape()
  kernel.shell(0,.86,10,[[.19,.03,0],[.65,.31,0xb04327],[.97,.39,0xf78229],[1.37,.22,gold],[1.64,0,sun]])
  for(let j=0;j<7;j++){
    const a=tau*j/7
    const start=polar(0,.48,.86,a,.23),b=polar(0,.95,.86,a,.42)
    const end=polar(0,1.49,.86,a,.19)
    kernel.spar(start,b,.037,.061,walnut,honey)
    kernel.spar(b,end,.061,.032,copper,gold)
    const edge=polar(0,-1.91,0,a+.14,2.46)
    kernel.spar([0,.36,.91],edge,.039,.019,copper,gold)
  }
  const seed=kernel.mesh()
  seed.geometry.translate(0,-.93,-.86)
  seed.position.set(0,.93,.86)
  seed.name='First seed'
  seed.userData.beacon=true
  tree.add(seed)
  plants.patch(tree,'Autumn roots',plant=>{
    for(let j=0;j<(ultra?44:20+6*detail);j++){
      const x=(rand()-.5)*6.6
      plant(j%2?'ivy':'pennant',[x,-.49-Math.abs(x)*.54,.52+rand()*.74],.64,1.61+rand(),Math.PI+Math.sign(x)*.19,.19,.81)
    }
  })
  const branches=Array.from({length:7},(_,j)=>{
    const branch=new Shape(),foliage=new Shape()
    const dir=j%2?1:-1
    const l=1.98+1.1*Math.cos(j*.64)
    const end:Point=[dir*l,j*.27+.61,Math.sin(j*1.75)*.82]
    const mid:Point=[.42*end[0],.21,end[2]*.38]
    cambium(branch,[0,0,0],[mid[0],mid[1]-.74,mid[2]],end,.38,.154,j,detail)
    const tips:Point[]=[]
    for(let k=0;k<6+detail;k++){
      const a=k*2.37+j
      const b=polar(0,.38+rand()*.46,0,a,.43+rand()*.69)
      const bud:Point=[end[0]+b[0],end[1]+b[1],end[2]+b[2]]
      const knee:Point=[end[0]+b[0]*.71,end[1]+.064,end[2]+b[2]*.31]
      cambium(branch,end,knee,bud,.112,.03,k+j,detail)
      tips.push(b)
      for(const sign of [-1,1]){
        const twig=polar(...bud,a+sign*.88,.51)
        twig[1]+=.18+Math.sin(a)*.21
        branch.spar(bud,twig,.032,.012,bark,copper,4)
        const tip=polar(...twig,a+sign*.39,.17)
        branch.blade(twig,tip,.09,.096,copper,honey)
      }
      for(let h=0;h<6+detail;h++){
        const angle=h*2.4
        const c=polar(b[0],b[1]+.5*rand()-.25,b[2],angle,.5+rand()*.66)
        foliage.blade(b,c,.29,.14,h%2?0xae512b:0xdd752e,h%3?0xf8b343:0xfbe272)
        if(!h || h===6){
          const [x,y,z]=c
          foliage.shell(x,z,5,[[y-.19,0,0],[y-.039,.124,gold],[y+.08,0,sun]])
        }
      }
    }
    const crown=foliage.mesh(),arm=branch.mesh()
    arm.userData.surface='bark'
    crown.userData.surface='leaf'
    crown.name='Seed Tree crown '+j
    // Local roots follow the graft when the branch opens. Alternate
    // hanging seed chains and spreading leaves along the outer contour.
    plants.patch(crown,'Golden fans '+j,plant=>{
      for(const [i,b] of tips.entries()){
        const n=ultra?10:4+detail*2
        for(let k=0;k<n;k++){
          const h=.72+rand()*.68
          plant('ginkgo',b,h*.84,h,2.31*(k/(n-1)-.5)+.48*dir,rand()*1.85-.92,.81+.26*rand())
        }
        if(i%2===1 || ultra)plant('pennant',b,.67,1.23+rand()*.93,Math.PI-dir*.15,.23)
      }
    })
    arm.position.set(.13,1.01+j*.17,0)
    crown.position.set(...end)
    arm.add(crown)
    tree.add(arm)
    return {arm,crown,dir}
  })
  const roof=new Shape()
  for(let j=0;j<5;j++){
    const a=j*.94,b=a+.94
    roof.face(j%2?0x7e5640:0x86583e,[a,.21*a,-1],[b,.21*b,-1],[b,.21*b,.43],[a,.21*a,.43])
    roof.spar([a,a*.21,.45],[b,b*.21,.45],.12,.12,walnut,copper)
    roof.spar([b,b*.21-.19,.45],[b,b*.21+.29,.45],.092,.104,copper,honey)
  }
  const west=roof.mesh(),east=west.clone()
  west.position.set(-4.7,4.68,-.32)
  east.position.set(4.7,4.68,-.32)
  east.scale.x=-1
  tree.add(west,east)
  const shafts=new Shape()
  for(let j=-2;j<=2;j++){
    const x=j*.61
    shafts.face(0xffdf74,[x-.22,6,.92],[x+.04,6,.92],[x-.03,-.2,.92],[x-1.2,-.2,.92])
  }
  const light=shafts.mesh()
  light.material.transparent=true
  light.material.blending=T.AdditiveBlending
  light.material.depthWrite=false
  tree.add(light)

  const geometry=new T.BufferGeometry()
  const position=new Float32Array([54,146,260][detail]*3)
  for(let i=0;i<position.length;i++)position[i]=rand()
  geometry.setAttribute('position',new T.BufferAttribute(position,3))
  const time={value:0}
  const particles=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time;
      varying float life;
      void main(){
        float u=clamp((time-1.46-position.z*2.8)*.32,0.,1.);
        life=4.*u*(1.-u);
        vec3 p=vec3((position.x-.5)*(4.+3.*u)+sin(u*8.+19.*position.z)*.5,
          1.46+2.*position.y+u*4.5,position.z*2.+.88);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=life*(1.25+2.4*position.y);
      }`,
    fragmentShader:`
      varying float life;
      void main(){
        if(life<.08 || abs(gl_PointCoord.x-.5)>.35)discard;
        gl_FragColor=vec4(1.,.91,.59,life);
      }`
  }))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,4,1),6)
  tree.add(particles)
  const smooth=T.MathUtils.smoothstep
  return (reduced:boolean)=>{
    const age=reduced && stage.awakening?8:stage.awakening
    const open=smooth(age,0,1.2)
    const heart=stage.seeds[6].solved?.54:.2
    const clock=reduced?0:stage.run.time
    seed.material.color.setScalar(heart+open*(.78+.11*Math.cos(clock*2)))
    seed.scale.setScalar(.62+.44*open)
    barkMesh.material.color.setScalar(.71+open*.41)
    west.rotation.z=open*1.09
    east.rotation.z=-open*1.09
    light.visible=open>0
    light.material.opacity=.135*open
    particles.visible=!reduced && age>1.46 && age<7.5
    time.value=age
    for(let i=0;i<branches.length;i++){
      const {arm,crown,dir}=branches[i]
      arm.rotation.z=dir*.33*(1-smooth(age,.6,1.62))
      if(!reduced)arm.rotation.z+=.023*Math.sin(clock*.76+1.27*i)*open
      const burst=smooth(age,1.1+i*.1,2.3+i*.1)
      crown.visible=burst>0
      crown.scale.setScalar(.05+.95*burst)
    }
  }
}

export function amberView(stage:Amber,scene:T.Scene,detail:Detail,ultra=false){
  const plants=new Fronds()
  glasshouse(stage,scene,detail,plants,ultra)
  const crops=nursery(stage,scene)
  const machinery=mechanisms(stage,scene)
  const seedTree=tree(stage,scene,detail,plants,ultra)
  return (reduced:boolean)=>{
    const life=stage.awakening?Math.min(1,stage.awakening*.41):stage.geared?.38:stage.shutter?.17:0
    plants.tick(stage.run.time,reduced,life)
    crops(reduced?0:stage.run.time)
    machinery()
    seedTree(reduced)
  }
}
