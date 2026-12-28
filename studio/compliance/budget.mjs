const MiB = 2**20

export const free = Object.freeze({
  verified:'2026-12-28',
  requestsPerDay:100000, workerCpuMs:10, memoryMB:128, externalSubrequests:50,
  internalSubrequests:1000, concurrentConnections:6, workerBytes:64*MiB, startupMs:1000,
  assetFiles:20000, individualAssetBytes:25*MiB, d1QueriesPerInvocation:1000,
  d1ReadsPerDay:5000000, d1WritesPerDay:100000, databaseBytes:500000000,
  accountStorageBytes:5000000000, databases:10, buildMinutesPerMonth:3000,
  simultaneousBuilds:1, buildTimeoutMs:1200000
})

// Illustrative development reservations. The owner must check remaining shared capacity.
export const budgets = Object.freeze({
  ...free, requestsPerDay:25000, d1ReadsPerDay:1250000, d1WritesPerDay:25000,
  databaseBytes:250000000, accountStorageBytes:250000000, databases:1,
  buildMinutesPerMonth:750, individualAssetBytes:24999999, distBytes:4999999
})

export const scenario = Object.freeze({
  returningSessions:500, newPlayers:25, recoveryAttempts:5,
  savesPerSession:6, extraPuts:100, otherWorkerRequests:200,
  currentDatabaseBytes:10000000, projectionDays:30,
  buildsPerMonth:30, setupAndPublishSeconds:120
})

export function project(input, buildMs) {
  for (const [k,v] of Object.entries(input)) {
    if (!Object.hasOwn(scenario,k) || !Number.isSafeInteger(v) || v < 0 || v > 1e10)
      throw new Error('Invalid workload assumption')
  }
  if (buildMs !== null && (!Number.isFinite(buildMs) || buildMs <= 0))
    throw new Error('Invalid local build time')
  const s = {...scenario, ...input}
  const create = s.newPlayers, recover = s.recoveryAttempts
  const get = s.returningSessions + recover
  const put = (s.returningSessions + create) * s.savesPerSession + s.extraPuts
  const growthBytesPerDay = 4096 * create + 1024 * recover
  const databaseBytes = s.currentDatabaseBytes + s.projectionDays * growthBytesPerDay
  const buildTimeoutMs = buildMs === null ? null : buildMs + s.setupAndPublishSeconds*1000
  const values = {
    requestsPerDay:create + recover + get + put + s.otherWorkerRequests,
    d1ReadsPerDay:8*create + 80*recover + 4*get + 10*put,
    d1WritesPerDay:7*create + 56*recover + put,
    databaseBytes, accountStorageBytes:databaseBytes, databases:1,
    buildTimeoutMs, buildMinutesPerMonth:buildMs === null ? null :
      Math.ceil(buildTimeoutMs/60000)*s.buildsPerMonth
  }
  for (const n of Object.values(values)) {
    if (n !== null && (!Number.isFinite(n) || n > Number.MAX_SAFE_INTEGER))
      throw new Error('Projection outside numeric range')
  }
  return {assumptions:s, syntheticRequestsPerDay:{create,recover,get,put}, growthBytesPerDay, values}
}

export function assess(values, failures, warnings) {
  for (const [name,n] of Object.entries(values)) {
    if (n === null) {
      warnings.push(name + ' estimate unavailable')
    } else if (!Number.isFinite(n) || n < 0 || !Object.hasOwn(budgets,name) || n > budgets[name]) {
      failures.push(name + ' exceeds the project budget or is invalid')
    } else if (name !== 'databases' && n >= budgets[name] * .8) {
      warnings.push(name + ' has reached at least 80% of the project budget')
    }
  }
}
