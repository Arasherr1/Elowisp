import * as T from 'three'
import { random } from '../art'
import type { Grove } from '../biomes/mesh'
import type { Live } from '../live'
import { Shape,tau,type Point } from '../obstacles/carving'

// Ribbons carry signed distance across the flow and arc length downstream.
// The last two attributes identify pools and break points at rock shelves.
// The springs and basins share one opaque draw in Luminous Caverns.
class Falls {
  private points:number[]=[]
  private flow:number[]=[]
  private index:number[]=[]
  private spray:number[]=[]
  private drops:Point[]=[]
  constructor(private v:Live){}

  basin([x,y,z]:Point,w:number,d:number,source=false){
    const base=this.points.length/3
    this.points.push(x,y,z)
    this.flow.push(0,0,source?2:1,x)
    for(let i=0;i<=20;i++){
      const a=i*tau/20,u=Math.cos(a),k=Math.sin(a),r=1+.05*Math.sin(a*5+x)
      this.points.push(x+u*w*r,source?y-.16*k:y,z+k*d*r)
      this.flow.push(u,k,source?2:1,x)
      if(i)this.index.push(base,base+i,base+i+1)
    }
  }

  // A horizontal outlet fans out, pinches over the lip and widens again
  // at each angled bank. The flanking bevel is cut from the same spine.
  pour(path:Point[],width:number,banks:Shape,turns:Point[],phase:number){
    const spline=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    const length=spline.getLength(),n=Math.ceil(length*(3+this.v.detail))
    let prev:Point[]=[]
    for(let i=0;i<=n;i++){
      const a=i/n,p=spline.getPointAt(a),v=spline.getTangentAt(a)
      let foam=0
      for(const [x,y,z] of turns){
        const d=(p.x-x)**2+(p.y-y)**2+(p.z-z)**2
        foam=Math.max(foam,1-d/.43)
      }
      const span=Math.hypot(v.x,v.y)
      // Keep an open, horizontal mouth where the emerging jet runs
      // nearly parallel to the pool. Blend to the fall's own cross section.
      const bend=T.MathUtils.smoothstep(a*length,.07,.86)
      const ax=span>.08?1-bend*(1+v.y/span):1,ay=span>.08?v.x/span*bend:0
      const w=width*(.4+.06*Math.sin(a*11+phase)+foam*.065+(1-a)**12*.17)
      const cut=(u:number,t:number):Point=>[p.x+ax*w*u,p.y+ay*w*u,p.z+t]
      const start=this.points.length/3
      for(const side of [-1,1]){
        this.points.push(...cut(side,0))
        this.flow.push(side,length*a,0,foam)
      }
      if(i)this.index.push(start-2,start-1,start,start,start-1,start+1)
      // Lateral exposed rock seams, broad on the undercut side.
      const next:Point[]=[]
      for(const sign of [-1,1]){
        const k=next.length
        const margin=(.16+.09*Math.cos(phase+3*length*a+sign))/width
        next.push(cut(sign*.79,-.067),cut(sign*(1+margin),-.14),cut(sign*(1.3+margin),-.75))
        if(!i)continue
        banks.face(0x284366,prev[k],prev[k+1],next[k+1],next[k])
        banks.face(0x101637,prev[k+1],prev[k+2],next[k+2],next[k+1])
      }
      // Seepage gathers under the sloping edges and breaks into drips.
      if(Math.abs(v.x)>.73 && i>5 && i%4===0){
        const lip=cut(-Math.sign(v.x),-.15)
        this.seep(banks,lip,.13+.47*Math.sin(i*7.82+phase)**2)
      }
      prev=next
    }
    for(const [x,y,z] of turns)this.spray.push(x,y,z)
  }

  seep(banks:Shape,[x,y,z]:Point,reach:number){
    const tip:Point=[x,y-reach,z+.039]
    banks.spar([x,y+.06,z],tip,.052,.014,0x27506b,0x5aa0bf,4)
    banks.face(0x94e0e8,[x,y,z+.064],[x+.035,y-.046,z+.065],tip)
    this.drops.push(tip)
  }

