// Read-only verification. The local production build must match the release.
import { readdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const origin = new URL(process.argv[2] || 'https://elowisp.arasher1200.workers.dev/')
const files = await readdir('dist', {recursive:true, withFileTypes:true})
let total=0
for (const entry of files) {
  if (!entry.isFile()) continue
  const path=entry.parentPath+'/'+entry.name
  const bytes=await readFile(path)
  const route=path==='dist/index.html'?'/':path.slice(4)
  const response=await fetch(new URL(route,origin), {signal:AbortSignal.timeout(20000)})
  assert.equal(response.status,200,route)
  assert.ok(bytes.equals(Buffer.from(await response.arrayBuffer())), 'Content mismatch for '+route)
  assert.ok(bytes.length<25*1024*1024,route)
  if(route==='/manifest.webmanifest'){
    const manifest=JSON.parse(bytes)
    assert.equal(manifest.name,'Elowisp')
    assert.equal(manifest.start_url,'/')
    assert.equal(manifest.orientation,'portrait')
    assert.ok(manifest.icons.every(icon=>files.some(f=>'/'+f.name===icon.src)))
  }
  if(route==='/'){
    const policy=response.headers.get('cache-control')||''
    assert.doesNotMatch(policy,/immutable/i)
    console.log('Index cache policy',policy||'no explicit policy')
  }
  total+=bytes.length
}
assert.ok(total<5*1024*1024)
const save=await fetch(new URL('/api/save',origin))
assert.equal(save.status,401)
assert.equal(save.headers.get('cache-control'),'no-store')
console.log('All assets match the build ('+total+' bytes). Unauthenticated save access rejected.')
