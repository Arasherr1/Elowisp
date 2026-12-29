import { markDepth } from './game/expedition'
import { destinationFor,destinations } from './levels/destinations'
import { canEnter,destinationState } from './game/destinations'
import { GateLatch,inFrontOf } from './game/gates'
import { Atlas } from './ui/map'
import { Guide } from './ui/guide'
import { Quality } from './render/quality'
import { settings } from './game/settings'
import { recordProgress,rememberFlower } from './game/save'
import { Menu } from './ui/menu'
import { Soundscape } from './game/audio'
import { Saves } from './net/saves'
import { depths } from './levels/depths'
import { levels } from './levels/catalog'
import { ending } from './render/ending'
import './ui/base.css'
import { Vector3, WebGLRenderer } from 'three'
import { View } from './game/camera'
import { loop } from './game/loop'
import { capabilities,resolution } from './render/pixel'
import { home } from './render/home'
import { breeze } from './render/foliage'
import { GardenVisit, spots, homePlayer, homeSurface, interaction, plant, spring } from './game/home'
import { Input } from './game/input'
import { tuning } from './game/tuning'
import { animate,type Reaction } from './render/actor'
import { Run } from './game/run'
import { dispose } from './render/art'
import { blooms } from './render/models/blossom'
import { world } from './render/world'
import type { Level } from './levels/types'

const canvas = document.querySelector('canvas')!
const renderer = new WebGLRenderer({canvas,antialias:false})
renderer.setClearColor(0x0a0f1e)
const camera=new View()
const params=new URLSearchParams(location.search)
const debug=import.meta.env.DEV && (params.has('forest')||params.has('level'))
const saves=new Saves({
  getItem:key=>(debug?sessionStorage:localStorage).getItem(key),
  setItem:(key,value)=>(debug?sessionStorage:localStorage).setItem(key,value)
})
const data=saves.data
const save=()=>{if(!debug)void saves.save()}
const quality=new Quality(settings.quality)
let stage:ReturnType<typeof home>|undefined
let waveAge=Infinity
function rebuild(){
  if(stage)dispose(stage.scene)
  stage=home(data,quality.detail,menu.playing,quality.tier==='ultra')
  stage.lights.material.uniforms.zoom.value=Math.min(canvas.width,canvas.height)/360
}
const player=homePlayer()
const gardenVisit=new GardenVisit()
const forestGate=new GateLatch()
const root=document.querySelector<HTMLElement>('#ui')!
const input=new Input(root)
const audio=new Soundscape()
const guide=new Guide(root)


const frame=params.get('frame')

// Start near the open part of the orbit, with the path between the leaves visible.
let t = frame===null ? 4.2 : Number(frame) || 0
let run:Run|undefined
let meadow:ReturnType<typeof world>|undefined
let snap=false
saves.onChange=()=>{if(!run)rebuild()}
function begin(){
  if(!debug)void saves.sync()
  rebuild()
  audio.play('open')
  if(data.unlockedLevel===1)root.classList.add('learning')
}
function restart(){
  if(run){run.restart();snap=true}
  else {player.reset(tuning.homeSpawn);forestGate.reset()}
}
const menu=new Menu(root,input,audio,saves,begin,restart,frame!==null?'frame':debug?'play':'title')
const atlas=new Atlas(root,data,visit,open=>{
  input.enabled=!open && menu.playing
  audio.pause(open||menu.paused||document.hidden)
})
menu.returnHome=()=>{if(run)leave()}
function visit(index:number){
  const gate=destinations[index]
  if(!menu.playing || run || !gate || !canEnter(data,gate))return
  atlas.track(gate.region)
  enter(gate.level,destinationState(data,gate).stone)
  meadow?.entry.flash()
}
window.addEventListener('online',()=>{if(!debug && menu.playing)void saves.sync()})
window.addEventListener('pointerdown',()=>audio.unlock(),{capture:true})
window.addEventListener('keydown',()=>audio.unlock(),{once:true})
let suspended=false
const syncAudio=()=>audio.pause(suspended || atlas.open || menu.paused || document.hidden)
document.addEventListener('visibilitychange',syncAudio)
document.addEventListener('freeze',()=>audio.pause(true))
document.addEventListener('resume',syncAudio)

