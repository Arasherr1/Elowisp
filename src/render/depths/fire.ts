import * as T from 'three'
import type { Live } from '../live'
import { random } from '../art'
import { tau,type Point } from '../obstacles/carving'
import type { PhoenixPose } from './ember/director'
import { Coat,enamel,Joint,Plumage } from './ember/plumage'

type Ink=ReturnType<typeof enamel>
type Section=[height:number,forward:number,width:number,depth:number,colour:number]

// Ring centres follow the S of the neck. Sculpt the broad light and shadow
// here so the face still reads when seen against a hot wall in profile.
function volume(s:Plumage,sections:Section[],sides:number){
  const rgb=new T.Color()
  const at=(i:number,a:number):Point=>{
    const [y,z,w,d]=sections[i]
    return [w*Math.sin(a),y,z+d*Math.cos(a)]
  }
  for(let i=1;i<sections.length;i++)for(let j=0;j<sides;j++){
    const a=j*tau/sides,b=(j+1)*tau/sides
    const n=Math.cos(a+.58)
    const c=rgb.setHex(sections[i][4]).multiplyScalar(n<-.35?.52:n<.47?.76:1).getHex()
    s.face(c,at(i-1,a),at(i,a),at(i,b),at(i-1,b))
  }
}

function wings(ink:Ink,tier:number){
  const s=new Plumage(tier)
  const n=[9,10,12,13][tier],steps=[5,6,8,10][tier]
  const wrist=(t:number,side:number):Point=>[
    side*(.19+2.17*t),.21+.88*Math.sin(t*1.66)-.19*t*t,.07+.35*Math.sin(t*2.6)]
  for(const side of [-1,1]){
    const next=random(7829+side)
    // Finger the outer fan and leave scalloped slivers of sky between tips.
    // The primary roots point forward. The secondaries trail the forearm.
    for(let j=0;j<n;j++){
      const u=j/(n-1),phase=next(),f=phase-.5
      const a=wrist(.72+.28*u,side)
      const x=3.03+1.25*Math.sin(u*1.91)-.27*u*u+f*.16
      const y=-.45+1.89*u+.38*u**5+f*.17
      const z=-1.43+u*1.5
      const w=(.24-.125*u)*11/n
      s.stroke(a,[side*(x-.47),.04+.51*u+.43*u*u,z*.38+.14],[x*side,y,z],
        [side*w*(.9-u*1.81),w*(.74+.37*u),w*.39],j===n-1?Coat.Copper:Coat.Flight,phase,steps,.077)
    }
    for(let j=0;j<n;j++){
      const t=j/(n-1),a=wrist(.76*t,side),f=next()
      const x=.61+t*2.45,y=-1.09+.58*t+.17*f
      s.stroke(a,[(x-.67*t)*side,y+.15+.77*t,-.58],[x*side,y,-1.08-.36*t],
        [side*.23*11/n,.061,.009],Coat.Scarlet,f,steps,.095)
    }
    // Tapered, overlapping coverts wrap the wrist on both faces.
    const rows=tier===0?2:tier===3?5:4
    for(let layer=0;layer<rows;layer++){
      const k=layer/(rows-1)
      const count=Math.floor(n*(1.22+.58*k))
      for(let i=0;i<count;i++){
        const u=i/(count-1),phase=next(),f=phase-.5
        const a=wrist(u,side)
        a[2]+=.105+.16*k
        const dx=(.24+1.07*u)*(.94-k*.69),dy=(.97+.43*u-.91*u**4)*(1-.83*k)
        const z=a[2]-(1.08+.11*u-.3*u*u)*(1-k*.87)
        const w=(.23-.104*k)*12/n
        const coat=layer===0?Coat.Copper:k<.76?Coat.Honey:Coat.Sun
        s.stroke(a,[a[0]+side*dx*.49,a[1]-dy*.42+.09,z*.32+a[2]*.68+.09],
          [a[0]+side*dx,a[1]-dy+.067*f,z],[side*w,w*.34,w*.26],coat,phase,Math.max(3,steps-3))
      }
    }
    for(let j=0;j<n;j++){
      const a=wrist(j/n,side),b=wrist((j+1)/n,side)
      const r=.125-.059*j/n
      s.spar(a,b,r,r-.059/n,0x912039,0xe65224,5)
      if(tier>0){
        const p=j/n
        const f=next()
        s.stroke(a,[a[0]+.44*p*side,a[1]+.19,-.56],[a[0]+side*(.38*p+.21),a[1]-.49,-.95-.14*f],
          [side*.17,.06,0],Coat.Copper,f,5,-.093)
      }
    }
    // A darker row crests the leading edge and turns over onto the
    // back. Stagger each barb against the scallop directly below it.
    const capCount=n+(tier>1?6:2)
    for(let i=0;i<capCount;i++){
      const f=i/capCount,phase=next(),a=wrist(f,side),h=.118-.055*f
      const curl=(.12+.08*phase)*(.61+f)
      s.stroke([a[0],a[1]+h,a[2]+.142],
        [a[0]+side*.023,a[1]+h+.15,a[2]-.06],
        [a[0]+side*curl,a[1]+h-.152,a[2]-.36],
        [side*.108,.049,0],i%4===0?Coat.Honey:Coat.Copper,phase,tier>1?7:5)
      if(tier>0){
        s.stroke([a[0],a[1]+h,a[2]-.062],
          [a[0]+side*.09,a[1]+h+.14,a[2]+.16],
          [a[0]+side*(.196+curl),a[1]+h-.17,a[2]+.355],
          [side*.111,.049,.03],i%3===0?Coat.Copper:Coat.Honey,phase,6)
      }
    }
  }
  const pair=s.part(ink,Joint.Wing)
  pair.name='phoenix-wings'
  return pair
}

