import * as T from 'three'
import { random } from '../../art'
import { Shape, polar, tau, type Point } from '../../obstacles/carving'
import type { Live } from '../../live'
import type { Depths } from '../../../game/depths'
import type { EmberLight } from './director'
import { dais } from './flight'

// Chips, horizontal faults and vesicles are baked in the local stone grain.
// Kept separate from the moving light so the cuts never crawl over the slab.
function scoria(n:number){
  const field=new Uint8Array(n*n*4),rand=random(1537)
  const band=Float32Array.from({length:64},()=>rand())
  const pits=Float32Array.from({length:1024},()=>rand())
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n,y=j/n,k=4*(i+n*j)
    const ore=pits[(x*32|0)+32*(y*32|0)]
    const fold=y+.011*Math.sin(19*x+6*y)+.004*Math.cos(51*x-31*y)
    const b=band[Math.floor(fold*64+64)%64]
    const fault=Math.abs(Math.sin((x+fold*.74)*14.3+.35*Math.sin(17*y)+b*.13))
    field[k]=65+42*b+30*ore+20*rand()+(ore<.06?-32:0)
    field[k+1]=fault<.027?255:fault<.08?115:0
    field[k+2]=rand()<.048?192:0
    field[k+3]=255
  }
  return field
}

// Keep at most one immutable CPU tile. Switching Ultra back to Low releases
// the 512-square array. Each scene still disposes its own texture handle.
let grain:Uint8Array|undefined
function basalt(tier:number){
  const n=[64,128,256,512][tier]
  if(grain?.length!==n*n*4)grain=scoria(n)
  const map=new T.DataTexture(grain,n,n)
  map.name='Scoria inclusions'
  map.magFilter=T.NearestFilter
  map.minFilter=T.NearestMipmapNearestFilter
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

function stone(v:Live,power:EmberLight,tier:number){
  return new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{star:v.star,grain:{value:basalt(tier)},...power},
    vertexShader:`
      varying vec3 p,base;
      void main(){
        base=pow(color,vec3(.45455));
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float altar,pulse,dawn,fire;
      uniform sampler2D grain;
      uniform vec3 bird,star;
      varying vec3 p,base;
      void main(){
        vec3 g=texture2D(grain,(p.xy+vec2(.62,.88)*p.z)*.36).rgb;
        float ash=.5+g.r*1.15+g.b*.21;
        float heat=1.-smoothstep(-.52,.42,p.y);
        vec3 c=base*ash*(1.-.42*g.g);
        c+=vec3(.35,.084,.023)*heat*(.54+g.g);
        float starLight=1.-smoothstep(.25,2.35,distance(p,star));
        float glow=1.-smoothstep(.4,5.,distance(p,bird));
        float ring=1.-smoothstep(4.,7.,distance(p,vec3(50.5,6.,-4.)));
        float power=.19*starLight+.22*glow+.1*pulse+.075*dawn;
        c+=vec3(1.,.48,.17)*floor(power*26.)/26.;
        // Copper has a warm red base. Light the inlay in waves from the altar.
        float metal=smoothstep(.47,.82,base.r);
        float front=smoothstep(.11,.38,altar-.095*length(p.xy-vec2(50.5,4.3)));
        c=mix(c,base*vec3(1.23,1.48,1.35)+vec3(.24,.36,.14)*pulse,metal*(.17*fire+.83*ring*front));
        gl_FragColor=vec4(c,1.);
      }`
  })
}

const soot=0x1a1226, shale=0x392335, rim=0x875055, copper=0xb66939, coal=0x2c1a2e
const planar=(x:number,y:number,z:number,w:number,h:number):Point[]=>[
  [x-w,y,z-h],[x+w,y,z-h],[x+w,y,z+h],[x-w,y,z+h]
]
function join(s:Shape,lower:Point[],upper:Point[],tint:number){
  for(let j=0;j<4;j++){
    const i=(j+1)%4
    s.face(tint,lower[j],upper[j],upper[i],lower[i])
  }
}

