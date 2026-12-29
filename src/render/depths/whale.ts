import * as T from 'three'
import type { Live } from '../live'
import type { Depths } from '../../game/depths'
import { tau,type Point } from '../obstacles/carving'
import { whalePattern } from './mantle'

const {lerp,smoothstep:S}=T.MathUtils
const patterns=new Map<number,Uint8Array>()
// x, centre of the vertebral column, half-height, half-beam. The jaw
// starts broad, narrows behind the shoulders and rises to a thin wrist.
const stations=[
  [-3.33,.31,.071,.063],[-3.01,.26,.17,.145],[-2.49,.11,.24,.228],
  [-1.97,.04,.39,.353],[-1.28,-.051,.602,.519],[-.57,-.117,.799,.713],
  [.08,-.132,.98,.922],[.78,-.113,1.064,1.052],[1.36,-.066,1.026,1.05],
  [1.95,.004,.904,.959],[2.38,.045,.759,.817],[2.76,.039,.55,.619],
  [3.04,.013,.35,.478],[3.16,.029,.195,.332],[3.21,.07,.012,.028]
]
function profile(f:number,k:number){
  const last=stations.length-1
  const i=Math.min(last-1,Math.floor(f)),u=f-i
  const a=stations[Math.max(0,i-1)][k],b=stations[i][k]
  const c=stations[i+1][k],d=stations[Math.min(last,i+2)][k]
  return lerp(b,c,u*u*(3-2*u))+u*(1-u)*((1-u)*(c-a)-u*(d-b))*.5
}

function whaleMesh(tier:number){
  const xyz:number[]=[],st:number[]=[],tags:number[]=[],indices:number[]=[]
  function patch(part:number,n:number,m:number,point:(t:number,c:number)=>Point){
    const start=tags.length
    for(let j=0;j<=n;j++){
      const u=j/n
      for(let i=0;i<=m;i++){
        const w=i/m,p=point(u,w)
        tags.push(part)
        xyz.push(...p)
        if(part===0)st.push((p[0]+3.33)/6.54,Math.abs(w*2-1))
        else st.push(u,w)
        if(j<n && i<m){
          const a=start+j*(m+1)+i,b=a+m+1
          indices.push(a,b,a+1,a+1,b,b+1)
        }
      }
    }
  }
  patch(0,14*(tier+1),16+tier*6,(t,v)=>{
    const f=t*(stations.length-1),a=tau*v
    const jaw=Math.min(0,Math.cos(a))
    const breadth=1+.042*Math.sin(a*8)*S(f,10,12)
    return [profile(f,0),profile(f,1)+Math.cos(a)*profile(f,2),
      Math.sin(a)*profile(f,3)*(breadth-.12*jaw)]
  })
  // Dorsal fin with a curved trailing edge and a narrow double bevel.
  patch(3,7,10,(u,v)=>[
    -.84-.62*u+.49*(1-u)**2*Math.cos(tau*v),
    .35+.63*u+.07*Math.sin(Math.PI*u),.117*Math.sin(tau*v)*(1-u)])
  for(const sign of [-1,1]){
    // Flattened hydrofoils. Angle travels all the way around the section
    // to give both the leading edge and the underside actual volume.
    patch(1,10+tier*4,10+tier*2,(u,v)=>{
      const c=Math.cos(tau*v),s=Math.sin(tau*v),a=Math.sin(Math.PI*u)
      const w=.38*(1-u)+a*.248
      const dx=w*c*(1+.082*Math.sin(13*Math.PI*u))
      return [1.03-u*2.22+dx,-.342-1.36*u-.111*a+.09*s*(1-u)+.12*dx,
        sign*(.819+u*1.24+.237*a-.091*dx)]
    })
    patch(2,11+tier*4,10+tier*2,(u,v)=>{
      const a=Math.sin(Math.PI*u),c=Math.cos(tau*v)
      const w=.215*(1-u)+a*.489
      const curve=-3.27-1.16*u+.135*Math.sin(5.7*u)
      return [curve+w*c,.25+.27*u+.091*a+.12*(1-u)*Math.sin(tau*v)+.228*w*c,sign*1.82*u]
    })
  }
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  g.setAttribute('part',new T.Uint8BufferAttribute(tags,1))
  g.computeVertexNormals()
  return g
}

