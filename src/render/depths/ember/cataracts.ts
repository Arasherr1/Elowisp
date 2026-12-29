import * as T from 'three'
import { bayer,random } from '../../art'
import type { Live } from '../../live'
import { Shape,tau,type Point } from '../../obstacles/carving'
import type { EmberLight } from './director'

export type Impact={x:number,z:number,width:number}
type Vent={x:number,top:number,radius:number,lean:number,speed:number,streams:Point[][]}

// Weighted by the rock shelves. Paths start at an upper bowl or an actual
// point on another path. An outlet at -.53 is a mouth in the sea's flow map.
const vents:Vent[]=[
  {x:-2,top:8.8,radius:1.21,lean:-.76,speed:.8,streams:[
    [[-2,8.83,-13.4],[-1.8,8.62,-12.8],[-1.72,6,-12.43],[-.79,5.3,-11.96],[-.81,1,-11.5],[-1.28,-.53,-10.6]],
    [[-1.72,6,-12.43],[-2.31,5.4,-12.13],[-2.39,3.1,-11.94],[-1.92,.52,-11.4],[-1.84,-.53,-10.9]]
  ]},
  {x:8,top:5.36,radius:.75,lean:.92,speed:.69,streams:[
    [[8,5.39,-13.4],[7.71,5.19,-12.8],[7.36,3.33,-12.06],[8.9,2.1,-11.6],[8.99,.38,-11.4],[9.57,-.53,-10.2]]
  ]},
  {x:17.85,top:10.43,radius:1.48,lean:-1.3,speed:1.16,streams:[
    [[17.85,10.46,-13.4],[17.75,10.31,-12.65],[17.53,8.95,-12.4],[16.84,7.9,-12.1],[16.56,3.16,-11.51],[15.57,1.89,-11.12],[15.31,-.53,-10.65]],
    [[17.53,8.95,-12.4],[18.48,7.81,-12.37],[18.5,3.05,-11.94],[17.29,1.76,-11.42],[17.2,-.53,-10.54]],
    [[16.56,3.16,-11.51],[16.84,2.21,-11.41],[16.75,-.53,-10.63]]
  ]},
  {x:26.45,top:9.06,radius:1.01,lean:.59,speed:1.06,streams:[
    [[26.45,9.09,-13.4],[26.62,8.89,-12.7],[26.65,5.04,-12.25],[25.1,4.25,-11.86],[24.82,1.46,-11.26],[24.19,-.53,-10.31]],
    [[26.65,5.04,-12.25],[27.05,4.51,-12.21],[27.35,2.41,-11.86],[27.3,-.53,-10.86]]
  ]},
  {x:35.88,top:12.7,radius:1.62,lean:1.18,speed:.92,streams:[
    [[35.88,12.73,-13.4],[36.23,12.47,-12.42],[36.31,9.03,-12.22],[36.86,6.56,-12],[37.21,5.93,-11.78],[36.81,2.05,-11.11],[36.86,-.53,-10.52]],
    [[36.31,9.03,-12.22],[35.38,7.06,-12.04],[34.62,6.2,-11.96],[34.68,3.72,-11.63],[36.81,2.05,-11.11]],
    [[36.86,6.56,-12],[37.95,5.96,-11.99],[38.86,3.42,-11.57],[38.92,-.53,-10.76]]
  ]},
  {x:41,top:6.56,radius:1.16,lean:-.43,speed:.85,streams:[
    [[41,6.59,-13.4],[41.11,6.39,-12.8],[41.29,3.2,-12.13],[40.76,2.31,-11.74],[40.67,-.53,-10.72]],
    [[41.29,3.2,-12.13],[41.93,2.16,-11.93],[42.1,-.53,-10.77]]
  ]},
  {x:60.5,top:11.48,radius:1.53,lean:-.6,speed:1.08,streams:[
    [[60.5,11.51,-13.4],[60.17,11.27,-12.6],[60.01,9.24,-12.41],[59.12,7.53,-12.14],[58.94,5.03,-11.9],[59.8,4.38,-11.61],[59.74,-.53,-10.76]],
    [[60.01,9.24,-12.41],[61.15,7.34,-12.33],[60.84,4.9,-11.94],[59.8,4.38,-11.61]],
    [[59.8,4.38,-11.61],[60.76,3.85,-11.61],[60.89,-.53,-10.48]]
  ]}
]

