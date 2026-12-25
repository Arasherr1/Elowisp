import type { Sound } from './run'

type Scene = 'night'|'sun'|'cloud'
// Frequency, duration, peak gain, optional pitch destination and delay.
type Note = [number, number, number, number?, number?]
const cues: Record<Sound, Note[]> = {
  jump:   [[255,.23,.16,635]],
  pickup: [[659,.31,.13],[988,.44,.09,988,.085]],
  throw:  [[460,.36,.11,1175],[923,.24,.04,1450,.05]],
  place:  [[587,.24,.13,392],[294,.36,.09,294,.07]],
  land:   [[216,.15,.16,110],[784,.29,.06,784,.025]],
  open:   [[494,.34,.07],[740,.43,.07,740,.06],[1175,.52,.05,1175,.13]],
  close:  [[740,.3,.07,587],[494,.32,.07,392,.09]],
  hurt:   [[220,.44,.17,70],[207,.35,.12,55,.04]],
  gate:   [[294,1.6,.13],[440,1.7,.12,440,.12],[659,1.8,.11,659,.24],[988,2,.07,988,.4]]
}

function note(ctx:AudioContext, when:number, [hz,length,volume,end=hz,delay=0]:Note,
              attack=.008, shape:OscillatorType='sine') {
  const osc=ctx.createOscillator(), amp=ctx.createGain()
  const start=when+delay
  osc.type=shape
  osc.frequency.setValueAtTime(hz,start)
  osc.frequency.exponentialRampToValueAtTime(end,start+length)
  amp.gain.setValueAtTime(0,start)
  amp.gain.linearRampToValueAtTime(volume,start+attack)
  amp.gain.exponentialRampToValueAtTime(.0001,start+length)
  osc.connect(amp).connect(ctx.destination)
  osc.start(start)
  osc.stop(start+length)
}

// A single looping band of rustling leaves. Its colour changes with the weather.
function breeze(ctx:AudioContext) {
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  const noise=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain()
  filter.type='bandpass'
  filter.Q.value=1.8
  filter.frequency.value=500
  gain.gain.value=.036
  noise.buffer=buffer
  noise.loop=true
  noise.connect(filter).connect(gain).connect(ctx.destination)
  noise.start()
  return filter.frequency
}

export class Soundscape {
  private context?:AudioContext
  private rustle?:AudioParam
  private on=true
  private paused=false
  private scene?:Scene
  private next=0
  private beat=0

  get enabled(){ return this.on }
  set enabled(value:boolean){
    this.on=value
    this.sync()
  }

  unlock(){
    // The first context must be created inside a user gesture on mobile Safari.
    if(!this.context && typeof AudioContext!=='undefined'){
      try {
        this.context=new AudioContext()
        this.rustle=breeze(this.context)
      } catch {
        // Browsers without audio output can still play the game.
        return
      }
    }
    this.sync()
  }

  pause(value:boolean){
    this.paused=value
    this.sync()
  }

  private sync(){
    const ctx=this.context
    if(!ctx || ctx.state==='closed')return
    const change=this.paused || !this.on ? ctx.suspend() : ctx.resume()
    void change.catch(()=>{}) // A later gesture can resume an interrupted context.
  }

  play(event:Sound){
    const ctx=this.context
    if(!ctx || !this.on || this.paused)return
    for(const cue of cues[event])note(ctx,ctx.currentTime,cue)
  }

  update(scene:Scene){
    const ctx=this.context
    if(!ctx || !this.on || this.paused || ctx.state!=='running')return
    const now=ctx.currentTime
    if(scene!==this.scene){
      this.scene=scene
      this.beat=0
      this.next=now
      this.rustle?.setTargetAtTime({night:480,sun:1020,cloud:265}[scene],now,.45)
    }

    // Schedule against audio time with short lookahead. No timer survives a pause,
    // and a slow frame never plays back a backlog of missed notes.
    if(this.next>now+.09)return
    const at=Math.max(now,this.next)
    const i=this.beat++ % 8
    if(scene==='cloud'){
      const bass=i%4===3 ? 110 : 147
      note(ctx,at,[bass,.39,.095,76],.022,'triangle')
      note(ctx,at,[196,.22,.053,123,.17],.015)
      this.next=at+.72
    } else {
      const sun=scene==='sun'
      const pitch=(sun ? [392,587,0,494,659,0,440,0] : [587,0,880,0,0,659,0,0])[i]
      if(pitch)note(ctx,at,[pitch,2.2,.041],.08)
      if(i%2===0){
        const root=(sun ? [196,165,147,220] : [147,110,131,98])[i/2]
        note(ctx,at,[root,4,.042],.65,'triangle')
        note(ctx,at,[root*1.5,4,.029,root*1.51],.72)
      }
      this.next=at+(sun ? .94 : 1.32)
    }
  }
}
