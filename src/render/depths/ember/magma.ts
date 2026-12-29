import * as T from 'three'
import type { Depths } from '../../../game/depths'
import { random } from '../../art'
import type { Live } from '../../live'
import { cataracts, type Impact } from './cataracts'
import type { EmberLight } from './director'
import { gilding, impact, splash } from './impact'


const byte=(f:number)=>Math.min(255,Math.max(0,Math.round(f*255)))

// One periodic height tile for skin, glass, crust boundaries and pores.
// Only the scalar fields interpolate. Colours are selected after sampling.
// Other than the tiny feature grids the only retained array is the RGBA tile.
function clinker(size:number){
  const rng=random(16734),bytes=new Uint8Array(size*size*4)
  const grid=(n:number)=>{
    const r=Float32Array.from({length:n*n},rng)
    return (x:number,y:number)=>r[(x&(n-1))+n*(y&(n-1))]
  }
  const dx=grid(8),dy=grid(8),grit=grid(64)
  function value(x:number,y:number){
    const a=Math.floor(x),b=Math.floor(y)
    const u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v)
    return (grit(a,b)*(1-s)+grit(a+1,b)*s)*(1-t)+(grit(a,b+1)*(1-s)+grit(a+1,b+1)*s)*t
  }
  for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++){
    // Eight clinker islands across the tile. Keep the cell age separate
    // from a smooth distance to the seam for erosion and lip shading.
    const x=i*8/size,y=j*8/size
    const a=Math.floor(x),b=Math.floor(y)
    let first=10,second=10,age=0
    for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++){
      const p=dx(u,v),q=dy(u,v)
      const dist=(u+.15+.7*p-x)**2+(v+.15+.7*q-y)**2
      if(dist<first){second=first;first=dist;age=(p+q)%1}
      else second=Math.min(second,dist)
    }
    const grain=value(8*x,8*y),fine=value(16*x,16*y)
    bytes[k++]=byte((Math.sqrt(second)-Math.sqrt(first))*1.37)
    bytes[k++]=byte(.71*grain+.29*fine)
    bytes[k++]=byte(age)
    bytes[k++]=byte(fine*.5+value(32*x,32*y)*.5)
  }
  return bytes
}

// Two immutable CPU tiles at most (320 KiB). Texture objects remain local
// to the visit so replacing a scene or quality always releases GPU storage.
let coarse:Uint8Array|undefined, fine:Uint8Array|undefined
function stoneTile(low:boolean){
  const size=low?128:256
  const pixels=low?(coarse??=clinker(128)):(fine??=clinker(256))
  const tile=new T.DataTexture(pixels,size,size)
  tile.name='Clinker relief'
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.magFilter=T.LinearFilter
  tile.minFilter=T.LinearMipMapNearestFilter
  tile.generateMipmaps=true
  tile.needsUpdate=true
  return tile
}

// Rasterise the mouths and actual bank edges in world coordinates once.
// Red holds sub-surface heat, green the contact shadow, and blue/alpha
// the spill pressure and stream direction. No search per visible pixel.
function currents(stage:Depths,falls:Impact[]){
  const w=320,h=160,bytes=new Uint8Array(w*h*4)
  const stamp=(x0:number,x1:number,y0:number,y1:number,paint:(x:number,z:number,k:number)=>void)=>{
    const right=Math.min(w,(x1+12)*4),bottom=Math.min(h,(y1+20)*4)
    for(let j=Math.max(0,Math.floor((y0+20)*4));j<bottom;j++){
      for(let i=Math.max(0,Math.floor((x0+12)*4));i<right;i++){
        paint((i+.5)*.25-12,(j+.5)*.25-20,4*(i+w*j))
      }
    }
  }
  const river=(x:number)=>5.93+1.23*Math.sin(.43*x)+1.84*Math.cos(.22*x)
  for(let i=0;i<w;i++){
    const x=(i+.5)*.25-12,z=river(x),width=1.08+.39*Math.sin(.92*x)
    for(let j=0;j<h;j++){
      const k=4*(i+w*j)
      bytes[k]=byte(.76-.61*Math.abs((j+.5)*.25-20-z)/width)
      bytes[k+3]=128
    }
  }
  for(const [index,{x,z,width}] of falls.entries()){
    const sign=index%2?1:-1,end=river(x)+1.3
    const half=Math.min(1.34,width*.78+.14)
    stamp(x-6,x+6,z-3,end,(u,v,k)=>{
      const drop=v-z
      const bend=sign*(1.55*Math.sin(.37*drop)+.39*Math.sin(.83*drop))
      const dist=Math.abs(u-x-bend)
      const heat=byte((.86-.025*Math.max(drop,0))*(1-.64*dist/half)*T.MathUtils.smoothstep(drop,-1,0))
      if(heat>bytes[k]){
        bytes[k]=heat
        bytes[k+3]=byte(.5+sign*(.285*Math.cos(.37*drop)+.16*Math.cos(.83*drop)))
      }
      const wake=byte(1-Math.hypot(x-u,drop)/(2+half))
      bytes[k+2]=Math.max(bytes[k+2],wake)
    })
  }
  for(const {x,z,w,d} of stage.run.level.lands){
    stamp(x-w/2-1.2,x+w/2+1.2,z-d/2-1.2,z+d/2+1.2,(u,v,k)=>{
      const edge=Math.max(Math.abs(x-u)-w/2,Math.abs(z-v)-d/2)
      bytes[k+1]=Math.max(bytes[k+1],byte(1-T.MathUtils.smoothstep(edge,-.15,1.2)))
    })
  }
  const field=new T.DataTexture(bytes,w,h)
  field.name='Volcanic river outlets'
  field.magFilter=field.minFilter=T.LinearFilter
  field.needsUpdate=true
  return field
}

