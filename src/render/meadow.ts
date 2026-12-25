import * as T from 'three'
import { bayer, random } from './art'
import { breeze, grass } from './foliage'

type Land = { x:number, z:number, w:number, d:number, y:number, stone?:boolean }
type Point = [number,number,number]
const tau = 2 * Math.PI

const current = `
  vec2 p = world.xz;
  vec2 axis = vec2(p.x*.7+time*.23, p.y*2.);
  float sun = sin(axis.x+axis.y*.5)*.24+sin(axis.y*.7+sin(axis.x))*.22;
  float band = sin(p.y*12.+time*2.+sin(p.x*3.+time)*1.4);
  float glint = hash(floor(vec2(p.x*2.+time*.8,p.y*12.)));
  float d = sun + .16 * band + .16*glint + (pattern()-.5)*.1;
  vec3 c = d<-.18 ? vec3(54,152,170) : d<.31 ? vec3(66,174,185) : vec3(87,197,193);
  if (band>.72 && glint>.82) c=vec3(136,224,210);
  if (band>.87 && glint>.92) c=vec3(245,255,227);
  if (p.y>5.+sun*3.) c*=vec3(.76,.86,.91);
`

const sky = `
  vec2 p = world.xy;
  vec3 c = vec3(203,233,252);
  float x=p.x*.16+time*.02;
  float h=sin(x*2.)*.9+sin(x*4.)*.33;
  float cloud=p.y+2.6+1.55*sin(x*.8);
  if (cloud>9.+h*.45 && cloud<10.+1.7*sin(x*1.5)+h+abs(sin(6.*x))*.51)
    c = cloud<9.65+h*.55 ? vec3(224,246,255) : vec3(251,255,251);
  if (p.y<3.+sin(p.x*.21)*2.+sin(p.x*.66)*.46) c=vec3(166,210,223);
  if (p.y<1.3+sin(p.x*.32+4.)*1.5+sin(p.x*.72)*.39) c=vec3(143,199,199);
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

  // Overlapping ridges with clumps of foliage in progressively warmer light.
  for (const [z,h,shade,sun] of [[-21,2.5,0x89bbb0,0xaad6ad],[-15,1.6,0x71aa88,0x9aca81],[-10,.6,0x67a465,0xb8d764]]) {
    const height = (x:number)=>h+Math.sin(x*.37+z)*.64+Math.sin(x*.67)*.26
    for (let x=-20;x<end+21;x+=.5) {
      const y=height(x), v=height(x+.5)
      face(shade,[x,-1,z],[x+.5,-1,z],[x+.5,v,z],[x,y,z])
      face(sun,[x,y,z],[x+.5,v,z],[x+.5,v+.7,z-3],[x,y+.7,z-3])
      const size=.38+rand()**2*1.13
      disk(x,y,z+.1,size,size,shade,true)
      disk(x+.1,y+size*.4,z+.15,size*.89,size*.68,sun,true)
    }
  }
  for(let x=-16;x<end+16;x+=2.5+rand()*4) {
    const z=-9.6, y=2+rand()*2.25
    face(0x638459,[x-.13,-.6,z],[x+.16,-.6,z],[x+.11,y,z],[x-.06,y,z])
    for(let i=0;i<9;i++){
      const u=x+(rand()-.5)*2,v=y+rand(),w=.48+rand()*.6
      disk(u,v,z+.03*i,w,w*.96,0x5a9966,true)
      disk(u+.1,v+w*.36,z+.02+.03*i,w*.94,w*.72,i%3?0x89bc59:0xaaca57,true)
    }
  }

  // Low, overlapping shrubs group the tree trunks and break the far shore.
  for (let x=-16;x<end+16;x+=.45){
    const size=.36+Math.pow(rand(),2)*.59,z=-8.9+rand()*.28
    disk(x,-.46,z,size*1.25,size,0x477f69,true)
    disk(x+.08,-.42+size*.21,z+.025,size*1.18,size*.8,0x76a954,true)
    disk(x+.2,-.42+size*.61,z+.04,size*.67,size*.51,0xa7c957,true)
    for(let j=0;j<3;j++)disk(x+rand()*.4,rand()*size-.47,z+.07,.062,.051,j===1?0xf4a271:0xffecb6,true)
  }

  // Rings, from the white waterline through shale to a scalloped moss lip.
  for (const {x,y,z,w,d,stone} of lands) {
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
  // Reeds, floating leaves and white water lilies frame the lower edge.
  for(let x=-12;x<end+12;x+=.85) {
    const z=6+rand()*5
    for(let i=0;i<4;i++) {
      const u=x+rand(),v=z+rand(),s=.17+rand()*.45
      disk(u,-.55,v,s,s,0x387e70)
      disk(u,-.53,v-.045,s*.95,s*.94,i%2?0x579e5a:0x83b258)
      if(rand()<.13) {
        disk(u,-.47,v,s*.44,s*.42,0xffebe1)
        disk(u,-.45,v,s*.22,s*.22,0xffbc89)
      }
    }
    if(rand()<.5)for(let i=0;i<21;i++) {
      const u=x+rand(),v=z+rand()
      face(i%2?0x347862:0x5b9a55,[u-.09,-.58,v],[u+.09,-.58,v],[u+rand()-.5,.85*rand(),v-.17])
    }
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('pigment',new T.Uint8BufferAttribute(pigments,3,true))
  scene.add(new T.Mesh(geometry,new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      attribute vec3 pigment;
      varying vec3 rgb, world;
      void main(){
        world=position;
        rgb=pigment;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:bayer+`
      varying vec3 rgb, world;
      void main(){
        float grain=fract(sin(dot(floor((world.xy+world.zx)*13.),vec2(16.,37.)))*12567.);
        float value=grain+pattern()*.47;
        vec3 c=rgb*(value<.27?.91:value>1.25?1.08:1.);
        gl_FragColor=vec4(world.z< -8. ? mix(c,rgb,.53) : c,1.);
      }`
  })))
  const banks=lands.filter(l=>!l.stone)
  if(banks.length)scene.add(grass(Math.min(10500,banks.reduce((sum,l)=>sum+Math.round(l.w*l.d*64),0)),r=>{
    const l=banks[Math.floor(r()*banks.length)]
    return new T.Vector3(l.x+(r()-.5)*(l.w-.18),l.y,l.z+(r()-.5)*(l.d-.18))
  },true))
  return scene
}
