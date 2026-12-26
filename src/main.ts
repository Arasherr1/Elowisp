import { Guide } from './ui/guide'
import { Quality } from './render/quality'
import { settings } from './game/settings'
import { recordProgress } from './game/save'
import { Menu } from './ui/menu'
import { Soundscape } from './game/audio'
import { Saves } from './net/saves'
import { summit } from './levels/meadow-3'
import { wind } from './levels/meadow-2'
import './ui/base.css'
import { Vector3, WebGLRenderer } from 'three'
import { View } from './game/camera'
import { loop } from './game/loop'
import { resolution } from './render/pixel'
import { home } from './render/home'
import { breeze } from './render/foliage'
import { homePlayer, homeSurface, interaction, plant, spring } from './game/home'
import { Input } from './game/input'
import { tuning } from './game/tuning'
import { animate } from './render/actor'
import { Run } from './game/run'
import { river } from './levels/meadow-1'
import { dispose } from './render/art'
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
  stage=home(data,quality.detail)
  stage.lights.material.uniforms.zoom.value=canvas.width/360
}
const player=homePlayer()
const root=document.querySelector<HTMLElement>('#ui')!
const input=new Input(root)
const audio=new Soundscape()
const guide=new Guide(root)
const levels=[river,wind,summit]

const frame=params.get('frame')

// Start near the open part of the orbit, with the path between the leaves visible.
let t = frame===null ? 4.2 : Number(frame) || 0
let run:Run|undefined
let meadow:ReturnType<typeof world>|undefined
let snap=false
saves.onChange=()=>{if(!run)rebuild()}
function begin(){
  if(!debug)void saves.sync()
  audio.play('open')
  if(data.unlockedLevel===1)root.classList.add('learning')
}
function restart(){
  if(run){run.restart();snap=true}
  else player.reset(tuning.homeSpawn)
}
const menu=new Menu(root,input,audio,saves,begin,restart,frame!==null?'frame':debug?'play':'title')
window.addEventListener('online',()=>{if(!debug && menu.playing)void saves.sync()})
window.addEventListener('pointerdown',()=>audio.unlock(),{capture:true})
window.addEventListener('keydown',()=>audio.unlock(),{once:true})
document.addEventListener('visibilitychange',()=>audio.pause(menu.paused || document.hidden))

function enter(level:Level,stone=0) {
  if(stage)dispose(stage.scene)
  stage=undefined
  quality.reset()
  run=new Run(level,stone)
  const current=run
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
    recordProgress(data,level.id,current.stone)
    rememberFlower(current)
    save()
  }
  current.flower=data.flowers.includes(level.id)
  meadow=world(run,quality.detail)
  snap=true
  input.reset()
}

function rememberFlower(current:Run){
  const id=current.level.id
  if(current.flower&&!data.flowers.includes(id))data.flowers.push(id)
}

function leave() {
  guide.hide()
  quality.reset()
  if(run) {
    audio.play('gate')
    recordProgress(data,run.level.id,null)
    rememberFlower(run)
    save()
    waveAge=0
    rebuild()
  }
  breeze.gust.value=0
  if(meadow)dispose(meadow.scene)
  meadow=run=undefined
  player.reset(tuning.homeSpawn)
  input.reset()
}

if(!import.meta.env.DEV || !params.has('level'))rebuild()
if(import.meta.env.DEV && params.has('forest')){
  data.unlockedLevel=4
  data.flowers=levels.map(l=>l.id)
  data.awakened=['mushroom-a','mushroom-b','leaf-a','leaf-b']
  data.planted=data.flowers.map((flower,i)=>({flower,spot:data.awakened[i]}))
  rebuild()
}
if(import.meta.env.DEV && params.has('level'))enter(levels[Number(params.get('level'))-1]??river,Number(params.get('stone')))

