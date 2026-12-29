import passage from './ember/passage.mp3?inline'
import cinder from './ember/cinder.mp3?inline'

// Original Web Audio score for Ember Depths. Cue times are seconds on the
// director's clock. All pitches are Hz, all gains precede the device mixer.
type Cue =
  | [number,'pad',hold:number,gain:number,...pitches:number[]]
  | [number,'bell'|'call',pitch:number,gain:number]
  | [number,'wing',strength:number,pan:number]
  | [number,'gate'|'touch'|'land'|'burst'|'dive'|'gift'|'inhale']

const flight:Cue[]=[
  // A half-heard D minor phrase above the moving rock.
  [0,'pad',2.7,.052,73,147,220,330],
  [.94,'bell',294,.044],
  [1.75,'bell',440,.042],[2.05,'wing',.46,.23],
  [2.72,'call',587,.038],
  // Fold into silence before the fire opens out in F.
  [4,'pad',1.66,.046,98,147,233,349],
  [4.55,'bell',349,.04],[4.98,'wing',.5,-.08],[5.65,'land'],
  [6.32,'inhale'],[7.6,'burst'],[7.6,'pad',1.1,.085,87,175,262,440],
  [7.78,'call',698,.068],[8.46,'bell',880,.057],
  // Climb, bank left and dive towards the viewer.
  [9,'pad',2.15,.067,131,196,294,330],[9.66,'wing',1,-.24],
  [10,'bell',392,.052],[10.5,'bell',587,.043],[10.93,'wing',.85,-.52],
  [11.48,'call',784,.045],[12,'pad',2.88,.07,73,147,220,349],
  [12.74,'dive'],[14.5,'bell',440,.056],[14.62,'wing',1,-.24],
  [15,'bell',523,.048],[15.5,'bell',587,.05],
  // Two rising answers over the thermal, then the high sustained call.
  [16,'pad',1.2,.07,117,175,294,440],[16,'bell',698,.06],
  [16.43,'wing',.73,.6],[16.67,'bell',587,.046],[17.33,'bell',880,.05],[17.9,'call',880,.044],
  [18,'pad',1.2,.075,131,196,330,523],[18.67,'bell',784,.054],
  [19.33,'bell',1175,.046],[20,'pad',1.2,.078,147,220,349,523],
  [20.37,'call',1047,.054],[21.44,'bell',698,.036],
  // One soft wing stroke during the farewell pass, no second landing.
  [22,'pad',1.22,.044,110,165,294,440],[24.32,'wing',.45,-.32],
  [25.45,'bell',440,.039],[27.2,'bell',659,.042],[27.92,'bell',880,.045],
  // Raise the third of the opening chord and let the last call recede.
  [28,'pad',1.6,.052,98,196,294,494],[28.28,'wing',.77,0],
  [29,'bell',587,.043],[29.28,'call',740,.034],[29.7,'gate'],
  [30,'pad',2.14,.065,73,147,220,370,659],[30.4,'gift'],
  [31.5,'bell',587,.029],[32.7,'touch'],[32.82,'bell',880,.019],
]
const calm:Cue[]=[
  [0,'pad',1.9,.038,98,196,294,494],[1.4,'bell',440,.028],
  [2.4,'call',587,.022],[2.58,'gate'],[3,'pad',1.32,.041,147,220,370],[3.2,'gift'],
  [3.7,'bell',659,.03],[4.52,'bell',587,.025],[5,'touch'],
]

interface Mixer { music:GainNode; sfx:GainNode; buffer:AudioBuffer }

// Vite embeds both cues. Only the Ember mixer expands the base64 and
// decodes it, once per audio context even across scene rebuilds.
type Effects=Partial<Record<'gate'|'touch',AudioBuffer>>
const samples=new WeakMap<BaseAudioContext,Promise<Effects>>()
function load(ctx:BaseAudioContext){
  const existing=samples.get(ctx)
  if(existing)return existing
  async function decode(data:string){
    if(!ctx.decodeAudioData)return
    try{
      const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0))
      return await ctx.decodeAudioData(bytes.buffer)
    }catch{ /* The score and simulation are independent of sample availability. */ }
  }
  const job=Promise.all([decode(passage),decode(cinder)]).then(([gate,touch])=>({gate,touch}))
  samples.set(ctx,job)
  return job
}

