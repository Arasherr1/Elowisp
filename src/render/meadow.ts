import * as T from 'three'
import { bayer, random } from './art'
import { breeze, grass } from './foliage'

import type { Land } from '../levels/types'
type Point = [number,number,number]
const tau = 2 * Math.PI

const current = `
  vec2 p = world.xz;
  vec2 axis = vec2(p.x*.7+time*.23, p.y*2.);
  float sun = sin(axis.x+axis.y*.5)*.24+sin(axis.y*.7+sin(axis.x))*.22;
  float band = sin(p.y*12.+time*2.+sin(p.x*3.+time)*1.4);
  float glint = hash(floor(vec2(p.x*2.+time*.8,p.y*12.)));
  float d = sun + .16 * band + .16*glint + (pattern()-.5)*.1;
  vec3 c = d<-.18 ? vec3(48,142,163) : d<.31 ? vec3(62,165,181) : vec3(87,197,193);
  // Broken reflections along the shady shore and in the lee of the lilies.
  float shore = p.y+.26*band+glint*.45;
  if(shore < -5.8+sin(axis.x)*.75) c = d<.2 ? vec3(60,142,146) : vec3(95,170,152);
  if(shore < -7.4) c = band<.5 ? vec3(42,113,124) : vec3(115,177,136);
  if (p.y>5.+sun*3.) c*=vec3(.72,.83,.88);
  if (p.y>9.+band*.45) c*=vec3(.78,.84,.92);
  // Thin strands brighten and recede in place, avoiding hard tile flicker.
  float ribbon = sin(p.y*31.+time*1.8+sin(p.x*2.2+time)*1.5);
  if (ribbon>.68 && sun>.2 && band>.0) c=vec3(101,205,198);
  if (band>.72 && glint>.82) c=vec3(146,225,209);
  if (band>.87 && glint>.92) c=vec3(245,255,227);
`

const sky = `
  vec2 p = world.xy;
  vec3 c = vec3(203,233,252);
  float x=p.x*.16+time*.02;
  float h=sin(x*2.)*.9+sin(x*4.)*.33;
  float cloud=p.y+2.6+1.55*sin(x*.8);
  float billows=sqrt(abs(sin(x*5.1)))*.86+abs(sin(x*11.))*.32;
  float top=9.7+1.7*sin(x*1.5)+h+billows;
  if (cloud>9.+h*.45 && cloud<top)
    c = cloud<9.5+h*.55+billows*.31 ? vec3(224,246,255) : vec3(251,255,251);
  if (cloud>8.4 && cloud<8.6 && sin(x*5.-.8)>.51) c=vec3(238,251,255);
  float ridge=3.+sin(p.x*.21)*2.+sin(p.x*.66)*.46;
  float haze=hash(floor(vec2(p.x*4.,0.)));
  if (p.y<ridge+.15*haze) c=vec3(166,210,223);
  if (p.y<ridge-1.5+.67*sin(p.x*.51)) c=vec3(152,203,215);
  if (p.y<1.3+sin(p.x*.32+4.)*1.5+sin(p.x*.72)*.39+.24*haze) c=vec3(143,199,199);
`

function landscape(geometry: T.BufferGeometry, paint: string) {
  return new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:breeze, side:T.DoubleSide,
    vertexShader:`varying vec3 world;
    void main(){
      world = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
    }`,
    fragmentShader:bayer+`
      uniform float time;
      varying vec3 world;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*6315.3); }
      void main(){
        `+paint+`
        gl_FragColor=vec4(c/255.,1.);
      }`
  }))
}

