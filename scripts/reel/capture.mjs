// Run from the game root with Node 22, Playwright Chromium and ffmpeg installed.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import shots from './takes.mjs'
import {mix} from './soundtrack.mjs'

const work = mkdtempSync(join(tmpdir(), 'elowisp-'))
const output = 'reel/Elowisp-Reel.mp4'
const fps = 30
const errors = []
const cuts = []
const filenames = i => join(work, String(i).padStart(3, '0') + '.png')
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
        get scene() { return meadow.scene },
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
    if (window.take.run !== run) throw Error('Left scene at ' + tick)
    const {x, y, z} = run.player
    const boss = run.summit?.boss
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

async function shoot(page, base, shot, offset) {
  console.log('Filming', shot.name, shot.count, 'frames')
  await page.goto(base + '?level=' + shot.level + '&stone=' + shot.stone)
  await page.waitForFunction(() => window.take && window.advance && true)
  await page.evaluate(installControls, shot.keys)
  let state
  for (const [i, tick] of shot.ticks.entries()) {
    state = await page.evaluate(t => window.seek(t), tick)
    const lens = shot.camera(i / (shot.count - 1), state.player, state.boss)
    writeImage(offset + i, await page.evaluate(render, lens))
    if (errors.length) throw Error(errors.join('\n'))
  }
  const events = state.events.filter(e => e.tick >= shot.ticks[0]).map(event => ({
    name: event.name,
    frame: offset + shot.ticks.findIndex(t => t >= event.tick),
  }))
  console.log(shot.name, state.events.map(e => e.tick + ':' + e.name).join(' '))
  if (shot.cue) assert(state.events.some(e => e.name === shot.cue), shot.name + ' missed ' + shot.cue)
  cuts.push({start:offset, name:shot.name, level:shot.level, events})
}

// Only the title is drawn at export resolution. Lift the wordmark slightly
// after the crest, then fully dissolve it two frames before the cut.
async function titles(browser) {
  const menu = readFileSync('src/ui/menu.ts', 'utf8')
  const crest = menu.slice(menu.indexOf('<svg'), menu.indexOf('</svg>') + 6)
  const card = await browser.newPage({viewport:{width:1080,height:1920}})
  await card.setContent(`<!doctype html><style>
    * {margin:0; padding:0}
    body {font-family:Georgia,"Liberation Serif",serif; overflow:hidden}
    img {display:block; width:1080px; height:1920px; image-rendering:pixelated}
    aside {position:absolute; inset:0; background:radial-gradient(ellipse 71% 19% at 50% 27%,#070e21e6,#071025a8 44%,transparent)}
    header {position:absolute; left:0; right:0; top:349px; text-align:center}
    svg {display:block; width:516px; margin:auto; fill:#9ed8bb; filter:drop-shadow(0 4px #0b1526) drop-shadow(0 0 14px #050d17e1)}
    h1 {font-size:206px; letter-spacing:-.035em; line-height:1.075; padding-right:.05em; font-weight:normal;
        color:#fffae7; text-shadow:0 3px #dfba7e,0 8px #0c1726,0 9px 15px #090d1e,0 0 33px #070f21}
  </style><img><aside></aside><header>${crest}<h1>Elowisp</h1></header>`)
  for (let frame = 0; frame < shots.at(-1).count; frame++) {
    const path = filenames(cuts.at(-1).start + frame)
    await card.evaluate(async ({image, frame}) => {
      const picture = document.querySelector('img')
      picture.src = 'data:image/png;base64,' + image
      await picture.decode()
      const ease = (a,b) => {
        const t = Math.max(0, Math.min(1, (frame-a)/(b-a)))
        return t*t*(3-2*t)
      }
      const fade = ease(66,56)
      document.querySelector('aside').style.opacity = String(ease(0,10)*fade)
      for (const [selector, delay, shift] of [['svg',0,22],['h1',2,36]]) {
        const el = document.querySelector(selector)
        el.style.opacity = String(ease(delay,10+delay)*fade)
        const dy = shift*(1-ease(-3,16)) - 10*ease(16,65)
        el.style.transform = 'translateY(' + Math.round(dy) + 'px)'
      }
    }, {frame, image:readFileSync(path).toString('base64')})
    await card.screenshot({path:join(work, 'logo-' + String(frame).padStart(3,'0') + '.png')})
    rmSync(path)
  }
  await card.close()
}

