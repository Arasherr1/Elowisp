import * as T from 'three'
import { random } from '../art'
import type { Live } from '../live'
import { Shape,tau,type Point } from '../obstacles/carving'

function between(a:Point,b:Point,t:number):Point{
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
}

// Branch to branch. Each fan of spokes runs out to the same four
// anchored sides as its connecting threads. No hanging target rings.
// A shattered bobbin surrounds each loom. Two tapered stone rails cradle
// the silk, with their missing segments facing different chambers.
function reliquary(out:Shape,center:Point,w:number,h:number,index:number){
  const [x,y,z]=center
  const point=(a:number,s:number,k:number):Point=>[
    x+w*Math.cos(a)*s,y+h*Math.sin(a)*s,z-1.7+k+.44*Math.sin(a+.6)]
  for(let i=0;i<54;i++){
    const a=tau*i/54,b=tau*(i+.953)/54
    if(Math.sin(2*a+index*1.4)>.76||Math.cos(7*a+index)>.91)continue
    const inner=.956+.022*Math.sin(5*a)
    out.face(0x411633,point(a,inner,0),point(b,inner,0),point(b,1.11,0),point(a,1.11,0))
    out.face(0x260d26,point(a,inner,0),point(b,inner,0),point(b,inner,-.42),point(a,inner,-.42))
    out.face(0x792744,point(a,inner,0),point(b,inner,0),point(b,inner+.016,.023),point(a,inner+.016,.023))
    out.face(0x69183a,point(a,1.06,.018),point(b,1.06,.018),point(b,1.09,.029),point(a,1.09,.029))
    if(i%3===0)out.face(0xbb5068,point(a,1.028,.037),point((a+b)*.5,1.06,.05),
      point(b,1.028,.037),point((a+b)*.5,1,.05))
  }
}
export function loom(v:Live){
  const xyz:number[]=[],thread:number[]=[]
  const bark=new Shape(),stones=new Shape()
  const detail=v.ultra?3:v.detail
  function pearl(p:Point,size:number,t:number){
    const [x,y,z]=p
    // Facet glints use the same deformation as the suspended threads.
    const points:Point[]=[[x,y+size,z],[x-size*.74,y,z],[x,y-size*1.47,z],[x+size*.74,y,z]]
    for(let i=0;i<4;i++){
      xyz.push(...points[i],...points[(i+1)%4],x,y-size*.21,z+size)
      const c=[1.29,.78,.55,.91][i]
      thread.push(c,t,c,t,c,t)
    }
  }
  function cord(a:Point,b:Point,w:number,light:number,u:number,end=u){
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    const x=-Math.sin(angle)*w,y=Math.cos(angle)*w
    for(const [p,t] of [[a,-1],[b,-1],[b,1],[b,1],[a,1],[a,-1]] as const){
      xyz.push(p[0]+x*t,p[1]+y*t,p[2])
      thread.push(light,p===a?u:end)
    }
  }

  // Asymmetric placement leaves pockets of open sky between galleries.
  const galleries=[
    [2.54,5.64,-8,5.88,5.2,-.92],[13.7,6.33,-12.3,4.34,4.9,.91],
    [26.43,6.31,-8.54,7,5.45,-.86],[38.4,5.43,-9,3.53,3.72,.53],[49,6.78,-8.5,6.39,5.4,-.83]
  ]
  for(const [index,[x,y,z,w,h,offset]] of galleries.entries()){
    const r=random(5630+index)
    const center:Point=[x,y,z]
    const anchors:Point[]=[]
    reliquary(stones,center,w,h,index)
    const hero=w>5
    const count=hero?28:20
    for(const side of [1,-1]){
      const foot:Point=[x+side*(w+.81),-.9,z-1.45]
      const knee:Point=[foot[0]+side*.44,y-.35,z-.78]
      const high:Point=[x+side*w*.88,y+h+.51,z-1.69]
      bark.spar(foot,knee,.72,.49,0x130915,0x2a1021)
      bark.spar(knee,high,.52,.34,0x200d17,0x361528)
      bark.spar(high,[high[0]-side*.77,17,z-2.6],.39,.88,0x170b17,0x2b0f1d)
      anchors.push(knee,high)
      // Coiling bark, split at the knee, bound together with short silk lashings.
      for(let j=0;j<3;j++){
        let prev=foot
        for(let k=1;k<=12;k++){
          const a=k*.71+j*tau/3
          const q=k<=6?between(foot,knee,k/6):between(knee,high,(k-6)/6)
          q[0]+=.73*Math.cos(a)
          q[2]+=.62*Math.sin(a)
          bark.spar(prev,q,.28-k*.012,.27-k*.012,0x220e23,0x551635,4)
          if(k===4||k===9){
            const tip:Point=[q[0]-side*(.71+j*.52),q[1]+.52,q[2]+.82]
            bark.spar(q,tip,.23,.081,0x361029,0x842241)
            const end:Point=[tip[0]-.14*side,tip[1]-1.21-.21*j,tip[2]]
            cord(tip,end,.019,.51,1)
            pearl(end,.081+j*.031,1)
          }
          prev=q
        }
      }
    }
    // Insert tie points on the bent perimeter cables, then draw the web
    // toward these fixed positions. The first hub is high and off centre.
    const tips:Point[]=[]
    for(let i=0;i<count;i++){
      const a=tau*i/count+.052
      const span=1+.073*Math.cos(3*a+offset)+.038*Math.sin(5*a)
      const p:Point=[x+w*span*Math.cos(a)+offset,y+h*span*Math.sin(a)-.51,z-.74-.38*Math.sin(2*a)]
      tips.push(p)
      // Only the load-bearing threads reach the hollow centre.
      if(i%4===0){
        const inner=between(center,p,.041),bend=between(center,p,.28)
        cord(inner,bend,.041,.94,.041,.28)
        cord(bend,p,.041,.67,.28,1)
        const corner=anchors[(Math.cos(a)<0?2:0)+Number(Math.sin(a)>.27)]
        cord(p,corner,.036,.55,1,1.13)
      }else cord(between(center,p,.115),p,.022,.38,.115,1)
      if(i%4===1){
        const a=between(center,p,.26),k=between(center,p,.421),b=between(center,p,.67)
        k[0]+=.077;k[2]+=.062
        cord(a,k,.014,.57,.26,.421)
        cord(k,b,.016,.63,.421,.67)
      }
    }
    const rings=[.115,.168,.26,.39,.53,.67,.763,.89,1]
    for(let i=0;i<count;i++){
      const a=tips[i],b=tips[(i+1)%count]
      for(const t of rings){
        const braid=t===.168||t===.67
        if(!braid && t<1 && r()<.105)continue
        const p=between(center,a,t),q=between(center,b,t)
        const k=between(p,q,.44+r()*.18)
        k[1]-=t*(.09+.13*r())
        const strength=braid?.71:t===1?.46:.29+r()*.16
        if(v.detail===0&&t===.763)continue
        const width=braid?.064:t===1?.031:.019
        cord(p,k,width,strength,t)
        cord(k,q,width,strength,t)
        if(braid){
          // A crossing half-turn and a fleck on the most exposed knot.
          const over=between(k,center,.055)
          over[2]+=.029
          cord(p,over,.028,.97,t)
          cord(over,q,.027,.86,t)
          if(i%3===0)cord(p,[p[0]+.048,p[1]-.097,p[2]+.04],.057,.99,t)
        }
        if(t===.39 && i%5===0)cord(k,between(k,center,.072),.041,.81,t)
        if((braid&&i%4===1)||(t===.53&&i%5===0)){
          const tip:Point=[k[0]+.037,k[1]-(.09+.31*t),k[2]+.017]
          cord(k,tip,.012,.76,t)
          pearl(tip,.062+t*.082,t)
        }
        if(detail>0&&t>.45&&i%2===1){
          const sag:Point=[k[0]+.061,k[1]-.12-.038*(i%5),k[2]+.021]
          cord(p,sag,.013,.37,t)
          cord(sag,q,.013,.51,t)
          if(detail>1)pearl(sag,.062,t)
          if(detail>2)cord(k,sag,.011,.33,t)
        }
      }
    }
    for(let i=0;i<count;i+=4){
      const p=between(center,tips[i],.041)
      const q=between(center,tips[(i+4)%count],.041)
      cord(p,q,.036,.79,.041)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('thread',new T.Float32BufferAttribute(thread,2))
  const lace=new T.Mesh(geo,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{clock:v.clock,rise:v.rise},
    vertexShader:`
      attribute vec2 thread;
      uniform float clock,rise;
      varying float light;
      void main(){
        float glint=smoothstep(.72,1.,sin(thread.y*9.-clock*1.31+position.x*.32));
        vec3 q=position;
        // A shallow travelling bow. Taper it to zero at the load ties.
        float bow=1.-smoothstep(.36,1.,thread.y);
        q.z+=.15*bow*sin(clock*1.65+q.x*.74);
        q.y+=.079*bow*sin(clock*1.35+q.x*.54+q.y*.17);
        light=thread.x*(.69+.12*rise+.25*glint);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`varying float light;
      void main(){
        vec3 c=mix(vec3(.25,.053,.121),vec3(.94,.36,.47),min(1.,light*1.45));
        c=mix(c,vec3(1.,.89,.91),smoothstep(.41,1.,light));
        gl_FragColor=vec4(c,1.);
      }`
  }))
  const roots=bark.mesh(),spool=stones.mesh()
  roots.userData.surface='bark'
  spool.userData.surface='carved'
  lace.name='silk-canopy'
  v.root.add(lace,roots,spool)
}

// Folded, tapered filaments. Rails share the tangent of each joint,
// keeping a continuous silhouette through the bends.
function shoot(s:Shape,points:Point[],radii:number[],colors:number[]){
  const rails=points.map(([x,y,z],i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    const dx=-Math.sin(angle)*radii[i],dy=Math.cos(angle)*radii[i]
    return [[x-dx,y-dy,z],[x+dx,y+dy,z]] as [Point,Point]
  })
  for(let i=1;i<rails.length;i++)s.face(colors[i-1],rails[i-1][0],rails[i][0],rails[i][1],rails[i-1][1])
}

function fan(s:Shape,p:Point,size:number,seed:number,detail:number){
  const r=random(seed),[x,y,z]=p
  const lean=(r()-.5)*.57
  const opened=r()>.39
  const n=10+detail*2+Math.floor(r()*4)
  const deep=r()>.58?0x721130:0x52112d
  const hot=r()>.64?0xff455d:0xe53053
  // Recurved outer stamens, pollen on exposed tips and dark pockets
  // below the centre of each tier. The rear tier sits in shadow.
  for(let i=0;i<n;i++){
    const u=2*i/(n-1)-1,d=Math.abs(u)
    const height=size*(.89+.26*r()-(opened?.57:.29)*d*d)
    const dx=size*u*(opened?1.14:.79)
    const depth=(r()-.5)*size*.61
    const knee:Point=[x+dx*.61+lean*.24,y+(.19-.143*d)*size,z+depth*.67]
    const fork:Point=[x+dx*.96+lean*.56,y+height*.49,z+depth]
    const tip:Point=[x+dx+lean+(r()-.5)*.13,y+height,z+depth+.09]
    const w=size*(.036+.018*r())
    const shade=depth<-.09?deep:0xa9163e
    const color=depth<-.19?0xa8133b:hot
    shoot(s,[p,knee,fork,tip],[w*2.3,w*1.39,w,w*.54],[deep,shade,color])
    if(depth>-.112){
      const floret:Point=[tip[0]+u*.044,tip[1]+w*1.37,tip[2]+.02]
      shoot(s,[tip,floret],[w,w*1.03],[i%4?0xff92a0:0xffb68c])
    }
    if(i%4===0){
      const end:Point=[tip[0]+.14*u,tip[1]-height*.19,tip[2]-.17]
      shoot(s,[fork,end],[w*.83,w*.34],[color])
    }
  }
  for(let i=-3;i<=3;i++)s.blade([x,y-.16,z],[x+i*size*.26,y+(.38-.097*Math.abs(i))*size,z+size*.39],
    size*.095,.127,deep,i%2?0xbc2045:0x8e112f)
}

// Submerged colonies fork into staghorn branches. Inner tissue is
// cool violet, with only a few pale buds on the outward-growing tips.
function antlers(s:Shape,p:Point,size:number,seed:number,detail:number){
  const r=random(seed),[x,y,z]=p
  const n=4+detail
  for(let i=0;i<n;i++){
    const u=i/(n-1)*2-1
    const dx=u*size*(.77+r()*.28)
    const height=size*(1.37+r()*.39-.66*Math.abs(u))
    const w=size*.057
    const elbow:Point=[x+dx*.75,y+height*.26,z+.27*Math.sin(i)]
    const joint:Point=[x+dx*.72,y+height*.64,z+.29*Math.sin(i)]
    const tip:Point=[x+dx,y+height,z+.18]
    shoot(s,[p,elbow,joint,tip],[w*2.16,w*1.58,w,w*.5],[0x241944,0x553786,0x956cce])
    for(const side of [-1,1]){
      const a=side<0?joint:elbow
      const b:Point=[a[0]+side*size*.21,a[1]+size*.03,a[2]+size*.07]
      const c:Point=[b[0]+side*size*.08,b[1]+size*(.2+.25*r()),b[2]+.08]
      shoot(s,[a,b,c],[w*1.03,w,w*.55],[0x664494,0x9164c1])
      if(i%3===0)s.blade(c,[c[0]+.063,c[1]+.153,c[2]+.08],.068,.041,0x4ba9be,0x86dfde)
    }
  }
}

export function coral(v:Live,sea:boolean){
  const s=new Shape()
  const deep=sea?0x201944:0x55112d, shade=sea?0x473374:0x921435
  // Tiers rise from common stems. Sheltered seedlings break up the
  // foot of the thickets; leave open water on the northern route.
  const beds=[[-2,3.6,-6],[4.75,2.4,-5.6],[7.23,4.3,-7],[9.21,1.52,-6],
    [16.6,3.9,-6.7],[18.74,2.11,-5.6],[22.5,2.83,-6.7],[29.8,3.84,-6],
    [33.27,2.12,-7],[35.4,3.48,-5.7],[40.35,2.72,-6],[44.27,4.12,-7],[46.23,2.12,-5.8],[53.12,3.75,-6]]
  const rand=random(sea?5639:5638)
  const cluster=sea?antlers:fan
  for(const [x,height,z] of beds){
    const h=height*(sea?.53:1)
    const lean=(rand()-.5)*.91
    const tiers=sea?2:h>3?4:3
    const seed=()=>Math.floor(rand()*65536)
    let p:Point=[x,-.81,z]
    for(let i=0;i<tiers;i++){
      const t=(i+1)/tiers
      const q:Point=[x+lean*t,h*t-.66,z-.18*t]
      const side=i%2?1:-1
      const tip:Point=[q[0]+side*(.45+rand()*.37),q[1]+.11,z+.11]
      s.spar(p,q,.31-.15*t,.21-.12*t,deep,shade)
      s.spar(p,tip,.193,.076,deep,shade,4)
      cluster(s,tip,.69+rand()*.28,seed(),v.detail)
      if(i===tiers-1)cluster(s,q,1.24,seed(),v.detail)
      p=q
    }
    for(let k=0;k<2;k++)cluster(s,[x+(k?-.48:.92),-.63,z+.68],.77,seed(),v.detail)
  }
  const garden=s.mesh()
  garden.userData.surface=sea?'coral':'petal'
  v.root.add(garden)
}
