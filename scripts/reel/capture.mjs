// Run from the game root with Node 22, Playwright Chromium and ffmpeg installed.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {readFileSync, writeFileSync, linkSync, mkdirSync, mkdtempSync, rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import shots, {intro,bar} from './takes.mjs'
import {mix} from './soundtrack.mjs'
import {score} from './score.mjs'

const work = mkdtempSync(join(tmpdir(), 'elowisp-'))
const proof = process.argv.includes('--proof')
const fps = 30
const errors = []
const cuts = []
const filenames = i => join(work, String(i).padStart(4, '0') + '.png')
const writeImage = (index, data) => {
  const png = Buffer.from(data.split(',')[1], 'base64')
  assert(png.length > 10000, 'Empty frame ' + index)
  writeFileSync(filenames(index), png)
}

// Browser-only hooks. The game continues to handle keys, physics, puzzles,
// companion behaviour and particle updates. The capture owns the clock and lens.
async function setup(page) {
  page.setDefaultTimeout(120000)
  page.on('pageerror', error => {
    console.error(error.message)
    errors.push(error.message)
  })
  await page.addInitScript(() => {
    localStorage.setItem('elowisp.settings.v1', JSON.stringify({muted:true, quality:'high'}))
  })
  await page.route('**/src/game/loop.ts*', route => route.fulfill({
    contentType: 'text/javascript',
    body: 'export function loop(step) { window.advance = () => step(1/60) }',
  }))
  await page.route('**/src/main.ts*', async route => {
    const response = await route.fetch()
    const source = await response.text()
    await route.fulfill({response, body: source + `
      window.take = {
        canvas, camera, renderer, audio,
        get scene() { return meadow?.scene ?? stage.scene },
        get home() { return stage },
        saves, player,
        get run() { return run },
      }
    `})
  })
  await page.route('**/src/game/audio.ts*', async route => {
    const response = await route.fetch()
    await route.fulfill({response, body: await response.text() + '\nexport {mixer}\n'})
  })
}

function installControls(controls) {
  const {audio, run} = window.take
  const actions = new Map()
  const events = []
  let tick = 0
  audio.unlock = () => {}
  audio.play = name => events.push({name, tick})
  function queue(time, type, code) {
    if (!actions.has(time)) actions.set(time, [])
    actions.get(time).push({type, code})
  }
  for (const [at, duration, letters] of controls) {
    const codes = letters === 'jump' ? ['Space'] : [...letters].map(key => 'Key' + key.toUpperCase())
    for (const code of codes) {
      queue(at, 'keydown', code)
      queue(at + duration, 'keyup', code)
    }
  }
  window.seek = target => {
    while (tick < target) {
      tick++
      for (const {type, code} of actions.get(tick) || []) {
        document.body.dispatchEvent(new KeyboardEvent(type, {code, bubbles:true, cancelable:true}))
      }
      window.advance()
    }
    if (run && window.take.run !== run) throw Error('Left scene at ' + tick)
    const {x, y, z} = run?.player ?? window.take.player
    const boss = run?.summit?.boss
    return {player:{x,y,z}, boss:boss && {x:boss.x,y:boss.y}, events}
  }
}

function render([x, y, z, depth, rise, pitch, yaw]) {
  const {camera, canvas, renderer, scene} = window.take
  const radians = Math.PI / 180
  camera.rotation.set(-pitch * radians, yaw * radians, 0, 'YXZ')
  camera.position.set(0, rise, depth).applyQuaternion(camera.quaternion)
  camera.position.x += x
  camera.position.y += y
  camera.position.z += z
  camera.updateMatrixWorld()
  renderer.render(scene, camera)
  return canvas.toDataURL('image/png')
}

// Photograph the real title interface once at output resolution. Its transparent
// layers can then dissolve over the still-moving pixel canvas without a DOM timer.
async function menuArt(page) {
  const style = await page.addStyleTag({content:`
    :root {background:transparent!important}
    canvas {visibility:hidden}
    .menu.title {animation:none!important}
    .menu.title header {top:12%}
    .menu.title nav {bottom:6%}
    .menu.title.pressed .primary {transform:translateY(2px);filter:brightness(.87)}
    .menu.title.end nav, .menu.title.end .gear {display:none}
    .menu.title.end {background:radial-gradient(ellipse 72% 26% at 50% 21%,#081822c4,transparent)}
    .menu.title.end header {top:14%;text-shadow:0 2px #081822,0 0 10px #071021}
  `})
  for (const state of ['menu','pressed','end']) {
    await page.evaluate(state => {
      const panel = document.querySelector('.menu.title')
      panel.hidden = false
      panel.className = 'menu title ' + state
    },state)
    await page.screenshot({path:join(work,state+'.png'), omitBackground:true})
  }
  await style.evaluate(el => el.remove())
}

