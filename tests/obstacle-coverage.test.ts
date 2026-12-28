import { depths } from '../src/levels/depths'
import { Depths } from '../src/game/depths'
import { beds,valves } from '../src/game/rain'
import { Amber } from '../src/game/amber'
import { Moon } from '../src/game/moon'
import { scripts,fragments,spans } from '../src/levels/meadow-15'
import { projections } from '../src/levels/meadow-14'
import { expect,it } from 'vitest'
import inventory from '../docs/art/obstacle-design-catalog.md?raw'
import { levels } from '../src/levels/catalog'
import { gates,spots } from '../src/game/home'
import { Run } from '../src/game/run'
import { Marsh } from '../src/game/marsh'
import { Echo } from '../src/game/echo'
import { Dawn } from '../src/game/dawn'
import { Cliffs } from '../src/game/cliffs'
import { Optics } from '../src/game/optics'
import { puzzles } from '../src/render/puzzles'
import { traces } from '../src/render/traces'
import { dispose } from '../src/render/art'

// Count physical sites, not animation samples or save indices. Every chapter
// has runtime-only features that aren't visible in Level.lands.
it('checks the catalog against authored routes, runtime spawns, and the restored home',()=>{
  const rows=Array.from(inventory.matchAll(/^\| ([a-z-]+) \| [^|]+ · (\d+) \|/gm),m=>[m[1],Number(m[2])])
  const counts=Object.fromEntries(rows)
  const runs=levels.map(l=>new Run(l)),lands=levels.flatMap(l=>l.lands)
  const clouds=levels.flatMap(l=>l.clouds),summits=runs.filter(r=>r.summit)
  const relays=runs.flatMap(r=>r.puzzle?.relays??[])
  const circuits=relays.filter(r=>r.spec.circuit)
  const journeys=runs.flatMap(r=>r.journey?[r.journey]:[])
  const marsh=journeys.filter(j=>j instanceof Marsh)
  const cliffs=journeys.filter(j=>j instanceof Cliffs)
  const echo=journeys.filter(j=>j instanceof Echo)
  const dawn=journeys.filter(j=>j instanceof Dawn)
  const optics=journeys.filter(j=>j instanceof Optics)
  const posts=journeys.flatMap(j=>j.posts)
  const weather=levels.filter(l=>l.weather)
  const nonArch=levels.filter(l=>l.journey==='dawn'||l.puzzle?.heart)
  const routes=depths.map(l=>new Run(l).journey).filter(j=>j instanceof Depths)
  expect(routes).toHaveLength(4)
  const crossings=routes.flatMap(r=>r.spans)
  const core=crossings.filter(s=>!s.side)
  expect(rows).toHaveLength(63)
  expect(counts).toEqual({
    'depth-bank':depths.flatMap(l=>l.lands).length,
    'depth-stone':routes.flatMap(r=>r.run.checkpoints).length,
    'depth-wing':routes.flatMap(r=>r.posts).length,
    'depth-seal':crossings.flatMap(s=>s.switches).length,
    'depth-flow':core.filter(s=>s.kind===0).length,
    'depth-silk':core.filter(s=>s.kind===1).length,
    'depth-bell':core.filter(s=>s.kind===2 && s.lift).length,
    'depth-crust':core.filter(s=>s.cooling).length,
    'depth-updraft':core.filter(s=>s.kind===3 && s.lift).length,
    'depth-spur':crossings.filter(s=>s.side).length,
    valve:valves.length,basin:beds.length,
    seed:journeys.flatMap(j=>j instanceof Amber?j.seeds:[]).length,
    dial:journeys.flatMap(j=>j instanceof Moon?j.dials:[]).length,
    projection:projections.length,recorder:scripts.length,
    fragment:fragments.length,remembrance:spans.length+1,
    bank:lands.filter(l=>!l.stone).length,
    target:lands.filter(l=>l.stone && !l.foothold).length,
    hop:lands.filter(l=>l.foothold).length,
    safe:runs.flatMap(r=>r.checkpoints.filter((p,i,a)=>!i||p.x!==a[i-1].x)).length,
    arch:gates.length+2*runs.length-nonArch.length,
    bloom:levels.filter(l=>l.flower).length,light:runs.length,
    lily:runs.flatMap(r=>r.buds).length+marsh.flatMap(m=>m.rows.flat()).length,
    ferry:runs.filter(r=>r.ferry).length+marsh.length+dawn.length,
    eclipse:clouds.length,crawler:clouds.flatMap(c=>c.spawns).length,
    gust:weather.length+cliffs.length+dawn.length,thief:weather.length+cliffs.length,
    ram:summits.length+echo.length,fracture:2*summits.length,balance:summits.length,moth:summits.length,
    socket:relays.length,cap:levels.flatMap(l=>l.puzzle?.springs??[]).length+cliffs.length,
    weave:relays.filter(r=>r.spec.bridge).length,guide:relays.filter(r=>r.spec.bridge?.kind==='spirit').length,
    mirror:circuits.flatMap(r=>r.mirrors).length+optics.flatMap(j=>j.mirrors).length,
    receiver:circuits.length+echo.flatMap(j=>j.receivers).length+dawn.length,
    'secret-ray':circuits.filter(r=>r.spec.circuit?.vault).length+echo.length,
    beam:circuits.length+optics.length,
    'ice-wall':relays.filter(r=>r.spec.wall && r.spec.wallKind!=='roots').length,
    slip:levels.flatMap(l=>l.puzzle?.ice??[]).length,
    'root-wall':relays.filter(r=>r.spec.wallKind==='roots').length,
    knots:relays.filter(r=>r.spec.root).length,heart:levels.filter(l=>l.puzzle?.heart).length,
    perch:posts.length,reeds:marsh.length,suspension:cliffs.length,pursuit:cliffs.length,
    shelter:3*cliffs.length+dawn.length,splitter:echo.length,shutter:echo.flatMap(j=>j.doors).length,
    'echo-deck':echo.length,carriage:echo.length,thaw:dawn.length,'ice-route':dawn.length,
    twins:dawn.length,sapling:dawn.length,beds:spots.length,glade:spots.filter(s=>s.id.startsWith('leaf-')).length
  })
})

it('cycles the timed deck for ten simulated minutes without new scene objects or stale floors',()=>{
  const run=new Run(levels[3],1),relay=run.puzzle!.relays[0]
  const p=relay.spec.bridge!.from,view=puzzles(run),effects=traces(run)
  const span=view.root.getObjectByName('crossing')!
  const startChildren=[...view.root.children]
  let supported=false,opened=0,closed=0
  for(let i=0;i<36000;i++){
    if(i%360===0){
      run.light.mode='ground'
      run.light.pos={...relay.spec.socket}
    }
    if(i%360===90)run.light.take(run.player)
    if(i%360===340)run.restart()
    run.time+=1/60
    relay.update(1/60,run)
    const quiet=i%720>=360
    view.update(quiet)
    effects.update(quiet)
    const walkable=relay.floor(p)>-Infinity
    if((span.visible && span.scale.x===1)!==walkable)throw Error('Floor disagrees at tick '+i)
    if(!supported && walkable)opened++
    if(supported && !walkable)closed++
    supported=walkable
    // Check the last tick before and after the checkpoint reset.
    if(i%360===339 || i%360===359)expect(span.visible).toBe(false)
  }
  expect([opened,closed]).toEqual([100,100])
  expect(view.root.children.length).toBe(startChildren.length)
  expect(view.root.children.every((child,i)=>child===startChildren[i])).toBe(true)
  dispose(view.root)
  dispose(effects.root)
})