function train(ink:Ink,tier:number){
  const s=new Plumage(tier)
  const n=[11,16,21,28][tier]
  const count=tier===0?2:3
  for(let j=-count;j<=count;j++){
    const t=j/count,m=Math.abs(t),dir=Math.sign(j)||1
    const len=2.96-m*1.42+.16*Math.sin(j*2.8)
    const a:Point=[t*.22,-.29,-.67]
    const c:Point=[1.59*t-.19-.33*Math.sin(j*3.4),-.47-len,-4.1+m*1.2-.24*len]
    const bend:Point=[.65*t+.18*dir,-2.4+m,-1.14]
    s.stroke(a,bend,c,[.19+.06*(1-m),.036,.09],j%2===0?Coat.Plume:Coat.Copper,.5+.1*j,n,.086)
    const end:Point=[c[0]-.31*dir,c[1]+.18*Math.cos(j*2.5),c[2]-.5]
    s.stroke(a,[bend[0]+.48*dir,bend[1]-.09,bend[2]+.08],end,
      [.038,.014,.038],Coat.Sun,.5+.15*j,n,.021)
    if(tier>=2)s.stroke(a,[bend[0]-.26*dir,bend[1]-.19,bend[2]+.23],
      [end[0]+.37*dir,end[1]-.34,end[2]+.39],[.017,.057,.025],Coat.Ember,m,n,.02)
  }
  const tail=s.part(ink,Joint.Train)
  tail.name='phoenix-train'
  return tail
}