export function meadow(lands: Land[]): T.Group {
  const scene = new T.Group()
  const rand = random(1056)
  const end = Math.max(50,...lands.map(l=>l.x+l.w/2))
  scene.add(
    landscape(new T.PlaneGeometry(end+96,70).translate(end/2,9,-37),sky),
    landscape(new T.PlaneGeometry(end+64,45).rotateX(-Math.PI/2).translate(end/2,-.58,-3),current)
  )
  const points:number[]=[], pigments:number[]=[]
  function face(color:number, ...p:Point[]) {
    for (let i=1;i<p.length-1;i++) {
      for (const v of [p[0],p[i],p[i+1]]) {
        points.push(...v)
        pigments.push(color>>16,(color>>8)&255,color&255)
      }
    }
  }
  function disk(x:number,y:number,z:number,w:number,d:number,color:number, upright=false) {
    const ring = Array.from({length:9},(_,j):Point=>{
      const u=x+Math.cos(j*tau/9)*w,v=Math.sin(j*tau/9)*d
      return upright ? [u,y+v,z] : [u,y,z+v]
    })
    face(color,...ring)
  }

  // Long, curved pastures give way to ragged bands of denser woodland.
  for(const [z,h,shade,mid,sun] of [
    [-21,3.2,0x89bbb0,0x9bcbac,0xb4d8a7],
    [-15,2.1,0x75ab90,0x86bb86,0xaad582],
    [-10,.84,0x588e6b,0x95be62,0xc0d968]
  ]){
    const crest = (x:number)=>h+Math.sin(x*.37+z)*.81+Math.sin(x*.67)*.36
    const profile=(x:number):Point[]=>{
      const y=crest(x), swell=Math.sin(.73*x+z)*.23
      return [[x,-1,z],[x,y-.25+swell,z],[x,y+.17+swell,z-1.38],[x,y+.65,z-3.5]]
    }
    for(let x=-20;x<end+21;x+=.5){
      const a=profile(x),b=profile(x+.5)
      ;[shade,mid,sun].forEach((color,i)=>face(color,a[i],b[i],b[i+1],a[i+1]))
      // Tall, slender treetops interrupt the skyline in occasional groves.
      if(z!==-10 && Math.sin(x*.78+z)+rand()>.4){
        const y=crest(x)+.64, w=.13+rand()*.24, height=.29+rand()**2*1.35
        for(let j=0;j<3;j++){
          const v=y+height*j*.18, u=w*(1-j*.21)
          face(mid,[x-u,v-.2,z-3.46],[x,v+height*.66,z-3.46],[x+u,v-.2,z-3.46])
        }
      }
      for(let i=0;i<4;i++){
        const u=x+rand()*.5, v=crest(u)-.18+rand()*.41
        disk(u,v,z+.06,.13+rand()*.29,.14+rand()*.4,rand()<.5?shade:mid,true)
      }
    }
  }

  // Small faceted crowns share a dark underside, a dappled slope and a sunlit cap.
  function crown(x:number,y:number,z:number,r:number,glow:boolean){
    const ring=(radius:number,dy:number)=>Array.from({length:9},(_,i):Point=>{
      const a=i*tau/9,w=radius*r*(.91+rand()*.21)
      return [x+Math.cos(a)*w,y+r*(dy+.18*rand()),z+Math.sin(a)*w*.8]
    })
    const lip=ring(1,-.19),hood=ring(.72,.27)
    for(let i=0;i<9;i++){
      const next=(i+1)%9
      face(0x387363,[x,y-.54*r,z],lip[i],lip[next])
      face(i>2?0x548b56:0x70a54b,lip[i],lip[next],hood[next],hood[i])
      face(glow?0xb9d454:0x93bf51,hood[i],hood[next],[x+.13*r,y+.67*r,z])
      const [u,v,d]=hood[i],size=.13*r
      face(glow?0xdde96c:0xa8cf58,[u-size,v,d],[u+size,v+size,d],[u+size,v-size,d+.08])
    }
  }

  function bough(x:number,y:number,z:number,u:number,v:number,w:number){
    const base:Point=[x-w,y,z],tip:Point=[u-w*.54,v,z]
    face(0x494b48,base,[x+w*.42,y,z+.068],[u+w*.17,v,z+.056],tip)
    face(0x95724d,[x+w*.42,y,z+.068],[x+w,y,z],[u+w*.54,v,z],[u+w*.17,v,z+.056])
  }

  // Spreading branches carry wind-shaped clusters at different depths.
  for(let x=-16;x<end+16;x+=3.9+rand()*4.5){
    const z=-9.9+rand()*.55,h=2.5+rand()*2.6,lean=(rand()-.42)*.92
    const trunk=x+lean*.57
    bough(x,-.6,z,trunk,h*.44,.237)
    bough(trunk,h*.43,z,x+lean,h,.15)
    for(const side of [-1,1]){
      const w=(.87+rand()*.97)*side
      const branch=trunk+w*.71,height=h*(.56+rand()*.19)
      bough(trunk,h*.43,z,branch,height,.13)
      bough(branch,height,z,trunk+w,height+.65,.094)
      bough(branch,height,z,branch-side*.14,height+.66,.066)
      for(let i=0;i<5;i++){
        const u=trunk+w+rand()*1.55-.77
        const v=height+.64+rand()*.71
        crown(u,v,z+rand()-.47,.51+rand()*.53,side===1 && i%2===0)
      }
    }
    for(let j=0;j<6;j++){
      const u=x+lean+rand()*1.75-.87
      crown(u,h+rand()*.75,z+rand()-.42,.66+rand()*.66,j%3!==0)
    }
  }

  // Wildflowers and water-worn rocks on the far shore.
  for (let x=-16;x<end+16;x+=.57){
    const r=.38+rand()**2*.72,z=-8.86+rand()*.38
    crown(x,-.41+r*.24,z,r,false)
    for(let i=0;i<6;i++){
      const u=x+(rand()-.5)*r,v=-.5+rand()*r,d=z+r*.58
      const tint=i===2?0xf4a271:i%2?0xffedac:0xe2ed6c
      face(tint,[u-.05,v,d],[u+.05,v,d],[u+.06,v+.079,d],[u-.03,v+.09,d])
    }
    if(rand()<.44){
      const u=x+rand(),w=.1+rand()*.3
      disk(u,-.542,z+.81,w*1.4,w*.81,0x80ccbc)
      disk(u,-.52,z+.81,w,w*.6,0x606f6b,true)
      disk(u+.018,-.52+w*.23,z+.83,w*.87,w*.37,0x9a9c82,true)
    }
  }

  // Rings, from the white waterline through shale to a scalloped moss lip.
  for (const {x,y,z,w,d,stone,foothold} of lands) {
    const count = Math.max(24,Math.ceil((w+d)*6))
    const rim = Array.from({length:count},(_,i)=>{
      const a=tau*i/count
      const power=(n:number)=>Math.sign(n)*Math.pow(Math.abs(n),stone ? .93 : .19)
      return {u:power(Math.cos(a)),v:power(Math.sin(a)),j:rand()}
    })
    const layers = [[-.575,.19,0xd3f9dd],[-.568,.09,0x84d8c7],[-.56,0,0x485878],
      [y-.23,.045,0x716775],[y-.11,.02,stone?0x9396a5:0x588749],
      [y,-.04,stone?0xbebfbc:0x8cb745]]
    let previous: Point[]=[]
    for (const [row,[height,pad,color]] of layers.entries()){
      const ring = rim.map(({u,v,j}):Point=>{
        const offset=pad+(j-.5)*.095
        const top=height+(row===3||row===4?(j-.5)*.14:0)
        return [x+u*(w*.5+offset),top,z+v*(d*.5+offset)]
      })
      if (row) {
        for(let i=0;i<count;i++) {
          const k=(i+1)%count
          const tone=row===5&&rand()<.25&&!stone?0xbad359:layers[row-1][2]
          face(tone,previous[i],previous[k],ring[k],ring[i])
        }
      }
      previous=ring
      if (row===5) {
        for(let i=0;i<count;i++)face(stone?0x97999e:0xafc959,[x,y,z],ring[i],ring[(i+1)%count])
      }
    }
    if(foothold){
      // Only light targets have a gold inlay. The short jumps have worn stone.
      disk(x-.27,y+.009,z+.24,.19,.10,0x818991)
      disk(x+.2,y+.009,z-.26,.24,.08,0xb4b8af)
      continue
    }
    if(stone){
      const r=Math.min(w,d)*.34
      disk(x,y+.007,z,r,r,0xffed95)
      disk(x,y+.013,z,r*.8,r*.8,0x6a6f84)
      face(0xffd560,[x-r*.55,y+.02,z],[x,y+.02,z-r*.67],[x+r*.55,y+.02,z],[x,y+.02,z+r*.67])
      continue
    }
    for(let i=0;i<Math.min(w*d*4,90);i++){
      const u=x+(rand()-.5)*w*.86,v=z+(rand()>.5?1:-1)*(.2+rand()*.22)*d
      const s=.04+rand()*.08
      disk(u,y+.009,v,s*1.45,s,0x87ad42)
      face(0x618e45,[u-.022,y,v],[u+.024,y,v],[u+s*.4,y+s*2.7,v])
      disk(u,y+s*2,v,s,s*.74,0xfffdf1)
      disk(u,y+s*2+.01,v,s*.38,s*.4,0xffc552)
    }
  }
  // Split lily pads and a two-tone blossom sit just above their reflection.
  function pad(x:number,z:number,r:number,y:number,flower:boolean){
    const tilt=rand()*tau
    const point=(a:number,h:number,size:number):Point=>[x+Math.cos(a)*r*size,h,z+Math.sin(a)*r*size]
    disk(x,y-.022,z,r*1.06,r*1.04,0x236969)
    for(let j=0;j<10;j++){
      const a=tilt+j*tau/11,b=a+tau/11
      const left=point(a,y+.017,.91+rand()*.1),mid=point((a+b)/2,y+.042,1.01)
      const right=point(b,y+.017,.91+rand()*.1)
      face(j%2?0x589c58:0x68a75c,[x,y,z],left,mid,right)
      face(0x397d56,[x,y+.006,z],point(a,y+.025,.84),point(a+.15,y+.024,.78))
      if(Math.sin(a)<.45)face(0xa5c94f,left,mid,right)
    }
    if(!flower)return
    for(let j=0;j<7;j++){
      const a=j*tau/7
      const mid=point(a,y+.16,.51),ridge=point(a,y+.19,.23)
      face(0xf59a94,[x,y+.05,z],point(a-.61,y+.1,.27),mid,ridge)
      face(0xffefda,[x,y+.05,z],point(a+.61,y+.1,.27),mid,ridge)
    }
    disk(x,y+.2,z,r*.17,r*.17,0xffc651)
  }

  // Curved, creased reeds and copper seed heads, well outside the jumping lane.
  for(let x=-12;x<end+12;x+=.9) {
    const z=6.4+rand()*5
    for(let j=0;j<3;j++){
      pad(x+rand()*1.4,z+rand()*1.32,.22+rand()*.43,-.55+j*.018,rand()<.16)
    }
    if(rand()<.48)continue
    for(let i=0;i<16;i++) {
      const u=x+rand()*.63,v=z+rand()*.53
      const w=rand()-.5, h=.4+rand()*.84
      const base:Point=[u,-.56,v], tip:Point=[u+w*1.7,h-.61,v-.07]
      const ridge:Point=[u+w*.41,h*.64-.55,v+.08]
      const left:Point=[ridge[0]-.066,ridge[1],v],right:Point=[ridge[0]+.066,ridge[1],v]
      face(0x26655b,base,left,tip,ridge)
      face(i%3?0x54934f:0x88b458,base,right,tip,ridge)
      if(i%6===1){
        const height=h+.012
        face(0x4a794b,base,[u+.05,-.56,v],[u+.16,height,v],[u+.13,height,v])
        face(0x934e42,[u+.05,height-.33,v],[u+.18,height-.33,v],[u+.21,height,v],[u+.08,height,v])
        face(0xf6b059,[u+.16,height-.29,v+.01],[u+.19,height-.29,v+.01],[u+.22,height,v+.01],[u+.18,height,v+.01])
      }
    }
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('pigment',new T.Uint8BufferAttribute(pigments,3,true))
  scene.add(new T.Mesh(geometry,new T.ShaderMaterial({
    side:T.DoubleSide, uniforms:breeze,
    vertexShader:`
      attribute vec3 pigment;
      uniform float time,gust;
      varying vec3 rgb, world;
      void main(){
        world=position;
        if(world.z>5.){
          float wave=sin(2.*time+world.x*2.+world.z*3.);
          world.x+=max(0.,world.y+.48)*(.055*wave+.06*gust);
          world.y+=.011*wave;
        }
        rgb=pigment;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader:bayer+`
      varying vec3 rgb, world;
      void main(){
        float grain=fract(sin(dot(floor((world.xy+world.zx)*13.),vec2(16.,37.)))*12567.);
        float value=grain+pattern()*.47;
        vec3 c=rgb*(value<.27?.91:value>1.25?1.08:1.);
        if(world.z< -8.){
          // Break up the edges of dappled light without brightening the distance.
          float leaf=sin(world.x*13.+world.y*9.)*sin(world.y*16.+world.z*5.);
          c=mix(c,rgb,.34);
          if (leaf+value>1.79) c*=vec3(1.19,1.11,.99);
          if (leaf+value<-.22) c*=vec3(.81,.88,.96);
        }
        gl_FragColor=vec4(c,1.);
      }`
  })))
  const banks=lands.filter(l=>!l.stone)
  if(banks.length)scene.add(grass(Math.min(10500,banks.reduce((sum,l)=>sum+Math.round(l.w*l.d*64),0)),r=>{
    const l=banks[Math.floor(r()*banks.length)]
    return new T.Vector3(l.x+(r()-.5)*(l.w-.18),l.y,l.z+(r()-.5)*(l.d-.18))
  },true))
  return scene
}
