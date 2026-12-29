import * as T from 'three'
import { random } from '../../art'
import type { Point } from '../../obstacles/carving'

// The reverse wall of the caldera. Indexed faces share the same pigment and
// material. Each chunk has its own bounds so a phone only draws its valley.
const stone=0, ashlar=1, lamp=2
type Panel={xyz:number[],ink:number[],index:number[]}

class Wall {
  private groups=new Map<number,Panel>()
  face(rgb:number,kind:number,...corners:Point[]){
    const region=Math.floor(corners[0][0]/24)
    let m=this.groups.get(region)
    if(!m)this.groups.set(region,m={xyz:[],ink:[],index:[]})
    const start=m.xyz.length/3
    for(let i=0;i<corners.length;i++){
      m.xyz.push(...corners[i])
      m.ink.push(rgb>>16,(rgb>>8)&255,rgb&255,kind)
      if(i>1)m.index.push(start,start+i-1,start+i)
    }
  }
  // Flat copper inlays and strips follow an existing wall in the XY plane.
  strip(c:number,kind:number,a:Point,b:Point,r:number,s=r){
    const x=b[0]-a[0],y=b[1]-a[1],len=Math.hypot(x,y)
    if(len<.001)return
    const offset=(p:Point,k:number):Point=>[p[0]-y*k/len,p[1]+x*k/len,p[2]]
    this.face(c,kind,offset(a,r),offset(b,s),offset(b,-s),offset(a,-r))
  }
  finish(root:T.Group,material:T.ShaderMaterial){
    for(const [sector,m] of this.groups){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(m.xyz,3))
      g.setAttribute('rock',new T.Uint8BufferAttribute(m.ink,4))
      g.setIndex(m.index)
      const mesh=new T.Mesh(g,material)
      mesh.renderOrder=45
      mesh.name='caldera-wall-'+sector
      root.add(mesh)
    }
  }
}

// A single stratified range, cut through by a saddle behind the last altar.
// Ribs drift downhill instead of repeating a strip of triangular peaks.
function crest(x:number,layer:number){
  const u=x+layer*6
  const ridges=Math.abs(Math.sin(u*.126+Math.sin(u*.216)))**3
  const small=Math.abs(Math.cos(u*.44+.65*Math.cos(.325*u)))**4
  const saddle=Math.exp(-Math.pow((x-50)/9,2))
  const y=(.55+1.14*ridges+.66*small+.21*Math.sin(.992*u))
  return [4.7,2.35,1.2][layer]+y*[6,4.2,2.4][layer]*(1-.94*saddle)
}

function divide(m:Wall,layer:number,tier:number){
  const seed=random(2365+layer)
  let previous:Point[]=[]
  const hues=[[0x563349,0x6c4152,0x8f474e],[0x422337,0x553049,0x804050],[0x241a2c,0x37223a,0x5e3946]][layer]
  const z=[-43,-36,-28][layer]
  for(let i=0;i<=306;i++){
    const x=-69+i*.6,h=crest(x,layer)+seed()*.83
    const base=z+.73*Math.sin(x*.65)+seed()*.6
    const drift=.65*Math.cos(x*.46)+1.13*Math.sin(x*.29+layer)
    const row:Point[]=[[x,-8,base+1.3],[x+drift*.7,h*.52,base+.94],
      [x+drift,h-.28-seed()*.83,base+.22],[x+drift,h,base]]
    if(i){
      const c=base>previous[3][2]?hues[1]:hues[0]
      // The cinder rim faces the light even on the shaded side.
      for(let j=0;j<3;j++){
        const ink=j===2 && h>previous[3][1]-.15?hues[2]:j?c:hues[0]
        m.face(ink,stone,previous[j],previous[j+1],row[j+1],row[j])
      }
      if(tier>0 && i%5===0 && h>7){
        const edge:Point=[x+drift*.72,h*.68,base+1.04]
        m.face(hues[1],stone,[x+drift-.51,h-.48,base+.29],[x+drift+.08,h-.44,base+.29],edge)
      }
    }
    previous=row
  }
}

