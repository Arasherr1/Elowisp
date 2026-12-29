import * as T from 'three'
import { random } from '../../art'
import type { Live } from '../../live'
import { Shape, tau, type Point } from '../../obstacles/carving'
import type { EmberLight } from './director'

// The sun gate stands on the far bank. Only the guardian travels through it.
export const sunGate={x:50.5,y:8.75,z:-15.8,r:6} as const
const {x,y,z,r}=sunGate
const ink=0x211528,bronze=0x974130,gilt=0xe09243,lit=0xffcf70

function at(theta:number,radius:number,depth:number):Point{
  return [x+radius*Math.sin(theta),y+radius*Math.cos(theta),z+depth]
}

// A row of raised quills on each side of the crown, each built along its
// own curved spine. The outermost tips sit behind the scales of the arch.
function crest(s:Shape,side:number,tier:number){
  for(let i=0;i<7;i++){
    const a=.07+.079*i
    const quill=(u:number,v:number,depth:number):Point=>
      at(side*(a+u*(.22+.064*u)+v*.063*Math.sin(Math.PI*u)),
        7.12+(2.8-.21*i)*u-.4*u*u*u,.37-.68*u+depth)
    let spine=quill(0,0,0),left=spine,right=spine
    const n=4+tier
    for(let j=1;j<=n;j++){
      const u=j/n,m=quill(u,0,.23*Math.sin(Math.PI*u))
      const l=quill(u,-1,0),h=quill(u,1,0)
      s.face(j===n?gilt:0xac5935,left,spine,m,l)
      s.face(j===n?bronze:0x582334,spine,right,h,m)
      s.face(j===n?lit:gilt,left,l,quill(u,-.82,.07))
      if(tier>0&&j>=2&&j<n){
        s.face(0xffb457,m,quill(u+.08,-.96,.02),quill(u+.06,0,.27*Math.sin(Math.PI*u)))
        s.face(0x451b33,m,quill(u+.11,1,.01),quill(u+.08,0,.26*Math.sin(Math.PI*u)))
      }
      spine=m
      left=l
      right=h
    }
  }
}

// A faceted sun stone, set into a gilt socket. Split diamonds echo the
// pier markings. The crests on the cardinal stones carry longer spears.
function jewel(s:Shape,a:number,size:number){
  const lens=(depth:number,w:number,h:number,col:number)=>{
    const top=at(a,6.69+h*size,depth),bot=at(a,6.69-h*size,depth)
    const l=at(a-w*size,6.65,depth),q=at(a+w*size,6.65,depth)
    s.face(col,top,l,bot,q)
    return {top,bot,l,q}
  }
  lens(.6,.079,.72,ink)
  lens(.61,.068,.635,gilt)
  lens(.62,.054,.536,0x55192b)
  const {top,bot,l,q}=lens(.63,.041,.446,bronze)
  const cut=at(a-.007,6.78,.85)
  s.face(lit,top,cut,l)
  s.face(0xff7d25,top,q,cut)
  s.face(0x9e2331,l,cut,bot)
  s.face(0xe54217,q,bot,cut)
}

