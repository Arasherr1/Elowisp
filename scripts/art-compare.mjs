// Compare the full horizons and phone tours. Logs are written by the same
// scripts on both checkouts. Only rendering counters may change between runs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const folder=process.argv[2]
assert.ok(folder,'Provide a capture directory with before and after logs')
const rows=[]
for(const width of [360,844])for(let stage=1;stage<=11;stage++)for(let stop=0;stop<3;stop++){
  rows.push([width,'high',stage,stop].join('-'))
}
rows.push('moon-bank','moon','amber','cypress','gust','opening','forest','green','gold','garden','locks')

function read(prefix,path){
  const shots=new Map()
  for(const suffix of ['','-extra']){
    const log=readFileSync(join(folder,prefix+suffix+'.log'),'utf8')
    for(const line of log.trim().split('\n')){
      const capture=line.match(/^(\S+) (?:(\[.+?\]) )?(\d+) calls \/ (\d+) triangles(.*)$/)
      if(!capture)continue
      const [,name,position,calls,triangles,tail]=capture
      if(!rows.includes(name))continue
      const state=position||tail.split('{')[0].trim()
      assert.ok(state.startsWith('['),line)
      assert.ok(!shots.has(name),'Duplicate '+name)
      assert.ok(+calls<=100 && +triangles<=150000,line)
      const png=readFileSync(join(folder,path,name+'.png'))
      const size=[png.readUInt32BE(16),png.readUInt32BE(20)]
      const expected=name.startsWith('360-')?[360,640]:name.startsWith('844-')?[844,390]:[390,705]
      assert.deepEqual(size,expected,name)
      shots.set(name,{state,calls:+calls,triangles:+triangles})
    }
  }
  return shots
}
const before=read('base','before'),after=read('after','after')
const result=['# Matched cameras','',
  'The first 66 rows use three stops per route in each orientation. The remaining views replay the phone approaches and garden visits. The state column includes the player coordinates in world space. The phone tour also records the light and companion states when applicable.','',
  '| View | Shared state | Calls before | Calls after | Triangles before | Triangles after |',
  '| --- | --- | ---: | ---: | ---: | ---: |']
for(const name of rows){
  const a=before.get(name),b=after.get(name)
  assert.ok(a && b,'Missing capture '+name)
  assert.equal(a.state,b.state,'Gameplay changed in '+name)
  result.push('| '+[name,a.state,a.calls,b.calls,a.triangles,b.triangles].join(' | ')+' |')
}
console.log(result.join('\n'))
