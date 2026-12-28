import test from 'node:test'
import assert from 'node:assert/strict'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,truncateSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {saveReport} from './check.mjs'
import {benchmark} from './benchmark.mjs'
import {assess,project,free,budgets} from './budget.mjs'
import {configuration,inspectDist,checkNetwork,runtimeSources} from './scan.mjs'

const root = process.cwd()

function fixture(callback) {
  const temp = mkdtempSync(resolve(tmpdir(),'elowisp-free-'))
  try {
    process.chdir(temp)
    mkdirSync('dist/assets',{recursive:true})
    writeFileSync('dist/index.html','<script type="module" src="/assets/index-test.js"></script>')
    writeFileSync('dist/assets/index-test.js','fetch("/api/"+a)')
    return callback(temp)
  } finally {
    process.chdir(root)
    rmSync(temp,{recursive:true,force:true})
  }
}

test('Baseline configuration, runtime imports and API call sites remain approved',()=>{
  const errors = []
  configuration(errors)
  assert.ok(runtimeSources(errors) > 0)
  assert.deepEqual(errors,[])
})

test('Paid bindings, schema additions and alternate configurations block the gate',()=>fixture(()=>{
  mkdirSync('migrations')
  for (const f of ['package.json','package-lock.json','wrangler.jsonc','vite.config.ts','migrations/0001_initial.sql'])
    copyFileSync(resolve(root,f),f)
  const config = JSON.parse(readFileSync('wrangler.jsonc','utf8'))
  for (const change of [{ai:{binding:'AI'}},{assets:{run_worker_first:true}},{name:'new'}]) {
    writeFileSync('wrangler.jsonc',JSON.stringify({...config,...change}))
    const errors = []
    configuration(errors)
    assert.ok(errors.some(e=>e.includes('wrangler.jsonc')))
  }
  copyFileSync(resolve(root,'wrangler.jsonc'),'wrangler.jsonc')
  writeFileSync('wrangler.toml','')
  writeFileSync('migrations/other.sql','')
  const errors = []
  configuration(errors)
  assert.ok(errors.length)
}))

test('Network policy blocks external origins, studio addresses and unapproved imports',()=>{
  for (const text of [
    'fetch("https://studio.example.com/")', 'new WebSocket(dynamicURL)', 'navigator.sendBeacon(x)',
    'fetch("/api/agents")', 'fetch("/fallback")', 'let addr="10.2.3.4:8000"',
    'let api="//example.org"', 'const u="https:\\/\\/example.org"', 'const srv="localhost"',
    'const u="ws://[::1]"', 'api.openai.com', 'url(//assets.example.com/file.png)'
  ]) assert.equal(checkNetwork('dist/assets/index-test.js',text),false)
  for (const text of ['import x from "three-extras"', 'import "../studio/worker"', 'fetch(variable)',
    'new Worker(myURL)', 'import(s)', 'import "node:fs"'])
    assert.equal(checkNetwork('src/probe.ts',text),false)
  assert.equal(checkNetwork('src/net/saves.ts',"api('generate')"),false)
  assert.equal(checkNetwork('src/probe.ts',"import {Mesh} from 'three'"),true)
  assert.equal(checkNetwork('dist/assets/three-test.js','document.createElementNS("http://www.w3.org/1999/xhtml",a)'),true)
  assert.equal(checkNetwork('dist/assets/three-test.js','fetch("http://www.w3.org/1999/xhtml")'),false)
})

