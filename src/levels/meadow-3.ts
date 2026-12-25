import { bank,type Level } from './types'
import { tuning as t } from '../game/tuning'

export const summit:Level={
  id:'meadow-3', number:3,
  lands:[bank(-2,12,4),bank(17.75,33,6,t.arena),bank(40,44,4,t.arena)],
  summit:{ramp:11.5,arenaStart:23},
  buds:[],clouds:[],stones:[0,9.5,19,23,23,23],
  exit:42,secret:{x:5.3,y:0,z:-1.5},flower:{x:5.85,y:0,z:-1.55}
}
