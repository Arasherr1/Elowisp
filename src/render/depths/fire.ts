import * as T from 'three'
import { bayer,random } from '../art'
import type { Live } from '../live'
import { Shape,type Point } from '../obstacles/carving'
import type { Depths } from '../../game/depths'

// Paired feathers have a rachis and two differently lit vanes. All primary
// and secondary feathers of a wing share one articulated shoulder.
function wing(side:number,detail:number){
  const s=new Shape()
  const root:Point=[0,0,0],joint:Point=[1.2*side,.75,0]
  s.spar(root,joint,.24,.16,0xff8329,0xffe298)
  for(const layer of [0,1]){
    const n=8+detail*2
    for(let i=0;i<n;i++){
      const a=i/(n-1),span=layer?.73:1
      const x=(.22+a*1.31)*side,y=.35*Math.sin(a*2.34)+.46*a
      const end:Point=[x+side*span*(.32+2.1*a),y+span*(-1.33+2.46*a),-.28+layer*.29]
      const w=(.15+.14*(1-a))*span
      const left:Point=[.44*x+.56*end[0]-side*w,.44*y+.56*end[1]+w*.69,end[2]]
      const right:Point=[left[0]+side*w*2,left[1]-w*1.38,end[2]-.022]
      const spine:Point=[.4*x+.6*end[0],.4*y+.6*end[1],end[2]+.086]
      const base:Point=[x,y,layer*.17]
      s.face(layer?0xffd569:0xd7431d,base,left,end,spine)
      s.face(layer?0xff9435:0xff8323,base,spine,end,right)
      s.spar(base,spine,.039,.018,0xffcb38,0xffec99,3)
      s.spar(spine,end,.018,.006,0xffbb3e,0xffefae,3)
    }
  }
  return s.mesh()
}

export function firebird(v:Live,d:Depths){
  const body=new Shape()
  body.shell(0,0,12,[[-.89,.009,0],[-.17,.36,0xfb6424],[.18,.32,0xffae19],
    [.68,.17,0xffc643],[.84,.22,0xffde7e],[1,.034,0xff8934]],.17)
  body.spar([.26,.8,.04],[.65,.75,.04],.098,.006,0xc95728,0xffde72)
  body.spar([.19,.91,.199],[.286,.88,.166],.047,.018,0x351533,0x371630)
  for(let i=0;i<4;i++)body.spar([.08,.86,.01],[-.62+.19*i,1.1+i*.087,.01],.08,.014,0xff7831,0xffd54a)
  const group=new T.Group()
  const left=wing(-1,v.detail),right=wing(1,v.detail)
  group.add(body.mesh(),left,right)
  const tail=new Shape()
  for(let j=-2;j<=2;j++){
    let last:Point=[0,-.39,0]
    for(let i=1;i<=23;i++){
      const t=i/23
      const end:Point=[j*t*.49+.31*Math.sin(5*t+j*.56)*t,-.39-t*(4-.51*Math.abs(j)),-.42*t]
      tail.spar(last,end,.121-.087*t,.11-.084*t,j%2?0xf8671a:0xf9a33b,0xffcf55,4)
      last=end
    }
    tail.spar(last,[last[0],last[1]-.29,last[2]],.11,.014,0xff8144,0xfff8a1)
  }
  const train=tail.mesh()
  train.material.onBeforeCompile=shader=>{
    shader.uniforms.t=v.clock
    shader.vertexShader='uniform float t;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed.x-=.17*position.y*sin(t*2.4+position.y*1.4);')
  }
  group.add(train)
  group.name='caldera-guardian'
  v.root.add(group)
  const sparks=v.dust(687,[0,-3,0],[3,5,2],0xffbe43,'ember',.51)
  group.add(sparks)
  return (closing:number)=>{
    const t=v.clock.value,flight=d.finished?1:d.progress===3?d.ride:0
    const takeoff=T.MathUtils.smootherstep(closing,.16,.88)
    const beat=.23+Math.sin(t*1.64+closing*7.9)*(.28+.26*flight)
    left.rotation.z=-beat;right.rotation.z=beat
    left.rotation.y=.22+.24*beat;right.rotation.y=-left.rotation.y
    const p=d.run.player
    group.position.set(p.x+1.68+.72*Math.sin(.68*t)-flight*1.23+takeoff*takeoff*2.3,
      3.73+.76*p.y+.27*Math.sin(1.81*t)-.7*flight+takeoff*2.89,-7.1+takeoff*2.7)
    group.rotation.set(-.22,.31+.17*Math.cos(.53*t),-.07+.17*takeoff)
    group.scale.setScalar(.63+.071*Math.min(3,d.progress)+.09*takeoff)
  }
}

export function caldera(v:Live){
  const r=random(365),rocks=new Shape()
  for(const x of [-1.1,6.6,10.5,17.8,25.3,34,39,47,54]){
    const h=5+r()*5
    v.stream([[x,h,-10],[x-.2,h*.76,-9.3],[x+.56,h*.55,-8.6],[x-.55,h*.22,-8],
      [x,-.51,-6.75],[x+1.22,-.5,-6.63]],.77+r()*.68,'lava',0xff972f,true)
    rocks.shell(x,-10,8,[[-1,2.35,0],[h*.61,1.32,0x351525],[h-.12,1.24,0x52202c],[h,1.34,0xaa3c28],[h,.05,0xff8b39]])
    for(const sign of [-1,1]){
      const a=x+sign*1.65
      rocks.spar([a,-1,-7],[a-sign*.45,h*.66,-7.9],.71,.36,0x180f1c,0x491b22,6)
      for(let i=0;i<5;i++){
        const y=i*.93-.2
        rocks.spar([a,y,-6.69],[a+.46*sign,y+.56,-6.9],.04,.012,0x9f322c,0xff7b20)
      }
    }
  }
  v.root.add(rocks.mesh())
  const lava=new T.Mesh(new T.PlaneGeometry(110,39).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{clock:v.clock,enabled:v.enabled,rise:v.rise},
    vertexShader:`varying vec2 p;
      void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:bayer+`
      uniform float clock,enabled,rise;
      varying vec2 p;
      void main(){
        vec2 uv=p+vec2(.23*clock,0.);
        float seam=sin(uv.x*1.76+sin(uv.y*3.1)+sin(uv.x*.78+clock*.3));
        float band=sin(uv.y*3.9+.61*seam+.44*sin(uv.x*2.36));
        float scale=sin(uv.y*17.+sin(uv.x*6.1)+band*2.);
        float f=abs(seam+band*.78+scale*.116)+.045*pattern();
        vec3 c=f<.056?vec3(1.,.81,.23):f<.17?vec3(.96,.35,.055):
          f<.34?vec3(.78,.18,.057):f<.48?vec3(.38,.1,.131):
          f<.68?vec3(.226,.084,.095):vec3(.132,.065,.09);
        if(p.y>6.)c*=.64;
        gl_FragColor=vec4(c,1.);
      }`
  }))
  lava.position.set(25,-.545,0)
  v.root.add(lava)
}