  add(){
    const v=this.v
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
    geo.setAttribute('flow',new T.Float32BufferAttribute(this.flow,4))
    geo.setIndex(this.index)
    const mesh=new T.Mesh(geo,new T.ShaderMaterial({
      uniforms:{clock:v.clock,rise:v.rise},side:T.DoubleSide,
      vertexShader:`
        attribute vec4 flow;
        varying vec4 f;
        varying vec3 p;
        void main(){
          f=flow;p=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec4 f;
        varying vec3 p;
        uniform float clock,rise;
        void main(){
          vec2 tile=floor(p.xy*vec2(15.,18.));
          float grain=fract(.73*tile.x+.41*tile.y+.071*tile.x*tile.y);
          ${springWater}
          gl_FragColor=vec4(c,1.);
        }`
    }))
    mesh.name='spring-overflows'
    v.root.add(mesh)
    const rng=random(5641),points:number[]=[],seed:number[]=[]
    const count=v.ultra?36:[5,12,21][v.detail]
    for(let i=0;i<this.spray.length;i+=3)for(let j=0;j<count;j++){
      points.push(this.spray[i],this.spray[i+1]+.04,this.spray[i+2]+.13)
      seed.push(rng(),rng(),rng())
    }
    for(const q of this.drops){
      points.push(...q)
      seed.push(rng(),rng(),-1)
    }
    const sparks=new T.BufferGeometry()
    sparks.setAttribute('position',new T.Float32BufferAttribute(points,3))
    sparks.setAttribute('seed',new T.Float32BufferAttribute(seed,3))
    v.root.add(new T.Points(sparks,new T.ShaderMaterial({
      uniforms:{clock:v.clock,enabled:v.enabled},
      vertexShader:`
        attribute vec3 seed;
        uniform float clock,enabled;
        varying float fade;
        void main(){
          vec3 q=position;
          float t=fract(seed.x+clock*(1.2+seed.y*.64));
          if(seed.z<0.){
            t=fract(seed.x+clock*(.75+.35*seed.y));
            q.y-=1.43*t*t;
          }else q+=vec3((seed.y-.5)*(.29+t*1.59),4.*t*(1.-t)*(.09+seed.z*.41),.25*t);
          fade=enabled*min(1.,6.*min(t,1.-t));
          vec4 view=modelViewMatrix*vec4(q,1.);
          gl_PointSize=clamp((.71+abs(seed.z))*36./max(1.,-view.z),1.,4.);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        varying float fade;
        void main(){
          if(fade<.21)discard;
          gl_FragColor=vec4(vec3(.64,.92,1.)*(.5+.46*fade),1.);
        }`
    })))
  }
}

const springWater=`
  vec3 c;
  if(f.z>.5){
    // Intermittent concentric breaks in a short, reflected tongue.
    vec2 u=f.xy;
    float d=length(u),a=sin(u.x*9.+u.y*4.+f.w+clock*.68);
    float crest=fract(2.6*d-.68*clock+a*.11);
    float broken=sin(floor(p.z*15.)*6.81+clock*2.6+f.w);
    float film=.71-d*.64+.16*broken+.11*a;
    if(f.z>1.5)film+=.18;
    c=film<.17?vec3(.089,.157,.329):film<.38?vec3(.114,.29,.51):
      film<.64?vec3(.18,.55,.72):vec3(.46,.84,.90);
    if((crest>.9&&a>-.14)||(abs(u.x)<.36&&broken>.68))
      c=mix(c,vec3(.71,.97,.99),.74);
    if(f.z<1.5 && d>.74+.08*a && broken<.45)discard;
  }else{
    // A succession of broken sheets drawing apart on each descent.
    vec2 flowCell=floor(f.xy*vec2(22.,13.));
    float s=flowCell.y/13.-clock*2.23;
    float side=f.x+.052*sin(s*2.8)+.039*sin(f.y*4.-clock);
    float core=1.-abs(side);
    float braid=sin(7.4*side+1.3*sin(s*1.19)+.44*sin(s*2.3));
    float streak=sin(14.*side+s*.72+.67*braid);
    float foam=f.w*(.48+grain*.87+.38*sin(s*4.1));
    float filament=sin(flowCell.x*1.79+sin(s*1.93)+.48*streak);
    float rush=sin(s*4.+sin(floor(flowCell.x*.5)));
    float film=.08+.38*core+.25*braid+.12*streak+.53*foam+.08*rise+.105*filament;
    if(filament>.68&&rush>.37)film+=.19;
    if(foam>.43&&grain>.71)film+=.39;
    c=film<.16?vec3(.094,.209,.36):film<.36?vec3(.12,.39,.55):
      film<.54?vec3(.18,.60,.73):film<.76?vec3(.39,.81,.88):vec3(.69,.93,.97);
    if(abs(side+.49+.12*sin(s*2.))<.065&&sin(s*3.)>-.36)c=vec3(.65,.93,.97);
    if(abs(side-.7+.10*cos(s*2.1))<.043&&sin(2.7*s+side*4.)>.12)c=vec3(.48,.78,.91);
    if(core<.07)c*=.72;
    if(core<.06&&grain<.21)discard;
  }
`