function arch(s:Shape,tier:number){
  for(const side of [-1,1])crest(s,side,tier)
  const count=tier===0?48:72
  for(let i=0;i<count;i++){
    const a=tau*i/count,b=tau*(i+1)/count,m=(a+b)*.5
    const strip=(radius:number,u:number,outer:number,v:number,c:number)=>{
      s.face(c,at(a,radius,u),at(b,radius,u),at(b,outer,v),at(a,outer,v))
    }
    strip(6,-.8,6,.38,0x6c2631)
    strip(6,.38,6.085,.47,lit)
    strip(6.085,.47,6.23,.3,bronze)
    strip(6.23,.3,7.15,.3,i%3?0x422134:0x301931)
    strip(7.15,.3,7.31,.5,gilt)
    strip(7.31,.5,7.47,.09,0x713239)
    strip(7.47,.09,7.47,-.82,ink)
    strip(6.29,.32,6.35,.32,gilt)
    strip(6.99,.32,7.055,.32,bronze)
    if(tier>0){
      strip(6.9,.33,6.94,.33,0xc37c41)
      s.face(ink,at(a,6.22,.36),at(a+.009,6.22,.36),at(a+.009,7.16,.36),at(a,7.16,.36))
    }
    if(i%(count/8)){
      const arrow=(v:number,h:number,d:number)=>at(m+v*(b-a),h,d)
      // Two chiselled vanes meet at the raised keel of each inscription.
      const keel=arrow(0,6.66,.44),toe=arrow(0,6.45,.43)
      s.face(0xbc6031,arrow(-.37,6.84,.39),toe,keel)
      s.face(0xec9847,arrow(.37,6.84,.39),keel,toe)
      if(tier>=2){
        if(i%3)s.face(lit,arrow(0,6.89,.42),arrow(-.095,6.79,.42),arrow(0,6.7,.42),arrow(.095,6.79,.42))
        else s.face(bronze,arrow(0,7,.42),arrow(-.048,6.74,.42),toe,arrow(.048,6.74,.42))
      }
    }
    if(i%(count/24)===0){
      const end=at(a,i%(count/8)?7.78:8.65,-.09)
      const spine=at(a,7.57,.32)
      s.face(0x8f4834,at(a-.079,7.3,.08),end,spine)
      s.face(0x461827,at(a+.079,7.3,.08),spine,end)
      if(tier===3)s.face(gilt,at(a-.04,7.43,.26),end,spine)
    }
  }
  for(let j=0;j<8;j++)jewel(s,j*tau/8,j===0?1.76:j%2?.83:1.19)
  for(const side of [-1,1]){
    // An eye above the topmost stone, with a forked flame escaping it.
    s.face(0xc56736,at(0,7.8,.41),at(.109*side,8.64,.31),at(.14*side,9.5,.18),at(.06*side,8.68,.43))
    s.face(0x9d3c33,at(0,7.75,.46),at(side*.061,8.84,.51),at(0,10.12,.23))
    s.face(lit,at(0,7.79,.49),at(side*.021,8.76,.55),at(0,10.12,.23))
  }
}

// Four independently seeded horizons fit in four bytes per column.
// The first ridge has the most haze. The last carries distant cypresses.
function horizons(tier:number){
  const n=[256,384,640,1024][tier],pixels=new Uint8Array(n*4)
  const tree=random(667),forest=new Float32Array(n)
  for(let i=0;i<n;i+=Math.max(1,Math.round(n*(.001+.012*tree())))){
    const h=(.037+.097*tree())*(.5+.48*Math.sin(i/n*22))
    const w=Math.ceil(n*h*.063)
    for(let j=-w;j<=w;j++){
      if(i+j<0||i+j>=n)continue
      const height=h*Math.max(0,1-Math.abs(j)/w)
      forest[i+j]=Math.max(forest[i+j],height)
    }
  }
  for(let layer=0;layer<4;layer++){
    const rand=random(51387+layer)
    const ridge=new Float32Array(n)
    for(let f=5;f<=n;f*=2){
      const poles=Float32Array.from({length:f+1},()=>rand()-.5)
      for(let i=0;i<n;i++){
        const j=f*i/n,k=Math.floor(j)
        ridge[i]+=Math.pow(4/f,.87)*(poles[k]+(poles[k+1]-poles[k])*(j-k))
      }
    }
    for(let i=0;i<n;i++){
      const u=Math.abs(i*2/n-1)
      const pine=layer===3?forest[i]:0
      const height=-.12-.225*layer+u*u*.67+ridge[i]*.42+pine
      pixels[i*4+layer]=Math.min(255,Math.max(0,Math.round(127.5*(height+1))))
    }
  }
  const map=new T.DataTexture(pixels,n,1)
  map.name='Four distant ridges'
  map.needsUpdate=true
  return map
}

