import './ui/base.css'
import { WebGLRenderer } from 'three'
import { View } from './game/camera'
import { loop } from './game/loop'
import { resolution } from './render/pixel'
import { home } from './render/home'
import { breeze } from './render/foliage'

const canvas = document.querySelector('canvas')!
const renderer = new WebGLRenderer({canvas,antialias:false})
renderer.setClearColor(0x0a0f1e)
const camera=new View()
const stage=home()

function resize() {
  const size = resolution(innerWidth, innerHeight, devicePixelRatio)
  renderer.setSize(size.width,size.height,false)
  camera.resize(size.width,size.height)
  stage.lights.material.uniforms.zoom.value=size.width/360
}
resize()
window.addEventListener('resize', resize)
const frame = new URLSearchParams(location.search).get('frame')
let t = Number(frame) || 0
loop(dt=>{
  if(frame===null)t+=dt
  camera.orbit(t)
  breeze.time.value=t
  stage.actors.children[0].position.y=.035*Math.sin(t*2)
  stage.actors.children[1].position.y=.025*Math.sin(t*3)
  stage.lights.material.uniforms.time.value=t
},()=>{
  renderer.render(stage.scene,camera)
  const {calls,triangles}=renderer.info.render
  canvas.dataset.stats=calls+' calls / '+triangles+' triangles'
})
