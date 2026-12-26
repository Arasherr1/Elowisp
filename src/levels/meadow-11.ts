import { bank,pos,route,target } from './types'

export const dawn=route({
  id:'meadow-11',number:11,journey:'dawn',clouds:[],buds:[],
  checkpoints:[pos(0),pos(12.32),pos(26.37)],
  lands:[bank(-2.3,3.8),target(5.48,-1.83),bank(11,17.9,4.9),
    bank(24.3,35.14,4.6),bank(37.5,44.6,5.2,1.12)],
  secret:pos(38.52,-1.25,1.12),flower:pos(38.52,-1.25,1.12),exitPoint:pos(40.65,0,1.12)
})