function encode() {
  const raw = join(work, 'sound.pcm')
  assert.equal(readFileSync(raw).length, 48000 * 20 * 4)
  const input = join(work, '%03d.png')
  // Two inputs keep a constant size per image stream through the title.
  const titles = join(work, 'logo-%03d.png')
  mkdirSync('reel', {recursive:true})
  const ffmpeg = (...args) => execFileSync('ffmpeg', ['-hide_banner','-loglevel','error','-y',...args], {stdio:'inherit'})
  const graph = [
    '[0:v]scale=1080:1920:flags=neighbor,setsar=1,format=rgb24[game]',
    '[1:v]setsar=1,format=rgb24[title]',
    '[game][title]concat=n=2:v=1:a=0,scale=iw:ih:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd,format=yuv420p[video]',
    '[2:a]loudnorm=I=-15:TP=-1.8:LRA=7,aresample=48000[audio]',
  ].join(';')
  ffmpeg('-framerate','30','-i',input, '-framerate','30','-i',titles,
    '-f','s16le','-ar','48000','-ac','2','-i',raw,
    '-filter_complex',graph,'-map','[video]','-map','[audio]',
    '-c:v','libx264','-preset','fast','-crf','16','-maxrate','16M','-bufsize','32M',
    '-pix_fmt','yuv420p','-r','30','-profile:v','high','-level','4.1','-g','60',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-force_key_frames',cuts.map(cut => cut.start/fps).join(','),
    '-c:a','aac','-b:a','224k','-ar','48000','-ac','2','-movflags','+faststart',
    '-metadata','title=Elowisp','-t','20',output)
  const report = JSON.parse(execFileSync('ffprobe', ['-v','error','-show_streams','-show_format','-of','json',output]))
  const [video, audio] = report.streams
  assert.equal(video.codec_name, 'h264')
  assert.equal(video.width, 1080)
  assert.equal(video.height, 1920)
  assert.equal(Number(video.nb_frames), 600)
  assert.equal(Number(video.duration), 20)
  assert.equal(audio.codec_name, 'aac')
  assert(Math.abs(Number(audio.duration) - 20) < .04)
  console.log('Elowisp MP4 verified', video.nb_frames, 'frames', report.format.duration, 's', report.format.size, 'bytes')
  ffmpeg('-xerror','-i',output,'-f','null','-')
  // A single small contact sheet for reviewing framing without extracting the video.
  const sheet = join(work, 'sheet.jpg')
  ffmpeg('-i', output, '-vf', "select='eq(mod(n,25),6)',scale=144:256,tile=6x4:padding=2",
    '-frames:v', '1', '-q:v','3',sheet)
  const data = readFileSync(sheet).toString('base64')
  for (const row of data.match(/.{1,3000}/g)) console.log('ReelPreview:', row)
}

const server = await createServer({server:{host:'127.0.0.1', port:5187, strictPort:true, hmr:false}})
let browser
try {
  await server.listen()
  browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page = await browser.newPage({viewport:{width:360,height:640}, deviceScaleFactor:1})
  await setup(page)
  let offset = 0
  for (const shot of shots) {
    await shoot(page, server.resolvedUrls.local[0], shot, offset)
    offset += shot.count
  }
  assert.equal(offset,600)
  const sound = await page.evaluate(mix, cuts)
  writeFileSync(join(work, 'sound.pcm'), Buffer.from(sound,'base64'))
  await page.close()
  await titles(browser)
  await browser.close()
  encode()
} finally {
  await browser?.close()
  await server.close()
  rmSync(work, {recursive:true, force:true})
}
