import { bank,pos,route } from './types'

export const cliffs=route({
  id:'meadow-9',number:9,journey:'cliffs',clouds:[],buds:[],
  checkpoints:[pos(0),pos(11.5),pos(22.5)],
  lands:[bank(-2.3,4),bank(10.2,14.45),bank(20.35,26.6),
    bank(17,21.5,2.85,2.35,-3.05),bank(30.6,37,4.6,2.1)],
  secret:pos(19.3,-2.75,2.35),flower:pos(19,-2.8,2.35),exitPoint:pos(35,0,2.1)
})
