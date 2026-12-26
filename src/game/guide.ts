import type { Run } from './run'

export class Hints {
  private elapsed=0
  private misses=0
  private stone=-1
  private context=''
  private age=0

  update(dt:number,stone:number){
    if(this.stone!==stone){
      this.elapsed=this.misses=0
      this.context=''
      this.stone=stone
    }
    this.elapsed+=dt
    return Math.min(3,Math.floor(Math.max(this.elapsed/26,this.misses/2)))
  }

  missed(){this.misses++}

  // Repeating the same suggestion each frame must not restart its timeout.
  suggest(text:string,dt:number){
    if(text!==this.context){
      this.context=text
      this.age=0
    }
    this.age=Math.min(5,this.age+dt)
    return this.age<5?text:''
  }

  get opacity(){return Math.min(1,(5-this.age)/.45)}
}

// Warnings remain available when optional hints are off. Keep them local to
// the threatened crossing, especially when several relays are in one scene.
export function danger(run:Run){
  if(run.journey)return run.journey.warning
  if(run.eclipse.warning)return 'Shadow approaching'
  if(run.summit?.ram.threatening)return 'Step out of the ram’s path'
  if(run.summit?.boss.phase==='warning')return 'Move out of the ring'
  const p=run.player
  if(run.buds.some(b=>b.blinking && Math.hypot(p.x-b.x,p.z-b.z)<1.3))return 'The lily is folding'
  if(run.puzzle)for(const relay of run.puzzle.relays){
    const {bridge}=relay.spec
    if(!bridge || !relay.warning || relay.growth<1)continue
    if(p.x>=bridge.from.x-2.6 && p.x<bridge.to.x && Math.abs(p.z-bridge.from.z)<2.7)
      return 'The path is fading'
  }
  return ''
}

// A powered path still needs its light. Never prompt a recall mid-crossing.
export function crossing(run:Run){
  if(run.light.mode!=='ground')return ''
  const {player:p,light:{pos},buds,ferry,summit,puzzle}=run
  if(puzzle){
    const passage=puzzle.passageHint
    if(passage)return passage
    const active=puzzle.relays.find(r=>r.lit)
    if(active?.spec.circuit && !active.solved)return puzzle.hint
    if(active?.spec.bridge && active.growth<1){
      if(!active.solved && !active.remaining)return 'Lift the light and relight the ring.'
      return 'Wait for the path to form.'
    }
    if(puzzle.map.springs?.some(s=>Math.hypot(s.x-pos.x,s.z-pos.z)<.78))return 'Step onto the glowing mushroom.'
    if(puzzle.heart>0)return 'The heart is stirring…'
  }
  if(run.canPick)return ''
  if(ferry && Math.hypot(pos.x-ferry.x,pos.z-ferry.z)<.8)return 'Jump alongside the moving leaf  →'
  if(pos.x>p.x && buds.some(b=>Math.abs(pos.x-b.x)<=3))return 'Jump from the edge onto the open lilies  →'
  if(summit && Math.abs(pos.x-summit.ramp.tip)<.75)return 'Run up the leaf and jump  →'
  return ''
}

export function help(run:Run){
  const {player:p,summit,wind,level,thief,puzzle}=run
  if(run.journey)return run.journey.help
  const path=crossing(run)
  if(path)return path
  if(run.canPick)return 'Tap the hand or press E to pick up the light.'
  if(puzzle)return puzzle.hint
  if(summit){
    if(p.x>=18)return summit.boss.phase==='stuck'?'Jump onto the resting moth.':'Leave the shadow. Jump onto the moth when it lands.'
    if(!summit.ram.broken)return 'Aim at the cracked wall. Step out of the ram’s path.'
    return 'Light the far end of the leaf. Run up and jump.'
  }
  if(thief && thief.state==='flee')return 'Catch up with the thief. It turns back at the edge.'
  if(run.canRecall)return 'Hold the star or E to call your light back.'
  if(level.weather && p.x<13)return 'Throw from the bank when the wind blows right.'
  if(level.weather && p.x<20)return wind?'Wait for the wind to settle.':'Tap the next gold stone while the air is still.'
  if(run.ferry && p.x>18 && p.x<32)return 'Light the floating leaf. Jump on and ride it across.'
  if(p.x>level.stones.at(-2)!)return 'Carry the light through the far gate.'
  return 'Tap a gold stone or hold the star, aim and release.'
}

export function lesson(run:Run){
  const {level,light,player:p}=run
  if(run.journey && !run.canPick && !run.canRecall)return run.journey.hint
  if(run.canPick)return 'Tap the hand to lift the light'
  if(run.thief?.state==='flee')return 'Catch the thief to recover your light'
  if(run.summit?.boss.phase==='stuck')return 'Jump onto the resting moth'
  if(run.summit && !run.summit.ram.broken && light.mode==='held')return 'Lure the ram toward the cracked wall'
  if(level.weather && run.stone===1 && light.mode==='held')return 'Throw with the wind  →'
  if(level.weather && run.stone===2 && light.mode==='held')return 'Wait for still air to throw'
  if(level.number===1 && p.x<5.7 && light.mode==='held'){
    if(p.x<3)return 'Tap to place  ·  Hold to aim'
    return 'Tap the gold stone across the water'
  }
  if(run.puzzle && (run.puzzle.canInteract || run.stone===0))return run.puzzle.hint
  if(run.canRecall && run.stone<2)return 'Hold the star to recall'
  return ''
}