// The game resets the orbit every tick. Interpolate from that orbit towards
// the first portal and keep the foreground leaves clear of the character.
function renderGarden(frame) {
  const {camera, canvas, renderer, home} = window.take
  const k = Math.max(0,Math.min(1,(frame-62)/82))
  const push = k*k*(3-2*k)
  const gate = home.portals[0]
  const end = camera.rotation.clone().set(-.137,-.14,0,'YXZ')
  const target = gate.position.clone()
  target.y = 1.36
  const eye = target.clone().set(0,0,7.25).applyEuler(end).add(target)
  camera.position.lerp(eye,push)
  camera.rotation.set(camera.rotation.x+push*(end.x-camera.rotation.x),
                      camera.rotation.y+push*(end.y-camera.rotation.y),0,'YXZ')
  camera.updateMatrixWorld()
  const focus = home.actors.position.clone()
  focus.y += .5
  focus.project(camera)
  home.trees.center.value.set((focus.x+1)*canvas.width/2,(focus.y+1)*canvas.height/2)
  gate.depart(.35*Math.max(0,(frame-126)/18))
  renderer.render(home.scene,camera)
  return canvas.toDataURL('image/png')
}

async function opening(page,base) {
  await page.goto(base)
  await page.waitForFunction(() => !!window.take?.home)
  await page.evaluate(() => {
    // This ephemeral player must never create a server save.
    window.take.saves.sync = async () => {}
    window.take.saves.save = async () => {}
    window.advance()
  })
  await menuArt(page)
  const jump = 108
  await page.evaluate(installControls,[[jump,0,'jump'],[jump,16,'d'],[jump,24,'w']])
  for (let frame=0; frame<intro; frame++) {
    if (frame===72) await page.evaluate(() => document.querySelector('[data-action=start]').click())
    await page.evaluate(t => window.seek(t),frame+1)
    if (!proof || [0,60,81,107,125,143].includes(frame)) {
      writeImage(frame,await page.evaluate(renderGarden,frame))
    }
  }
  const {events} = await page.evaluate(t => window.seek(t),intro+1)
  assert.equal(await page.evaluate(() => window.take.run?.level.id),'meadow-1')
  assert(events.some(e => e.name==='gate'))
  console.log('Portal into River',events)
  cuts.push({start:0,name:'garden',level:0,events:events.map(e => ({name:e.name,frame:e.tick-1}))})
}

async function shoot(page,base,shot,offset) {
  console.log('Filming',shot.name)
  await page.goto(base+'?level='+shot.level+'&stone='+shot.stone)
  await page.waitForFunction(() => !!(window.take && window.advance))
  await page.evaluate(installControls, shot.keys)
  let state
  for (const [i,tick] of shot.ticks.entries()) {
    if (proof && ![0,19,38,57,76,95].includes(i)) continue
    state = await page.evaluate(t => window.seek(t),tick)
    const lens = shot.camera(i/(bar-1),state.player,state.boss)
    writeImage(offset+i,await page.evaluate(render,lens))
    if (errors.length) throw Error(errors.join('\n'))
  }
  const events = state.events.filter(e => e.tick>=shot.ticks[0]).map(event => ({
    name:event.name,
    frame:offset + shot.ticks.findIndex(t => t>=event.tick),
  }))
  console.log(shot.name,state.events.map(e => e.tick+':'+e.name).join(' '),state.player)
  if (!proof) assert(state.events.some(e => e.name===shot.cue),shot.name+' missed '+shot.cue)
  cuts.push({start:offset,name:shot.name,level:shot.level,events})
}

const ffmpeg = (...args) => execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'})

function contactSheet() {
  const sheet = join(work,'sheet.jpg')
  ffmpeg('-pattern_type','glob','-i',join(work,'[0-9]*.png'),
    '-vf','scale=132:234,tile=6x12:padding=2','-frames:v','1','-q:v','3',sheet)
  const data = readFileSync(sheet).toString('base64')
  for (const row of data.match(/.{1,3000}/g)) console.log('ReelPreview:',row)
}

