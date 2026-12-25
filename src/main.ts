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
const saves=new Saves(debug?sessionStorage:localStorage)
const data=saves.data
const save=()=>{if(!debug)void saves.save()}
let stage=home(data)
let waveAge=Infinity
function rebuild(){
  dispose(stage.scene)
  stage=home(data)
  stage.lights.material.uniforms.zoom.value=canvas.width/360
}
const player=homePlayer()
const input=new Input(document.querySelector('#ui')!)
const levels=[river,wind,summit]

const frame=params.get('frame')
input.enabled=frame===null
let t = Number(frame) || 0
let run:Run|undefined
let meadow:ReturnType<typeof world>|undefined
let snap=false
saves.onChange=()=>{if(!run)rebuild()}
if(!debug && frame===null){
  void saves.sync()
  window.addEventListener('online',()=>void saves.sync())
}

function enter(level:Level,stone=0) {
  run=new Run(level,stone)
  const current=run
  current.checkpoint=()=>{
    data.checkpoint={level:level.id,stone:current.stone}
    rememberFlower(current)
    save()
  }
  current.flower=data.flowers.includes(level.id)
  meadow=world(run)
  snap=true
  input.reset()
}

function rememberFlower(current:Run){
  const id=current.level.id
  if(current.flower&&!data.flowers.includes(id))data.flowers.push(id)
}

function leave() {
  if(run) {
    data.unlockedLevel=Math.max(data.unlockedLevel,run.level.number+1)
    data.checkpoint=null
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
  stage.lights.material.uniforms.zoom.value=size.width/360
  input.reset()
}
resize()
window.addEventListener('resize', resize)
const focus=new Vector3()
loop(dt=>{
  if(frame===null)t+=dt
  const move=input.read()
  breeze.time.value=t
  const walking=!!(move.x || move.z)
  if(run && meadow){
    run.update(dt,move)
    input.hand(run.canPick)
    const p=run.player
    camera.track(p.x,run.summit && p.x>16?tuning.arena:0,p.z,dt,snap)
    snap=false
    meadow.update(walking)
    if(run.complete)leave()
    else return
  }
  player.update(dt,move,()=>homeSurface(player,data))
  if(player.y<-.7)player.reset(tuning.homeSpawn)
  const action=interaction(player,data)
  input.hand(action.hand)
  if(move.release && plant(player,data)){
    save()
    waveAge=0
    rebuild()
  }
  if(!move.release)spring(player,data)
  waveAge+=dt
  stage.life.update(t,waveAge)
  camera.orbit(t)
  camera.follow(focus.set(player.x-tuning.homeSpawn.x,Math.min(1.4,Math.max(0,player.y-1.5)),player.z-tuning.homeSpawn.z),dt)
  animate(stage.actors,player,t,walking)
  stage.lights.material.uniforms.time.value=t
  if(action.gate>=0){
    const level=levels[action.gate]
    enter(level,data.checkpoint?.level===level.id?data.checkpoint.stone:0)
    camera.track(0,0,0,dt,true)
    meadow?.update(false)
  }
},()=>{
  camera.updateMatrixWorld()
  const p=focus.copy(stage.actors.position)
  p.y+=.5
  p.project(camera)
  stage.trees.center.value.set((p.x+1)*canvas.width/2,(p.y+1)*canvas.height/2)
  renderer.render(meadow?.scene??stage.scene,camera)
  const {calls,triangles}=renderer.info.render
  canvas.dataset.stats=calls+' calls / '+triangles+' triangles'
  if(import.meta.env.DEV){
    const actor=run?.player??player
    canvas.dataset.player=JSON.stringify([actor.x,actor.y,actor.z])
    canvas.dataset.level=run?.level.id??'home'
    canvas.dataset.light=run?.light.mode??''
  }
})
