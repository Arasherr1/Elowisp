// The camera never sees the back. Grow strips over a convex rock profile
// instead of building closed solids with unseen internal walls.
export function garden({seed,palettes}) {
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const strips=[],faces=[]
  const swatch=Object.values(palettes).flat().map(x=>parseInt(x,16))
  const face=(tier,color,...points)=>faces.push({tier,color,points})
  function sweep(tier,bands,ring,samples=24) {
    strips.push({tier,bands,rows:Array.from({length:samples+1},(_,i)=>ring(i/samples))})
  }

  // A submerged base, a fluted cornice, three broken buttresses. Upper
  // tiers catch the reflected glow. All three profiles share an eroded seam.
  function rib(x,y,z,w,h,lean) {
    const cut=[-.45,-.03,.21,-.19,.15]
    const profile=t=>[-1,-.57,.14,.67,1].map((u,i)=>[
      x+w*(u*(.84+.16*t)+lean*t+.08*Math.sin(t*6)),
      y+t*h+(t*cut[i]-.16*Math.cos(t*2.7+u))*w,
      z+w*[0,.34,.45,.28,.05][i]+t*.16
    ])
    sweep(0,[0,1,2,0],profile)
    const edge=profile(1)
    for(let i=0;i<4;i++) {
      face(0,i===1?4:3,edge[i],edge[i+1],[x+lean*w+.1,y+h+.28,z-.05])
    }
  }
  rib(-.4,-1.7,-.7,1.91,6.12,.10)
  rib(-1.28,-1.7,.1,.76,5.49,-.1)
  rib(.39,-1.7,.04,1.14,5.86,.28)
  rib(1.37,-1.7,-.31,.53,5.29,.19)

  // Diagonal cleavage planes, a bright bevel and paired shoulder facets.
  // Elongate each blade along its own axis so a fan reads in silhouette.
  function prism(x,y,z,w,h,lean,c) {
    const twist=(rand()-.5)*.24
    const row=(v,scale,slash)=>[-1,-.38,.54,1].map((u,i)=>[
      x+lean*v+w*(u*scale+twist*v*v),
      y+h*v-u*lean*w/h+slash*w*u,
      z+w*scale*[0,.66,.49,.06][i]+.16*v
    ])
    const foot=row(0,.61,0),lower=row(.40,.98,-.53),upper=row(.50,1,-.46)
    const rim=row(.82,.83,.31),tip=[x+lean+w*.18,y+h,z+w*.15+.12]
    for(let i=0;i<3;i++) {
      face(0,c+[1,0,1][i],foot[i],foot[i+1],lower[i+1],lower[i])
      face(0,c+[2,1,2][i],lower[i],lower[i+1],upper[i+1],upper[i])
      face(0,c+[3,2,1][i],upper[i],upper[i+1],rim[i+1],rim[i])
      face(0,c+[4,3,2][i],rim[i],rim[i+1],tip)
    }
    const cut=(v,u)=>{
      const p=upper[1].map((k,i)=>k+(rim[1][i]-k)*v+(rim[2][i]-rim[1][i])*u)
      p[2]+=.022
      return p
    }
    face(1,c+4,cut(.03,0),cut(.99,0),cut(.93,.081))
  }
  prism(-1.15,3.54,-.22,.48,2.77,-1.44,10)
  prism(-.49,3.91,-.44,.68,4.96,-.54,5)
  prism(.08,3.95,-.37,.54,3.78,1.12,10)
  prism(.94,3.69,-.21,.53,2.42,1.66,5)
  prism(-.66,3.99,.13,.43,2.31,-.23,10)
  prism(.11,4.02,.16,.51,2.53,.61,5)
  prism(1,3.97,.16,.24,1.22,.76,10)

  // Opposed leaflets taper towards the pendent end of each frond.
  function frond(x,y,z,d,h,tier) {
    const curve=t=>[x+d*Math.sin(1.74*t),y+.49*Math.sin(3.42*t)-t*t*h,z+.24*t]
    sweep(tier,[16],t=>{
      const [x,y,z]=curve(t)
      return [[x-.027,y-.03,z],[x+.027,y+.03,z]]
    })
    for(let j=1;j<=7;j++) {
      const t=j/8
      const [a,b,c]=curve(t)
      const dir=j%2?1:-1,w=(.44+rand()*.19)*(1-.53*t)
      const bend=[a+dir*.52*w,b-.17*w,c+.1]
      const tip=[a+dir*w,b-w*.72,c+.15]
      face(tier,17,[a,b,c],bend,[tip[0],tip[1]+.28*w,tip[2]])
      face(tier,16,[a,b,c],[bend[0],bend[1]-.41*w,c+.05],tip)
      if(j%2===0)face(2,18,bend,tip,[tip[0],tip[1]+.28*w,tip[2]])
    }
    const [a,b,c]=curve(1)
    const l=[a-.074,b-.13,c],r=[a+.074,b-.13,c]
    face(tier,18,[a,b,c],l,r)
    face(tier,19,l,r,[a,b-.26,c])
  }
  frond(.63,4.39,.59,1.46,1.65,0)
  frond(-1,4.01,.57,-.56,1.02,1)
  frond(.88,4.2,.69,.39,.56,2)
  // Fold a crown over each junction between the stone and the fronds.
  function rosette(x,y,z,scale,n){
    for(let i=0;i<n;i++){
      const a=i*2.39,h=(.59+rand()*.53)*scale
      const u=Math.cos(a)*h,v=Math.sin(a)*h
      const tilt=.49+.47*rand()
      const origin=[x,y,z]
      const tip=[x+u,y+v*tilt,z+.12]
      const fold=[x+u*.36,y+v*.45*tilt,z+.22]
      const l=[x+u*.47+v*.19,y+v*.42*tilt-u*.17,z+.14]
      const r=[x+u*.47-v*.19,y+v*.42*tilt+u*.17,z+.14]
      face(0,i%2?16:17,origin,l,tip,fold)
      face(0,15,origin,fold,tip,r)
      if(i%3===0)face(1,18,[fold[0],fold[1],fold[2]+.01],tip,[fold[0]+v*.081,fold[1]-u*.06,fold[2]+.01])
    }
  }
  rosette(.66,4.14,.79,1,7)
  rosette(-1.11,4,.65,.71,5)
  return {swatch,strips,faces}
}

// Keep a cross section whenever any of its spines exceeds the error bound.
// Refining all rails at the same sample index avoids cracks along joins.
function simplify(rows,tolerance) {
  function visit(a,b) {
    let pick=-1,error=tolerance**2
    for(let i=a+1;i<b;i++) {
      const f=(i-a)/(b-a)
      rows[i].forEach((p,j)=>{
        const d=p.reduce((s,n,k)=>s+(n-rows[a][j][k]*(1-f)-rows[b][j][k]*f)**2,0)
        if(d>error){error=d;pick=i}
      })
    }
    return pick===-1?[rows[a]]:[...visit(a,pick),...visit(pick,b)]
  }
  return [...visit(0,rows.length-1),rows.at(-1)]
}

export function mesh({strips,faces},tolerance=0) {
  const output=[...faces]
  for(const {tier,bands,rows} of strips){
    const curve=tolerance?simplify(rows,tolerance):rows
    for(let j=1;j<curve.length;j++){
      const a=curve[j-1],b=curve[j]
      bands.forEach((color,i)=>output.push({tier,color,points:[a[i],a[i+1],b[i+1],b[i]]}))
    }
  }
  return output
}
