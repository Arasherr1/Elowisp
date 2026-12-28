import test from 'node:test'
import assert from 'node:assert/strict'
import {caverns,validateRoute} from './routes.mjs'

test('Caverns survey includes every dry bank, the side route and final seal',()=>{
  const {states,reachableBanks,links,checkpoints}=validateRoute(caverns())
  assert.deepEqual([states,reachableBanks,links.length,checkpoints],[10,6,5,3])
})

test('Caverns authoring detects unsafe physical changes and unreachable logic',()=>{
  const bad=[
    [d=>d.checkpoints[0].at.x=4.49,/safe bank/],
    [d=>d.links[1].valves[0].at.x+=2,/Valve out of reach/],
    [d=>d.links[3].requires=['flow-3'],/reachable completion/],
    [d=>d.links[4].reversible=false,/softlock/],
    [d=>d.links[2].windowSeconds=.5,/Timer/],
    [d=>d.checkpoints[2].restored=['flow-1'],/checkpoint state/],
    [d=>d.landmarks[0].z=0,/Landmark/],
    [d=>d.links[0].path.splice(3,12),/Gap/],
    [d=>d.links[0].requires=['invisible'],/dependency/],
    [d=>d.name='<script>',/match/]
  ]
  for(const [damage,message] of bad){
    const draft=structuredClone(caverns())
    damage(draft)
    assert.throws(()=>validateRoute(draft),message)
  }
})

test('two-bank draft respects reachable jump distance and continuous walk surfaces',()=>{
  const at=x=>({x,y:0,z:0})
  const draft={
    version:1,name:'Stone Steps',seed:654,
    banks:[{id:'a',...at(0),d:3,w:2},{id:'b',...at(4),d:3,w:2}],
    checkpoints:[{stone:0,bank:'a',at:at(0),restored:[]}],
    links:[{id:'hop',from:'a',to:'b',kind:'jump',width:.4,launch:at(.8),requires:[],
      path:[at(1),at(3)],valves:[],windowSeconds:null,reversible:false}],
    finish:{bank:'b',at:at(4),requires:['hop']},
    discoveries:[],landmarks:[]
  }
  assert.ok(validateRoute(draft).completionReachable)
  draft.links[0].path[1].x=3.45
  assert.throws(()=>validateRoute(draft),/flight distance/)
  draft.links[0].kind='walk'
  assert.throws(()=>validateRoute(draft),/Unsupported walk/)
  draft.banks[1].w=6
  assert.ok(validateRoute(draft).completionReachable)
})
