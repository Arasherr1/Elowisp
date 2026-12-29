import { illuminate } from './illumination'
import { EmberDirector } from './depths/ember/director'
import { borders } from './remaster'
import { realms } from '../levels/depths'
import { catalog } from '../levels/catalog'
import { padRipples,wake } from './biomes/water'
import { blossom } from './models/blossom'
import { journeyView } from './journey'
import { sight } from './sight'
import { tuning } from '../game/tuning'
import { entry as opening } from '../game/gates'
import { puzzles } from './puzzles'
import { budget,type Detail } from './quality'
import { traces } from './traces'
import { aimTarget } from '../game/aim'
import { summitView } from './summit'
import { windFX } from './wind'
import { breeze } from './foliage'
import * as T from 'three'
import { magic,lily } from './magic'
import { HorizonMotion } from './biomes/background/motion'
import { meadow } from './meadow'
import { stone } from './models/stone'
import { gate,gateKit } from './models/gate'
import { wisp } from './models/wisp'
import { vessel } from './obstacles/vessel'
import { leaf } from './models/leaf'
import { crawler,eclipseFront } from './obstacles/fauna'
import { animate,routeReactions } from './actor'
import type { Preferences } from '../game/settings'
import type { Run } from '../game/run'

export function world(run:Run,detail:Detail=2,ultra=false){
  const scene=new T.Scene()
  scene.background=new T.Color(0xcbe9fc)
  const actor=wisp(), spell=magic(), flower=blossom(run)
  const reaction=routeReactions(run)
  const {level}=run
  const border=level.number<=11?borders(level,detail,ultra):undefined
  if(border)scene.add(border.root)
  const ember=level.journey==='depths' && level.number===15?new EmberDirector(budget(detail,false,ultra).lava):undefined
  const chapter=run.journey?journeyView(run.journey,scene,actor,detail,ember,ultra):undefined
  const motion=new HorizonMotion(detail)
  const morning=level.journey==='dawn'||level.journey==='memory'?{value:0}:undefined
  const effects=traces(run,detail)
  scene.add(effects.root)
  actor.scale.setScalar(tuning.meadowScale)
  const weather=level.weather?windFX(level.weather.thief):undefined
  if(weather)scene.add(weather.root)
  const puzzle=run.puzzle?puzzles(run,detail):undefined
  if(puzzle)scene.add(puzzle.root)
  // Cut away only opaque fragments between the viewer and either actor.
  const screens=scene.getObjectsByProperty('name','echo-shutter')
  screens.push(...scene.getObjectsByProperty('name','ice-barrier'))
  if(puzzle?.barrier)screens.push(puzzle.barrier)
  if(screens.length){
    const attach=sight(scene,actor,undefined,screens[0])
    for(let i=1;i<screens.length;i++)attach(screens[i])
  }
  const peak=run.summit?summitView(run.summit,detail):undefined
  if(peak)scene.add(peak.root)
  const pads=run.buds.map(()=>lily())
  const ripples=padRipples(scene,pads)
  // A single quiet ripple marks the next reachable tap, including wind windows.
  const hint=new T.Mesh(new T.RingGeometry(.92,1,32),
    new T.MeshBasicMaterial({color:0xfff5ba,transparent:true,depthWrite:false}))
  hint.rotation.x=-Math.PI/2
  scene.add(hint)
  const ferry=run.ferry?vessel(1,detail):undefined
  ferry?.scale.setScalar(.78)
  const bow=run.ferry?wake(.85):undefined
  if(bow && ferry)scene.add(ferry,bow)
  const reflectedStar=new T.Vector3()
  const kit=gateKit(actor.position,detail)
  const depth=level.journey==='depths'
  const tint=depth?realms[level.number-12].color:catalog[level.number-1].color
  const entry=gate(1,tint,kit,level.number,depth)
  entry.position.copy(opening)
  let exit:ReturnType<typeof gate>|undefined
  if(!level.puzzle?.heart && level.journey!=='dawn'){
    exit=gate(1,tint,kit,level.number,depth)
    exit.position.copy(run.exit)
    exit.position.z-=.28
    scene.add(exit)
  }
  const conceal=peak||puzzle||chapter?undefined:leaf(2.1)
  if(conceal){
    conceal.scale.setScalar(1.29)
    conceal.position.set(level.flower.x,.72,level.flower.z+.35)
    scene.add(conceal)
  }
  const shade=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{opacity:{value:0}},depthTest:false,depthWrite:false,transparent:true,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform float opacity; void main(){gl_FragColor=vec4(.1,.12,.32,.46*opacity);}`
  }))
  shade.renderOrder=2
  shade.frustumCulled=false
  const shadow=level.clouds.length?eclipseFront():undefined
  if(shadow)scene.add(shadow)
  const stones=run.checkpoints.filter((p,i,a)=>i===0||p.x!==a[i-1].x).map(p=>stone(p,level.number))
  const crawlers=Array.from({length:Math.max(0,...level.clouds.map(c=>c.spawns.length))},()=>crawler(detail))
  if(!depth)scene.add(meadow(level.lands,level.number,detail,morning,reflectedStar,motion))
  scene.add(actor,spell.root,flower.root,entry,shade,
    ...pads.map(p=>p.root),...crawlers.map(c=>c.mesh),...stones.map(s=>s.ring))

  const lightSurfaces=ember?undefined:illuminate(scene,detail,ultra,tint)

  function update(walking:boolean,{reducedMotion,reducedEffects}:Pick<Preferences,'reducedMotion'|'reducedEffects'>){
    const reduced=reducedMotion || reducedEffects
    motion.update(run,reduced)
    effects.update(reduced)
    const {player:p,light,eclipse,time}=run
    border?.tick(time,reduced,light.pos,run.wind,run.journey?.sunrise)
    reflectedStar.set(light.pos.x,light.pos.z,light.mode==='lost' || reduced?0:1)
    puzzle?.update(reduced)
    peak?.update(time,reduced)
    breeze.gust.value=reduced?0:run.wind
    if(run.thief)weather?.update(run.time,run.wind,p.x,run.thief,reduced)
    animate(actor,p,time,walking,light,reduced,reaction())
    if(exit && level.number>=12)exit.visible=!!run.journey?.finished && !(ember && run.complete)
    if(morning)morning.value=run.complete?1:run.journey!.sunrise
    chapter?.(reduced)
    lightSurfaces?.(p,light.mode==='lost'?undefined:light.pos)
    spell.update(light,p,p.grounded?p.y:run.floor(p),reduced,run.journey?.friend.carries,run.canPick)
    const next=light.mode==='held' && !light.charge && !peak && !chapter
      ? aimTarget(run,{aimX:0,aimZ:0},0) : undefined
    hint.visible=!!next
    if(next){
      const pulse=reduced?.42:time/1.6%1
      hint.position.set(next.x,next.y+(run.puzzle?.map.springs?.includes(next)?.74:puzzle?.185:.036),next.z)
      hint.scale.setScalar(.78+.61*pulse)
      hint.material.opacity=.91*Math.sin(Math.PI*pulse)
    }
    pads.forEach((pad,i)=>pad.update(run.buds[i],time,reduced))
    ripples?.()
    if(run.ferry && bow && ferry){
      bow.position.set(run.ferry.x,-.553,run.ferry.z)
      ferry.position.set(run.ferry.x,reduced?0:.029*Math.sin(time*3),run.ferry.z)
      ferry.rotation.z=reduced?0:.041*Math.sin(time*2.3)
    }
    const openingAmount=flower.update(reduced)
    if(conceal){
      const fold=run.revealed?(run.flower?1:T.MathUtils.smoothstep(openingAmount,0,.8)):0
      conceal.rotation.x=.67-.65*fold
      conceal.position.y=.72-.84*fold
    }
    // A trailing scout can drift across the newly opened petals from the
    // fourth River stone. Make room as they unfold, then ease back. Chapter
    // perches always keep their own precise presentation and interaction.
    if(openingAmount && !chapter){
      const scout=actor.children[0].position
      const dx=(level.flower.x-p.x)/actor.scale.x
      const close=1-T.MathUtils.smoothstep(Math.abs(scout.x-dx),.54,1.1)
      const sameDepth=1-T.MathUtils.smoothstep(Math.abs(level.flower.z-p.z),1.65,3)
      const pull=T.MathUtils.smoothstep(Math.abs(dx),.86,1.21)*close*sameDepth
      scout.x-=Math.sign(dx)*.365*pull*T.MathUtils.smoothstep(openingAmount,0,.51)
    }
    shade.material.uniforms.opacity.value=eclipse.shade
    shade.visible=eclipse.shade>0
    if(shadow){
      shadow.visible=eclipse.warning
      shadow.position.x=p.x+6*(1-eclipse.shade)
    }
    crawlers.forEach((c,i)=>c.update(eclipse.crawlers[i],p.x,reduced?0:time))
    stones.forEach((s,i)=>s.update(i<=run.stone))
  }
  return {scene,update,entry,exit,ember}
}
