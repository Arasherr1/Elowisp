import * as T from 'three'
import { sunGate } from './portal'
import { Shape,type Point } from '../../obstacles/carving'

// From the soot under a flight feather to the tiny lights on a shaft.
// Each strip has its own pattern. The long quills carry the same sun-eye
// mark as the little vane the bird gives the two spirits.
const ochre=[
  0x38112b,0x6b1535,0x9c1934,0xcb2332,0xe63d27,0xf96822,
  0xff9229,0xffb837,0xffdb55,0xffef92,0xfffbce
]
export const enum Coat { Flight=1, Scarlet, Copper, Honey, Sun, Plume, Ember, Gift }

// Quill and eye share the split diamond of the altar. A wider border of
// wine beneath the gold keeps the falling plume legible over the magma.
function sunEye(u:number,t:number){
  const v=(t-.687)*5.82,k=Math.abs(u)*1.36
  const edge=Math.hypot(k,v)+.16*Math.abs(v)
  if(edge>1.17)return 0
  if(edge>1.1)return 0x771335
  if(edge>.98)return u<0?0xfff5ab:0xffc23f
  if(edge>.91)return 0xb93a21
  if(edge>.76)return u<0?0xffb82f:0xe56520
  if(edge>.68)return 0xffe767
  if(k+Math.abs(v)*.68<.27)return 0xfffddd
  if(k+Math.abs(v)*.74<.35)return 0xffad33
  return v>0?0x460e30:0x941932
}

function ink(coat:Coat,u:number,t:number){
  const k=Math.abs(u)
  const line=t-.17*k+.068*k*k
  // Distinct growth bars for the broad primary vanes and the smaller
  // mantle feathers. A pair of hairlines flanks the pale central ridge.
  let hue=[0,2,3,4,5,7,3,5,6][coat]
  if(u>0)hue--
  if(line<.05)hue-=2
  else if(line<.28)hue--
  else if(line>.56)hue++
  if(coat<=Coat.Copper){
    if(line>.62&&line<.72)hue-=2
    if(line>.73)hue+=2
    if(line>.78&&line<.81)hue++
    if(line>.84)hue+=2
    if(k>.62&&line>.61&&line<.63)hue+=2
  }else if(coat===Coat.Honey&&line>.68)hue+=1
  if(coat===Coat.Gift){
    const mark=sunEye(u,t)
    if(mark)return mark
    if(line>.35&&line<.49)hue-=2
    if(line>.445&&line<.463)hue+=4
    if(line>.746)hue++
    const strands=(line+.05*u)*61
    if(k>.1&&k<.76&&line>.12){
      if(strands%3<.37)hue-=2
      if(strands%4>.5&&strands%4<1.03)hue++
    }
    if(k>.68)hue-=3
    if(k>.79&&k<.88)hue+=4
    if(k>.93)hue-=2
    if(k>.52&&line>.12&&line<.32&&Math.floor(43*line)%3===0)hue+=3
  }else if(coat===Coat.Plume){
    const mark=sunEye(u,t+.113)
    if(mark)return mark
  }
  const barb=Math.floor((line+u*.018)*74)
  if(k>.09&&barb>0&&barb%6===1)hue++
  if(k>.48&&(barb%13===5||barb%13===6))hue-=2
  if(k>.89)hue-=2
  if(k>.96&&u<0)hue+=3
  const shaft=.064*(1.58-t)
  if(k<shaft)hue+=3
  else if(k<1.8*shaft)hue-=2
  return ochre[Math.max(0,Math.min(ochre.length-1,hue))]
}

// One seven-row sheet for the bird. The hero feather uses a single
// taller row, so its close-up pixels do not replicate all seven patterns.
function paint(w:number,h:number,gift:boolean){
  const bytes=new Uint8Array(w*h*(gift?1:7)*4)
  let at=0
  for(let family=gift?Coat.Gift:Coat.Flight;family<=(gift?Coat.Gift:Coat.Ember);family++){
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const c=ink(family,(x+.5)*2/w-1,(y+.5)/h)
      bytes[at++]=c>>16
      bytes[at++]=c>>8&255
      bytes[at++]=c&255
      bytes[at++]=255
    }
  }
  return bytes
}