export class EmberScore {
  private readonly ctx:BaseAudioContext
  private readonly music:GainNode
  private readonly sfx:GainNode
  private readonly strings:PeriodicWave
  private readonly voices=new Set<AudioScheduledSourceNode>()
  private index=0
  private effects:Effects={}
  readonly ready:Promise<boolean>

  constructor(private readonly mixer:Mixer){
    const ctx=this.ctx=mixer.music.context
    this.ready=load(ctx).then(effects=>{
      this.effects=effects
      return !!(effects.gate && effects.touch)
    })
    this.music=ctx.createGain()
    this.sfx=ctx.createGain()
    this.music.connect(mixer.music)
    this.sfx.connect(mixer.sfx)
    // Even partials keep the low notes present on a phone speaker.
    this.strings=ctx.createPeriodicWave([0,0,0,0,0,0,0],[0,1,.51,.22,.12,.065,.032])
  }

  private voice(source:OscillatorNode|AudioBufferSourceNode, node:AudioNode, bus:GainNode,
                at:number, gain:number, attack:number, duration:number, pan=0, hold=0){
    const amp=this.ctx.createGain()
    amp.gain.setValueAtTime(0,at)
    amp.gain.linearRampToValueAtTime(gain,at+attack)
    if(hold)amp.gain.linearRampToValueAtTime(gain*.74,at+attack+hold)
    amp.gain.exponentialRampToValueAtTime(.0001,at+duration)
    node.connect(amp)
    if(pan){
      const stereo=this.ctx.createStereoPanner()
      stereo.pan.value=pan
      amp.connect(stereo).connect(bus)
    }else amp.connect(bus)
    this.voices.add(source)
    source.onended=()=>{this.voices.delete(source)}
    // Stagger the start within the mixer's shared three seconds of white noise.
    if('buffer' in source)source.start(at,at*1.73%Math.max(.001,this.mixer.buffer.duration-duration))
    else source.start(at)
    source.stop(at+duration)
  }

  private tone(bus:GainNode,at:number,hz:number,gain:number,length:number,
               attack=.014,pan=0,end=hz,hold=0){
    const osc=this.ctx.createOscillator()
    osc.frequency.setValueAtTime(hz,at)
    osc.frequency.exponentialRampToValueAtTime(end,at+length)
    if(hold)osc.setPeriodicWave(this.strings)
    this.voice(osc,osc,bus,at,gain,attack,length,pan,hold)
    return osc
  }

  private rush(at:number,from:number,to:number,gain:number,attack:number,length:number,pan=0){
    const source=this.ctx.createBufferSource(), band=this.ctx.createBiquadFilter()
    source.buffer=this.mixer.buffer
    band.type='bandpass'
    band.Q.value=.84
    band.frequency.setValueAtTime(from,at)
    band.frequency.exponentialRampToValueAtTime(to,at+length)
    source.connect(band)
    this.voice(source,band,this.sfx,at,gain,attack,length,pan)
  }

  private bell(at:number,hz:number,gain:number,bus=this.music){
    this.tone(bus,at,hz,gain,2.28)
    this.tone(bus,at,hz*2.01,gain*.29,.8,.007,.24)
    this.tone(bus,at+.114,hz*.997,gain*.22,1.8,.07,-.34)
  }

  private call(at:number,hz:number,gain:number){
    // A breathy scoop, a quiver across the crest and a falling answer.
    const contour=[-470,-120,14,51,7,32,-2,26,-13,-32,-90,-257,-410]
    for(const [ratio,delay,level,pan] of [[1,0,1,.22],[2.005,.013,.16,.18],[.75,.29,.43,-.38]]){
      const osc=this.tone(this.sfx,at+delay,hz*ratio,gain*level,1.65,.19,pan)
      osc.detune.setValueCurveAtTime(contour,at+delay,.88)
    }
    this.rush(at,820,2050,gain*.85,.12,.74)
  }

