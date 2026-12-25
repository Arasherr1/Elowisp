import { bank,target,type Level } from './types'

export const river:Level={
  id:'meadow-1', number:1,
  lands:[bank(-2,5.6),target(10.2),target(16),bank(16,23.2),target(20,-4),bank(32.4,49)],
  buds:[5.7,7.36,8.8,13.12,14.65,25.5,28.1,30.8],
  stones:[0,4.65,10.2,17.2,22,33.7,44],
  ferry:{start:25.7,end:32.35,z:-.95},
  clouds:[{x:35,duration:9,spawns:[38,42]}],
  exit:47,
  secret:{x:20,y:0,z:-4},
  flower:{x:20,y:0,z:-1.45}
}
