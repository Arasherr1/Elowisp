import { cetacean } from './whale'
import * as T from 'three'
import { bayer,random } from '../art'
import { Shape,tau,type Point } from '../obstacles/carving'
import type { Live } from '../live'
import type { Depths } from '../../game/depths'

// Both animal shaders use the same composition ramp on rotation.
const shortView='smoothstep(.59,1.,projectionMatrix[1][1]/projectionMatrix[0][0])'

// Aflame at the apex, with violet pockets tucked behind each scallop.
// The carrier's crown remains fixed at local y=.73 in all poses.
function bell(cool:boolean,detail:number){
  const s=new Shape(),lobes=8+detail*2
  const [dark,base,fold,rib,bright,pearl]=cool
    ?[0x0c233c,0x16425b,0x225d78,0x2d899c,0x66b9c1,0xb4f2de]
    :[0x2e174e,0x573072,0x914492,0xbc63be,0xec99db,0xffdce7]
  const rim=(a:number,h:number,r:number):Point=>[r*Math.sin(a),h,r*Math.cos(a)]
  for(let j=0;j<lobes;j++){
    const a=tau*j/lobes,b=tau*(j+1)/lobes,m=(a+b)*.5
    const hot=Math.sin(m)<-.32
    for(const edge of [a,b]){
      const u=rim(edge,.73,.14),v=rim(m,.73,.14)
      const w=rim(edge,.56,.54),x=rim(m,.6,.57)
      const y=rim(edge,.29,.82),z=rim(m,.36,.9)
      const l=rim(edge,.09,.92),k=rim(m,-.055,1)
      const r=rim(m,.01,.998),p=rim(edge,.14,.921)
      s.face(hot?pearl:bright,[0,.73,0],u,v)
      s.face(hot?pearl:bright,u,v,x,w)
      s.face(hot?bright:rib,w,x,z)
      s.face(edge===a?rib:fold,w,z,y)
      s.face(edge===a?fold:base,y,z,r,p)
      s.face(hot?pearl:bright,l,p,r,k)
      s.face(dark,l,k,[0,.16,0])
      // Raised outer flanges, a luminous radial canal, tiny rim pearls.
      const crest=rim(m,.617,.589)
      s.face(pearl,rim(edge,.73,.14),crest,rim(m+.027,.614,.587))
      s.face(bright,crest,rim(m,.39,.913),rim(m+.071,.39,.914))
      if(detail>0){
        s.face(fold,rim(m,.29,.879),rim(edge,.28,.818),rim(edge,.01,.934),rim(m,-.16,1.01))
        s.face(bright,rim(edge,.01,.934),rim(m,-.16,1.01),rim(m,-.095,1.04),rim(edge,.07,.949))
      }
    }
    if(detail>0){
      const q=rim(m,-.14,1.04)
      s.shell(q[0],q[2],5,[[q[1]-.073,0,0],[q[1]-.031,.039,j%2?bright:rib],[q[1]+.04,.021,pearl]])
    }
    const fringe=(t:number):Point=>[
      Math.sin(a)*(.92-.14*t)+.08*Math.sin(j+5*t)*t,
      .09-t*(1.36+.96*Math.cos(2.7*j)**2),Math.cos(a)*.92]
    if(j%2===0){
      const tip=fringe(1)
      s.shell(tip[0],tip[2],4,[[tip[1]-.084,0,0],[tip[1]-.021,.042,rib],[tip[1]+.043,.012,bright]])
    }
    for(let i=0;i<7;i++){
      const start=fringe(i/7),end=fringe((i+1)/7)
      const edge=(p:Point,w:number):Point=>[p[0]+w,p[1],p[2]]
      s.face(i<2?rib:i<5?fold:base,start,edge(start,.049-.005*i),edge(end,.044-.005*i),end)
    }
  }
  // Folded oral arms inside the fine filaments.
  for(let j=0;j<5;j++){
    const a=j*2.51,length=1.22+.72*Math.sin(j*3.75)**2
    const arm=(t:number,k:number):Point=>[
      .32*Math.sin(a+3*t)+k*.15*(1-t)*(.79+.29*Math.cos(t*23+a)),
      .1-length*t,.35*Math.cos(a+3*t)-.085*Math.abs(k)]
    for(let i=0;i<11;i++){
      const u=i/11,v=(i+1)/11
      for(const k of [-1,1])s.face(k<0?base:i%3?rib:fold,arm(u,k),arm(u,0),arm(v,0),arm(v,k))
    }
  }
  return s.geometry()
}

