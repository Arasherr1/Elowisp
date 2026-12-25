import './ui/base.css'
import { Vector3, WebGLRenderer } from 'three'
import { View } from './game/camera'
import { loop } from './game/loop'
import { resolution } from './render/pixel'
import { home } from './render/home'
import { breeze } from './render/foliage'
import { homePlayer, homeSurface } from './game/home'
import { Input } from './game/input'
import { tuning } from './game/tuning'
import { animate } from './render/actor'

const canvas = document.querySelector('canvas')!
const renderer = new WebGLRenderer({canvas,antialias:false})
renderer.setClearColor(0x0a0f1e)
const camera=new View()
const stage=home()
const player=homePlayer()
const input=new Input(document.querySelector('#ui')!)
const frame = new URLSearchParams(location.search).get('frame')
input.enabled=frame===null
let t = Number(frame) || 0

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
  player.update(dt,move,()=>homeSurface(player))
  camera.orbit(t)
  camera.follow(focus.set(player.x-tuning.homeSpawn.x,0,player.z-tuning.homeSpawn.z),dt)
  breeze.time.value=t
  animate(stage.actors,player,t,!!(move.x || move.z))
  stage.lights.material.uniforms.time.value=t
},()=>{
  camera.updateMatrixWorld()
  const p=focus.copy(stage.actors.position)
  p.y+=.5
  p.project(camera)
  stage.trees.center.value.set((p.x+1)*canvas.width/2,(p.y+1)*canvas.height/2)
  renderer.render(stage.scene,camera)
  const {calls,triangles}=renderer.info.render
  canvas.dataset.stats=calls+' calls / '+triangles+' triangles'
  if(import.meta.env.DEV)canvas.dataset.player=JSON.stringify([player.x,player.y,player.z])
})
