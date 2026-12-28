// Validation shared by the browser job and its network-free unit tests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstatSync, readFileSync, readdirSync} from 'node:fs'
import {extname, join} from 'node:path'

const mime = {
  '.html':'text/html', '.css':'text/css', '.js':'text/javascript',
  '.png':'image/png', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json'
}
export const origin = 'http://127.0.0.1:4173'
export const seed = 120017
export const poses = [
  ['high','portrait',2], ['high','landscape',2],
  ['high','portrait',0], ['high','portrait',1], ['low','landscape',2],
  ['medium','portrait',2], ['ultra','portrait',2], ['auto','portrait',2],
  ['high','portrait',2,true]
].map(([quality,orientation,stone,reduced=false])=>({
  id:[quality,orientation,stone].join('-')+(reduced?'-reduced':''),
  quality, orientation, stone, reduced,
  viewport:orientation==='portrait'?{width:360,height:640}:{width:640,height:360},
  dpr:quality==='ultra'?3:2
}))

// Never turn a URL into a filesystem lookup. Only admit the static Vite output
// into an immutable snapshot. The browser has no server or API to contact.
export function snapshot(root){
  const files = new Map(), hashes = createHash('sha256')
  let bytes = 0
  function visit(dir, prefix){
    assert.ok(lstatSync(dir).isDirectory(), 'Expected a directory without symlinks')
    for(const name of readdirSync(dir).sort()){
      assert.match(name, /^[A-Za-z0-9][A-Za-z0-9_.-]*$/)
      const location = join(dir,name), path = prefix+'/'+name
      if(path==='/assets'){
        visit(location,path)
        continue
      }
      const stat = lstatSync(location), contentType = mime[extname(name)]
      assert.ok(stat.isFile() && contentType, 'Unexpected dist file or link')
      bytes += stat.size
      assert.ok(bytes<5_000_000, 'Dist exceeds Elowisp budget')
      const body = readFileSync(location)
      hashes.update(path).update('\0'+body.length+'\0').update(body)
      files.set(path,{contentType,body})
    }
  }
  visit(root,'')
  assert.ok(files.has('/index.html'), 'Missing built index')
  return {files, bytes, sha256:hashes.digest('hex')}
}

export function fixture(stone){
  assert.ok([0,1,2].includes(stone))
  const depths = [stone,0,0,0].map(stone=>({stone,flower:false}))
  return {revision:9,data:{v:1,unlockedLevel:12,checkpoint:null,
    flowers:[],planted:[],awakened:[],plantedAt:0,depths}}
}

export function reply(build, save, request){
  const url = new URL(request.url())
  if(url.origin!==origin || request.method()!=='GET' || url.search) return
  if(url.pathname==='/api/save'){
    if(request.headers()['x-elowisp-depths']==='1') return {json:save}
    return
  }
  return build.files.get(url.pathname==='/'?'/index.html':url.pathname)
}

export function intervals(times){
  // Match scripts/performance.mjs and exclude the first three submissions.
  const sorted = times.slice(3).map((t,i)=>t-times[i+2]).sort((a,b)=>a-b)
  assert.ok(sorted.length>=13 && sorted.every(d=>Number.isFinite(d) && d>0))
  const at = p=>sorted[Math.ceil(p*sorted.length)-1]
  return {n:sorted.length,median:at(.5),p95:at(.95),
    mean:sorted.reduce((a,b)=>a+b)/sorted.length, samples:sorted}
}

export function validate(state, pose){
  assert.equal(state.viewport.join(','),[pose.viewport.width,pose.viewport.height].join(','))
  assert.ok(state.canvasFits && state.glValid, 'Invalid canvas or WebGL context')
  assert.equal(state.stone,pose.stone)
  assert.equal(state.quality,pose.quality)
  assert.equal(state.stay,'Stay')
  assert.equal(state.cue,'Spring · '+(pose.stone+1)+' / 4','Live chamber differs from saved stone')
  assert.equal(state.controls.length,4)
  for(const [i,b] of state.controls.entries()){
    assert.ok(b.width>=56 && b.height>=56 && b.left>=0 && b.top>=0 &&
      b.right<=state.viewport[0] && b.bottom<=state.viewport[1], 'HUD clipping')
    for(const a of state.controls.slice(0,i)){
      assert.ok(a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top,
        'HUD controls overlap')
    }
  }
  const match = /^(\d+) calls \/ (\d+) triangles$/.exec(state.stats)
  assert.ok(match,'Missing draw statistics')
  const calls = Number(match[1]), triangles = Number(match[2])
  assert.ok(calls>0 && calls<=100 && triangles>0 && triangles<=150_000,'Draw budget')
  return {...state,calls,triangles}
}
