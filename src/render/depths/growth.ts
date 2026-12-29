import * as T from 'three'
import { capPigments,capSize } from './lamellae'
import { random } from '../art'
import type { Live } from '../live'
import { Shape, polar, tau, type Point } from '../obstacles/carving'

// Shadow, stipe, cap, light-facing plane, luminous gills.
const violet=[0x181439,0x443078,0x513389,0x805ac7,0xc0aeff]
const blue=[0x102441,0x1b4265,0x205982,0x448acd,0x98e8fa]
const rust=[0x331c39,0x694347,0x954c45,0xc46749,0xfcb97a]

let plate:Uint8Array|undefined
class Caps extends Shape {
  uv:number[]=[]
  // A separate polar origin for every cap. The stipe has no plate.
  record(first:number,x:number,y:number,z:number,w:number){
    for(let i=this.uv.length;i<this.vertices.length;i+=3){
      const a=this.vertices[i],b=this.vertices[i+1],c=this.vertices[i+2]
      if(i<first)this.uv.push(-1,b,x)
      else this.uv.push(.5+.435*(a-x)/w,.5+.435*(c-z)/w,(b-y)/w)
    }
  }
  colony(v:Live){
    const g=this.geometry()
    g.setAttribute('plate',new T.Float32BufferAttribute(this.uv,3))
    const relief=new T.DataTexture(plate??=capPigments(),capSize,capSize,T.RedFormat)
    relief.needsUpdate=true
    const m=new T.Mesh(g,new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,
      uniforms:{clock:v.clock,map:{value:relief},rise:v.rise},
      vertexShader:`
        varying vec3 pigment,p,q;
        attribute vec3 plate;
        void main(){
          pigment=color;
          q=plate;
          p=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D map;
        uniform float clock,rise;
        varying vec3 pigment,p,q;
        void main(){
          vec3 c=pigment;
          float breath=.65+.18*sin(clock*1.59+p.x*.81)+.17*rise;
          if(q.x<0.){
            vec2 cell=floor(vec2(p.x*26.+p.z*13.,p.y*7.));
            float rib=sin(cell.x*1.9+sin(cell.y*.28));
            c*=rib<-.74?.59:rib>.71?1.33:1.;
          }else{
            float ink=texture2D(map,q.xy).r;
            float r=length(q.xy-.5);
            vec3 gill=vec3(.26,.95,1.);
            if(pigment.r>pigment.g)gill=vec3(.62,.44,1.);
            c*=ink<.13?.53:ink<.28?.88:ink<.39?1.16:1.45;
            if(ink>.56&&q.z>.17)c=mix(c,gill,breath*(ink<.71?.26:ink<.91?.55:.91));
            if(r>.395&&q.z<.25)c+=gill*breath*(ink>.42?.36:.095);
            if(q.z<0.)c+=gill*breath*(ink>.4?.44:.17);
          }
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`
    }))
    m.name='phosphor-caps'
    v.root.add(m)
  }
}
function fungus(out:Caps,base:Point,h:number,w:number,lean:number,p:number[],detail:number){
  const [x,y,z]=base
  const [shade,stem,cap,top,light]=p
  const tip:Point=[x+lean,y+h,z]
  if(h>0){
    const heel:Point=[x+lean*.24-w*.12,y+h*.21,z+.08*w]
    const knee:Point=[x+lean*.51-w*.16,y+h*.54,z+.121*w]
    out.spar(base,heel,.58*w,.342*w,shade,stem,7)
    out.spar(heel,knee,.356*w,.225*w,stem,cap,7)
    out.spar(knee,tip,.238*w,.323*w,stem,cap,7)
    if(w>1)for(const side of [-1,1]){
      const root:Point=[x+side*w*.74,y,z+.34*w]
      out.spar(heel,root,w*.18,.05,shade,stem)
    }
  }
  const [cx,cy]=tip
  const first=out.vertices.length
  const height=h===0?.52:p===rust?1.92:p===blue?.87:w<1?1.68:1.17
  const crown:Point=[cx-.14*w,cy+w*.62*height,z]
  const n=w>1?16+4*detail:10+2*detail
  // The rim tips toward the water on one side. Radial marks run from
  // the dark collar to *this* rim, including its local deformation.
  const rim=(i:number,r:number,dy:number)=>{
    const a=tau*i/n
    const wave=.148*Math.cos(a+cx)+.044*Math.sin(3*a+z)
    return polar(cx,cy+w*((dy>.17?dy*height:dy)+wave*r),z,a,w*r*(1+.061*Math.sin(a*5+cy)))
  }
  for(let i=0;i<n;i++){
    const a=tau*(i+.5)/n
    const lit=Math.cos(a+2.3)
    const shoulder=rim(i,.66,.476),next=rim(i+1,.66,.476)
    const edge=rim(i,1,.164), end=rim(i+1,1,.164)
    const bevel=rim(i,.89,.344),under=rim(i+1,.89,.344)
    const lip=rim(i,1.01,.021),lower=rim(i+1,1.01,.021)
    out.face(lit>-.6?top:cap,crown,shoulder,next)
    out.face(lit>.35?top:cap,shoulder,bevel,under,next)
    out.face(lit>-.4?cap:stem,bevel,edge,end,under)
    out.face(lit>0?cap:stem,edge,lip,lower,end)
    out.face(shade,[cx,cy-w*.22,z],lip,lower)
    if(Math.sin(a)>-.23){
      out.face((i+Math.floor(cx))%3?light:top,edge,rim(i+.26,1.014,.155),rim(i+.18,1.026,-.05),lip)
      if(i%3===0)out.face(light,rim(i+.2,1.017,.154),rim(i+1.06,1.017,.154),rim(i+1.06,1.018,.106),rim(i+.2,1.017,.106))
      if(detail && w>1)out.face(top,lip,rim(i+.28,1.012,.02),rim(i+.13,.49,-.122))
      if(detail>=2 && i%5===1)out.blade(lip,[lip[0]+.025,lip[1]-w*.18,lip[2]+.02],.053,.01,top,light)
    }
    if(w>.65 && detail>0){
      const k=rim(i+.5,1.012,.034)
      const arc=rim(i+.5,.61,-.154)
      out.face(i%3?cap:light,lip,k,arc)
      out.face(i%3?stem:top,arc,k,lower)
      out.face(stem,arc,lip,[cx,cy-.28*w,z])
      if(i%4===0)out.spar(k,[k[0],k[1]-w*(.21+.12*Math.sin(a*4)),k[2]],.036,.012,top,light,4)
    }
    if(i%5===2&&w>.75)out.face(light,shoulder,rim(i+.39,.657,.492),rim(i+.34,.724,.469))
  }
  out.record(first,cx,cy,z,w)
}

