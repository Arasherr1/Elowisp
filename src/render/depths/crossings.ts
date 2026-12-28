import * as T from 'three'
import type { Crossing,Depths } from '../../game/depths'
import { Shape,gold,sun,tau } from '../obstacles/carving'
import { bayer } from '../art'
import { Live } from '../live'

// Position samples, span width, sling phase and the collision bit come from
// Journey. No rebuilding the buffer when a valve, timer or light changes.
function deck(v:Live,d:Depths,s:Crossing,tint:number){
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
  for(const [i,q] of s.points.entries()){
    for(const edge of [-1,1]){
      xyz.push(q.x+(s.side?s.width*edge:0),q.y,q.z+(s.side?0:s.width*edge))
      uv.push(edge,i/(s.points.length-1))
    }
    const j=i*2
    if(i)indices.push(j-2,j-1,j+1,j-2,j+1,j)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const uniforms={clock:v.clock,power:{value:0},solid:{value:0},timeLeft:{value:1},sling:{value:0},
    tone:{value:new T.Color(tint).convertLinearToSRGB()}}
  const mat=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,defines:{STYLE:d.kind,RIDE:Number(s.lift)},
    vertexShader:`
      varying vec2 st;
      uniform float power,sling,solid;
      void main(){
        st=uv;
        vec3 p=position;
        float arc=sin(uv.y*3.14159);
        p.y+=.017;
        #if STYLE==1
          p.y-=(1.-power)*arc*2.;
          p.z+=sling*sin(3.14159*clamp((p.x-16.)/7.,0.,1.));
        #elif RIDE==0
          p.y-=(1.-power)*.52;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:bayer+`
      uniform float power,solid,timeLeft,clock;
      uniform vec3 tone;
      varying vec2 st;
      void main(){
        float u=st.x,a=abs(u), v=st.y;
        float seam=fract(13.*v), stripe=abs(fract(6.*v+.29*a)-.5);
        vec3 c;
        if(solid<.5){
          #if STYLE==3 && RIDE==0
            if(a<.91 && (seam>.28 || a<.58+seam))discard;
            c=vec3(1.,.55,.11);
          #else
            if((a<.945 && a>.025) || (seam<.48 && power<.04))discard;
            c=tone*(.37+.42*power);
          #endif
        }else{
          #if RIDE==1
            float thread=abs(u+.16*sin(13.*v-clock*2.));
            if(thread>.075 && abs(thread-.22)>.035 && abs(thread-.45)>.025)discard;
            c=tone*(.65+.33*step(.42,fract(6.*v-clock*.62)));
          #elif STYLE==0
            float bend=sin(v*14.-clock*2.+u*4.);
            float current=sin(24.*u+1.44*bend)+sin(54.*v-clock*6.+u*3.);
            float wake=abs(abs(u+.059*bend)-.49);
            c=mix(vec3(.07,.23,.48),tone,current<-.45?.26:current<1.3?.61:.85);
            if(wake<.047 && fract(v*3.-clock*.56)<.67)c=mix(c,vec3(.8,.96,1.),.56);
          #elif STYLE==1
            float knot=abs(fract(4.*u+v*12.)-.5);
            float knot2=abs(fract(-4.*u+v*12.)-.5);
            c=mix(vec3(.28,.044,.16),vec3(.99,.71,.74),min(knot,knot2)<.087?.79:.16);
            if(a>.63 && a<.7)c=tone;
            if(max(knot,knot2)<.115)c=vec3(1.,.89,.78);
            if(abs(a-.59)<.021)c=vec3(.78,.52,.61);
          #elif STYLE==3
            // Dark chords of quenched glass. Only the leading rim warms
            // up again, leaving the bright route arrows and fuse intact.
            vec2 q=floor(st*vec2(42.,186.));
            float chisel=fract(dot(q,vec2(.37,.28)));
            float joint=abs(fract(u*2.7+.1*sin(floor(v*13.)*3.2)+q.y*.01)-.5);
            float cut=min(joint,seam);
            c=cut<.055?vec3(.066,.034,.104):cut<.122?vec3(.52,.41,.46):vec3(.23,.2,.31);
            c+=vec3(.035,.026,.028)*floor(chisel*3.);
            if(cut<.05 && timeLeft<.34)c=mix(c,tone,.92-timeLeft);
          #else
            float cell=abs(fract(2.*u+.15*sin(21.*v))-.5);
            c=seam<.074||cell<.062?vec3(.09,.053,.107):vec3(.23,.195,.27);
            if(cell>.38)c+=.09;
            if(cell>.063 && cell<.109 && seam>.1)c+=vec3(.17,.14,.15);
            if(seam>.074 && seam<.146)c*=.69;
          #endif
          #if RIDE==0
            if(a>.91 || (a<.3 && stripe<.061))c=vec3(.85,.99,1.);
            if(a>.75 && a<.89)c=seam<.81 && v<=timeLeft?vec3(.98,.89,.58):vec3(.15,.11,.18);
          #endif
        }
        gl_FragColor=vec4(c,1.);
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name='span-'+s.index
  v.root.add(mesh)
  const controls=s.switches.map((q,j)=>{
    const plate=new Shape()
    plate.shell(0,0,10,[[0,.61,0],[.08,.6,0x241a33],[.116,.5,0x605368],[.13,.37,0x241a33]])
    plate.ring(0,.148,0,.58,.056,gold)
    for(let k=0;k<=j;k++){
      const x=(k-j*.5)*.22
      plate.face(sun,[x-.05,.16,-.24],[x+.05,.16,-.24],[x+.05,.16,.24],[x-.05,.16,.24])
    }
    const marker=plate.mesh()
    marker.position.copy(q)
    const flag=new Shape()
    for(const side of [-1,1])flag.spar([0,0,0],[side*.23,.25,0],.057,.057,gold,sun)
    const arrow=flag.mesh()
    marker.add(arrow)
    v.root.add(marker)
    return {marker,arrow}
  })
  // A suspended cross-member follows the exact lateral sway of the silk.
  // The visible rail is on the far side of the walkway, behind the player.
  let sling:T.Mesh|undefined
  if(d.kind===1 && s.index===1){
    const rail=new Shape(),q=s.points[12]
    for(const side of [-1,1]){
      const x=side*.63
      rail.spar([x,0,0],[0,2.06,0],.026,.014,0xff6084,0xffdbec,4)
      rail.spar([0,2.3,0],[x*2.6,8,-2],.02,.043,0xba2d5e,0xff9fbc,4)
    }
    for(let j=0;j<16;j++){
      const q=(a:number):[number,number,number]=>[.18*Math.cos(a),2.18+.18*Math.sin(a),0]
      rail.spar(q(tau*j/16),q(tau*(j+1)/16),.032,.032,0xfd829e,sun,4)
    }
    sling=rail.mesh()
    sling.position.set(q.x,q.y,q.z-s.width)
    v.root.add(sling)
  }
  let pad:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>|undefined
  if(s.lift){
    const q=s.launch
    const launch=new Shape()
    launch.shell(0,0,14,[[0,.86,0],[.11,.87,0x493059],[.14,.72,tint],[.23,.42,0xe8c9ff],[.23,.04,0x734599]])
    launch.star(0,.243,0,.42,0x301c43)
    for(let j=0;j<12;j++){
      const x=Math.sin(j*tau/12),z=Math.cos(j*tau/12)
      if(d.kind===2){
        launch.spar([x*.83,.1,z*.83],[x*.88,-.52,z*.88],.037,.025,0xbe7ef4,0xb9fefa,4)
        launch.spar([x*.88,-.52,z*.88],[x*.73,-.91,z*.73],.025,.008,0x628dc1,0xe6faff,4)
      }else launch.blade([.7*x,.14,.7*z],[x,.42,z],.089,.09,0xfd742a,0xffed97)
    }
    const disc=pad=launch.mesh()
    disc.position.copy(q)
    v.root.add(disc)
  }
  return ()=>{
    if(sling){
      sling.position.y=s.points[12].y-2*(1-s.pressure)
      sling.position.z=s.points[12].z-s.width+d.swing(19.5)
    }
    if(pad){
      pad.material.color.setHex(s.active?0xfff9f4:0x91768d)
      pad.scale.y=.62+s.pressure*.38+(s.active?.11*Math.sin(v.clock.value*3):0)
    }
    uniforms.power.value=s.pressure
    uniforms.solid.value=Number(s.active)
    uniforms.timeLeft.value=s.secured?1:s.remaining/s.duration
    uniforms.sling.value=s.index===1?d.swing(19.5):0
    for(let j=0;j<controls.length;j++){
      const {marker,arrow}=controls[j]
      arrow.visible=s.keys===j && d.current===s && d.friend.powers(s.wing)
      arrow.position.y=.44+.08*Math.sin(v.clock.value*3)
      marker.position.y=s.switches[j].y-(s.keys>j?.105:0)
      marker.material.color.setHex(s.keys>j?0x85ffd5:s.keys===j?0xffffff:0x898092)
    }
  }
}

export function crossings(v:Live,d:Depths,tint:number){
  const ticks=d.spans.map(s=>deck(v,d,s,tint))
  return ()=>{for(const tick of ticks)tick()}
}
