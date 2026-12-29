import type { Sound } from './run'
import { settings, setSettings } from './settings'
import { EmberScore } from './ember-score'

type Scene = 'night'|'sun'|'cloud'
type Cue = Sound|'bloom'|'checkpoint'|'landing'|'spring'|'crystal'|'melt'|'complete'|'awakening'
// Frequency, duration, peak gain, optional pitch destination and delay.
type Note = [number, number, number, number?, number?]
const cues: Record<Cue, Note[]> = {
  jump:   [[255,.23,.16,635]],
  pickup: [[659,.31,.13],[988,.44,.09,988,.085]],
  throw:  [[460,.36,.11,1175],[923,.24,.04,1450,.05]],
  place:  [[587,.24,.13,392],[294,.36,.09,294,.07]],
  land:   [[216,.15,.16,110],[784,.29,.06,784,.025]],
  open:   [[494,.34,.07],[740,.43,.07,740,.06],[1175,.52,.05,1175,.13]],
  close:  [[740,.3,.07,587],[494,.32,.07,392,.09]],
  hurt:   [[220,.44,.17,70],[207,.35,.12,55,.04]],
  gate:   [[294,1.6,.13],[440,1.7,.12,440,.12],[659,1.8,.11,659,.24],[988,2,.07,988,.4]],
  checkpoint: [[440,.44,.12],[880,.8,.08,880,.1],[1319,.58,.04,1319,.12]],
  bloom: [[776,.17,.036,1240],[1410,.34,.029,1060,.12]],
  landing: [[132,.12,.11,60],[250,.082,.048,120,.018]],
  spring: [[136,.32,.13,718],[264,.38,.09,1180,.04],[1480,.19,.052,1319,.25]],
  crystal: [[988,1.28,.085],[1481,1.4,.063,1481,.042],[2473,.85,.04,2473,.13]],
  melt: [[1600,.48,.049,392],[510,.32,.077,960,.19],[428,.34,.063,658,.28]],
  roots: [[142,.42,.094,88],[267,.18,.042,132,.08],[183,.36,.07,106,.23],[625,.31,.029,714,.32]],
  route: [[388,.19,.055,752],[820,.28,.054,565,.11]],
  grow: [[152,.27,.046,212],[308,.31,.058,465,.09],[925,.33,.03,987,.28]],
  align: [[355,.64,.061,355],[1064,.84,.044,1065,.08]],
  dissolve: [[710,.61,.045,472],[473,.81,.038,298,.23]],
  record: [[490,.28,.082],[732,.43,.054,732,.16]],
  recallNote: [[873,.42,.054,872],[1308,.52,.025,1306,.075]],
  resolve: [[294,1.74,.064],[440,1.9,.055,440,.22],[659,2,.035,659,.47]],
  complete: [[330,1.5,.1],[494,1.35,.08,494,.16],[587,1.5,.11,587,.28],[880,2.2,.09,880,.51]],
  awakening: [[196,3,.09],[294,2.7,.085,294,.21],[440,2.3,.085,440,.45],[523,2.2,.08,523,.59],[784,2.4,.063,784,.84]],
}

// One colour of wind and one short musical phrase per part of the forest.
// The longer notes overlap so transitions can ring out naturally.
const palettes = [
  {air:480, noise:.036, step:1.32, roots:[147,110,131,98], notes:[587,0,880,0,0,659,0,0]},
  {air:1120,noise:.063, step:.94, roots:[196,165,147,220], notes:[392,587,0,494,659,0,440,0]},
  {air:610, noise:.046, step:1, roots:[147,165,220,196], notes:[587,0,880,0,740,660,0,0]},
  {air:420, noise:.038, step:1.16, roots:[131,165,110,147], notes:[392,329,0,0,440,0,523,392]},
  {air:720, noise:.026, step:1.06, roots:[123,147,165,110], notes:[740,0,0,988,0,1175,0,440]},
  {air:275, noise:.019, step:1.42, roots:[98,110,123,147], notes:[0,392,0,0,0,494,0,659]},
  {air:1620,noise:.024, step:1.24, roots:[110,123,92,147], notes:[0,0,659,0,988,0,0,740]},
  {air:590, noise:.04, step:.86, roots:[131,196,165,175], notes:[392,523,659,0,494,740,587,0]},
  {air:750,noise:.03,step:1.29,roots:[131,165,147,110],notes:[659,0,440,0,587,880,0,0]},
  {air:610,noise:.048,step:.89,roots:[131,147,165,196],notes:[392,0,494,659,0,784,0,587]},
  {air:340,noise:.016,step:1.53,roots:[98,131,110,123],notes:[392,0,0,523,0,659,0,0]},
  {air:900,noise:.029,step:1.12,roots:[131,147,175,196],notes:[523,0,659,0,784,988,0,0]},
  {air:960,noise:.039,step:1.15,roots:[147,131,110,131],notes:[440,659,587,0,0,392,494,0]},
  {air:520,noise:.021,step:1.05,roots:[110,165,131,147],notes:[440,659,587,0,330,0,523,392]},
  {air:387,noise:.015,step:1.64,roots:[147,110,98,110],notes:[880,0,1319,1175,0,0,0,0]},
  {air:310,noise:.02,step:1.39,roots:[147,165,110,147],notes:[440,659,587,0,392,0,294,0]},
  // The four instrument beds share the existing browser-gesture mixer.
  {air:1250,noise:.022,step:1.27,roots:[123,165,147,110],notes:[740,0,0,988,659,0,0,494]},
  {air:415,noise:.029,step:1.08,roots:[98,116,147,131],notes:[349,0,0,466,0,294,392,0]},
  {air:215,noise:.018,step:1.75,roots:[82,110,92,123],notes:[0,494,0,0,830,0,740,0]},
  {air:178,noise:.071,step:1.21,roots:[73,87,98,110],notes:[147,0,220,0,0,349,0,294]},
]

