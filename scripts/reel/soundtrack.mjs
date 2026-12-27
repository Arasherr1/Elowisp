// Mix the continuous reel score with just the game cues that occur on screen.
// This function is serialized into the game's Playwright browser context.
export async function mix({cuts,seconds}) {
  const {Soundscape, mixer} = await import('/src/game/audio.ts')
  const rate = 48000
  const ctx = new OfflineAudioContext(2,rate*seconds,rate)
  const buses = mixer(ctx)
  buses.music.gain.value = 1
  buses.sfx.gain.value = .235
  buses.master.gain.setValueAtTime(0,0)
  buses.master.gain.linearRampToValueAtTime(1,.025)
  buses.master.gain.setValueAtTime(1,seconds-1.1)
  buses.master.gain.linearRampToValueAtTime(0,seconds-.015)

  const music = ctx.createBufferSource()
  const tracks = window.reelScore(rate,seconds)
  music.buffer = ctx.createBuffer(2,rate*seconds,rate)
  tracks.forEach((track,c) => music.buffer.copyToChannel(track,c))
  music.connect(buses.music)
  music.start()

  // A diffuse, dark reverb behind the melody, leaving the attack clear.
  const room = ctx.createConvolver()
  const ir = ctx.createBuffer(2,rate*3,rate)
  let state = 47
  for (let c=0; c<2; c++) {
    const impulse = ir.getChannelData(c)
    let band = 0
    for (let i=Math.round(rate*.035); i<impulse.length; i++) {
      state = state*16807%2147483647
      band += .36*(state/1073741824-1-band)
      impulse[i] = band*Math.exp(-i/rate*2.48)
    }
  }
  room.buffer = ir
  const wet = ctx.createGain()
  wet.gain.value = .38
  music.connect(room).connect(wet).connect(buses.master)
  buses.sfx.connect(room)
  const sound = new Soundscape()
  Object.defineProperty(sound,'enabled',{value:true})
  sound.buses = buses
  for (const cut of cuts) {
    const start = cut.start/30
    buses.brook.setTargetAtTime([1,8].includes(cut.level)?.042:.009,start,.24)
    buses.wind.setTargetAtTime([2,9].includes(cut.level)?.076:.027,start,.32)
    for (const {frame,name} of cut.events) {
      if (['place','landing','checkpoint','close'].includes(name)) continue
      sound.context = {currentTime:frame/30}
      sound.play(name)
    }
  }

  const rendered = await ctx.startRendering()
  const pcm = new Int16Array(rendered.length * 2)
  for (let channel = 0; channel < 2; channel++) {
    const data = rendered.getChannelData(channel)
    for (let i = 0; i < data.length; i++) {
      pcm[2*i + channel] = Math.round(Math.max(-1, Math.min(1, data[i])) * 32767)
    }
  }
  const bytes = new Uint8Array(pcm.buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i+8192))
  }
  return btoa(binary)
}
