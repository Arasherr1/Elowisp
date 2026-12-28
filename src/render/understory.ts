import { catalog } from '../levels/catalog'
import { current } from './biomes/water'
import * as T from 'three'
import { leaf } from './models/leaf'
import { batch, bayer, random } from './art'
import { Grove, type Point, polar, tau } from './biomes/mesh'
import { plant } from './biomes/plants'
import { stone } from './biomes/rocks'
import { wood } from './biomes/trees'
import { breeze } from './foliage'
import type { Detail } from './quality'

// A shaded hollow beneath the walking paths. Dark horizontal ripples and
// reflected foliage run under the banks, all the way out to both glades.
// Allow two extra steps past the last gate and a landscape camera on
// either side. The water used to end in full view of the two outer gates.
const extent=Math.max(...catalog.map(({gate})=>Math.abs(gate.x)))
function pool(restored:boolean){
  const geometry=new T.PlaneGeometry(2*(extent+22),20).rotateX(-Math.PI/2).translate(0,-.78,9)
  return new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{time:breeze.time,flow:{value:restored?1:.38}},
    vertexShader:`varying vec2 p;void main(){
      p=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:bayer+current+`
      varying vec2 p;
      uniform float time,flow;
      void main(){
        vec2 q=floor(p*vec2(16.,22.));
        float dust=fract(sin(dot(q,vec2(41.7,13.8)))*3732.);
        float leaf=sin(p.x*2.+p.y*.57)+sin(p.x*3.21+p.y*1.3);
        float d=abs(p.y-6.6-sin(p.x*.73)*.47-leaf*.14);
        float shade=pattern()*.38+dust*.62;
        vec3 rock=vec3(12.,20.,31.)+vec3(3.,12.,11.)*step(.7,shade+leaf*.27);
        vec3 wave=waves(p,time*flow*.42,0.);
        float gleam=.51*wave.y+.49*wave.z;
        float shadow=sin(p.x*2.12+p.y*.56+.31*wave.x+.17*wave.y);
        vec3 water=vec3(12.,34.,48.)+vec3(4.,15.,14.)*step(.55,shade*.48+leaf*.27+gleam*.17);
        if(shadow<-.24) water*=.74;
        if(gleam>.6 && wave.x>.1)water+=vec3(12.,35.,33.)*flow;
        if(gleam>.89 && shade>.41)water+=vec3(45.,77.,65.)*flow;
        vec3 c=mix(water,rock,smoothstep(.6,1.8,d+shade*.55));
        gl_FragColor=vec4(mix(c,vec3(9.,14.,26.),smoothstep(8.,14.,p.y))/255.,1.);
      }`
  }))
}

function cap(g:Grove,x:number,y:number,z:number,s:number){
  const tip:Point=[x+s*.12,y+s,z]
  wood(g,[x,y,z],tip,s*.12,s*.075,[0x473248,0x996976,0xb38686])
  const row=(i:number,h:number,r:number)=>polar(tip[0],tip[1]+s*h,z,tau*i/8,r*s)
  for(let i=0;i<8;i++){
    const a=row(i,-.06,.47), b=row(i+1,-.06,.47)
    const c=row(i,.21,.29), d=row(i+1,.21,.29)
    g.face(i<4?0x934a68:0x5a3851,a,b,d,c)
    g.face(i>3?0xd17984:0xb15c75,c,d,row(i,.28,0))
    if(i===1||i===3)g.face(0xf4af9b,c,row(i+.49,.21,.3),row(i+.29,.12,.38))
  }
}

export function understory(unlocked:number,detail:Detail){
  const group=new T.Group()
  group.add(pool(unlocked>5))
  const g=new Grove(4,detail,extent)
  const {rand}=g
  const moss=[0x0b1624,0x111f2b,0x173133,0x21433e]
  const shale=[0x0a1020,0x121728,0x202b3a,0x30384a]
  // Append the outer banks after the original seeded run so all plants
  // in the first two chapters retain their positions.
  const indices=Array.from({length:31},(_,i)=>i-15)
  for(let i=16;i<=Math.ceil((extent+6)/1.47);i++)indices.push(-i,i)
  for(const i of indices){
    const x=i*1.47+rand()*.51, bend=Math.sin(x*.73)*.47
    const bank=5.15+bend-rand()*.66
    stone(g,x,-.86,bank,1+rand()*.68,.6,'boulder',moss)
    for(let k=0;k<=detail;k++){
      plant(g,x+rand()-.5,-.26,bank+rand()*.45,.34+rand()*.31,k?'fan':'fern')
    }
    if(rand()<.64){
      const z=6.6+bend
      plant(g,x,-.75,z,.26+rand()*.24,unlocked>4 && rand()>.4?'lotus':'lily')
      plant(g,x+.45,-.75,z+.22,.19,'lily')
    }
    const z=8.13+bend+rand()*.9, h=rand()*.48
    stone(g,x,-.89,z,1.24+rand()*.57,.91+h,'boulder',i%3?moss:shale)
    stone(g,x-.53,-.86,z-1.16,.36+rand()*.59,.4,'shingle',shale)
    const base:Point=[x-1.3,-.18,z+.8]
    const knot:Point=[x-.18,h+.16,z+.11]
    const bark=[0x0b1120,0x1d1929,0x342433]
    wood(g,base,knot,.31,.22,bark)
    wood(g,knot,[x+.84,-.53,z-.8],.22,.065,bark)
    if(rand()<.47){
      cap(g,x,h,z,.42+rand()*.37)
      cap(g,x+.31,h-.03,z+.17,.31)
    }
    for(let k=0;k<detail+2;k++){
      plant(g,x+rand()-.78,h-.09,z+rand()*.91,.32+rand()*.53,k%3===0?'sedge':k%2?'fan':'bracken')
    }
    stone(g,x,-.84,11.1+bend,2.15,1.31,'stack',shale)
  }
  // Broken moss patches and lichen on the shaded faces. Tint the nearest
  // detail towards night so that pale highlights remain on navigable ground.
  const banks=new T.Group()
  g.finish(banks)
  const material=(banks.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>).material
  material.fragmentShader=material.fragmentShader.replace('gl_FragColor=vec4(c,1.);', `
    vec2 uv=world.xz+world.y*vec2(.35,1.);
    float lichen=fract(sin(dot(floor(uv*4.),vec2(51.,27.)))*3664.);
    float shade=.42*lichen+.38*grain+.2*pattern();
    if(shade>.67 && world.y>-.53 && c.r<.24) c*=vec3(1.07,1.33,1.14);
    if(shade<.29)c*=.74;
    float silhouette=smoothstep(7.,12.,world.z);
    gl_FragColor=vec4(mix(c,vec3(.025,.04,.085),.64*silhouette),1.);
  `)
  group.add(banks)
  // Frame the lower edge with the same pleated leaves as the old canopy.
  const leafRng=random(154)
  for(const sector of [-2,-1,0,1,-3,2,-4,3]){
    const leaves=[]
    for(let j=0;j<4;j++){
      const x=11*sector+j*2.75+leafRng()*1.82
      const blade=leaf(.6+leafRng()*.22,45+Math.round(x),true)
      blade.scale.setScalar(.75+leafRng()*.69)
      blade.rotation.set(-.39+leafRng()*.35,0,leafRng()-.5)
      blade.position.set(x,.52+leafRng()*.28,10.13+leafRng()*.97)
      leaves.push(blade)
    }
    group.add(batch(leaves))
  }
  return group
}