function note(bus:GainNode, when:number, [hz,length,volume,end=hz,delay=0]:Note,
              attack=.008, shape:OscillatorType='sine') {
  const ctx=bus.context
  const osc=ctx.createOscillator(), amp=ctx.createGain()
  const start=when+delay
  osc.type=shape
  osc.frequency.setValueAtTime(hz,start)
  osc.frequency.exponentialRampToValueAtTime(end,start+length)
  amp.gain.setValueAtTime(0,start)
  amp.gain.linearRampToValueAtTime(volume,start+attack)
  amp.gain.exponentialRampToValueAtTime(.0001,start+length)
  osc.connect(amp).connect(bus)
  osc.start(start)
  osc.stop(start+length)
}

function mixer(ctx:AudioContext) {
  const master=ctx.createGain(),music=ctx.createGain(),sfx=ctx.createGain()
  master.gain.value=settings.muted ? 0 : settings.master/100
  music.gain.value=settings.music/100
  sfx.gain.value=settings.sfx/100
  music.connect(master)
  sfx.connect(master)
  master.connect(ctx.destination)

  // Reuse a single wind source. Crossfade its colour and intensity as the weather changes.
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  const noise=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), wind=ctx.createGain()
  filter.type='bandpass'
  filter.Q.value=1.8
  filter.frequency.value=500
  wind.gain.value=0
  noise.buffer=buffer
  noise.loop=true
  noise.connect(filter).connect(wind).connect(sfx)
  // Two narrow bands share the same three-second buffer. Change their
  // envelopes at scene boundaries or interactions, never once per frame.
  function layer(frequency:number,q:number){
    const band=ctx.createBiquadFilter(),gain=ctx.createGain()
    band.type='bandpass'
    band.frequency.value=frequency
    band.Q.value=q
    gain.gain.value=0
    noise.connect(band).connect(gain).connect(sfx)
    return gain.gain
  }
  const brook=layer(930,.74),leaves=layer(3140,1.34)
  noise.start()
  return {master,music,sfx,buffer,wind:wind.gain,air:filter.frequency,brook,leaves}
}

function wildlife(sfx:GainNode, level:number, beat:number, at:number){
  switch(level){
    case 1: // River bubbles and an occasional answering bird.
      note(sfx,at,[356+Math.random()*148,.15,.018,840,Math.random()*.49])
      if(beat===2 || beat===7){
        note(sfx,at,[1280,.19,.029,2180,.08],.04)
        note(sfx,at,[1850,.24,.025,1160,.2],.025)
      }
      break
    case 3: // A distant call through the dusk.
      if(beat===2){
        note(sfx,at,[396,.7,.042,304],.16)
        note(sfx,at,[347,.8,.032,289,.54],.14)
      }
      break
    case 8:
    case 4: // Short insect trills in alternating clusters.
      if(beat%3===0)for(let j=0;j<4;j++)note(sfx,at,[3580,.065,.013,3810,.09*j],.018)
      break
    case 10:
    case 5: // Droplet followed by two softer reflections in the cave.
      if(beat%3===1){
        for(let j=0;j<3;j++)note(sfx,at,[536,.32,.066*.45**j,1032,.28*j])
        note(sfx,at,[268,2.45,.049,269,.12],.18)
      }
      break
    case 11:
    case 6: // Two thin harmonics like shifting ice.
      if(beat%2===1){
        note(sfx,at,[1460,.48,.018,1090])
        note(sfx,at,[2412,.58,.011,2170,.044])
      }
      break
    case 12:
      if(beat%2===0)for(let j=0;j<4;j++)note(sfx,at,[1570-58*j,.11,.012,860,.16*j*j])
      break
    case 13:
      if(beat===3)note(sfx,at,[182,.49,.028,109],.13,'triangle')
      if(beat===6)note(sfx,at,[1386,.83,.012,1387])
      break
    case 14:
      if(beat===5)for(let j=0;j<3;j++)note(sfx,at,[409,.14,.008,330,.11*j],.053)
      break
    case 15:
      if(beat===3)note(sfx,at,[879,2.1,.018,878,.48],.7)
      break
    case 16:
      if(beat%3===1){
        note(sfx,at,[833,.18,.029,1580])
        note(sfx,at,[1706,.56,.013,1131,.21])
      }
      break
    case 17:
      if(beat%2===0)for(let i=0;i<3;i++)note(sfx,at,[294+147*i,.74,.014,280+147*i,i*.087],.012,'triangle')
      break
    case 18:
      if(beat===3){
        note(sfx,at,[216,3.5,.034,95],.64)
        note(sfx,at,[434,2.7,.016,208,.21],.87)
      }
      break
    case 7:
      if(beat%2===0)note(sfx,at,[785,1.9,.021,789,.33],.25)
  }
}