function bankFlower(current:Run){
  return current.level.journey==='depths'?
    current.flower && markDepth(data,current.level.number,current.stone,true):
    rememberFlower(data,current.level.id,current.flower)
}
function milestone(current:Run,finish=false){
  const {level,stone,flower}=current
  if(level.journey==='depths')markDepth(data,level.number,finish?3:stone,flower)
  else{
    recordProgress(data,level.id,finish?null:stone)
    rememberFlower(data,level.id,flower)
  }
  save()
}

function enter(level:Level,stone=0) {
  menu.inLevel=true
  forestGate.reset()
  atlas.update(false,0,0)
  root.classList.remove('learning')
  if(stage)dispose(stage.scene)
  if(meadow)dispose(meadow.scene)
  guide.hide()
  gardenVisit.spot=undefined
  stage=undefined
  quality.reset()
  run=new Run(level,stone)
  input.companion(run.journey?.friend.away)
  const current=run
  const gate=destinationFor(level)
  const {mission}=gate
  const state=destinationState(data,gate)
  if(mission && !stone && settings.hints && !state.completed)guide.announce(mission,2.3)
  audio.play('gate')
  current.sound=event=>{
    if(event==='hurt')guide.hints.missed()
    audio.play(event)
  }
  current.checkpoint=()=>{
    if(!current.summit || current.stone<3){
      audio.play('checkpoint')
      guide.announce('Checkpoint',.92)
    }
    milestone(current)
  }
  current.flower=state.flower
  meadow=world(run,quality.detail,quality.tier==='ultra')
  snap=true
  input.reset()
}

const fade=document.createElement('div')
fade.className='gate-fade'
fade.hidden=true
root.append(fade)
const fadeDuration=.18
let fadeTime=0

function returnThroughGate(current:Run){
  if(bankFlower(current))save()
  menu.show('frame')
  audio.play('gate')
  guide.hide()
  fadeTime=0
  fade.style.opacity='0'
  fade.hidden=false
}

const finale=document.createElement('section')
finale.className='finale'
finale.hidden=true
finale.innerHTML='<p role="status"></p><button type="button">Skip</button><button class="hold" type="button" hidden>Pause</button>'
root.append(finale)
let closing:ReturnType<typeof ending>|undefined
let seconds=0
const hold=finale.querySelector<HTMLButtonElement>('.hold')!
function suspend(value:boolean){
  suspended=value
  finale.classList.toggle('paused',value)
  hold.textContent=value?'Resume':'Pause'
  syncAudio()
}
hold.onclick=()=>suspend(!suspended)
const skip=()=>{
  if(!closing)return
  if(suspended)suspend(false)
  seconds=closing.duration
}
const closingLine=finale.querySelector('p')!
finale.querySelector('button')!.onclick=skip
window.addEventListener('keydown',event=>{
  if(closing && (event.code==='KeyP' || event.target===hold && ['Space','Enter'].includes(event.code))){
    event.preventDefault()
    event.stopImmediatePropagation()
    if(!event.repeat)suspend(!suspended)
    return
  }
  if(closing && ['Escape','Enter','Space'].includes(event.code)){
    event.preventDefault()
    event.stopImmediatePropagation()
    skip()
  }
},true)

function celebrate(current:Run,field:ReturnType<typeof world>){
  milestone(current,true)
  menu.show('frame')
  guide.hide()
  seconds=0
  input.companion()
  field.exit?.flash()
  closing=ending(current,field.scene,camera,settings.reducedMotion||settings.reducedEffects,field.ember)
  hold.hidden=false
  finale.classList.toggle('rebirth',!!field.ember)
  finale.style.setProperty('--fade','0')
  if(field.ember)audio.ember(0,field.ember.calm)
  else audio.play(current.level.puzzle?.heart || current.journey?.twin?'awakening':'complete')
  finale.hidden=false
  closingLine.hidden=!!field.ember
  closingLine.textContent=field.ember?'From the ashes, light remembers how to fly.':destinationFor(current.level).ending
}

function leave(){
  input.companion()
  const origin=run?destinationFor(run.level):undefined
  const arrival=origin?inFrontOf(origin.gate):tuning.homeSpawn
  if(run && !closing && !run.returning && bankFlower(run))save()
  forestGate.reset()
  menu.inLevel=false
  camera.resetFollow(arrival.x-tuning.homeSpawn.x,arrival.z-tuning.homeSpawn.z)
  guide.hide()
  quality.reset()
  breeze.gust.value=0
  if(meadow)dispose(meadow.scene)
  const through=origin && (run?.returning || closing)?destinations.indexOf(origin):-1
  waveAge=closing?0:Infinity
  if(meadow?.ember){
    audio.endEmber()
  }
  if(suspended)suspend(false)
  meadow=run=closing=undefined
  finale.hidden=true
  menu.show('play')
  player.reset(arrival)
  input.reset()
  rebuild()
  if(through>=0)stage?.portals[through]?.flash()
  updateForest(0,false)
  atlas.update(true,player.x,player.z)
}