// Depth writing gives the bird a real crossing. The head, shoulders, quills
// and streamers pass out of sight in order as each clears this plane.
const dawnView=`
  varying vec2 pos;
  uniform sampler2D ridges;
  uniform float portal,passage;
  vec3 sunrise(vec2 q){
    vec2 star=q-vec2(0.,.09);
    float d=length(star);
    vec3 honey=vec3(1.,.708,.373);
    vec3 sky=mix(honey,vec3(.208,.166,.374),smoothstep(.04,1.,q.y));
    float stripe=q.y*45.+sin(q.x*7.+q.y*15.)*.8;
    float cloud=sin(stripe)+.53*sin(1.6*stripe-4.*q.x)+.34*sin(11.*q.x+2.*stripe);
    float beam=sin(27.*star.x/(.8+abs(star.y)));
    sky+=vec3(.18,.111,.064)*step(1.14,cloud)*smoothstep(.19,.58,d);
    sky+=vec3(.086,.072,.054)*smoothstep(.74,1.,beam)*max(0.,q.y);
    sky=mix(sky,vec3(1.,.908,.61),1.-smoothstep(.156,.57,d));
    if(d<.173)sky=vec3(1.,.973,.769);
    if(abs(d-.205)<.006)sky=vec3(1.,.95,.65);
    vec4 cut=texture2D(ridges,vec2(q.x*.5+.5,.5))*2.-1.;
    if(q.y<cut.r)sky=mix(vec3(.76,.35,.32),honey,smoothstep(0.,.21,cut.r-q.y));
    if(q.y<cut.g)sky=mix(vec3(.5,.19,.315),vec3(.945,.486,.293),smoothstep(0.,.26,cut.g-q.y));
    if(q.y<cut.b)sky=mix(vec3(.3,.128,.277),vec3(.745,.347,.32),smoothstep(.0,.29,cut.b-q.y));
    if(q.y<cut.a)sky=vec3(.166,.104,.223);
    #if TIER>0
      if(q.y>cut.r&&q.y>.39){
        vec2 cell=vec2(15.,19.)*q;
        vec2 tile=floor(cell);
        vec2 fleck=.17+.66*fract(tile*vec2(.114,.442)+tile.yx*vec2(.412,.21)+tile.x*tile.y*.626);
        vec2 v=abs(fract(cell)-fleck);
        if(v.x+v.y<.061&&cloud<.25)sky+=vec3(.46,.4,.27);
      }
    #endif
    return floor(sky*26.+.5)/26.;
  }
  void main(){
    vec2 q=(floor(pos*GRID)+.5)/GRID;
    float radius=length(q);
    float a=atan(q.y,q.x);
    float rim=(1.-portal)*1.37-.27;
    float edge=radius-rim;
    if(edge<0.)discard;
    vec3 color=sunrise(q);
    float wave=abs(radius-1.28*passage);
    float foil=.5+.5*cos(a*18.-3.*portal+radius*6.);
    float fringe=max(1.-smoothstep(.045,.164,edge),smoothstep(.8,1.,radius));
    color=mix(color,vec3(.548,.186,.184),floor(8.*fringe)*.095);
    float crest=smoothstep(.89+.072*foil,.985,radius);
    if(crest>.32||edge<.038)color=vec3(1.,.723,.281);
    if(edge<.011||radius>.985)color=vec3(1.,.923,.57);
    float ripple=1.-smoothstep(.011,.117,wave);
    color+=vec3(.31,.28,.19)*smoothstep(.0,.09,passage)*floor(6.*ripple)/6.;
    gl_FragColor=vec4(color,1.);
  }`

export function portal(v:Live,s:Shape,power:EmberLight,tier:number){
  arch(s,tier)
  const screen=new T.Mesh(new T.CircleGeometry(r+.05,80),new T.ShaderMaterial({
    uniforms:{ridges:{value:horizons(tier)},portal:power.portal,passage:power.passage},
    defines:{GRID:[128,192,320,512][tier].toFixed(1),TIER:tier},
    vertexShader:`
      varying vec2 pos;
      uniform float portal;
      void main(){
        pos=uv*2.-1.;
        gl_Position=portal<=.001?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:dawnView
  }))
  screen.name='Dawn beyond the caldera'
  screen.position.set(x,y,z)
  v.root.add(screen)
}