// Chisel a tilted neck out of a mass of fractured stone. The seams follow
// shared facet edges instead of floating in front of the cliff.
function outcrop(s:Shape,r:()=>number,x:number,z:number,top:number,w:number,d:number,lean:number){
  const rock=[0x0b1028,0x111939,0x18254b,0x263764]
  const bands=[0,.3+r()*.13,.58+r()*.16,.92,1]
  const base=Array.from({length:9},()=>.84+r()*.23)
  let previous:Point[]=[]
  for(const [i,t] of bands.entries()){
    const ring:Point[]=[]
    for(let j=0;j<9;j++){
      const a=tau*j/9+.24,flare=base[j]*(i===0?1.29:i===3?1.04:.89+.19*r())
      const y=-1+t*(top+1)
      ring.push([x+Math.cos(a)*w*flare+lean*(1-t),y+(i===4?0:(r()-.5)*.46),z+Math.sin(a)*d*flare])
    }
    if(i>0)for(let j=0;j<9;j++){
      const k=(j+1)%9
      const side=rock[(i+j*5)%4],under=rock[j%3]
      s.face(under,previous[j],previous[k],ring[k])
      s.face(i===4?rock[3]:side,previous[j],ring[j],ring[k])
      if(j===1 || j===3){
        const tint=[0x111a36,0x253766,0x3b547d]
        const [ax,ay,az]=previous[j],[bx,by,bz]=ring[j]
        const a:Point=[ax,ay,az+.03],b:Point=[bx,by,bz+.033]
        const m:Point=[ax*.28+bx*.72,ay*.28+by*.72,az*.28+bz*.72+.018]
        s.face(tint[(j+i)%3],a,m,[m[0]+.054,m[1],m[2]+.019],b)
        if(i===2 || i===3)s.face(tint[1],m,[m[0]+.09,m[1],m[2]],
          [(ring[k][0]+bx)*.5,by,(ring[k][2]+bz)*.5+.045])
      }
    }
    previous=ring
  }
  s.face(0x345179,...previous)
}

