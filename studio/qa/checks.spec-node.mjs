import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, writeFileSync, mkdirSync, symlinkSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {origin, reply, fixture, snapshot, intervals, validate, poses} from './checks.mjs'

test('only captured assets and one negotiated save read may resolve',t=>{
  const root=mkdtempSync(join(tmpdir(),'elowisp-qa-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  mkdirSync(join(root,'assets'))
  writeFileSync(join(root,'index.html'),'test')
  writeFileSync(join(root,'assets','game.js'),'')
  const build=snapshot(root), save=fixture(2)
  const get=(url,method='GET',header='1')=>reply(build,save,{
    url:()=>url, method:()=>method, headers:()=>({'x-elowisp-depths':header})
  })
  assert.equal(build.bytes,4)
  assert.equal(get(origin+'/').body.toString(),'test')
  assert.equal(get(origin+'/assets/game.js').contentType,'text/javascript')
  assert.equal(get(origin+'/api/save').json.data.depths[0].stone,2)
  assert.equal(get(origin+'/api/save','GET','0'),undefined)
  assert.equal(get(origin+'/api/save','PUT'),undefined)
  for(const url of ['https://other.invalid/',origin+'/api/players',origin+'/../.env',
    origin+'/api/save?extra',origin+'/assets/%2e%2e/.git/config',origin+'/api/studio']){
    assert.equal(get(url),undefined)
  }
  symlinkSync(join(root,'index.html'),join(root,'assets','linked.js'))
  assert.throws(()=>snapshot(root),/link/)
})

test('three warm-ups are excluded and nearest ranks come from actual samples',()=>{
  const values=intervals([10,100,300,...Array.from({length:13},(_,i)=>300+(i+1)*(i+1))])
  assert.deepEqual([values.n,values.mean,values.median,values.p95],[13,13,13,25])
  assert.throws(()=>intervals([1,1]))
})

test('unreadable controls, wrong checkpoint and over-budget draws fail',()=>{
  const controls=[0,60,120,180].map(left=>({left,right:left+56,top:0,bottom:56,width:56,height:56}))
  const good={viewport:[360,640],canvasFits:true,glValid:true,stone:2,quality:'high',stay:'Stay',cue:'Spring · 3 / 4',
    controls,stats:'100 calls / 150000 triangles'}
  assert.equal(validate(good,poses[0]).triangles,150000)
  for(const broken of [{controls:[controls[0],...controls.slice(0,3)]},{stone:1},{cue:'Spring · 1 / 4'},
    {glValid:false},{stats:'101 calls / 1 triangles'},{stats:'1 calls / 150001 triangles'}]){
    assert.throws(()=>validate({...good,...broken},poses[0]))
  }
})
