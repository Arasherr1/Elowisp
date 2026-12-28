import { random } from '../../art'
import { blend } from '../palette'
import { distantTree } from './grove'
import { cascade,type Scenery,type XY } from './scenery'

// The scars of a single drainage basin cross the folds of several hills.
// Fractures drift in the same direction within a massif and taper at the foot.
export function escarpments(g:Scenery){
  const rain=g.p.feature==='cisterns'
  const [shadow,mid,light]=g.p.stone
  const summits=rain?
    [[-12,7,8,-1],[-3,9,6,1],[9,6,7,-1],[20,10.4,7,1],[29,6,5,-1],[43,8,9,-1],[56,11,6,1],[71,6,7,-1]]:
    [[-9,6,7,-1],[1.6,5.8,5,-1],[13,8,9,1],[32,6.8,6,-1],[48,8.6,7,1],[64,6,9,-1]]
  for(const [i,[x,h,w,side]] of summits.entries()){
    const rng=random(5610+i)
    const baseZ=-21-i%3
    const pale=blend(light,g.p.mist,.23)
    for(let j=-5;j<6;j++){
      const u=x+j*w*.18,z=baseZ+1.6*Math.cos(j*.48)
      const peak=h*(1-.48*Math.abs(j*.19)+rng()*.091)
      const reach=.28*w
      const drift=(s:number)=>side*w*s
      const ridge:XY=[u,peak],joint:XY=[u+drift(.07),peak*.89]
      const fold:XY=[u+drift(.04),peak*.58],toe:XY=[u+drift(.32),-.78]
      const cap:XY=[u-drift(.15),peak-.53]
      g.plane(z,blend(mid,shadow,.21+rng()*.4),[cap,ridge,joint,[u+reach,0],[u-reach,-1]])
      g.plane(z+.08,blend(mid,light,.13+rng()*.26),[cap,ridge,fold,[u-drift(.29),1]])
      g.plane(z+.11,blend(mid,shadow,.48),[fold,joint,toe,[u+drift(.12),.23]])
      g.plane(z+.13,pale,[cap,ridge,[u-drift(.05),peak-.48]])
      if(j%3===1 && rain)cascade(g,u-drift(.01),peak*.92,z+.16,.18,1.28)
      for(let k=0;k<5;k++){
        const px=u+drift(.28*rng()),y=peak*(.12+.51*rng())
        g.crown(px,y,z+.32+k*.03,.46+rng()*.71,blend(shadow,g.p.foliage[1],rng()*.44))
      }
    }
  }
}

// Three asymmetric branch habits on the shore. Roots attach to a broken
// ledge, never to a receiver or the top of a gameplay platform.
export function copse(g:Scenery,x:number,z:number,index:number){
  const rain=g.p.feature==='cisterns'
  const [dark,mid,light]=g.p.stone
  const base=rain?.57:.32
  const h=(rain?4.31:4.98)+Math.sin(index*4.76)*1.17
  const dir=index%2?1:-1
  const rng=random(5600+index)
  for(let j=-4;j<=4;j++){
    const u=x+j*.67,y=base-.084*Math.abs(j)+rng()*.33
    g.plane(z-.2,mid,[[u-.57,-1],[u-.44,y-.21],[u+.26,y],[u+.6,-1]])
    g.patch('moss',u,y-.075,z-.07,.59,.21,g.p.foliage[0])
    g.crown(u,y+.11,z-.052,.41+rng()*.4,blend(...g.p.foliage,.24+rng()*.36))
  }
  distantTree(g,{x,y:base,z,height:h,kind:rain?index%2?'willow':'elder':index%2?'maple':'wind',
    side:dir,seed:1221+index},dark,mid)
  if(g.detail)distantTree(g,{x:x+dir*1.34,y:base-.19,z:z+.37,height:h*.57,
    kind:'sapling',side:-dir,seed:5581+index},dark,blend(mid,light,.32))
  for(let i=0;i<4;i++){
    const end=x+(i-1.6)*1.58
    g.bow(z+.51,[x,base+.77],[(x+end)*.5,base-.36],[end,-.51],.14,.026,dark,'root')
  }
}

// A broken meridian instrument on the night skyline. Each nested arc has
// individually cut shoulders, illuminated on only the moon-facing edge.
export function meridian(g:Scenery,x:number,y:number,z:number,side:number){
  const [dark,mid,light]=g.p.stone
  const thickness=.31
  const point=(j:number,w:number):XY=>{
    const a=j*.127-.53
    return [x+side*(3.66+w)*Math.cos(a),y+(3.66+w)*Math.sin(a)]
  }
  for(let j=0;j<26;j++){
    if(j===6 || j===19 && side<0)continue
    const stop=j+.944
    const outer=j%4===0?thickness+.12:thickness
    g.plane(z,dark,[point(j,0),point(stop,0),point(stop,outer),point(j,outer)])
    g.plane(z+.07,j%4===0?light:mid,[point(j,.01),point(stop,.01),point(stop,.094),point(j,.094)])
    if(j>2 && j<23)g.plane(z+.08,light,[point(j,-.39),point(j+1,-.39),point(j+1,-.33),point(j,-.33)])
  }
  for(const d of [-1,1]){
    const u=x+d*3.52
    g.plane(z+.12,dark,[[u-.55,-1],[u-.17,y+.83],[u+.17,y+.83],[u+.55,-1]])
    g.patch('gem',u,y+.73,z+.16,.37,.078,light)
    g.patch('stone',u,y*.5,z+.18,.049,y*.5,mid)
  }
}

// A submerged shell reef. The ribs sweep down through the waterline.
// Each island is a distant echo of a former landmark, never a pearl trail.
export function reef(g:Scenery,x:number,z:number,i:number){
  const rng=random(5590+i)
  const [dark,mid,lit]=g.p.stone
  const h=2.1+.92*Math.cos(i*3.6)
  for(let k=-7;k<=7;k++){
    const u=x+k*.61,y=(1-Math.abs(k)*.133)*h*(.5+rng()*.68),d=z+rng()*.38
    g.plane(d,dark,[[u-.75,-1],[u-.52,y*.91],[u+.3,y],[u+.61,-1]])
    g.plane(d+.08,mid,[[u-.52,y*.91],[u+.3,y],[u+.16,y*.71],[u-.41,.18*y]])
    g.crown(u,y,d+.17,.32+rng()*.63,blend(mid,dark,.24))
    if(k%2===0)g.bow(d+.35,[u,0],[u-.4,y+1.1],[u+.8,y+1.87],.103,.008,mid,'root')
    g.patch('river',u,-.47,d+.81,.6+rng()*.5,.08,lit)
  }
  for(let j=0;j<7;j++){
    const u=x+.51*j
    g.bow(z+.92,[u,h*.53],[u-1.83,h+1.87],[u-2.36,h+2.37-j*.23],.22,.019,mid,'bark')
    g.bow(z+.95,[u-.14,h*.55],[u-1.87,h+1.87],[u-2.36,h+2.37-j*.23],.046,.008,lit,'root')
  }
}
