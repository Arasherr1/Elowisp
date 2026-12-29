import * as T from 'three'
import type { Memory } from '../../game/memory'
import type { Detail } from '../quality'
import { random } from '../art'

export type Lantern={x:number,y:number,z:number,k:number,light:number}

// A ribbon of disconnected patches lies just above the water. The strip
// length belongs to the lantern height. Its light follows the same bob.
export function reflections(scene:T.Scene,lamps:Lantern[],detail:Detail,ultra:boolean){
  const geometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const clock={value:0},dawn={value:0}
  const surface=new T.ShaderMaterial({
    uniforms:{clock,dawn},defines:{BANDS:ultra?34:12+detail*8},
    vertexShader:`
      varying vec2 st;
      varying vec3 tint;
      varying float phase;
      void main(){
        st=uv;
        tint=instanceColor;
        phase=instanceMatrix[3].x;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock,dawn;
      varying vec2 st;
      varying vec3 tint;
      varying float phase;
      void main(){
        vec2 pixel=floor(st*vec2(27.,float(BANDS)))/vec2(27.,float(BANDS));
        float v=1.-pixel.y;
        float wave=sin(22.*v+2.7*clock+phase);
        float ripple=cos(46.*v-1.53*clock+phase);
        float u=abs(pixel.x-.5+.13*wave+.046*ripple);
        float band=sin((v+.04*sin(1.5*clock))*37.+phase+.71*wave+u*5.);
        float strength=.5+.29*wave+.19*ripple-.36*v;
        if(band<-.21 || strength<.09 || u>.065+.34*strength)discard;
        vec3 warm=mix(tint,vec3(1.,.84,.59),dawn);
        gl_FragColor=vec4(warm*(strength>.5?.94:.62),1.);
      }`
  })
  const glints=new T.InstancedMesh(geometry,surface,lamps.length)
  glints.name='Reflected lanterns'
  const m=new T.Matrix4(),tone=new T.Color()
  for(const [i,{x,y,z,k,light}] of lamps.entries()){
    const length=.88+.78*(y+.58)+k*.66
    glints.setMatrixAt(i,m.makeScale(1.65*k,1,length).setPosition(x,-.563,z+.24+length*.5))
    glints.setColorAt(i,tone.setHex(light).convertLinearToSRGB())
  }
  scene.add(glints)
  return (t:number,sunrise:number)=>{
    clock.value=t
    dawn.value=sunrise
  }
}

// The wake bends around the previous recorded pearl. The head remains on
// Recording.ghost even while the echo holds still at a corner.
export function echoWake(scene:T.Scene,stage:Memory,detail:Detail,ultra:boolean){
  const count=ultra?89:24+detail*19
  const rng=random(175)
  const seeds=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    seeds[3*i]=i/count
    seeds[3*i+1]=rng()
    seeds[3*i+2]=rng()
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(seeds,3))
  const clock={value:0},bend={value:new T.Vector2()},before={value:new T.Vector2()}
  const wake=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{clock,bend,before},
    vertexShader:`
      uniform vec2 bend,before;
      uniform float clock;
      varying float value;
      void main(){
        float d=position.x*1.43;
        float len=length(bend);
        vec2 path;
        if(d<len)path=bend*d/max(len,.0001);
        else{
          vec2 side=before-bend;
          path=bend+side*min(1.,(d-len)/max(.0001,length(side)));
        }
        float a=position.y*19.+clock*2.;
        path+=vec2(sin(a),cos(a))*(.03+position.x*.29);
        vec3 p=vec3(path.x,.08+.24*position.z+.057*sin(a),path.y);
        value=1.-position.x;
        gl_PointSize=1.+3.*position.z*value;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float value;
      void main(){
        vec2 p=abs(gl_PointCoord-.5);
        if(p.x+p.y>.64)discard;
        gl_FragColor=vec4(mix(vec3(.33,.52,.84),vec3(.74,.98,1.),value),1.);
      }`
  }))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),2.3)
  wake.name='Recorded wake'
  scene.add(wake)
  return (reduced:boolean)=>{
    const a=stage.active
    if(!a || a.mode!=='playing' || stage.finale || reduced){
      wake.visible=false
      return
    }
    const {station,leg,route,ghost}=a
    const node=station.nodes[route[leg]]
    const previous=station.nodes[route[(leg+route.length-1)%route.length]]
    // Until the first confirmation arrives there is no return leg.
    const start=!a.received && !leg
    wake.visible=!start || a.elapsed>.1
    wake.position.set(ghost.x,0,ghost.z)
    clock.value=stage.run.time
    bend.value.set(node.x-ghost.x,node.z-ghost.z)
    if(start)before.value.copy(bend.value)
    else before.value.set(previous.x-ghost.x,previous.z-ghost.z)
  }
}
