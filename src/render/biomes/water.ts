import * as T from 'three'
import { random } from '../art'
import { breeze } from '../foliage'
import type { Land } from '../../levels/types'
import type { Grove, Point } from './mesh'
import { palettes } from './palette'

// One low-resolution world-space field, painted only during scene construction.
// R distance to the bank, G reflected silhouette, B bed stones, A local shelter.
// A displaced second lookup breaks up the reflection without another camera.
const density=12,margin=16
export class Riverbed {
  readonly width:number
  readonly height=32*density
  readonly field:Uint8Array
  constructor(end:number,lands:Land[]){
    this.width=Math.ceil((end+2*margin)*density)
    this.field=new Uint8Array(this.width*this.height*4)
    const rand=random(981)
    for(const {x,z,w,d,stone} of lands){
      const reach=stone?1.12:2.06
      this.patch(x,z,w/2+reach,d/2+reach,(i,u,v)=>{
        const a=Math.abs(u)-w/2,b=Math.abs(v)-d/2
        const gap=stone?Math.hypot(u,v)-w/2:Math.hypot(Math.max(0,a),Math.max(0,b))
        this.set(i,255*(1-gap/reach))
        if(gap<.26)this.set(i+3,255*(1-gap/.26))
        if(v>0 && gap<.66+Math.cos(u*3)*.08)this.set(i+1,76)
      })
      for(let j=0;j<w*2+3;j++){
        const u=x+(rand()-.5)*(w+.75),v=z+d*.5+.23+rand()*1.16
        const r=.085+rand()**2*.32
        this.patch(u,v,r,r*.76,(i,a,b)=>{
          if(a*a+1.73*b*b<r*r)this.set(i+2,b<-.24*r?236:a+b>.05?64:149)
        })
      }
    }
  }

  private set(i:number,value:number){
    this.field[i]=Math.min(255,Math.max(value,this.field[i]))
  }
  private patch(x:number,z:number,w:number,d:number,paint:(i:number,u:number,v:number)=>void){
    const left=Math.max(0,Math.floor((x+margin-w)*density)),top=Math.max(0,Math.floor((z+margin-d)*density))
    const right=Math.min(this.width,(x+margin+w)*density),bottom=Math.min(this.height,(z+margin+d)*density)
    for(let j=top;j<bottom;j++)for(let k=left;k<right;k++)
      paint(4*(j*this.width+k),(k+.5)/density-margin-x,(j+.5)/density-margin-z)
  }
  reflect(x:number,z:number,w:number,d:number,tone:number){
    this.patch(x,z,w,d,(i,u,v)=>{
      if((u/w)**2+(v/d)**2<1)this.set(i+1,tone)
    })
  }
  // Project each segment into the existing field towards the camera.
  // A disk splat every half texel keeps narrow, leaning trunks connected.
  reflectWood(path:Point[],width:number,tip:number){
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j]
      const dz=(b[1]-a[1])*.87+b[2]-a[2]
      const steps=Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(dz))*density*2)
      for(let i=0;i<=steps;i++){
        const t=i/(steps||1)
        const r=width+(tip-width)*(j-1+t)/(path.length-1)
        const x=a[0]+(b[0]-a[0])*t,z=a[2]+(a[1]+.58)*.87+dz*t
        this.reflect(x,z,r+.06,r+.06,116)
      }
    }
  }
  obstruction(x:number,z:number,r:number,plant=false){
    this.patch(x+r*.42,z,r*1.94,r*1.24,(i,u,v)=>{
      const q=u/r
      const dist=Math.hypot((q+.42)/(q>.3?1.88:1.1),v/r)
      this.set(i+3,255*(1.32-dist))
      if(v>0 && dist<1.04)this.set(i+1,plant?158:82)
    })
  }
  texture(){
    const texture=new T.DataTexture(this.field,this.width,this.height)
    texture.magFilter=texture.minFilter=T.NearestFilter
    texture.needsUpdate=true
    return texture
  }
}

// Two interfering ripples travel downstream with a slower, winding swell.
// The field is continuous in time. Quantisation happens only at the light bands.
export const current=`
  vec3 waves(vec2 p,float t,float shelter){
    float bend=sin(p.x*1.43-p.y*.68-t*.48);
    float swell=sin(p.y*2.05+1.17*bend+sin(p.x*.69-t*.39));
    float crest=sin(p.y*9.7+2.1*bend+1.62*swell+p.x*2.66-t*1.81+shelter*2.2);
    float shortWave=sin(p.y*21.9-1.32*crest+p.x*4.8-t*2.63+2.5*bend);
    return vec3(swell,crest,shortWave);
  }`