if(!debug)rebuild()
if(import.meta.env.DEV && params.has('forest')){
  data.unlockedLevel=levels.length+1
  data.flowers=levels.map(l=>l.id)
  data.awakened=spots.map(s=>s.id)
  if(params.has('wing'))player.reset({x:Number(params.get('wing')),z:1.65})
  data.planted=data.flowers.slice(0,data.awakened.length).map((flower,i)=>({flower,spot:data.awakened[i]}))
  rebuild()
}
if(import.meta.env.DEV && params.has('level'))enter((params.has('depths')?depths[Number(params.get('level'))-12]:levels[Number(params.get('level'))-1])??levels[0],Number(params.get('stone')))
if(import.meta.env.DEV && debug){
  Object.assign(window,{tour:(level:number,stone=0,deep=false)=>{
    if(level===0)leave()
    else enter(deep?depths[level-12]:levels[level-1],stone)
  }})
}

const limits=capabilities(renderer.getContext(),(navigator as Navigator & {deviceMemory?:number}).deviceMemory)
for(const event of ['freeze','resume','visibilitychange'])document.addEventListener(event,()=>quality.reset())
canvas.addEventListener('webglcontextlost',()=>quality.reset())
canvas.addEventListener('webglcontextrestored',()=>{resize();repaint=true})
let viewportWidth=innerWidth, repaint=false
function resize() {
  const size = resolution(innerWidth,innerHeight,devicePixelRatio,quality.target,limits)
  canvas.dataset.resolution=size.width+'×'+size.height+' @ '+size.scale.toFixed(3)+"×"
  if(canvas.width!==size.width || canvas.height!==size.height){
    renderer.setSize(size.width,size.height,false)
    repaint=true
  }
  camera.resize(size.width,size.height)
  if(stage)stage.lights.material.uniforms.zoom.value=Math.min(size.width,size.height)/360
  // Mobile browser chrome can change height while the player is aiming.
  // Only invalidate the pointer anchors when the horizontal layout changes.
  if(viewportWidth!==innerWidth)input.reset()
  viewportWidth=innerWidth
  quality.reset()
  syncAudio()
}
resize()
window.addEventListener('resize', resize)
// Moving between monitors can change DPR without changing the CSS viewport.
function watchDensity(){
  const query=matchMedia(`(resolution: ${devicePixelRatio}dppx)`)
  query.addEventListener('change',()=>{resize();watchDensity()},{once:true})
}
watchDensity()
const focus=new Vector3()
function trackRun(current:Run,dt:number,snap:boolean,direction:number,aiming:boolean){
  const {player:p,light,puzzle,summit}=current
  // Ignore ordinary hops. Start lifting the camera on a tall spring
  // before the landing, leaving the bottom bank in the frame.
  const bank=puzzle?.cameraY??(summit && p.x>16?tuning.arena:0)
  const height=Math.max(bank,p.y-1.5)
  const last=light.landing
  const ram=summit?.ram
  // Show the whole warning lane, even if the player stands between its ends.
  const warning=ram?.threatening
  const from=warning ? Math.min(ram.x,p.x) : p.x
  let to=warning ? Math.max(ram.target.x,p.x) : last?.x ?? p.x
  // Show the gold stone while waiting for a wind window to open. The nearer
  // stepping stones aren't valid targets and shouldn't occupy the whole view.
  const wind=current.level.weather
  if(wind && !last && light.mode==='held' && direction>=-.15){
    const stone=p.x<wind.tail-1 ? wind.tail : wind.head
    const gap=stone-p.x
    if(gap>5.6 && gap<=tuning.rangeMax+tuning.drift)to=stone
  }
  to=current.journey?.cameraTarget??to
  // Open the upper frame for the guardian, keeping the foot of the launch
  // pad on screen. Do not oscillate with the character's normal jump arc.
  const reveal=current.level.journey==='depths' && current.level.number>=14?
    Math.min(1,Math.max(0,(camera.aspect-.71)*2.1)):0
  camera.track(p.x,height,p.z,dt,snap,settings.reducedMotion?0:direction,aiming,from,to,reveal)
}