function terrace(s:Shape,x:number,y:number,z:number,w:number,h:number,tier:number,i:number){
  const r=random(7422+i)
  const base=planar(x,y-.108,z,w,h)
  join(s,base,planar(x,-.83,z,w-.12,h-.12),soot)
  s.face(soot,...base)
  // Staggered paving with split chamfers. Edges meet the same dimensions as the floor.
  const rows=Math.ceil(h*2.2)
  for(let row=0;row<rows;row++){
    const cols=Math.ceil(w*1.57)+row%2
    for(let j=0;j<cols;j++){
      const a=x+w*((2*j+1)/cols-1),b=z+h*((2*row+1)/rows-1)
      const edge=planar(a,y-.068,b,w/cols-.007,h/rows-.007)
      const slab=planar(a,y,b,w/cols-.036,h/rows-.036)
      join(s,edge,slab,0x795253)
      s.face([0x523440,0x643b41,0x462d3c,0x54323b][Math.floor(r()*4)],...slab)
      const l=slab[3],size=.04+r()*.14
      if(r()<.46)s.face(coal,[l[0],y+.002,l[2]],[l[0]+size,y+.002,l[2]],[l[0]+size*.24,y+.002,l[2]-size])
    }
  }
  for(const side of [-1,1]){
    const b=z+side*(h-.125)
    s.face(copper,...planar(x,y+.006,b,w-.18,.025))
    for(let j=-w+.37;j<w-.12;j+=.49){
      const a=x+j
      s.face(rim,[a-.18,y+.008,b],[a,y+.008,b-side*.155],[a+.18,y+.008,b])
      s.face(soot,[a-.11,y+.011,b],[a,y+.011,b-side*.096],[a+.11,y+.011,b])
    }
    // The tall last island has two masonry courses and bundled supports.
    const count=Math.ceil(w*3.54)
    for(let j=0;j<count;j++){
      const a=x+w*((2*j+1)/count-1),c=z+side*(h-.08),radius=w/count*.99
      const depth=y-.24-r()*.19
      s.shell(a,c,6,[[-.79,radius*.8,0],[depth-.21,radius*.92,j%2?coal:shale],
        [depth-.17,radius*.96,i===4?copper:rim],[depth,radius*.88,soot],
        [y-.12,radius*1.15,rim],[y-.042,radius*.95,shale],[y-.042,0,0x764745]])
      if(side>0 && tier && y>.45 && j%3!==1){
        const u=a+(r()-.5)*.15,bottom=i===4?-.65+1.8*r():-.74
        s.shell(u,c+.19,5,[[bottom,.066,0],[depth-.32,.17,soot],[depth-.24,.21,0x65323a],
          [depth-.21,.21,j%2?rim:copper],[y-.18,.12,shale],[y-.15,0,soot]])
      }
      if(tier && j%2===0){
        const tip:Point=[a+r()*.13,depth-.36,c+side*.27]
        s.spar([a-.14,depth+.1,c+side*.27],tip,.062,.014,soot,0xa94239,4)
      }
    }
  }
  for(const side of [-1,1]){
    const a=x+side*w
    for(let j=0;j<7;j++){
      const b=z+(j-3)*h/3.6
      s.shell(a,b,5,[[-.74,.23,0],[y-.24,.31,shale],[y-.12,.21,0x86403b],[y-.095,0,0x442735]])
    }
  }
}

// Carved pillars repeat a split-diamond / wing motif around the caldera.
function column(s:Shape,x:number,z:number,y:number,w:number,cap=true){
  s.shell(x,z,8,[[-.7,w*1.3,0],[y-.83,w,coal],[y-.68,w*1.2,shale],[y-.63,w*1.19,copper],
    [y-.53,w*.92,soot],[y-.19,w,shale],[y-.13,w*1.31,rim],[y,w*1.25,shale],[y,0,cap?rim:coal]])
  for(const q of [-1,1]){
    const a=x+w*q*.53,b=z+w*.86
    s.spar([a,y-.88,b],[a,y-2.37,b],.068,.026,soot,rim,4)
    s.spar([a,y-.88,b],[x,y-1.24,z+w*1.04],.045,.06,copper,0xeb9541,4)
  }
  const front=z+w*1.056
  const lens=(a:number,r:number,c:number)=>s.face(c,[x,y-1.12,front+a],[x+r,y-1.4,front+a],
    [x,y-1.89,front+a],[x-r,y-1.4,front+a])
  lens(.01,w*.32,0x84413e)
  lens(.02,w*.21,soot)
  lens(.03,w*.113,cap?copper:0x593440)
  if(cap)s.ring(x,y+.01,z,w,.055,copper,12)
}

function geode(s:Shape,x:number,z:number,y:number,h:number,side:number,tier:number){
  const r=random(Math.round(x*887))
  for(let j=0;j<3+tier;j++){
    const a=x+side*j*h*.11,b=z+.25*Math.sin(j*2)
    const size=j?h*(.23+.46*r()):h
    const u=y+size,tip:Point=[a+side*.26*size,u,b]
    const left:Point=[a-.15*size,y,b],right:Point=[a+.15*size,y,b]
    const eye:Point=[a+side*.14*size,y+.65*size,b+.13*size]
    const heel:Point=[a,y-.14,b+.16*size]
    s.face(0x38172c,tip,left,right)
    s.face(0x84223c,tip,eye,left)
    s.face(0xf05828,eye,left,heel)
    s.face(0xd32d24,tip,eye,right)
    s.face(0x6c172f,eye,right,heel)
    s.spar(eye,tip,.017,.005,0xf34d1e,0xffb649,3)
  }
}

