// Run against local Wrangler with migrations applied. Creates a disposable player
// and exhausts the local recovery limit, so allow the window to reset between runs.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'

const port=Number(process.env.ELOWISP_TEST_PORT || '8787')
assert.ok(Number.isInteger(port) && port>0 && port<=65535)
async function request(method, route, {token, body, full=false,gates,deep=false} = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (deep) headers['X-Elowisp-Depths']='1'
  if (gates) headers['X-Elowisp-Gates']=String(gates)
  if (full) headers['X-Elowisp-Catalog']='7'
  if (token) headers.Authorization = 'Bearer ' + token
  return fetch('http://127.0.0.1:' + port + '/api/' + route, {
    method, headers, redirect: 'error',
    body: typeof body === 'string' ? body : JSON.stringify(body)
  })
}

async function success(response) {
  assert.ok(response.ok, `Expected success, received HTTP ${response.status}`)
  return response.json()
}

const read = token => request('GET', 'save', {token})
const write = (token, body) => request('PUT', 'save', {token, body})
const recover = code => request('POST', 'recover', {body: {code}})

assert.equal((await read()).status, 401)
assert.equal((await read('invalid')).status, 401)

const {token, recoveryCode} = await success(await request('POST', 'players'))
assert.ok(typeof token === 'string' && token.length >= 43, 'Expected a 32-byte token')
assert.ok(typeof recoveryCode === 'string' && /^[0-9A-HJKMNP-TV-Z]{12}$/.test(recoveryCode),
  'Expected twelve Crockford digits')

const initial = await success(await read(token))
assert.equal(initial.revision, 0)
assert.deepEqual(initial.data, {
  v: 1, unlockedLevel: 1, checkpoint: null, flowers: [], planted: [], awakened: [], plantedAt: 0
})
const first = {baseRevision: 0, data: initial.data}
assert.equal((await write(undefined, first)).status, 401)
assert.equal((await write(token, '{')).status, 400)
assert.equal((await write(token, {...first, baseRevision: -1})).status, 400)
assert.equal((await write(token, {...first, data: {...initial.data, unlockedLevel: 99}})).status, 400)
// Valid JSON plus whitespace isolates byte-size rejection from schema errors.
assert.equal((await write(token, JSON.stringify(first).padEnd(8193))).status, 413)

const contenders = [1, 3].map(stone => ({
  ...initial.data, checkpoint: {level: 'meadow-1', stone}
}))
const replies = await Promise.all(contenders.map(data => write(token, {baseRevision: 0, data})))
assert.deepEqual(replies.map(r => r.status).sort(), [200, 409])
const winner = replies.findIndex(r => r.ok)
const saved = {revision: 1, data: contenders[winner]}
assert.deepEqual(await replies[winner].json(), saved)
assert.deepEqual(await replies[1-winner].json(), saved)
assert.deepEqual(await success(await read(token)), saved)

const {token: nextToken} = await success(await recover(recoveryCode))
assert.ok(typeof nextToken === 'string' && nextToken.length >= 43 && nextToken !== token,
  'Recovery must return a fresh token')
assert.deepEqual(await success(await read(nextToken)), saved)
const progress = {
  ...initial.data, unlockedLevel: 2, flowers: ['meadow-1'],
  planted: [{spot: 'leaf-a', flower: 'meadow-1'}], awakened: ['leaf-a'], plantedAt: Date.now()
}
const next = await success(await write(nextToken, {baseRevision: 1, data: progress}))
assert.deepEqual(next, {revision: 2, data: progress})
assert.deepEqual(await success(await read(nextToken)), next)

// Upgrade one device, keep a recovered three-level client running on the other.
const fullRead=()=>request('GET','save',{token,full:true})
const fullWrite=(baseRevision,data)=>request('PUT','save',{token,full:true,body:{baseRevision,data}})
const later={
  ...progress, unlockedLevel:7, checkpoint:{level:'meadow-7',stone:2},
  flowers:['meadow-1','meadow-2','meadow-4','meadow-6'],
  planted:[...progress.planted,{spot:'lantern-a',flower:'meadow-2'},{spot:'leaf-b',flower:'meadow-4'}],
  awakened:['leaf-a','leaf-b','lantern-a'],plantedAt:progress.plantedAt+1
}
assert.equal((await write(nextToken,{baseRevision:2,data:later})).status,400)
assert.deepEqual(await success(await fullWrite(2,later)),{revision:3,data:later})
assert.equal((await fullWrite(3,{...later,checkpoint:null})).status,409)
const legacy={
  ...progress,unlockedLevel:4,flowers:['meadow-1','meadow-2'],
  awakened:['leaf-a','leaf-b'],plantedAt:later.plantedAt
}
assert.deepEqual(await success(await read(nextToken)),{revision:3,data:legacy})
const stale=await write(nextToken,{baseRevision:2,data:progress})
assert.equal(stale.status,409)
assert.deepEqual(await stale.json(),{revision:3,data:legacy})
for(const change of [{spot:'leaf-b',flower:'meadow-1'},{spot:'leaf-a',flower:'meadow-2'}]){
  const data={...legacy,planted:[change],plantedAt:legacy.plantedAt+1}
  const collision=await write(nextToken,{baseRevision:3,data})
  assert.equal(collision.status,409)
  assert.deepEqual(await collision.json(),{revision:3,data:legacy})
}
const moved={
  ...legacy,flowers:[...legacy.flowers,'meadow-3'],planted:[{spot:'mushroom-b',flower:'meadow-1'}],
  awakened:[...legacy.awakened,'mushroom-b'],plantedAt:legacy.plantedAt+1
}
assert.deepEqual(await success(await write(nextToken,{baseRevision:3,data:moved})),{revision:4,data:moved})
const full=await success(await fullRead())
assert.equal(full.revision,4)
assert.deepEqual(full.data.checkpoint,later.checkpoint)
assert.equal(full.data.unlockedLevel,7)
assert.deepEqual(full.data.planted,[...moved.planted,...later.planted.slice(1)])
assert.deepEqual(full.data.flowers,[...later.flowers,'meadow-3'])
assert.deepEqual(full.data.awakened,[...later.awakened,'mushroom-b'])
const complete={...full.data,checkpoint:null,unlockedLevel:8}
assert.deepEqual(await success(await fullWrite(4,complete)),{revision:5,data:complete})
assert.deepEqual(await success(await read(nextToken)),{revision:5,data:moved})

