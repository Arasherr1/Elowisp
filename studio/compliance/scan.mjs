import {createHash} from 'node:crypto'
import {lstatSync, readFileSync, readdirSync, existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {budgets} from './budget.mjs'

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

// Any change requires review. This also covers new or renamed paid service bindings,
// library changes, config comments, lifecycle hooks and changes to the deployment path.
const approved = {
  'wrangler.jsonc':'2e14601bf726d724dfa38ecea47e9ffda2373baedab43b61798f2cd133a56f13',
  'vite.config.ts':'0d0b56edb9d82b11335035fde80c14447df5b771df0ddd63e3247156a59d1d09',
  'package.json':'5cb3a82624df1a16aca323ac06f96ac4fb64c728229f1ec406a4d8b4ea94f8c3',
  'package-lock.json':'3f099cf90ae6b40646f9b651132bdc53f6bdca36036fd3a8775065f026e02155',
  'migrations/0001_initial.sql':'98aa08db5e2e77b3ced9d9ac5f1334fc8a727f4e16c1c31b8e77cd7aa5778300'
}

export function configuration(failures) {
  const proofs = {}
  for (const [path,hash] of Object.entries(approved)) {
    if (!existsSync(path) || !lstatSync(path).isFile() || (proofs[path]=sha256(readFileSync(path))) !== hash)
      failures.push('Owner review required for ' + path + ' drift')
  }
  if (readdirSync('.').some(p => /^(?:wrangler\.(?:toml|json)|cloudflare\.config\..+|vite\.config\.(?!ts$).+)$/.test(p))
    || !lstatSync('migrations').isDirectory() || readdirSync('migrations').length !== 1)
    failures.push('Unexpected Cloudflare, Vite or schema file')
  return proofs
}

// Reject unknown transports and literal endpoints. The two W3C namespaces are
// identifiers used by Three.js and the site's icon. Neither is a request.
export function checkNetwork(path, content) {
  const source = /^(src|worker)\//.test(path)
  const three = /^dist\/assets\/three-[\w-]+\.js$/.test(path)
  let code = content.replace(/\\\//g,'/').replace(/\\x2f|\\u002f/ig,'/')
  if (three) {
    code = code.replace(/\.createElementNS\(\s*["']http:\/\/www\.w3\.org\/1999\/xhtml["']/g,'')
  }
  if (path.endsWith('.svg')) code = code.replace('xmlns="http://www.w3.org/2000/svg"', '')
  if (/(?:https?|wss?|ftp|file):\/\/|localhost\b|\b(?:\d{1,3}\.){3}\d{1,3}\b|\[::1\]|\b(?:WebSocket|WebTransport|EventSource|RTCPeerConnection|XMLHttpRequest|sendBeacon|importScripts)\b/i.test(code)
      || /(?:['"`]|url\()\/\/(?:\[[^\]]+\]|[\w-]+(?:\.[\w-]+)+)(?=[:/?#'"`)]|$)/i.test(code)
      || /\/(?:studio|agents?|inference|orchestrator)\b|elowisp[-_]studio|api\.openai\.com/i.test(code)
      || /\/api\/(?!['"`]|(?:players|save|recover)['"`])/.test(code)
      || /\bfetch\(\s*["'`](?!\/api\/)/.test(code))
    return false
  if (source) {
    if (path === 'worker/index.ts') code = code.replace('async fetch(request: Request, env: Cloudflare.Env)', '')
    if (path === 'src/net/saves.ts') {
      if (/\bapi\(\s*['"`](?!(?:players|recover|save)['"`])/.test(code)) return false
      code = code.replace("fetch('/api/'+path,", '')
    }
    if (/\bfetch\b|\bnew\s+(?:Shared)?Worker\b|\bimport\s*\(/.test(code)) return false
    for (const match of code.matchAll(/\b(?:from|import)\s*['"]([^'"]+)['"]/g)) {
      if (!/^(?:three$|\.{1,2}\/)/.test(match[1])) return false
    }
  }
  return true
}

function* files(dir) {
  if (!lstatSync(dir).isDirectory()) throw new Error('Invalid input directory')
  for (const entry of readdirSync(dir,{withFileTypes:true}).sort((a,b) => a.name.localeCompare(b.name))) {
    const path = dir + '/' + entry.name
    if (entry.isDirectory()) yield* files(path)
    else if (entry.isFile()) yield path
    else throw new Error('Links and special files are forbidden')
  }
}

export function runtimeSources(failures) {
  let checked = 0
  for (const dir of ['src','worker']) {
    for (const path of files(dir)) {
      if (!/\.(?:ts|js|mjs|css)$/.test(path) || path.endsWith('.d.ts')) continue
      checked++
      if (!checkNetwork(path,readFileSync(path,'utf8'))) failures.push('Runtime source network or import policy failed in ' + dir)
    }
  }
  return checked
}

const permitted = /^(?:index\.html|icon\.svg|(?:icon-192|icon-512|apple-touch-icon)\.png|manifest\.webmanifest|assets\/(?:index-[\w-]+\.(?:css|js)|three-[\w-]+\.js))$/
export function inspectDist(failures, warnings) {
  const manifest = [], seen = new Set()
  let distBytes = 0, assetFiles = 0, individualAssetBytes = 0, gzipBytes = 0
  for (const path of files('dist')) {
    if (++assetFiles > budgets.assetFiles) throw new Error('Too many files')
    const name = path.slice('dist/'.length)
    const size = lstatSync(path).size
    distBytes += size
    individualAssetBytes = Math.max(individualAssetBytes,size)
    if (!permitted.test(name) || !size) {
      failures.push('Unexpected or empty production artifact')
      continue
    }
    if (distBytes > budgets.distBytes) continue
    const bytes = readFileSync(path)
    if (!path.endsWith('.png') && !checkNetwork(path,bytes.toString('utf8')))
      failures.push('Production endpoint or transport violation in ' + name)
    const digest = sha256(bytes)
    if (seen.has(digest)) warnings.push('Duplicate production content')
    seen.add(digest)
    const gzip = gzipSync(bytes).length
    gzipBytes += gzip
    manifest.push({name,bytes:size,gzip,sha256:digest})
  }
  const names = new Set(manifest.map(m => m.name))
  if (!names.has('index.html') || !manifest.some(m=>/^assets\/index-.*\.js$/.test(m.name))) {
    failures.push('Missing application entry or incomplete distribution')
  } else {
    const html = readFileSync('dist/index.html','utf8')
    for (const ref of html.matchAll(/(?:src|href)=["']([^"']+)['"]/g)) {
      if (!names.has(ref[1].replace(/^\//,''))) failures.push('Missing or non-local HTML reference')
    }
    if (!/<script\b[^>]*\bsrc=["']\/?assets\/index-[\w-]+\.js['"]/.test(html))
      failures.push('Missing local game module')
  }
  return {values:{assetFiles,individualAssetBytes,distBytes}, gzipBytes, manifest}
}
