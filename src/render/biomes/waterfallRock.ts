import { random } from '../art'
import type { Grove, Point } from './mesh'
import { blend } from './palette'

// Local coordinates looking into the cleft. The spill, inset shelf and
// rock formations all share the same handedness.
export interface Spring {
  point:(u:number,y:number,v:number)=>Point
  seed:number
  height:number
  shelf:number
  width:number
  bend:number
  hand:number
  echo:boolean
}

export type Mineral=(p:Point,radius:number,height:number,lean:number,amethyst?:boolean)=>void

// A broken front edge shared by the bedding planes of one outcrop.
// The back half is buried in the ridge. Recess each foot under the next
// shelf to form dark seams without decals or additional lighting passes.
export function escarpment(g:Grove,site:Spring,mineral:Mineral){
  const {point,seed,height:h,shelf,width,bend,echo,hand}=site
  const roll=random(seed*8101)
  const [deep,shade,face,sun]=g.p.stone
  const wet=echo?0x506397:0x357886
  const glint=echo?0x94a3d4:0x7bcad1
  const chips=random(593*seed)
  function ledge(u:number,y:number,v:number,r:number,d:number,thickness:number,moisture:number){
    const tilt=(roll()-.5)*Math.min(.61,r*.84)
    const slope=roll()*.63-.38
    const edges=[[-1,-.13],[-.87,.54],[-.29,.88],[.31,.91],[.85,.56],[1,-.16]]
    const lip=edges.map(([a,b])=>{
      const dx=a+(roll()-.5)*.31
      const dz=b+(roll()-.5)*.37
      const dy=tilt*dx+(roll()-.5)*Math.min(.29,thickness*.44)
      return (scale:number,drop:number,offset=0)=>point(
        u+r*(scale*dx+drop*slope),y+dy-thickness*drop,v+d*dz*scale+offset)
    })
    const crown=point(u,y+.025,v-d*.36)
    const foot=point(u+r*slope,y-thickness,v-d*.42)
    const stone=blend(face,wet,moisture)
    for(let j=1;j<lip.length;j++){
      const l=lip[j-1],r=lip[j]
      const cap=Math.min(.24,.115/thickness)
      const a=l(1,0),b=r(1,0),c=r(.96,cap),e=l(.96,cap)
      const f=l(.83,1),k=r(.83,1)
      const lit=j<3?.96:.43
      const rim=blend(stone,moisture>.4?glint:sun,(.13+roll()*.45)*lit)
      const dark=blend(deep,shade,.32+roll()*.57)
      g.surface('stone',blend(stone,rim,roll()),crown,a,b)
      g.surface('stone',j===4?shade:blend(face,rim,.71),a,b,c,e)
      const basalt=blend(dark,stone,(.15+roll()*.63)*lit)
      g.surface('stone',basalt,e,c,k,f)
      g.face(deep,foot,f,k)
      // Fracture across the bevel and an occasional exposed seam of calcite.
      if(thickness>.5 && chips()<.42){
        const v=.23+.46*chips()
        const along=(p:Point,q:Point,t:number,d:number):Point=>[
          p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t+d]
        const notch=along(a,b,v,.008)
        const fissure=along(along(e,f,.35,0),along(c,k,.4,0),v*.73,.027)
        g.face(deep,notch,along(a,b,v+.14,.012),fissure)
        g.face(deep,fissure,along(fissure,e,.11,.018),along(f,k,.45,.013))
        const tint=blend(stone,glint,[.05,.38,.69][g.quality]*moisture)
        g.face(tint,e,notch,along(e,c,.13,.018))
        const seam=.13+chips()*.47
        const line=blend(basalt,stone,[.15,.45,.76][g.quality])
        g.face(line,along(e,f,seam,.014),along(c,k,seam+.12,.014),along(c,k,seam+.19,.016))
      }
    }
  }

  // Rear cleft, staggered inclined shoulders and a projecting tongue of rock
  // dividing the side stream. Leave a notch open at the source.
  ledge(0,h-.18,-1,1.46,.83,h+.53,.1)
  ledge(-bend,h-.06,-.63,width*.76,.64,.54,.88)
  for(const side of [-1,1]){
    const high=side<0
    const top=h+(high?.16+roll()*.32:-.37-roll()*.5)
    const axis=side*(width*.49+.36)-bend
    // Stagger the outer buttress and the inside flank. A projecting bed
    // tapers back to the source, opening into talus towards the waterline.
    const rise=high?.68:.48
    ledge(axis+side*.42,top*rise,-.71,.84,.87,top*rise+.67,.12)
    ledge(axis+side*.51,top*.31,-.23,.76,.86,top*.31+.73,.26)
    const count=Math.ceil(top/1.54)+1
    let y=top
    for(let i=0;i<count;i++){
      const t=i/count
      const size=(y+.6)/(count-i)*(i===count-1?1:.58+roll()*.78)
      const r=.39+t*.48+.23*roll()
      ledge(axis+side*(t*.68-.14+.23*roll()),y,-.57+.69*t,r,.55+.38*roll(),size+.31,.11+.45*roll())
      if(i===1 || i===count-1)
        ledge(axis+side*(t*.43-.24),y-.15,.06,r*.67,.37,.24+.16*roll(),.87)
      y-=size
    }
    // Broken fins of basalt undercut the taller beds, with small shelves
    // facing the reflected light at intervals.
    ledge(side*1.51,.38+roll()*.39,.37,.78,.51,1.43,.52)
    ledge(side*1.85,.64+top*.23,-.08,.46,.69,1.42+top*.23,.35)
    ledge(side*1.55,.36+top*.14,.44,.36,.4,.87,.72)
    const dir=hand*side
    mineral(point(axis,top-.11,-.42),high?.18:.13,high?.77:.53,dir*.31)
    mineral(point(axis+.18*side,top-.11,-.39),.094,.38,dir*.28,!high)
  }
  ledge(.79,shelf,.18,.56,.54,.55,.99)
  ledge(1.17,shelf-.32,-.05,.57,.72,.74,.64)
  ledge(-1.14,h*.29,.19,.56,.53,.79,.65)
  mineral(point(1.04,shelf-.095,.54),.132,.59,.17*hand,true)
  mineral(point(-1.34,.37,.84),.14,.6,-.27*hand)

  // Broken wet rim with two openings for the outflow, plus skerries.
  for(const side of [-1,1]){
    ledge(side*1.62,.28,.84,.58,.59,.95,.9)
    ledge(side*1.47,.12,1.38,.42,.45,.83,.91)
    ledge(side*1.13,.055,1.76,.32,.33,.76,.86)
    ledge(side*1.66,-.31,1.81,.33,.28,.41,.77)
    const [x,,z]=point(side*1.44,0,1.05)
    g.bed?.obstruction(x,z,.74)
    g.bed?.reflect(x,z+.7,.45,.85,108)
  }
  ledge(-.21,.03,1.89,.33,.28,.75,.79)
  ledge(-.09,-.19,2.11,.29,.32,.49,.67)
  ledge(.85,.04,1.86,.29,.26,.77,.88)
  ledge(-1.1,-.35,2.09,.35,.31,.32,.9)
  ledge(.53,-.4,2.21,.21,.23,.29,.85)
}