function resize() {
  const size = resolution(innerWidth, innerHeight, devicePixelRatio)
  renderer.setSize(size.width,size.height,false)
  camera.resize(size.width,size.height)
  if(stage)stage.lights.material.uniforms.zoom.value=size.width/360
  input.reset()
  audio.pause(menu.paused || innerWidth>innerHeight || document.hidden)
}
resize()
window.addEventListener('resize', resize)
const focus=new Vector3()
loop(dt=>{
  const action=interaction(player,data)
  menu.update(run ? Number(run.flower) : data.flowers.length-data.planted.length,!run&&action.plantable)
  if(menu.paused)return
  if(frame===null)t+=dt
  audio.update(!run?'night':run.eclipse.active?'cloud':'sun',run?.level.number,run?.wind)
  const move=input.read()
  breeze.time.value=settings.reducedMotion?4.2:t
  const walking=!!(move.x || move.z)
  if(walking)root.classList.remove('learning')
  if(run && meadow){
    const tap=move.tap
    run.assist=settings.assist
    const wasGrounded=run.player.grounded, previous=run.light.mode
    run.update(dt,move,tap && (point=>{
      focus.copy(point).project(camera)
      return Math.hypot((focus.x+1)*innerWidth/2-tap.x, (1-focus.y)*innerHeight/2-tap.y)
    }))
    if(!wasGrounded && run.player.grounded)audio.play('landing')
    if(previous!=='lost' && run.light.mode==='lost')guide.hints.missed()
    guide.update(run,dt)
    input.hand(run.canPick || !!run.puzzle?.canInteract)
    root.classList.toggle('aim-hint',run.light.mode==='held' && !move.light &&
      run.level.number===1 && run.player.x>=3.8 && run.player.x<=5.65)
    const p=run.player
    camera.track(p.x,run.puzzle?.cameraY??(run.summit && p.x>16?tuning.arena:0),p.z,dt,snap,settings.reducedMotion?0:move.x,move.light)
    snap=false
    meadow.update(walking,settings.reducedMotion || settings.reducedEffects)
    if(run.complete)leave()
    else return
  }
  if(!stage)return
  root.classList.remove('aim-hint')
  if(player.update(dt,move,()=>homeSurface(player,data)))audio.play('jump')
  if(player.y<-.7)player.reset(tuning.homeSpawn)
  input.hand(action.hand)
  if(move.release && plant(player,data)){
    audio.play(action.hand?'pickup':'place')
    save()
    waveAge=0
    rebuild()
  }
  if(menu.playing && !move.release && spring(player,data))audio.play('jump')
  waveAge+=dt
  stage.life.update(t,waveAge)
  camera.orbit(settings.reducedMotion?4.2:t)
  camera.follow(focus.set(player.x-tuning.homeSpawn.x,Math.min(1.4,Math.max(0,player.y-1.5)),player.z-tuning.homeSpawn.z),dt)
  animate(stage.actors,player,t,walking)
  stage.lights.material.uniforms.time.value=t
  if(menu.playing && action.gate>=0){
    const level=levels[action.gate]
    enter(level,data.checkpoint?.level===level.id?data.checkpoint.stone:0)
    camera.track(0,0,0,dt,true)
    meadow?.update(false)
  }
},()=>{
  if(menu.paused)return
  camera.updateMatrixWorld()
  if(meadow)renderer.render(meadow.scene,camera)
  else if(stage){
    const p=focus.copy(stage.actors.position)
    p.y+=.5
    p.project(camera)
    stage.trees.center.value.set((p.x+1)*canvas.width/2,(p.y+1)*canvas.height/2)
    renderer.render(stage.scene,camera)
  }
  if(frame===null && quality.sample(performance.now(),settings.quality)){
    if(meadow && run){
      dispose(meadow.scene)
      meadow=world(run,quality.detail)
    } else rebuild()
  }
  menu.present()
  const {calls,triangles}=renderer.info.render
  canvas.dataset.stats=calls+' calls / '+triangles+' triangles'
  if(import.meta.env.DEV){
    const actor=run?.player??player
    canvas.dataset.player=JSON.stringify([actor.x,actor.y,actor.z])
    canvas.dataset.level=run?.level.id??'home'
    canvas.dataset.light=run?.light.mode??''
    canvas.dataset.aim=run?.light.assisted?'locked':run?.light.path.length?'free':''
    canvas.dataset.orb=run?JSON.stringify([run.light.pos.x,run.light.pos.z]):''
  }
})