// A broken column has an irregular cross section, a weathered shoulder,
// vertical glass seams and a thin fractured crown lit from below.
function shaft(s:Shape,r:()=>number,x:number,z:number,h:number,w:number,lean:number,inner:number){
  const collar=.62+r()*.21
  const profile=[[-.86,1.15],[h*collar,.89],[h-.18,1],[h,.78]]
  const sides=6,turn=tau*r(),slope=inner?r()*.41-.2:.036
  const base=Array.from({length:sides},()=>.78+.36*r())
  let prev:Point[]=[]
  for(const [k,[y,width]] of profile.entries()){
    const rim=base.map((f,j):Point=>{
      const a=turn+tau*j/sides,radius=width*w*f
      return [x+Math.cos(a)*radius+lean*(1-y/h),y+radius*Math.cos(a)*slope,z+Math.sin(a)*radius*.7]
    })
    if(k)for(let j=0;j<sides;j++){
      const l=(j+1)%sides,dir=Math.cos(turn+tau*(j+.5)/sides)
      const warm=inner*dir>.43
      const tint=k===3?(warm?0xb14c33:0x573444):warm?(k===2?0x632031:0x471c2d):
        dir>.22?0x2b192a:dir<-.57?0x171220:0x211425
      s.face(tint,prev[j],rim[j],rim[l],prev[l])
    }
    prev=rim
  }
  s.face(inner?0x794036:0x462739,...prev)
}

// A scalloped lava lip above the darker broken stone stays visible from
// below the summit. A gap at the front keeps the channel open.
function crown(s:Shape,[x,y,z]:Point,w:number){
  const rim=(j:number,scale:number,drop:number):Point=>{
    const a=tau*j/24,u=Math.cos(a),v=Math.sin(a)
    return [x+w*scale*u,y-.14*v-drop,z+w*.67*scale*v]
  }
  for(let j=0;j<24;j++){
    const a=rim(j,.81,.055),b=rim(j+1,.81,.055)
    const cut=.92+.085*Math.sin(j*2+x),reach=.46+.18*Math.cos(4*j+x)
    const c=rim(j+1,cut,.13),d=rim(j,cut,.13)
    s.face(j%3?0xce4a22:0x9d2b22,a,b,c,d)
    s.face(j%2?0x4e1a2c:0x63202a,d,c,rim(j+1,.88,reach),rim(j,.88,reach))
    if(j>=3&&j<9)continue
    const h=.06+.23*Math.sin(j*7+x)**2
    s.face(0x552234,d,c,rim(j+1,1.08,h),rim(j,1.08,h))
    s.face(j%2?0x2c1729:0x201423,rim(j,1.08,h),rim(j+1,1.08,h),
      rim(j+1,.97,reach+.29),rim(j,.97,reach+.29))
  }
}

function shelf(s:Shape,[x,y,z]:Point,w:number){
  const left:Point=[x-w,y-.16,z-.29],right:Point=[x+w,y-.12,z-.21]
  const back:Point=[x-.15*w,y+.14,z-2],tip:Point=[x+w*.13,y-1.58,z-1.6]
  const lip:Point=[x+.23*w,y-.06,z+.06]
  s.face(0x98302b,left,lip,right,back)
  s.face(0x4c1829,left,tip,lip)
  s.face(0x261b30,right,lip,tip)
  s.face(0x241a2d,left,back,tip)
  s.face(0x2d1c2d,right,back,tip)
}

const minerals=`
  varying vec3 point,rgb;
  uniform float pulse,fire;
  uniform sampler2D relief;
  void main(){
    vec2 q=point.xy+point.z*vec2(.35,.08);
    vec4 joint=texture2D(relief,q*vec2(.16,.065));
    vec4 cut=texture2D(relief,q*vec2(.53,.26)+joint.ga*.029);
    vec3 rock=rgb*(joint.g<.37?.74:joint.g<.61?1.:1.3);
    if(cut.r<.12)rock*=.59;
    if(joint.r<.095)rock*=.62;
    if(joint.r<.064&&cut.g>.47&&cut.a>.28){
      rock+=vec3(.28,.063,.012)*(.74+fire*.32+pulse);
    }
    float lip=1.-smoothstep(-.42,2.2,point.y);
    gl_FragColor=vec4(rock+vec3(.16,.037,.012)*lip,1.);
  }`