// A broken pipe of basalt. A dark cleavage plane faces away from the light.
// Partial slabs at the broken lip and uneven shelves disrupt the outline.
function stack(m:Wall,x:number,y:number,z:number,w:number,top:number,lean:number,seed:()=>number,tier:number){
  const tall=top-y,dir=Math.sign(tall)
  const light=seed()<.6?0x47253b:0x35243a
  function row(dx:number,dy:number,size:number):Point[]{
    return [[x+dx-w*size,dy,z],[x+dx-.45*w*size,dy-.18*dir*w,z+w*.59*size],
      [x+dx+.44*w*size,dy+.09*dir*w,z+w*.65*size],[x+dx+w*size,dy-.24*dir*w,z-.08*w]]
  }
  let last=row(0,y,1.27)
  const lip=.46+seed()*.45
  const cut=.4+.28*seed()
  const cuts:[number,number,number,boolean?][]=[[lean*.42+w*.17,y+tall*cut,.99]]
  if(dir<0 && w>.72){
    // Old fracture planes pitch in opposite directions at the foot of
    // a pendant. Carve through the last courses to leave a narrow tooth.
    cuts.push([lean*.85,top+1.51*w,.76],[lean*.91,top+1.32*w,.64,true])
  }
  cuts.push([lean*.97,top-.28*w*dir,lip+.07],[lean,top,lip,true])
  for(const [dx,h,size,exposed] of cuts){
    const r=row(dx,h,size)
    for(let k=0;k<3;k++){
      const hue=exposed?[0x713541,0x583044,0x331f30][k]:[light,0x25172c,0x160e1d][k]
      m.face(hue,stone,last[k],r[k],r[k+1],last[k+1])
    }
    last=r
  }
  m.face(dir===1?0x623644:0x733339,stone,...last)
  if(dir<0 && w>.72){
    const point:Point=[x+lean-.18*w,top-w*(.37+.64*Math.cos(x)**2),z+.27*w]
    const bevel:Point=[x+lean+.26*w,top-.36*w,z+.34*w]
    m.face(0x582739,stone,last[0],last[1],point)
    m.face(0x34162b,stone,last[1],last[2],bevel,point)
    m.face(0x77333a,stone,last[2],last[3],bevel)
    m.face(0x2a1528,stone,last[3],last[0],point,bevel)
  }
  if(tier>0 && w>.43){
    const tip=last[1]
    const end:Point=[x+lean*.75-.32*w,top-.31*tall,z+.66*w]
    m.strip(0x6c3041,stone,tip,end,.032,.01)
    if(tier>1)m.strip(0x32141f,stone,[tip[0]+.2,tip[1]-.23,tip[2]],end,.024,.007)
  }
}

