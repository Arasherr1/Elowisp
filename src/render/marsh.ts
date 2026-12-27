import { padRipples,wake } from './biomes/water'
import * as T from 'three'
import type { Marsh } from '../game/marsh'
import type { Detail } from './quality'
import { Grove } from './biomes/mesh'
import { plant } from './biomes/plants'
import { palettes } from './biomes/palette'
import { bayer } from './art'
import { fireflies } from './particles'
import { lily } from './magic'
import { vessel } from './obstacles/vessel'
import { ring } from './perch'

export function marshView(m:Marsh,scene:T.Scene,detail:Detail){
  const boat=vessel(8,detail)
  const bow=wake(1.15)
  scene.add(bow)
  boat.scale.set(1.12,.75,1.12)
  const gold=ring(m.rows[2][1],.97,'lily')
  const pads=m.rows.flatMap((row,i)=>row.map(q=>{
    const pad=lily(true)
    scene.add(pad.root)
    pad.root.scale.set(1.04/.9,1,1.04/.9)
    return {pad,q,i}
  }))
  const ripples=padRipples(scene,pads.map(item=>item.pad))
  const g=new Grove(1,detail,42,palettes[7])
  for(const centre of [-2,2.1,7.6,16.5,20.2,26.5,31.1,39.5,43]){
    for(let i=0;i<7+detail*3;i++){
      const offset=(g.rand()-.5)*2.51,x=centre+offset
      const z=-5.41+.52*Math.sin(x*1.6)+g.rand()
      const height=(.79+g.rand()*.83)*(1-.37*Math.abs(offset))
      plant(g,x,-.49,z,height,i%4?'reed':'cattail')
    }
  }
  for(const [index,q] of m.posts.entries()){
    if(q===m.posts[1])continue
    // Splayed buttresses grow out of the water, below the cut surface.
    for(let k=0;k<5+detail;k++){
      const a=k*2.4+index*.72
      const pt=(u:number,r:number,y:number):[number,number,number]=>[q.x+r*Math.sin(u),y,q.z+r*Math.cos(u)]
      const toe=pt(a+.14,.95,-.52)
      g.face(0x382834,pt(a-.22,.73,-.44),pt(a,.76,.021),toe)
      g.face(0x906348,pt(a,.76,.021),pt(a+.19,.75,-.46),toe)
      g.face(0x54836b,pt(a-.16,.78,.025),pt(a,.82,.031),pt(a+.036,.819,-.154))
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=a+Math.PI/6
      const rim=(a:number,y:number):[number,number,number]=>[q.x+.81*Math.cos(a),y,q.z+.81*Math.sin(a)]
      const r=.81+.028*Math.sin(i*18)
      g.face(i%3?0x613d3c:0x372733,rim(a,-.58),rim(b,-.58),rim(b,.04),rim(a,.04))
      g.face(i%3?0x91604b:0x51805b,rim(a,-.33),rim(a+.14,.025),rim(a+.27,.034))
      g.face(i%2?0xd49a69:0xf0b66d,rim(a,.046),rim(b,.048),[q.x+r*.69*Math.cos(b),.055,q.z+r*.69*Math.sin(b)])
      if(i%3===0)plant(g,q.x+.78*Math.cos(a),.045,q.z+.78*Math.sin(a),.18,'fern')
    }
    for(const [i,r] of [.82,.68,.59,.4,.28].entries())g.disk(q.x,.045+i*.006,q.z,r,r,i%2?0xb77a51:0x87503e)
  }
  const background=new T.Group()
  g.finish(background)
  const fringe=new T.Group(),reeds=new Grove(1,detail,12,palettes[7])
  for(let i=0;i<38;i++)plant(reeds,9.9+i*.092,-.47,-5.38+reeds.rand()*.4,1.32+reeds.rand()*.76,i%3?'reed':'cattail')
  reeds.finish(fringe)
  const fog=new T.Mesh(new T.PlaneGeometry(75,4.2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{age:{value:0}},
    vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:bayer+`
      varying vec2 q; uniform float age;
      void main(){
        float h=abs(q.y+.38*sin(q.x*.82+age)+.23*cos(q.x*1.94-age));
        if(h+pattern()*.75>1.23)discard;
        gl_FragColor=vec4(.69,1.,.91,.11+.18*(1.-h));
      }`
  }))
  fog.position.set(20,1,-7.7)
  const lights=fireflies()
  scene.add(boat,gold,background,fringe,fog,lights)
  return (reduced:boolean)=>{
    const time=reduced?0:m.run.time
    fog.material.uniforms.age.value=time*.32
    lights.position.set(m.run.player.x+1,-3,0)
    lights.material.uniforms.time.value=time
    fringe.scale.y=m.run.revealed?.29:1
    fringe.rotation.z=reduced?0:.003*Math.sin(time*.83)
    gold.visible=m.timers[2]>0
    for(const {pad,q,i} of pads){
      const left=m.timers[i]
      pad.update({...q,openness:left>0?1:0,blinking:left>0 && left<1.35},time,reduced)
      if(left>0 && left<1.35 && !reduced)pad.root.position.y-=Math.sin(time*3)*.022
    }
    ripples?.()
    boat.position.copy(m.boat)
    bow.position.set(boat.position.x,-.551,boat.position.z)
    boat.position.y+=.019*Math.sin(time*2.5)
    boat.rotation.z=.04*Math.sin(time*2)
  }
}
