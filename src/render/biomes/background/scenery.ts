import * as T from 'three'
import { random } from '../../art'
import type { Detail } from '../../quality'
import type { Point } from '../mesh'
import { blend } from '../palette'
import { lightShader, type Light } from './materials'
import type { Profile } from './profiles'

// Opaque surfaces share one shader and one draw per visible section. A
// branch, stone pier or waterfall can span several sheets of the terrain.
const surfaces = ['stone','crown','fall','river','moss','bark','gem','cloud','snow','root','reed','ice'] as const
type Surface = typeof surfaces[number]
type Part = { xyz:number[], pigment:number[], uv:number[], indices:number[] }
export type XY = [number,number]

// Garden cliffs, groves and frames are opaque planes with fixed Z. Submit
// nearer faces first to reject hidden fragments. Stable ties preserve the
// original order of coplanar inlays. Sort once, outside the render loop.
function nearFirst({indices,xyz}:Part){
  const order=Array.from({length:indices.length/3},(_,i)=>i*3)
  order.sort((a,b)=>xyz[indices[b]*3+2]-xyz[indices[a]*3+2])
  const sorted:number[]=[]
  for(const i of order)sorted.push(indices[i],indices[i+1],indices[i+2])
  return sorted
}

export class Scenery {
  private parts=new Map<string,Part>()
  private readonly leaves=random(92)
  readonly rand
  constructor(readonly p:Profile,readonly detail:Detail,readonly end:number) {
    this.rand=random(p.seed*159)
  }

  face(color:number, points:Point[], surface:Surface='stone') {
    const [x,,z]=points[0]
    const key=(z<-25?'distant ':'valley ')+Math.floor(x/20)
    let part=this.parts.get(key)
    if (!part) this.parts.set(key,part={xyz:[],pigment:[],uv:[],indices:[]})
    const first=part.xyz.length/3
    const type=surfaces.indexOf(surface)
    for (let i=0;i<points.length;i++) {
      const pt=points[i]
      part.xyz.push(pt[0],pt[1],pt[2])
      part.pigment.push(color>>16,color>>8&255,color&255,type)
      part.uv.push(i===1 || i===2?1:0,i>=2?1:0)
      if(i>1)part.indices.push(first,first+i-1,first+i)
    }
  }

  plane(z:number,color:number,points:XY[],surface:Surface='stone') {
    this.face(color,points.map(([x,y])=>[x,y,z]),surface)
  }

  patch(surface:Surface,x:number,y:number,z:number,w:number,h:number,c:number) {
    this.plane(z,c,[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]],surface)
  }

  // Tapered quadratic ribbons for roots, branches, arches and suspension cables.
  bow(z:number,a:XY,b:XY,c:XY,start:number,tip:number,color:number,surface:Surface='stone',steps=9) {
    let outer:XY=a, inner:XY=a
    for(let i=0;i<=steps;i++) {
      const t=i/steps,f=1-t
      const x=f*f*a[0]+2*t*f*b[0]+t*t*c[0], y=f*f*a[1]+2*t*f*b[1]+t*t*c[1]
      const dx=f*(b[0]-a[0])+t*(c[0]-b[0]),dy=f*(b[1]-a[1])+t*(c[1]-b[1])
      const s=(start*f+tip*t)/Math.max(.001,Math.hypot(dx,dy))
      const l:XY=[x-dy*s,y+dx*s],r:XY=[x+dy*s,y-dx*s]
      if (i) this.plane(z,color,[inner,r,l,outer],surface)
      inner=r
      outer=l
    }
  }

  crown(x:number,y:number,z:number,r:number,c:number) {
    this.patch('crown',x,y,z+this.leaves()*.23,r,r*(.41+this.leaves()*.28),c)
  }

  finish(root:T.Group,uniforms:Light) {
    if (!this.parts.size)return
    const material=sceneryMaterial(uniforms)
    const garden=this.p.feature==='cisterns'||this.p.feature==='orangery'
    for(const [key,part] of this.parts) {
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(part.xyz,3))
      geo.setAttribute('pigment',new T.Uint8BufferAttribute(part.pigment,4,true))
      geo.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2))
      geo.setIndex(garden?nearFirst(part):part.indices)
      const mesh=new T.Mesh(geo,material)
      mesh.renderOrder=1
      mesh.name=this.p.feature+' '+key
      root.add(mesh)
    }
    this.parts.clear()
  }
}

export function arch(g:Scenery,x:number,y:number,z:number,r:number,h:number,tint:number,broken=false) {
  const shadow=blend(tint,g.p.stone[0],.65)
  const top=y+h
  const brick=blend(tint,g.p.stone[2],.43)
  const wall=.21*r
  for(const side of [-1,1]){
    const u=x+side*r
    g.plane(z,tint,[[u-wall,y],[u+wall,y],[u+wall*.71,top],[u-wall*.71,top]])
    g.patch('stone',u-wall*.49,y+h*.5,z+.01,wall*.34,h*.5,shadow)
    g.patch('stone',u,top-r*.69,z+.02,wall*1.28,.095*r,brick)
    if(broken && side>0)continue
    for(let i=0;i<7;i++){
      const a=i*Math.PI/14, b=(i+1)*Math.PI/14
      const rim=(angle:number):XY=>[x+side*r*.86*Math.cos(angle),top-r*.98+r*.69*Math.sin(angle)]
      g.plane(z+.03,i===2?brick:tint,[rim(a),rim(b),[rim(b)[0],top],[rim(a)[0],top]])
    }
    g.bow(z+.046,[x+side*r*.88,top-r*1.04],[x+side*r*.87,top-.24*r],
      [x,top-.26*r],.062*r,.075*r,brick,'stone',7)
    g.patch('stone',x+side*r*.48,top,z+.04,.63*r,.066*r,brick)
    g.patch('moss',x+side*r*.56,top+.056*r,z+.06,.54*r,.11*r,g.p.foliage[0])
  }
}

