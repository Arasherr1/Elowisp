import * as T from 'three'
import { bayer, random } from './art'

export const breeze = { time: { value: 0 }, gust: { value: 0 }, decorations: { value: 1 } }

// A shared tuft shader keeps the grass and its soil in the same light.
const groundColor = bayer + `
varying vec3 world;
varying float hue;
float noise(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 tuft = world.xz + .09*vec2(sin(world.z*11.),sin(14.*world.x));
  float shadePatch = noise(tuft*vec2(1.8,2.4))*.34 + noise(tuft*4.)*.34 + noise(world.xz*9.)*.32;
  float grain = noise(world.xz*28.);
  float litter = noise(world.xz*vec2(8.,16.)+grain*.38);
  float mottling = noise(world.xz*3.)*.45+noise(world.xz*11.)*.55;
  float mottled = hue*.13 + grain*.125 + mottling*.24 + shadePatch*.505;
  float spot = length(vec2(world.x-1.53+world.z*.62,world.z*.64));
  float path = length(vec2(world.x-.64+world.z*.509,world.z*.041));
  float edge = max(world.z-6.02+abs(world.x)*.13,-world.z-1.02+abs(world.x)*.14);
  float shade = mottled + (pattern()-.55)*.14;
  float shadow = max(0.,.53-shadePatch)*1.2;
  float lit = .86 - spot*.79 + (shade-.5)*1.82;
  float moss = 1.24 - path*.44 + (shade-.5)*1.35 - shadow;
  vec3 c = shade<.36 ? vec3(10,19,30) : shade<.49 ? vec3(13,29,34) : vec3(18,43,45);
  if(moss>.35) c = moss<.65 ? vec3(20,49,49) : moss<.93 ? vec3(28,78,68) : vec3(41,94,78);
  if(moss>.35 && litter>.86 && hue>.52) c = moss>.73 ? vec3(52,107,85) : vec3(34,71,64);
  if(world.z>-.22 && lit>-.23) c = lit<.19 ? vec3(63,114,66) : lit<.54 ? vec3(163,202,78) : vec3(189,224,103);
  if (lit>.32 && hue>.83) c=vec3(255,255,223);
  if(world.z>3.9 && world.x< -2.55 && litter<.86) c=vec3(15,35,40);
  if(edge+(1.-shadePatch)*1.13+pattern()*.09 > .48) discard;
  gl_FragColor=vec4(c/255.,1.);
}`

const waving = `
  uniform float time, gust;
  attribute vec2 tip;
  varying float hue;
  varying vec3 world;
  void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    p.x += tip.x*(.028*sin(time*2.4+p.z*4.+p.x*3.)+gust*.09);
    world=p.xyz;
    hue=fract(instanceColor.r+tip.y);
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }
`

export function grass(count: number, sample: (r:()=>number)=>T.Vector3, meadow = false) {
  const rand = random(203)
  // Instance clumps rather than single two-triangle blades. Mixed local angles,
  // heights and pigments preserve variation with fewer tiny instance batches.
  const blade=new T.BufferGeometry()
  const clump=meadow?8:36
  const positions:number[]=[], tips:number[]=[]
  const points=[[-.023,0,0],[.025,0,0],[.043,1,0],[-.04,.3,-.02],[.024,0,.02],[-.065,.71,.01]]
  const radius=meadow?.15:.46
  for(let i=0;i<clump;i++){
    const angle=rand()*Math.PI*2, d=Math.sqrt(rand())*radius
    const a=rand()*Math.PI*2, hue=rand(),w=.5+rand()*1.7,h=.03+rand()**2*.15
    // A second blade shorter than a couple of pixels disappears into
    // the noise of the ground. Keep the taller forks and every clump.
    const blades=!meadow && h<.089?points.slice(0,3):points
    for(const [x,y,z] of blades){
      positions.push(d*Math.cos(angle)+Math.cos(a)*x*w+Math.sin(a)*z,y*h,
        d*Math.sin(angle)+Math.cos(a)*z-Math.sin(a)*x*w)
      tips.push(y,hue)
    }
  }
  blade.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  blade.setAttribute('tip',new T.Float32BufferAttribute(tips,2))
  const mat = new T.ShaderMaterial({
    side:T.DoubleSide, uniforms: breeze, vertexShader:waving,
    fragmentShader:meadow ? bayer+`
      varying float hue;
      varying vec3 world;
      void main(){
        float light=hue+.08*(pattern()-.5);
        vec3 c= light<.38 ? vec3(115,156,67) : light<.77 ? vec3(174,202,76) : vec3(223,236,116);
        gl_FragColor=vec4(c/255.,1.);
      }` : groundColor
  })
  const instances = new T.InstancedMesh(blade,mat,Math.ceil(count/clump))
  const obj = new T.Object3D()
  for(let i=0;i<instances.count;i++) {
    obj.position.copy(sample(rand))
    obj.rotation.y = rand()*6.283
    obj.scale.y=.73+rand()*.5
    obj.updateMatrix()
    instances.setMatrixAt(i,obj.matrix)
    instances.setColorAt(i,new T.Color().setScalar(rand()))
  }
  return instances
}

export function floor(detail=2) {
  const soil = new T.Mesh(new T.PlaneGeometry(23,15).rotateX(-Math.PI/2),new T.ShaderMaterial({
    vertexShader:`
      varying float hue;
      varying vec3 world;
      void main(){ world=position; hue=.37; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `, fragmentShader:groundColor
  }))
  return [soil,grass([4800,9000,13500][detail],r=>new T.Vector3((r()-.5)*12,0,r()*8.3-1.7))]
}
