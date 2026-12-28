// Execute the existing Worker with synthetic identities, no listener and only :memory: SQL.
// Node's CPU time includes the SQLite adapter. Keep the end-to-end Miniflare suite too.
import assert from 'node:assert/strict'
import {readFileSync, realpathSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath, pathToFileURL} from 'node:url'

async function localModules() {
  // Resolve only the app's extensionless relative TypeScript imports. No package loader,
  // network endpoint or runtime configuration is needed to exercise these handlers.
  const allowed = /^(?:worker\/index|src\/(?:game|levels)\/[\w-]+)\.ts$/
  const base = realpathSync('.') + '/'
  const entry = pathToFileURL(base + 'worker/index.ts').href
  const hooks = registerHooks({
    resolve(specifier, {parentURL}) {
      assert(specifier === entry || /^\.{1,2}\//.test(specifier))
      const target = new URL(specifier === entry ? entry : specifier + '.ts', parentURL)
      const path = fileURLToPath(target)
      assert(path.startsWith(base) && allowed.test(path.slice(base.length)) && realpathSync(path) === path)
      return {url:target.href, shortCircuit:true}
    }
  })
  try {
    const {default:worker} = await import(entry)
    return worker
  } finally { hooks.deregister() }
}

function syntheticD1(db) {
  const cache = new Map(), plans = new Set()
  let calls = 0
  return {
    plans,
    begin() { calls = 0 },
    count() { return calls },
    prepare(sql) {
      if (!cache.has(sql)) {
        const statement = db.prepare(sql)
        const plan = db.prepare('EXPLAIN QUERY PLAN ' + sql)
        cache.set(sql, {statement, plan})
      }
      const {statement,plan} = cache.get(sql)
      return {
        bind(...values) {
          const args = /\?\d/.test(sql)
            ? [Object.fromEntries(values.map((v,i) => ['?' + (i+1),v]))] : values
          if (plan) {
            for (const row of plan.all(...args)) plans.add(row.detail)
            cache.get(sql).plan = null
          }
          return {
            first() { calls++; return statement.get(...args) },
            run() { calls++; return statement.run(...args) }
          }
        }
      }
    },
    batch(rows) {
      db.exec('BEGIN')
      try {
        const result = rows.map(r => r.run())
        db.exec('COMMIT')
        calls -= rows.length - 1
        return result
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    }
  }
}

function quantiles(samples) {
  samples.sort((a,b) => a-b)
  const at = p => +samples[Math.ceil(p * samples.length) - 1].toFixed(3)
  return {median:at(.5), p95:at(.95), maximum:at(1)}
}

const flowers = Array.from({length:15}, (_,i) => 'meadow-' + (i+1))
const awakened = ['leaf-a','leaf-b','mushroom-a','mushroom-b','lantern-a','lantern-b','lantern-c']
const save = {
  v:1, unlockedLevel:16, checkpoint:{level:'meadow-15',stone:6}, flowers, awakened,
  planted:awakened.map((spot,i) => ({spot, flower:flowers[14-i]})),
  plantedAt:Number.MAX_SAFE_INTEGER,
  depths:Array.from({length:4}, () => ({stone:3,flower:true}))
}

export async function benchmark() {
  const worker = await localModules()
  const db = new DatabaseSync(':memory:', {allowExtension:false})
  const DB = syntheticD1(db), observations = new Map()
  const pageBytes = () => db.prepare('PRAGMA page_count').get().page_count *
    db.prepare('PRAGMA page_size').get().page_size
  const rounds = 40, warmup = 4
  let peakHeap = 0, firstBytes
  try {
    db.exec(readFileSync('migrations/0001_initial.sql', 'utf8'))
    const emptyBytes = pageBytes()
    for (let i=0; i<rounds+warmup; i++) {
      if (i === warmup) firstBytes = pageBytes()
      async function invoke(name, method, path, status, token, body, binding = DB) {
        const req = new Request('https://fixture.invalid/api/' + path, {
          method, headers:{
            'X-Elowisp-Catalog':'7', 'X-Elowisp-Gates':'15', 'X-Elowisp-Depths':'1',
            'CF-Connecting-IP':'192.0.2.' + (i+1),
            ...(token ? {Authorization:'Bearer ' + token} : {})
          }, body:JSON.stringify(body)
        })
        DB.begin()
        const start = process.cpuUsage()
        const response = await worker.fetch(req, {DB:binding})
        const {user, system} = process.cpuUsage(start)
        assert.equal(response.status, status, name + ' status')
        assert.equal(response.headers.get('Cache-Control'), 'no-store')
        if (i >= warmup) {
          if (!observations.has(name)) observations.set(name, {cpu:[], calls:0, status})
          const row = observations.get(name)
          row.cpu.push((user + system) / 1000)
          row.calls = Math.max(row.calls, DB.count())
          peakHeap = Math.max(peakHeap, process.memoryUsage().heapUsed)
        }
        return response.json()
      }
      const created = await invoke('create','POST','players',201,undefined,{})
      const {token} = await invoke('recover','POST','recover',200,undefined,{code:created.recoveryCode})
      const put = {baseRevision:0, data:save}
      await invoke('put','PUT','save',200,token,put)
      await invoke('stale','PUT','save',409,token,put)
      const quota = {prepare(){throw new Error('Simulated D1 read limit')}}
      await invoke('quota','PUT','save',503,token,{...put,baseRevision:1},quota)
      const got = await invoke('get','GET','save',200,created.token)
      assert.equal(got.revision,1)
      assert.deepEqual(got.data,save)
    }
    const routes = Object.fromEntries([...observations].map(([name,{status,cpu,calls}]) =>
      [name,{status,samples:cpu.length,localCpuMs:quantiles(cpu),peakD1Calls:calls}]))
    return {
      scope:'Node process CPU, including local in-memory SQLite. Synthetic traffic only.',
      node:process.version, rounds, warmup, routes, peakSampledNodeHeapBytes:peakHeap,
      syntheticSaveBytes:Buffer.byteLength(JSON.stringify(save)),
      syntheticPutBytes:Buffer.byteLength(JSON.stringify({baseRevision:Number.MAX_SAFE_INTEGER,data:save})),
      sqlite:{emptyBytes, endBytes:pageBytes(), growthBytesPerRound:(pageBytes()-firstBytes)/rounds,
        queryPlans:[...DB.plans].sort()}
    }
  } finally { db.close() }
}

if (import.meta.main) {
  try { console.log(JSON.stringify(await benchmark(),null,2)) }
  catch { console.error('Synthetic Worker benchmark failed. Check Node version and local fixtures.'); process.exitCode = 1 }
}
