import * as T from 'three'
import { random } from '../art'
import { Shape,tau,type Point } from '../obstacles/carving'
import type { Live } from '../live'
import type { Depths } from '../../game/depths'

// Both animal shaders use the same composition ramp on rotation.
const shortView='smoothstep(.59,1.,projectionMatrix[1][1]/projectionMatrix[0][0])'

// Both the dark skin and the individual luminous markings must flex around
// the same spine. Only the pectorals have the second, slower hinge.
const stroke=`
  uniform float clock;
  vec3 swim(vec3 p) {
    // Protect both flukes from the upper safe area as the short axis
    // becomes vertical. Only the ornamental singer adapts to the view.
    float wide=${shortView};
    float t=clock*1.54;
    float tail=1.-smoothstep(-3.2,1.,p.x);
    float fin=smoothstep(.82,1.62,abs(p.z))*smoothstep(-2.,-1.,p.x);
    p.y+=sin(t+.88*p.x)*(.06+.43*tail)+mix(.82,.46,wide)*tail*p.z;
    p.y+=fin*.29*sin(t*.77+.7+.6*p.x);
    p.z+=cos(t+.73*p.x)*tail*.21;
    p*=1.-.18*wide;
    p.y-=2.58*wide;
    return p;
  }`

// Rostrum to peduncle: x, height of spine, half-depth, half-beam.
const stations:Point4[]=[
  [2.94,.1,.01,.01],[2.88,.15,.29,.38],[2.65,.18,.58,.66],
  [2.24,.15,.79,.87],[1.68,.07,.98,.97],[1,0,1.04,1],
  [.31,-.05,1.02,.93],[-.36,-.06,.91,.8],[-1.1,-.03,.71,.62],
  [-1.85,.04,.49,.39],[-2.48,.17,.31,.22],[-3.2,.32,.12,.13]
]
type Point4=[number,number,number,number]
function skin(u:number,a:number,lift=0):Point{
  const i=Math.min(stations.length-2,Math.floor(u))
  const at=(j:number)=>T.MathUtils.lerp(stations[i][j],stations[i+1][j],u-i)
  return [at(0),at(1)+Math.cos(a)*(at(2)+lift),Math.sin(a)*(at(3)+lift)]
}