function updateForest(dt:number,walking:boolean,cue?:Reaction){
  if(!stage)return
  waveAge+=dt
  const still=settings.reducedMotion || settings.reducedEffects
  stage.fringe.tick(t,still,player)
  stage.moonlight(player)
  stage.keepsakes(t,still)
  stage.life.update(still?4.2:t,still?Infinity:waveAge)
  if(menu.playing && stage.greeting){
    if(gardenVisit.update(player,data,dt)){
      cue='solve'
      audio.play('bloom')
    }
    stage.greeting.update(gardenVisit,still,settings.reducedEffects)
  }
  camera.orbit(settings.reducedMotion?4.2:t)
  camera.follow(focus.set(player.x-tuning.homeSpawn.x,Math.min(1.4,Math.max(0,player.y-1.5)),player.z-tuning.homeSpawn.z),dt)
  animate(stage.actors,player,t,walking,undefined,still,cue)
  stage.contact(player.grounded)
  stage.lights.material.uniforms.time.value=still?4.2:t
}

loop((dt,overflow)=>{
  // A pause or map tap during the return must never freeze the fade.
  if(!fade.hidden){
    if(run?.returning){
      fadeTime=Math.min(fadeDuration,fadeTime+dt)
      meadow?.entry.depart(fadeTime/fadeDuration)
      fade.style.opacity=String(fadeTime/fadeDuration)
      if(fadeTime>=fadeDuration)leave()
      return
    }
    fadeTime=Math.max(0,fadeTime-dt)
    fade.style.opacity=String(fadeTime/fadeDuration)
    if(!fadeTime)fade.hidden=true
  }
  atlas.update(menu.playing && !run,player.x,player.z)
  if(atlas.open)return
  // Never query the parked forest avatar while a level or ending owns input.
  if(run || menu.paused)menu.update(run ? Number(run.flower) : data.flowers.length-data.planted.length,false)
  if(menu.paused || suspended)return
  if(frame===null)t+=dt
  audio.update(!run?'night':run.eclipse.active?'cloud':'sun',run?.level.number,run?.wind,run?.level.journey==='depths')
  const move=input.read()
  breeze.decorations.value=settings.reducedMotion || settings.reducedEffects?0:1
  breeze.time.value=breeze.decorations.value?t:4.2
  const walking=!!(move.x || move.z)
  if(walking)root.classList.remove('learning')
  if(run && meadow){
    if(closing){
      const prev=seconds
      if(meadow.ember)dt+=overflow
      seconds+=dt
      if(seconds>=closing.duration){leave();return}
      if(meadow.ember){
        audio.ember(seconds,meadow.ember.calm)
        closingLine.hidden=seconds<closing.duration-(meadow.ember.calm?2.6:3.5)
      }else if(closing.duration>5 && [3,6,9].some(second=>prev<second && seconds>=second))audio.play('crystal')
      run.time+=dt
      const walkingHome=closing.update(seconds)
      meadow.update(walkingHome,settings)
      finale.style.setProperty('--fade',String(Math.min(1,(closing.duration-seconds)*2,seconds*2)))
      return
    }
    const tap=move.tap
    run.assist=settings.assist
    const wasGrounded=run.player.grounded, previous=run.light.mode, hadFlower=run.flower
    run.update(dt,move,tap && (point=>{
      focus.copy(point).project(camera)
      return Math.hypot((focus.x+1)*innerWidth/2-tap.x, (1-focus.y)*innerHeight/2-tap.y)
    }))
    if(!hadFlower && run.flower){
      const bloom=blooms[run.level.number-12+(run.level.journey==='depths'?4:0)]
      if(bloom)guide.announce(bloom.name)
      if(bankFlower(run))save()
    }
    if(run.returning){
      meadow.update(false,settings)
      returnThroughGate(run)
      return
    }
    if(!wasGrounded && run.player.grounded)audio.play('landing')
    if(previous!=='lost' && run.light.mode==='lost')guide.hints.missed()
    guide.update(run,dt)
    input.companion(run.journey?.twin?undefined:run.journey?.friend.away)
    input.hand(!!run.journey?.hand || !!run.journey?.friend.stationed || run.canPick || !!run.puzzle?.canInteract,run.light)
    root.classList.toggle('aim-hint',run.light.mode==='held' && !move.light &&
      run.level.number===1 && run.player.x>=3.8 && run.player.x<=5.65)
    trackRun(run,dt,snap,move.x,move.light)
    snap=false
    meadow.update(walking,settings)
    if(import.meta.env.DEV && params.has('finish')){
      run.player.reset(run.exit,run.exit.y)
      if(run.puzzle?.map.heart){run.light.mode='ground';run.light.pos={...run.exit}}
      else run.light.take(run.player)
      run.complete=true
      camera.track(run.exit.x,run.exit.y,run.exit.z,dt,true)
      if(run.puzzle)run.puzzle.heart=1
      if(meadow.ember){
        run.journey!.reset(4)
        trackRun(run,dt,true,0,false)
        meadow.update(false,settings)
      }
    }
    if(run.complete){
      celebrate(run,meadow)
      if(import.meta.env.DEV){seconds=Number(params.get('finish'))||0;params.delete('finish')}
    }
    return
  }
  if(!stage)return
  root.classList.remove('aim-hint')
  if(player.update(dt,move,()=>homeSurface(player,data)))audio.play('jump')
  if(player.y<-.7)player.reset(tuning.homeSpawn)
  const action=interaction(player,data,menu.playing?forestGate:undefined)
  menu.update(data.flowers.length-data.planted.length,action.plantable)
  input.hand(action.hand)
  let reaction:Reaction|undefined
  if(move.release && plant(player,data)){
    audio.play(action.hand?'pickup':'place')
    if(!action.hand)reaction='solve'
    save()
    waveAge=0
    stage.tend()
  }
  if(menu.playing && !move.release && spring(player,data))audio.play('jump')
  updateForest(dt,walking,reaction)
  if(menu.playing && action.gate>=0){
    visit(action.gate)
    if(run)trackRun(run,dt,true,0,false)
    meadow?.update(false,settings)
  }
},()=>{
  // Resizing clears the drawing buffer, even behind a paused map.
  if(!repaint && (menu.paused || atlas.open || suspended)){quality.reset();return}
  const previous=quality.detail,wasUltra=quality.tier==='ultra'
  if(!menu.paused && !atlas.open && !closing && frame===null && quality.sample(performance.now(),settings.quality)){
    resize()
    if(previous!==quality.detail || wasUltra!==(quality.tier==='ultra')){
      if(meadow && run){
        dispose(meadow.scene)
        meadow=world(run,quality.detail,quality.tier==='ultra')
        meadow.update(false,settings)
      }else{
        rebuild()
        updateForest(0,false)
      }
    }
  }
  if(repaint && closing && 'frame' in closing)closing.frame(seconds)
  repaint=false
  camera.updateMatrixWorld()
  if(meadow)renderer.render(meadow.scene,camera)
  else if(stage){
    const p=focus.copy(stage.actors.position)
    p.y+=.5
    p.project(camera)
    stage.trees.center.value.set((p.x+1)*canvas.width/2,(p.y+1)*canvas.height/2,42*Math.min(canvas.width,canvas.height)/360)
    renderer.render(stage.scene,camera)
  }
  menu.present()
  const {calls,triangles}=renderer.info.render
  canvas.dataset.stats=calls+' calls / '+triangles+' triangles'
  if(import.meta.env.DEV){
    canvas.dataset.route=run?.level.journey??''
    canvas.dataset.detail=String(quality.detail)
    canvas.dataset.memory=JSON.stringify(renderer.info.memory)
    const actor=run?.player??player
    canvas.dataset.stone=String(run?.stone??0)
    canvas.dataset.mission=String(run?.journey?.finished??false)
    canvas.dataset.secret=String(run?.flower??false)
    canvas.dataset.companion=run?.journey?.friend.state??''
    canvas.dataset.player=JSON.stringify([actor.x,actor.y,actor.z])
    canvas.dataset.level=run?.level.id??'home'
    canvas.dataset.bloom=stage?.greeting?.root.visible?gardenVisit.spot?.id??'':''
    canvas.dataset.light=run?.light.mode??''
    canvas.dataset.aim=run?.light.assisted?'locked':run?.light.path.length?'free':''
    canvas.dataset.orb=run?JSON.stringify([run.light.pos.x,run.light.pos.z]):''
  }
})