const skin=`
  uniform sampler2D relief,field;
  uniform float clock,dawn,pulse;
  uniform vec3 bird,star;
  varying vec2 p;

  vec3 metal(float h, float dust){
    vec3 cold=dust<.32?vec3(.081,.058,.115):dust<.61?vec3(.129,.074,.132):vec3(.196,.094,.151);
    return h<.09?cold:h<.25?vec3(.268,.093,.136):h<.365?vec3(.43,.101,.139):
      h<.475?vec3(.68,.119,.097):h<.59?vec3(.891,.204,.076):
      h<.725?vec3(.99,.357,.089):h<.865?vec3(1.,.563,.148):vec3(1.,.795,.298);
  }

  ${gilding}
  void main(){
    vec2 grid=(floor(p*DENSITY)+.5)/DENSITY;
    vec4 map=texture2D(field,(grid+vec2(12.,20.))/vec2(80.,40.));
    float river=map.r,pressure=map.b;
    vec2 dir=vec2(map.a-.5,.5);
    vec2 sheet=grid*vec2(.054,.095)-vec2(.004,.006)*clock;
    vec4 longWave=texture2D(relief,sheet*.58-vec2(.001*clock,0.));
    vec4 grit=texture2D(relief,sheet*1.69-.023*clock*dir);
    vec2 bend=(longWave.ga-.5)*vec2(.069,.029)+(grit.ag-.5)*.009;
    vec4 slab=texture2D(relief,sheet+bend);
    float secondary=0.;
    #if TIER > 0
      vec4 scoria=texture2D(relief,vec2(sheet.y,-sheet.x)*2.64+1.9*bend);
      secondary=max(0.,1.-scoria.r*7.)*max(0.,grit.g-.38);
    #endif
    float rim=slab.r+.087*(slab.b-.5)+.103*(grit.a-.5);
    float warm=river*.55+(longWave.g-.47)*.71-.41*map.g;
    // Waterfall pressure drives a broken wave and incandescent runoff.
    float throat=pressure*(.52+.19*sin(pressure*26.+clock*3.4+2.*grit.g));
    float heat=.086+warm+throat+.18*(grit.g-.5)+.069*(slab.a-.5);
    float joint=max(0.,1.-rim*2.48);
    heat+=.58*joint*joint*joint+.56*secondary;
    #if TIER > 1
      float filament=texture2D(relief,sheet*vec2(3.62,.62)+bend-.041*clock*dir).g;
      heat+=.4*(filament-.49)*max(0.,warm+pressure);
      // Threads of drawn glass follow the narrow, fast parts of the run.
      if(filament>.64 && abs(grit.g-.51)<.049)heat+=.35*river;
      #if TIER > 2
        heat+=.095*(texture2D(relief,sheet*5.64+bend).a-.5);
      #endif
    #endif
    float light=max(0.,1.-.39*distance(star.xz,p));
    float wing=max(0.,1.-.16*distance(bird.xz,p));
    vec3 tone=metal(heat+.08*pulse,grit.g*.48+slab.b*.52);
    tone+=vec3(.22,.078,.036)*floor(5.*(light+.42*wing)+.5)*.2;
    tone*=1.-.61*map.g-.21*smoothstep(4.,11.,p.y);
    tone=mix(tone,vec3(.24,.102,.156),.74*smoothstep(12.,28.,-p.y));
    tone+=vec3(.089,.057,.026)*dawn;
    if(contact> -1.48)tone=touch(tone,p);
    gl_FragColor=vec4(tone,1.);
  }`

export function magma(v:Live,d:Depths,tier:number,power:EmberLight){
  const stone=stoneTile(tier===0)
  const falls=cataracts(v,tier,power,stone)
  const surface=new T.Mesh(new T.PlaneGeometry(180,82).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{clock:v.clock,star:v.star,bird:power.bird,pulse:power.pulse,dawn:power.dawn,
      landing:{value:impact},quill:power.quill,quiet:power.quiet,contact:power.contact,portal:power.portal,
      relief:{value:stone},field:{value:currents(d,falls)}},
    defines:{TIER:tier,CLOSE_DENSITY:[52,76,120,176][tier].toFixed(1),DENSITY:[12,17,25,38][tier].toFixed(1)},
    vertexShader:`
      varying vec2 p;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        p=world.xz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:skin
  }))
  surface.renderOrder=40
  surface.name='Clinker sea'
  surface.position.set(25,impact.y,0)
  v.root.add(surface)
  return splash(v,tier,power)
}
