// "Through the Arch". A six-beat pickup (five on the short edit), then
// a bar per scene. Render a stereo backing buffer for the Web Audio mixer.
// Chords are voiced bottom-up. Lead pairs are [onset in beats, MIDI pitch].
export function score(rate, seconds) {
  const bars = [
    [[43,55,62,69,71], [[0,79],[1,74],[1.5,76],[2.5,83],[3.5,81]]],
    [[42,57,62,66,69], [[0,78],[.75,76],[1,74],[2,69],[3,74],[3.5,78]]],
    [[40,52,59,66,67], [[0,83],[1,78],[1.5,79],[2,86],[3,83]]],
    [[36,55,59,64,67], [[0,81],[1.5,79],[2,76],[3,74],[3.5,71]]],
    [[45,52,60,67,71], [[0,72],[1,76],[2,83],[2.75,81],[3,79]]],
    [[47,54,62,66,69], [[0,74],[.5,78],[1.5,81],[2,83],[3,86],[3.5,90]]],
    [[36,55,60,64,74], [[0,91],[1,86],[1.5,83],[2.5,84],[3,79],[3.5,76]]],
    [[35,55,62,67,71], [[0,74],[1,71],[2,79],[3.5,81]]],
    [[40,55,59,66,71], [[0,83],[1,86],[1.5,90],[2,88],[3,83],[3.5,79]]],
    [[38,57,62,67,69], [[0,81],[.5,79],[1.5,74],[2,78],[3,76],[3.5,74]]],
    [[43,55,62,69,71], [[0,79],[1,74],[1.5,71],[2,79]]],
  ]
  const short = seconds===20
  const sections = short ? [0,2,3,9,10] : bars.map((_,i) => i)
  const beat = .8
  const pickup = short ? 5 : 6
  const size = rate*seconds
  const left = new Float32Array(size)
  const right = new Float32Array(size)
  let seed = 3466
  const noise = () => (seed = seed*16807%2147483647)/1073741824-1
  const wave = Math.sin
  const tau = Math.PI*2
  function note(at,n,vol,pan,voice='felt') {
    const start = Math.round(at*rate)
    const w = tau*440*2**((n-69)/12)
    const l = vol*Math.sqrt(1-pan)
    const r = vol*Math.sqrt(1+pan)
    const bow = voice==='bow'
    const pluck = voice==='pluck'
    const end = Math.min(size,start+Math.ceil(rate*(bow?4.45:pluck?1.5:3.8)))
    const drift = noise()*.0016
    for (let i=start; i<end; i++) {
      const t = (i-start)/rate
      const x = w*t
      let s
      if (bow) {
        // Two detuned players, slower bow pressure and a delayed vibrato.
        const v = x*(1+drift)+Math.min(1,t*2)*.11*wave(30*t+pan)
        const env = (1-Math.exp(-3*t))*Math.min(1,(4.45-t)/1.4)**2
        s = env*(.55*wave(v)+.39*wave(v*1.0031)+.21*wave(2*v)+.12*wave(3*v)+.055*wave(4*v))
      } else {
        const attack = 1-Math.exp(-(pluck?210:125)*t)
        const env = attack*Math.exp(-(pluck?4.5:1.32)*t)
        const metal = Math.exp(-4.65*t)
        s = env*(.74*wave(x)+.24*wave(x*1.0025)+(.13+.23*metal)*wave(2.001*x)+
          metal*(.18*wave(3.006*x)+.1*wave(4.015*x)+.04*wave(6.08*x)+.025*noise()))
      }
      left[i] += s*l
      right[i] += s*r
    }
  }
  function pulse(at,gain,brush) {
    let prev = 0
    const start = Math.round(at*rate)
    for (let i=start;i<Math.min(size,start+rate*.55);i++) {
      const t = (i-start)/rate
      const white = noise()
      const s = brush ? (white-prev)*Math.exp(-31*t) :
        wave(tau*62*t+4.4*(1-Math.exp(-48*t)))*Math.exp(-10.5*t)
      prev = white
      const sample = s*gain*Math.min(1,260*t)
      left[i] += sample
      right[i] += sample
    }
  }
  // A bright question on the menu, answered an octave higher at the threshold.
  for (const [at,n] of [[0,50],[.035,57],[.09,66],[.15,71],[1,74],[1.5,81],[2.5,78],
                        [pickup-2,69],[pickup-1.5,74],[pickup-1,78],[pickup-.5,81]]) {
    note(at*beat,n,n<70?.084:.101,(n-68)*.023)
  }
  for (const n of [38,57,64,66]) note(.03,n,.029,noise()*.42,'bow')
  for (const [index,bar] of sections.entries()) {
    const [chord,lead] = bars[bar]
    const at = (pickup+index*4)*beat
    const last = bar===10
    const lift = [2,6,8,9].includes(bar)
    const strength = lift?1.18:1
    for (const [i,n] of chord.entries()) {
      note(at+.023*i,n,(i?.021:.051)*strength,(i%2?.29:-.29),'bow')
      if (i<2) note(at+.011*i,n,i?.047:.093,0)
    }
    for (const [j,k] of [1,2,3,2,4,3,1,2].entries()) {
      if (last && j>3) break
      note(at+j*.4+.014+noise()*.009,chord[k],(j%2?.045:.062)*strength, j%2?-.49:.41,'pluck')
    }
    for (const [b,n] of lead) {
      const t = at+b*beat+.006
      const vol = (b%1===0?.108:.08)*strength
      note(t,n,vol,.11)
      note(t+.022,n-12,vol*.37,-.15)
      if (lift || last) note(t+.016,n+12,vol*.15,-.32,'pluck')
    }
    pulse(at,.149*strength,false)
    if (!last && bar!==7) {
      pulse(at+beat*(lift?2.5:2),.092,false)
      for (const q of [.5,1,1.5,2.5,3,3.5]) pulse(at+beat*q,q%2===1?.022:.009,true)
    }
  }
  // A short stereo room plus a quieter dotted-eighth reflection.
  for (const [i,delay] of [.037,.053,.071,.097,.131,.163,.229,.6].entries()) {
    const d = Math.round(delay*rate)
    const buf = i%2 ? right : left
    const other = i%2 ? left : right
    const gain = [ .16,.13,-.105,.13,.12,-.115,.105,.14 ][i]
    let tail = 0
    for (let j=d; j<size; j++) {
      tail += .24*(other[j-d]+.32*buf[j-d]-tail)
      buf[j] += tail*gain
    }
  }
  return [left,right]
}
