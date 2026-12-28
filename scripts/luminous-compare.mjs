// Compare the two sets made with scripts/luminous.mjs without accepting a
// different journey, animation instant or camera as a visual improvement.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [before,after]=process.argv.slice(2)
const load=dir=>{
  const frames=JSON.parse(readFileSync(dir+'/frames.json','utf8'))
  const result=new Map()
  for(const frame of frames){
    const {file,revision,stats,memory,calls,triangles,programs,...state}=frame
    assert.ok(!result.has(file) && revision && stats && memory && programs,file)
    assert.ok(calls<=100 && triangles<=150000,file)
    const png=readFileSync(dir+'/'+file+'.png')
    assert.equal(png.toString('ascii',1,4),'PNG')
    assert.equal(png.readUInt32BE(16),state.width*state.dpr)
    assert.equal(png.readUInt32BE(20),state.height*state.dpr)
    result.set(file,state)
  }
  return result
}
const left=load(before),right=load(after)
assert.ok(left.size===96 || left.size===16)
assert.equal(left.size,right.size)
for(const [file,state] of left)assert.deepEqual(right.get(file),state,file)
console.log(left.size,'pairs matched including camera, simulation, clock and drawing buffer')