// Split basalt banks and the fluted underside of the cavern vault.
function cliffs(m:Wall,tier:number){
  const seed=random(4147),extra=random(715),talus=random(716)
  const banks=[
    [-34,12,5],[-20,8,5],[-9,15,4],[-5,7,2.2],[5.9,4.1,1.6],[10.3,10.2,2],
    [18.6,6,1.5],[21.8,13,2.1],[26,5.3,1.9],[32,8.4,1.9],[35.6,14.1,2.3],[39.8,5,1.7],
    [42.9,9.5,2.1],[46.4,3.5,1.3],[54.8,4.4,1.4],[57.1,11.4,1.8],[61.5,7,3.1],
    [70,16,3.7],[83,8,4],[94,10,5]]
  for(const [x,y,w] of banks){
    const z=-21.8-1.64*seed()
    for(let j=-3;j<=3;j++){
      const u=x+w*j*.4,top=y*(.84+seed()*.23-.124*Math.abs(j)),r=w*(.18+.16*seed())
      stack(m,u,-3,z+seed(),r,top,seed()-.47,seed,tier)
      if(tier>=2)stack(m,u,-3,z+2.1+extra()*.7,r*.63,top*(.19+extra()*.24),extra()*.7,extra,tier)
    }
    if(tier===3)for(let j=0;j<5;j++){
      stack(m,x+w*(talus()*2-1),-2,z+3.28,.14+talus()*.22,.43+talus()*1.77,-.18,talus,tier)
    }
  }
  for(const [x,y,w] of [[-24,11,7],[-5.2,8.6,3.6],[8.8,13.1,4.2],[18,10.5,4.6],
    [30.5,7.55,3.7],[38,11.2,3.6],[64,8.2,7],[80,9,8]]){
    for(let j=-4;j<=4;j++){
      const u=x+w*j*.34,r=w*(.16+seed()*.3)
      stack(m,u,48,-29+seed(),r,y+seed()*4+j*j*.36,(x>49?1:-1)*seed()*2,seed,tier)
      if(tier>0)stack(m,u,23,-26+extra(),r*.28,y+extra()*4+j*j*.27,extra()*.44,extra,tier)
    }
  }
}

// Faceted, slightly splayed stone plinths, with one bronze return.
function pier(m:Wall,x:number,z:number,y:number,w:number,h:number,cap:number,c=0x372236){
  const row=(v:number,r:number):Point[]=>[
    [x-r,v,z],[x-.58*r,v,z+r*.57],[x+.46*r,v,z+r*.57],[x+r,v,z]]
  const a=row(y,w),b=row(h,cap)
  for(let k=0;k<3;k++)m.face([0x763341,c,0x251526][k],ashlar,a[k],b[k],b[k+1],a[k+1])
  m.face(0x814248,ashlar,...b)
}

// The window recesses are not interactable. Broken stair-stepped cornices
// rise into a bent tuning-fork spire at the centres of the old keeps.
function keep(m:Wall,x:number,z:number,y:number,r:number,tier:number){
  pier(m,x,z,-4,r*1.53,y,r)
  for(let j=0;j<3;j++){
    const size=r*(1.12-.124*j)
    pier(m,x,z,y+j*.22*r,size,y+(j+1)*.22*r,size*.93,j===1?0x251728:0x572b39)
  }
  const seat=y+.66*r
  pier(m,x,z,seat,r*.65,seat+r*1.7,r*.57,0x301a30)
  for(let i=-1;i<=1;i++){
    const u=x+i*r*.21
    m.strip(0xcb5334,lamp,[u,seat+.3*r,z+.41*r],[u,seat+1.3*r,z+.41*r],.055*r,.025*r)
  }
  for(const s of [-1,1]){
    const u=x+s*r*.51
    pier(m,u,z,seat+1.5*r,.23*r,seat+3.1*r,.108*r)
    m.strip(0x8c4040,ashlar,[u,seat+3*r,z],[u+s*r*.45,seat+3.57*r,z],r*.11,.01)
  }
  pier(m,x,z,seat+1.72*r,r*.86,seat+1.98*r,r*.81)
  pier(m,x,z,seat+1.98*r,r*.65,seat+2.52*r,r*.14)
  if(tier>0)for(let i=-1;i<=1;i++){
    const u=x+i*r*.31
    m.strip(0x160d1e,ashlar,[u,y-3*r,z+.83*r],[u,y-.13*r,z+.6*r],.083*r,.073*r)
    if(tier>1)m.strip(0x9a3831,lamp,[u,y-1.2*r,z+.74*r],[u,y-.3*r,z+.64*r],.036*r,.018*r)
  }
}