// Filtered gestures in the existing effects bus. The one-shot source borrows
// the wind buffer. Each filter decays with its source, even after a fast exit.
function answer(bus:ReturnType<typeof mixer>,level:number,event:Cue,at:number){
  const {sfx,buffer}=bus,ctx=sfx.context
  function sweep(from:number,to:number,q:number,duration:number,volume:number,delay=0){
    const source=ctx.createBufferSource(),band=ctx.createBiquadFilter(),amp=ctx.createGain()
    const start=at+delay
    source.buffer=buffer
    band.type='bandpass'
    band.Q.value=q
    band.frequency.setValueAtTime(from,start)
    band.frequency.exponentialRampToValueAtTime(to,start+duration)
    amp.gain.setValueAtTime(0,start)
    amp.gain.linearRampToValueAtTime(volume,start+duration*.17)
    amp.gain.exponentialRampToValueAtTime(.0001,start+duration)
    source.connect(band).connect(amp).connect(sfx)
    source.start(start)
    source.stop(start+duration)
  }
  switch(level){
    case 12: // Diverted stream, then the last two drops under the lip.
      if(event==='route')sweep(740,3100,.85,.72,.084)
      if(event==='open'){
        note(sfx,at,[876,.09,.032,1832,.28])
        note(sfx,at,[732,.13,.023,1610,.49])
      }
      break
    case 13:
      if(event==='grow'||event==='roots')sweep(620,3900,1.5,event==='roots'?1.75:.52,.097)
      break
    case 14:
      if(event==='align')sweep(2850,730,8,.26,.13)
      break
    case 15:
      if(event==='recallNote')for(let i=1;i<=2;i++)sweep(1720,680,4,.51,.087/i,.21*i)
      break
    case 16:
      if(event==='route'||event==='open')sweep(1610,340,.78,1.28,.121)
      break
    case 17:
      if(event==='align')sweep(430,2440,12,.34,.127)
      if(event==='close')sweep(1140,190,7,.42,.08)
      break
    case 18:
      if(event==='grow'||event==='complete'){
        const end=event==='complete'
        sweep(325,96,.87,end?2.4:1.21,.14)
        note(sfx,at,[end?186:122,end?2.3:1.2,.042,end?81:187,.06],.21)
      }
  }
}

export class Soundscape {
  private context?:AudioContext
  private buses?:ReturnType<typeof mixer>
  private paused=false
  private scene?:Scene
  private level=0
  private next=0
  private beat=0
  private gust=0
  private phoenix?:EmberScore
  private emberEnding=false

  get enabled(){ return !settings.muted }
  set enabled(value:boolean){
    setSettings({muted:!value})
    this.applySettings()
  }

  unlock(){
    // The first context must be created inside a user gesture on mobile Safari.
    if(!this.context && typeof AudioContext!=='undefined'){
      try {
        this.context=new AudioContext()
        this.buses=mixer(this.context)
      } catch {
        // Browsers without audio output can still play the game.
        return
      }
    }
    this.sync()
  }

  applySettings(){
    const ctx=this.context, buses=this.buses
    if(!ctx || !buses)return
    for(const id of ['master','music','sfx'] as const)
      buses[id].gain.setTargetAtTime(settings[id]/100,ctx.currentTime,.025)
    this.sync()
  }

  pause(value:boolean){
    this.paused=value
    this.sync()
  }