  private wing(at:number,power:number,pan:number){
    this.rush(at,340,66,.93*power,.15,.98,pan)
    this.rush(at+.073,1420,310,.24*power,.16,.76,pan*.8)
  }

  // This runs only on the existing field music beat. The flow alternates
  // between a rolling low band and smaller pockets breaking at the surface.
  lava(at:number,beat:number,pitch:number,root:number){
    if(pitch)this.bell(at,pitch,.032)
    if(beat%2===0){
      this.tone(this.music,at,root,.04,3.13,.56,0,root,.54)
      this.tone(this.music,at,root*1.5,.024,3.3,.62,.16,root*1.51)
    }
    this.rush(at,90+beat*9,290-beat*13,.45,.71,2.8)
    this.rush(at,830,340,.094,.48,2.22,beat%2?.38:-.38)
    if(beat%2)for(const [i,offset] of [0,.087,.32].entries()){
      this.tone(this.sfx,at+offset,218+i*59,.027,.164,.008,.3-i*.3,72)
      this.rush(at+offset,1870,605,.087,.01,.146)
    }
  }

  hearth(event:string){
    const at=this.ctx.currentTime
    if(event==='melt')this.rush(at,2480,440,.24,.044,.76)
    if(event==='open'){
      this.rush(at,131,1610,.38,.16,1.14)
      this.bell(at,294,.092,this.sfx)
      this.bell(at+.17,440,.061,this.sfx)
      return true
    }
    if(event==='spring')this.wing(at,.91,.12)
    if(event==='resolve')this.call(at,587,.047)
    return false
  }

  advance(seconds:number,reduced:boolean){
    const score=reduced?calm:flight, at=this.ctx.currentTime
    // Only trigger crossed cues. A first gesture halfway through the film or
    // a seek in the capture harness must never schedule the missing passage.
    while(this.index<score.length && score[this.index][0]<=seconds+1e-6){
      const cue=score[this.index++]
      if(cue[0]<seconds-.1)continue
      switch(cue[1]){
        case 'pad': {
          const [,,hold,gain,...pitches]=cue
          pitches.forEach((hz,i)=>this.tone(this.music,at+i*.019,hz,gain/(1+i*.29),
            hold+1.5,.36,i%2?.31:-.31,hz*(i%2?.997:1.003),hold))
          break
        }
        case 'bell':this.bell(at,cue[2],cue[3]);break
        case 'call':this.call(at,cue[2],cue[3]);break
        case 'wing':this.wing(at,cue[2],cue[3]);break
        case 'inhale':this.rush(at,83,1350,.26,1.16,1.56);break
        case 'land':
          this.tone(this.sfx,at,168,.113,.63,.018,0,53)
          this.rush(at,485,114,.46,.036,.81)
          break
        case 'burst':
          this.tone(this.sfx,at,135,.161,1.44,.038,0,44)
          this.rush(at,1860,93,.55,.054,2.22)
          this.rush(at,265,76,.78,.16,2.46)
          break
        case 'dive':
          this.rush(at,220,1260,.29,1.24,2.13,-.32)
          this.rush(at+.23,660,110,.57,1.15,2.38,.35)
          break
        case 'gate':
        case 'touch': {
          const sample=this.effects[cue[1]]
          if(!sample)break
          const source=this.ctx.createBufferSource(),level=this.ctx.createGain()
          source.buffer=sample
          level.gain.value=(cue[1]==='gate'?.39:.29)*(reduced?.58:1)
          source.connect(level).connect(this.sfx)
          this.voices.add(source)
          source.onended=()=>{this.voices.delete(source)}
          source.start(at)
          break
        }
        case 'gift':
          this.bell(at,1175,reduced?.038:.055,this.sfx)
          this.rush(at,2650,540,.056,.22,1.18)
          break
      }
    }
  }

  stop(immediate=false){
    const now=this.ctx.currentTime, playing=!immediate && this.ctx.state==='running'
    for(const bus of [this.sfx,this.music]){
      if(playing)bus.gain.setTargetAtTime(0,now,.007)
      else bus.disconnect()
    }
    for(const source of this.voices)source.stop(now+(playing?.045:0))
    this.voices.clear()
  }
}