// Old browsers can still edit the garden without dropping newer checkpoints.
const shipped=15
const lastStones=[2,2,2,2,3,4,5,6]
let revision=5,chapter=complete
for(let n=8;n<=shipped;n++){
  const id='meadow-'+n
  const put=(gates,data)=>request('PUT','save',{token:nextToken,full:true,gates,body:{baseRevision:revision,data}})
  const get=gates=>request('GET','save',{token:nextToken,full:true,gates}).then(success)
  const cp={level:id,stone:lastStones[n-8]}
  const data={...chapter,checkpoint:cp,flowers:[...chapter.flowers,id]}
  assert.equal((await put(n,{...data,checkpoint:{...cp,stone:cp.stone+1}})).status,400)
  assert.equal((await put(n-1,data)).status,400)
  await success(await put(n,data))
  revision++
  assert.deepEqual((await get(n-1)).data,chapter)
  await success(await put(n-1,chapter))
  revision++
  assert.deepEqual((await get(n)).data,data)
  chapter={...data,unlockedLevel:n+1,checkpoint:null}
  await success(await put(n,chapter))
  revision++
  assert.equal((await get(n-1)).data.unlockedLevel,n)
  assert.deepEqual((await get(shipped)).data,chapter)
}
assert.equal(chapter.unlockedLevel,16)
const restored=await success(await recover(recoveryCode))
const readAs=gates=>request('GET','save',{token:restored.token,full:true,gates}).then(success)
assert.deepEqual(await readAs(15),{revision,data:chapter})
const projection=await readAs(11)
assert.equal(projection.data.unlockedLevel,12)
assert.deepEqual(projection.data.flowers,chapter.flowers.filter(id=>Number(id.slice(7))<=11))
assert.equal((await request('GET','save',{token,full:true,gates:16})).status,400)
assert.deepEqual((await success(await fullRead())).data,complete)
assert.equal((await success(await read(nextToken))).data.unlockedLevel,4)

// A pre-HD fifteen-gate browser knows all the same flower IDs but cannot
// read the independent route milestones. Exercise its actual GET/PUT projection.
const options={token:restored.token,full:true,gates:15,deep:true}
const extended={...chapter,depths:[3,3,3,2].map(stone=>({stone,flower:true}))}
const deepPut=(data,baseRevision=revision)=>request('PUT','save',{...options,body:{baseRevision,data}})
assert.equal((await deepPut(extended)).status,200)
revision++
for(const gates of [3,7,8,9,10,11,12,13,14,15]){
  const client={token:restored.token,full:gates>3,gates}
  const old=await success(await request('GET','save',client))
  assert.equal(old.data.depths,undefined)
  await success(await request('PUT','save',{...client,body:{baseRevision:revision,data:old.data}}))
  revision++
  const updated=await success(await request('GET','save',options))
  assert.deepEqual(updated.data.depths,extended.depths)
  assert.equal(updated.data.unlockedLevel,16)
  assert.deepEqual(updated.data.planted,extended.planted)
}
assert.equal((await deepPut(chapter)).status,409)
assert.equal((await deepPut(extended,revision-1)).status,409)
assert.equal((await deepPut({...extended,depths:[...extended.depths,{}]})).status,400)

// Use well-formed codes so the attempts exercise the limiter, not syntax validation.
let limited = false
for (let i = 0; i < 20; i++) {
  const code = randomBytes(6).toString('hex').toUpperCase()
  const {status} = await recover(code)
  if (status === 429) {
    limited = true
    break
  }
  assert.ok([400, 401, 404].includes(status), `Unexpected recovery status ${status}`)
}
assert.ok(limited, 'Missing recovery rate limit')
console.log('Local API checks passed: authentication, validation, concurrency, recovery, mixed clients and rate limiting.')