// At most two CPU sheets per preset. All GPU resources are scene-owned.
const sheets=new Map<number,Uint8Array>()
function atlas(tier:number,gift:boolean){
  const w=(gift?[48,64,96,128]:[32,48,64,96])[tier]
  const h=w*(gift?3:2),key=gift?-w:w
  let bytes=sheets.get(key)
  if(!bytes){
    bytes=paint(w,h,gift)
    sheets.set(key,bytes)
  }
  const map=new T.DataTexture(bytes,w,h*(gift?1:7))
  map.name=gift?'phoenix-sun-eye':'phoenix-barbs'
  map.minFilter=T.NearestMipmapNearestFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export const enum Joint { Fixed, Wing, Train, Crown }

// A brush strokes a dished vane around a quadratic spine. An explicit
// across-vector lets the same stroke follow a curved breast or a long tail.
// The four channels of the paint attribute hold either sRGB (solid) or a
// surface coordinate, atlas row and an individual feather's phase.
export class Plumage extends Shape {
  private brush:number[]=[]
  private colored=0
  constructor(readonly tier:number){super()}
  private flat(){
    for(let i=this.colored;i<this.colors.length;i+=3){
      this.brush.push(this.colors[i],this.colors[i+1],this.colors[i+2],0)
    }
    this.colored=this.colors.length
  }
  stroke(a:Point,b:Point,c:Point,width:Point,coat:Coat,seed=0,n=4,lift=.046){
    this.flat()
    const tip=coat===Coat.Plume || coat===Coat.Gift
    const draw=(i:number,k:number)=>{
      const t=i/n,r=1-t
      const foot=.18*r+.82*Math.sin(t*Math.PI)
      const breadth=i===n?0:Math.sqrt(foot)*(tip?.36+1.04*t*t:.79+.39*t)
      // A small split between barbs on one edge of a long feather.
      const split=n>=7 && i===n-3 && k*(seed>.5?1:-1)>0?.74:1
      const m=k*breadth*split*(1+k*(.08+.12*seed))
      this.vertices.push(
        a[0]*r*r+2*b[0]*r*t+c[0]*t*t+width[0]*m,
        a[1]*r*r+2*b[1]*r*t+c[1]*t*t+width[1]*m,
        a[2]*r*r+2*b[2]*r*t+c[2]*t*t+width[2]*m+lift*(1-Math.abs(k))*breadth)
      this.brush.push(k,coat===Coat.Gift?t*.48:t,seed,coat)
    }
    for(let i=0;i<n;i++){
      for(const side of [-1,1]){
        draw(i,0);draw(i,side);draw(i+1,0)
        if(i+1<n){draw(i,side);draw(i+1,side);draw(i+1,0)}
      }
    }
  }
  // Sweep a fluted profile around the crooked rachis. The barbs have
  // different lengths and cut-outs on each side, even in silhouette.
  quill(){
    this.flat()
    const n=[32,48,64,80][this.tier]
    const notches=[[-1,.25,.22],[1,.34,.26],[-1,.4,.34],[1,.475,.42],[-1,.555,.16],
      [1,.61,.14],[-1,.73,.1],[1,.824,.24],[-1,.89,.18]]
    const vertex=(i:number,u:number)=>{
      const t=i/n,k=Math.abs(u)
      let cut=0
      for(const [side,at,depth] of notches){
        if(side*u>0)cut=Math.max(cut,depth*Math.max(0,1-Math.abs(t-at)/Math.max(.021,1.35/n)))
      }
      const span=Math.pow(Math.sin(Math.PI*t),.67)
      const width=.19*span*(.41+.93*t+.12*u)
      const w=width*u*(1-k*k*cut)
      const x=t*(.46*t-.32)
      const y=-.49+t*(1.28-.17*t)
      const z=.047*span*(1-.57*k-.43*k*k)+w*(t-.55)*.61
      this.vertices.push(x+w,y+w*(.32-.92*t)*.83,z)
      this.brush.push(u,t,.6,Coat.Gift)
    }
    for(let i=0;i<n;i++)for(const side of [-1,1]){
      for(let j=0;j<3;j++){
        const a=side*j/3,b=side*(j+1)/3
        if(i){vertex(i,a);vertex(i,b);vertex(i+1,a)}
        if(i<n-1){vertex(i,b);vertex(i+1,b);vertex(i+1,a)}
      }
    }
    // A tapered calamus and a small spray of loose down near the root.
    this.spar([.036,-.604,.001],[0,-.49,.002],.009,.014,0x96223e,0xffef9a)
    this.spar([0,-.49,.002],[-.039,-.295,.023],.014,.004,0xb53e27,0xfff5b9)
    for(let i=0;i<5+this.tier;i++){
      const s=i%2?1:-1,dy=.032*i
      const root:Point=[-.012-dy*.16,-.462+dy*.6,.008]
      this.stroke(root,[root[0]+s*.09,root[1]+.017,.01],
        [root[0]+s*(.064+.011*i),root[1]+.083+dy*.26,-.015],
        [s*.011,-.009,0],Coat.Gift,.31+i*.06,7,.003)
    }
  }
  part(ink:ReturnType<typeof enamel>,joint:Joint=Joint.Fixed){
    this.flat()
    const shape=new T.BufferGeometry()
    shape.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    shape.setAttribute('paint',new T.Float32BufferAttribute(this.brush,4))
    const body=new T.Mesh(shape,ink.material(joint))
    // Shader joints can move feathers past the authored bind-pose bounds.
    if(joint!==Joint.Fixed)body.frustumCulled=false
    return body
  }
}

// Shoulders rotate at the keel, followed by the wrist and then the last
// inch of each feather. At rest the primaries fold aft around the flanks.
// The moving tips stay in the same draw as their corresponding bones.
const joints=`
  uniform vec4 motion;
  uniform vec4 light;
  attribute vec4 paint;
  varying vec4 tint;
  varying float sheen;
  varying float threshold;
  #ifdef GIFT
    varying float burn;
  #endif
  void main(){
    vec3 p=position;
    float t=motion.x,beat=motion.y,power=motion.z,fold=motion.w;
    tint=paint;
    #if JOINT == 1
      float side=sign(p.x);
      p.x=abs(p.x);
      vec3 resting=vec3(
        .32+.28*sin((p.x-.21)*.74)+.068*p.z,
        .17+.54*(p.y-.18)-.29*p.x+.093*p.z,
        .51-.65*p.x+.42*p.z);
      float span=p.x-.24;
      float swing=beat+.06*side+.18*side*light.w;
      // The far wing tucks slightly into the bank. The primaries rise
      // late under load, then splay as the wrist releases the stroke.
      float torque=light.w*side;
      float distal=smoothstep(1.52,4.,p.x);
      float stroke=power*(.5*sin(swing)+.12)+.038*sin(t*1.62)+.11*torque;
      float wrist=power*.39*sin(swing-1.45)+.13*torque;
      vec2 arm=p.xy-vec2(1.81,.84);
      p.xy+=smoothstep(1.4,2.24,p.x)*(mat2(cos(wrist),sin(wrist),-sin(wrist),cos(wrist))*arm-arm);
      p.xy=mat2(cos(stroke),sin(stroke),-sin(stroke),cos(stroke))*(p.xy-vec2(.24,.18))+vec2(.24,.18);
      float bend=distal*paint.y*step(.5,paint.a);
      p.y+=bend*(.026+.34*power)*sin(swing-2.6+paint.z*.42);
      p.z-=bend*(.13*torque+.14*power*cos(swing-1.2));
      p.z-=power*span*.12*cos(swing-.5*distal);
      p=mix(p,resting,fold);
      p.x*=side;
    #elif JOINT == 2
      float along=clamp((-p.z-.6)/3.94,0.,1.);
      float wave=2.35*t-6.6*along+position.x*.53;
      p.x+=along*(.43*sin(wave)-.21*cos(1.4*t-3.*along));
      p.y+=along*.25*cos(wave);
      p.x+=along*light.w*(.22+.77*along);
      p.y-=along*light.w*position.x*.18;
      p.y=mix(p.y,max(-.96,p.y*.34-.09)+.08*along*sin(wave),light.z);
      p.z-=.45*along*light.z;
    #elif JOINT == 3
      float curl=clamp(-p.z-.04,0.,1.);
      p.y+=.12*curl*sin(3.4*t+2.4*p.z+p.x*2.);
      p.x+=.08*curl*sin(2.*t+4.*p.z);
    #endif
    #ifdef GIFT
      burn=clamp((p.y+.604)/1.224,0.,1.);
    #endif
    // A narrow, stepped pearl highlight runs over the exposed vanes.
    // Compute the view angle per vertex so it follows a banking wing.
    threshold=(modelMatrix*vec4(p,1.)).z - GATE_Z;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    sheen=dot(normalize(eye.xyz),modelViewMatrix[0].xyz)*.63;
    gl_Position=projectionMatrix*eye;
  }`

const pigment=`
  varying vec4 tint;
  varying float sheen;
  varying float threshold;
  #ifdef GIFT
    varying float burn;
  #endif
  uniform sampler2D vanes;
  uniform vec2 density;
  uniform vec4 light;
  void main(){
    vec2 uv=vec2(.5+.5*tint.x,tint.y);
    vec2 footprint=fwidth(uv)*density;
    float level=floor(log2(clamp(max(footprint.x,footprint.y),1.,16.))+.3);
    vec2 margin=exp2(level)*.5/density;
    uv=clamp(uv,margin,1.-margin);
    #ifndef GIFT
      uv.y=(uv.y+tint.a-1.)/7.;
    #endif
    vec3 c=tint.a<.5 ? pow(max(tint.rgb,vec3(0.)),vec3(.45455)) : textureLod(vanes,uv,level).rgb;
    if(tint.a>.5){
      float band=abs(tint.y-.55-.12*abs(tint.x)-sheen-.28*(tint.z-.5));
      float pearl=band<.055?.22:band<.14?.11:0.;
      c+=vec3(.014,.6,.95)*pearl*c.g;
    }
    float gold=smoothstep(.44,.99,c.r);
    c=mix(c,vec3(c.r*1.12,c.g*1.11+.12,c.b*1.24+.08),light.x*gold);
    #ifdef GIFT
      // Heat eats into the trailing barbules and follows the spine to
      // the eye. The burn front is a function of contact, never of FPS.
      float vane=step(.5,tint.a);
      float fracture=vane*(.038*abs(tint.x)-.025*c.g);
      float heat=light.y*1.48-.06-burn+fracture;
      if(heat>0.){
        if(heat>.34)discard;
        c=heat<.048?vec3(1.,1.,.87):heat<.105?vec3(1.,.73,.16):
          heat<.18?vec3(1.,.24,.06):vec3(.18,.046,.12)+.28*c;
      }
    #else
      // Pick up light just before each barb reaches the depth-writing portal.
      if(threshold<.72){
        float rim=1.-smoothstep(.015,.72,threshold);
        c=mix(c,vec3(1.,.94,.61),floor(rim*7.)/7.);
      }
      c=mix(c,vec3(.104,.04,.105)+vec3(.19,.043,.027)*c.g,light.y);
    #endif
    gl_FragColor=vec4(c,1.);
  }`

export function enamel(tier:number,gift=false){
  const motion=new T.Vector4(),light=new T.Vector4(),vanes=atlas(tier,gift)
  const uniforms={motion:{value:motion},light:{value:light},vanes:{value:vanes},density:{value:new T.Vector2(vanes.image.width,vanes.image.width*(gift?3:2))}}
  const materials=new Map<Joint,T.ShaderMaterial>()
  function material(joint:Joint){
    let m=materials.get(joint)
    if(!m){
      m=new T.ShaderMaterial({
        uniforms,defines:{GATE_Z:sunGate.z.toFixed(1),JOINT:joint,...(gift?{GIFT:1}:{})},side:T.DoubleSide,
        vertexShader:joints,fragmentShader:pigment
      })
      materials.set(joint,m)
    }
    return m
  }
  return {motion,light,material}
}
