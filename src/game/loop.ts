import { tuning } from './tuning'

export function loop(step:(dt:number)=>void, render:()=>void) {
  const dt=1/tuning.fps
  let last=0, elapsed=0
  for(const event of ['visibilitychange','freeze','resume'])
    document.addEventListener(event,()=>{last=elapsed=0})
  function frame(ms:number) {
    requestAnimationFrame(frame)
    if (document.hidden) { last=0; return }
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
