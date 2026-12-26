import * as T from 'three'
import { Grove, type Point, polar, tau } from './mesh'
import { bough, crown, wood } from './trees'
import { stone } from './rocks'
import { bayer } from '../art'
import { breeze } from '../foliage'
import { blend } from './palette'

// One additive particle batch per biome for crystal tips, spores, bark and seeds.
class Lights {
  private positions:number[]=[]
  private tints:number[]=[]
  private sizes:number[]=[]
  dot(p:Point,size:number,color:number){
    this.positions.push(...p)
    this.tints.push(color>>16,color>>8&255,color&255)
    this.sizes.push(size)
  }
  add(scene:T.Group){
    if(!this.sizes.length)return
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    geo.setAttribute('tint',new T.Uint8BufferAttribute(this.tints,3,true))
    geo.setAttribute('size',new T.Float32BufferAttribute(this.sizes,1))
    scene.add(new T.Points(geo,new T.ShaderMaterial({
      uniforms:breeze,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        attribute float size;
        attribute vec3 tint;
        uniform float time;
        varying vec3 light;
        void main(){
          float pulse=sin(time*1.8+float(gl_VertexID)*3.4);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_PointSize=size*(620.+pulse*63.)/gl_Position.w;
          light=tint*(.71+pulse*.19);
        }`,
      fragmentShader:bayer+`
        varying vec3 light;
        void main(){
          float r=distance(gl_PointCoord,vec2(.5))*2.;
          if(r>1. || (r>.103 && pattern()>pow(1.-r,2.)*.63))discard;
          gl_FragColor=vec4(light,r>.103?.48:1.);
        }`
    })))
  }
}

function mushrooms(g:Grove,lights:Lights,x:number,y:number,z:number,r:number){
  const {rand}=g
  const u=x+r*.3, v=y+r*1.51
  wood(g,[x,y,z],[x+.08*r,y+r*.6,z],r*.21,r*.13,[0x241b41,0x644271,0x9c599d])
  wood(g,[x+.08*r,y+r*.6,z],[u,v,z],r*.13,r*.24,[0x632e68,0xbf6391,0xffc4bc])
  const hue=rand()>.45?[0x643275,0xaa4892,0xea77bc]:[0x44367a,0x7364ba,0xb49dff]
  for(let i=0;i<13;i++){
    const a=i*tau/13,b=a+tau/13
    const pt=(angle:number,d:number,h:number)=>polar(u,v+(h+Math.sin(angle*3)*.057)*r,z,angle,r*d)
    const base:Point=[u,v,z]
    const lip=pt(a,1,.13),edge=pt(b,1,.13)
    const top=pt(a,.61,.56),right=pt(b,.61,.56)
    g.face(i%2?hue[2]:0xffb8bb,base,lip,edge)
    g.face(0xffdec9,lip,pt(a,.97,.04),pt(b,.97,.04),edge)
    g.face(i<3?hue[1]:hue[0],lip,edge,right,top)
    g.face(i<3?hue[2]:hue[1],top,right,[u+.06*r,v+.83*r,z])
    if(i<6)g.disk(...pt(a,.82,.39),.056*r,.068*r,0xffdcdd,true)
  }
  lights.dot([u,v,z+r],r*1.56,hue[2])
}

function forest(g:Grove,lights:Lights){
  const {rand,p}=g
  for(let x=-13;x<g.end+15;x+=4+rand()*3.3){
    const z=-9.1+rand()*.51
    mushrooms(g,lights,x,-.36,z,1.22+rand()*.47)
    mushrooms(g,lights,x+.95,-.39,z+.18,.44+rand()*.27)
    mushrooms(g,lights,x-.66,-.39,z+.48,.3+rand()*.45)
    for(let i=0;i<24;i++){
      const u=x+rand()*4,v=rand()**2*3
      const size=.17+rand()*.57
      lights.dot([u,v,z+.73],size,p.flowers[i%3])
      if(i<9)crown(g,u,.06,z+.39,.61,.44,p.trees,false)
    }
    for(let i=0;i<5;i++){
      const u=x+rand()*4-.3,v=4+rand()*3.7
      const h=.52+rand()*2.8
      g.face(p.trees[1],[u-.03,v,z],[u+.05,v,z],[u+.13,v-h,z],[u+.08,v-h,z])
      lights.dot([u+.1,v-h,z+.03],.57,0x78ffcc)
    }
  }
  for(let x=-8;x<g.end+9;x+=1.8+rand()*2.8){
    const z=7.6+rand()*3.3
    mushrooms(g,lights,x,-.57,z,.47+rand()*.51)
    mushrooms(g,lights,x+.54,-.57,z+.23,.41)
  }
}

// Long, flattened hexagonal crystals lit along two edges.
function crystal(g:Grove,lights:Lights,x:number,y:number,z:number,r:number,h:number,lean:number,colors:number[]){
  const axis=(t:number):Point=>[x+lean*t,y+h*t,z]
  const tip=axis(1)
  if(y<0 && h>0)g.bed?.reflect(x+lean*.4,z+h*.49,r*.97,h*.61,226)
  for(let i=0;i<6;i++){
    const a=i*tau/6,b=(i+1)*tau/6
    const left=polar(...axis(0),a,r), right=polar(...axis(0),b,r)
    const shoulder=polar(...axis(.77),a,r*.87), next=polar(...axis(.77),b,r*.87)
    const tone=i===0?2:i===1?1:0
    g.face(colors[tone],left,right,next,shoulder)
    g.face(colors[tone+1],shoulder,next,tip)
    if(i===1)g.face(colors[3],polar(...axis(.36),a,r),shoulder,polar(...axis(.77),a+.114,r*.9))
    if(i===1||i===0){
      g.face(colors[0],left,right,polar(...axis(.45),a,r*.97))
      const v=.28+.16*Math.sin(x+y+i*3.41)
      const band=(a:number,t:number)=>polar(...axis(t),a,r*(1.015-.14*t))
      g.face(colors[tone+1],band(a,v),band(b,v+.19),band(b,v+.23),band(a,v+.044))
      g.face(colors[3],band(b,v+.23),band(b,v+.28),band(b-.22,v+.19))
    }
  }
  lights.dot([tip[0],tip[1],z+.084],Math.min(2.8,r*4),colors[3])
}

// Water wells over irregular stone bowls into the lower pool.
function basin(g:Grove,x:number,y:number,z:number,r:number,ice:boolean){
  const {p,rand}=g
  const points=Array.from({length:11},(_,i)=>{
    const a=i*tau/11
    return {x:Math.cos(a)*r*(.87+rand()*.31),z:Math.sin(a)*r*.61}
  })
  const ring=(i:number,scale:number,h:number):Point=>{
    const delta=points[i%points.length]
    return [x+delta.x*scale,h,z+delta.z*scale]
  }
  for(let i=0;i<points.length;i++){
    const j=i+1
    g.face(ice?p.stone[2]:p.stone[0],ring(i,1.06,-.55),ring(j,1.06,-.55),ring(j,1,y),ring(i,1,y))
    g.face(ice?p.grass[2]:p.stone[2],ring(i,1,y),ring(j,1,y),ring(j,.81,y),ring(i,.81,y))
    g.face(ice?p.grass[3]:p.water[3],ring(i,.82,y),ring(j,.82,y),[x,y,z])
    g.face(ice?p.grass[2]:p.water[2],ring(i,.66,y+.006),ring(j,.68,y+.006),[x,y+.006,z])
    if(!ice && i===3){
      for(let k=0;k<5;k++){
        const u=x-r*.4+k*.086
        g.face(k%2?p.water[3]:p.water[4],[u,y,z+r*.48],[u+.08,y,z+r*.48],
          [u+.09,-.54,z+r*.81],[u,-.54,z+r*.81])
      }
    }
  }
}

function winter(g:Grove){
  const {rand,p}=g
  for(let x=-18;x<g.end+17;x+=2.1+rand()*3.5){
    const z=-8.28+rand()*.4
    basin(g,x,-.39,z,.61+rand()*.7,true)
    for(let i=0;i<8;i++){
      const v=rand()*.23+.2
      g.disk(x+rand()*2.1,-.43,z+.68,v,v*.74,p.grass[2])
    }
  }
  for(let x=-9;x<g.end+9;x+=2.3+rand()*3.1){
    const z=5.36+rand()*.72
    basin(g,x,-.46,z,.36+rand()*.41,true)
    basin(g,x+.66,-.48,z+.62,.32,true)
  }
}

function cave(g:Grove,lights:Lights,scene:T.Group){
  const {rand,p}=g
  const colors=[
    [0x2d1857,0x674caa,0xa175ed,0xf2c4ff],
    [0x163863,0x206cad,0x46b8cd,0xb8fff9],
    [0x4f1a55,0x883c88,0xd66da7,0xffb3e2]
  ]
  // A dark irregular vault, with pendant mineral veins in the fissures.
  for(let x=-18;x<g.end+19;x+=1.46){
    const y=11.7+Math.sin(x*.51)*1.6+rand()*2.16
    stone(g,x,22,-12.4,2.14,y-22,'basalt')
    stone(g,x,14.7,-10,.64+rand()*.86,-2.1-rand()*3.8,'needle')
    if(rand()<.42)crystal(g,lights,x,y+1,-10.3,.34,-1.23-rand()*2.9,.14,colors[0])
  }
  for(let x=-12;x<g.end+12;x+=3.9+rand()*2.7){
    const z=-10.6+rand()*.8
    const h=3.61+rand()*4
    for(let j=0;j<6;j++){
      const u=x+(j-3)*.74
      stone(g,u,-.56,z+.72,.7+rand()*.31,.6+rand()*.89,'basalt')
    }
    for(let i=-2;i<=2;i++){
      const scale=(1-Math.abs(i)*.31)*h
      crystal(g,lights,x+i*.5,-.45,z+Math.abs(i)*.34,scale*.16,scale,i*.74,colors[Math.floor(rand()*3)])
    }
  }
  // One batched surface for the falls, impact foam and dithered spray.
  // Per-vertex local coordinates keep the water pattern continuous across facets.
  const strips:number[]=[], flow:number[]=[]
  function patch(kind:number,a:Point,b:Point,c:Point,d:Point,uv:number[][]){
    const points=[a,b,c,d]
    for(const i of [0,1,2,0,2,3]){
      strips.push(...points[i])
      flow.push(uv[i][0],uv[i][1],kind)
    }
  }
  for(let x=3;x<g.end;x+=13){
    const h=4+rand()*4
    const z=-8.95
    basin(g,x,-.17,z+.31,1.86,false)
    basin(g,x+.45,.26,z+.16,.92,false)
    stone(g,x-.25,-.52,z-1.15,1.56,h*1.02,'column')
    stone(g,x-.07,h-.36,z-.46,1.41,.43,'stack')
    for(const side of [-1,1]){
      stone(g,x+side*.99,-.49,z-.12,.48,h*.98,'column')
      stone(g,x+side*1.46,-.49,z-.37,.61,h*.68,'basalt')
      crystal(g,lights,x+side*.94,h-.23,z-.38,.19,.81,side*.29,colors[1])
    }

    // Preserve the original seeded layout and random consumption.
    let left=x-.66,right=left,top=h-.23
    for(let i=0;i<4;i++){
      const u=x+i*.26-.66,w=.13+rand()*.38
      top=Math.max(top,h-rand()*.23)
      right=Math.max(right,u+w)
      g.disk(u,.28,z+.39,w*1.65,w*1.35,0x4b8b9d)
      lights.dot([u,.33,z+.67],1.23,0x57dbee)
    }
    const width=right-left,center=(right+left)*.5
    const columns=8,rows=5
    function water(u:number,v:number):Point{
      const base=(1-v)**4
      return [center+u*width*.5*(.96+base*.16)+.035*Math.sin(v*9.+x),
        .25+v*(top-.25),z+.28*(1-v)+.095*Math.cos(u*5.+v*2.)+base*.09]
    }
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
      const u=-1+2*i/columns,U=-1+2*(i+1)/columns,v=j/rows,V=(j+1)/rows
      patch(0,water(u,v),water(U,v),water(U,V),water(u,V),
        [[u,v*(top-.25)],[U,v*(top-.25)],[U,V*(top-.25)],[u,V*(top-.25)]])
    }
    // Foamy rings spread across the upper pool; no additional render pass.
    const r=width*.89
    patch(1,[center-r,.303,z+.13],[center+r,.303,z+.13],
      [center+r,.303,z+1.38],[center-r,.303,z+1.38],[[-1,-1],[1,-1],[1,1],[-1,1]])
    if(g.quality>0)patch(2,[center-r,.29,z+.85],[center+r,.29,z+.85],
      [center+r,1.43,z+.85],[center-r,1.43,z+.85],[[-1,0],[1,0],[1,1],[-1,1]])
    for(let i=0;i<14;i++){
      const u=x+rand()*1.6-.75,v=.24+rand()*.34
      g.disk(u,v,z+.71,.044,.065,0x78b7c5,true)
    }
  }
  const geo=new T.BufferGeometry()

  geo.setAttribute('position',new T.Float32BufferAttribute(strips,3))
  geo.setAttribute('flow',new T.Float32BufferAttribute(flow,3))
  const falls=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:breeze,side:T.DoubleSide,
    vertexShader:`attribute vec3 flow;
      varying vec3 p;
      void main(){
        p=flow;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:bayer+`
      uniform float time,decorations;
      varying vec3 p;
      float hash(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        float d=pattern(),t=time;
        vec3 c;
        if(p.z<.5){
          // Wide interleaved ribbons with smaller downward-moving streaks.
          float u=p.x+.023*sin(p.y*4.+t*.68);
          float lane=floor((u+1.)*8.);
          float seed=hash(vec2(lane,2.));
          float ribbon=sin(u*26.+sin(p.y*2.1+t*.7)*.88);
          float streak=sin((p.y+t*(2.7+seed*1.9))*7.+seed*18.);
          float small=hash(vec2(floor(u*24.),floor((p.y+t*3.7)*7.)));
          float shade=ribbon*.44+streak*.23+seed*.37+small*.13;
          c=shade<-.08?vec3(.13,.29,.49):shade<.34?vec3(.19,.48,.66):vec3(.32,.66,.78);
          if(shade>.67)c=vec3(.52,.83,.88);
          if(streak>.82 && ribbon>.63)c=vec3(.72,.91,.91);
          if(abs(u)>.86){
            if(abs(u)+d*.09>.995 && p.y>.35)discard;
            c=mix(c,vec3(.31,.64,.74),.52);
          }
          float impact=1.-smoothstep(.03,.58,p.y);
          if(impact>.18 && d<impact*.88)c=vec3(.69,.86,.87);
        }else if(p.z<1.5){
          vec2 q=p.xy-vec2(0.,-.31);
          float radius=length(q*vec2(.92,1.05));
          float rings=sin(radius*26.-t*5.+sin(q.x*9.)*.6);
          float grit=hash(floor(q*21.));
          if(radius>.94 || (rings<.38 && radius>.30) || d>(1.-radius)*.83+.16)discard;
          c=rings>.82 || (radius<.23 && grit>.58)?vec3(.76,.93,.92):vec3(.43,.73,.79);
        }else{
          if(decorations<.5)discard;
          vec2 q=p.xy;
          float envelope=(1.-q.y)*max(0.,1.-abs(q.x)*.88);
          vec2 cell=floor(vec2(q.x*20.,q.y*12.));
          float seed=hash(cell);
          float cycle=fract(t*.65+seed*7.);
          if(seed<.81 || abs(q.y-cycle)>.21 || d>envelope*.71)discard;
          c=vec3(.56,.82,.88);
        }
        gl_FragColor=vec4(c,1.);
      }`
  }))
  falls.name='cave-waterfalls'
  scene.add(falls)
  for(let x=-9;x<g.end+10;x+=2.1+rand()*2.1){
    const z=7.45+rand()*4
    const tint=colors[Math.floor(rand()*3)]
    for(let j=-1;j<=1;j++)crystal(g,lights,x+.33*j,-.58,z-.2+j*.21,.29,(j?1.1:1.91)*(.6+rand()*.45),j*.45,tint)
    for(let i=0;i<6;i++)lights.dot([x-.64+rand(),rand()-.31,z+.2],.26,p.flowers[i%3])
  }
}

// Trace fine gold sap lines on the camera-facing side of the living wood.
function seam(g:Grove,start:Point,end:Point,tint:number,size:number){
  g.face(tint,start,[start[0]+size,start[1],start[2]],[end[0]+size,end[1],end[2]],end)
}

function ancient(g:Grove,lights:Lights){
  const {rand,p}=g
  const x=g.end-4,z=-10.7
  const trunk:Point[]=Array.from({length:19},(_,i)=>[
    x-.66*Math.sin(i*.91)+.08*Math.sin(i*2.73),i*.88,z-.37*Math.sin(i*.42)])
  const widths=trunk.map((_,i)=>.92+.91*Math.exp(-i*.09)+1.76*Math.exp(-i*.56))
  const bark=[0x351c38,0x713037,0xa7512c]
  const ring=(r:number,i:number)=>polar(...trunk[i],r,widths[i]*(1+.1*Math.sin(r*8)))
  for(let j=0;j<25;j++){
    const a=j*tau/25,b=(j+1)*tau/25
    const tint=blend(bark[0],bark[2],(.4+.21*Math.cos(a)+.2*rand())*(j%2?.81:1))
    for(let i=0;i<trunk.length-1;i++){
      const low=ring(a,i),high=ring(a,i+1),next=ring(b,i+1)
      g.face(tint,low,ring(b,i),next,high)
      const bright=j%4===0
      const color=bright?0xffad35:0x3a2038
      const front=(pt:Point):Point=>[pt[0],pt[1],pt[2]+.15]
      seam(g,front(low),front(high),color,bright?.066:.119)
      if(bright && i%3===0)lights.dot(front(high),1.03,0xfdb146)
      g.face(0x5a2437,front(low),front(ring(b,i)),front([(low[0]+high[0])*.5,low[1]+.83,(low[2]+high[2])*.5]))
    }
  }
  function bow(a:Point,b:Point,c:Point,width:number){
    const between=(t:number):Point=>[0,1,2].map(i=>
      (1-t)**2*a[i]+2*t*(1-t)*b[i]+t**2*c[i]) as Point
    for(let i=0;i<7;i++){
      const t=i/7, next=(i+1)/7
      const p=between(t), q=between(next)
      const r=width*(1-t*.87)
      wood(g,p,q,r,width*(1-next*.84),bark)
      seam(g,[p[0],p[1],p[2]+r+.05],[q[0],q[1],q[2]+r*.88+.05],i%3?0x9d522b:0xda7a32,.062)
    }
  }
  // Buttress roots reaching out to the shore.
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const base:Point=[x+side*.74,4.7-j*.62,z-.87+j*.83]
      const knee:Point=[x+side*(1.2+j*.94),.13+rand()*.66,z+j*.54]
      const toe:Point=[x+side*(9-j*.57),-.48,z+j*.55]
      bow(base,knee,toe,1.13)
    }
  }

  // The crown is built as outstretched limbs, narrow spurs, then clusters
  // of amber foliage and pendant seeds with a hanging line of light.
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const root:Point=[x+.32,5.46+i*1.28,z-.51+i*.11]
      const fork:Point=[x+side*(2.34+rand()*2.15),root[1]+1.17,z+rand()*1.8]
      const elbow:Point=[x+side*(5.7+rand()*2.53),fork[1]+.9+rand()*1.79,z+rand()-.42]
      const end:Point=[x+side*(9.61+rand()*2.25),elbow[1]+1.77,z]
      bow(root,fork,elbow,.81)
      bow(elbow,[end[0],elbow[1],z+.31],end,.28)
      for(let j=1;j<=5;j++){
        const t=j/5
        const start:Point=[fork[0]*(1-t)+elbow[0]*t,fork[1]*(1-t)+elbow[1]*t,fork[2]*(1-t)+elbow[2]*t]
        const tip:Point=[start[0]+side*(rand()-.61)*3,start[1]+.77+rand()*1.32,start[2]+rand()]
        wood(g,start,tip,.22,.096,bark)
        const r=1.12+rand()*.86
        crown(g,...tip,r,r*.86,p.trees,true)
        crown(g,tip[0]+side*.66,tip[1]+.4,tip[2]+.43,r*.77,r*.61,p.trees,true)
        const u=tip[0]+rand(), d=tip[2]+.76
        const h=tip[1]-rand()*3.8
        seam(g,[u,tip[1],d],[u,h,d],0xc58143,.037)
        g.face(0xffd85e,[u-.16,h,d],[u,h+.28,d],[u+.16,h,d],[u,h-.32,d])
        lights.dot([u,h,d+.06],1.65,0xffda54)
      }
      crown(g,...end,2.66,1.63,p.trees,true)
    }
  }
  for(let i=0;i<25;i++)crown(g,x+(rand()-.5)*9,12+rand()*4,z+rand()*1.54,1.43+rand()*1.23,1.37,p.trees,true)
  // A single radiant seed marks the center of the final tree.
  for(let j=0;j<4;j++){
    const r=1.21-j*.26
    const u=x+.25,d=z+2.69+.05*j,h=5.94
    g.face([0x462440,0xfbb941,0x713534,0xffe597][j],[u-r,h,d],[u,h+1.51*r,d],[u+r,h,d],[u,h-1.51*r,d])
  }
  lights.dot([x+.25,5.94,z+2.98],3.62,0xffbd40)
  for(let i=0;i<144;i++)lights.dot([x+rand()*19-9.5,.34+rand()*11,z+rand()*4],.19+rand()*.57,0xffcc4a)
}