test('Distribution inventory counts every file and rejects leaks and symlinks',()=>fixture(()=>{
  const errors = [], warnings = []
  const good = inspectDist(errors,warnings)
  assert.equal(good.values.assetFiles,2)
  assert.ok(good.values.distBytes > 0)
  assert.equal(good.manifest.length,2)
  assert.deepEqual(errors,[])
  writeFileSync('dist/.env','sk-test-private')
  writeFileSync('dist/source.map','{}')
  writeFileSync('dist/assets/index-test.js','fetch("https://example.invalid/?password=private")')
  const bad = inspectDist(errors,warnings)
  assert.equal(bad.values.assetFiles,4)
  assert.ok(errors.length >= 3)
  assert.doesNotMatch(JSON.stringify({errors,bad}),/private/)
  const createLink = () => symlinkSync('index.html','dist/link')
  if (process.permission && !process.permission.has('fs.write')) {
    assert.throws(createLink,{code:'ERR_ACCESS_DENIED'})
  } else {
    createLink()
    assert.throws(()=>inspectDist([],[]))
  }
}))

test('Strict download ceiling, individual static assets, Worker and file count',()=>fixture(()=>{
  const errors = [], warnings = []
  truncateSync('dist/assets/index-test.js',free.individualAssetBytes+1)
  const result = inspectDist(errors,warnings)
  for (const value of [result.values,{assetFiles:free.assetFiles+1,workerBytes:free.workerBytes+1}])
    assess(value,errors,warnings)
  for (const k of ['individualAssetBytes','distBytes','assetFiles','workerBytes'])
    assert.ok(errors.some(e=>e.startsWith(k)))
  assert.equal(budgets.distBytes,4999999)
  assert.equal(budgets.individualAssetBytes,24999999)
  assert.equal(free.workerBytes,64*2**20)
}))

test('Synthetic traffic, shared allowances, growth and build budgets are bounded',()=>{
  const errors = [], warnings = []
  const ordinary = project({},5000)
  assert.equal(ordinary.values.requestsPerDay,3985)
  assert.equal(ordinary.values.d1WritesPerDay,3705)
  assert.equal(ordinary.values.d1ReadsPerDay,35120)
  assert.equal(ordinary.growthBytesPerDay,107520)
  assess(ordinary.values,errors,warnings)
  assert.deepEqual(errors,[])
  assert.deepEqual(warnings,[])
  const stress = project({returningSessions:1100000,currentDatabaseBytes:499999999},1200001)
  assess(stress.values,errors,warnings)
  for (const k of ['requestsPerDay','d1ReadsPerDay','d1WritesPerDay','databaseBytes','buildTimeoutMs'])
    assert.ok(errors.some(e=>e.startsWith(k)))
  assert.throws(()=>project({newPlayers:-1},5000))
  assert.throws(()=>project({newPlayers:1e10,savesPerSession:1e10},5000))
  assert.throws(()=>project({unknown:42},5000))
  assert.throws(()=>project({},NaN))
})

test('Actual Worker routes with local SQLite, rejected D1 access and indexed plans',async()=>{
  const result = await benchmark()
  assert.equal(result.routes.stale.status,409)
  assert.equal(result.routes.quota.status,503)
  assert.equal(result.routes.get.status,200)
  assert.equal(result.routes.create.peakD1Calls,1)
  assert.equal(result.routes.recover.peakD1Calls,3)
  assert.equal(result.routes.put.peakD1Calls,2)
  assert.ok(result.syntheticPutBytes <= 8192)
  assert.ok(result.sqlite.queryPlans.some(q=>q.includes('recovery_limits_expiry')))
  assert.ok(result.sqlite.queryPlans.every(q=>!/^SCAN\b/i.test(q)))
})

test('Report writer avoids production paths and refuses to overwrite',()=>fixture(tmp=>{
  const dest = resolve(tmp,'results')
  const report = {status:'BLOCKED',failures:['Missing inputs'],warnings:[],free,budgets}
  assert.throws(()=>saveReport(resolve(tmp,'dist','reports'),report))
  saveReport(dest,report)
  assert.equal(JSON.parse(readFileSync(resolve(dest,'compliance.json'))).status,'BLOCKED')
  assert.match(readFileSync(resolve(dest,'compliance.md'),'utf8'),/BLOCKED/)
  assert.throws(()=>saveReport(dest,report),{code:'EEXIST'})
}))
