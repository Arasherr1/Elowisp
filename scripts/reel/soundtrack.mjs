// Run in the game's own browser module graph. The level soundtrack and effects
// use the same Soundscape, palette changes and cue envelopes as a playthrough.
export async function mix(cuts) {
  const {Soundscape, mixer} = await import('/src/game/audio.ts')
  const rate = 48000
  const ctx = new OfflineAudioContext(2, rate * 20, rate)
  const buses = mixer(ctx)
  buses.music.gain.value = 1.08
  buses.sfx.gain.value = .68
  buses.master.gain.setValueAtTime(0, 0)
  buses.master.gain.linearRampToValueAtTime(1, .035)
  buses.master.gain.setValueAtTime(1, 19.48)
  buses.master.gain.linearRampToValueAtTime(0, 20)

  // The regular soundtrack scheduler reads this clock at every physics tick.
  const clock = {state: 'running', currentTime: 0}
  const sound = new Soundscape()
  Object.defineProperty(sound, 'enabled', {value:true})
  sound.context = clock
  sound.buses = buses
  const chimes = new Map([['moth','gate'], ['home','checkpoint']])

  // A short, low-level stereo reflection around the game's original bell cues.
  for (const [position, delay] of [[-.48,.123],[.48,.196]]) {
    const echo = ctx.createDelay()
    echo.delayTime.value = delay
    const depth = ctx.createGain()
    depth.gain.value = .094
    const pan = ctx.createStereoPanner()
    pan.pan.value = position
    buses.sfx.connect(echo).connect(depth).connect(pan).connect(buses.master)
  }
  for (let tick = 0; tick < 20 * 60; tick++) {
    const frame = tick / 2
    const scene = cuts.findLast(cut => cut.start <= frame)
    clock.currentTime = tick / 60
    sound.update('sun', scene.level)
    if (scene.start === frame && chimes.has(scene.name)) sound.play(chimes.get(scene.name))
    for (const event of scene.events) {
      if (frame !== event.frame) continue
      if (scene.name === 'forest' && event.name === 'place') continue
      sound.play(event.name)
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
