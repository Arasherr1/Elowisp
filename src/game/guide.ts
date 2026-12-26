import type { Run } from './run'

export class Hints {
  private elapsed=0
  private misses=0
  private stone=-1

  update(dt:number,stone:number){
    if(this.stone!==stone){
      this.elapsed=this.misses=0
      this.stone=stone
    }
    this.elapsed+=dt
    return Math.min(3,Math.floor(Math.max(this.elapsed/26,this.misses/2)))
  }

  missed(){this.misses++}
}

export function help(run:Run){
  const {player:p,summit,wind,level,thief,puzzle}=run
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
  if(run.canPick)return 'Tap the hand to lift the light'
  if(level.number===1 && p.x<5.7 && light.mode==='held'){
    if(p.x<3)return 'Tap to place  ·  Hold to aim'
    return 'Tap the gold stone across the water'
  }
  if(run.puzzle && (run.puzzle.canInteract || run.stone===0))return run.puzzle.hint
  if(run.canRecall && run.stone<2)return 'Hold the star to recall'
  return ''
}