const stroke=`
  uniform float clock,power;
  attribute float part;
  varying vec2 st;
  varying vec3 viewNormal,eye;
  varying float surface;
  mat2 hinge(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  void main(){
    vec3 p=position,n=normal;
    float phase=clock*1.59+.48*sin(clock*.79);
    float wide=smoothstep(.59,1.,projectionMatrix[1][1]/projectionMatrix[0][0]);
    float tail=1.-smoothstep(-3.13,.85,p.x);
    if(part==1.){
      // Sweep from the shoulder joint. Left and right lag the bank.
      float dir=sign(p.z);
      mat2 fin=hinge(dir*(.14+.23*sin(.6*phase+.51*dir-uv.x*.9))*uv.x);
      vec2 pivot=vec2(-.34,dir*.82);
      p.yz=fin*(p.yz-pivot)+pivot;
      n.yz=fin*n.yz;
      tail=0.;
    }
    if(part==2.){
      mat2 flex=hinge(.28*cos(phase-2.46));
      p.xy=flex*(p.xy-vec2(-3.23,.25))+vec2(-3.23,.25);
      n.xy=flex*n.xy;
    }
    mat2 bank=hinge(tail*(-.68+.149*sin(phase-.88)));
    p.yz=bank*p.yz;
    n.yz=bank*n.yz;
    float drive=phase+.75*(part==1.?1.:p.x);
    float lift=(.41+.18*power)*tail;
    p.y+=sin(drive)*(.071+lift);
    p.z+=.217*tail*cos(.79*drive);
    mat2 tangent=hinge(lift*.69*cos(drive));
    n.xy=tangent*n.xy;
    p*=1.-.13*wide;
    p.y-=2.41*wide;
    st=uv;
    surface=part;
    viewNormal=normalMatrix*n;
    vec4 q=modelViewMatrix*vec4(p,1.);
    eye=-q.xyz;
    gl_Position=projectionMatrix*q;
  }`

const ink=`
  uniform sampler2D skin;
  uniform float clock,power,mist;
  varying vec2 st;
  varying vec3 viewNormal,eye;
  varying float surface;
  void main(){
    vec3 n=normalize(viewNormal);
    if(dot(n,eye)<0.)n=-n;
    float facing=dot(n,normalize(eye));
    float sun=dot(n,vec3(-.44,.79,.34));
    float gleam=.13+.47*power+.31*sin(st.x*13.-clock*2.36);
    vec3 c;
    if(surface<.5){
      vec4 paint=texture2D(skin,st);
      c=paint.rgb+vec3(.37,.61,.63)*paint.a*gleam;
      // An amber crescent, large pupil and tiny double catchlight. Lids
      // close on a slow beat. Reserved dark surrounds keep the eye legible.
      vec2 q=(st-vec2(.794,.492))*vec2(32.,17.5);
      q.y+=q.x*.12;
      float lid=1.-.94*smoothstep(.998,1.,sin(clock*.827-.6));
      q.y/=lid;
      float d=length(q);
      if(d<1.36)c=vec3(.053,.096,.19);
      if(d<.96)c=vec3(.77,.418,.157);
      if(d<.82)c=vec3(.993,.823,.473);
      if(length(q-vec2(.15,.14))<.656)c=vec3(.012,.047,.103);
      if(length(q-vec2(.41,.35))<.238)c=vec3(1.,1.,.92);
    }else{
      float margin=min(abs(st.y-.5),min(st.y,1.-st.y));
      float band=sin(28.*st.y+3.*st.x);
      float cell=floor(st.x*42.);
      float glow=step(.67,sin(cell*1.37+st.y*12.));
      c=mix(vec3(.064,.133,.268),vec3(.205,.433,.554),band>.31?.89:.58);
      if(margin<.096)c=mix(c,vec3(.56,.91,.94),margin<.043?.83:.33);
      if(margin>.095&&glow>.5&&band>.8)c+=vec3(.29,.43,.46)*(.68+gleam);
      if(surface>2.5)c*=.79;
    }
    c*=sun<-.12?.78:sun>.48?1.16:1.;
    if(facing<.25)c+=vec3(.119,.24,.272)*(facing<.149?1.:.48);
    gl_FragColor=vec4(mix(c,vec3(.037,.184,.242),mist),1.);
  }`

