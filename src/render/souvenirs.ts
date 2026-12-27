import * as T from 'three'
import { catalog } from '../levels/catalog'
import type { Detail } from './quality'
import { Shape,tau,polar,type Point } from './obstacles/carving'

const indigo=0x242c52,night=0x162636,slate=0x495679,silver=0x9aaecb
const bark=0x593140,brass=0xbd7645,amber=0xffce73,pearl=0xfff4d4

// One vertex attribute marks moving pieces of an otherwise static carving.
// A single clock drives the four keepsakes, with no independent timelines.
class Keepsake extends Shape {
  private marks:number[]=[]
  move(start:number,kind:number,phase:number){
    const n=this.vertices.length
    this.marks.length=n
    for(let i=start;i<n;i+=3){
      this.marks[i]=kind
      this.marks[i+1]=phase
      this.marks[i+2]=kind===3 && (i-start)%9!==0?1:0
    }
  }
  build(clock:{value:number}){
    const g=this.geometry()
    const motion=new Float32Array(this.vertices.length)
    this.marks.forEach((n,i)=>motion[i]=n)
    g.setAttribute('motion',new T.Float32BufferAttribute(motion,3))
    // Use the same linear vertex colours and output conversion as Shape.
    const mesh=new T.Mesh(g,new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,uniforms:{clock},
      vertexShader:`
        uniform float clock;
        attribute vec3 motion;
        varying vec3 tint;
        void main(){
          tint=color;
          vec3 p=position;
          float phase=motion.y;
          if(motion.x==1.){
            float t=fract(phase+clock*1.04);
            p.y-=.67*t*t;
            p.z+=.13*t;
          }else if(motion.x==2.){
            float t=fract(phase+clock*.18);
            p.y+=1.43*t;
            p.x+=.11*sin(6.283*t);
            tint*=.3+.7*sin(3.14159*t);
          }else if(motion.x==3.){
            float a=phase+clock*.88;
            p+=vec3(.19*cos(a),.158*sin(a*2.),.187*sin(a));
            p.y+=motion.z*.11*sin(phase*3.+clock*11.);
          }else if(motion.x==4.){
            p.y+=.071*sin(phase+clock*1.31);
            tint*=.88+.12*sin(phase+clock*1.31);
          }
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }
      `,
      fragmentShader:`
        varying vec3 tint;
        void main(){
          gl_FragColor=vec4(tint,1.);
          #include <colorspace_fragment>
        }
      `
    }))
    g.boundingSphere=new T.Sphere(new T.Vector3(0,1.24,0),2.2)
    return mesh
  }
}

function jewel(g:Shape,x:number,y:number,z:number,h:number,tone:number){
  const a:Point=[x,y+h,z],b:Point=[x,y-h*.74,z],c:Point=[x,y,z+h*.41]
  for(const s of [-1,1]){
    const v:Point=[x+s*h*.53,y,z]
    g.face(s<0?pearl:tone,a,v,c)
    g.face(tone,b,c,v)
  }
}

function spring(g:Keepsake,detail:Detail){
  // A folded rain leaf pours into a shallow, stone-lined basin.
  g.shell(0,0,16,[[-.08,.56,0],[.17,.72,night],[.27,.73,slate],[.32,.64,0x77a2a7],
    [.3,.56,0x28675d],[.23,.49,0x389899],[.23,0,0x62bbbf]])
  g.ring(.02,.24,.17,.24,.039,0xbef3e4,16)
  g.spar([-.19,.11,-.38],[-.41,1.08,-.31],.139,.079,0x1a403f,0x68a980)
  g.blade([-.41,1.08,-.31],[0,1.02,.08],.37,.14,0x367f69,0x82cb90)
  for(const s of [-1,1]){
    g.blade([-.31,.6,-.33],[s*.66,.94,-.31],.2,.12,0x265658,0x4f9a78)
    for(let i=0;i<3;i++){
      const a=i*.75+.08
      g.blade(polar(0,.27,0,a*s,.59),polar(0,.38+i*.078,0,a*s+.12,.83),.14,.12,0x347261,0x70a96b)
    }
  }
  g.face(0x5cb0bf,[-.07,1.04,.08],[.06,1.04,.08],[.13,.23,.22],[-.12,.23,.22])
  const drops=3+2*detail
  for(let i=0;i<drops;i++){
    const start=g.vertices.length
    jewel(g,(i%3-1)*.073,.987,.121,.055,0xb8ffed)
    g.move(start,1,i/drops)
  }
}

