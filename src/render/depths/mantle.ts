import { random } from '../art'

// Texture coordinates run from the flukes toward the head and from the
// throat to the spine. Alpha measures emission, not transparency. The two
// sides of the whale carry the same mirrored constellation.
export function whalePattern(width:number){
  const height=width/2,data=new Uint8Array(width*height*4)
  const r=random(854731)
  function ink(x:number,y:number,c:number,emit=0){
    x=Math.round(x);y=Math.round(y)
    if(x<0||x>=width||y<0||y>=height)return
    const i=4*(x+y*width)
    data[i]=c>>16;data[i+1]=c>>8;data[i+2]=c;data[i+3]=emit
  }
  const arc=(u:number)=>.69+.052*Math.cos(11*u-.97)-.1*u
  const edge=(u:number)=>.36+.047*Math.sin(u*6.4)+.62*Math.max(0,u-.79)
  const dorsal=[0x0b1d43,0x173764,0x204774,0x216388,0x307ea1,0x4aa7bf]
  const throat=[0x27537c,0x4d82aa,0x6ca4b9,0xa2c9d6,0xc7ebef]
  const len=width-1,h=height-1
  for(let x=0;x<=len;x++){
    const u=x/len
    const lip=edge(u)
    for(let y=0;y<=h;y++){
      const v=y/h
      const grain=.023*(r()-.5)+.019*Math.sin(64*u+9*v)*Math.cos(26*v+u*57)
      if(v<lip){
        // Curved ventral grooves converge at the jaw.
        const pleat=(v/lip*11+Math.sin(7*u)*.45+u*2.4+grain*2)%1
        const value=v/lip+.43*Math.sin(2.4*u)-.24+grain*2
        const band=value<.14?1:value<.55?2:value<.88?3:4
        ink(x,y,throat[pleat<.22?band-1:band])
      }else{
        const value=v+grain+.041*Math.cos(15*u-9*v)+.13*Math.sin(3*u+1.8)
        const shade=value<.51?0:value<.67?1:value<.79?2:value<.9?3:value<.95?4:5
        ink(x,y,dorsal[shade])
      }
      if(v>=lip-.016&&v<lip+.026&&u>.77)ink(x,y,0x051534)
      if(v<=lip-.016&&v>lip-.033&&u>.79)ink(x,y,0xf5f0dc)
    }
  }
  function jewel(x:number,y:number,k:number){
    const radius=k*width/288
    for(let i=-Math.floor(radius);i<=radius;i++)for(let j=-Math.floor(radius*1.7);j<=radius*1.7;j++){
      const d=Math.abs(i)/radius+Math.abs(j)/(radius*1.7)
      if(d<=1)ink(x+i,y+j,d<.37?0xedffff:d<.69?0x93f1ea:0x40b9d9,d<.69?250:114)
    }
  }
  // Three tapered streams, pinned at the shoulder. Break the brightest
  // strand into phrases. Below it hook a returning stroke around a pearl.
  for(let x=0;x<width*.86;x++){
    const u=x/len
    for(let j=0;j<3;j++){
      const y=h*(arc(u)+j*(.035+.093*Math.sin(u*4.34)**2))
      if(j!==1||Math.cos(44*u)>.09)
        for(let k=0;k<(.73+.47*Math.sin(23*u+j))*h*.023;k++)
          ink(x,y+k,j===0?0x39b9d4:0x76e0e2,j===1?165:93)
    }
    if(u>.36&&u<.77){
      const t=(u-.36)/.41
      const y=h*(arc(u)-.161*Math.sin(Math.PI*t)**.5)
      for(let j=0;j<.023*h;j++)ink(x,y-j,0x4fc2dc,108)
    }
  }
  for(let j=0;j<310;j++){
    const u=r(),v=.41+r()*.56
    if(u>.78&&v<.67||v<edge(u)+.063)continue
    jewel(u*len,v*h,.28+.81*r())
  }
  for(const [u,v,k] of [[.16,.53,2],[.23,.66,3],[.31,.56,1.5],[.43,.87,3],[.55,.575,5],
      [.61,.54,2],[.667,.61,2.8],[.74,.86,2],[.8,.71,2],[.92,.69,1.4]]){
    jewel(u*len,v*h,k)
  }
  // The older humpbacks carry a soft arch of pale tubercles on the rostrum.
  for(let j=0;j<4;j++)for(let k=0;k<7;k++)
    jewel((.83+.023*k)*len,(.95-j*.089-.033*Math.sin(k))*h,1.2-.11*j)
  return data
}
