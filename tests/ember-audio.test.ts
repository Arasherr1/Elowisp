import { afterEach, expect, it, vi } from 'vitest'
import { EmberScore } from '../src/game/ember-score'
import { Soundscape } from '../src/game/audio'
import { setSettings, settings } from '../src/game/settings'

// Only the Web Audio boundary is simulated. Record source lifetimes and
// routing while exercising the real mixer and both cue lists.
class Param {
  value=0
  setValueAtTime(value:number){this.value=value}
  setTargetAtTime(value:number){this.value=value}
  linearRampToValueAtTime(){}
  exponentialRampToValueAtTime(){}
  setValueCurveAtTime(){}
}
class Node {
  buffer?:ReturnType<Recorder['createBuffer']>
  gain=new Param()
  frequency=new Param()
  detune=new Param()
  Q=new Param()
  pan=new Param()
  output?:Node
  startAt=0
  stopAt=Infinity
  constructor(readonly context:Recorder){}
  connect(to:Node){return this.output=to}
  disconnect(){this.output=undefined}
  setPeriodicWave(){}
  start(at=0){this.startAt=at}
  stop(at:number){this.stopAt=at}
  feeds(bus:Node):boolean{return this===bus || !!this.output?.feeds(bus)}
}
class Recorder {
  static instances:Recorder[]=[]
  constructor(){Recorder.instances.push(this)}
  currentTime=0
  state='running'
  sampleRate=1000
  destination=new Node(this)
  sources:Node[]=[]
  gains:Node[]=[]
  createGain(){const gain=new Node(this);this.gains.push(gain);return gain}
  createPeriodicWave(){}
  createOscillator(){const osc=new Node(this);this.sources.push(osc);return osc}
  createBufferSource(){return this.createOscillator()}
  createBuffer(){return {duration:3,getChannelData:()=>new Float32Array(3000)}}
  createBiquadFilter(){return new Node(this)}
  createStereoPanner(){return new Node(this)}
  async suspend(){this.state='suspended'}
  async resume(){this.state='running'}
}
const initial={...settings}
afterEach(()=>{
  vi.unstubAllGlobals()
  Recorder.instances=[]
  setSettings(initial)
})

function setup(){
  vi.stubGlobal('AudioContext',Recorder)
  const audio=new Soundscape()
  audio.update('sun',15,0,true)
  audio.ember(0,false)
  expect(Recorder.instances).toHaveLength(0)
  audio.unlock()
  audio.update('sun',15,0,true)
  return {audio,ctx:Recorder.instances[0]}
}

it('keeps the field silent on late unlock, pauses the score, and stops scheduled voices on skip',()=>{
  const {audio,ctx}=setup()
  expect(ctx.sources).toHaveLength(1) // shared wind only
  audio.ember(7.4,false)
  audio.pause(true)
  audio.ember(7.6,false)
  expect(ctx.sources).toHaveLength(1)
  audio.pause(false)
  audio.ember(7.6,false)
  const count=ctx.sources.length
  expect(count).toBeGreaterThan(1)
  audio.ember(7.6,false)
  expect(ctx.sources).toHaveLength(count)
  audio.endEmber()
  expect(ctx.sources.slice(1).every(s=>s.stopAt<=.05)).toBe(true)
  audio.update('night')
  expect(Recorder.instances).toHaveLength(1)
})

it.each([[false,30.4],[true,3.2]] as const)('routes gift and harmony separately, calm=%s',(calm,gift)=>{
  const {audio,ctx}=setup()
  const [,music,sfx]=ctx.gains
  for(let tick=0;tick<=(calm?6:34)*60;tick++){
    ctx.currentTime=tick/60
    audio.update('sun',15,0,true)
    audio.ember(ctx.currentTime,calm)
  }
  const effects=ctx.sources.filter(s=>s.feeds(sfx))
  expect(effects.filter(s=>s.frequency.value===1175).map(s=>s.startAt)).toEqual([gift])
  if(!calm)expect(ctx.sources.some(s=>s.feeds(music)&&s.frequency.value===440&&s.startAt===14.5)).toBe(true)
  expect(effects.filter(s=>s.frequency.value===135).map(s=>s.startAt)).toEqual(calm?[]:[7.6])
  expect(ctx.sources.some(s=>s.feeds(music))).toBe(true)
  expect(ctx.sources.slice(1).every(s=>s.stopAt-s.startAt<4.4)).toBe(true)
})

it('silences active hearth voices on mute and leaves Sea of Memories on its own palette',()=>{
  const {audio,ctx}=setup()
  audio.endEmber()
  audio.update('sun',15,0,true)
  audio.play('open')
  expect(ctx.sources.some(s=>s.frequency.value===294)).toBe(true)
  audio.enabled=false
  expect(ctx.sources.slice(1).every(s=>s.stopAt===0)).toBe(true)
  const before=ctx.sources.length
  audio.ember(7.6,false)
  expect(ctx.sources).toHaveLength(before)
  audio.enabled=true
  audio.update('sun',15)
  const next=ctx.sources.length
  audio.ember(7.6,false)
  expect(ctx.sources).toHaveLength(next)
})

it('decodes the local cues once, routes each once per replay and stops them with Skip',async()=>{
  const fetchSounds=vi.fn()
  vi.stubGlobal('fetch',fetchSounds)
  const ctx=new Recorder()
  const decoded:ReturnType<Recorder['createBuffer']>[]=[]
  const sizes:number[]=[]
  Object.assign(ctx,{decodeAudioData:async(data:ArrayBuffer)=>{
    sizes.push(data.byteLength)
    const sample=ctx.createBuffer()
    decoded.push(sample)
    return sample
  }})
  const sfx=ctx.createGain()
  const mixer={music:ctx.createGain(),sfx,buffer:ctx.createBuffer()} as unknown as ConstructorParameters<typeof EmberScore>[0]
  for(const calm of [false,true]){
    const score=new EmberScore(mixer)
    expect(await score.ready).toBe(true)
    const offset=ctx.sources.length
    for(const t of (calm?[2.58,5]:[29.7,32.7])){
      ctx.currentTime=t
      score.advance(t,calm)
      score.advance(t,calm)
    }
    const local=ctx.sources.slice(offset).filter(n=>n.buffer&&decoded.includes(n.buffer))
    expect(local.map(n=>n.buffer)).toEqual(decoded)
    expect(local.map(n=>n.startAt)).toEqual(calm?[2.58,5]:[29.7,32.7])
    expect(local.every(n=>n.feeds(sfx))).toBe(true)
    score.stop()
    expect(local.every(n=>n.stopAt<=ctx.currentTime+.05)).toBe(true)
  }
  expect(fetchSounds).not.toHaveBeenCalled()
  expect(sizes).toEqual([22364,14084])
  expect(decoded).toHaveLength(2)
})
