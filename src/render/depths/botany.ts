import { random } from '../art'

// Bottom-up indexed pixel art. 0 is a cutout, 1–7 are the pigments, 8
// marks phosphor. The web of veins stays on the leaf as the frond bends.
export const cell=80,rows=8
export function pigments(){
  const bits=new Uint8Array(cell*cell*rows)
  for(let row=0;row<rows;row++){
    const r=random(8719+row*557)
    function mark(x:number,y:number,shade:number){
      x=Math.round(x);y=Math.round(y)
      if(x>=1&&x<cell-1&&y>=0&&y<cell-1)bits[x+cell*(y+cell*row)]=shade*30
    }
    // A pressure stroke with a rib, a serrated edge and a hooked tip.
    function leaf(x:number,y:number,dx:number,dy:number,w:number,curl:number,tone:number){
      const len=Math.hypot(dx,dy),steps=Math.ceil(len*1.9)
      for(let j=0;j<steps;j++){
        const t=j/steps,bow=t*(1-t)*4*curl
        const u=x+dx*t-dy*bow/len,v=y+dy*t+dx*bow/len
        const width=w*Math.pow(Math.sin(t*Math.PI),.67)*(.83+.26*t)*(j%11<3?.79:1)
        for(let k=-Math.floor(width);k<=width;k++){
          const shade=k===0?tone+2:k>0?tone:tone+1
          mark(u-k*dy/len,v+k*dx/len,shade-Number(t<.26))
        }
      }
    }
    function bulb(x:number,y:number,d:number,tone:number){
      for(let i=-d;i<=d;i++)for(let j=-d;j<=d;j++){
        if(Math.abs(j)+Math.abs(i)<d*1.6)mark(x+i,y+j,i===-1&&j===1?8:i>j?tone-2:tone)
      }
    }
    switch(row){
    case 0: // Paired pinnae of a maidenhair fern
      for(const [a,h,bend] of [[15,55,-15],[64,47,16],[45,74,-7]]){
        for(let i=0;i<h;i++){
          const t=i/h,x=40+(a-40)*t+bend*t*(1-t)
          if(i>8&&i%5===0)for(const side of [-1,1]){
            const w=(8+5*r())*Math.sin(t*2.98)
            leaf(x,i,w*side,3+w*.64,2.3,side,2+(i>23?1:0))
          }
          mark(x,i,5);mark(x+1,i,2)
        }
      }
      break
    case 1: // Prostrate cushion with tiny lanterns
      for(let j=0;j<70;j++){
        const x=6+r()*68,y=r()*15,h=(12+r()*34)*(1-.57*Math.abs(x-40)/34)
        leaf(40+(x-40)*.83,y-8,(x-40)*.26,h,4,3*Math.cos(j),2+j%2)
        if(j%4===0)bulb(x,h+y-6,2,6+j%3)
      }
      break
    case 2: // Veined calyx
      for(const j of [-2,2,-1,1,0])leaf(40,1,17*j,40-4*Math.abs(j),7,2*j,2)
      for(let i=0;i<47;i++){mark(40,i,4);mark(41,i,3)}
      for(let i=-4;i<=4;i++)leaf(40,41,i*6,33-6*Math.abs(i),5,-i*1.4,4+(i%2))
      for(let i=-3;i<=3;i++)bulb(40+i*2,45+6*Math.sin(i*6),2,7)
      break
    case 3: // Red thread lily, six pointed petals
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        leaf(40,35,Math.sin(a)*35,Math.cos(a)*33,8,5,2+i%2)
      }
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3+.22
        leaf(40,35,Math.sin(a)*23,Math.cos(a)*23,6,-3,4+j%2)
      }
      bulb(40,35,6,5)
      for(let i=0;i<12;i++)bulb(40+6*Math.sin(i*2.4),35+4*Math.cos(i*2.4),1,8)
      break
    case 4: // Drooping chains of dew, pivot at the upper edge
      for(let i=-3;i<=3;i++){
        const h=72-Math.abs(i)*12-r()*14
        for(let j=0;j<h;j++){
          const x=40+9*i+Math.sin(.14*j+i)*3
          mark(x,j,3)
          if(j%3===0)leaf(x,j,j%2?5:-5,7,3,1,2+i%2+1)
          if(j===Math.floor(h)-1)bulb(x,h,2,7)
        }
      }
      break
    case 5: // Paddle kelp
      for(const j of [-2,-1,1,2,0]){
        leaf(40,0,12*j,76-Math.abs(j)*18,6+2*r(),Math.sin(j+1)*10,3+j%2)
      }
      break
    case 6: // Luminous polyps
      for(let i=-8;i<=8;i++){
        const x=4*i,h=24+Math.floor((1-Math.abs(i)/14)*42*r())
        leaf(40+x*.36,0,x*.64,h,2.5,-6*Math.sin(i*1.3),3+i%2)
        bulb(40+x,h,2,i%3===0?8:6)
      }
      break
    case 7: // Arching fan coral
      function fork(x:number,y:number,a:number,h:number,n:number){
        const dx=h*Math.sin(a),dy=h*Math.cos(a)
        for(let j=0;j<=h*2;j++){
          const u=x+dx*j/(2*h),v=y+dy*j/(2*h)
          mark(u,v,5);mark(u+1,v,3)
          if(n>1)mark(u-1,v,2)
        }
        if(n===0){bulb(x+dx,y+dy,1,7);return}
        for(const sign of [-1,1])fork(x+dx,y+dy,a*.71+sign*(.14+.46*r()),h*.78,n-1)
      }
      for(const a of [-.5,0,.5])fork(40,0,a,20,4)
      break
    }
  }
  return bits
}
