import { atmosphere } from './biomes/atmosphere'
import { current } from './biomes/water'
import * as T from 'three'
import { Grove,polar,tau,type Point } from './biomes/mesh'
import { plantTree } from './biomes/arbor'
import type { TreeArchetype } from './biomes/botany'
import { plant } from './biomes/plants'
import { stone } from './biomes/rocks'
import { gates,trail,bankEdge } from '../game/home'
import type { Detail } from './quality'
import { breeze } from './foliage'
import { bayer } from './art'

export function glades(unlocked:number,detail:Detail){
  const group=new T.Group()
  atmosphere(group,0,detail,56)
  for(const side of [-1,1]){
    const lit=unlocked>(side<0?3:5),bloom=unlocked>(side<0?4:6)
    const g=new Grove(side<0?4:7,detail,16)
    const {rand}=g
    const cx=11.72*side
    const moss=lit?[0x123935,0x1e5c50,0x30755c,0x63975a]:[0x101e26,0x152c31,0x204039,0x24534b]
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
    // The gateways sit in gaps. Restoration brings a warm crown to the
    // lit side, leaving the lettering against cool wood on either side.
    function bankTree(x:number,z:number,height:number,kind:TreeArchetype,warm=false){
      const shade=lit?[0x0b1927,0x0e282f,0x12413f,0x23604e,0x42846a]:[0x0b1424,0x0e202b,0x133137,0x18423f,0x24584c]
      plantTree(g,{kind,x,y:-.54,z,height,side,seed:Math.round(x*719)},-side,
        warm?g.p.trees:shade,[0x100f1e,0x211529,0x3d2941])
    }
    bankTree(cx-4.2*side,-5.28,8.6,'moonwood')
    bankTree(cx+3.79*side,-5.62,10.2,'willow')
    bankTree(cx-1.52*side,-6.23,9.3,'snag')
    if(lit)bankTree(cx+.81*side,-3.47,7.8,side<0?'elder':'maple',true)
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
      const edge=bankEdge(gate)
      const wing=Math.abs(gate.x)>24
      const deep=wing && side===1
      const floor=deep?[0x17182f,0x1b263b,0x1a3b4b]:wing?[0x133235,0x275846,0x4d7446]:moss
      for(let i=0;i<22;i++){
        const x=side*(base+i*.25),u=x+side*.25
        g.face(floor[0],[x,-.035,edge],[x,-.035,3.1],[u,-.035,3.1],[u,-.035,edge])
        g.face(rock[i%3],[x,-.035,3.1],[u,-.035,3.1],[u,-1,3],[x,-.8,3])
        for(let k=0;k<4;k++)g.disk(x,-.022+rand()*.013,rand()*(2.55-edge)+edge+.25,.17+rand()*.26,.13,floor[k%3])
        if(i%2===0)plant(g,x,0,2.89,.26+rand()*.37,deep?'coral':'bells')
        if(i%3===0)stone(g,x,0,edge+.07,.41,.54+rand(),'quartz')
        if(wing && i%3===0){
          const v=edge-.65-rand()*.7
          if(deep){
            stone(g,x,-.7,v,.54,2.1+rand()*1.9,'basalt',[0x100e24,0x1c1932,0x293759,0x427689])
            stone(g,x,-.18,edge+.11,.21,.61+rand(),'shard',[0x1b2145,0x155677,0x34aeaf,0xb8e5ed])
          }else{
            plant(g,x,-.05,edge+.32,.94+rand()*.47,i%2?'goldenrod':'fan')
            plant(g,x+.17,-.02,edge+.53,.47+rand()*.53,'bells')
          }
        }
      }
      bankTree(gate.x+side*1.86,edge-3.11,8.41,deep?'snag':wing?'elder':side>0?'wind':'moonwood',wing && !deep)
      bankTree(gate.x-side*1.32,edge-4.84,7.12,deep?'moonwood':'sapling')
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
      fragmentShader:bayer+current+`
        uniform float time; varying vec2 xy;
        void main(){
          float t=xy.y+sin(xy.x*1.48)*.18;
          float d=abs(t);
          vec3 w=waves(xy,time*.67,d);
          float glint=w.y*.62+w.z*.38;
          if(d>.91 || d+pattern()*.19>.97) discard;
          vec3 c=glint>.83?vec3(.39,.71,.65):glint>.34?vec3(.11,.39,.41):vec3(.04,.17,.24);
          if(w.x<-.32)c*=.7;
          gl_FragColor=vec4(c,.74);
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
      for(const x of [-3.4,3.88]){
        const side=Math.sign(x)
        plantTree(g,{kind:'elder',x,y:-.62,z:-4.1,height:9.8,seed:x<0?431:253,side},-side)
      }
    }
    g.finish(group)
  }
  return group
}
