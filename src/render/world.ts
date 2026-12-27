import { padRipples,wake } from './biomes/water'
import { blossom } from './models/blossom'
import { journeyView } from './journey'
import { sight } from './sight'
import { tuning } from '../game/tuning'
import { entry as opening } from '../game/gates'
import { puzzles } from './puzzles'
import type { Detail } from './quality'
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
import { batch,oval } from './art'
import { animate,routeReactions } from './actor'
import type { Preferences } from '../game/settings'
import type { Run } from '../game/run'

function crawler(){
  return batch([oval(0,.25,0,.47,.3,.39,0x28223e),oval(-.3,.34,.29,.064,.099,.045,0xb3eddb),
    oval(-.1,.34,.35,.061,.096,.04,0xb3eddb),oval(.26,.47,0,.14,.24,.12,0x443155),
    ...[-.39,0,.39].map(x=>oval(x,.11,.17,.16,.12,.2,0x181628))])
}

export function world(run:Run,detail:Detail=2){
  const scene=new T.Scene()
  scene.background=new T.Color(0xcbe9fc)
  const actor=wisp(), spell=magic(), flower=blossom(run)
  const reaction=routeReactions(run)
  const {level}=run
  const chapter=run.journey?journeyView(run.journey,scene,actor,detail):undefined
  const motion=new HorizonMotion(detail)
  const morning=level.journey==='dawn'?{value:0}:undefined
  const effects=traces(run)
  scene.add(effects.root)
  actor.scale.setScalar(tuning.meadowScale)
  const weather=level.weather?windFX(level.weather.thief):undefined
  if(weather)scene.add(weather.root)
  const puzzle=run.puzzle?puzzles(run,detail):undefined
  if(puzzle)scene.add(puzzle.root)
  if(puzzle?.barrier)sight(scene,actor,undefined,puzzle.barrier)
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
  const kit=gateKit(actor.position)
  const entry=gate(1,undefined,kit),exit=gate(1,undefined,kit)
  entry.position.copy(opening)
  exit.position.copy(run.exit)
  exit.position.z-=.28
  exit.visible=!level.puzzle?.heart && !morning
  const conceal=leaf(2.1)
  conceal.scale.setScalar(1.29)
  conceal.rotation.x=.67
  conceal.position.set(level.flower.x,.72,level.flower.z+.35)
  const shade=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{opacity:{value:0}},depthTest:false,depthWrite:false,transparent:true,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform float opacity; void main(){gl_FragColor=vec4(.1,.12,.32,.46*opacity);}`
  }))
  shade.renderOrder=2
  shade.frustumCulled=false
  const shadow=oval(0,.022,0,4,.014,2,0x393651)
  shadow.material.transparent=true
  shadow.material.opacity=.37
  const stones=run.checkpoints.filter((p,i,a)=>i===0||p.x!==a[i-1].x).map(p=>stone(p,level.number))
  const crawlers=Array.from({length:Math.max(0,...level.clouds.map(c=>c.spawns.length))},crawler)
  scene.add(meadow(level.lands,level.number,detail,morning,reflectedStar,motion),actor,spell.root,flower.root,conceal,entry,exit,shade,shadow,
    ...pads.map(p=>p.root),...crawlers,...stones.map(s=>s.ring))

  function update(walking:boolean,{reducedMotion,reducedEffects}:Pick<Preferences,'reducedMotion'|'reducedEffects'>){
    const reduced=reducedMotion || reducedEffects
    motion.update(run,reduced)
    effects.update(reduced)
    const {player:p,light,eclipse,time}=run
    reflectedStar.set(light.pos.x,light.pos.z,light.mode==='lost' || reduced?0:1)
    puzzle?.update(reduced)
    peak?.update(time,reduced)
    breeze.gust.value=run.wind
    if(run.thief)weather?.update(run.time,run.wind,p.x,run.thief)
    animate(actor,p,time,walking,light,reduced,reaction())
    if(morning)morning.value=run.complete?1:run.journey!.sunrise
    chapter?.(reduced)
    spell.update(light,p,p.grounded?p.y:run.floor(p),reduced,run.journey?.friend.carries)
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
    conceal.visible=!peak&&!puzzle&&!chapter
    conceal.rotation.x=run.revealed?.02:.67
    conceal.position.y=run.revealed?-.12:.72
    const openingAmount=flower.update(reduced)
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
    shadow.visible=eclipse.warning
    shadow.position.x=p.x+6*(1-eclipse.shade)
    crawlers.forEach((mesh,i)=>{
      const enemy=eclipse.crawlers[i]
      mesh.visible=!!enemy
      if(!enemy)return
      mesh.position.set(enemy.x,0,enemy.z)
      mesh.scale.set(enemy.x>p.x?1:-1,enemy.stun>0?.44:1+Math.sin(time*8)*.13,1)
      mesh.material.color.setScalar(enemy.stun>0?5:1)
    })
    stones.forEach((s,i)=>s.update(i<=run.stone))
  }
  return {scene,update}
}
