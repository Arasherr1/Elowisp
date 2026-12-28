import { tuning } from './tuning'

export function loop(step:(dt:number,overflow:number)=>void, render:()=>void) {
  const dt=1/tuning.fps
  let last=0, elapsed=0
  for(const event of ['visibilitychange','freeze','resume'])
    document.addEventListener(event,()=>{last=elapsed=0})
  function frame(ms:number) {
    requestAnimationFrame(frame)
    if (document.hidden) { last=0; return }
    // Only the non-interactive, time-sampled finale consumes excess
    // visible time. Physics still receives at most six fixed ticks.
    const frameTime=last?(ms-last)/1000:dt
    let overflow=Math.max(0,frameTime-.1)
    elapsed+=Math.min(frameTime,.1)
    last=ms
    if (elapsed+1e-6<dt) return
    while(elapsed+1e-6>=dt) {
      step(dt,overflow)
      overflow=0
      elapsed-=dt
    }
    render()
  }
  requestAnimationFrame(frame)
}