// Angle, path and scale are stage cues. The passenger never reads them.
// Each key gives route x, headroom, channel depth, heading, pitch and roll.
const songs=[
  [0,5.43,-8.68,-.171,-.03,.02],[4,5.93,-5.6,-.58,.158,-.24],
  [8,5.08,-6.4,.58,-.14,.17],[11,5.97,-6.24,.18,-.08,.08],
  [15,4.69,-10.88,.79,-.344,-.24],[19,5.32,-7.43,-.67,.13,.14],
  [24,7.29,-5.2,-.056,.087,-.135],[29,7.42,-4.75,-.31,.025,-.13],
  [33,6.01,-5.1,.57,-.173,.35],[36,7.01,-5.7,.18,.084,.11],
  [40,7.3,-3.86,-.38,.155,.25],[45,7.19,-5.44,.44,-.053,-.23],
  [50,7.28,-4.64,.09,.05,.04]
]

export function cetacean(v:Live,d:Depths){
  const {creature:tier,skinWidth:width}=v.effects
  if(!patterns.has(width))patterns.set(width,whalePattern(width))
  const skin=new T.DataTexture(patterns.get(width)!,width,width/2)
  skin.magFilter=skin.minFilter=T.NearestFilter
  skin.needsUpdate=true
  const power={value:0},mist={value:0}
  const whale=new T.Mesh(whaleMesh(tier),new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{skin:{value:skin},clock:v.clock,power,mist},
    vertexShader:stroke,fragmentShader:ink
  }))
  whale.name='tide-singer'
  whale.userData.beacon=true
  whale.userData.farewell=0
  v.root.add(whale)
  const pose=new Float32Array(6)
  return ()=>{
    const t=v.clock.value,p=d.run.player
    let i=0
    while(i<songs.length-2&&p.x>songs[i+1][0])i++
    const a=songs[i],b=songs[i+1],f=S(p.x,a[0],b[0])
    for(let k=1;k<6;k++)pose[k]=lerp(a[k],b[k],f)
    const ride=d.airborne?Math.sin(d.ride*Math.PI):0
    const shore=S(p.x,44,50)
    const hidden=S(-p.z,2.5,6.5)*(1-S(Math.abs(p.x-13),1.5,4))
    const age=whale.userData.farewell as number
    const arc=S(age,0,.61),gone=S(age,.44,1),turn=S(age,.18,.89)
    const bend=Math.sin(Math.PI*age)
    const x=p.x+2.25-1.72*shore+.53*Math.sin(.66*t)+.51*ride
    const height=pose[1]+.27*Math.cos(.61*t)-.71*ride
    const z=pose[2]+.52*Math.sin(t*.58)-hidden*5.4
    whale.position.set(x+3.15*arc-4.62*gone,height+1.26*bend-2.78*gone,z-14.19*turn)
    whale.rotation.set(pose[5]+.11*Math.sin(.57*t)+.47*bend,
      pose[3]+.14*Math.sin(.48*t)+2.24*turn,pose[4]+.054*Math.sin(.83*t)-.09*ride+.15*bend-.42*gone,'YXZ')
    whale.scale.setScalar(.95+.18*S(p.x,11,25)+.07*ride)
    power.value=.23+.12*d.progress+.23*ride+.12*(d.current?.pressure??0)+.37*bend
    mist.value=.43*S(-z,6,13)+.58*gone
  }
}
