import assert from 'node:assert/strict'
import {lstatSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {isAbsolute,join} from 'node:path'
import {caverns,validateRoute} from './routes.mjs'

// A planning diagram, never a game frame. All interpolated labels and numbers
// have already passed the fixed character set and finite-number checks.
function plan(draft){
  const marks=draft.landmarks, banks=draft.banks
  const bounds=[
    ...banks.flatMap(b=>[-1,1].map(s=>({x:b.x+s*b.w/2,z:b.z+s*b.d/2}))),
    ...marks.flatMap(p=>[-1,1].map(s=>({x:p.x+s*p.radius,z:p.z+s*p.radius}))),
    ...draft.links.flatMap(e=>e.path)
  ]
  const xs=bounds.map(p=>p.x), zs=bounds.map(p=>p.z)
  const minX=Math.min(...xs),minZ=Math.min(...zs)
  const w=Math.max(...xs)-minX,h=Math.max(...zs)-minZ
  const scale=Math.min(1180/w,430/h)
  const x=p=>640+(p.x-minX-w/2)*scale, y=p=>320+(p.z-minZ-h/2)*scale
  const point=(p,r,color)=>'<circle cx="'+x(p)+'" cy="'+y(p)+'" r="'+r+'" fill="'+color+'"/>'
  const label=(a,b,text,color='#b5e3eb',size=15)=>
    '<text x="'+a+'" y="'+b+'" fill="'+color+'" font-size="'+size+'">'+text+'</text>'
  const parts=[
    '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="660" font-family="sans-serif">',
    '<rect width="1280" height="660" fill="#081725"/>',
    label(45,52,draft.name,'#fff3d4',30),label(952,47,'ROUTE PLAN    /    SEED '+draft.seed),
    '<path d="M44 76H1236M44 582H1236" stroke="#264355"/>'
  ]
  for(const p of marks){
    parts.push(point(p,p.radius*scale,'#2b315c'),point(p,4,'#aea5ee'),label(x(p)-32,y(p)+19,p.id,'#ccc0fc',12))
  }
  for(const b of banks){
    parts.push('<rect x="'+(x(b)-b.w*scale/2)+'" y="'+(y(b)-b.d*scale/2)+
      '" rx="4" width="'+b.w*scale+'" height="'+b.d*scale+'" fill="#153d48" stroke="#527988"/>',
      label(x(b)-26,y(b)+b.d*scale/2+20,b.id,'#86b4bd',13))
  }
  for(const edge of draft.links){
    const points=edge.path.map(p=>x(p)+','+y(p)).join(' ')
    const line=(width,color)=>'<polyline points="'+points+'" fill="none" stroke="'+
      color+'" stroke-linejoin="round" stroke-width="'+width+'"/>'
    parts.push(line(edge.width*scale*2,'#174965'),line(2,'#5ee1fa'))
    if(edge.wing)parts.push(point(edge.wing,6,'#a8fae8'))
    for(const [i,v] of edge.valves.entries()){
      parts.push(point(v.at,9,'#fece76'),label(x(v.at)-4,y(v.at)+4,i+1,'#153146',12))
    }
  }
  for(const c of draft.checkpoints){
    parts.push(point(c.at,12,'#e1f4ff'),label(x(c.at)-5,y(c.at)+5,c.stone,'#142d44'))
  }
  for(const discovery of draft.discoveries)parts.push(point(discovery.at,8,'#ff9aca'))
  parts.push(point(draft.finish.at,12,'#ffeca9'),label(x(draft.finish.at)-18,y(draft.finish.at)-22,'Exit'),
    label(44,625,'Checkpoint','#e1f4ff'),label(200,625,'Companion wing','#a8fae8'),
    label(415,625,'Valve order','#fece76'),label(575,625,'Traversal corridor','#5ee1fa'),
    label(790,625,'Discovery','#ff9aca'),label(950,625,'Landmark footprint','#ccc0fc'),'</svg>')
  return parts.join('\n')+'\n'
}

const [out,input,...extra]=process.argv.slice(2)
assert.ok(out && isAbsolute(out) && !extra.length,
  'Usage: node studio/qa/route.mjs /empty/output-directory [draft.json]')
mkdirSync(out,{recursive:true,mode:0o700})
assert.ok(lstatSync(out).isDirectory() && !readdirSync(out).length,'Use a fresh output directory')
const write=(name,body)=>writeFileSync(join(out,name),body,{flag:'wx',mode:0o600})
const json=value=>JSON.stringify(value,null,2)+'\n'
let draft, report
try{
  if(input){
    const stat=lstatSync(input)
    assert.ok(stat.isFile() && stat.size<=524288,'Expected a regular draft of at most 512 KiB')
    draft=JSON.parse(readFileSync(input,'utf8'))
  } else draft=caverns()
  report=validateRoute(draft)
} catch(error){
  const reason=error.code==='ERR_ASSERTION'?error.message.split('\n')[0]:'Invalid draft or file'
  write('validation.json',json({valid:false,reason}))
  console.error('Route validation failed. See validation.json')
  process.exitCode=1
}
if(report){
  write('validation.json',json({valid:true,...report}))
  if(!input)write('route.json',json(draft))
  write('plan.svg',plan(draft))
  console.log(report.name,report.reachableBanks,'banks,',report.states,'reachable states,',
    report.checkpoints,'safe checkpoints')
}