export function ocean(v:Live,d:Depths){
  const swim=cetacean(v,d)
  const material=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,uniforms:{clock:v.clock},
    vertexShader:`
      uniform float clock;
      varying vec3 rgb,local;
      varying float pulse;
      void main(){
        vec3 p=position;
        float phase=clock*1.83;
        #ifdef USE_INSTANCING
          phase+=instanceMatrix[3].x;
        #endif
        local=p;
        pulse=.52+.46*cos(phase-3.*p.y);
        float trail=max(0.,-p.y);
        p.xz*=1.+.078*sin(phase)*(1.-smoothstep(.1,.7,p.y));
        p.x+=trail*.17*sin(p.y*2.1+phase+p.z*1.4);
        p.z+=trail*.11*cos(phase+p.y+p.x);
        rgb=color*(.74+.42*pulse);
        if(trail>1.)rgb+=vec3(.063,.15,.19)*step(.91,pulse);
        #ifdef USE_INSTANCING
          p.y+=.16*cos(phase);
          p=(instanceMatrix*vec4(p,1.)).xyz;
          // Only the large rose school shifts into the gap between calls.
          p.x-=1.75*${shortView}*step(1.,instanceMatrix[0].x);
          rgb*=.83;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:bayer+`
      varying vec3 rgb,local;
      varying float pulse;
      void main(){
        vec3 c=rgb;
        if(local.y>-.14){
          vec2 p=floor(local.xy*47.);
          float glint=fract(p.x*.29+p.y*.33+floor(p.x*.33)*floor(p.y*.24)*.19);
          float cap=length(local.xz);
          float ripple=sin(cap*24.+sin(p.x*.13)*.68);
          c*=glint<.12?.77:glint>.91?1.23:1.;
          if(ripple>.81)c+=vec3(.135,.16,.23)*pulse;
          if(cap>.84&&pattern()<.125)discard;
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  const rose=bell(false,v.ultra?3:v.detail)
  const ferry=new T.Mesh(rose,material)
  ferry.scale.set(.71,.42,.71)
  ferry.name='bell-ferry'
  v.root.add(ferry)
  const r=random(5651)
  // Keep the small blue school below unit scale and the rose school
  // above it. Neither adjustment applies to the uninstanced ferry.
  for(const cool of [false,true]){
    const school=cool
      ?[5.6,-3.5,11,17,18,26,36,37.5,46,52,53]
      :[-2.46,8.89,21.91,34.35,45.77]
    const bells=new T.InstancedMesh(cool?bell(true,0):rose,material,school.length)
    school.forEach((x,i)=>{
      const scale=cool?.27+r()*.47:1.08+r()*.25
      bells.setMatrixAt(i,new T.Matrix4().makeScale(scale,scale,scale).setPosition(
        x,cool?2+r()*5.9:2.58+r()*.67,-7.85-r()*(cool?3.4:.78)))
    })
    bells.name=cool?'moon-jellies':'rose-jellies'
    v.root.add(bells)
  }
  for(const x of [-.45,19,35,52]){
    v.stream([[x,7,-13],[x-4,5,-12],[x-3,2,-10],[x+1,.7,-9],[x+5,-1,-9]],.35,'aurora',0x379ba9)
  }
  return ()=>{
    const p=d.run.player
    ferry.visible=d.airborne
    if(d.airborne){
      ferry.position.set(p.x,p.y-.73*ferry.scale.y,p.z)
      const width=.71+.078*Math.sin(v.clock.value*5.4)
      ferry.scale.set(width,.42,width)
    }
    swim()
  }
}
