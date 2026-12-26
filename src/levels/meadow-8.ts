import { bank, pos, route, target } from './types'

export const marsh=route({
  id:'meadow-8',number:8,journey:'marsh',clouds:[],buds:[],
  checkpoints:[pos(0),pos(11.5),pos(25)],
  lands:[bank(-2.3,3.7),bank(9.9,14.7),bank(23.35,27.8),bank(37.2,42,4,0,2),
    bank(10.3,13,2,0,-6.8),target(6.65,-1.72),target(17.55,-1.42),
    target(30.8,-2.85),target(36.1,3.5)],
  secret:pos(10.55,-1.3),flower:pos(11.55,-6.85),exitPoint:pos(40,2)
})
