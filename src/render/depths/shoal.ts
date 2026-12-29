import * as T from 'three'
import { Shape,type Point } from '../obstacles/carving'
import { random } from '../art'
import type { Live } from '../live'

// The two species share one instance layout. Short bodies, broad turning
// surfaces and a single bright point read even at a 360-pixel short side.
export function shoal(v:Live,kind:number){
  const sea=kind===2
  const s=new Shape()
  const keys=sea?[0x16476b,0x35a6c9,0x9ee9ed,0xe9fcfa]:kind===1?
    [0x5d2046,0xf33261,0xff9cba,0xffdaa1]:[0x24306b,0x6555b9,0x7abaff,0x9cfff0]
  const [shade,mid,lit,light]=keys
  if(sea){
    const nose:Point=[.55,0,0],wrist:Point=[-.27,0,0],top:Point=[.15,.21,0],belly:Point=[.13,-.15,0]
    for(const side of [-1,1]){
      const rib:Point=[.21,0,side*.137]
      s.face(mid,nose,top,rib)
      s.face(shade,wrist,rib,top)
      s.face(lit,wrist,rib,belly)
      s.face(mid,rib,belly,nose)
      s.face(light,nose,rib,[.19,.06,side*.13])
      s.face(lit,wrist,[-.57,.18*side,0],[-.49,0,0])
    }
  }else{
    s.spar([0,-.13,0],[0,.16,0],.059,.036,light,mid,4)
    for(const side of [-1,1]){
      const tip:Point=[side*.44,.29,0]
      s.face(shade,[0,-.09,0],[side*.33,-.25,0],[side*.37,.07,0],[0,0,0])
      s.face(mid,[0,0,0],[side*.37,.012,0],tip,[side*.2,.21,0])
      s.face(lit,tip,[.37*side,.04,.02],[.22*side,.115,.02])
      s.face(light,[0,.03,.02],[side*.27,.1,.02],[0,.13,.02])
    }
  }
  const count=sea?(v.ultra?23:[4,9,15][v.detail]):v.detail+2
  const rocks=[-1.6,6.7,15.5,20,27.8,35.7,42,50.8]
  const school=new T.InstancedMesh(s.geometry(),new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{clock:v.clock,rise:v.rise},
    defines:{AQUATIC:Number(sea)},
    vertexShader:`
      uniform float clock,rise;
      varying vec3 pigment;
      void main(){
        vec3 p=position,anchor=instanceMatrix[3].xyz;
        float scale=instanceMatrix[0].x;
        float beat=anchor.y*4.35+anchor.x*.58;
        float time=clock*.4+anchor.x*.08;
        vec3 q;
        #if AQUATIC==1
          float dir=cos(time);
          p.z+=sin(beat+clock*9.5)*.17*(1.-smoothstep(-.49,.16,p.x));
          p.xz=mat2(dir,-sin(time),sin(time),dir)*p.xz;
          q=vec3(3.4*sin(time),.37*cos(beat*.19+clock*.61),1.26*cos(time));
        #else
          float flap=1.16*sin(beat+clock*8.6);
          p.z+=abs(p.x)*sin(flap);
          p.x*=cos(flap);
          q=vec3(.57*sin(time+beat),.37*cos(beat+clock*1.51),.53*cos(time+beat));
        #endif
        pigment=color*(.68+.18*rise+.17*sin(clock*2.49+beat));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(anchor+p*scale+q,1.);
      }`,
    fragmentShader:`varying vec3 pigment;
      void main(){
        gl_FragColor=vec4(pigment,1.);
        #include <colorspace_fragment>
      }`
  }),rocks.length*count)
  rocks.forEach((x,k)=>{
    const r=random(33271+97*k)
    for(let j=0;j<count;j++){
      const size=sea?.21+r()*.39:.19+r()*.21
      const h=sea?1.47+1.93*r():.92+3*r()
      school.setMatrixAt(k*count+j,new T.Matrix4().makeScale(size,size,size).setPosition(
        x+(r()-.5)*(sea?5.62:3),h,(sea?-6.6:-4.5)-r()*1.85))
    }
  })
  school.name=sea?'lantern-fish':'lamp-moths'
  v.root.add(school)
}