function breast(ink:Ink,tier:number){
  const s=new Plumage(tier),n=tier?16:10
  volume(s,[
    [-.69,-.57,.02,.02,0],[-.54,-.41,.29,.56,0x8b1536],
    [-.32,-.29,.43,.76,0xbf2034],[.01,-.14,.46,.72,0xe84026],
    [.21,-.06,.38,.54,0xff7c26],[.34,.07,.34,.29,0xffc447],[.38,.05,0,0,0xffae35]
  ],n)
  // Scale-shaped rows turn around the sides of the keel.
  for(let row=0;row<(tier?3:2);row++){
    const count=tier===0?10:tier===3?20:14
    for(let i=0;i<count;i++){
      const a=(i+row*.5)*tau/count,x=Math.sin(a),z=Math.cos(a)
      const height=-.08+.17*row
      const y=height-.45-.13*Math.max(0,z)
      const r=.23*11/count
      s.stroke(
        [.37*x,height,-.16+.71*z],
        [.56*x,height-.36,-.2+.85*z],
        [.32*x,y,-.32+.79*z],
        [z*r,.017,-x*r],row?z>.52?Coat.Honey:Coat.Copper:Coat.Scarlet,i/count,tier===3?6:4,.031*z)
    }
  }
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const f=j/3
    s.stroke([side*.22,.08,.48],[side*(.34-.19*f),-.14,.67],[side*(.26-.22*f),-.38-.2*f,.38],
      [side*.097,.038,0],j<2?Coat.Honey:Coat.Sun,f,6,.038)
  }
  return s.part(ink)
}

function throat(ink:Ink,tier:number){
  const s=new Plumage(tier)
  volume(s,[
    [-.18,.12,.33,.37,0],[.11,.08,.32,.34,0xfc7024],[.29,.045,.235,.268,0xff9b23],
    [.49,.052,.21,.22,0xffc143],[.65,.143,.19,.209,0xffd160],
    [.78,.24,.179,.199,0xff9c28],[.87,.23,.06,.08,0xfe7623]
  ],tier?14:10)
  // The departing bird reveals the nape. A chevron mantle runs down
  // the back of the head and over the upper surface of the neck.
  const mane=tier>1?7:5
  for(let row=0;row<3;row++)for(let j=-mane;j<=mane;j++){
    const u=j/mane,side=Math.sin(u*1.66),rear=Math.cos(u*1.66)
    const height=.38+.19*row
    const breadth=.38-.047*row
    const y=height-.4-.24*rear
    const dx=.095*5/mane
    s.stroke(
      [.179*side,height,.082-.197*rear],
      [breadth*side,height-.235,.042-(.382-.019*row)*rear],
      [(breadth+.084)*side,y,-.056-(.67-.16*row)*rear],
      [rear*dx,.014,side*dx],
      row===2?Coat.Honey:row===1?Coat.Copper:Coat.Scarlet,
      .5+.45*u,tier>1?7:5,-.046)
  }
  for(let i=0;i<9;i++){
    const u=(i-4)/4
    const x=Math.sin(u*1.78),z=Math.cos(u*1.78)
    s.stroke([.17*x,.62,.125+.19*z],[.23*x,.22,.04+.28*z],[.33*x,-.023-.17*z,.145+.39*z],
      [.109*z,0,-.122*x],Math.abs(u)<.23?Coat.Sun:Coat.Honey,.5+.4*u,6,.026)
  }
  for(const side of [-1,1]){
    const count=tier===0?5:8
    for(let j=0;j<count;j++){
      const f=j/(count-1),t=.69-.42*f
      s.stroke([side*.112,t,.11],[side*.22,t-.21,-.05],
        [side*(.29+.35*f),t-.24,-.32-.11*f],[.01,.103,-.061],j%3?Coat.Copper:Coat.Scarlet,f,5)
    }
  }
  return s.part(ink)
}

