import { tuning } from '../game/tuning'

export const targets={low:360,medium:480,high:720,ultra:1080} as const
export type Tier=keyof typeof targets
export type Limits={edge:number,pixels:number}

export function capabilities(gl:WebGLRenderingContext|WebGL2RenderingContext,memory?:number):Limits{
  const [w,h]=gl.getParameter(gl.MAX_VIEWPORT_DIMS)
  return {edge:Math.min(w,h,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_TEXTURE_SIZE)),
    pixels:memory && memory<=2?600000:memory && memory<=4?1400000:2800000}
}

// Work in physical pixels exactly once. Prefer integral nearest replication.
// If the nearest factor would miss an HD tier by more than 12%, resolve at
// the requested density and distribute residual pixels over the whole canvas.
export function resolution(width:number,height:number,ratio:number,target:number=tuning.width,
  limits:Limits={edge:8192,pixels:2800000}){
  const device=(n:number)=>Math.max(1,Math.ceil(n*(Number.isFinite(ratio)&&ratio>0?ratio:1)))
  const w=device(width),h=device(height)
  const ideal=Math.max(1,Math.min(w,h)/target)
  const zoom=Math.round(ideal)
  const preferred=target===360 || Math.abs(ideal/zoom-1)<=.12?zoom:ideal
  const minScale=Math.max(w/limits.edge,h/limits.edge,Math.sqrt(w*h/limits.pixels))
  const scale=Math.max(preferred,minScale)
  // Round up a partial last pixel unless it would exceed a hardware cap.
  let x=Math.ceil(w/scale),y=Math.ceil(h/scale)
  if(x>limits.edge||y>limits.edge||x*y>limits.pixels){
    x=Math.max(1,Math.floor(w/scale))
    y=Math.max(1,Math.floor(h/scale))
  }
  return {width:x,height:y,scale}
}
