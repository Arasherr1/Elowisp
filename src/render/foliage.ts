import * as T from 'three'
import { bayer, random } from './art'

export const breeze = { time: { value: 0 }, gust: { value: 0 } }

// A shared patch shader keeps the grass and its soil in the same light.
const groundColor = bayer + `
varying vec3 world;
varying float hue;
float noise(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898,78.233)))*43758.5453); }
void main(){
  float grain = noise(world.xz*28.);
  float mottling = noise(world.xz*3.)*.45+noise(world.xz*11.)*.55;
  float mottled = hue*.28 + grain*.18 + mottling*.54;
  float spot = length(vec2(world.x-1.53+world.z*.62,world.z*.53));
  float path = length(vec2(world.x-.9+world.z*.62,world.z*.115));
  float edge = max(world.z-6.21+abs(world.x)*.13,-world.z-.92+abs(world.x)*.28);
  float shade = mottled + (pattern()-.55)*.21;
  float lit = .86 - spot*.76 + (shade-.5)*1.5;
  float moss = 1. - path*.42 + (shade-.5)*1.28;
  vec3 c = shade<.36 ? vec3(10,23,29) : shade<.49 ? vec3(15,37,38) : vec3(22,54,51);
  if(moss>.35) c = moss<.65 ? vec3(23,64,57) : moss<.93 ? vec3(34,78,64) : vec3(39,90,75);
  if(world.z>-.22 && lit>-.23) c = lit<.19 ? vec3(63,114,66) : lit<.54 ? vec3(163,202,78) : vec3(192,225,100);
  if (lit>.62 && hue>.81) c=vec3(255,255,223);
  if(edge+(1.-mottling)*.68+pattern()*.4 > .37) discard;
  gl_FragColor=vec4(c/255.,1.);
}`

const waving = `
  uniform float time, gust;
  varying float hue;
  varying vec3 world;
  void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    p.x += position.y*(.028*sin(time*2.4+p.z*4.+p.x*3.)+gust*.09);
    world=p.xyz;
    hue=instanceColor.r;
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }
`

export function grass(count: number, sample: (r:()=>number)=>T.Vector3, meadow = false) {
  const rand = random(203)
  const blade = new T.BufferGeometry()
  blade.setAttribute('position',new T.Float32BufferAttribute([
    -.023,0,0, .025,0,0, .043,1,0, -.04,.3,-.02, .024,0,.02, -.065,.71,.01
  ],3))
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
  const instances = new T.InstancedMesh(blade,mat,count)
  const obj = new T.Object3D()
  for(let i=0;i<count;i++) {
    obj.position.copy(sample(rand))
    obj.rotation.y = rand()*6.283
    obj.scale.set(.5+rand()*1.7,.03+rand()**2*.15,1)
    obj.updateMatrix()
    instances.setMatrixAt(i,obj.matrix)
    instances.setColorAt(i,new T.Color().setScalar(rand()))
  }
  return instances
}

export function floor() {
  const soil = new T.Mesh(new T.PlaneGeometry(23,15).rotateX(-Math.PI/2),new T.ShaderMaterial({
    vertexShader:`
      varying float hue;
      varying vec3 world;
      void main(){ world=position; hue=.37; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `, fragmentShader:groundColor
  }))
  return [soil,grass(15300,r=>new T.Vector3((r()-.5)*12,0,r()*8.3-1.7))]
}
