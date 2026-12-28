import {existsSync, mkdirSync, realpathSync, writeFileSync, readFileSync} from 'node:fs'
import {isAbsolute, resolve, dirname} from 'node:path'
import {gzipSync} from 'node:zlib'
import {benchmark} from './benchmark.mjs'
import {free,budgets,project,assess} from './budget.mjs'
import {configuration, runtimeSources, inspectDist, checkNetwork} from './scan.mjs'

async function measureWorker(failures) {
  // Same local bundler and options as scripts/local-api.mjs. Never use a deploy command.
  const {build} = await import('esbuild')
  const bundle = await build({entryPoints:['worker/index.ts'],write:false,format:'esm',
    bundle:true,platform:'browser',metafile:true,logLevel:'silent'})
  if (bundle.outputFiles.length !== 1 || bundle.outputFiles[0].text.length === 0)
    throw new Error('Expected one Worker script')
  if (Object.keys(bundle.metafile.inputs).some(path => !/^(?:src\/(?:game|levels)\/|worker\/)/.test(path)))
    failures.push('Unexpected Worker import')
  if (!checkNetwork('worker.js',bundle.outputFiles[0].text))
    failures.push('Unexpected Worker endpoint')
  const bytes = bundle.outputFiles[0].contents
  return {workerBytes:bytes.length, gzipBytes:gzipSync(bytes).length}
}

export async function inspect({buildMs=null,input={}}={}) {
  const failures = [], warnings = []
  const report = {
    scope:'Development checks only. Verify Free subscription, shared quotas and real usage in the dashboard.',
    generatedAt:new Date().toISOString(), free, budgets, buildMs, failures, warnings
  }
  let trusted = false
  try {
    report.configuration = configuration(failures)
    report.runtimeSourcesScanned = runtimeSources(failures)
    trusted = failures.length === 0
  } catch {
    failures.push('Source/configuration inventory failed')
  }
  try {
    report.projection = project(input,buildMs)
    assess(report.projection.values, failures,warnings)
  } catch {
    failures.push('Workload or timing input is invalid')
  }
  try {
    report.assets = inspectDist(failures,warnings)
    assess(report.assets.values,failures,warnings)
  } catch {
    failures.push('Missing, unsafe or excessive dist tree. Run a clean local build first.')
  }
  if (trusted) {
    try {
      report.worker = await measureWorker(failures)
      assess({workerBytes:report.worker.workerBytes},failures,warnings)
    } catch {
      failures.push('Local Worker bundle unavailable. Verify locked esbuild installation.')
    }
    try {
      const probe = report.probe = await benchmark()
      const rows = Object.values(probe.routes)
      const peak = key => Math.max(...rows.map(key))
      const calls = peak(row=>row.peakD1Calls)
      assess({
        workerCpuMs:peak(row=>row.localCpuMs.p95),
        d1QueriesPerInvocation:calls, internalSubrequests:calls
      },failures,warnings)
      if (peak(row=>row.localCpuMs.maximum) > free.workerCpuMs)
        warnings.push('A local CPU outlier exceeded 10 ms. Inspect the distribution and remeasure.')
      if (probe.sqlite.queryPlans.some(q=>/^SCAN\b/i.test(q))) failures.push('Unexpected SQL scan')
      if (probe.syntheticPutBytes > 8192) failures.push('Synthetic save exceeds API limit')
    } catch {
      failures.push('Isolated Worker probe failed. Check Node version and local fixtures.')
    }
  } else {
    failures.push('Worker execution skipped after source or configuration failure')
  }
  report.failures = [...new Set(failures)]
  report.warnings = [...new Set(warnings)]
  report.status = report.failures.length ? 'BLOCKED' : 'LOCAL_CHECKS_PASSED'
  return report
}

