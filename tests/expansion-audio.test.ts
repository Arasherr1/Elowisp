import { afterEach,expect,it,vi } from 'vitest'
import { Soundscape } from '../src/game/audio'
import { setSettings,settings } from '../src/game/settings'

// Capture the Web Audio graph at the browser boundary. Only the wind loops.
class Param {
  value=0
  end=0
  setValueAtTime(value:number){this.value=value}
  setTargetAtTime(value:number){this.value=value}
  exponentialRampToValueAtTime(value:number){this.end=value}
  linearRampToValueAtTime(){}
  cancelScheduledValues(){}
}
class Voice {
  gain=new Param()
  frequency=new Param()
  Q=new Param()
  buffer?:unknown
  output?:Voice
  startAt=NaN
  stopAt=Infinity
  constructor(readonly context:Context){}
  connect(to:Voice){return this.output=to}
  start(at=0){this.startAt=at}
  stop(at:number){this.stopAt=at}
}
class Context {
  state='running'
  currentTime=12
  sampleRate=8000
  destination=new Voice(this)
  gains:Voice[]=[]
  voices:Voice[]=[]
  createGain(){const node=new Voice(this);this.gains.push(node);return node}
  createBuffer(){return {getChannelData:()=>new Float32Array(24000)}}
  createBiquadFilter(){return new Voice(this)}
  createOscillator(){const node=new Voice(this);this.voices.push(node);return node}
  createBufferSource(){return this.createOscillator()}
  async suspend(){this.state='suspended'}
  async resume(){this.state='running'}
}
const defaults={...settings}
afterEach(()=>{vi.unstubAllGlobals();setSettings(defaults)})

function setup(){
  const ctx=new Context()
  vi.stubGlobal('AudioContext',class {constructor(){return ctx}})
  const audio=new Soundscape()
  audio.unlock()
  expect(ctx.voices).toHaveLength(1)
  return {audio,ctx}
}

it('plays each environmental answer on its own route using the shared noise buffer and effects bus',()=>{
  const {audio,ctx}=setup()
  const [wind]=ctx.voices
  const [,music,sfx]=ctx.gains
  // Paired stage numbers must select different answers via the journey flag.
  for(const [level,deep,event,from,to,count] of [
    [12,false,'route',740,3100,1],[12,true,'route',1610,340,1],
    [13,false,'roots',620,3900,1],[13,true,'align',430,2440,1],
    [14,false,'align',2850,730,1],[14,true,'grow',325,96,1],
    [15,false,'recallNote',1720,680,2],[14,true,'complete',325,96,1],
    [13,true,'close',1140,190,1],[12,true,'open',1610,340,1],
    [13,false,'grow',620,3900,1],[14,true,'recallNote',0,0,0],
  ] as const){
    audio.update('sun',level,0,deep)
    const before=ctx.voices.length
    audio.play(event)
    const sweeps=ctx.voices.slice(before).filter(source=>source.buffer)
    expect(sweeps).toHaveLength(count)
    for(const [i,source] of sweeps.entries()){
      expect(source.buffer).toBe(wind.buffer)
      const filter=source.output!
      expect([filter.frequency.value,filter.frequency.end]).toEqual([from,to])
      expect(filter.output?.output).toBe(sfx)
      expect(source.startAt).toBeCloseTo(ctx.currentTime+(count===2?.21*(i+1):0))
    }
    ctx.currentTime+=3
  }
  for(const v of ctx.voices.slice(1)){
    expect(v.stopAt).toBeGreaterThan(v.startAt)
    expect(v.stopAt-v.startAt).toBeLessThanOrEqual(4)
  }
  expect(sfx).not.toBe(music)
})

it('keeps rain drops on the effects slider and suppresses new answers during mute and pause',()=>{
  const {audio,ctx}=setup()
  audio.update('sun',12)
  const [master,music,sfx]=ctx.gains
  setSettings({master:65,music:0,sfx:35})
  audio.applySettings()
  expect([master,music,sfx].map(n=>n.gain.value)).toEqual([.65,0,.35])
  const before=ctx.voices.length
  audio.pause(true)
  audio.play('route')
  audio.enabled=false
  audio.pause(false)
  audio.play('open')
  expect(ctx.state).toBe('suspended')
  expect(ctx.voices).toHaveLength(before)
  audio.enabled=true
  expect(ctx.state).toBe('running')
  audio.play('open')
  const drops=ctx.voices.slice(before).filter(v=>v.frequency.end>1500)
  expect(drops.map(v=>v.frequency.value)).toEqual([876,732])
  expect(drops.every(v=>v.output?.output===sfx && v.stopAt<=ctx.currentTime+1)).toBe(true)
})