function nursery(g:Keepsake,detail:Detail){
  g.shell(0,0,9,[[-.06,.37,0],[.23,.59,bark],[.27,.62,brass],[.38,.57,bark],[.42,.48,brass],[.4,0,0x626134]])
  g.spar([0,.36,0],[.11,1.32,0],.176,.101,bark,brass)
  const leaves=[0xbf5537,0xe78c3c,0xffba55,0xffdf8b]
  for(let i=0;i<6;i++){
    const a=i*2.4
    const p=polar(0,1.34+i*.178,0,a,.56-i*.065)
    g.spar([.09,.85+i*.11,0],p,.082,.045,bark,brass)
    for(let j=0;j<5+detail;j++){
      const b=j*tau/(5+detail)+i
      g.blade(p,polar(p[0],p[1]+.089+.145*Math.sin(i+j),p[2],b,.39),.224,.166,leaves[(i+j)%3],leaves[1+(i+j)%3])
    }
    jewel(g,p[0],p[1]-.18,p[2],.135,0xea883c)
    const start=g.vertices.length
    jewel(g,p[0]*1.49,.62,p[2]+.34,.083,amber)
    g.move(start,2,i/6)
  }
}

function beacon(g:Keepsake,detail:Detail,memory:boolean){
  const h=memory?1.65:1.39
  g.shell(0,0,8,[[-.07,.52,0],[.14,.58,night],[.22,.46,slate],[.26,.31,silver],
    [h-.52,.147,indigo],[h-.39,.4,brass],[h-.31,.32,slate],
    [h,.38,memory?0xffd9a0:0x8ca0e0],[h+.34,.31,memory?pearl:0xc7e5ff],
    [h+.38,.47,brass],[h+.57,.18,slate],[h+.66,0,amber]])
  for(let i=0;i<4;i++){
    const a=tau*(i+.5)/4
    g.spar(polar(0,h-.32,0,a,.39),polar(0,h+.37,0,a,.42),.044,.039,bark,brass)
  }
  for(const s of [-1,1]){
    const p:Point=[s*.61,h+.13,0]
    g.spar([s*.19,h-.55,0],p,.114,.063,indigo,memory?brass:silver)
    g.spar(p,[s*.53,h+.45,0],.064,.011,slate,silver)
  }
  if(memory){
    // Rain, seed, moon and pearl suspended across the gold lantern.
    const start=g.vertices.length
    jewel(g,-.52,h-.25,.34,.134,0x75daca)
    g.blade([.38,h-.39,.41],[.69,h-.09,.36],.124,.12,0xdb703e,amber)
    for(let i=0;i<10;i++){
      const arc=(j:number,r:number):Point=>[r*Math.sin(j*.42-2.1),h+.93-r*Math.cos(j*.42-2.1),.06]
      const inner=(j:number)=>arc(j,.28-.113*Math.sin(Math.PI*j/10))
      g.face(silver,arc(i,.28),arc(i+1,.28),inner(i+1),inner(i))
    }
    jewel(g,0,h+.95,.084,.11,0xd4ecff)
    g.move(start,4,0)
  }else{
    const n=3+detail
    for(let i=0;i<n;i++){
      const phase=i*tau/n,x=.72*Math.cos(phase),y=h+.5+.6*Math.sin(phase)
      for(const s of [-1,1]){
        const start=g.vertices.length
        g.face(pearl,[x,y,.3],[x+s*.19,y+.16,.32],[x+s*.146,y-.033,.3])
        g.face(0x9fbcff,[x,y,.3],[x+s*.13,y-.04,.3],[x+s*.081,y-.13,.27])
        g.move(start,3,phase)
      }
    }
  }
}

export function souvenirs(scene:T.Scene,unlockedLevel:number,detail:Detail){
  const clock={value:0}
  for(let level=12;level<=15 && level<unlockedLevel;level++){
    const {gate}=catalog[level-1]
    const g=new Keepsake()
    if(level===12)spring(g,detail)
    else if(level===13)nursery(g,detail)
    else beacon(g,detail,level===15)
    const model=g.build(clock)
    model.name='souvenir-'+level
    model.position.set(gate.x-Math.sign(gate.x)*1.87,0,gate.z+.54)
    scene.add(model)
  }
  return (time:number,reduced:boolean)=>{clock.value=reduced || !detail?0:time}
}