const strands=`
  uniform float clock,pulse,dawn,fire;
  uniform sampler2D relief;
  varying vec4 f;
  varying vec3 wing;
  vec3 molten(float h){
    return h<.15?vec3(.195,.065,.129):h<.28?vec3(.397,.083,.107):
      h<.45?vec3(.646,.121,.097):h<.57?vec3(.88,.221,.083):
      h<.74?vec3(.97,.341,.07):h<.86?vec3(1.,.549,.121):
      h<1.?vec3(1.,.743,.222):vec3(1.,.897,.526);
  }
  void main(){
    float heat;
    if(f.z<0.){
      float d=length(f.xy);
      vec4 ripple=texture2D(relief,f.xy*.21+vec2(f.w,-.027*clock));
      float wave=fract(2.93*d-.88*clock+ripple.g*.43);
      heat=.93-.78*d+.27*step(.63,wave)+.45*(ripple.g-.54);
      if(d>.98-.19*ripple.g)discard;
      if(f.z< -1.5)heat+=.34;
      else if(d>.51 && wave>.72)heat+=.28;
    }else{
      // Falling material accelerates on the way down. Narrow branches
      // move more slowly and carry oxidised streaks along their edges.
      float u=f.x,s=f.y,t=clock*f.z;
      vec2 grain=(floor(vec2(u,s)*DENSITY)+.5)/DENSITY;
      vec4 warp=texture2D(relief,grain*vec2(.075,.053)+vec2(f.w,-.066*t));
      float vein=grain.x+(warp.g-.5)*.21+.044*sin(grain.y*2.-t);
      vec4 shaft=texture2D(relief,vec2(vein*.34+f.w,grain.y*.077-.144*t));
      float rim=abs(vein);
      heat=.83-.48*rim+.45*(shaft.g-.47)+.28*(warp.g-.53);
      if(shaft.r<.129)heat+=.15;
      if(shaft.b<.21&&shaft.r>.16)heat-=.34;
      #if TIER > 0
        vec4 strand=texture2D(relief,vec2(vein*.82-.23,grain.y*.145-.123*t));
        heat+=.13*step(.61,strand.g)-.09*step(.74,strand.a);
        #if TIER > 1
          if(strand.r<.12&&strand.b<.28)heat-=.23;
        #endif
      #endif
      if(rim>.86)heat-=.12;
    }
    // Feather the far wall into wine-coloured haze under the wing span.
    // Keep the incandescent core on either side and at the impact.
    vec2 q=vec2(wing.x*.27,(wing.y+.21)*.49);
    float shade=(1.-smoothstep(.21,1.56,dot(q,q)))*(.88+.12*abs(f.x))*wing.z;
    vec3 lava=molten(heat+.082*fire+.094*pulse)*vec3(.96,.89+.076*dawn,.86+.19*dawn);
    gl_FragColor=vec4(mix(lava,vec3(.194,.067,.127),shade*.79),1.);
  }`

// One indexed batch for the cross sections of all channels and splash fans.
class Chutes{
  xyz:number[]=[]
  ids:number[]=[]
  flow:number[]=[]
  impacts:Impact[]=[]
  plumes:Point[]=[]

  bowl([x,y,z]:Point,w:number,source=false){
    const start=this.xyz.length/3
    this.xyz.push(x,y+.034,z)
    const flag=source?-2:-1
    this.flow.push(0,0,flag,x)
    for(let j=0;j<=20;j++){
      const a=j*tau/20,u=Math.cos(a),b=Math.sin(a)
      this.xyz.push(x+w*u,source?y-.14*b:y,z+w*.67*b)
      this.flow.push(u,b,flag,x)
      if(j)this.ids.push(start,start+j,start+j+1)
    }
  }

