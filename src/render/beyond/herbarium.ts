// Draw at the authored scale. A byte is a palette index, zero cuts through
// the folded leaf. Local coordinates run from the petiole towards its tip.
export const plants=['fern','shield','ginger','ivy','ginkgo','pennant','iris','fan'] as const
export type Plant=typeof plants[number]
export const tileW=64,tileH=96
export function herbarium(){
  const bytes=new Uint8Array(tileW*plants.length*tileH)
  let slot=0
  function dot(x:number,y:number,ink:number){
    x=Math.round(x)
    y=Math.round(y)
    if(x<1 || x>62 || y<0 || y>94)return
    bytes[x+tileW*(slot+y*plants.length)]=ink
  }
  function stroke(x:number,y:number,u:number,v:number,width:number,ink:number){
    const dx=u-x,dy=v-y,n=Math.ceil(1.5*Math.hypot(dx,dy))
    for(let i=0;i<=n;i++){
      const t=i/n
      dot(x+dx*t,y+dy*t,ink)
      if(width>1)dot(x+dx*t-1,y+dy*t,ink)
    }
  }
  // A curved lance with a shaded side, sunward facet and bright central rib.
  function lance(x:number,y:number,u:number,v:number,w:number,bend:number,ink:number){
    const dx=u-x,dy=v-y,d=Math.hypot(dx,dy)
    const cx=dy/d,cy=-dx/d
    const n=Math.ceil(d*2)
    for(let i=0;i<=n;i++){
      const t=i/n,k=Math.sin(Math.PI*t),width=w*k**.77
      const a=x+dx*t+cx*k*bend,b=y+dy*t+cy*k*bend
      for(let j=-width;j<=width;j+=.48){
        const tone=ink+(j<0?1:0)+(t>.57?1:0)
        dot(a+cx*j,b+cy*j,j>width-.86?ink-1:tone)
      }
      dot(a,b,t<.84?ink+2:ink+1)
    }
  }

  const stem=(y:number)=>32+3*Math.sin(y*.068)
  for(let y=0;y<92;y++)stroke(stem(y),y,stem(y+1),y+1,2,3)
  for(const side of [-1,1])for(let i=0;i<11;i++){
    const y=10+6.93*i+(side>0?2:0),x=stem(y)
    const span=side*(7+18*Math.sin((.24+i*.083)*Math.PI))
    lance(x,y,x+span,y+10+i*.48,3.2-i*.11,side*2.8,2+(i%3===1?1:0))
    if(i<8)stroke(x,y,x+span*.6,y+3,1,5)
  }
  lance(stem(79),79,32,94,3,2,3)

  slot++
  stroke(32,0,32,83,2,3)
  // A heart-shaped colocasia, with short incisions at the outer veins.
  for(let y=12;y<=93;y++){
    const t=(y-12)/81,centre=31+Math.sin(t*6.2)*2
    const width=27*Math.sin(Math.PI*t**.68)**.71
    for(let x=3;x<=61;x++){
      const u=Math.abs(x-centre)/width
      const rib=(y-.66*Math.abs(x-centre)+Math.sin(x*.26)*1.6)/11
      const phase=rib-Math.floor(rib)
      if(y<25-.61*Math.abs(x-centre)||u>1-.23*Math.max(0,1-Math.abs(phase-.5)*7))continue
      const v=phase<.12?1:phase>.79?-1:0
      const tone=(x<centre?4:3)+v-(u>.79?1:0)
      dot(x,y,Math.abs(x-centre)<1.35?5:tone)
      if(u>.5&&phase<.1&&x%7<2)dot(x,y+1,5)
    }
  }

  slot++
  stroke(31,0,31,87,2,1)
  for(const s of [-1,1]){
    lance(32,3,31+s*23,49,6,s*5,2)
    lance(32,14,32+s*13,64,4,-s*2,2)
  }
  for(let i=0;i<8;i++){
    const side=i%2?-1:1,h=36+i*6.4
    lance(32-side*5,h,32+side*(17-i),h+14,5.8-i*.29,side*5,2+i%2)
  }
  lance(31,75,29,93,5,1,3)

  slot++
  for(let i=0;i<3;i++){
    const length=[71,92,58][i]
    const at=(y:number)=>14+17*i+3*Math.sin(y*.16+i)+3*Math.sin(y*.087)
    for(let j=0;j<length;j++)stroke(at(j),j,at(j+1),j+1,1,2)
    for(let j=0;j<length-5;j+=6){
      const side=j%12===0?-1:1
      lance(at(j),j,at(j)+side*(6+3*Math.cos(j+i)),j+9,3.6,side*1.6,2+(j%18===0?1:0))
    }
  }

  slot++
  // Staggered fans of split ginkgo leaves. The thin stem stays visible in
  // the shaded notch. Pixel bands run from each fan's base to its rim.
  const ginkgo=(x:number,y:number,dir:number,r:number,ink:number)=>{
    for(let i=-23;i<=23;i++){
      const theta=i/22,a=dir+theta*1.04
      const l=r*(1-.32*Math.max(0,1-9*Math.abs(theta))+.046*Math.sin(18*theta))
      for(let k=0;k<=l;k+=.47){
        const tone=k>l-1.8?5:k<l*.33?ink-1:ink+Number(theta<-.12||i%7===0)
        dot(x+k*Math.sin(a),y+k*Math.cos(a),tone)
      }
    }
  }
  for(let j=0;j<76;j++)stroke(stem(j),j,stem(j+1),j+1,2,2)
  ginkgo(29,75,.27,18,4)
  for(let i=8;i>=0;i--){
    const y=i*7+13,x=stem(y),side=i%2?-1:1
    const u=x+side*(10+i%3*2)
    stroke(x,y,u,y+7,1,3)
    ginkgo(u,y+7,side*.92,14-(i%4)*1.12,2+i%3)
    if(i%2)ginkgo(x,y+.18,.22,12,2)
  }

  slot++
  for(const s of [-1,1]){
    let x=32,y=1
    for(let i=0;i<8;i++){
      const u=32+Math.sin(i*.35)*s*14,v=y+8
      stroke(x,y,u,v,1,2)
      lance(u,v,u+s*14,v+9,3,s*3,2)
      if(i>1)lance(u,v,u-s*10,v+12,3.4,s*1.2,3)
      x=u;y=v
    }
    lance(x,y,x+s*6,81,4,-s*2,2)
    lance(x,y,x,92,5.6,0,3)
    stroke(x-2,83,x-1,89,1,5)
  }

  slot++
  for(let i=0;i<8;i++){
    const x=7+i*7,h=33+(i*19)%38
    lance(32,0,x,h,3.6,Math.cos(x)*4,2)
  }
  for(const [x,y] of [[17,59],[44,68],[28,77]]){
    stroke(32,1,x,y,1,2)
    for(const s of [-1,1])lance(x,y,x+s*12,y+8,4,s*7,3)
    lance(x,y-2,x+1,y+16,4,1,3)
    stroke(x,y,x,y+5,2,5)
  }

  slot++
  function coral(x:number,y:number,a:number,w:number,h:number,n:number){
    const u=x+h*Math.sin(a),v=y+h*Math.cos(a)
    stroke(x,y,u,v,w,n>1?2:3)
    stroke(x+1,y,u+1,v,1,n>1?3:4)
    if(n===0){dot(u,v,5);dot(u-1,v,5);return}
    coral(u,v,a*.35-.53,w-1,h*.84,n-1)
    coral(u,v,a*.35+.41,w-1,h*.89,n-1)
    if(n===2)coral(u,v,.06,1,h*1.37,1)
  }
  coral(32,1,.07,5,23,4)
  coral(32,1,-.89,4,20,3)
  coral(32,1,.8,4,19,3)
  return bytes
}
