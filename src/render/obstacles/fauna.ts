import { Shape,tau,type Point } from './carving'
import type { Crawler } from '../../game/enemies'
import type { Detail } from '../quality'

// A low shadow grub with a lantern mask. Its feet tuck under overlapping
// scales when stunned. The three stars are an appended range in the same draw.
export function crawler(detail:Detail){
  const s=new Shape()
  const ellipsoid=(x:number,y:number,z:number,w:number,h:number,d:number,shade:number,lit:number)=>{
    const n=7+detail*2
    const v=(i:number,j:number):Point=>{
      const a=tau*i/n,b=Math.PI*(j/4-.5)
      return [x+Math.cos(a)*w*Math.cos(b),y+Math.sin(b)*h,z+Math.sin(a)*d*Math.cos(b)]
    }
    for(let j=0;j<4;j++)for(let i=0;i<n;i++)
      s.face(j<2?shade:lit,v(i,j),v(i+1,j),v(i+1,j+1),v(i,j+1))
  }
  ellipsoid(0,.017,0,.51,.021,.32,0x19132c,0x212235)
  for(let i=0;i<3;i++){
    const x=i*.23-.18
    for(const side of [-1,1])s.spar([x,.18,side*.16],[x-.083,.035,side*.325],.082,.055,0x141634,0x352445,4)
    ellipsoid(x,.28-i*.016,0,.26,.27-i*.037,.312-i*.042,0x19172f,i%2?0x382c53:0x514167)
    s.blade([x-.09,.464-i*.027,.055],[x+.27,.596-i*.044,.071],.13,.053,0x2e233a,0x805477)
  }
  ellipsoid(-.209,.32,.129,.283,.26,.26,0x171329,0x271e3c)
  for(const side of [-1,1]){
    const x=-.25+side*.097
    ellipsoid(x,.354,.381,.048,.091,.038,0x54aba8,0xc3fff0)
    s.spar([x,.51,.133],[x+side*.119,.721,.163],.058,.023,0x1f1937,0x674561)
    s.spar([x+side*.119,.721,.163],[x+side*.099,.76,.153],.044,.02,0xf39587,0xffcc9d)
  }
  const end=s.vertices.length/3
  for(let i=0;i<3;i++){
    const x=i*.26-.24,y=1.19+.22*(i%2)
    s.face(0xffdd78,[x-.083,y,0],[x,y+.201,0],[x+.083,y,0],[x,y-.201,0])
  }
  const mesh=s.mesh()
  mesh.name='shadow-grub'
  const full=mesh.geometry.attributes.position.count
  function update(enemy:Crawler|undefined,x:number,time:number){
    mesh.visible=!!enemy
    if(!enemy)return
    const stun=enemy.stun>0
    mesh.geometry.setDrawRange(0,stun?full:end)
    mesh.position.set(enemy.x,0,enemy.z)
    mesh.scale.set(enemy.x>x?1:-1,stun?.53:1+.065*Math.sin(time*8),1)
    mesh.rotation.z=stun?0:.046*Math.sin(time*9)
    mesh.material.color.setScalar(stun?1.84:1)
  }
  return {mesh,update}
}

export function eclipseFront(){
  // A single scalloped shadow avoids stacking transparent lobes over the player.
  const shade=new Shape()
  const edge=(i:number,r:number):Point=>{
    const a=i*tau/42
    const size=r*(.92+.077*Math.cos(6*a)+.032*Math.cos(9*a))
    return [Math.cos(a)*3.98*size,.026,Math.sin(a)*2.22*size]
  }
  for(let i=0;i<42;i++){
    shade.face(0x272441,[0,.026,0],edge(i,.91),edge(i+1,.91))
    shade.face(0x66527b,edge(i,.91),edge(i,1),edge(i+1,1),edge(i+1,.91))
  }
  const front=shade.mesh()
  front.material.transparent=true
  front.material.forceSinglePass=true
  front.material.depthWrite=false
  front.material.opacity=.54
  return front
}
