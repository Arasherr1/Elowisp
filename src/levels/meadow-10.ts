import { bank,pos,route } from './types'

export const echo=route({
  id:'meadow-10',number:10,journey:'echo',clouds:[],buds:[],
  checkpoints:[pos(0),pos(9.45),pos(23.8)],
  lands:[bank(-2.3,15.15,4.9),bank(8.42,10.5,2.18,0,3.28),bank(20.35,39,5.3)],
  secret:pos(12,4.25,-.55),flower:pos(9.38,3.9),exitPoint:pos(37,0)
})