export function cetacean(v:Live){
  const r=random(5650),body=new Shape(),xyz:number[]=[],lights:number[]=[]
  const dot=(p:Point,l:number)=>{xyz.push(...p);lights.push(l)}
  const sides=20,end=stations.length-1
  for(let j=0;j<sides;j++){
    const a=tau*j/sides,b=a+tau/sides
    const h=Math.cos((a+b)*.5)
    const pigment=h>.9?0x2e5a77:h>.6?0x1b425e:h>-.1?0x0c213e:h>-.4?0x153353:h>-.8?0x24577b:0x3d7993
    for(let i=0;i<end;i++){
      body.face(pigment,skin(i,a),skin(i,b),skin(i+1,b),skin(i+1,a))
    }
  }
  // A broken crest, long pleats under the jaw and receding star clusters.
  const density=[.39,.68,1][v.detail]
  for(let i=0;i<v.effects.creature*.18;i++){
    const u=r()*end
    dot(skin(u,r()*tau,.018),.24+r()*.56)
  }
  for(const side of [-1,1]){
    // Interrupted streams curve back from the eye, leaving negative space
    // at the forehead. The pleats below use the same surface coordinates.
    for(let row=0;row<7;row++){
      for(let i=0;i<82*density;i++){
        const t=(i+r()*.6)/(82*density)
        if(Math.sin(31*t+.89*row)<-.51&&r()<.82)continue
        const a=.57+.156*row+.17*Math.sin(t*6+row*.45)+.04*r()
        dot(skin(2.61+.27*row+t*(8.14-.35*row),side*a,.022),.33+r()*.61)
      }
    }
    for(let row=0;row<10;row++){
      const count=(row===0?137:84)*density
      for(let i=0;i<count;i++){
        const t=(i+r()*.71)/count
        const a=row===0?.16+.12*Math.sin(9*t):1.56+.153*row+.3*t
        const u=row===0?t*end:.1+t*(10.7-.4*row)
        if(row>0&&Math.cos(t*24+row*.83)<-.6&&r()<.66)continue
        dot(skin(u,side*(a+.036*(r()-.5)),.025),row===0?.54+r()*.45:.35+r()*.54)
      }
    }
    for(let i=0;i<43;i++){
      const t=i/43
      dot(skin(t*3.36,side*(1.72+.21*Math.sin(t*3.14)),.027),.94)
    }
    body.spar([1.78,.021,side*.93],[1.78,.021,side*1.03],.133,.094,0x060f22,0x060f22,8)
    dot([1.78,.034,side*1.05],1.4)

    // Ruled fins taper from a folded leading edge to two swept flukes.
    for(const fluke of [false,true]){
      function blade(t:number,c:number):Point{
        const arch=Math.sin(Math.PI*t),w=(1-t)*.18+arch*(fluke?.49:.27)
        return fluke
          ?[-3.04-1.46*t+w*c,.29+.51*t+.18*arch+w*c*.38,side*1.92*t]
          :[1.19-1.99*t+w*c,-.31-1.23*t+.06*arch-.24*w*c,side*(.77+1.04*t+.15*arch)]
      }
      for(let i=0;i<10;i++){
        const a=i/10,b=(i+1)/10
        for(const k of [-1,0])body.face(k===0?0x32769a:0x1b4567,blade(a,k),blade(a,k+1),blade(b,k+1),blade(b,k))
      }
      for(let j=0;j<210*density;j++){
        const p=blade(r(),j%3===0?1:j%4===0?-1:2*r()-1)
        p[2]+=.03
        dot(p,j%3===0?.93:.24+r()*.58)
      }
    }
  }
  body.face(0x204663,[.2,.9,0],[-.78,1.22,0],[-.66,.87,0],[-1.29,.55,0])
  const whale=new T.Mesh(body.geometry(),new T.ShaderMaterial({
    uniforms:{clock:v.clock},vertexColors:true,side:T.DoubleSide,
    vertexShader:stroke+`
      varying vec3 rgb;
      void main(){
        rgb=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(swim(position),1.);
      }`,
    fragmentShader:`varying vec3 rgb;
      void main(){
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  }))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('gleam',new T.Float32BufferAttribute(lights,1))
  const mat=new T.ShaderMaterial({
    uniforms:{clock:v.clock,zoom:{value:1}},transparent:true,depthWrite:false,
    vertexShader:stroke+`
      attribute float gleam;
      varying vec4 ink;
      uniform float zoom;
      void main(){
        vec4 view=modelViewMatrix*vec4(swim(position),1.);
        gl_Position=projectionMatrix*view;
        ink=vec4(mix(vec3(.17,.62,.85),vec3(.83,1.,1.),gleam*gleam),gleam);
        if(gleam>1.)ink=vec4(1.,.85,.41,1.);
        gl_PointSize=max(1.,zoom*(.59+gleam*.87+step(1.,gleam)*1.15)*19./max(2.,-view.z));
      }`,
    fragmentShader:`varying vec4 ink;
      void main(){gl_FragColor=ink;}`
  })
  const marks=new T.Points(geo,mat),size=new T.Vector2()
  marks.onBeforeRender=r=>{
    r.getDrawingBufferSize(size)
    mat.uniforms.zoom.value=Math.min(size.x,size.y)/360
  }
  whale.add(marks)
  whale.name='tide-singer'
  whale.scale.setScalar(.84)
  v.root.add(whale)
  return whale
}

// Aflame at the apex, with violet pockets tucked behind each scallop.
// The carrier's crown remains fixed at local y=.73 in all poses.
function bell(cool:boolean,detail:number){
  const s=new Shape(),lobes=detail?12:8
  const [dark,base,fold,rib,bright,pearl]=cool
    ?[0x0c233c,0x16425b,0x225d78,0x2d899c,0x66b9c1,0xb4f2de]
    :[0x2e174e,0x573072,0x914492,0xbc63be,0xec99db,0xffdce7]
  const rim=(a:number,h:number,r:number):Point=>[r*Math.sin(a),h,r*Math.cos(a)]
  for(let j=0;j<lobes;j++){
    const a=tau*j/lobes,b=tau*(j+1)/lobes,m=(a+b)*.5
    const hot=Math.sin(m)<-.32
    for(const edge of [a,b]){
      const u=rim(edge,.73,.14),v=rim(m,.73,.14)
      const w=rim(edge,.56,.54),x=rim(m,.6,.57)
      const y=rim(edge,.29,.82),z=rim(m,.36,.9)
      const l=rim(edge,.09,.92),k=rim(m,-.055,1)
      const r=rim(m,.01,.998),p=rim(edge,.14,.921)
      s.face(hot?pearl:bright,[0,.73,0],u,v)
      s.face(hot?pearl:bright,u,v,x,w)
      s.face(hot?bright:rib,w,x,z)
      s.face(edge===a?rib:fold,w,z,y)
      s.face(edge===a?fold:base,y,z,r,p)
      s.face(hot?pearl:bright,l,p,r,k)
      s.face(dark,l,k,[0,.16,0])
    }
    const fringe=(t:number):Point=>[
      Math.sin(a)*(.92-.14*t)+.08*Math.sin(j+5*t)*t,
      .09-t*(1.36+.96*Math.cos(2.7*j)**2),Math.cos(a)*.92]
    for(let i=0;i<7;i++){
      const start=fringe(i/7),end=fringe((i+1)/7)
      const edge=(p:Point,w:number):Point=>[p[0]+w,p[1],p[2]]
      s.face(i<2?rib:i<5?fold:base,start,edge(start,.049-.005*i),edge(end,.044-.005*i),end)
    }
  }
  // Folded oral arms inside the fine filaments.
  for(let j=0;j<5;j++){
    const a=j*2.51,length=1.22+.72*Math.sin(j*3.75)**2
    const arm=(t:number,k:number):Point=>[
      .32*Math.sin(a+3*t)+k*.15*(1-t)*(.79+.29*Math.cos(t*23+a)),
      .1-length*t,.35*Math.cos(a+3*t)-.085*Math.abs(k)]
    for(let i=0;i<11;i++){
      const u=i/11,v=(i+1)/11
      for(const k of [-1,1])s.face(k<0?base:i%3?rib:fold,arm(u,k),arm(u,0),arm(v,0),arm(v,k))
    }
  }
  return s.geometry()
}

export function ocean(v:Live,d:Depths){
  const whale=cetacean(v)
  const material=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,uniforms:{clock:v.clock},
    vertexShader:`
      uniform float clock;
      varying vec3 rgb;
      void main(){
        vec3 p=position;
        float phase=clock*1.83;
        #ifdef USE_INSTANCING
          phase+=instanceMatrix[3].x;
        #endif
        float trail=max(0.,-p.y);
        p.xz*=1.+.078*sin(phase)*(1.-smoothstep(.1,.7,p.y));
        p.x+=trail*.17*sin(p.y*2.1+phase+p.z*1.4);
        p.z+=trail*.11*cos(phase+p.y+p.x);
        rgb=color;
        #ifdef USE_INSTANCING
          p.y+=.16*cos(phase);
          p=(instanceMatrix*vec4(p,1.)).xyz;
          // Only the large rose school shifts into the gap between calls.
          p.x-=1.75*${shortView}*step(1.,instanceMatrix[0].x);
          rgb*=.83;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 rgb;
      void main(){
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  })
  const rose=bell(false,v.detail)
  const ferry=new T.Mesh(rose,material)
  ferry.scale.set(.71,.42,.71)
  ferry.name='bell-ferry'
  v.root.add(ferry)
  const r=random(5651)
  // Keep the small blue school below unit scale and the rose school
  // above it. Neither adjustment applies to the uninstanced ferry.
  for(const cool of [false,true]){
    const school=cool
      ?[5.6,-3.5,11,17,18,26,36,37.5,46,52,53]
      :[-2.46,8.89,21.91,34.35,45.77]
    const bells=new T.InstancedMesh(cool?bell(true,0):rose,material,school.length)
    school.forEach((x,i)=>{
      const scale=cool?.27+r()*.47:1.08+r()*.25
      bells.setMatrixAt(i,new T.Matrix4().makeScale(scale,scale,scale).setPosition(
        x,cool?2+r()*5.9:2.58+r()*.67,-7.85-r()*(cool?3.4:.78)))
    })
    v.root.add(bells)
  }
  for(const x of [-.45,19,35,52]){
    v.stream([[x,7,-13],[x-4,5,-12],[x-3,2,-10],[x+1,.7,-9],[x+5,-1,-9]],.35,'aurora',0x379ba9)
  }
  return (closing:number)=>{
    const t=v.clock.value
    const p=d.run.player
    ferry.visible=d.airborne
    if(d.airborne){
      ferry.position.set(p.x,p.y-.31,p.z)
      const width=.71+.078*Math.sin(v.clock.value*5.4)
      ferry.scale.set(width,.42,width)
    }
    // On the last pair of calls, sound beside the bell, then lead the
    // moving rider. The whale is slaved to the flight, never its driver.
    const sing=d.airborne && d.progress>=2?Math.sin(d.ride*Math.PI):0
    const x=p.x+(d.finished?.44:d.airborne?2.76:2.2)
    whale.position.set(x+.48*sing+.65*Math.sin(t*.46)+closing*closing*4.15,
      5.99+p.y*.72-1.56*sing+.41*Math.cos(t*.51)+closing*1.06,-5.75+.86*Math.sin(t*.37))
    whale.rotation.set(.08,.08+.1*Math.sin(t*.62),-.055+.09*Math.sin(t*.71)+closing*.19-.31*sing)
  }
}
