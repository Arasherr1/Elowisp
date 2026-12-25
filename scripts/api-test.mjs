// Run against local Wrangler with migrations applied. Creates a disposable player
// and exhausts the local recovery limit, so allow the window to reset between runs.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'

async function request(method, route, {token, body} = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = 'Bearer ' + token
  return fetch('http://127.0.0.1:8787/api/' + route, {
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
console.log('Local API checks passed: authentication, validation, concurrency, recovery and rate limiting.')