  spill(s:Shape,tier:number,vent:Vent,nodes:Point[],lane:number){
    const width=vent.radius*(lane===0?1:lane===1?.45:.255)
    const path=new T.CatmullRomCurve3(nodes.map(q=>new T.Vector3(...q)))
    const length=path.getLength(),segments=Math.ceil(length*(1.46+.42*tier))
    const cuts=lane===0?2+tier:2
    const rate=vent.speed*(1-.15*lane)
    const phase=vent.x*.73+lane*.96
    let left:Point|undefined,right:Point|undefined
    for(let i=0;i<=segments;i++){
      const t=i/segments,pt=path.getPointAt(t)
      const fan=.46+.16*(1-t)**6+.19*t**8+.061*Math.cos(phase+t*9)
      const w=fan*width
      const start=this.xyz.length/3
      for(let j=0;j<=cuts;j++){
        const u=2*j/cuts-1
        this.xyz.push(pt.x+u*w,pt.y,pt.z+w*(.26-.22*u*u))
        this.flow.push(u,length*(1.3*t-.43*t*t),rate,phase)
        if(i&&j){
          const k=start+j
          this.ids.push(k,k-1,k-cuts-1,k-1,k-cuts-2,k-cuts-1)
        }
      }
      // Entrained glass follows only the parts that hug the wall.
      const a:Point=[pt.x-w*.97,pt.y,pt.z-.014],b:Point=[pt.x+w*.97,pt.y,pt.z-.013]
      const bank=(q:Point,k:number):Point=>[q[0]+k*(width*.21+.05),q[1],q[2]-.29]
      if(left&&right&&t<.83){
        s.face(0x773029,left,bank(left,-1),bank(a,-1),a)
        s.face(0x4d172a,right,bank(right,1),bank(b,1),b)
      }
      left=a
      right=b
    }
    const end=nodes[nodes.length-1]
    if(end[1]<0){
      const [x,,z]=end
      this.impacts.push({x,z,width})
      this.bowl(end,width*1.34+.21)
    }
    this.plumes.push(end)
  }

