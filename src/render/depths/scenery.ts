import { atrium,veils } from './atrium'
import * as T from 'three'
import { random } from '../art'
import { Live,cap } from '../live'
import { Grove } from '../biomes/mesh'
import { relief } from './relief'
import { shelves } from './growth'
import { spring } from './flows'
import { Riverbed,water } from '../biomes/water'
import { banks } from '../meadow'
import { palettes,blend } from '../biomes/palette'
import { Shape,type Point } from '../obstacles/carving'
import { realms } from '../../levels/depths'
import { minerals } from './minerals'
import { spring as geodes } from './spring.generated'
import type { Depths } from '../../game/depths'

export function grotto(v:Live,g:Grove){
  // The packed geodes stand behind the grotto and share its ridge batch.
  minerals(geodes,v.detail,(tint,...points)=>g.face(tint,...points))
  const out=new Shape()
  shelves(v,out)
  const roots=out.mesh()
  roots.userData.surface='bark'
  v.root.add(roots)
  spring(v,g)
}

export function scenery(v:Live,d:Depths,scene:T.Scene){
  const {palette:p,color:tint}=realms[d.kind], [dark,mid,bright,shine,white]=p
  const sea=d.kind===2,silk=d.kind===1
  scene.background=new T.Color(dark)
  const palette={...palettes[4],
    sky:[dark,mid,dark,shine],stone:[dark,blend(dark,mid,.69),blend(mid,bright,.26),bright],
    grass:[mid,blend(mid,bright,.34),blend(mid,bright,.58),blend(mid,white,.32)],
    flowers:[tint,white,bright],trees:[dark,mid,bright,tint,white],
    water:[dark,blend(dark,mid,.5),mid,blend(mid,bright,.44),tint]}
  const g=new Grove(5,v.detail,54,palette,89113+d.kind)
  const lands=d.run.level.lands
  g.bed=new Riverbed(54,lands)
  banks(g,lands,v.root,d.run.level.number)
  const r=random(921+d.kind),near:Point[]=[]
  const trim=new Shape(),cut=random(114+d.kind),wear=random(5626+d.kind)
  for(const b of lands){
    // Local silhouettes stay below the walkable lip. Leave a gap for the
    // bloom route. These forms never mask the striped triggers or companion.
    const front=b.z+b.d*.5+.04
    for(let u=.42;u<b.w-.32;u+=.31+cut()*.73){
      const x=b.x-b.w*.5+u, h=.19+cut()*.57,y=b.y
      // Interlocking blocks with a strip of wet crown, a fractured front
      // and a cold return below. Break up the lip instead of a fringe.
      const width=.25+wear()*.27,drop=.22+wear()*.24,drift=wear()*.29
      const a:Point=[x-width,y-.059,front-.05],c:Point=[x+width*.64,y-.08,front-.045]
      const edge:Point=[x-.092,y-.12,front+.19],tip:Point=[x-drift,y-drop,front+.16]
      g.surface('stone',blend(mid,bright,.69),a,edge,c)
      g.surface('stone',blend(mid,dark,.39),a,edge,tip,[x-width*.88,y-drop*.72,front+.05])
      g.surface('stone',mid,edge,c,[x+width*.39,y-drop*.78,front+.06],tip)
      if(wear()<.33)continue
      if(silk){
        trim.spar([x,y-.03,front],[x+.28,y-.21-h*.35,front+.1],.024,.014,0x852649,tint,4)
        trim.spar([x+.28,y-.21-h*.35,front+.1],[x+.56,y-.09,front],.014,.023,0xb55778,0xe4a1b6,4)
        trim.blade([x+.27,y-.2-h*.35,front+.11],[x+.28,y-.54-h*.49,front+.19],.092,.012,0xa12646,0xff7493)
      }else if(sea){
        for(let j=0;j<3;j++){
          const a=x+.13*j
          trim.blade([a,y-.06,front],[a-.28,y-h-.19*j,front+.27],.094,.036,0x154654,j===1?0x86fafe:0x466aa2)
        }
        trim.shell(x,front+.09,6,[[y-.23,.012,0],[y-.11,.106,0x7c53bf],[y-.02,.038,0x99e4fd]])
      }else{
        for(let k=0;k<3;k++){
          const root:Point=[x-.16+k*.076,y-.066,front+.061]
          trim.blade(root,[root[0]+.21*(k-1),y-.18-.14*wear(),front+.27],.089,.05,0x174464,0x457ea0)
        }
        trim.spar([x,y-.12,front],[x-.07,y-.31-h,front+.27],.104,.017,0x21216e,0x8166d4,4)
        trim.spar([x-.07,y-.31-h,front+.27],[x-.083,y-.43-h,front+.31],.033,.009,0x8484df,0xa9fafb,4)
      }
    }
    for(const dir of [-1,1]){
      const x=b.x+dir*(b.w*.5-.39),z=b.z-b.d*.45
      if(!sea && !silk)cap(trim,x,b.y,z,.39+cut()*.34,.34,0x683588,0xb0e5ff)
      if(silk || sea)for(let j=0;j<7;j++)trim.blade([x,b.y,z],[x+Math.sin(j)*.38,b.y+.23+cut()*.53,z+Math.cos(j)*.34],.085,.035,bright,tint)
    }
    for(let i=0;i<b.w*1.43;i++){
      const x=b.x+(r()-.5)*(b.w-.5),z=b.z+(i%3?-1:1)*(b.d*.5-.18)
      near.push([x,b.y,z])
    }
  }
  const fringe=trim.mesh()
  fringe.userData.surface=sea?'shell':silk?'silk':'crystal'
  v.root.add(fringe)
  v.foliage(near,779,[mid,bright,tint],sea?1.06:.81)
  relief(v,g,d.kind,p)
  if(d.kind===0)grotto(v,g)
  if(sea)atrium(g)
  if(!silk)veils(v,sea)
  const star=new T.Vector3()
  water(g,g.bed,v.root,star,undefined,true)
  g.finish(v.root,true)
  v.dust(500+d.kind,[27,0,-5],[59,11,12],tint,silk?'silk':'spore')
  return ()=>star.set(d.run.light.pos.x,d.run.light.pos.z,Number(d.run.light.mode!=='lost'))
}