  private sync(){
    const ctx=this.context
    if(!ctx || ctx.state==='closed')return
    if(!this.enabled){
      // Muting leaves the picture running. Retire the current notes so
      // unmuting can pick up at the next cue without replaying their tails.
      this.phoenix?.stop(true)
      this.phoenix=undefined
    }
    const change=this.paused || !this.enabled ? ctx.suspend() : ctx.resume()
    void change.catch(()=>{}) // A later gesture can resume an interrupted context.
  }

  ember(seconds:number,calm:boolean){
    this.emberEnding=true
    if(!this.phoenix || !this.enabled || this.paused || this.context?.state!=='running')return
    this.phoenix.advance(seconds,calm)
  }

  endEmber(){
    this.emberEnding=false
    this.phoenix?.stop()
    this.phoenix=undefined
  }

  play(event:Cue){
    if(!this.context || !this.buses || !this.enabled || this.paused)return
    if(this.phoenix?.hearth(event))return
    const now=this.context.currentTime
    for(const cue of cues[event])note(this.buses.sfx,now,cue)
    if(this.level>=12 && this.level<=18)answer(this.buses,this.level,event,now)
    if(event==='resolve' && this.level>=12 && this.level!==19){
      for(const [i,hz] of [440,659,587,880].entries())
        note(this.buses.music,now,[hz,1.7,.049,hz,i*.34],.11)
    }
    // Answer the cave with short echoes of the original river and wind phrases.
    if(event==='complete' && this.level===10){
      for(const [i,pitch] of [palettes[1].notes[0],palettes[1].notes[1],palettes[2].notes[2],palettes[2].notes[4]].entries()){
        note(this.buses.music,now,[pitch,1.1,.072,pitch,i*.37])
        note(this.buses.music,now,[pitch,.84,.032,pitch,i*.37+.26])
      }
    }
    if(event==='roots' || event==='bloom' || event==='spring'){
      const {leaves}=this.buses
      leaves.cancelScheduledValues(now)
      leaves.setTargetAtTime(event==='roots'?.067:.035,now,.06)
      leaves.setTargetAtTime(0,now+.13,event==='roots'?.21:.1)
    }
  }

  update(scene:Scene,levelNumber=0,gust=0,depths=false){
    const ctx=this.context, buses=this.buses
    if(!ctx || !buses || !this.enabled || this.paused || ctx.state!=='running')return
    const now=ctx.currentTime
    const level=scene==='night'?0:depths?levelNumber+4:(levelNumber||1)
    const palette=palettes[level]??palettes[0]
    const changed=scene!==this.scene || level!==this.level
    if(changed){
      if(level!==19)this.endEmber()
      this.scene=scene
      this.level=level
      this.beat=0
      this.next=now
      const water=scene==='cloud'?0:level===16?.061:level===18?.018:level===12?.056:level===15?.024:level===8?.024:level===1?.042:level===0?.017:level===10||level===5?.011:0
      buses.brook.setTargetAtTime(water,now,.46)
    }
    // The wind meadow rises and falls with the grass, even between musical beats.
    const strength=level===2||level===9||level===11?Math.min(1,Math.abs(gust)/2):0
    if(changed || Math.abs(strength-this.gust)>.07){
      this.gust=strength
      buses.air.setTargetAtTime(scene==='cloud'?265:palette.air+strength*1050,now,.28)
      buses.wind.setTargetAtTime(palette.noise+strength*.084,now,.16)
    }
    if(level===19){
      this.phoenix??=new EmberScore(buses)
      if(this.emberEnding)return
    }
    // Audio time freezes with the context. Never replay a backlog after a slow frame.
    if(this.next>now+.09)return
    const at=Math.max(now,this.next)
    const i=this.beat++ % 8
    if(scene==='cloud'){
      const bass=i%4===3 ? 110 : 147
      note(buses.music,at,[bass,.39,.095,76],.022,'triangle')
      note(buses.music,at,[196,.22,.053,123,.17],.015)
      this.next=at+.72
    } else if(this.phoenix){
      this.phoenix.lava(at,i,palette.notes[i],palette.roots[Math.floor(i/2)])
      this.next=at+palette.step
    } else {
      const pitch=palette.notes[i]
      if(pitch)note(buses.music,at,[pitch,2.2,.041],.08)
      if(i%2===0){
        const root=palette.roots[i/2]
        note(buses.music,at,[root,4,level===7?.067:.042],.65,'triangle')
        note(buses.music,at,[root*1.5,4,.029,root*1.51],.72)
        if(level===7)note(buses.music,at,[root*2,2.6,.04],.42)
      }
      wildlife(buses.sfx,level,i,at)
      this.next=at+palette.step
    }
  }
}