// A dark upper tier frames the pools. Hanging fruit grows at branch
// joints, not at a common world height or across the water's centre.
function bough(out:Shape,x:number,h:number,z:number,direction:number,detail:number,seed:number){
  const r=random(seed*7919)
  const fork:Point=[x-direction*.75,h*.51,z]
  const crook:Point=[x+direction*.36,h-.58,z-.45]
  out.spar([x,-1,z],fork,.94,.54,0x060d1e,0x0c1830)
  out.spar(fork,crook,.62,.32,0x090f24,0x12203c)
  for(const side of [-1,1]){
    const length=side===direction?4.19:2.8
    const elbow:Point=[crook[0]+side*length*.46,h+.32,z+.22]
    const end:Point=[crook[0]+side*length,h+.68,z+.42]
    out.spar(crook,elbow,.34,.28,0x0b1127,0x142448)
    out.spar(elbow,end,.3,.095,0x071023,0x1a2952)
    for(const q of [crook,elbow,end]){
      for(let i=0;i<6;i++){
        const a=tau*i/6+r()*.57
        const tip=polar(q[0],q[1]-.19+r(),q[2],a,1.36+r())
        out.blade(q,tip,.75,.5,0x0a1328,0x132146)
      }
    }
    for(let i=0;i<(side===direction?4:2);i++){
      const t=.13+i*.19+r()*.087
      const lx=elbow[0]+(end[0]-elbow[0])*t,ly=elbow[1]+(end[1]-elbow[1])*t,lz=elbow[2]+.2*t
      const length=1.08+r()*3.84
      let p:Point=[lx,ly,lz]
      for(let k=1;k<=4;k++){
        const q:Point=[lx+Math.sin(k*1.08+i)*.092,ly-k*length*.25,lz+.067*k]
        out.spar(p,q,.041,.033,0x0f1a36,0x255075,3)
        if(detail&&k<4)out.blade(q,[q[0]+(k%2?.19:-.19),q[1]-.28,q[2]+.1],.08,.036,0x162950,0x345577)
        p=q
      }
      if(i===0)out.shell(p[0],p[2],6,[[p[1],.046,0],[p[1]-.23,.152,0x4a4781],[p[1]-.28,.18,0x8273ab],[p[1]-.31,.065,0xf5b486]])
      else out.spar(p,[p[0],p[1]-.12,p[2]],.062,.026,0x4275a3,0x76c7da,4)
    }
  }
}

export function shelves(v:Live,out:Shape){
  const detail=v.ultra?3:v.detail
  const caps=new Caps()
  for(const [i,[x,y,z,side]] of [[-2.3,7.3,-12,1],[7.3,8.2,-13,-1],[19,8,-12,1],
    [33,9,-11,-1],[46,10,-12,1],[56,8,-11,-1]].entries()){
    bough(out,x,y,z,side,detail,5630+i)
  }
  // Broad caps live in the gaps between falls. Each has companions
  // of different ages growing out of the same moss-covered footing.
  for(const [x,h,w,z,side] of [[-1.75,4.42,1.65,-6.4,-1],[6.1,2.75,1.24,-7,1],[9,5.1,1.92,-10,-1],
    [17,3.73,1.68,-8,1],[21.4,6,1.94,-9.7,-1],[30.7,4,1.87,-6.6,1],[35,6.2,2.31,-8.6,1],
    [37.5,3.37,1.26,-6,-1],[45.6,5.46,2.13,-7,-1],[54.5,5.5,1.85,-8,1]]){
    out.shell(x,z,8,[[-1,1.31*w,0],[-.39,w,0x101631],[-.29,w*.83,0x225066],[-.23,.02,0x193b59]])
    fungus(caps,[x,-.36,z],h,w,side*w*.24,side<0?violet:blue,detail)
    fungus(caps,[x-side*w*.6,-.35,z+.42],h*.48,w*.51,-.26,violet,detail)
    if(detail)fungus(caps,[x+side*w*.49,-.35,z+.57],h*.29,w*.32,.13,h<4?rust:blue,detail)
  }
  // Lateral brackets have their own dark socket well inside the basalt.
  for(const [x,z,h] of [[2.1,-9.3,8.6],[13,-13.2,8.8],[25.8,-9.4,10],[41,-11,10],[50.5,-9.4,11]]){
    for(const side of [-1,1]){
      const level=h*(side>0?.72:.51)
      for(const [j,w] of [1.02,.57,.35].entries()){
        if(!detail&&j===2)continue
        const y=level-j*.57
        const root:Point=[x+side*(1.6+w*.48),y,z+.27]
        out.spar([x+side*.82,y-.37,z],root,.29,.196,0x111633,0x1f2758)
        fungus(caps,root,0,w,0,side>0?blue:violet,detail)
      }
    }
  }
  caps.colony(v)
}
