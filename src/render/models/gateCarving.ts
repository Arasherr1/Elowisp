// Tooling for cut stone, cast metal and growing shoots, in the gate's
// unsheared local coordinates. The caller batches every facet into one draw.
export type Point=[number,number,number]
type XY=[number,number]
type Face=(color:number,surface:number,...points:Point[])=>void
export type Family='solar'|'tide'|'bloom'
export const Surface={stone:0,plant:1,veil:2,bronze:3,inlay:4,gem:5} as const
const {stone,plant,bronze,inlay,gem}=Surface
const ink=0x101e28, slate=0x48585c, cut=0x26363e, edge=0x70817d, sun=0xa5b1a4
const umber=0x392b29,rust=0x634731,metal=0x997348,gilt=0xc49b58,glint=0xebd19a
const tau=Math.PI*2

export function carving(face:Face,family:Family,detail:number){
  const solar=family==='solar', bloom=family==='bloom'
  // A strip cut with a flat graver. Use a narrow dark bed behind raised lines.
  function line(c:number,k:number,z:number,w:number,...path:XY[]){
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[x,y]=path[i]
      const s=w*.5/Math.hypot(x-a,y-b),u=(y-b)*s,v=(a-x)*s
      face(c,k,[a-u,b-v,z],[a+u,b+v,z],[x+u,y+v,z],[x-u,y-v,z])
    }
  }
  function box(c:number,k:number,x:number,y:number,z:number,w:number,h:number){
    face(c,k,[x-w*.5,y,z],[x+w*.5,y,z],[x+w*.5,y+h,z],[x-w*.5,y+h,z])
  }
  function cabochon(x:number,y:number,z:number,rx:number,ry:number,n:number,c:number,k:number){
    const rim=(i:number):Point=>[x+Math.sin(i*tau/n)*rx,y+Math.cos(i*tau/n)*ry,z]
    for(let i=0;i<n;i++){
      const tone=[.45,.2,.46,.75,.96,.69,.86,1][Math.floor(i*8/n)]
      face(k===gem?Math.round(255*tone)*0x010101:c,k,rim(i),rim(i+1),[x-rx*.19,y+ry*.24,z+.009])
    }
  }
  // Fold each leaf around a single raised rib.
  function leaf(a:number,b:number,x:number,y:number,w:number,z:number,petal=false){
    const mid:Point=[(a+x)*.5,(b+y)*.5,z+.008]
    const base:Point=[a,b,z],tip:Point=[x,y,z+.004]
    const s=w/Math.hypot(x-a,y-b)
    for(const side of [-1,1]){
      const u=side*(y-b)*s,v=side*(a-x)*s
      const ridge:Point=[mid[0]+u,mid[1]+v,z]
      const pigment=side>0?0x234d48:solar?0xab592d:0x376653
      const lit=side>0?0x657b48:solar?0xe7a643:0xa1b76c
      face(petal?(side>0?0x595959:0xb0b0b0):pigment,petal?gem:plant,base,ridge,mid)
      face(petal?(side>0?0x989898:0xececec):lit,petal?gem:plant,mid,ridge,tip)
    }
  }
  function base(s:number){
    const x=.848*s
    // Narrow inner reveal, cut back behind the light-catching lip.
    face(cut,stone,[s*.67,0,.23],[s*.67,2.63,.23],[s*.67,2.63,-.185],[s*.67,0,-.185])
    for(const z of [-.09,.11]){
      face(0x929292,inlay,[s*.668,.04,z],[s*.668,2.59,z],[s*.668,2.59,z+.042],[s*.668,.04,z+.042])
    }
    // Recessed panels with oblique joints. Keep the bevel and battered
    // outside profile of the load-bearing stones.
    for(const [i,[y,h]] of [[.006,.264],[.566,.46],[1.049,.84],[1.911,.369],[2.58,.177]].entries()){
      const a=x-.146,b=x+.146,t=y+h
      const z=.253
      face(ink,stone,[a,y,z],[b,y,z],[b,t,z],[a,t,z])
      face(i%2?slate:cut,stone,[a+.031,y+.056,z+.007],[b-.038,y+.022,z+.007],
        [b-.025,t-.071,z+.007],[b-.069,t-.015,z+.007],[a+.025,t-.013,z+.007])
      face(edge,stone,[a,y+.04,z+.005],[a+.04,y+.072,z+.01],[a+.031,t-.021,z+.012],[a,t,z+.003])
      face(s<0?sun:edge,stone,[a,t-.014,z+.007],[b-.03,t-.052,z+.012],[b,t,z+.006],[a,t,z+.007])
      if(detail>0 && i!==2){
        line(ink,stone,.273,.026,[x-.076,t],[x-.009,t-.064],[x-.045,t-.103],[x+.033,t-.17])
      }
    }
    // Worn caps, rivet seat and a stepped footing.
    for(const y of [.42,2.44]){
      box(umber,bronze,x,y-.14,.288,.337,.255)
      for(const h of [-.112,.063]){
        box(metal,bronze,x,y+h,.291,.33,.048)
        box(s<0?glint:gilt,bronze,x,y+h+.031,.294,.311,.022)
      }
      cabochon(x,y-.012,.303,.104,.114,4,gilt,bronze)
      cabochon(x,y-.012,.316,.077,.083,4,ink,stone)
      cabochon(x,y-.012,.326,.046,.061,4,0,gem)
    }
    for(let i=0;i<2;i++){
      const y=.063+i*.093
      box(slate,stone,x,y,.272,.32-i*.03,.066)
      box(sun,stone,x,y+.046,.275,.31-i*.03,.02)
    }
    for(const side of [-1,1]){
      const u=x+side*.121
      box(metal,bronze,u,.57,.27,.025,1.71)
      box(side===-s?0xcccccc:gilt,side===-s?inlay:bronze,u,.59,.274,.022,1.66)
    }
  }
  function script(s:number){
    const x=.848*s
    // Broken sun wheel, forked stream or a paired seed. The same terminal
    // diamond is repeated on both sides of the doorway.
    const paths:XY[][]=[
      [[0,.41],[0,.23],[-.072,.116],[0,0],[.072,.116],[0,.23]],
      [[0,-.41],[0,0]]
    ]
    if(solar)paths.push([[-.084,-.095],[0,-.203],[.084,-.095]])
    else if(bloom)paths.push([[-.085,-.05],[-.068,-.199],[0,-.252],[.068,-.199],[.085,-.05]])
    else paths.push([[-.076,-.163],[0,-.095],[.076,-.163]],[[0,-.255],[.075,-.32]])
    box(ink,stone,x,1.06,.269,.205,.813)
    for(const path of paths){
      const pts=path.map(([u,v]):XY=>[x+s*u,1.47+v])
      line(ink,stone,.273,.071,...pts)
      line(0xcccccc,inlay,.278,.032,...pts)
    }
    for(const j of [-1,1])cabochon(x,1.47+j*.522,.276,.061,.093,4,gilt,bronze)
  }
  function branches(s:number){
    const a=.848*s,b=a+.108*s
    const root:XY[]=[[a-.094*s,.02],[b,.24],[b-.054*s,.57],[a-.144*s,.78],[a-.15*s,.97]]
    line(0x362c31,plant,.30,.073,...root)
    line(0x976843,plant,.307,.032,...root)
    line(0x49323b,plant,.309,.04,[a+.09*s,.04],[b,.24],[a,.33])
    const long=s===(solar?1:-1)
    const n=long?8:4
    const vine:XY[]=[]
    for(let i=0;i<n;i++){
      const y=2.995-i*.134,u=s*(.875+.089*Math.sin(.9+i*1.1))
      vine.push([u,y])
      const sign=(i%2?1:-1)*s
      leaf(u,y,u+sign*.139,y-.158,.052,.331,!!(bloom && i===3))
    }
    line(0x102d2b,plant,.323,.054,...vine)
    line(0x657b48,plant,.326,.022,...vine)
    for(let i=0;i<(long?3:2);i++){
      const y=.13+.149*i
      leaf(a-s*.135,y,a+s*.025,y+.16,.064,.325,bloom&&i===1)
    }
    // Leave a gap above each root. The crown sheds seeds, crystals
    // or petals onto opposite shoulders, catching a few in the metalwork.
    if(solar){
      for(const j of [-1,1])leaf(a,2.035,a+j*.126,2.136,.043,.336)
      leaf(a,2.028,a+.02*s,2.193,.05,.337)
    }else if(bloom){
      for(let k=0;k<4;k++){
        const t=k*.5*Math.PI+.42
        leaf(a,2.078,a+.137*Math.cos(t),2.078+.139*Math.sin(t),.056,.332,true)
      }
      cabochon(a,2.078,.35,.051,.057,4,glint,bronze)
    }else{
      cabochon(a,2.078,.336,.066,.132,4,0,gem)
      for(const j of [-1,1])leaf(a,2.,a+j*.137,2.098,.034,.334,true)
    }
    if(detail>0){
      leaf(b-.012*s,1.71,b-.097*s,1.59,.044,.31)
      leaf(a,.26,a-.115*s,.172,.054,.332)
    }
  }
  function crown(){
    // Work downward from the old roof. Leave the existing destination
    // mark, secret flower and checkmark in their own clear band.
    const cy=2.796
    const pt=(a:number,r:number,z:number):Point=>[Math.sin(a)*r,cy+Math.cos(a)*r,z]
    for(const s of [-1,1]){
      const p=(x:number,y:number,z=.335):Point=>[s*x,y,z]
      face(ink,stone,p(.045,2.97),p(.99,2.98),p(.939,2.688),p(.636,2.498),p(.267,2.501))
      face(s<0?slate:cut,stone,p(.115,2.967,.339),p(.963,2.961,.339),p(.901,2.713,.339),p(.626,2.567,.339),p(.231,2.543,.339))
      const band:XY[]=[[s*.185,2.592],[s*.54,2.592],[s*.788,2.766],[s*.94,2.766]]
      line(umber,bronze,.341,.103,...band)
      line(gilt,bronze,.345,.039,...band)
      const wire:XY[]=[[s*.189,2.667],[s*.457,2.667],[s*.76,2.871]]
      line(ink,stone,.346,.076,...wire)
      line(0xd0d0d0,inlay,.348,.036,...wire)
      cabochon(s*.765,2.866,.35,.055,.055,4,0,gem)
      leaf(s*.74,2.91,s*.369,2.83,.075,.351,bloom)
      leaf(s*.843,2.94,s*.597,3.066,.06,.349)
    }
    if(solar){
      for(let i=0;i<12;i++){
        const a=tau*i/12
        const tip=pt(a,i%3===0?.407:.325,.362)
        tip[1]=Math.min(2.99,Math.max(2.52,tip[1]))
        face(i%2?gilt:metal,bronze,pt(a-.286,.202,.357),tip,pt(a,.22,.36))
        face(i%2?rust:glint,bronze,pt(a,.22,.36),tip,pt(a+.286,.202,.357))
      }
      cabochon(0,cy,.367,.25,.25,12,umber,bronze)
      cabochon(0,cy,.377,.208,.208,12,gilt,bronze)
    }else if(bloom){
      for(let i=0;i<8;i++){
        const a=(i+.5)*tau/8
        const [x,y]=pt(a,.301,.35)
        leaf(0,cy,x*1.24,cy+(y-cy)*.78,.097,.357,true)
      }
    }else{
      for(const s of [-1,1]){
        leaf(s*.109,cy-.129,s*.398,cy+.079,.067,.355,true)
        leaf(s*.159,cy-.031,s*.305,cy+.172,.061,.355,true)
      }
      cabochon(0,cy-.014,.368,.209,.283,4,gilt,bronze)
    }
    const n=solar?10:bloom?6:4,h=solar?.164:bloom?.159:.235
    cabochon(0,cy-.014,.379,.162,h,n,ink,bronze)
    cabochon(0,cy-.014,.389,.126,h*.8,n,0,gem)
  }
  for(const s of [-1,1]){
    base(s)
    script(s)
    branches(s)
  }
  crown()
}