export function cascade(g:Scenery,x:number,y:number,z:number,width:number,bottom:number,ice=false) {
  const tint=ice?0xb2e4f6:blend(0x88e2ec,g.p.mist,.38)
  const w=width*.5
  g.plane(z,tint,[[x-w*1.35,bottom],[x+w,bottom],[x+w*.87,y-.05],[x-w*.61,y]],ice?'ice':'fall')
  g.patch('stone',x,y,z+.025,.77*w,.052,tint)
  for(let j=0;j<4;j++)g.patch('cloud',x+w*(j-1.5)*.65,bottom+j*.028,z+.1+j*.03,
    w*.94,w*.52,blend(tint,g.p.mist,.41))
}

function sceneryMaterial(uniforms:Light) {
  const ids=Object.fromEntries(surfaces.map((key,i)=>[key.toUpperCase(),i]))
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,defines:ids,
    vertexShader:`
      attribute vec4 pigment;
      uniform float time, gust, decorations;
      uniform int stage;
      uniform float progress;
      varying vec3 rgb,world;
      varying vec2 q;
      flat varying int kind;
      void main(){
        kind=int(pigment.a*255.+.5);
        rgb=pigment.rgb;
        world=position;
        q=uv;
        if(kind==CROWN || kind==MOSS || kind==REED) {
          float flex=(kind==MOSS?1.-uv.y:uv.y);
          float sway=.063*sin(time*1.16+position.x*.62+position.z);
          world.x+=flex*(sway*decorations+gust*.18);
        }
        if(kind==CLOUD) {
          world.x+=decorations*.85*sin(time*.13+position.z*.3);
          if(stage==9)world.y-=progress*1.43;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader:lightShader+`
      varying vec3 rgb;
      varying vec2 q;
      flat varying int kind;
      void main(){
        vec3 c=rgb;
        vec2 p=world.xy;
        vec4 n=texture2D(field,(p+.19*world.z)*.083);
        float t=time*decorations;
        float shade=n.g+.28*n.a;
        float lit=.38;
        if(kind==CROWN || kind==CLOUD || kind==MOSS){
          vec2 v=q*2.-1.;
          float outline=length(v);
          if(kind==CROWN){
            float wing=abs(v.x);
            float rake=.18*v.x*sign(sun.x);
            outline=max(.94*wing,abs(v.y-rake+.22*wing*wing)+.31*wing);
          }
          if(kind==MOSS)outline=max(abs(v.x)*.86,abs(v.y));
          float edge=kind==CROWN?.64+.2*n.r+.25*n.b+.05*n.a:.65+.31*n.b+.15*n.a+.15*n.r;
          if(outline>edge)discard;
          lit=step(.37,q.y+.25*n.b)*.52+step(.81,q.y+.11*n.a+.22*n.b)*.48;
          if(kind==CLOUD){
            c=mix(c*.81,c*1.06,lit);
          }else{
            c*=.74+.37*lit;
            if(n.b>.58 && n.a>.6 && q.y>.49)c=mix(c,leaf[1],.32);
          }
        }else if(kind==FALL || kind==ICE){
          float channel=texture2D(field,vec2(p.x*.19,.5)).b;
          float ribbon=fract(q.y*3.6+channel*5.+(kind==ICE?0.:t*(.86+.64*channel)));
          c*=.61+.27*step(.42,channel)+.2*step(.8,ribbon);
          if(kind==ICE && n.g>.58)c=mix(c,vec3(.93,.97,1.),.54);
        }else if(kind==RIVER){
          vec4 wave=texture2D(field,vec2(p.x*.051-t*.032,p.y*.84+t*.061));
          if(wave.b>.68)c*=1.17;
          if(wave.g<.15)c*=.86;
        }else if(kind==BARK || kind==ROOT){
          float seam=texture2D(field,vec2(p.x*.32+n.r*.068,p.y*.042)).g;
          c*=.79+.33*step(.36,seam)+.14*step(.79,seam);
        }else if(kind==GEM){
          lit=.62;
          if(shade>.91)c*=1.11;
        }else{
          if(shade<.26)c*=.85;
          if(shade>.94)c*=1.08;
        }
        if(stage==1 && (kind==FALL || kind==RIVER))c+=progress*vec3(.11,.09,.05);
        if(stage==8 && (kind==MOSS || kind==CROWN))c+=progress*vec3(.018,.089,.03);
        if(kind==GEM && (stage==4 || stage==5 || stage==10)){
          float pulse=decorations*(.5+.5*sin(1.41*t+p.x*1.43));
          c+=vec3(.11,.16,.14)*(.63*progress+.47*pulse);
        }
        if(stage==7 && kind==ROOT){
          float pulse=step(.77,sin(p.x*.93-t*2.1));
          c+=vec3(.31,.23,.16)*progress*(.47+decorations*pulse);
        }
        float dist=smoothstep(13.,41.,-world.z);
        float pool=1.-smoothstep(.4,3.4,p.y+.53*n.r);
        if(stage==7)c=mix(c,vec3(.49,.21,.34),.24);
        c=mix(c,fogTint,.065+dist*.39+.17*pool);
        gl_FragColor=vec4(morning(c,world,lit),1.);
      }`
  })
}
