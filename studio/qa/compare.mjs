import assert from 'node:assert/strict'
import {mkdirSync, writeFileSync, realpathSync, readdirSync, lstatSync} from 'node:fs'
import {isAbsolute, join, sep} from 'node:path'
import {capture} from './capture.mjs'
import {poses, seed, snapshot} from './checks.mjs'
import {inspect, sheet} from './plates.mjs'

const args = process.argv.slice(2)
assert.ok(args.length===3 && args.every(isAbsolute),
  'Usage: node studio/qa/compare.mjs /before/dist /after/dist /empty/review-directory')
const [before,after,out] = args
const builds = {before:snapshot(before),after:snapshot(after)}
mkdirSync(out,{recursive:true,mode:0o700})
assert.ok(lstatSync(out).isDirectory() && !readdirSync(out).length,'Use a fresh output directory')
for(const dir of [before,after]){
  assert.ok(!realpathSync(out).startsWith(realpathSync(dir)+sep),'Review artifacts must stay outside dist')
}
const write = (name,data)=>writeFileSync(join(out,name),data,{flag:'wx',mode:0o600})
const report = {
  status:'incomplete', seed, scene:'Depths / Luminous Caverns', node:process.version,
  builds:Object.fromEntries(Object.entries(builds).map(([id,{bytes,sha256}])=>[id,{bytes,sha256}])),
  views:[], warnings:[]
}
const pairs = []
let browser
try {
  const {chromium} = await import('playwright')
  browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']
  })
  report.chromium = browser.version()
  for(const folder of ['before','after','change']) mkdirSync(join(out,folder),{mode:0o700})
  const tools = await browser.newPage({serviceWorkers:'block'})
  for(const pose of poses){
    const row = {pose}, images = {}
    report.current = pose.id
    for(const side of ['before','after']){
      report.side = side
      const {image,stats} = await capture(browser,builds[side],pose)
      write(side+'/'+pose.id+'.png',image)
      row[side] = stats
      images[side] = image.toString('base64')
      console.log(pose.id,side,stats.stats)
    }
    assert.deepEqual(row.before.raster,row.after.raster,'Drawing buffers differ')
    assert.deepEqual(row.before.controls,row.after.controls,'HUD geometry differs')
    assert.equal(row.before.renderer,row.after.renderer,'Renderer changed between captures')
    const {mask,...metrics} = await tools.evaluate(inspect,images)
    assert.equal(metrics.width,pose.viewport.width*pose.dpr)
    assert.equal(metrics.height,pose.viewport.height*pose.dpr)
    assert.ok(metrics.light.every(v=>v.deviation>2 && v.brightPixels>0),'Empty or flat capture')
    if(metrics.changed/metrics.pixels>.5) report.warnings.push(pose.id+' changed over half the image')
    if(metrics.light[1].brightPixels<metrics.light[0].brightPixels*.75){
      report.warnings.push(pose.id+' lost over a quarter of bright pixels')
    }
    write('change/'+pose.id+'.png',Buffer.from(mask,'base64'))
    row.metrics = metrics
    report.views.push(row)
    if(pairs.length<2){
      pairs.push([images.before,images.after,mask])
      if(pairs.length===2){
        const {png,jpeg} = await tools.evaluate(sheet,pairs)
        write('comparison.png',Buffer.from(png,'base64'))
        write('preview.jpg',Buffer.from(jpeg,'base64'))
      }
    }
  }
  if(!report.views.slice(0,2).some(v=>v.metrics.changed)){
    report.warnings.push('No visible pilot change in either primary view. Check placement and build revisions.')
  }
  // Reverse the order in fresh contexts. Preserve both samples, even if they disagree.
  const primary = report.views[0]
  report.current = 'counterbalanced timing repeat'
  report.repeat = {}
  for(const side of ['after','before']){
    report.side = side
    const {stats} = await capture(browser,builds[side],primary.pose)
    for(const key of ['raster','renderer','calls','triangles','controls']){
      assert.deepEqual(stats[key],primary[side][key],'Unmatched repeat '+key)
    }
    report.repeat[side] = stats
  }
  for(const sample of [primary,report.repeat]){
    if(sample.after.frameIntervals.p95 > 1.1 * sample.before.frameIntervals.p95){
      report.warnings.push('High portrait P95 increased over 10% in the '+
        (sample===primary?'original':'reverse')+' order. Recheck on hardware.')
    }
  }
  report.status = 'awaiting review'
  delete report.current
  delete report.side
} catch (error) {
  report.status = 'failed'
  report.failure = error.code==='ERR_MODULE_NOT_FOUND'?'Missing Playwright installation':
    'Inspect local test output for the failing check'
  throw error
} finally {
  await browser?.close()
  write('report.json',JSON.stringify(report,null,2)+'\n')
  const primary = report.views[0]
  const text = [
    '# Luminous Caverns review','',report.status,'',
    ...[...report.warnings,report.failure].filter(Boolean).map(w=>'• '+w),'',
    'All pairs read before / after. Chromium '+(report.chromium??'unavailable')+
      ', SwiftShader requested. Timings are local browser observations. Physical phone results remain open.',
    '', 'Build sizes in bytes, '+builds.before.bytes+' / '+builds.after.bytes+'.',
    '', '| View | Buffer | Draws | Triangles | Changed pixels | Mean absolute channel difference |',
    '| --- | --- | ---: | ---: | ---: | ---: |',
    ...report.views.map(({pose,before:a,after:b,metrics:m})=>
      '| '+[pose.id,a.raster.join('×'),a.calls+' / '+b.calls,a.triangles+' / '+b.triangles,
        (100*m.changed/m.pixels).toFixed(2)+'%',m.meanAbsoluteError.toFixed(2)].join(' | ')+' |'),
    '', 'Change threshold is 8 levels in any channel. PNGs preserve native dimensions.',
    'Inspect both characters, switches, path contrast, edge clipping, repetition and highlights in the source PNGs.',
    'Use the change maps for location only. Human visual review is required.'
  ]
  if(primary){
    const metrics = [
      ['Navigation load',s=>s.load],['First title submission',s=>s.title.first],
      ['Map selection and scene construction',s=>s.timings.construct],
      ['Gate selection to first submission',s=>s.timings.first],
      ['Gate selection to synchronous pixel readback',s=>s.timings.readback],
      ['Median native submission interval',s=>s.frameIntervals.median],
      ['P95 native submission interval',s=>s.frameIntervals.p95],
      ['Mean native submission interval',s=>s.frameIntervals.mean],
      ['JS heap after GC in MiB',s=>s.usedJsHeapBytes/1048576]
    ]
    text.push('', '## Stone 2, High portrait', '',
      'Renderer reported by WebGL — '+primary.after.renderer, '',
      'The native sample excludes three warm-up submissions. It covers 31 intervals. No manual frames enter this sample.',
      '', '| Metric (ms unless marked) | Before | After |','| --- | ---: | ---: |',
      ...metrics.map(([label,read])=>'| '+[label,read(primary.before).toFixed(2),
        read(primary.after).toFixed(2)].join(' | ')+' |'))
  }
  if(report.repeat?.before && report.repeat?.after){
    const {before,after} = report.repeat
    text.push('', '## Second timing sample', '',
      'Candidate ran first. Columns still read before / after. Same pose and 31 intervals.', '',
      '| Metric (ms) | Before | After |','| --- | ---: | ---: |',
      ...['median','p95','mean'].map(key=>'| '+[key,before.frameIntervals[key].toFixed(2),
        after.frameIntervals[key].toFixed(2)].join(' | ')+' |'))
  }
  write('report.md',text.join('\n')+'\n')
}
