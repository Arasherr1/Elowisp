import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game} from './game.mjs'

const {Run,depths,tuning} = await game()
const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const on = (q,b,margin=0)=>Math.abs(q.x-b.x)<=b.w/2-margin+1e-8 &&
  Math.abs(q.z-b.z)<=b.d/2-margin+1e-8 && Math.abs(q.y-b.y)<.01

// Read existing land, collision samples, checkpoints and companion positions.
// The draft never mutates a live level or assigns a new production identifier.
export function caverns(){
  const run = new Run(depths[0]), d = run.journey
  const {sites,seed} = JSON.parse(readFileSync(new URL('../graphics/spring.json',import.meta.url)))
  const bank = i=>'bank-'+i, flow = i=>'flow-'+i
  return {
    version:1,name:'Luminous Caverns',seed,
    banks:run.level.lands.map((b,i)=>({id:bank(i),...b})),
    checkpoints:run.checkpoints.map((at,i)=>({stone:i,bank:bank(i),at,
      restored:Array.from({length:i},(_,j)=>flow(j))})),
    links:d.spans.map(s=>({
      id:flow(s.index),kind:'stream',from:bank(s.side?1:s.index),to:bank(s.side?5:s.index+1),
      requires:s.index?[flow(s.side?0:s.index-1)]:[],
      reversible:s.side, path:s.points, width:s.width, launch:s.launch,
      wing:s.wing, valves:s.switches.map(at=>({at,stand:{...at}})),
      windowSeconds:s.reservoir?s.duration:null
    })),
    finish:{bank:bank(4),at:run.exit,requires:[flow(3)]},
    discoveries:[{id:'flower',bank:bank(5),at:run.level.flower}],
    landmarks:sites.map(([x,z,width],i)=>({id:'geode-'+i,x,z,radius:Math.abs(width)*2.9}))
  }
}

function list(items,max,label){
  assert.ok(Array.isArray(items) && items.length<=max,'Invalid '+label)
  return items
}
function index(items,max,label){
  const map=new Map()
  for(const entry of list(items,max,label)){
    assert.match(entry.id,/^[a-z][a-z0-9-]{0,30}$/)
    assert.ok(!map.has(entry.id),'Duplicate '+label+' ID')
    map.set(entry.id,entry)
  }
  return map
}
function number(n,min,max){
  assert.ok(Number.isFinite(n) && n>=min && n<=max,'Out of bounds number')
}
function point(p){
  for(const axis of ['x','y','z']) number(p[axis],-256,256)
}
function atBank(p,b,margin=0){
  point(p)
  assert.ok(b && on(p,b,margin),'Outside safe bank')
}

// The same planar motion and vertical launch speed used in game/player.ts.
// Ignore coyote-time extensions when accepting an authored jump.
function jump(a,b){
  const gravity=8*tuning.jumpHeight/(tuning.jumpLength/tuning.speed)**2
  const rise=b.y-a.y
  assert.ok(rise<=tuning.jumpHeight,'Jump rises too far')
  const seconds=(Math.sqrt(2*gravity*tuning.jumpHeight)+Math.sqrt(2*gravity*(tuning.jumpHeight-rise)))/gravity
  assert.ok(distance(a,b)<=seconds*tuning.speed+1e-8,'Jump exceeds available flight distance')
}

function spacing(mark,a,b){
  const x=b.x-a.x,z=b.z-a.z
  const u=Math.max(0,Math.min(1,((mark.x-a.x)*x+(mark.z-a.z)*z)/(x*x+z*z||1)))
  return distance(mark,{x:a.x+u*x,z:a.z+u*z})
}

function inspectLink(edge,banks,landmarks){
  const {kind,path,launch,wing,valves,windowSeconds}=edge
  const source=banks.get(edge.from), target=banks.get(edge.to)
  assert.ok(source && target && source!==target,'Invalid banks for link')
  assert.ok(typeof edge.reversible==='boolean','Explicit return policy required')
  assert.ok(['stream','walk','jump'].includes(kind),'Unknown crossing')
  assert.ok(list(path,256,'samples').length>=2,'Missing path samples')
  number(edge.width,.1,8)
  atBank(path[0],source)
  atBank(path.at(-1),target)
  atBank(launch,source,.1)
  let length=0
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    point(b)
    const gap=distance(a,b)
    assert.ok(gap>.0001,'Duplicate sample')
    length+=gap
    if(kind==='stream'){
      assert.ok(gap<=edge.width,'Gap in stream samples')
      assert.ok(Math.abs(a.y-b.y)/gap*tuning.speed/tuning.fps<=.15,'Stream slope breaks support')
    }
    if(kind==='walk'){
      const steps=Math.ceil(gap/.05)
      for(let j=0;j<=steps;j++){
        const u=j/steps,q={x:a.x+u*(b.x-a.x),y:a.y+u*(b.y-a.y),z:a.z+u*(b.z-a.z)}
        assert.ok(on(q,source)||on(q,target),'Unsupported walk')
      }
    }
    for(const mark of landmarks) assert.ok(spacing(mark,a,b)>edge.width+mark.radius,'Landmark blocks route')
  }
  if(kind==='jump'){
    assert.equal(path.length,2,'Jump uses takeoff and landing points')
    jump(path[0],path[1])
    if(edge.reversible)jump(path[1],path[0])
  }
  list(valves,8,'valves')
  if(kind==='stream'){
    atBank(wing,source,.1)
    assert.ok(distance(launch,wing)<=7,'Companion wing out of reach')
    assert.ok(path.every(p=>distance(p,wing)<=12),'Crossing exceeds companion tether')
    for(const {at,stand} of valves){
      point(at)
      atBank(stand,source,.1)
      assert.ok(distance(at,stand)<1.07 && Math.abs(at.y-stand.y)<.2,'Valve out of reach')
      assert.ok(distance(stand,wing)<=12,'Valve exceeds companion tether')
    }
  } else {
    assert.ok(!wing && !valves.length && windowSeconds===null,'Unexpected power controls')
  }
  const last=valves.at(-1)?.stand??launch
  const seconds=(length+distance(last,path[0]))/tuning.speed
  if(windowSeconds!==null){
    number(windowSeconds,.1,120)
    assert.ok(windowSeconds>seconds,'Timer shorter than traversal estimate')
  }
  return {id:edge.id,length,seconds}
}

