import { random } from '../../art'
import { distantTree } from './grove'
import { arch, Scenery } from './scenery'
import { heightAt } from './terrain'

// Banks of cultivated earth flatten out into the river and reappear past
// the next hedgerow. The original turning mills stand in front of the fields.
export function highlands(g:Scenery) {
  const {p}=g
  const rng=random(p.seed)
  for(let start=-24;start<g.end+21;start+=9){
    const z=-19.81+rng()*.24
    const c=[0xafb85c,0xb1c774,0xdaac4f,0xb8a64a,0x94b95d]
    for(let row=0;row<5;row++){
      const color=c[Math.floor(rng()*c.length)]
      const contour=(x:number)=>heightAt(p,1,x)*.52+.36*row+.24*Math.sin(x*.54+row*.37)
      for(let j=0;j<15;j++){
        const a=start+j*.6,b=a+.6,y=contour(a),v=contour(b)
        const d=z+row*.026
        g.plane(d,color,[[a,row?y-.51:.08],[b,row?v-.51:.08],[b,v],[a,y]])
        g.plane(d+.012,0x7a873c,[[a,y-.077],[b,v-.094],[b,v],[a,y]])
        if(j%4===0 && row===3)g.crown(a,y+.07,d+.13,.34,0x506d40)
      }
    }
    for(let j=0;j<3;j++){
      const x=start+j*.79,y=contourBase(x),h=.83+rng()*.86
      g.bow(-18.04,[x,y],[x,y+h*.81],[x+.92,y+h],.07,.02,0x455449,'bark',4)
      g.crown(x+.68,y+h,-17.9,.74,0x53774b)
    }
    function contourBase(x:number){return heightAt(p,1,x)*.52+1.29}
  }
}

export function wetland(g:Scenery) {
  const {p}=g
  const rng=random(p.seed)
  // Shallow islands interrupt the reflected silhouettes. Reflections are
  // broken strokes below each root, never additional rendered cameras.
  for(let x=-32;x<g.end+36;x+=8) {
    g.patch('river',x,.69,-17.6,4.02,.67,0x386b73)
    const u=x+rng()*3.8-1.9
    const h=5.7+rng()*4.17
    if(p.sites.some(site=>Math.abs(site-u)<2.8))continue
    distantTree(g,{kind:x%24?'cypress':'willow',x:u,y:1.16,z:-20.3,height:h,
      seed:Math.round(112*u),side:x%16?-1:1},0x142f3c,0x41706b)
    for(let j=0;j<3;j++)g.crown(u+rng()*1.83-.86,1.32,-17.33,.32+rng()*.37,0x356259)
    for(let k=0;k<16;k++){
      const v=rng()*1.04
      g.patch('river',u+(rng()-.5)*(.77+v),1.32-v,-17.47,.18+rng()*.47,.04,0x204850)
    }

  }
  for(const [i,x] of p.sites.entries()){
    const z=-16.8
    arch(g,x,1,z,1.32,2.21,0x395c57,true)
    for(const side of [-1,1]){
      const u=x+side*3.27
      const h=1.34+i*.21
      g.patch('stone',u,h,z,.46,h-.22,0x214549)
      g.patch('stone',u,h*2-.18,z+.05,.55,.13,0x38625b)
      g.crown(u,h*2,z+.19,.69,0x607855)
      for(let j=0;j<17;j++) {
        const v=u+rng()*2-1
        g.patch('reed',v,1.36,z+.37,.059,rng()*.58,0x22545a)
      }
    }
  }
}