// A seamless height tile adds cross-current eddies without dozens of
// trigonometric evaluations in the water shader. Never updated during play.
let ripples:Uint8Array|undefined
function waveTile(){
  const size=128
  if(!ripples){
    const rng=random(271)
    const field=new Float32Array(size*size)
    for(const cells of [4,8,16,32]){
      const knots=Array.from({length:cells*cells},()=>rng()-.5)
      const at=(u:number,v:number)=>knots[(u%cells)+cells*(v%cells)]
      for(let j=0;j<size;j++)for(let i=0;i<size;i++){
        const x=i*cells/size,y=j*cells/size,a=Math.floor(x),b=Math.floor(y)
        const l=at(a,b)*(1-x+a)+at(a+1,b)*(x-a)
        const r=at(a,b+1)*(1-x+a)+at(a+1,b+1)*(x-a)
        field[j*size+i]+=(l*(1-y+b)+r*(y-b))*Math.sqrt(4/cells)
      }
    }
    ripples=Uint8Array.from(field,v=>Math.min(255,Math.max(0,128+v*224)))
  }
  const tile=new T.DataTexture(ripples,size,size,T.RedFormat)
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.needsUpdate=true
  return tile
}

export function water(g:Grove,bed:Riverbed,scene:T.Group,star:T.Vector3,dawn?:{value:number},depths=false){
  const rgb=(hex:number)=>new T.Color(hex).convertLinearToSRGB()
  const colors=g.p.water.map(rgb)
  const geometry=new T.PlaneGeometry(g.end+64,45).rotateX(-Math.PI/2).translate(g.end/2,-.58,-3)
  const material=new T.ShaderMaterial({
    defines:{DEPTHS:Number(depths),SEA:Number(g.p===palettes[14]),ICE:Number(g.id===6),MARSH:Number(g.p===palettes[7]),CAVE:Number(g.id===5)},
    uniforms:{...breeze,sunSide:{value:g.sun},eddies:{value:waveTile()},bed:{value:bed.texture()},star:{value:star},dawn:dawn??{value:0},
      scale:{value:new T.Vector2(density/bed.width,density/bed.height)},
      water:{value:colors},sky:{value:rgb(g.p.sky[2])},leaf:{value:rgb(g.p.trees[1])},
      mineral:{value:rgb(g.p.trees[3])}},
    vertexShader:`
      varying vec2 p;
      void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:current+`
      uniform float time,dawn,sunSide;
      uniform sampler2D bed,eddies;
      uniform vec2 scale;
      uniform vec3 water[5],sky,leaf,mineral,star;
      varying vec2 p;
      void main(){
        vec2 uvBed=(p+${margin}.0)*scale;
        vec4 shore=texture2D(bed,uvBed);
        float t=time;
        #if MARSH == 1
          t*=.31;
        #elif SEA == 1
          t*=.26;
        #elif CAVE == 1
          t*=.54;
        #elif ICE == 1
          t=0.;
        #endif
        vec2 flow=p-vec2(.39*t,.055*t);
        float curl=texture2D(eddies,flow*vec2(.11,.21)).r-.5;
        float cap=texture2D(eddies,flow*vec2(.27,.86)+vec2(.024*t,.03*curl)).r-.5;
        vec3 w=waves(p+vec2(curl*.6,curl*.38+.091*cap),t,shore.a);
        #if SEA == 1
          // Let the water settle as the echo dissolves. Damping the waves
          // keeps the same phase on either side of the skippable sequence.
          w*=1.-.63*dawn;
          cap*=1.-.58*dawn;
        #endif
        vec2 offset=vec2(.17*w.x+.095*w.y+.052*w.z,.12*w.y+.054*w.z);
        vec4 bent=texture2D(bed,uvBed+offset*scale);
        float glitter=w.y*.44+w.z*.39+cap*.74;
        float channel=sin(.48*p.x-.87*p.y-.22*t+w.x*.54);
        float depth=.41+.14*channel+.05*w.x+.51*shore.r+.29*curl-.32*smoothstep(4.,9.,p.y);
        depth+=.17*smoothstep(4.,8.,-p.y);
        float grade=floor(clamp(depth+.046*glitter+.05*cap,.01,.99)*8.)*.125;
        vec3 c=grade<.33?mix(water[0],water[1],grade*3.):mix(water[1],water[2],min(1.,(grade-.33)*4.));
        c=mix(c,water[3],smoothstep(.47,1.,grade));
        if(bent.b>.05)c=mix(c,bent.b>.76?water[3]:water[0],bent.b<.43?.47:.29);
        float reflection=bent.g;
        vec3 reflected=reflection>.77?mix(leaf,mineral,.41):reflection>.5?mix(water[0],leaf,.46):water[0];
        float shade=reflection>.03?(.62-.14*w.y+.065*w.z):0.;
        c=mix(c,reflected,shade);
        float light=w.x*.43+glitter*.44+.16*channel;
        if(light>.39)c=mix(c,sky,.115);
        if(light<-.44)c=mix(c,water[0],.21);
        c=mix(c,water[0],shore.a*.57);
        #if DEPTHS == 1
          // Still pools between crossings. Let the impact patch and a few
          // bent reflections break the surface, not a second field of cues.
          float eddy=cap+.24*w.y;
          c=mix(c,water[0],.21+.23*step(.36,eddy));
          if(reflection>.77)c=mix(c,water[4],eddy>.32?.32:.09);
          glitter*=.78;
        #endif
        // Reflected celestial light and overlapping facets, broken at eddies.
        float glade=smoothstep(-.5,.77,channel+.29*w.x-.014*p.y*sunSide);
        float glint=glitter+.34*glade-.37*shore.a-.23*reflection;
        if(glint>.82 && w.x>.06)c=mix(c,water[3],.38);
        if(glint>1.04 && w.x>.32)c=mix(c,water[4],.46);
        if(glint>1.25 && channel>.36)c=water[4];
        float foam=shore.r+.051*w.y+.025*w.z;
        if((foam>.87 && foam<.94 && glitter>.18) ||
          (shore.a>.24 && shore.a<.46 && w.z>.71))c=mix(c,water[4],.61);
        float wash=sin(shore.r*47.+w.x*1.2-t*1.46);
        if(shore.r>.48 && shore.r<.85 && wash>.8 && cap>.02)c=mix(c,water[4],.36);
        float ribbon=sin(p.x*1.73+offset.y*5.+cap);
        if(glint>.54 && ribbon>.82 && w.y>.1)c=mix(c,water[4],.23);
        vec2 lamp=p-star.xy+offset;
        lamp.y-=1.;
        if(abs(lamp.x)<.26 && abs(lamp.y)<1.2 && glitter>.47)
          c=mix(c,vec3(1.,.83,.48),star.z*.74);
        #if ICE == 1
          float frost=sin(p.x*1.7+sin(p.y*1.4))+.67*sin(p.y*2.3);
          c=mix(c,water[3],abs(frost)<.027?.83:.24);
        #endif
        #if SEA == 1
          // Fragmented echoes of drowned spires. The dawn washes away the
          // low-contrast columns as the last reflection reaches the player.
          float arc=sin((p.x+offset.x)*.71+curl*.16);
          float shadow=step(.48,arc)*smoothstep(.2,6.,-p.y)*(1.-dawn);
          c=mix(c,water[0],shadow*.49);
          if(abs(arc-.48)<.05 && w.y>.17)c=mix(c,sky,.37*shadow);
          float sunRibbon=abs(p.x-cameraPosition.x-.6+.97*w.x+.4*cap);
          float shimmer=clamp(.2+glitter*.4,.07,.52);
          c=mix(c,mix(sky,vec3(1.,.83,.6),dawn),shimmer*(sunRibbon<2.2?.62:.15));
          c=mix(c,vec3(1.,.84,.64),dawn*(sunRibbon<.62?.72:.14));
        #endif
        c=mix(c,c*vec3(1.5,1.42,1.08)+vec3(.13,.18,.21),dawn);
        gl_FragColor=vec4(c,1.);
      }`
  })
  scene.add(new T.Mesh(geometry,material))
}

// A single broken bow wave and the contact shadow below a moving leaf.
export function wake(radius:number){
  const geo=new T.PlaneGeometry(radius*3.7,radius*3.7).rotateX(-Math.PI/2)
  return new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:breeze,
    vertexShader:`varying vec2 q; void main(){
      q=(uv-.5)*3.7;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 q; uniform float time;
      void main(){
        float r=length(q+vec2(.13,0.));
        float wind=sin(q.y*9.-time*2.+q.x*3.);
        if(r<1.)gl_FragColor=vec4(.02,.14,.19,.47);
        else if(abs(r-1.19-.06*wind)<.035 && wind>-.47)gl_FragColor=vec4(.68,1.,.87,.62);
        else discard;
      }`
  }))
}

// All of a crossing's pad shadows and contact rings share one draw.
// Changes to the visual radius never feed back into the surface test.
export function padRipples(scene:T.Scene,pads:{root:T.Group}[]){
  if(!pads.length)return
  const geo=new T.PlaneGeometry(2.7,2.7).rotateX(-Math.PI/2)
  const mat=new T.ShaderMaterial({
    uniforms:breeze,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q; varying float phase; uniform float time;
      void main(){
        q=(uv-.5)*2.7;
        phase=time*2.+instanceMatrix[3].x*2.1;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 q; varying float phase;
      void main(){
        float r=length(q);
        float k=sin(q.x*7.+q.y*5.+phase);
        if(r<.97)gl_FragColor=vec4(.02,.13,.19,.51);
        else if(k>-.32 && abs(r-1.09-.073*k)<.042)gl_FragColor=vec4(.72,1.,.87,.65);
        else discard;
      }`
  })
  const rings=new T.InstancedMesh(geo,mat,pads.length)
  rings.frustumCulled=false
  const transform=new T.Matrix4()
  scene.add(rings)
  return ()=>{
    for(let i=0;i<pads.length;i++){
      const {position:p,scale}=pads[i].root
      const r=scale.x*(.93+Math.min(0,p.y)*1.03)
      rings.setMatrixAt(i,transform.makeScale(r,1,r).setPosition(p.x,-.547,p.z))
    }
    rings.instanceMatrix.needsUpdate=true
  }
}