// A bank can be revisited with different solved crossings. Reverse search
// from every completion state finds traps even when another route succeeds.
function graph(draft,banks,links){
  const bits=new Map(draft.links.map(({id},i)=>[id,1<<i]))
  function mask(ids){
    let result=0
    for(const id of list(ids,10,'dependencies')){
      assert.ok(bits.has(id) && !(result&bits.get(id)),'Missing or duplicate dependency')
      result|=bits.get(id)
    }
    return result
  }
  const rules=draft.links.map(edge=>({...edge,need:mask(edge.requires),bit:bits.get(edge.id)}))
  const goal=mask(draft.finish.requires)
  const queue=[], states=new Map(), ready=new Set(), reached=new Set()
  function add(bank,solved,previous){
    const key=bank+'/'+solved
    if(!states.has(key)){
      const node={bank,solved,previous:[]}
      states.set(key,node)
      queue.push(node)
      reached.add(bank)
    }
    const node=states.get(key)
    if(previous)node.previous.push(previous)
  }
  add(draft.checkpoints[0].bank,0)
  let traversed=0
  for(const node of queue){
    if(node.bank===draft.finish.bank && (node.solved&goal)===goal)ready.add(node)
    for(const edge of rules){
      if(node.bank===edge.from && (edge.need&node.solved)===edge.need){
        add(edge.to,node.solved|edge.bit,node)
        traversed|=edge.bit
      }
      if(node.bank===edge.to && edge.reversible && (edge.bit&node.solved)){
        add(edge.from,node.solved,node)
      }
    }
  }
  assert.ok(ready.size,'No reachable completion')
  assert.equal(reached.size,banks.size,'Unreachable bank')
  assert.equal(traversed,(1<<links.size)-1,'Blocked dependency or unused crossing')
  for(const node of ready) for(const prev of node.previous)ready.add(prev)
  assert.equal(ready.size,states.size,'Potential softlock on a reachable bank')
  for(const cp of draft.checkpoints){
    assert.ok(states.has(cp.bank+'/'+mask(cp.restored)),'Unreachable checkpoint state')
  }
  return {states:states.size,reachableBanks:reached.size,completionReachable:true}
}

export function validateRoute(draft){
  assert.equal(draft.version,1,'Unknown draft version')
  assert.match(draft.name,/^[A-Za-z0-9][ A-Za-z0-9-]{0,63}$/)
  assert.ok(Number.isSafeInteger(draft.seed))
  const banks=index(draft.banks,16,'banks'),links=index(draft.links,10,'links')
  assert.ok(banks.size && links.size,'Missing banks or links')
  index(draft.landmarks,48,'landmarks')
  index(draft.discoveries,16,'discoveries')
  for(const b of banks.values()){
    point(b)
    number(b.w,.5,100)
    number(b.d,.5,100)
  }
  for(const mark of draft.landmarks){
    point({x:mark.x,z:mark.z,y:0})
    number(mark.radius,.01,24)
    for(const b of banks.values()){
      const x=Math.max(0,Math.abs(mark.x-b.x)-b.w/2), z=Math.max(0,Math.abs(mark.z-b.z)-b.d/2)
      assert.ok(Math.hypot(x,z)>mark.radius+.15,'Landmark blocks playable bank')
    }
  }
  assert.ok(list(draft.checkpoints,16,'checkpoints').length,'Missing starting checkpoint')
  for(const [i,cp] of draft.checkpoints.entries()){
    assert.equal(cp.stone,i,'Unstable checkpoint sequence')
    atBank(cp.at,banks.get(cp.bank),.25)
    if(!i)assert.deepEqual(cp.restored,[])
  }
  for(const item of [draft.finish,...draft.discoveries])atBank(item.at,banks.get(item.bank),.15)
  return {name:draft.name,seed:draft.seed,links:draft.links.map(e=>inspectLink(e,banks,draft.landmarks)),
    ...graph(draft,banks,links),checkpoints:draft.checkpoints.length}
}