function bridge(m:Wall,x:number,y:number,z:number,end:number,dy:number,tier:number){
  const span=end-x,n=Math.ceil(span*1.6)
  const point=(t:number,rail=false):Point=>[x+span*t,y+dy*t-(rail?1.76:.4)*4*t*(1-t)+(rail?1.96:0),z+.13]
  for(let j=0;j<n;j++){
    const a=j/n,b=(j+1)/n
    m.strip(0x170f21,ashlar,point(a),point(b),.12)
    m.strip(0x763338,ashlar,point(a,true),point(b,true),.059)
    m.strip(0x170e1e,ashlar,point(a),point(a,true),.035)
    if(tier>1){
      const p=point(a)
      if(j%4!==1)m.strip(0xa44736,lamp,[p[0],p[1]-.04,z+.16],[p[0]+.34,p[1]-.04,z+.16],.022)
    }
  }
}

function cities(m:Wall,tier:number){
  const seed=random(56069)
  // The bottom tier is visible between the near falls in a short viewport.
  // The rings above it recede into the haze of the upper chamber.
  for(const [x,y,z,size] of [[-12,1,-19.5,.9],[-4.3,2.3,-20,.71],[5.48,1.8,-20,.91],
    [12.87,2.92,-26,.7],[19.1,3.5,-25,.86],[22.7,1.7,-19.8,.67],
    [32.4,2.27,-19.8,.8],[40.25,2.93,-19.8,.62],[45.34,3.28,-20,.91],[55.43,3.45,-20,1.02],
    [65,6,-22,.89],[76,4,-20,.61]])keep(m,x,z,y,size,tier)
  for(const [x,y,z,end,dy] of [[-4.3,2.7,-20,5.48,-.35],[12.87,3.23,-26,19.1,.62],
    [22.7,1.93,-19.8,32.4,.55],[40.25,3.18,-19.8,45.34,.51],
    [45.34,3.69,-20,55.43,.25],[55.43,3.94,-20,65,2.26]]){
    bridge(m,x,y,z,end,dy,tier)
  }
  // Distant masonry terraced over the fault, not another walkable deck.
  for(const [x,y,z,w] of [[-14,9.8,-32,5],[5.76,8,-31,3.2],[15,9.1,-31,4],[26.65,4.1,-30,2],
    [33,6.2,-31,4.4],[42,7.9,-32,4.3],[59,9.2,-31,4.5],[67,8.4,-31,6]]){
    for(let n=0;n<8;n++){
      const u=x+w*(seed()*2-1),h=y+.44+seed()*3-Math.abs(u-x)*.43
      const r=.24+seed()*.29
      pier(m,u,z+seed(),-.6,r*1.3,h,r)
      pier(m,u,z,h,r*1.2,h+.27,r*1.17)
      if(tier>0)pier(m,u,z,h+.27,r*.66,h+1.07,r*.04)
      if(tier>=2)for(let i=1;i<=3;i++){
        const k=h-i*.69
        m.strip(0xad443c,lamp,[u,k,z+1.35],[u,k+.24,z+1.35],.047)
      }
    }
    keep(m,x,z+2.55,y+1.15,1.13,tier)
  }
  // Obsidian arch, supported by two of the third chamber's fluted cliffs.
  for(const [x,y,z,r] of [[-5,5,-28,4.5],[27,6,-23.6,5.03],[60,7,-26,4.2]]){
    const arc=(i:number,w:number):Point=>[x+Math.cos(i*Math.PI/22)*(r+w),y+Math.sin(i*Math.PI/22)*(r+w),z]
    for(let i=0;i<22;i++){
      const w=.69+seed()*.5
      m.face(i%3===0?0x482639:0x321c30,ashlar,arc(i,0),arc(i+1,0),arc(i+1,w),arc(i,w))
      if(tier>0)m.strip(0x873738,ashlar,arc(i,0),arc(i+1,0),.081)
    }
  }
}

export function ramparts(root:T.Group,material:T.ShaderMaterial,tier:number){
  const wall=new Wall()
  cities(wall,tier)
  cliffs(wall,tier)
  for(let i=2;i>=0;i--)divide(wall,i,tier)
  wall.finish(root,material)
}
