import { tuning } from './tuning'

export function loop(step:(dt:number)=>void, render:()=>void) {
  const dt=1/tuning.fps
  let last=0, elapsed=0
  document.addEventListener('visibilitychange',()=>{last=0})
  function frame(ms:number) {
    requestAnimationFrame(frame)
    if (document.hidden || innerWidth>innerHeight) { last=0; return }
    elapsed+=last ? Math.min((ms-last)/1000,.1) : dt
    last=ms
    if (elapsed+1e-6<dt) return
    while(elapsed+1e-6>=dt) {
      step(dt)
      elapsed-=dt
    }
    render()
  }
  requestAnimationFrame(frame)
}