function head(ink:Ink,tier:number){
  const s=new Plumage(tier),iris=new Plumage(tier)
  volume(s,[
    [-.268,-.05,.012,.012,0],[-.19,-.012,.167,.196,0xffad37],[-.088,0,.239,.267,0xffe893],
    [.029,0,.266,.291,0xffc34f],[.139,-.014,.237,.254,0xff9727],[.211,-.041,.167,.2,0xf96328],
    [.243,-.052,.046,.05,0xd44221]
  ],tier?18:12)

  // Amber irises inside a swept dark orbital mask. The eyes share a
  // blink pivot and sit on inclined planes around the two sides.
  for(const side of [-1,1]){
    const pt=(u:number,y:number,z:number):Point=>[side*(.191+u*.602+z*.799),y,.181-u*.799+z*.602]
    const a=pt(-.127,.028,-.008),b=pt(.076,.14,-.002),c=pt(.312,.061,-.069),d=pt(.008,-.068,.005)
    s.face(0x661433,a,b,c,d)
    s.face(0x852137,d,c,pt(.189,-.078,-.073))
    s.face(0xffdb54,a,pt(.129,.205,-.016),pt(.368,.166,-.082),b)
    s.face(0xff9d21,b,pt(.368,.166,-.082),c)
    for(let j=0;j<4;j++){
      const f=j/3
      s.stroke(pt(.027,.011-.036*j,-.017),pt(.138,-.074-.09*f,-.041),pt(.4-.16*f,.064-.281*f,-.092),
        [side*.02,.039,.01],j===0?Coat.Flight:j===1?Coat.Sun:Coat.Copper,f,6,.01)
    }
    function disk(x:number,y:number,r:number,w:number,f:number,color:number){
      const k=tier===0?8:14
      const edge=(a:number)=>pt(x+r*Math.cos(a),y+w*Math.sin(a),f)
      for(let i=0;i<k;i++)iris.face(color,pt(x,y,f),edge(i*tau/k),edge((i+1)*tau/k))
    }
    disk(.006,.014,.099,.089,.028,0x260e21)
    disk(.004,.012,.081,.068,.032,0xc34328)
    disk(-.001,.003,.072,.059,.034,0xffba36)
    disk(-.009,.024,.055,.059,.036,0x260d1c)
    disk(-.029,.05,.021,.022,.041,0xfffddb)
    disk(.027,-.013,.009,.009,.041,0xffd876)

    // Hooked upper mandible, the thin dark mouth line and lower bill.
    const corner:Point=[side*.14,-.054,.214],lip:Point=[side*.089,-.057,.385]
    const ridge:Point=[0,.107,.245],nose:Point=[0,.033,.46],hook:Point=[0,-.138,.55]
    s.face(side<0?0xffd164:0xffa332,corner,ridge,nose,lip)
    s.face(0xffde76,lip,nose,[0,-.039,.52])
    s.face(0x8e3724,lip,[0,-.039,.52],hook)
    s.face(0x48142b,corner,lip,hook,[0,-.11,.36])
    s.face(0xde7020,corner,[0,-.11,.36],[0,-.14,.401],[0,-.158,.199])
    s.face(0x744021,[side*.075,.021,.313],[side*.049,.043,.32],[side*.042,.033,.352])
  }
  // Smaller interlocking brow plumes surround the centre flame. They
  // continue the split at the bill into two longer filaments on the crest.
  for(let i=-4;i<=4;i++){
    const u=i/4,x=.225*u,k=Math.abs(u),z=.30-.14*k
    s.stroke([x*.76,.061+.028*k,z],[x,.274-.079*k,.184-.114*k],
      [x*1.14,.287-.014*k,-.063-.124*k],[.045,0,.032*u],
      k<.2?Coat.Sun:k<.7?Coat.Copper:Coat.Honey,.5+u*.45,7,.032)
    if(tier>0)s.stroke([x,.125,.062-.118*k],[x*1.36,.24-.072*k,-.275],
      [x*1.57,.117-.203*k,-.506],[.07,.024*u,0],
      k<.45?Coat.Copper:Coat.Flight,.5+u*.41,7,-.07)
  }
  for(let i=-3;i<=3;i++){
    const f=i/3,k=Math.abs(f)
    s.stroke([f*.122,.113,.1],[f*.3,.375-.19*k,-.343],[f*.36,.742-.56*k,-.89+.22*k],
      [.074+.04*(1-k),.004,.03],i%2===0?Coat.Copper:Coat.Flight,.5+.45*f,9,.085)
    if(k<.99)s.stroke([f*.113,.115,.141],[f*.229,.45-.14*k,-.299],
      [f*.35,.715-.46*k,-.84+.22*k],[.044,.01,.017],Coat.Sun,.5+.35*f,8,.041)
  }
  for(const side of [-1,1]){
    s.stroke([side*.072,.14,.191],[side*.122,.425,-.26],
      [side*.204,.739,-.902],[.015,.009,.008],Coat.Sun,.5,11,.014)
  }
  s.stroke([0,.085,.279],[0,.305,.213],[0,.47,-.07],[.074,0,0],Coat.Sun,.5,8)
  const face=s.part(ink,Joint.Crown)
  const eyes=iris.part(ink)
  face.name='phoenix-head'
  face.add(eyes)
  return {face,eyes}
}