export function spring(v:Live,g:Grove){
  const r=random(5642),s=new Shape(),falls=new Falls(v)
  // Crest, shoulder and plunge have different handedness per spring.
  // The nursery spring sits behind the secret flower's bank.
  for(const [x,z,h,left,right,landing,upper,lower] of [
    [2.1,-9.3,8.6,-1.34,1.71,-1.84,.76,.38],
    [13,-13.2,8.8,1.69,-1.32,1.11,.66,.29],
    [25.8,-9.4,10,-1.18,1.86,-.79,.81,.46],
    [41,-11,10,1.89,-1.77,.97,.71,.25],
    [50.5,-9.4,11,-1.78,.95,-2.32,.64,.33]
  ]){
    outcrop(s,r,x,z,h,1.93,1.6,-left*.31)
    for(const sign of [-1,1]){
      outcrop(s,r,x+sign*1.56,z+.24,h*(sign*left>0?.88:.63),.84,.97,sign*.84)
      outcrop(s,r,x+sign*2.09,z+.58,h*(.27+.19*r()),.68,.83,sign*.57)
      // Sparse lateral mineral ridges bind lower feet into the surrounding bank.
      for(let j=0;j<4;j++){
        const a=x+sign*(1.47+.41*j),b=z+1.48-r()*.36,y=.37+r()*.82
        g.surface('stone',0x1d2850,[a,-.64,b],[a+sign*.87,-.64,b+.61],[a-sign*.58,y,b-.4])
        g.surface('stone',0x314070,[a,-.64,b],[a-sign*.58,y,b-.4],[a-.58*sign,-.64,b+.29])
      }
    }
    // A broken double vault. Offset the rear arch from the falls and
    // tuck the turquoise lichen into the lowest exposed steps.
    for(let k=0;k<=v.detail;k++){
      const side=k===1?-1:1,span=3.46+.58*k
      for(let j=0;j<13;j++){
        const arch=(t:number,depth:number,thick:number):Point=>{
          const a=.21+t*2.75
          return [x+side*span+Math.cos(a)*(span+thick),h*(.28+.21*k)+Math.sin(a)*(3.3+thick),
            z-2.3-1.41*k+depth]
        }
        const a=j/13,b=(j+1)/13
        const drop=.15+.46*Math.cos(j*8+x)**2
        const u=arch(a,0,0),w=arch(b,0,0),q=arch(a,-.25,1.54),e=arch(b,-.25,1.54)
        g.surface('stone',k?0x162043:0x1a2b55,u,w,e,q)
        g.surface('stone',0x0a1432,u,w,arch(b,-.87,0),arch(a,-.87,0))
        g.surface('stone',k?0x172f51:0x255171,u,w,arch(b,.07,.13),arch(a,.07,.13))
        if(j<2||j>11)continue
        g.face(0x142c53,u,w,[u[0]-.14,u[1]-drop,u[2]+.063])
        if(j%3)g.face(0x367795,u,arch((a+b)*.5,.06,0),[u[0],u[1]-drop*.59,u[2]+.053])
      }
    }
    const source:Point=[x,h+.16,z+1.22]
    s.shell(x,z+.63,10,[[h-.49,1.12,0],[h-.18,1.48,0x152342],[h-.074,1.45,0x2a5574],[h,1.31,0x4e90a5],[h,.08,0x214861]])
    const a:Point=[x+left,h*upper,z+2.11],b:Point=[x+right,h*lower,z+2.58]
    const plunge:Point=[x+landing,-.532,z+3.2]
    falls.basin(source,1.24,.97,true)
    falls.pour([
      [x,h+.075,z+1.93],[x+left*.29,h-.23,z+2.14],[a[0],a[1]+.61,a[2]-.12],a,
      [a[0]*.78+b[0]*.22,a[1]-.54,a[2]+.21],[b[0],b[1]+.75,b[2]-.12],b,
      [b[0]*.71+plunge[0]*.29,b[1]-.57,b[2]+.12],
      [plunge[0],.41,plunge[2]-.17],plunge
    ],1.04+.22*r(),s,[a,b,plunge],x)
    for(const [u,y,k] of [a,b]){
      // A broken ledge on the *outside* of each bend. The root buries
      // into the massif, leaving the front of the chute uninterrupted.
      const side=Math.sign(u-x)
      const point=(off:number,dy:number,depth:number):Point=>[u+side*off,y+dy,k+depth]
      const lip=[point(-.7,-.27,-.42),point(.13,-.12,-.29),point(.71,-.08,-.11),
        point(1.01,-.11,-.23),point(1.14,-.18,-.69)]
      const back=point(-.68,.03,-1.9),foot=point(-.31,-1.64,-1.42)
      for(let j=1;j<lip.length;j++){
        const p=lip[j-1],q=lip[j]
        const corner=point(.74,-.49,-.56)
        s.face(j===3?0x4f7faa:0x315584,back,p,q)
        s.face(j%2?0x19284e:0x26386c,p,q,corner)
        s.face(0x111c37,p,corner,foot)
        if(j>1)s.spar(p,q,.042,.019,0x225679,j===4?0x46829a:0x9de8eb,4)
      }
      s.face(0x152044,lip[4],back,foot)
      for(let i=0;i<2+v.detail;i++){
        falls.seep(s,point(.58+.126*i,-.17,-.22),.18+.77*Math.cos(u*4+i)**2)
      }
    }
    // Spillage from the lower shelf hits its own pool alongside the jet.
    const hand=Math.sign(right)
    const lip:Point=[b[0]+hand*.69,b[1]-.085,b[2]-.12]
    const reach:Point=[lip[0]+hand*.42,-.54,lip[2]+.39]
    falls.pour([lip,[reach[0]-.12*hand,lip[1]-.17,lip[2]+.18],
      [reach[0],lip[1]-.57,lip[2]+.27],reach],.42,s,[reach],x+7)
    falls.basin(reach,.85,.78)
    g.bed?.reflect(reach[0],reach[2]+.87,.66,2,207)
    if(v.detail){
      // Break the bare cliff face with nested ribs and mineral joints.
      for(let j=0;j<12;j++){
        const sign=j%2?-1:1,px=x+sign*(.79+.46*Math.sin(j*5))
        const y=.6+j*h*.057,pz=z+1.41
        const a:Point=[px,y,pz],b:Point=[px+sign*.69,y-.12,pz+.29]
        const c:Point=[px+sign*.95,y-.24,pz+.16],e:Point=[px+sign*.41,y-.66,pz+.14]
        s.face(0x1a3656,a,b,e)
        s.face(0x142044,e,c,b)
        s.face(j%3?0x345782:0x3f7b93,a,b,c,[px+sign*.58,y-.11,pz-.61])
        if(j%3===0)s.spar(a,b,.043,.018,0x20496a,0x5596a9,4)
      }
    }
    falls.basin(plunge,1.71,x===13?.78:1.12)
    g.bed?.reflect(plunge[0],plunge[2],2.49,3.1,105)
    g.bed?.reflect(plunge[0],plunge[2]+1.31,.59,2.67,222)
  }
  const cliff=s.mesh()
  cliff.userData.surface='stone'
  v.root.add(cliff)
  falls.add()
}
