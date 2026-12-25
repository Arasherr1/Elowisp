import './ui/base.css'
import { resolution } from './render/pixel'
const canvas = document.querySelector('canvas')!
function resize() {
  const size = resolution(innerWidth, innerHeight, devicePixelRatio)
  canvas.width = size.width
  canvas.height = size.height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fdf4e7'
  ctx.font = '32px Georgia'
  ctx.textAlign = 'center'
  ctx.fillText('Elowisp', size.width / 2, size.height / 2)
}
resize()
window.addEventListener('resize', resize)
