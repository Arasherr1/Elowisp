import * as T from 'three'
import { Grove,polar,tau,type Point } from './biomes/mesh'
import { wood,tree,crown } from './biomes/trees'
import { plant } from './biomes/plants'
import { stone } from './biomes/rocks'
import { gates,trail } from '../game/home'
import type { Detail } from './quality'
import { breeze } from './foliage'
import { bayer } from './art'

export function glades(unlocked:number,detail:Detail){
  const group=new T.Group()
  for(const side of [-1,1]){
    const lit=unlocked>(side<0?3:5),bloom=unlocked>(side<0?4:6)
    const g=new Grove(side<0?4:7,detail,16)
    const {rand}=g
    const cx=11.72*side
    const moss=lit?[0x123935,0x1e5c50,0x30755c,0x63975a]:[0x101e26,0x152c31,0x204039,0x24534b]
    const bark=[0x110f1e,0x211628,0x393043]
    const rock=[0x101521,0x1b2330,0x2d3c47,0x455461]
    const rim=(a:number,r:number,h:number):Point=>[cx+4.54*Math.cos(a)*r,h,.64+Math.sin(a)*2.73*r]
    for(let j=0;j<48;j++){
      const a=tau*j/48,b=a+tau/48
      const point=rim(a,1+rand()*.05,-.26)
      g.face(moss[0],[cx,-.028,.64],rim(a,1,-.024),rim(b,1,-.024))
      g.face(rock[j%3],rim(a,1,-.024),rim(b,1,-.024),point,rim(a,.85,-.72))
      const v=rim(a,.95+rand()*.17,0)
      if(Math.abs(v[0])<8.55 && Math.abs(v[2]-trail(Math.abs(v[0])))<.92)continue
      stone(g,...v,rand()*.38+.16,.08+rand()*.28,'boulder',rock)
      if(j%3===1)plant(g,...v,.35+rand()*.42,'fern')
    }
    // A walkable bough rises from the center of the original glade.
    for(let j=0;j<32;j++){
      const x=4+j*.14
      const edge=(u:number,d:number,y=0):Point=>[side*u,y,trail(u)+d]
      g.face(moss[1],edge(x,-.82),edge(x,.82),edge(x+.14,.82),edge(x+.14,-.82))
      g.face(rock[j%2],edge(x,.82),edge(x+.14,.82),edge(x+.11,.78,-.48),edge(x,.78,-.48))
      const s=j%2?1:-1
      stone(g,...edge(x,s*.8),.14,.05+rand()*.13,'flint',rock)
      if(lit && j%4===0)plant(g,...edge(x,s*.77),.29,'bells')
    }
    // Patches and short blades follow the elliptical edge rather than a grid.
    for(let i=0;i<54+34*detail;i++){
      const [x,,z]=rim(rand()*tau,.95*Math.sqrt(rand()),0)
      const k=rand()>.79?2:1
      g.disk(x,-.02+rand()*.014,z,.21+rand()*.46,.09+rand()*.33,moss[k])
      for(let j=0;j<12;j++){
        const u=x+rand()*.51-.26,w=z+rand()*.38-.19
        g.face(moss[(k+j%3)%4],[u-.043,0,w],[u+.05,0,w],[u+.057,.063+rand()*.12,w+.04])
      }
    }
    for(let j=0;j<7;j++){
      const x=cx-5.6+j*1.95,z=-4.2-rand()*2,h=5+rand()*6
      wood(g,[x,-1,z],[x+.8,h,z],.45+rand()*.66,.31,bark)
      for(let k=0;k<3;k++){
        const top:Point=[x+rand()*2-1,h*.56+k,z+1]
        wood(g,[x+.35,h*.42,z],top,.24,.09,bark)
        crown(g,...top,2.2,.76,moss,false)
      }
    }
    if(lit)tree(g,cx,-.22,-2.85,7.8,side<0?'elder':'cypress')
    if(bloom)for(let i=0;i<19;i++){
      const a=rand()*tau
      const v=rim(a,.81+rand()*.14,0)
      if(Math.abs(v[0])>8.6)plant(g,...v,.2+rand()*.36)
      if(a>Math.PI && i%3===0)stone(g,...v,.26,.65+rand()*.52,side<0?'quartz':'iceberg')
    }
    // Each new arch extends one bank of the stream beyond the old glades.
    for(const gate of gates.slice(7)){
      if(Math.sign(gate.x)!==side)continue
      const base=Math.abs(gate.x)-3.5
      for(let i=0;i<22;i++){
        const x=side*(base+i*.25),u=x+side*.25
        g.face(moss[0],[x,-.035,-1.45],[x,-.035,3.1],[u,-.035,3.1],[u,-.035,-1.45])
        g.face(rock[i%3],[x,-.035,3.1],[u,-.035,3.1],[u,-1,3],[x,-.8,3])
        for(let k=0;k<4;k++)g.disk(x,-.022+rand()*.013,rand()*4-1.2,.17+rand()*.26,.13,moss[k%3])
        if(i%2===0)plant(g,x,0,2.89,.26+rand()*.37,'bells')
        if(i%3===0)stone(g,x,0,-1.38,.41,.54+rand(),'quartz')
      }
      for(let j=0;j<4;j++){
        const x=gate.x+side*(j*1.24-1.76)
        const z=-3.71-.91*rand(),height=7+rand()*4
        wood(g,[x,-1,z],[x+.6,height,z],.52,.29,bark)
        for(let k=0;k<4;k++){
          const end:Point=[x+rand()*2.8-1.4,3.75+k+rand(),z+.38]
          wood(g,[x+.24,2+k*.71,z],end,.18,.08,bark)
          crown(g,...end,1.68,.66,k===3 && bloom?g.p.trees:moss,false)
        }
      }
      for(let j=0;j<18;j++){
        const x=gate.x+side*(rand()*4.9-3)
        stone(g,x,-.55,3.05+rand()*.36,.26+rand()*.42,.31+rand()*.31,'boulder',rock)
        plant(g,x,-.07,3.17,.24+rand()*.4,j%3?'fern':'goldenrod')
        const y=2.27*rand()-.5
        stone(g,gate.x+side*2.11,-.53,y,.59,.38+rand()*.46,'boulder',rock)
        if(j%3===0)plant(g,gate.x+side*1.93,0,y,.6,'bells')
      }
    }
    g.finish(group)
  }
  // A stream below the restored roots and rising lights beside the final trail.
  if(unlocked>5){
    const water=new T.Mesh(new T.PlaneGeometry(2*Math.max(...gates.map(g=>Math.abs(g.x)))+5,2.2),new T.ShaderMaterial({
      uniforms:breeze,transparent:true,depthWrite:false,
      vertexShader:`varying vec2 xy;void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:bayer+`
        uniform float time; varying vec2 xy;
        void main(){
          float t=xy.y+sin(xy.x*1.48)*.18;
          float d=abs(t);
          float glint=sin(floor(t*17.)*4.+xy.x*6.-time*2.);
          if(d>.91 || d+pattern()*.5>1.) discard;
          gl_FragColor=vec4(glint>.87?vec3(.31,.76,.7):vec3(.05,.24,.32),.72);
        }`
    }))
    water.rotation.x=-Math.PI/2
    water.position.set(0,-.18,4.62)
    group.add(water)
  }
  if(unlocked>6){
    const g=new Grove(7,detail,5)
    for(let i=0;i<48;i++){
      const v=polar(0,0,2.25,g.rand()*tau,2.7+g.rand()*1.22)
      if(v[2]>.23 && Math.abs(v[0])>1.1)plant(g,...v,g.rand()*.31+.23,'goldenrod')
    }
    if(unlocked>7){
      for(const x of [-3.4,3.88])tree(g,x,-.62,-4.1,9.8,'elder')
    }
    g.finish(group)
  }
  return group
}