  mesh(v:Live,tier:number,power:EmberLight,stone:T.Texture){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geo.setAttribute('flow',new T.Float32BufferAttribute(this.flow,4))
    geo.setIndex(this.ids)
    const body=new T.Mesh(geo,new T.ShaderMaterial({
      uniforms:{clock:v.clock,relief:{value:stone},pulse:power.pulse,dawn:power.dawn,fire:power.fire,bird:power.bird},
      defines:{TIER:tier,DENSITY:[8,12,18,27][tier].toFixed(1)},side:T.DoubleSide,
      vertexShader:`
        attribute vec4 flow;
        uniform vec3 bird;
        varying vec3 wing;
        varying vec4 f;
        void main(){
          f=flow;
          vec4 view=modelViewMatrix*vec4(position,1.);
          vec3 perch=(viewMatrix*vec4(bird,1.)).xyz;
          // Compare the falling stream and bird in the same view plane,
          // including when the camera banks or turns in the final shot.
          wing.xy=view.xy*(-perch.z/max(.1,-view.z))-perch.xy;
          wing.z=smoothstep(0.,1.5,perch.z-view.z);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:strands
    }))
    body.name='basalt-overflows'
    v.root.add(body)
  }
}

// Local emissions cycle around their source. The first quarter of each
// pool's plume is steam, followed by rising sparks and parabolic splash.
function fumaroles(v:Live,tier:number,sources:Point[]){
  const xyz:number[]=[],seed:number[]=[],r=random(16742)
  const n=[5,9,14,21][tier]
  for(const p of sources)for(let j=0;j<n;j++){
    xyz.push(p[0],p[1]+.02,p[2]+.16)
    seed.push(r(),r(),r(),j/n<.24?0:j/n<.53?1:2)
  }
  // Intermittent little boils on the exposed sea, kept away from the
  // landing stones, arrow teeth and the hidden flower.
  const range=random(16744)
  for(let i=0;i<18;i++){
    const x=3.3*i+range()*2,z=4.27+range()*3.2
    const lag=range()
    for(let j=0;j<2+tier;j++){
      xyz.push(x,-.525,z)
      seed.push(lag,range(),range(),j?3:4)
    }
  }
  // Wind catches sheets of vapour between the basins and the playable
  // banks. Keep their depth behind the spur to the hidden flower.
  if(tier>0)for(let i=0;i<26*tier;i++){
    xyz.push(range()*67-5,-.25,-9.1-range()*.9)
    seed.push(range(),range(),range(),5)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seed,4))
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius+=3
  const points=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{clock:v.clock,enabled:v.enabled,zoom:{value:1}},
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 seed;
      uniform float clock,enabled,zoom;
      varying vec4 tint;
      varying float steam;
      void main(){
        vec3 p=position;
        float u=fract(seed.x+clock*(.33+.12*seed.y)),w=seed.z;
        float k=seed.y*6.283,scale;
        steam=0.;
        if(seed.w>4.5){
          u=fract(seed.x+clock*.132);
          scale=44.+58.*u;
          p+=vec3(3.1*u,.27+1.73*w*u+.27*sin(k+u*6.),.41*w);
          tint=vec4(.56,.22,.235,.16);
          steam=2.;
        }else if(seed.w<.5){
          scale=31.+32.*u;
          p+=vec3(1.3*w-.65+.49*u*sin(k+u*2.),.26+2.51*u,1.52*w*u);
          tint=vec4(.766,.337,.233,.18);
          steam=1.;
        }else if(seed.w<1.5){
          scale=1.4+w;
          p+=vec3(.47*cos(k)+u*.65*sin(5.*u+k),u*(1.03+2.4*w),.64*u);
          tint=vec4(1.,.621,.179,.83);
        }else{
          u=seed.w<2.5?fract(seed.x+clock*(.83+w*.68)):min(1.,fract(seed.x+clock*.186)*5.7);
          scale=1.8+2.2*w;
          p+=vec3(cos(k)*u*1.79,u*(1.-u)*(.94+3.11*w),sin(k)*u*1.04);
          tint=vec4(1.,.73-.38*u,.137,.95);
          if(seed.w>3.5){
            p=position;
            scale=8.+15.*u;
            tint=vec4(1.,.435,.11,.9);
            steam=-1.;
          }
        }
        tint.a*=enabled*min(1.,7.*min(u,1.-u));
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=max(1.,scale*zoom*21./max(1.,-view.z));
      }`,
    fragmentShader:bayer+`
      varying vec4 tint;
      varying float steam;
      void main(){
        vec2 q=gl_PointCoord-.5;
        if(tint.a<.013)discard;
        if(steam>1.5)q.y*=2.41;
        if(steam<0.)q.y*=1.75;
        float d=dot(q,q);
        if(d>.22)discard;
        if(steam<0.){
          // A hot meniscus, burst centre and cooling ring.
          if(d<.13 && q.y>.03)discard;
          gl_FragColor=vec4(d<.13?vec3(.57,.106,.08):tint.rgb,tint.a);
        }else if(steam>.5){
          float a=.201-d+.035*sin(q.x*17.+q.y*9.)+.023*sin(q.y*21.-q.x*11.);
          if(a<.061*pattern())discard;
          gl_FragColor=vec4(tint.rgb,tint.a*(.27+.21*floor(12.*a)));
        }else gl_FragColor=tint;
      }`
  }))
  const size=new T.Vector2()
  points.onBeforeRender=r=>{
    r.getDrawingBufferSize(size)
    points.material.uniforms.zoom.value=Math.min(size.x,size.y)/360
  }
  points.name='Caldera spray'
  v.root.add(points)
}

export function cataracts(v:Live,tier:number,power:EmberLight,stone:T.Texture){
  const rock=new Shape(),falls=new Chutes()
  for(const [i,vent] of vents.entries()){
    const r=random(16775+i),{x,top,radius:w,lean,streams}=vent
    shaft(rock,r,x,-14.52,top-.33,w+1.14,lean,0)
    for(const side of [-1,1]){
      const rng=random(18314+i*2+side)
      for(let j=0;j<4+tier;j++){
        const shoulder=side*lean<0?1.02:.76
        shaft(rock,rng,x+side*(w*.61+.54+.35*j),-13.74+(j%2)*.74-rng()*.64,
          Math.min(top-.35,top*(.25+.74*rng())*shoulder+.35),.42+.65*rng(),.61*lean+side*rng(),-side)
      }
    }
    const throat:Point=[x,top,-13.78]
    crown(rock,throat,w*1.31)
    falls.bowl(throat,w*1.31,true)
    falls.plumes.push(throat)
    for(const [lane,nodes] of streams.entries()){
      falls.spill(rock,tier,vent,nodes,lane)
      if(lane===0){
        for(let j=2;j<nodes.length-1;j++){
          const node=nodes[j]
          if(Math.abs(node[0]-nodes[j+1][0])>.49){
            shelf(rock,node,w*1.02)
            falls.plumes.push(node)
          }
        }
      }
    }
  }
  const wall=new T.Mesh(rock.geometry(),new T.ShaderMaterial({
    uniforms:{relief:{value:stone},pulse:power.pulse,fire:power.fire},
    side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      varying vec3 point,rgb;
      void main(){
        point=position;
        rgb=pow(color,vec3(.45));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:minerals
  }))
  // Opaque fall supports, sea, far wall and sky follow the nearer islands.
  wall.renderOrder=37
  wall.name='Obsidian spillways'
  v.root.add(wall)
  falls.mesh(v,tier,power,stone)
  fumaroles(v,tier,falls.plumes)
  return falls.impacts
}