export function markdown(report) {
  const {assets,worker,projection,probe,budgets,free} = report
  const lines = [
    '# Elowisp Free plan checks','', '**' + report.status + '**', '', report.scope,'',
    'Checked ' + report.generatedAt + '. Limits reviewed ' + free.verified + '.','',
    '## Blocking issues','', ...report.failures.map(v=>'- '+v),
    ...(report.failures.length ? [] : ['None detected in the local checks.']),
    '', '## Warnings','', ...report.warnings.map(v=>'- '+v),
    ...(report.warnings.length ? [] : ['None.']),
    '', '## Distribution and workload','',
    '| Measure | Local value or projection | Project ceiling | Free ceiling |',
    '| --- | ---: | ---: | ---: |'
  ]
  for (const [k,v] of Object.entries({
    assetFiles:assets?.values.assetFiles, individualAssetBytes:assets?.values.individualAssetBytes,
    distBytes:assets?.values.distBytes, workerBytes:worker?.workerBytes, ...projection?.values
  })) lines.push('| '+[k,v??'Unavailable',budgets[k],free[k]??'Project only'].join(' | ')+' |')
  lines.push('',
    'The entire distribution is a conservative budget for the first download. Run the existing hd-download browser probe for observed transfer.',
    '', 'Local build time in ms is ' + (report.buildMs ?? 'unavailable') + '. Build projections include an assumed setup and publication allowance.',
    '', 'Workload inputs are synthetic. Database growth assumes new profiles and recovered identities.',
    '', '    ' + JSON.stringify(projection?.assumptions ?? {}),'',
    '## Synthetic Worker and SQLite results','')
  if (probe) {
    lines.push(probe.scope,'',
      '| Handler | Status | Samples | Median ms | P95 ms | Peak D1 calls |',
      '| --- | ---: | ---: | ---: | ---: | ---: |')
    for (const [k,row] of Object.entries(probe.routes)) {
      lines.push('| '+[k,row.status,row.samples,row.localCpuMs.median,row.localCpuMs.p95,row.peakD1Calls].join(' | ')+' |')
    }
    lines.push('', 'The synthetic PUT is ' + probe.syntheticPutBytes +
      ' bytes. Peak sampled Node heap is ' + probe.peakSampledNodeHeapBytes +
      ' bytes. Cloudflare CPU, memory, startup and row usage require owner verification.')
  } else lines.push('Unavailable.')
  lines.push('','See studio/compliance/README.md for scope, assumptions and sources.', '')
  return lines.join('\n')
}

function outputDirectory(input) {
  if (!input || !isAbsolute(input)) throw new Error('Choose an absolute output directory')
  const path = resolve(input)
  const root = resolve('.')
  if (path === root || ['dist','public','src','worker','.git'].some(name =>
    path === resolve(name) || path.startsWith(resolve(name)+'/'))) throw new Error('Unsafe report directory')
  let parent = path
  while (!existsSync(parent)) parent = dirname(parent)
  if (realpathSync(parent) !== parent) throw new Error('Symlink in report path')
  mkdirSync(path,{recursive:true, mode:0o700})
  if (realpathSync(path) !== path) throw new Error('Invalid report path')
  return path
}

export function saveReport(directory, report) {
  const out = outputDirectory(directory)
  const write = (extension,data) => writeFileSync(resolve(out,'compliance.' + extension),data,
    {flag:'wx',mode:0o600})
  write('json',JSON.stringify(report,null,2)+'\n')
  write('md',markdown(report))
}

if (import.meta.main) {
  try {
    const out = outputDirectory(process.argv[2])
    const input = process.argv[3] ? JSON.parse(readFileSync(process.argv[3],'utf8')) : {}
    const buildMs = process.env.STUDIO_BUILD_MS === undefined ? null : Number(process.env.STUDIO_BUILD_MS)
    const report = await inspect({buildMs,input})
    saveReport(out,report)
    console.log(report.status)
    for (const line of [...report.failures,...report.warnings]) console.log(line)
    if (report.failures.length) process.exitCode = 1
  } catch {
    console.error('Use a clean absolute report directory and an optional workload JSON file.')
    process.exitCode = 2
  }
}
