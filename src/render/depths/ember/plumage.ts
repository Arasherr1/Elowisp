import * as T from 'three'
import { Shape,type Point } from '../../obstacles/carving'

// From the soot under a flight feather to the tiny lights on a shaft.
// Each strip has its own pattern. The long quills carry the same sun-eye
// mark as the little vane the bird gives the two spirits.
const ochre=[
  0x38112b,0x6b1535,0x9c1934,0xcb2332,0xe63d27,0xf96822,
  0xff9229,0xffb837,0xffdb55,0xffef92,0xfffbce
]
export const enum Coat { Flight=1, Scarlet, Copper, Honey, Sun, Plume, Ember, Gift }

function ink(coat:Coat,u:number,t:number){
  const k=Math.abs(u)
  const line=t-.17*k+.068*k*k
  // The main vane changes from crimson to sienna, a dark bar then a
  // gilded tip. Sweep the growth bars across the rachis in pairs.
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
  }else if(coat===Coat.Honey&&line>.68)hue+=1
  const barb=Math.floor((line+u*.018)*74)
  if(k>.09&&barb>0&&barb%6===1)hue+=1
  if(k>.48&&(barb%13===5||barb%13===6))hue-=2
  if(k>.89)hue-=2
  if(k>.96&&u<0)hue+=3
  if(k<.065*(1.58-t))hue+=3
  if(coat===Coat.Plume || coat===Coat.Gift){
    const y=coat===Coat.Gift?.68:.8
    const r=Math.hypot((t-y)*7.7,u*1.42)
    if(r<1.1)hue=r>.91?8:r>.59?3:r>.46?9:r>.24?6:10
  }
  return ochre[Math.max(0,Math.min(ochre.length-1,hue))]
}

// Bake a nearest-sampled feather atlas once at construction. Levels below
// one vane per 16 pixels sample progressively simpler prefiltered patterns.
function paint(w:number){
  const h=w*2
  const bytes=new Uint8Array(w*h*8*4)
  let at=0
  for(let family=1;family<=8;family++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const c=ink(family,(x+.5)*2/w-1,(y+.5)/h)
    bytes[at++]=c>>16
    bytes[at++]=c>>8&255
    bytes[at++]=c&255
    bytes[at++]=255
  }
  return bytes
}

// Two bounded CPU strips for all eight families. No cached GPU objects.
let broad:Uint8Array|undefined,fine:Uint8Array|undefined
function atlas(tier:number){
  const w=tier<2?32:64
  const bytes=w===32?(broad??=paint(w)):(fine??=paint(w))
  const map=new T.DataTexture(bytes,w,16*w)
  map.name='phoenix-barbs'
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
      this.brush.push(k,t,seed,coat)
    }
    for(let i=0;i<n;i++){
      for(const side of [-1,1]){
        draw(i,0);draw(i,side);draw(i+1,0)
        if(i+1<n){draw(i,side);draw(i+1,side);draw(i+1,0)}
      }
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
      float swing=beat+.06*side;
      float distal=smoothstep(1.52,4.,p.x);
      float stroke=power*(.5*sin(swing)+.12)+.048*sin(t*1.62);
      float wrist=power*.39*sin(swing-1.45);
      vec2 arm=p.xy-vec2(1.81,.84);
      p.xy+=smoothstep(1.4,2.24,p.x)*(mat2(cos(wrist),sin(wrist),-sin(wrist),cos(wrist))*arm-arm);
      p.xy=mat2(cos(stroke),sin(stroke),-sin(stroke),cos(stroke))*(p.xy-vec2(.24,.18))+vec2(.24,.18);
      p.y+=distal*(.09+.25*power)*sin(swing-2.6+paint.z*.42)*paint.y;
      p.z-=power*span*.12*cos(swing-.5*distal);
      p=mix(p,resting,fold);
      p.x*=side;
    #elif JOINT == 2
      float along=clamp((-p.z-.6)/3.94,0.,1.);
      float wave=2.35*t-6.6*along+position.x*.53;
      p.x+=along*(.43*sin(wave)-.21*cos(1.4*t-3.*along));
      p.y+=along*.25*cos(wave);
      p.y=mix(p.y,max(-.96,p.y*.34-.09)+.08*along*sin(wave),light.z);
      p.z-=.45*along*light.z;
    #elif JOINT == 3
      float curl=clamp(-p.z-.04,0.,1.);
      p.y+=.12*curl*sin(3.4*t+2.4*p.z+p.x*2.);
      p.x+=.08*curl*sin(2.*t+4.*p.z);
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`

const pigment=`
  varying vec4 tint;
  uniform sampler2D vanes;
  uniform float density;
  uniform vec4 light;
  void main(){
    vec2 uv=vec2(.5+.5*tint.x,tint.y);
    vec2 footprint=fwidth(uv)*density*vec2(1.,2.);
    float level=floor(log2(clamp(max(footprint.x,footprint.y),1.,16.))+.3);
    vec2 margin=exp2(level)*vec2(.5,.25)/density;
    uv=clamp(uv,margin,1.-margin);
    uv.y=(uv.y+tint.a-1.)*.125;
    vec3 c=tint.a<.5 ? pow(max(tint.rgb,vec3(0.)),vec3(.45455)) : textureLod(vanes,uv,level).rgb;
    // Char the whole animal including its crest, but leave a glimmer at
    // the warmest edges. Returning colour moves through the hue ramp.
    float gold=smoothstep(.44,.99,c.r);
    c=mix(c,vec3(c.r*1.12,c.g*1.11+.12,c.b*1.24+.08),light.x*gold);
    c=mix(c,vec3(.104,.04,.105)+vec3(.19,.043,.027)*c.g,light.y);
    gl_FragColor=vec4(c,1.);
  }`

export function enamel(tier:number){
  const motion=new T.Vector4(),light=new T.Vector4(),vanes=atlas(tier)
  const uniforms={motion:{value:motion},light:{value:light},vanes:{value:vanes},density:{value:vanes.image.width}}
  const materials=new Map<Joint,T.ShaderMaterial>()
  function material(joint:Joint){
    let m=materials.get(joint)
    if(!m){
      m=new T.ShaderMaterial({
        uniforms,defines:{JOINT:joint},side:T.DoubleSide,
        vertexShader:joints,fragmentShader:pigment
      })
      materials.set(joint,m)
    }
    return m
  }
  return {motion,light,material}
}