function legs(ink:Ink,tier:number){
  const s=new Plumage(tier)
  for(const side of [-1,1]){
    const x=.189*side
    s.spar([x,.032,-.09],[x,-.302,-.147],.138,.078,0x8c1832,0xd03827,7)
    s.spar([x,-.298,-.147],[x,-.732,.06],.056,.042,0x933422,0xff9031)
    for(let j=0;j<4;j++){
      const a=j/3
      s.spar([x,-.47-.044*j,-.072+.022*j],[x,-.49-.044*j,-.059+.022*j],.06-.014*a,.059-.013*a,0x913321,0xffc14a)
    }
    for(const q of [-1,0,1,2]){
      const toe:Point=[x+side*(q===2?.047:.119*q),-.771,q===2?-.14:.32-.067*Math.abs(q)]
      s.spar([x,-.711,.061],toe,.043,.024,0xae4820,0xffb136)
      s.spar(toe,[toe[0]+side*.012,-.807,toe[2]+(q===2?-.045:.04)],.028,.004,0x482237,0xffe89a)
    }
  }
  return s.part(ink)
}

export function giftFeather(tier=2){
  const brush=new Plumage(tier)
  brush.quill()
  const mesh=brush.part(enamel(tier,true))
  mesh.name='phoenix-gift'
  return mesh
}

export function firebird(v:Live,tier:number){
  const ink=enamel(tier)
  const bird=new T.Group(),neck=throat(ink,tier),claws=legs(ink,tier)
  const {face,eyes}=head(ink,tier)
  neck.position.y=.179
  face.position.set(0,.779,.222)
  neck.add(face)
  claws.position.y=-.44
  bird.name='caldera-guardian'
  bird.add(breast(ink,tier),neck,wings(ink,tier),claws,train(ink,tier))
  v.root.add(bird)
  return (p:PhoenixPose)=>{
    bird.position.set(p.x,p.y,p.z)
    bird.rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
    bird.scale.setScalar(p.scale)
    const t=p.time
    const bow=p.bow
    // Stabilise the head through a banking turn and let it lead the
    // gaze. Blinks lengthen at a bow and settle closed in the ashes.
    const breath=Math.sin(t*1.61+.54*Math.sin(.81*t))
    const blink=Math.cos(t*1.538+1.14*Math.sin(t*.75)+.26)
    neck.rotation.set(.17+.052*breath+.84*bow-.12*p.fold,.27*p.gaze,
      .029*Math.sin(t*2)-.35*p.roll)
    face.rotation.set(-.09+.49*bow+.026*Math.sin(t*1.47)-.32*p.pitch,
      .69*p.gaze-.15*p.roll,-.08*p.gaze-.29*p.roll)
    eyes.scale.y=1-.96*Math.max(p.ash*p.ash,T.MathUtils.smoothstep(blink,.981-.02*bow,.999))
    claws.rotation.x=1.36*(1-p.feet)
    ink.motion.set(t,p.beat,p.flap,p.fold)
    ink.light.set(p.glow,p.ash,p.feet,p.roll)
  }
}