function wheel(s:Shape,tier:number){
  column(s,50.5,-3.26,dais,1.05)
  s.ring(50.5,dais+.02,-3.26,.85,.47,coal)
  // Twin fans of broken imperial feathers below the nave.
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const a=side*(.52+i*.36),h=1.1+.213*i,z=2.89
      const tip:Point=[49.5+a,h,z]
      const root:Point=[49.5+a*.62,3.18,z]
      const edge:Point=[root[0]+.29*side,3.18,z]
      const ridge:Point=[root[0]+.09*side,2.84,z+.18]
      s.face(0x583038,root,ridge,tip)
      s.face(0x30192d,edge,ridge,tip)
      s.face(0x906056,root,ridge,edge)
      s.spar(ridge,tip,.025,.008,rim,copper,4)
    }
  }
  const cx=50.5,cy=6.72,z=-7.6
  function at(a:number,r:number,d:number):Point{return [cx+r*Math.sin(a),cy+r*Math.cos(a),z+d]}
  for(let i=0;i<32;i++){
    const a=i*tau/32,b=(i+.937)*tau/32,c=(a+b)*.5
    const arm=i%4===0?1.34:i%2?.21:.53
    const face=(r:number,w:number,d:number,col:number)=>s.face(col,at(a,r,d),at(b,r,d),at(b,w,d),at(a,w,d))
    face(4.5,3.81,.22,i%2?shale:0x4d2d3e)
    face(4.56,4.44,.28,rim)
    face(4.4,4.35,.28,copper)
    face(3.87,3.76,.25,copper)
    face(3.6,3.54,.27,0xe0964b)
    s.face(soot,at(a,3.81,.22),at(b,3.81,.22),at(b,3.81,-.58),at(a,3.81,-.58))
    s.face(0x382338,at(a,4.5,.22),at(b,4.5,.22),at(b,4.5,-.58),at(a,4.5,-.58))
    s.face(0x482236,at(a,4.5,0),at(c,4.55+arm,-.19),at(b,4.5,0))
    s.face(i%2?rim:copper,at(a,4.48,.1),at(c,4.55+arm,-.19),at(c,4.46,.39))
    const top=at(c,4.39,.36),bot=at(c,3.87,.36)
    s.face(i%4?rim:0xffac4e,top,at(c-.044,4.13,.31),bot,at(c+.044,4.13,.31))
    if(tier>0){
      const needle=at(c,3.59,.3)
      s.face(copper,needle,at(c-.014,3.38,.28),at(c,3.42-arm*.31,.28),at(c+.014,3.38,.28))
    }
    // Gilded channels fan over the paving, never across the updraft.
    if(i%2===0){
      const d=tau*i/32
      const point=(r:number,ang:number)=>polar(cx,3.615,0,ang,r)
      s.face(copper,point(.71,d-.047),point(2.37,d-.008),point(2.37,d+.008),point(.71,d+.047))
      s.arc(cx,3.613,0,1.85,.037,d+.04,d+.34,copper)
    }
  }
}

export function sanctuary(v:Live,d:Depths,tier:number,power:EmberLight){
  const rock=stone(v,power,tier)
  for(const [i,b] of d.run.level.lands.entries()){
    const s=new Shape()
    terrace(s,b.x,b.y,b.z,b.w/2,b.d/2,tier,i)
    if(i===0){
      column(s,3,-7.7,3.75-1.25*.71,.78)
      column(s,-1.7,-5.3,4.24,.52,false)
      column(s,-.28,-5,1.35,.47,false)
      geode(s,-1.3,-3,-.2,1.21,-1,tier)
    }else if(i===1){
      // A split sanctuary with the flower route cut through the middle.
      for(const dir of [-1,1]){
        column(s,13+dir*3.38,-6,3.5,.58)
        geode(s,13+dir*2.92,-5,-.41,2.6,dir,tier)
        geode(s,13+dir*2.75,-2.77,.05,.84,dir,tier)
      }
    }else if(i===2){
      for(const side of [-1,1]){
        for(let j=0;j<4;j++)column(s,26+side*(3.65+j*.73),-6.8-j,2.8+j*1.8,.61,false)
        geode(s,26+side*2.49,-3.1,-.24,1.65,side,tier)
      }
    }else if(i===3){
      for(const side of [-1,1]){
        column(s,37+side*2.13,-7,3.8,.67)
        geode(s,37+side*2.13,-7,3.8,1.8,side,tier)
      }
    }else if(i===4){
      wheel(s,tier)
      for(const side of [-1,1]){
        column(s,50.5+side*4.78,-6.95,5.65,.84)
        geode(s,50.5+side*4.78,-6.95,5.65,1.21,side,tier)
      }
    }else geode(s,12,-8.8,.59,1,-1,tier)
    // The hearth count is repeated in the lintel. Each hanging tooth
    // ends below the lip, away from the star and the Stay marker.
    if(i<=4){
      const front=b.z+b.d*.5+.312
      const a=b.x,h=b.y
      for(let j=0;j<=(i%4);j++){
        const u=a+(j-(i%4)*.5)*.42
        const top:Point=[u,h-.04,front],tip:Point=[u,h-(i===4?2.29:.48),front+.05]
        for(const side of [-1,1]){
          const cheek:Point=[u+side*(i===4?.46:.18),h-.18,front]
          s.face(side===1?rim:shale,top,cheek,tip)
          s.spar(cheek,top,.026,.038,0x824035,copper,3)
          if(tier>0)s.spar(cheek,tip,.026,.014,0x743237,copper,3)
        }
      }
    }
    const mesh=new T.Mesh(s.geometry(),rock)
    mesh.name='Ash masonry '+i
    v.root.add(mesh)
  }
}