// Re-use the very same frames and cue timestamps for both edits. Trim only
// the beginning of the menu hold on the short cut, never speed up the film.
async function edit(page, seconds) {
  const brief = seconds===20
  const trim = brief ? 24 : 0
  const dir = join(work,String(seconds))
  mkdirSync(dir)
  const timeline = []
  let frame = 0
  for (const cut of cuts) {
    if (brief && ![0,1,3,4,7,11].includes(cut.level)) continue
    const first = cut.start || trim
    const last = cut.start ? cut.start+bar : intro
    const events = cut.events.map(e => ({name:e.name,frame:e.frame-first+frame}))
    timeline.push({...cut,start:frame,events})
    for (let i=first; i<last; i++) {
      linkSync(filenames(i),join(dir,String(frame++).padStart(4,'0')+'.png'))
    }
  }
  assert.equal(frame,seconds*fps)
  const pcm = Buffer.from(await page.evaluate(mix,{cuts:timeline,seconds}),'base64')
  assert.equal(pcm.length,48000*seconds*4)
  writeFileSync(join(dir,'sound.pcm'),pcm)
  return {dir,seconds,timeline,trim}
}

function encode({dir,seconds,timeline,trim}) {
  console.log('Encoding',seconds,'seconds')
  mkdirSync('reel',{recursive:true})
  const output = 'reel/Elowisp-'+seconds+'s.mp4'
  const press = 66-trim
  const gate = intro-trim
  const logo = seconds*fps-54
  const graph = [
    '[0:v]scale=1080:1920:flags=neighbor,setsar=1,format=rgb24[game]',
    '[1:v]format=rgba[menu]',
    '[2:v]format=rgba,fade=t=out:s='+(press+5)+':n=8:alpha=1[pressed]',
    '[3:v]format=rgba,fade=t=in:s=0:n=14:alpha=1,setpts=PTS+'+logo+'/30/TB[logo]',
    '[game][menu]overlay=format=rgb:enable=lt(n\\,'+press+')[ready]',
    '[ready][pressed]overlay=format=rgb:enable=between(n\\,'+press+'\\,'+(press+14)+')[start]',
    'color=c=0xe6fff5:s=1080x1920:r=30:d=0.6,format=rgba,fade=t=in:s=0:n=6:alpha=1,'+
      'fade=t=out:s=6:n=11:alpha=1,setpts=PTS+'+(gate-6)+'/30/TB[flash]',
    '[start][flash]overlay=format=rgb:eof_action=pass[play]',
    '[play][logo]overlay=format=rgb,scale=iw:ih:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd,format=yuv420p[video]',
    '[4:a]loudnorm=I=-15:TP=-1.8:LRA=7,aresample=48000[audio]',
  ].join(';')
  const layer = (name,duration) => ['-loop','1','-framerate','30','-t',String(duration),'-i',join(work,name+'.png')]
  ffmpeg('-framerate','30','-i',join(dir,'%04d.png'),
    ...layer('menu',3),...layer('pressed',3),...layer('end',1.8),
    '-f','s16le','-ar','48000','-ac','2','-i',join(dir,'sound.pcm'),
    '-filter_complex',graph,'-map','[video]','-map','[audio]',
    '-c:v','libx264','-preset','fast','-crf','16','-maxrate','13M','-bufsize','24M',
    '-pix_fmt','yuv420p','-r','30','-profile:v','high','-level','4.1','-g','60',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-force_key_frames',timeline.map(cut => cut.start/fps).join(','),
    '-c:a','aac','-b:a','224k','-ar','48000','-ac','2','-movflags','+faststart',
    '-metadata','title=Elowisp — Through the Arch','-t',String(seconds),output)
  const report = JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',output]))
  const [video,audio] = report.streams
  assert.equal(video.codec_name,'h264')
  assert.equal(video.width,1080)
  assert.equal(video.height,1920)
  assert.equal(Number(video.nb_frames),seconds*fps)
  assert.equal(Number(video.duration),seconds)
  assert.equal(audio.codec_name,'aac')
  assert(Math.abs(Number(audio.duration)-seconds)<.04)
  console.log('Elowisp MP4 verified',video.nb_frames,'frames',report.format.duration,'s',report.format.size,'bytes')
  ffmpeg('-xerror','-i',output,'-f','null','-')
}

const server = await createServer({server:{host:'127.0.0.1', port:5187, strictPort:true, hmr:false}})
let browser
try {
  await server.listen()
  browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page = await browser.newPage({viewport:{width:360,height:640}, deviceScaleFactor:3})
  await setup(page)
  const base = server.resolvedUrls.local[0]
  await opening(page,base)
  for (const [i,shot] of shots.entries()) await shoot(page,base,shot,intro+bar*i)
  if (proof) contactSheet()
  else {
    await page.addScriptTag({content:'window.reelScore = '+score.toString()})
    const short = await edit(page,20)
    const full = await edit(page,40)
    await browser.close()
    encode(short)
    encode(full)
  }
} finally {
  await browser?.close()
  await server.close()
  rmSync(work, {recursive:true, force:true})
}