function groveOfArches(g:Grove,lights:Lights){
  const {rand,p}=g
  for(let x=2;x<g.end-14;x+=13.6){
    const z=-10.1
    for(const side of [-1,1]){
      const root:Point=[x+side*4.6,-.49,z]
      const knee:Point=[x+side*5.1,4.1,z]
      const shoulder:Point=[x+side*3.4,6.51+rand(),z+.13]
      const end:Point=[x,8.32,z]
      bough(g,root,knee,shoulder,.96,p.bark)
      bough(g,shoulder,[x+side*2.1,8.6,z],end,.33,p.bark)
      bough(g,[x+side*4.52,1.45,z],[x+side*5.8,.17,z+.59],[x+side*7,-.56,z+1.1],.47,p.bark)
      g.canopy.add(x+side*3.6,5.83,z+.11,.7,1.51,p.trees,true)
      for(let i=0;i<4;i++)crown(g,x+i*1.11*side,8.3-i*.39+rand(),z+.24,1.23,1.32,p.trees,true)
      for(let i=0;i<20;i++)lights.dot([x+side*rand()*4,rand()*7,z+.71],.38+rand()*.41,p.flowers[0])
    }
    seam(g,[x,8.4,z+.3],[x,5.43,z+.3],0xdf7330,.06)
    crystal(g,lights,x,5.41,z+.35,.41,-1.15,0,[0xc35532,0xe9891f,0xffd953,0xfff69c])
  }
}

export function landmarks(g:Grove,scene:T.Group){
  const lights=new Lights()
  if(g.id===4)forest(g,lights)
  if(g.id===5)cave(g,lights,scene)
  if(g.id===6)winter(g)
  if(g.id===7){
    groveOfArches(g,lights)
    ancient(g,lights)
  }
  lights.add(scene)
}
